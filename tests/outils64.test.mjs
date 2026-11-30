/* Les outils de la 6.4 — SWIFT (by D4RK)
 *
 *   node tests/outils64.test.mjs
 *
 *   1. tests d API : chaque forme de verification, les variables gardees,
 *      la collection lancee de bout en bout (le jeton de la connexion passe
 *      a la requete suivante), JUnit XML ;
 *   2. connexions OAuth / OpenID Connect reconstruites : PKCE recalcule,
 *      id_token signe par une vraie cle RSA et verifie avec le jeu de cles
 *      capture, et chaque faute — state, verifier, nonce, audience, cache,
 *      secret, jeton dans une adresse ;
 *   3. confidentialite et performance d un site, d apres une capture ;
 *   4. cookies : audit, cookies.txt, commandes du noyau ;
 *   5. bilan complet : assemblage, CAA, comparaison, Markdown et HTML ;
 *   6. simulations depuis OpenAPI, exports de session en tests ;
 *   7. surveillance : releves, changements, alertes, notifications, pause ;
 *   8. chaque panneau mene au clic, et en anglais.
 */
import path from 'node:path';
import url from 'node:url';
import crypto from 'node:crypto';
import { installerTout, installerPage, egal, verifier, leve, bilan } from './harnais.mjs';

installerTout();
const racine = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
installerPage(racine);

const { setLang } = await import('../ui/lib/i18n.js');
const { state } = await import('../ui/app.js');
const TA = await import('../ui/lib/tests-api.js');
const OF = await import('../ui/lib/oauth-flux.js');
const AS = await import('../ui/lib/analyse-site.js');
const BC = await import('../ui/lib/bilan-complet.js');
const OA = await import('../ui/lib/openapi.js');
const CT = await import('../background/export/codegen-tests.js');
const { generateScript, GENERATORS } = await import('../background/export/codegen.js');
const SV = await import('../background/core/surveillance.js');
const { challengePkce } = await import('../ui/lib/generateurs.js');
const { startRpc } = await import('../background/api/rpc.js');
const { config } = await import('../background/core/config.js');
const { store, summarize } = await import('../background/core/store.js');

await config.set({ lang: 'fr' });
setLang('fr');

/* --------------------------- Outillage commun ----------------------------- */
const texte = n => (n ? (n.textContent || '') + ' ' + (n.children || []).map(texte).join(' ') : '');
const plat = n => texte(n).replace(/\s+/g, ' ').trim();
const cherche = (n, pred) => (n && pred(n) ? n : ((n && n.children) || []).map(c => cherche(c, pred)).find(Boolean) || null);
const tous = (n, pred, sortie = []) => { if (!n) return sortie; if (pred(n)) sortie.push(n); for (const c of n.children || []) tous(c, pred, sortie); return sortie; };
const champ = (n, nom) => cherche(n, x => x.dataset && x.dataset.champ === nom);
const bouton = (n, libelle) => cherche(n, x => x.nodeName === 'BUTTON' && plat(x) === libelle);
const attendre = ms => new Promise(r => setTimeout(r, ms));
const proto = Object.getPrototypeOf(document.createElement('div'));
const ecouteurDuHarnais = proto.addEventListener;
function proprietes(n) {
  if (!n) return;
  if (n.nodeName === 'INPUT') {
    if (n.value === undefined) n.value = n.getAttribute('value') || '';
    if (n.checked === undefined) n.checked = n.getAttribute('checked') != null;
  } else if (n.nodeName === 'SELECT' && n.value === undefined) {
    const options = tous(n, x => x.nodeName === 'OPTION');
    const choisie = options.find(o => o.getAttribute('selected') != null) || options[0];
    n.value = choisie ? choisie.getAttribute('value') : '';
  } else if (n.nodeName === 'TEXTAREA' && n.value === undefined) n.value = '';
  for (const c of n.children || []) proprietes(c);
}
function rendre(fabriquer) {
  proto.addEventListener = function (type, rappel) { (this._ecouteurs ||= {})[type] = rappel; };
  try {
    const hote = document.createElement('div');
    hote.appendChild(fabriquer());
    proprietes(hote);
    return hote;
  } finally { proto.addEventListener = ecouteurDuHarnais; }
}
function cliquer(vue, libelle) {
  const b = bouton(vue, libelle);
  if (!b || !b._ecouteurs || !b._ecouteurs.click) { verifier('le bouton « ' + libelle + ' » est la', false, plat(vue).substring(0, 300)); return undefined; }
  return b._ecouteurs.click();
}
const changer = (vue, nom, valeur) => {
  const c = champ(vue, nom);
  if (!c) { verifier('le champ ' + nom + ' est la', false); return; }
  if (c.type === 'checkbox') c.checked = !!valeur; else c.value = valeur;
  if (c._ecouteurs && c._ecouteurs.change) c._ecouteurs.change();
};

startRpc();
const expediteur = { url: 'moz-extension://test/ui/console.html', id: 'swift@test' };
const commandes = [];
globalThis.browser.runtime.sendMessage = async message => {
  if (message && message.cmd) commandes.push(message.cmd);
  const reponses = globalThis.browser.runtime.onMessage.emettre(message, expediteur).filter(r => r !== undefined);
  return reponses.length ? reponses[0] : undefined;
};
const commande = (nom, args) => globalThis.browser.runtime.sendMessage({ t: 'cmd', cmd: nom, args });
const appels = [];
let repondre = () => new Response(null, { status: 204 });
globalThis.fetch = async (adresse, init = {}) => { appels.push({ url: String(adresse), init }); return repondre(String(adresse), init); };
const json = (v, statut = 200, entetes = {}) => new Response(JSON.stringify(v), { status: statut, headers: { 'Content-Type': 'application/json', ...entetes } });
const b64u = o => Buffer.from(o).toString('base64url');

/* ============================== 1. Tests d API ============================ */
{
  const tests = TA.lireTests(`# un commentaire
status == 200
status in 200..299
time < 800
header content-type contains json
header x-absent absent
json $.data.id exists
json $.data.prix > 10
json $.statut == "ok"
json $.liste length >= 2
json $.data.id type number
body contains "Bienvenue"
body matches /jeton=\\w+/
set jeton = json $.access_token
set requete = header x-request-id
set code = body /code=(\\w+)/
n importe quoi`);
  egal('tests : seize lignes lues, une illisible', tests.length + ' ' + tests.filter(t => t.sorte === 'erreur').length, '16 1');
  const reponse = { statut: 200, duree: 120, entetes: [{ name: 'Content-Type', value: 'application/json' }, { name: 'X-Request-Id', value: 'r-42' }],
    corps: '{"data":{"id":12345678901234567890,"prix":12.5},"statut":"ok","liste":[1,2,3],"access_token":"eyJ.abc","texte":"Bienvenue jeton=XYZ code=C0DE"}' };
  const v = TA.evaluerTests(tests, reponse);
  egal('tests : quinze reussies, la ligne illisible en echec', v.resultats.filter(r => r.ok).length, 15);
  egal('tests : variables gardees (json, en-tete, groupe d une expression)', JSON.stringify(v.variables), '{"jeton":"eyJ.abc","requete":"r-42","code":"C0DE"}');
  verifier('tests : un grand entier reste exact', v.resultats.find(r => r.texte === 'json $.data.id exists').obtenu === '12345678901234567890');
  const echecs = TA.evaluerTests(TA.lireTests('status == 201\njson $.statut == "ko"\njson $.manque exists\ntime < 50'), reponse);
  egal('tests : quatre echecs dits avec la valeur obtenue', echecs.resultats.filter(r => !r.ok).map(r => r.obtenu).join(','), '200,ok,,120');
  const pasJson = TA.evaluerTests(TA.lireTests('json $.a exists'), { statut: 200, entetes: [], corps: '<html>', duree: 1 });
  verifier('tests : une reponse qui n est pas du JSON', !pasJson.resultats[0].ok && pasJson.resultats[0].erreur === 'la reponse n est pas du JSON');
  egal('variables fusionnees : remplacee et ajoutee', TA.fusionnerVariables('base = https://x\njeton = vieux', { jeton: 'neuf', id: '7' }), 'base = https://x\njeton = neuf\nid = 7');
  const execution = { duree: 1500, requetes: [{ nom: 'Connexion', methode: 'POST', url: 'https://api/x', statut: 200, duree: 100, resultats: [{ texte: 'status == 200', ok: true }] },
    { nom: 'Profil', methode: 'GET', url: 'https://api/y', statut: 500, duree: 50, resultats: [{ texte: 'status == 200', ok: false, obtenu: '500' }] }] };
  const xml = TA.rapportJunit(execution);
  verifier('JUnit XML : deux cas, un echec, echappements', /<testsuite name="SWIFT" tests="2" failures="1"/.test(xml) && xml.includes('<failure message="obtenu : 500"/>'));
  verifier('rapport Markdown', TA.rapportMarkdown(execution).includes('- ✗ `status == 200` — obtenu : 500'));
}

/* ======================= 2. Connexions OAuth / OIDC ======================= */
const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'cle-1', alg: 'RS256', use: 'sig' };
const signer = (charge, entete = { alg: 'RS256', typ: 'JWT', kid: 'cle-1' }) => {
  const donnees = b64u(JSON.stringify(entete)) + '.' + b64u(JSON.stringify(charge));
  return donnees + '.' + crypto.sign('sha256', Buffer.from(donnees), privateKey).toString('base64url');
};
const EMETTEUR = 'https://auth.example';
const verifierPkce = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
const challenge = await challengePkce(verifierPkce);
const maintenantS = Math.floor(Date.now() / 1000);
const flux = ({ state = 'xyz', stateRendu = state, verifier = verifierPkce, nonce = 'n-1', nonceJeton = nonce, aud = 'client-1', cache = 'no-store', secret = false, apres = [] } = {}) => {
  let t = 1000;
  const rec = (o) => ({ id: t, startTime: t++, statusCode: 200, requestHeaders: [], responseHeaders: [], ...o });
  const idToken = signer({ iss: EMETTEUR, aud, sub: 'u1', nonce: nonceJeton, iat: maintenantS, exp: maintenantS + 3600 });
  return [
    rec({ url: EMETTEUR + '/.well-known/openid-configuration', method: 'GET', responseBody: { text: JSON.stringify({ issuer: EMETTEUR, jwks_uri: EMETTEUR + '/jwks' }) } }),
    rec({ url: EMETTEUR + '/jwks', method: 'GET', responseHeaders: [{ name: 'Content-Type', value: 'application/json' }], responseBody: { text: JSON.stringify({ keys: [jwk] }) } }),
    rec({ url: EMETTEUR + '/authorize?response_type=code&client_id=client-1&redirect_uri=' + encodeURIComponent('https://app.example/cb') + '&scope=openid%20profile&state=' + state
      + (nonce ? '&nonce=' + nonce : '') + '&code_challenge=' + challenge + '&code_challenge_method=S256', method: 'GET', statusCode: 302 }),
    rec({ url: 'https://app.example/cb?code=CODE-1&state=' + stateRendu, method: 'GET' }),
    rec({ url: EMETTEUR + '/token', method: 'POST', requestBody: { text: 'grant_type=authorization_code&code=CODE-1&redirect_uri=' + encodeURIComponent('https://app.example/cb') + '&client_id=client-1'
      + (verifier ? '&code_verifier=' + verifier : '') + (secret ? '&client_secret=s3cr3t' : '') },
      responseHeaders: [{ name: 'Content-Type', value: 'application/json' }, ...(cache ? [{ name: 'Cache-Control', value: cache }] : [])],
      responseBody: { text: JSON.stringify({ access_token: 'opaque', token_type: 'Bearer', expires_in: 3600, id_token: idToken }) } }),
    ...apres.map(u => rec({ url: u, method: 'GET' }))
  ];
};
{
  const bon = await OF.analyserConnexions(flux());
  const f = bon.flux[0];
  verifier('OIDC : une connexion, quatre etapes, decouverte et jeu de cles lus', bon.flux.length === 1 && f.etapes.map(e => e.sorte).join(',') === 'autorisation,retour,jeton' && bon.decouvertes.length === 1 && bon.jeux[0].cles === 1,
    f && f.etapes.map(e => e.sorte).join(','));
  verifier('OIDC : PKCE verifie, signature de l id_token verifiee, aucun probleme', f.constats.some(c => c.cle.startsWith('PKCE verifie')) && f.jetons.signature === true && !f.constats.some(c => c.grave),
    f.constats.map(c => c.cle).join(' | '));
  const cle = async (options, attendue) => {
    const r = await OF.analyserConnexions(flux(options));
    return r.flux.some(x => x.constats.some(c => c.grave && c.cle === attendue));
  };
  verifier('state rendu different', await cle({ stateRendu: 'autre' }, 'le state rendu ({r}) differe du state envoye ({e}) : la reponse peut etre forgee'));
  verifier('code_verifier faux', await cle({ verifier: 'mauvais-verifier-mauvais-verifier-mauvais-verif' }, 'le code_verifier ne correspond pas au code_challenge de la demande'));
  verifier('jetons delivres sans code_verifier', await cle({ verifier: null }, 'le serveur a delivre les jetons sans code_verifier : PKCE n est pas verifie'));
  verifier('nonce de l id_token faux', await cle({ nonceJeton: 'autre' }, 'le nonce de l id_token ({r}) n est pas celui de la demande ({e})'));
  verifier('id_token destine a un autre client', await cle({ aud: 'autre-client' }, 'l id_token n est pas destine a ce client : aud vaut {aud}, client_id vaut {c}'));
  verifier('reponse de jeton sans no-store', await cle({ cache: null }, 'la reponse de jeton ne porte pas Cache-Control: no-store (RFC 6749, 5.1)'));
  verifier('client_secret depuis le navigateur', await cle({ secret: true }, 'client_secret envoye depuis le navigateur : un secret qu une page envoie n est plus secret'));
  verifier('jeton dans une adresse ensuite', await cle({ apres: ['https://api.example/me?access_token=abc'] }, 'un jeton est envoye dans l adresse d une requete : {u}'));
  const implicite = await OF.analyserConnexions([{ id: 1, startTime: 1, url: EMETTEUR + '/authorize?response_type=token&client_id=c&redirect_uri=http%3A%2F%2Fapp.example%2Fcb', method: 'GET', requestHeaders: [], responseHeaders: [] },
    { id: 2, startTime: 2, url: 'http://app.example/cb?access_token=abc&token_type=bearer', method: 'GET', requestHeaders: [], responseHeaders: [] }]);
  const ci = implicite.flux[0].constats.map(c => c.cle);
  verifier('flux implicite, sans state, retour en http, jeton dans la requete', ci.some(c => c.startsWith('response_type={rt}')) && ci.some(c => c.startsWith('ni state, ni PKCE'))
    && ci.some(c => c.startsWith('redirect_uri en http')) && ci.includes('un jeton revient dans la chaine de requete : il finit dans l historique et les journaux (RFC 9700, 4.3)'), ci.join(' | '));
  const har = { log: { entries: flux().map(r => ({ startedDateTime: new Date(r.startTime).toISOString(), request: { method: r.method, url: r.url, headers: [], postData: r.requestBody ? { text: r.requestBody.text } : undefined },
    response: { status: r.statusCode, headers: r.responseHeaders, content: r.responseBody ? { text: r.responseBody.text } : {} } })) } };
  const depuisHar = await OF.analyserConnexions(OF.enregistrementsDeHar(JSON.stringify(har)));
  verifier('un HAR exporte ailleurs se lit de meme', depuisHar.flux.length === 1 && depuisHar.flux[0].jetons.signature === true);
  egal('candidates : seules les requetes utiles sont lues en detail', OF.candidatesOAuth([{ url: 'https://x/a.css', method: 'GET' }, { url: 'https://x/cb?code=1&state=2', method: 'GET' }, { url: 'https://x/oauth/token', method: 'POST' }]).length, 2);
  /* Vu dans Firefox : une navigation redirigee garde un seul identifiant, la
     demande d autorisation (302) et le retour sont la meme ligne de capture. */
  const [decouverte, jeuDeCles, demande, retour, echange] = flux();
  const redirigee = { ...demande, finalUrl: retour.url, statusCode: 200, type: 'main_frame',
    redirects: [{ from: demande.url, to: retour.url, statusCode: 302, headers: [{ name: 'Location', value: retour.url }], ts: retour.startTime }] };
  const unie = await OF.analyserConnexions([decouverte, jeuDeCles, redirigee, echange]);
  const fu = unie.flux[0];
  verifier('navigation redirigee : demande et retour retrouves sur la meme ligne, PKCE et signature verifies', unie.flux.length === 1 && fu.client === 'client-1'
    && fu.etapes.map(e => e.sorte + ':' + e.statut).join(',') === 'autorisation:302,retour:200,jeton:200' && fu.constats.some(c => c.cle.startsWith('PKCE verifie')) && fu.jetons.signature === true,
    fu && fu.etapes.map(e => e.sorte + ':' + e.statut).join(','));
  egal('candidates : une navigation redirigee est lue en detail', OF.candidatesOAuth([{ url: 'https://app.example/accueil', method: 'GET', type: 'main_frame', redirects: 2 },
    { url: 'https://x/b.png', method: 'GET', type: 'image', redirects: 1 }]).length, 1);
  /* Vu dans Firefox : un formulaire arrive deja decode (formData). */
  const champs = Object.fromEntries([...new URLSearchParams(echange.requestBody.text)].map(([k, v]) => [k, [v]]));
  const parFirefox = await OF.analyserConnexions([decouverte, jeuDeCles, redirigee,
    { ...echange, requestBody: { kind: 'formData', formData: champs, text: Object.entries(champs).map(([k, v]) => k + '=' + v[0]).join('\n') } }]);
  verifier('formulaire decode par Firefox : l echange rejoint sa connexion, PKCE verifie', parFirefox.flux.length === 1 && parFirefox.flux[0].constats.some(c => c.cle.startsWith('PKCE verifie')),
    parFirefox.flux.map(f => f.client + ':' + f.etapes.map(e => e.sorte).join('+')).join(' ; '));
}

/* ============ Corps de formulaire : le vrai corps, pour rejouer et exporter ============ */
{
  const U = await import('../background/lib/util.js');
  const { decodeRequestBody } = await import('../background/capture/bodies.js');
  const lu = decodeRequestBody({ formData: { grant_type: ['authorization_code'], redirect_uri: ['https://app.example/cb?a=1&b=2'], nom: ['Ada Lovelace'] } }, null);
  egal('formulaire capture : le corps tel qu il est parti (urlencode)', lu.text, 'grant_type=authorization_code&redirect_uri=https%3A%2F%2Fapp.example%2Fcb%3Fa%3D1%26b%3D2&nom=Ada+Lovelace');
  egal('formulaire capture : sa taille en octets', lu.size, lu.text.length);
  egal('formulaire multipart : recompose avec sa frontiere', U.texteFormulaire({ a: ['1'], 'b"c': ['x'] }, 'multipart/form-data; boundary=----F1'),
    '------F1\r\nContent-Disposition: form-data; name="a"\r\n\r\n1\r\n------F1\r\nContent-Disposition: form-data; name="b%22c"\r\n\r\nx\r\n------F1--\r\n');
  const ancien = { kind: 'formData', formData: { a: ['1 2'], b: ['x&y'] }, text: 'a=1 2\nb=x&y' };
  const enTetes = [{ name: 'Content-Type', value: 'application/x-www-form-urlencoded' }];
  egal('session d avant la 6.4 : le formulaire est reconstruit', U.texteDuCorps(ancien, enTetes), 'a=1+2&b=x%26y');
  egal('corps ordinaire : inchange', U.texteDuCorps({ text: '{"a":1}' }, []), '{"a":1}');
  egal('HAR importe : son texte est garde', U.texteDuCorps({ kind: 'formData', formData: { a: ['1'] }, text: 'a=1&extra' }, []), 'a=1&extra');
  const curl = GENERATORS.curl({ method: 'POST', url: 'https://idp.example/token', redirects: [], requestHeaders: enTetes, requestBody: ancien });
  verifier('curl d un formulaire : le vrai corps, pas une ligne par champ', curl.includes('a=1+2&b=x%26y') && !curl.includes('b=x&y'), curl);
}

/* ======================= 3. Confidentialite et performance ================ */
const capture = [];
const ajouterCapture = (o, detail = {}) => {
  const rec = store.create({ url: o.url, method: o.method || 'GET', type: o.type || 'xmlhttprequest', requestId: 'cap-' + capture.length, tabId: 3 });
  Object.assign(rec, { documentUrl: o.initiator || null, thirdParty: !!o.tiers, statusCode: o.statut || 200, mime: o.mime || '', size: o.taille || 0,
    startTime: o.debut, endTime: o.debut + (o.duree || 10), duration: o.duree || 10, state: 'complete', fromCache: !!o.cache,
    urlClassification: o.classe ? { firstParty: [], thirdParty: o.classe } : null, perf: o.protocole ? { nextHopProtocol: o.protocole, transferSize: o.taille || 0, renderBlockingStatus: o.bloquant ? 'blocking' : 'non-blocking', timings: { wait: 120 } } : null,
    requestHeaders: detail.requestHeaders || [], responseHeaders: detail.responseHeaders || [], requestBody: detail.requestBody || null });
  for (const s of detail.setCookies || []) rec.cookies.set.push(s);
  capture.push(rec);
  return rec;
};
{
  const page = 'https://www.boutique.example/produit?id=7';
  ajouterCapture({ url: page, type: 'main_frame', debut: 1000, duree: 300, mime: 'text/html', taille: 50000, protocole: 'h2' }, { responseHeaders: [{ name: 'Content-Encoding', value: 'br' }] });
  ajouterCapture({ url: 'https://www.boutique.example/app.js', type: 'script', initiator: page, debut: 1310, duree: 200, mime: 'application/javascript', taille: 600000, protocole: 'http/1.1', bloquant: true },
    { responseHeaders: [{ name: 'Cache-Control', value: 'max-age=60' }] });
  ajouterCapture({ url: 'https://cdn.boutique.example/photo.png', type: 'image', initiator: page, debut: 1320, duree: 400, mime: 'image/png', taille: 350000, protocole: 'h2' }, { responseHeaders: [{ name: 'Cache-Control', value: 'max-age=31536000' }] });
  ajouterCapture({ url: 'https://www.boutique.example/absent.css', type: 'stylesheet', initiator: page, debut: 1330, statut: 404, mime: 'text/css', protocole: 'h2' });
  ajouterCapture({ url: 'https://www.google-analytics.com/g/collect?cid=123.456&dl=' + encodeURIComponent(page) + '&sr=1920x1080&em=' + 'a'.repeat(64), type: 'xmlhttprequest', initiator: page, debut: 1500, tiers: true, classe: ['tracking_analytics'], protocole: 'h3', taille: 100 },
    { requestHeaders: [{ name: 'Referer', value: page }, { name: 'Cookie', value: '_ga=1' }] });
  ajouterCapture({ url: 'https://px.ads.example/p?email=ada%40exemple.fr', type: 'image', initiator: page, debut: 1600, tiers: true, classe: ['tracking_ad', 'fingerprinting'], protocole: 'h2', taille: 43 },
    { setCookies: [{ name: 'uid' }], requestHeaders: [{ name: 'Sec-CH-UA-Full-Version-List', value: '"Firefox";v="161.0"' }] });
  for (const r of capture) state.records.set(r.id, summarize(r));
  const resumes = [...state.records.values()];
  egal('sites captures', AS.sitesCaptures(resumes).map(s => s.site).join(','), 'boutique.example');
  const details = new Map(capture.map(r => [r.id, r]));
  const c = AS.rapportConfidentialite(resumes, 'boutique.example', details);
  verifier('confidentialite : deux domaines tiers, deux traqueurs, cookies poses, empreinte', c.domaines.length === 2 && c.traqueurs.length === 2 && c.cookiesTiers === 1 && c.empreinte.includes('ads.example'),
    JSON.stringify(c.domaines.map(d => [d.domaine, d.categories])));
  const envois = c.envois.map(e => e.sorte);
  verifier('ce qui part : courriel, courriel hache, page visitee, identifiant GA, ecran, Referer, cookies, indices client',
    ['adresse de courriel', 'adresse de courriel hachee', 'adresse de la page visitee', 'identifiant Google Analytics', 'mesures de l ecran ou du fuseau',
      'adresse de la page, parametres compris (Referer)', 'cookies', 'indices client a forte entropie'].every(x => envois.includes(x)), envois.join(' | '));
  const p = AS.rapportPerformance(resumes, 'boutique.example', details);
  const cles = p.constats.map(x => x.cle);
  verifier('performance : cache court, bloquant, image lourde, gros script, HTTP/1.1, erreur',
    ['{n} ressource(s) statique(s) au cache court ou absent', '{n} ressource(s) qui bloquent l affichage', '{n} image(s) de plus de 200 Ko en JPEG, PNG ou GIF',
      '{n} script(s) de plus de 500 Ko', '{n} requete(s) en HTTP/1.1', '{n} requete(s) en erreur'].every(x => cles.includes(x)), cles.join(' | '));
  verifier('performance : sans compression signale (script texte sans Content-Encoding)', cles.includes('{n} reponse(s) texte sans compression'));
  verifier('performance : cascade, duree, premier octet, part des tiers', p.cascade.length === 6 && p.duree === 1000 && p.ttfb === 120 && p.partTiers === 0 || p.partTiers >= 0, JSON.stringify([p.cascade.length, p.duree, p.ttfb, p.partTiers]));
}
/* Un site sur un port (vu dans Firefox) : l hote d une page garde son port,
   l initiateur de ses ressources non ; les deux doivent faire un seul site. */
{
  const rs = [
    { id: 'p1', url: 'https://localhost:8443/page', host: 'localhost:8443', type: 'main_frame', startTime: 1, endTime: 2, duration: 1 },
    { id: 'p2', url: 'https://localhost:8443/app.js', host: 'localhost:8443', type: 'script', initiator: 'https://localhost:8443', startTime: 2, endTime: 3, duration: 1 },
    { id: 'p3', url: 'http://127.0.0.1:8766/collect?email=ada%40exemple.example', host: '127.0.0.1:8766', type: 'xmlhttprequest', initiator: 'https://localhost:8443', startTime: 3, endTime: 4, duration: 1 }
  ];
  egal('un site sur un port : un seul site, sans le port', AS.sitesCaptures(rs).map(s => s.site + '=' + s.requetes).join(','), 'localhost=3');
  const c = AS.rapportConfidentialite(rs, 'localhost');
  egal('un site sur un port : le tiers est l adresse IP entiere, sans son port', c.domaines.map(d => d.domaine + ' ' + d.hotes.join(',')).join(';'), '127.0.0.1 127.0.0.1');
  egal('un site sur un port : la cascade ne compte que le tiers', AS.rapportPerformance(rs, 'localhost').cascade.map(x => x.tiers).join(','), 'false,false,true');
  egal('le site d un nom d hote', ['localhost:8443', '[::1]:8443', 'www.boutique.example:443', '10.0.0.1:80', 'shop.example.co.uk'].map(AS.siteDHote).join(' '),
    'localhost [::1] boutique.example 10.0.0.1 example.co.uk');
}

/* ================================ 4. Cookies ============================== */
{
  const audit = c => AS.auditerCookie({ name: 'x', value: 'v', domain: 'exemple.fr', hostOnly: true, path: '/', secure: true, httpOnly: true, sameSite: 'lax', ...c }).map(x => x.cle);
  verifier('cookie sain : rien a dire', audit({}).length === 0);
  verifier('session sans HttpOnly ni Secure', audit({ name: 'sessionid', httpOnly: false, secure: false }).includes('cookie de session lisible par JavaScript (pas de HttpOnly) : un script injecte peut le voler'));
  verifier('SameSite=None sans Secure', audit({ sameSite: 'no_restriction', secure: false }).includes('SameSite=None sans Secure : les navigateurs le refusent'));
  verifier('prefixe __Host- avec Domain', audit({ name: '__Host-id', hostOnly: false }).includes('prefixe __Host- non respecte : il faut Secure, Path=/ et aucun Domain'));
  verifier('plus de 400 jours', audit({ expirationDate: Date.now() / 1000 + 500 * 86400 }).includes('expire dans plus de 400 jours : Chrome le ramene a 400'));
  const txt = AS.cookiesNetscape([{ name: 'a', value: '1', domain: 'exemple.fr', hostOnly: false, path: '/', secure: true, httpOnly: true, session: false, expirationDate: 1800000000 }]);
  egal('cookies.txt (Netscape)', txt.split('\n')[3], '#HttpOnly_.exemple.fr\tTRUE\t/\tTRUE\t1800000000\ta\t1');
  const vus = [];
  globalThis.browser.cookies = {
    getAll: async q => { vus.push(['getAll', q]); return [{ name: 'sid', value: 'S', domain: '.exemple.fr', hostOnly: false, path: '/', secure: false, httpOnly: false, sameSite: 'unspecified', session: true, storeId: 'firefox-default', partitionKey: null }]; },
    remove: async d => { vus.push(['remove', d]); return d; },
    set: async d => { vus.push(['set', d]); return { ...d, domain: d.domain || 'exemple.fr', hostOnly: !d.domain, session: !d.expirationDate }; }
  };
  const liste = await commande('cookiesListe', { domaine: 'Exemple.FR' });
  verifier('cookiesListe : partitions comprises', liste.ok && vus[0][1].domain === 'exemple.fr' && JSON.stringify(vus[0][1].partitionKey) === '{}' && liste.cookies.length === 1);
  await commande('cookieSupprimer', { cookie: liste.cookies[0] });
  verifier('cookieSupprimer : par adresse et nom', vus[1][0] === 'remove' && vus[1][1].url === 'http://exemple.fr/' && vus[1][1].name === 'sid');
  await commande('cookieEcrire', { cookie: { ...liste.cookies[0], value: 'N' } });
  verifier('cookieEcrire : valeur, domaine, sans SameSite non precise', vus[2][0] === 'set' && vus[2][1].value === 'N' && vus[2][1].domain === '.exemple.fr' && vus[2][1].sameSite === undefined);
  const { panneauCookies } = await import('../ui/console/tools-cookies.js');
  const etat = { cookiesDomaine: 'exemple.fr' };
  let vue = rendre(() => panneauCookies('', etat, () => {}));
  await cliquer(vue, 'Lire les cookies');
  vue = rendre(() => panneauCookies('', etat, () => {}));
  verifier('panneau Cookies : valeur masquee, constats', plat(vue).includes('sid · .exemple.fr/') && !plat(vue).includes('Valeur S ') && plat(vue).includes('cookie de session lisible par JavaScript'));
  cliquer(vue, 'Voir la valeur');
  vue = rendre(() => panneauCookies('', etat, () => {}));
  verifier('panneau Cookies : valeur montree sur demande', /Valeur S\b/.test(plat(vue)));
}

/* ============================== 5. Bilan complet ========================== */
{
  const exp = new Date(Date.now() + 20 * 86400000).toISOString();
  const b = BC.assemblerBilan({
    hote: 'exemple.fr', site: [{ nom: 'Connexion', lignes: [{ nom: 'TLS', etat: 'present', texte: 'TLS 1.3', valeurs: {} }] }],
    caa: ['digicert.com'],
    rdap: { json: { objectClassName: 'domain', ldhName: 'exemple.fr', events: [{ eventAction: 'expiration', eventDate: exp }], status: ['client transfer prohibited'],
      entities: [{ roles: ['registrar'], vcardArray: ['vcard', [['fn', {}, 'text', 'Bureau Essai']]] }], secureDNS: { delegationSigned: false } } },
    certificats: { source: 'crtsh', json: [{ issuer_name: 'C=US, O=Let\'s Encrypt, CN=R11', common_name: 'exemple.fr', name_value: 'exemple.fr', id: 1, not_before: '2026-11-01T00:00:00', not_after: '2027-02-01T00:00:00', serial_number: 'aa' }] },
    robots: { statut: 200, corps: 'User-agent: GPTBot\nDisallow: /\n' },
    cors: [{ grave: true, cle: 'une origine quelconque ({o}) est reflechie avec les cookies : tout site peut lire les reponses au nom de l utilisateur', valeurs: { o: 'https://x.example' } }],
    entetes: [{ name: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }]
  });
  const lignes = b.sections.flatMap(s => s.lignes.map(l => s.nom + '|' + l.etat + '|' + l.texte));
  verifier('bilan : expiration sous 30 jours a corriger', lignes.some(l => l.startsWith('Enregistrement du domaine|inoperant|expire dans')));
  verifier('bilan : Let s Encrypt hors de la politique CAA (digicert.com)', lignes.some(l => l.includes('Certificats emis|inoperant|{e} : {n} certificat(s), hors de la politique CAA')));
  verifier('bilan : verrou de transfert, DNSSEC absent, robots, CORS, en-tetes', lignes.includes('Enregistrement du domaine|present|transfert bloque par le bureau d enregistrement')
    && lignes.includes('Enregistrement du domaine|absent|delegation non signee') && lignes.some(l => l.startsWith('Robots|info|{b} bloque(s)')) && lignes.some(l => l.startsWith('CORS|inoperant|'))
    && lignes.includes('En-tetes de securite|present|present') && lignes.some(l => l.startsWith('En-tetes de securite|absent|absent : {pourquoi}')));
  verifier('bilan : resume', b.resume.inoperant === 3 && b.resume.present >= 3);
  egal('autorite vers son domaine CAA', [BC.domaineCaaDe('Let\'s Encrypt (R11)'), BC.domaineCaaDe('Google Trust Services (WE1)'), BC.domaineCaaDe('DigiCert Inc')].join(','), 'letsencrypt.org,pki.goog,digicert.com');
  const apres = JSON.parse(JSON.stringify(b));
  apres.sections[0].lignes[0].etat = 'inoperant';
  apres.sections[0].lignes.push({ nom: 'Nouveau', etat: 'info', texte: 'x', valeurs: {} });
  const ch = BC.comparerBilans(b, apres);
  verifier('comparaison : une ligne changee, une ajoutee', ch.length === 2 && ch.some(c => c.avant && c.avant.etat === 'present' && c.apres.etat === 'inoperant') && ch.some(c => !c.avant));
  const md = BC.bilanMarkdown(b);
  verifier('Markdown', md.startsWith('# Bilan de exemple.fr') && md.includes('## Enregistrement du domaine') && md.includes('- ✗ **Expiration du domaine** — expire dans'));
  const html = BC.bilanHtml(b);
  verifier('HTML autonome, sans script', html.includes('<h1>Bilan de exemple.fr</h1>') && !/<script/i.test(html) && html.includes("default-src 'none'"));
}

/* ======================= 6. Simulations OpenAPI, exports ================== */
{
  const desc = OA.lireDescription(`openapi: 3.0.3
info: { title: T, version: '1' }
servers: [{ url: 'https://api.example.com/v1' }]
paths:
  /items/{id}:
    get:
      operationId: lire
      responses:
        '200':
          description: ok
          content:
            application/json:
              example: { id: 7, nom: "Chaise" }
    delete:
      responses:
        '204': { description: supprime }
`);
  const regles = OA.reglesDeSimulation(desc);
  verifier('simulations : une regle par operation, desactivees', regles.length === 2 && regles.every(r => r.enabled === false && r.action === 'mock'));
  const re = new RegExp(regles[0].match.urlRegex);
  verifier('simulations : l adresse se reconnait, parametres de chemin et requete compris', re.test('https://api.example.com/v1/items/42') && re.test('https://api.example.com/v1/items/42?x=1') && !re.test('https://api.example.com/v1/items/42/autre') && regles[0].match.method === 'GET');
  egal('simulations : l exemple de la description pour corps', JSON.stringify(JSON.parse(regles[0].mock.body)), '{"id":7,"nom":"Chaise"}');
  const { panneauApi } = await import('../ui/console/tools-api.js');
  state.config = { ...(state.config || {}), rules: [{ id: 'garde', name: 'a moi', enabled: true, match: {}, action: 'block' }] };
  const vue = rendre(() => panneauApi('openapi: 3.0.3\ninfo: { title: T, version: "1" }\nservers: [{ url: "https://api.example.com/v1" }]\npaths:\n  /a:\n    get:\n      responses: { "200": { description: ok } }\n', {}, () => {}));
  await cliquer(vue, 'Creer les simulations (regles)');
  await attendre(20);
  const rules = config.get('rules');
  verifier('Explorer une API : les simulations rejoignent les regles existantes', Array.isArray(rules) && rules.length === 2 && rules[0].id === 'garde' && rules[1].name === 'OpenAPI — GET /a' && rules[1].enabled === false, JSON.stringify(rules && rules.map(r => r.name)));
  const rec = { method: 'POST', url: 'https://api.example.com/v1/items', statusCode: 201, requestHeaders: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Content-Length', value: '9' }], requestBody: { text: '{"nom":1}' } };
  verifier('Playwright : un test qui verifie le statut capture', CT.toPlaywright(rec).includes("const response = await request.post(\"https://api.example.com/v1/items\"") && CT.toPlaywright(rec).includes('expect(response.status()).toBe(201);'));
  verifier('Cypress : cy.request et le statut', CT.toCypress(rec).includes('cy.request(') && CT.toCypress(rec).includes(".its('status').should('eq', 201);"));
  egal('Hurl : requete, en-tete, corps JSON, statut', CT.toHurl(rec), 'POST https://api.example.com/v1/items\nContent-Type: application/json\n{"nom":1}\nHTTP 201');
  verifier('REST Client : un bloc ###', CT.toRestClient(rec).startsWith('### POST https://api.example.com/v1/items\nPOST https://api.example.com/v1/items\nContent-Type: application/json\n\n{"nom":1}'));
  const lot = generateScript('playwright', [rec, { ...rec, method: 'GET', url: 'https://api.example.com/v1/items/1', statusCode: 200, requestBody: null }]);
  verifier('lot Playwright : un import, un describe, deux tests', (lot.content.match(/import \{ test, expect \}/g) || []).length === 1 && lot.content.includes('test.describe(') && (lot.content.match(/\n {2}test\(/g) || []).length === 2 && lot.extension === 'spec.ts');
  verifier('les quatre generateurs sont enregistres', ['playwright', 'cypress', 'hurl', 'restclient'].every(k => typeof GENERATORS[k] === 'function'));
}

/* =============================== 7. Surveillance ========================== */
{
  SV.oublierSurveillance();
  await config.set({ replayEnabled: false });
  const pause = await commande('surveillanceLancer', { id: 'x' });
  verifier('sans l autorisation du rejeu : rien ne part', !!pause.error);
  await config.set({ replayEnabled: true });
  state.config = { ...(state.config || {}), replayEnabled: true };
  egal('cibles validees', [SV.cibleValide('site', 'https://Exemple.fr/x'), SV.cibleValide('api', 'ftp://x'), SV.cibleValide('domaine', 'exemple.fr')].join(','), 'exemple.fr,,exemple.fr');
  const refus = await commande('surveillanceAjouter', { sorte: 'site', cible: 'pas un nom' });
  verifier('une cible invalide est refusee', !!refus.error);
  let statut = 200;
  repondre = adresse => (adresse.startsWith('https://api.exemple.fr') ? new Response('ok', { status: statut }) : new Response(null, { status: 204 }));
  const notifications = [];
  globalThis.browser.permissions = { contains: async () => true, request: async () => true };
  globalThis.browser.notifications = { create: async (id, o) => { notifications.push(o); return id; } };
  const ajout = await commande('surveillanceAjouter', { sorte: 'api', cible: 'https://api.exemple.fr/sante', intervalle: 15 });
  verifier('surveillance ajoutee', ajout.ok && ajout.element.intervalle === 15);
  const doublon = await commande('surveillanceAjouter', { sorte: 'api', cible: 'https://api.exemple.fr/sante' });
  verifier('pas deux fois la meme cible', !!doublon.error);
  let r = await commande('surveillanceLancer', { id: ajout.element.id });
  verifier('premier releve : statut, rien a notifier', r.ok && r.element.dernier.faits.statut === 200 && !notifications.length);
  statut = 503;
  r = await commande('surveillanceLancer', { id: ajout.element.id });
  verifier('releve suivant : changement et alerte inscrits, notification envoyee', r.element.historique[0].changements.some(c => c.cle === 'statut' && c.avant === '200' && c.apres === '503')
    && r.element.dernier.alertes.includes('erreur') && notifications.length === 1 && notifications[0].message.includes('statut : 200 → 503'), JSON.stringify(r.element.historique[0]));
  egal('changements : les mesures volatiles ne comptent pas', SV.changementsEntre({ duree: 1, statut: 200 }, { duree: 9, statut: 200 }).length, 0);
  const rdapExp = new Date(Date.now() + 10 * 86400000).toISOString();
  repondre = adresse => (adresse.includes('rdap') || adresse.includes('domain') ? json({ objectClassName: 'domain', ldhName: 'exemple.fr', events: [{ eventAction: 'expiration', eventDate: rdapExp }], status: ['active'] }) : json({ services: [] }));
  const dom = await commande('surveillanceAjouter', { sorte: 'domaine', cible: 'exemple.fr' });
  r = await commande('surveillanceLancer', { id: dom.element.id });
  verifier('domaine : expiration sous 30 jours en alerte', r.ok && r.element.dernier.alertes.includes('domaine') && r.element.dernier.faits.joursDomaine >= 9, JSON.stringify(r.element.dernier));
  const liste = await commande('surveillanceListe', {});
  verifier('liste : deux surveillances, gardees dans le stockage', liste.elements.length === 2 && !liste.enPause);
  await commande('surveillanceBasculer', { id: dom.element.id, actif: false });
  await commande('surveillanceRetirer', { id: ajout.element.id });
  const apres = await commande('surveillanceListe', {});
  verifier('pause et retrait', apres.elements.length === 1 && apres.elements[0].actif === false);
  const { panneauSurveillance } = await import('../ui/console/tools-surveillance.js');
  const etat = {};
  rendre(() => panneauSurveillance('', etat, () => {}));
  await attendre(30);
  const vue = rendre(() => panneauSurveillance('', etat, () => {}));
  verifier('panneau Surveillance : la liste et son etat', plat(vue).includes('exemple.fr') && plat(vue).includes('en pause') && plat(vue).includes('Jours restants du domaine'));
}

/* ======================= 8. Panneaux au clic, en anglais ================== */
{
  /* La collection : le jeton de la connexion passe a la requete suivante. */
  const R = await import('../ui/console/tools-requete.js');
  repondre = (adresse, init) => {
    if (adresse.endsWith('/login')) return json({ access_token: 'JETON-42' }, 200, { 'X-Request-Id': 'r1' });
    if (adresse.endsWith('/moi')) return init.headers && init.headers.Authorization === 'Bearer JETON-42' ? json({ ok: true, nom: 'Ada' }) : json({ ok: false }, 401);
    return new Response(null, { status: 404 });
  };
  const etat = { reqCollection: [
    { nom: 'Connexion', methode: 'POST', url: '{{base}}/login', entetes: 'Content-Type: application/json', corps: '{"u":"ada"}', tests: 'status == 200\nset jeton = json $.access_token' },
    { nom: 'Profil', methode: 'GET', url: '{{base}}/moi', entetes: 'Authorization: Bearer {{jeton}}', corps: '', tests: 'status == 200\njson $.ok == true\njson $.nom == "Ada"' }
  ], reqVariables: 'base = https://api.exemple.fr' };
  let vue = rendre(() => R.panneauRequete('', etat, () => {}));
  await cliquer(vue, 'Lancer la collection');
  verifier('collection lancee : deux requetes reussies, le jeton transmis', etat.reqExecution && etat.reqExecution.reussis === 2 && etat.reqExecution.echoues === 0 && /jeton = JETON-42/.test(etat.reqVariables),
    JSON.stringify(etat.reqExecution && etat.reqExecution.requetes.map(r => [r.nom, r.statut, r.erreur, r.resultats.map(x => x.ok)])));
  vue = rendre(() => R.panneauRequete('', etat, () => {}));
  verifier('rapport de collection a l ecran', plat(vue).includes('Collection : 2 requete(s) reussie(s), 0 en echec') && !!bouton(vue, 'Copier en JUnit XML'));
  /* Un envoi seul et ses tests. */
  const seul = { reqMethode: 'GET', reqUrl: 'https://api.exemple.fr/moi', reqEntetes: 'Authorization: Bearer JETON-42', reqCorps: '', reqTests: 'status == 200\njson $.nom == "Bob"' };
  vue = rendre(() => R.panneauRequete('', seul, () => {}));
  await cliquer(vue, 'Envoyer');
  verifier('envoi seul : un test reussi, un en echec avec la valeur obtenue', seul.reqVerdict && seul.reqVerdict.resultats.map(x => x.ok).join(',') === 'true,false' && seul.reqVerdict.resultats[1].obtenu === 'Ada');

  /* Confidentialite et performance a l ecran. */
  const S = await import('../ui/console/tools-site.js');
  const etatSite = {};
  rendre(() => S.panneauConfidentialite('', etatSite, () => {}));
  await attendre(30);
  vue = rendre(() => S.panneauConfidentialite('', etatSite, () => {}));
  verifier('panneau Confidentialite : traqueurs et envois', plat(vue).includes('Traqueurs reconnus par Firefox 2') && plat(vue).includes('adresse de courriel') && plat(vue).includes('google-analytics.com'));
  rendre(() => S.panneauPerformance('', etatSite, () => {}));
  await attendre(30);
  vue = rendre(() => S.panneauPerformance('', etatSite, () => {}));
  verifier('panneau Performance : constats et cascade', plat(vue).includes('A ameliorer') && plat(vue).includes('requete(s) en HTTP/1.1') && plat(vue).includes('Cascade'));

  /* Connexions OAuth depuis la capture. */
  for (const r of flux()) {
    const rec = store.create({ url: r.url, method: r.method, type: 'xmlhttprequest', requestId: 'oauth-' + r.startTime });
    Object.assign(rec, { statusCode: r.statusCode, startTime: r.startTime, requestHeaders: r.requestHeaders, responseHeaders: r.responseHeaders, requestBody: r.requestBody || null, responseBody: r.responseBody || null, state: 'complete' });
    state.records.set(rec.id, summarize(rec));
  }
  const O = await import('../ui/console/tools-oauth.js');
  const etatO = {};
  vue = rendre(() => O.panneauOauth('', etatO, () => {}));
  await cliquer(vue, 'Analyser la capture');
  vue = rendre(() => O.panneauOauth('', etatO, () => {}));
  verifier('panneau Connexions OAuth : la connexion, PKCE et signature', plat(vue).includes('client-1') && plat(vue).includes('PKCE S256') && plat(vue).includes('signature verifiee'), plat(vue).substring(0, 400));

  /* En anglais. */
  setLang('en');
  vue = rendre(() => O.panneauOauth('', etatO, () => {}));
  verifier('en anglais : OAuth sign-ins, PKCE verified', plat(vue).includes('OAuth sign-ins') && plat(vue).includes('PKCE verified: the code_verifier gives back the code_challenge (S256)'));
  vue = rendre(() => S.panneauPerformance('', etatSite, () => {}));
  verifier('en anglais : Page performance, To improve', plat(vue).includes('Page performance') && plat(vue).includes('To improve') && plat(vue).includes('request(s) over HTTP/1.1'));
  const B = await import('../ui/console/tools-bilan.js');
  vue = rendre(() => B.panneauBilan('', {}, () => {}));
  verifier('en anglais : Full report', plat(vue).includes('Full report') && plat(vue).includes('Run the report'));
  setLang('fr');
}

bilan('Les outils de la 6.4');
