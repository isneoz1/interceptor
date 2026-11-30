/* Connexions OAuth 2.0 et OpenID Connect, de bout en bout — SWIFT (by D4RK)
 *
 * lib/oauth.js lit une requete a la fois. Ici, les requetes capturees d une
 * connexion « avec Google », « avec GitHub », d un SSO d entreprise sont
 * remises ensemble, dans l ordre : la demande d autorisation, le retour sur
 * redirect_uri, l echange du code contre les jetons, le document de
 * decouverte, le jeu de cles. Ce qu une requete seule ne montre pas devient
 * visible :
 *
 *   - le state rendu est-il celui qui est parti (RFC 6749, 10.12) ?
 *   - le code_verifier correspond-il au code_challenge (RFC 7636, 4.6) ?
 *   - l id_token porte-t-il le nonce demande, le client comme audience,
 *     l emetteur annonce par la decouverte, une signature que le jeu de cles
 *     capture confirme (OpenID Connect Core, 3.1.3.7) ?
 *   - la reponse de jeton interdit-elle le cache (RFC 6749, 5.1) ?
 *   - un jeton circule-t-il ensuite dans une adresse (RFC 9700, 4.3) ?
 *
 * Aucun secret n est reproduit : on dit qu un jeton est present, pas sa
 * valeur.
 */
import { lireOAuth, FAITS_OAUTH } from './oauth.js';
import { decoderJwt } from './inspect.js';
import { lireJwks, verifierAvecJeu } from './jwks.js';
import { challengePkce } from './generateurs.js';
import { NombreExact } from './json-exact.js';

const LOCALE = /^(localhost|127(?:\.\d+){3}|\[::1\])$/i;
const texteCorps = b => (b && typeof b.text === 'string' ? b.text : '');
const urlDe = rec => String(rec.finalUrl || rec.url || '');
const entete = (liste, nom) => {
  const h = (liste || []).find(x => String(x.name).toLowerCase() === nom);
  return h ? String(h.value) : null;
};
const nombre = v => (v instanceof NombreExact ? Number(v.brut) : Number(v));

function parametres(url) {
  try {
    const u = new URL(url);
    return { requete: u.searchParams, fragment: new URLSearchParams(u.hash.replace(/^#/, '')), u };
  } catch { return { requete: new URLSearchParams(), fragment: new URLSearchParams(), u: null }; }
}
function corpsFormulaire(rec) {
  /* Firefox rend un formulaire deja decode (formData) ; son texte, une ligne
     par champ, ne se relit pas comme une chaine urlencodee. */
  const b = rec.requestBody;
  if (b && b.formData && typeof b.formData === 'object') {
    const p = new URLSearchParams();
    for (const [k, vs] of Object.entries(b.formData)) for (const v of [].concat(vs)) p.append(k, String(v));
    return p;
  }
  const t = texteCorps(b);
  if (!t || /^\s*[[{]/.test(t)) return new URLSearchParams();
  try { return new URLSearchParams(t); } catch { return new URLSearchParams(); }
}
function json(texte) { try { return JSON.parse(texte); } catch { return null; } }

/** Le role d une requete dans une connexion, ou null. */
export function sorteEtape(rec) {
  const url = urlDe(rec);
  const { requete, fragment } = parametres(url);
  if (/\/\.well-known\/(openid-configuration|oauth-authorization-server)(\?|$)/i.test(url)) return 'decouverte';
  if (requete.has('response_type') && (requete.has('client_id') || requete.has('request_uri'))) return 'autorisation';
  const corps = corpsFormulaire(rec);
  if (String(rec.method).toUpperCase() === 'POST' && corps.has('response_type') && corps.has('client_id')) return 'par';
  if (String(rec.method).toUpperCase() === 'POST' && corps.has('grant_type')) return 'jeton';
  for (const p of [requete, fragment]) {
    /* Un retour sur redirect_uri, pas un appel d API qui porterait un jeton. */
    if ((p.has('code') && p.has('state')) || (p.has('error') && p.has('state')) || (p.has('access_token') && (p.has('token_type') || p.has('state'))) || (p.has('id_token') && p.has('state'))) return 'retour';
  }
  const j = /json/i.test(entete(rec.responseHeaders, 'content-type') || '') || /^\s*\{/.test(texteCorps(rec.responseBody)) ? json(texteCorps(rec.responseBody)) : null;
  if (j && Array.isArray(j.keys) && j.keys.some(k => k && typeof k.kty === 'string')) return 'jwks';
  if (/\/userinfo(\?|$)/i.test(url)) return 'userinfo';
  return null;
}

/** Les requetes candidates parmi des resumes de capture : celles dont il faut lire le detail. */
export function candidatesOAuth(resumes) {
  return (resumes || []).filter(r => {
    const u = String(r.url || '');
    return /[?&#](response_type|code|state|access_token|id_token|error|request_uri)=/.test(u)
      || /\/\.well-known\/(openid-configuration|oauth-authorization-server)/i.test(u)
      || /jwks|\/certs(\?|$)|\/keys(\?|$)|userinfo/i.test(u)
      || (String(r.method).toUpperCase() === 'POST' && /token|oauth|connect|auth/i.test(u))
      /* Le resume ne montre que l adresse finale d une navigation redirigee :
         la demande d autorisation peut se cacher au debut de la chaine. */
      || (Number(r.redirects) > 0 && /^(main_frame|sub_frame)$/.test(String(r.type)));
  });
}

/**
 * Une navigation redirigee garde un seul identifiant de requete dans Firefox :
 * la demande d autorisation (302) et le retour sur redirect_uri sont alors la
 * meme ligne de capture. Chaque adresse de la chaine devient ici une etape, avec
 * le statut qu elle a recu ; seule la derniere garde le corps de la reponse, et
 * seule la premiere celui de la requete.
 */
export function etapesDeLaChaine(rec) {
  const chaine = Array.isArray(rec && rec.redirects) ? rec.redirects.filter(h => h && h.to) : [];
  if (!chaine.length) return [rec];
  const sortie = [];
  const premier = String(chaine[0].from || rec.url || '');
  sortie.push({ ...rec, url: premier, finalUrl: premier, statusCode: chaine[0].statusCode, responseHeaders: chaine[0].headers || [], responseBody: null });
  chaine.forEach((h, k) => {
    const suivant = chaine[k + 1];
    const a = Number.isFinite(h.ts) ? h.ts : rec.startTime;
    sortie.push(suivant
      ? { ...rec, url: h.to, finalUrl: h.to, startTime: a, statusCode: suivant.statusCode, responseHeaders: suivant.headers || [], requestBody: null, responseBody: null }
      : { ...rec, url: h.to, finalUrl: h.to, startTime: a, requestBody: null });
  });
  return sortie;
}

/* Un JWT lu sans sa valeur : entete et revendications utiles. */
function lireJeton(jeton) {
  try {
    const { entete: e, charge: c } = decoderJwt(jeton);
    return { alg: e && e.alg, kid: e && e.kid, iss: c && c.iss, sub: c && c.sub ? 'present' : null, aud: c && c.aud, nonce: c && c.nonce,
      exp: c && c.exp != null ? nombre(c.exp) : null, iat: c && c.iat != null ? nombre(c.iat) : null, azp: c && c.azp, scope: c && (c.scope || c.scp) };
  } catch { return null; }
}

const grave = (cle, valeurs) => ({ grave: true, cle, valeurs: valeurs || {} });
const note = (cle, valeurs) => ({ grave: false, cle, valeurs: valeurs || {} });

/**
 * Reconstruit les connexions d une liste d enregistrements detailles.
 * @returns {Promise<{ flux: object[], decouvertes: object[], jeux: object[], sansCorps: boolean }>}
 */
export async function analyserConnexions(enregistrements, { maintenant = Date.now() } = {}) {
  const recs = [...(enregistrements || [])].flatMap(etapesDeLaChaine).sort((a, b) => (a.startTime || 0) - (b.startTime || 0));
  const decouvertes = [];
  const jeux = [];
  const flux = [];
  let sansCorps = false;
  for (const rec of recs) {
    const sorte = sorteEtape(rec);
    if (sorte === 'decouverte') {
      const d = json(texteCorps(rec.responseBody));
      if (d && typeof d.issuer === 'string') decouvertes.push({ url: urlDe(rec), issuer: d.issuer, jwks_uri: d.jwks_uri || null, document: d });
      else if (!texteCorps(rec.responseBody)) sansCorps = true;
    } else if (sorte === 'jwks') {
      try { jeux.push({ url: urlDe(rec), jeu: lireJwks(texteCorps(rec.responseBody)) }); } catch { /* jeu illisible */ }
    }
  }
  const retrouverFlux = (pred) => {
    for (let k = flux.length - 1; k >= 0; k--) if (pred(flux[k])) return flux[k];
    return null;
  };
  for (const rec of recs) {
    const sorte = sorteEtape(rec);
    if (!sorte || sorte === 'decouverte' || sorte === 'jwks') continue;
    const url = urlDe(rec);
    const { requete, fragment, u } = parametres(url);
    if (sorte === 'autorisation' || sorte === 'par') {
      const p = sorte === 'par' ? corpsFormulaire(rec) : requete;
      const f = {
        client: p.get('client_id') || '', emetteur: u ? u.origin : '', debut: rec.startTime || null, responseType: p.get('response_type') || '',
        scope: p.get('scope') || '', redirect: p.get('redirect_uri') || '', state: p.get('state'), nonce: p.get('nonce'),
        challenge: p.get('code_challenge'), methode: p.get('code_challenge_method') || (p.has('code_challenge') ? 'plain' : null),
        etapes: [{ sorte, id: rec.id, url, statut: rec.statusCode, a: rec.startTime }], constats: [], jetons: {}, retour: null, echange: null
      };
      const lu = lireOAuth({ url: sorte === 'par' ? 'https://x/?' + p.toString() : url, requestBody: null, responseBody: null });
      for (const fait of (lu && lu.demande && lu.demande.faits) || []) {
        const fort = [FAITS_OAUTH.implicite, FAITS_OAUTH.retourEnClair, FAITS_OAUTH.sansCsrf].includes(fait.texte);
        f.constats.push({ grave: fort, cle: fait.texte, valeurs: fait.valeurs || {} });
      }
      if (u && u.protocol === 'http:' && !LOCALE.test(u.hostname)) f.constats.push(grave('la demande d autorisation part en http : identifiants et code transitent en clair'));
      if (p.get('prompt') === 'none') f.constats.push(note('prompt=none : connexion silencieuse, sans ecran pour l utilisateur'));
      flux.push(f);
      continue;
    }
    if (sorte === 'retour') {
      const p = requete.has('code') || requete.has('access_token') || requete.has('error') || requete.has('id_token') ? requete : fragment;
      const state = p.get('state');
      const f = retrouverFlux(x => !x.retour && (state != null && x.state === state))
        || retrouverFlux(x => !x.retour && x.redirect && url.startsWith(x.redirect.split('?')[0]))
        || retrouverFlux(x => !x.retour);
      const cible = f || { client: '', emetteur: '', debut: rec.startTime, responseType: '', scope: '', redirect: '', state: null, nonce: null, challenge: null, methode: null,
        etapes: [], constats: [note('retour sans demande d autorisation capturee : la connexion a commence avant la capture')], jetons: {}, retour: null, echange: null };
      if (!f) flux.push(cible);
      cible.retour = { code: p.get('code'), state, erreur: p.get('error'), description: p.get('error_description') };
      cible.etapes.push({ sorte, id: rec.id, url: url.split(/[?#]/)[0], statut: rec.statusCode, a: rec.startTime });
      if (cible.state != null && state !== cible.state) cible.constats.push(grave('le state rendu ({r}) differe du state envoye ({e}) : la reponse peut etre forgee', { r: state || '—', e: cible.state }));
      if (cible.retour.erreur) cible.constats.push(note('le serveur refuse : {e} — {d}', { e: cible.retour.erreur, d: cible.retour.description || '' }));
      if (requete.has('access_token') || requete.has('id_token')) cible.constats.push(grave('un jeton revient dans la chaine de requete : il finit dans l historique et les journaux (RFC 9700, 4.3)'));
      if (fragment.has('access_token')) cible.jetons.access = 'fragment';
      const idt = p.get('id_token');
      if (idt) cible.jetons.id = { valeur: idt, depuis: 'retour' };
      continue;
    }
    if (sorte === 'jeton') {
      const p = corpsFormulaire(rec);
      const code = p.get('code');
      const f = (code && retrouverFlux(x => x.retour && x.retour.code === code))
        || retrouverFlux(x => !x.echange && (p.get('client_id') ? x.client === p.get('client_id') : true) && p.get('grant_type') === 'authorization_code')
        || null;
      const echange = { grantType: p.get('grant_type'), verifier: p.get('code_verifier'), secret: p.has('client_secret'), statut: rec.statusCode, id: rec.id,
        cache: entete(rec.responseHeaders, 'cache-control'), pragma: entete(rec.responseHeaders, 'pragma') };
      const cible = f || { client: p.get('client_id') || '', emetteur: (() => { try { return new URL(url).origin; } catch { return ''; } })(), debut: rec.startTime, responseType: '',
        scope: p.get('scope') || '', redirect: p.get('redirect_uri') || '', state: null, nonce: null, challenge: null, methode: null, etapes: [], constats: [], jetons: {}, retour: null, echange: null };
      if (!f) flux.push(cible);
      cible.echange = echange;
      cible.etapes.push({ sorte, id: rec.id, url: url.split('?')[0], statut: rec.statusCode, a: rec.startTime });
      if (echange.grantType === 'password') cible.constats.push(grave('grant_type=password : le mot de passe de l utilisateur passe par le client (RFC 9700, 2.4)'));
      if (echange.secret) cible.constats.push(grave('client_secret envoye depuis le navigateur : un secret qu une page envoie n est plus secret'));
      if (cible.challenge) {
        if (!echange.verifier) cible.constats.push(echange.statut >= 200 && echange.statut < 300
          ? grave('le serveur a delivre les jetons sans code_verifier : PKCE n est pas verifie')
          : note('la demande de jeton ne porte pas de code_verifier'));
        else {
          const calcule = cible.methode === 'S256' ? await challengePkce(echange.verifier) : echange.verifier;
          if (calcule !== cible.challenge) cible.constats.push(grave('le code_verifier ne correspond pas au code_challenge de la demande'));
          else cible.constats.push(note('PKCE verifie : le code_verifier redonne le code_challenge ({m})', { m: cible.methode }));
        }
      }
      const corps = texteCorps(rec.responseBody);
      if (!corps) sansCorps = true;
      const lu = corps ? lireOAuth({ url, requestBody: null, responseBody: { text: corps } }) : null;
      if (lu && lu.reponse) {
        if (!/no-store/i.test(echange.cache || '')) cible.constats.push(grave('la reponse de jeton ne porte pas Cache-Control: no-store (RFC 6749, 5.1)'));
        if (lu.reponse.champs.refresh_token) cible.constats.push(note('un refresh_token est remis au navigateur : il doit tourner a chaque usage ou etre lie a l expediteur (RFC 9700, 4.14)'));
        if (lu.reponse.idToken) cible.jetons.id = { valeur: lu.reponse.idToken, depuis: 'jeton' };
        const j = json(corps);
        if (j && typeof j.access_token === 'string' && j.access_token.split('.').length === 3) cible.jetons.accesJwt = lireJeton(j.access_token);
        cible.jetons.access = cible.jetons.access || 'reponse';
      }
    }
  }
  /* L id_token de chaque connexion, juge contre la demande et la decouverte. */
  for (const f of flux) {
    if (!f.jetons.id) continue;
    const j = lireJeton(f.jetons.id.valeur);
    if (!j) { f.constats.push(grave('id_token illisible')); continue; }
    f.jetons.idLu = j;
    if (!j.alg || String(j.alg).toLowerCase() === 'none') f.constats.push(grave('id_token sans signature (alg none)'));
    const audiences = Array.isArray(j.aud) ? j.aud.map(String) : j.aud != null ? [String(j.aud)] : [];
    if (f.client && !audiences.includes(f.client)) f.constats.push(grave('l id_token n est pas destine a ce client : aud vaut {aud}, client_id vaut {c}', { aud: audiences.join(', ') || '—', c: f.client }));
    if (f.nonce && j.nonce !== f.nonce) f.constats.push(grave('le nonce de l id_token ({r}) n est pas celui de la demande ({e})', { r: j.nonce || '—', e: f.nonce }));
    if (!f.nonce && /id_token/.test(f.responseType)) f.constats.push(grave('id_token demande sans nonce : un jeton intercepte peut etre rejoue (OpenID Connect Core, 3.2.2.1)'));
    const d = decouvertes.find(x => f.emetteur && (x.issuer === f.emetteur || x.issuer.replace(/\/$/, '') === f.emetteur || String(x.issuer).startsWith(f.emetteur))) || decouvertes.find(x => x.issuer === j.iss);
    if (d && j.iss !== d.issuer) f.constats.push(grave('emetteur inattendu : iss vaut {iss}, la decouverte annonce {d}', { iss: j.iss || '—', d: d.issuer }));
    if (j.exp != null && j.iat != null && j.exp <= j.iat) f.constats.push(grave('id_token expire des son emission (exp avant iat)'));
    else if (j.exp != null && j.exp * 1000 < maintenant) f.constats.push(note('id_token expire depuis {n} min', { n: Math.round((maintenant - j.exp * 1000) / 60000) }));
    const jeu = (d && d.jwks_uri && jeux.find(x => x.url === d.jwks_uri)) || jeux[jeux.length - 1];
    if (!jeu) f.constats.push(note('signature non verifiable : aucun jeu de cles capture (jwks_uri)'));
    else {
      try {
        const { entete } = decoderJwt(f.jetons.id.valeur);
        const v = await verifierAvecJeu(f.jetons.id.valeur, jeu.jeu, entete);
        f.constats.push(v.valide ? note('signature de l id_token verifiee avec le jeu de cles capture') : grave('signature de l id_token fausse pour le jeu de cles capture'));
        f.jetons.signature = v.valide;
      } catch (e) { f.constats.push(note('signature non verifiable : {e}', { e: String((e && e.message) || e) })); }
    }
    delete f.jetons.id.valeur;
  }
  /* Un jeton qui circule ensuite dans une adresse. */
  for (const rec of recs) {
    const url = urlDe(rec);
    if (/[?&](access_token|id_token)=/.test(url) && sorteEtape(rec) !== 'retour') {
      const f = flux[flux.length - 1];
      if (f) f.constats.push(grave('un jeton est envoye dans l adresse d une requete : {u}', { u: url.split('?')[0] }));
    }
  }
  for (const f of flux) if (!f.retour && f.etapes.some(e => e.sorte === 'autorisation')) f.constats.push(note('aucun retour capture pour cette demande'));
  return { flux, decouvertes: decouvertes.map(({ document, ...d }) => d), jeux: jeux.map(j => ({ url: j.url, cles: j.jeu.cles ? j.jeu.cles.length : 0 })), sansCorps };
}

/** Des entrees HAR en enregistrements, pour analyser une connexion exportee ailleurs. */
export function enregistrementsDeHar(texte) {
  const har = typeof texte === 'string' ? JSON.parse(texte) : texte;
  const entrees = (har && har.log && har.log.entries) || [];
  const corpsDe = d => {
    if (!d) return null;
    /* Les champs d un formulaire (params) valent mieux que son texte, qui peut
       etre une ligne par champ dans un HAR de SWIFT. */
    if (Array.isArray(d.params) && d.params.length) {
      const formData = {};
      for (const p of d.params) if (p && p.name != null) (formData[p.name] = formData[p.name] || []).push(String(p.value == null ? '' : p.value));
      return { kind: 'formData', formData, text: d.text || '' };
    }
    return { text: d.text || '' };
  };
  return entrees.map((e, k) => ({
    id: 'har-' + k, url: e.request && e.request.url, method: e.request && e.request.method,
    /* Un HAR de SWIFT garde la chaine de redirections d une navigation. */
    redirects: e._swift && Array.isArray(e._swift.redirects) ? e._swift.redirects : [],
    requestHeaders: (e.request && e.request.headers) || [], requestBody: corpsDe(e.request && e.request.postData),
    statusCode: e.response && e.response.status, responseHeaders: (e.response && e.response.headers) || [],
    responseBody: e.response && e.response.content && typeof e.response.content.text === 'string' && e.response.content.encoding !== 'base64' ? { text: e.response.content.text } : null,
    startTime: Date.parse(e.startedDateTime) || k
  }));
}
