/* Famille « Enqueter sur un site » — SWIFT (by D4RK)
 *
 * Quatre panneaux qui completent « Verifier un site » :
 *   Suivre les redirections  un lien enveloppe lu sans cliquer (Safe Links,
 *                            Proofpoint, Google…), nettoye de son pistage,
 *                            puis suivi en direct, saut par saut ;
 *   Certificats emis         ce que les journaux Certificate Transparency
 *                            savent d un domaine : certificats, autorites,
 *                            sous-domaines ;
 *   CORS                     ce que ferait le navigateur pour une page d une
 *                            autre origine, pas a pas, puis la reponse
 *                            reelle du serveur ;
 *   robots.txt               RFC 9309 appliquee : qui peut visiter quoi, et
 *                            quels robots d IA le site laisse entrer.
 *
 * Tout ce qui se lit hors ligne se lit a la frappe ; ce qui part sur le
 * reseau attend un clic et l autorisation du rejeu.
 */
import { el, frag, kv, sec, add, button } from '../lib/dom.js';
import { t, tp, te } from '../lib/i18n.js';
import { cmd, toast, copy } from '../app.js';
import { ms } from '../lib/format.js';
import { deballerLien, nettoyerLien, redirectionDansPage, natureRedirection } from '../lib/redirections.js';
import { lireJournal, sousDomaines, parEmetteur, bilanCertificats } from '../lib/certificats-emis.js';
import { besoinPrealable, jugerPrealable, jugerReponse, entetesAAjouter, dangersCors } from '../lib/cors-simulation.js';
import { lireRobots, estAutorise, sensDuStatut, bilanRobots, robotsBloquantIa, ROBOTS_IA, ROBOTS_MOTEURS } from '../lib/robots.js';
import { hoteAVerifier } from '../lib/verification-site.js';
import { envoiPermis, boutonAutoriser, lignesVersEntetes, rempliDepuisTexte } from './tools-requete.js';
import { hoteDepuisTexte } from './tools-verifier.js';

const premiers = (liste, n) => liste.filter((x, k) => k < n);
const dateUtc = ms2 => (ms2 ? new Date(ms2).toISOString().replace('T', ' ').replace(/\.\d+Z$/, ' UTC') : '—');
const RE_LIEN = /\b(?:https?|hxxps?):\/\/[^\s<>"'`)\]]+|\bhxxps?\[:\/\/\][^\s<>"'`)\]]+/gi;

function ouvrirDansLeDetail(id) {
  document.dispatchEvent(new CustomEvent('ic:goto', { detail: { view: 'requests', id } }));
}

/** Les liens d un texte (un courriel colle, une page), dans l ordre, sans doublon. */
export function liensDuTexte(texte) {
  const vus = new Set();
  const out = [];
  for (const m of String(texte == null ? '' : texte).matchAll(RE_LIEN)) {
    const l = m[0].replace(/[.,;:!?]+$/, '');
    if (!vus.has(l)) { vus.add(l); out.push(l); }
    if (out.length >= 200) break;
  }
  return out;
}

/* ------------------------- Suivre les redirections ------------------------ */
function carteSuivi(r, etat, redessiner) {
  const box = el('div', { class: 'find info' });
  const s = r.sonde || {};
  box.appendChild(el('h4', { text: r.depart }));
  if (s.erreur) box.appendChild(el('p', { class: 'note warn', text: t('Echec : ') + te(s.erreur) }));
  r.sauts.forEach((x, k) => {
    add(box, kv(tp('Saut {n}', { n: k + 1 }), x.statut + ' · ' + t(natureRedirection(x.statut)) + '  →  ' + x.vers, { copy: true }));
    if (x.ip) add(box, kv('Adresse IP', x.ip));
  });
  if (!r.sauts.length && !s.erreur) box.appendChild(el('p', { class: 'note', text: t('Aucune redirection HTTP : la reponse arrive directement.') }));
  if (s.statut != null) {
    add(box, kv('Arrivee', s.statut + ' · ' + (s.urlFinale || r.depart), { copy: true, hl: true }));
    add(box, kv('Type de contenu', s.typeContenu));
    add(box, kv('Duree mesuree', ms(s.duree)));
  }
  const dansPage = s.corps ? redirectionDansPage(s.corps, s.urlFinale || r.depart) : null;
  if (dansPage) {
    box.appendChild(el('p', { class: 'note warn', text: tp('La page redirige encore, par {sorte} : {url}', { sorte: t(dansPage.sorte), url: dansPage.url }) }));
    if (envoiPermis()) box.appendChild(el('div', { class: 'actions' }, [button('Suivre aussi cette redirection', () => suivre(dansPage.url, etat, redessiner))]));
  }
  if (r.recordId != null) box.appendChild(el('div', { class: 'actions' }, [button('Ouvrir dans le detail', () => ouvrirDansLeDetail(r.recordId))]));
  return box;
}

async function suivre(adresse, etat, redessiner) {
  if (etat.redirEnCours) return;
  etat.redirEnCours = true;
  etat.redirErreur = null;
  redessiner();
  const res = await cmd('suivreRedirections', { url: adresse });
  etat.redirEnCours = false;
  if (res.error) { etat.redirErreur = res.error; toast(te(res.error), false); }
  else etat.redirResultats = [res.resultat, ...(etat.redirResultats || [])];
  redessiner();
}

export function panneauRedirections(entree, etat, redessiner) {
  const box = frag();
  box.appendChild(sec('Suivre les redirections', 'un lien lu sans cliquer, puis suivi en direct'));
  const liens = liensDuTexte(entree);
  if (etat.redirLien == null) {
    etat.redirLien = liens[0] || '';
    rempliDepuisTexte(etat, ['redirLien']);
  }
  const champ = el('input', {
    type: 'text', class: 'field', spellcheck: 'false', value: etat.redirLien || '',
    placeholder: t('un lien, meme enveloppe ou neutralise (hxxps://…)'), dataset: { champ: 'redir-lien' }
  });
  champ.addEventListener('change', () => { etat.redirLien = champ.value; redessiner(); });
  box.appendChild(el('div', { class: 'actions' }, [champ]));

  const lu = etat.redirLien ? deballerLien(etat.redirLien) : null;
  if (etat.redirLien && !lu) box.appendChild(el('p', { class: 'note warn', text: t('Ce n est pas une adresse http ou https.') }));
  if (lu) {
    const carte = el('div', { class: 'find info' });
    carte.appendChild(el('h4', { text: t('Lu sans cliquer') }));
    for (const e of lu.etapes) add(carte, kv(tp('Enveloppe {nom}', { nom: e.par }), e.url, { copy: true }));
    if (!lu.etapes.length) carte.appendChild(el('p', { class: 'note', text: t('Aucune enveloppe connue : le lien mene la ou il dit.') }));
    add(carte, kv('Destination', lu.finale, { copy: true, hl: true }));
    const propre = nettoyerLien(lu.finale);
    if (propre && propre.retires.length) {
      add(carte, kv('Sans pistage', propre.url, { copy: true }));
      add(carte, kv('Parametres retires', propre.retires.join(', ')));
    }
    for (const x of lu.suspects) {
      carte.appendChild(el('p', { class: 'note warn', text: tp('Le parametre « {p} » porte une autre adresse ({url}) : forme d une redirection ouverte.', { p: x.parametre, url: x.url }) }));
    }
    if (lu.direct) carte.appendChild(el('p', { class: 'note', text: tp('{sorte} : seule une requete dit ou mene ce lien.', { sorte: t(lu.direct) }) }));
    const actions = el('div', { class: 'actions' });
    actions.appendChild(button('Copier la destination', () => copy((propre && propre.url) || lu.finale, 'Adresse copiee')));
    if (!envoiPermis()) actions.appendChild(boutonAutoriser(redessiner));
    else actions.appendChild(button(etat.redirEnCours ? 'Suivi…' : 'Suivre en direct', () => suivre(lu.finale, etat, redessiner), { class: 'accent' }));
    carte.appendChild(actions);
    carte.appendChild(el('p', { class: 'note', text: t('SWIFT suit la destination deballee, sans vos cookies : le service de protection n enregistre aucun clic.') }));
    box.appendChild(carte);
  }

  if (liens.length > 1) {
    box.appendChild(sec('Liens du texte de travail', liens.length));
    for (const l of premiers(liens, 100)) {
      const d = deballerLien(l);
      if (!d) continue;
      const ligne = el('div', { class: 'kv copyable' }, [
        el('span', { text: (() => { try { return new URL(d.depart).hostname; } catch { return l; } })() }),
        el('b', { text: d.finale })
      ]);
      ligne.addEventListener('click', () => { etat.redirLien = l; redessiner(); });
      box.appendChild(ligne);
    }
  }

  if (etat.redirErreur) box.appendChild(el('p', { class: 'note warn', text: t('Echec : ') + te(etat.redirErreur) }));
  for (const r of etat.redirResultats || []) box.appendChild(carteSuivi(r, etat, redessiner));
  if (!lu && !(etat.redirResultats || []).length) {
    box.appendChild(el('p', { class: 'note', text:
      t('Collez un lien recu par courriel : SWIFT lit ou il mene a travers Microsoft Safe Links, Proofpoint, Google, Facebook, LinkedIn, Slack, Bing, Sophos, Cisco, Barracuda…, retire utm_*, fbclid et gclid, puis peut suivre la chaine reelle des redirections.') }));
  }
  return box;
}

/* ---------------------------- Certificats emis ---------------------------- */
function domaineDepuisTexte(texte) {
  const h = hoteDepuisTexte(texte);
  return h ? h.replace(/:\d+$/, '') : '';
}

export function panneauCertificats(entree, etat, redessiner) {
  const box = frag();
  box.appendChild(sec('Certificats emis', 'les journaux Certificate Transparency d un domaine'));
  box.appendChild(el('p', { class: 'note warn', text:
    t('La question part du navigateur, sans vos cookies, vers crt.sh ou Cert Spotter. Elle porte l en-tete X-Swift-Replay et apparait dans le tableau.') }));
  if (etat.ctDomaine == null) {
    etat.ctDomaine = domaineDepuisTexte(entree);
    rempliDepuisTexte(etat, ['ctDomaine']);
  }
  const champ = el('input', {
    type: 'text', class: 'field', spellcheck: 'false', value: etat.ctDomaine || '',
    placeholder: t('nom de domaine, par exemple example.com'), dataset: { champ: 'ct-domaine' }
  });
  champ.addEventListener('change', () => { etat.ctDomaine = champ.value; });
  const source = el('select', { dataset: { champ: 'ct-source' } }, [
    el('option', { value: 'crtsh', text: t('crt.sh'), selected: etat.ctSource !== 'certspotter' }),
    el('option', { value: 'certspotter', text: t('Cert Spotter'), selected: etat.ctSource === 'certspotter' })
  ]);
  source.addEventListener('change', () => { etat.ctSource = source.value; redessiner(); });
  const sous = el('input', { type: 'checkbox', checked: etat.ctSous !== false, dataset: { champ: 'ct-sous' } });
  sous.addEventListener('change', () => { etat.ctSous = sous.checked; });
  const expires = el('input', { type: 'checkbox', checked: !!etat.ctExpires, dataset: { champ: 'ct-expires' } });
  expires.addEventListener('change', () => { etat.ctExpires = expires.checked; });
  box.appendChild(el('div', { class: 'actions' }, [champ, source]));
  const options = el('div', { class: 'actions' }, [
    el('label', { class: 'inline' }, [sous, el('span', { text: t('sous-domaines compris') })]),
    etat.ctSource === 'certspotter' ? null : el('label', { class: 'inline' }, [expires, el('span', { text: t('certificats expires compris') })])
  ]);
  if (!envoiPermis()) options.appendChild(boutonAutoriser(redessiner));
  else {
    options.appendChild(button(etat.ctEnCours ? 'Recherche…' : 'Chercher', async () => {
      if (etat.ctEnCours) return;
      etat.ctDomaine = champ.value.trim();
      if (!hoteAVerifier(etat.ctDomaine)) return toast('Nom de domaine attendu, par exemple example.com', false);
      etat.ctEnCours = true;
      etat.ctErreur = null;
      redessiner();
      const res = await cmd('certificatsEmis', { domaine: etat.ctDomaine, source: etat.ctSource || 'crtsh', sousDomaines: etat.ctSous !== false, expires: !!etat.ctExpires });
      etat.ctEnCours = false;
      if (res.error) { etat.ctErreur = res.error; toast(te(res.error), false); }
      else etat.ctResultat = res.resultat;
      redessiner();
    }, { class: 'accent' }));
  }
  box.appendChild(options);
  if (etat.ctEnCours) box.appendChild(el('p', { class: 'note', text: t('Les journaux repondent parfois en plus de vingt secondes.') }));
  if (etat.ctErreur) box.appendChild(el('p', { class: 'note warn', text: t('Echec : ') + te(etat.ctErreur) }));

  const r = etat.ctResultat;
  if (!r) {
    box.appendChild(el('p', { class: 'note', text:
      t('Chaque certificat public est inscrit dans des journaux Certificate Transparency avant d etre accepte. Les lire dit qui a emis quoi et quand, revele des sous-domaines jamais publies, et montre un certificat emis a votre insu.') }));
    return box;
  }
  let certificats;
  try { certificats = lireJournal(r.source, r.json); }
  catch (e) { box.appendChild(el('p', { class: 'note warn', text: te(e) })); return box; }
  const b = bilanCertificats(certificats);
  const carte = el('div', { class: 'find info' });
  carte.appendChild(el('h4', { text: r.domaine + '  ·  ' + (r.source === 'certspotter' ? t('Cert Spotter') : t('crt.sh')) }));
  add(carte, kv('Certificats', b.total, { always: true }));
  add(carte, kv('Valides aujourd hui', b.valides, { always: true }));
  add(carte, kv('Expirent sous trente jours', b.bientot, { hl: b.bientot > 0 }));
  add(carte, kv('Emis ces sept derniers jours', b.recents, { hl: b.recents > 0 }));
  add(carte, kv('Revoques', b.revoques));
  add(carte, kv('Duree mesuree', ms(r.duree)));
  box.appendChild(carte);

  const autorites = parEmetteur(certificats);
  if (autorites.length) {
    box.appendChild(sec('Autorites', autorites.length));
    for (const a of autorites) add(box, kv(a.emetteur, a.n));
  }
  const noms = sousDomaines(certificats, r.domaine);
  if (noms.length) {
    box.appendChild(sec('Noms vus dans les certificats', noms.length));
    box.appendChild(el('div', { class: 'actions' }, [button('Copier tous les noms', () => copy(noms.map(n => n.nom).join('\n'), 'Noms copies'))]));
    for (const n of premiers(noms, 500)) {
      add(box, kv(n.nom, tp('{n} certificat(s)', { n: n.certificats }) + (n.valide ? '  ·  ' + t('valide') : '') + (n.joker ? '  ·  ' + t('joker') : ''), { copy: true }));
    }
    if (noms.length > 500) box.appendChild(el('p', { class: 'note', text: tp('{n} noms de plus : copiez la liste pour tout voir.', { n: noms.length - 500 }) }));
  }
  box.appendChild(sec('Derniers certificats', certificats.length));
  for (const c of premiers(certificats, 100)) {
    const ligne = el('div', { class: 'find' + (c.revoque ? ' warn' : '') });
    ligne.appendChild(el('h4', { text: premiers(c.noms, 6).join(', ') + (c.noms.length > 6 ? ' …' : '') }));
    add(ligne, kv('Emetteur', c.emetteur));
    add(ligne, kv('Valide du', dateUtc(c.debut)));
    add(ligne, kv('Valide jusqu au', dateUtc(c.fin)));
    add(ligne, kv('Numero de serie', c.serie, { copy: true }));
    if (c.revoque) add(ligne, kv('Revoque', t('oui'), { hl: true }));
    add(ligne, kv('Fiche', c.lien, { copy: true }));
    box.appendChild(ligne);
  }
  return box;
}

/* ---------------------------------- CORS ---------------------------------- */
const traduireRaison = r => (r.prefixe ? r.prefixe + ' : ' : '') + tp(r.cle, r.valeurs || {});

function listeEtapes(hote, verdict) {
  for (const e of verdict.etapes) {
    hote.appendChild(el('div', { class: 'kv' + (e.ok ? '' : ' hl') }, [
      el('span', { text: e.ok ? '✓' : '✗' }),
      el('b', { text: tp(e.cle, e.valeurs) })
    ]));
  }
}

export function panneauCors(entree, etat, redessiner) {
  const box = frag();
  box.appendChild(sec('CORS', 'ce que ferait le navigateur, pas a pas, puis la reponse reelle du serveur'));
  if (etat.corsUrl == null) {
    etat.corsUrl = liensDuTexte(entree).find(l => /^https?:/i.test(l)) || '';
    rempliDepuisTexte(etat, ['corsUrl']);
  }
  const url = el('input', { type: 'text', class: 'field', spellcheck: 'false', value: etat.corsUrl || '',
    placeholder: t('adresse appelee, par exemple https://api.example.com/v1/items'), dataset: { champ: 'cors-url' } });
  url.addEventListener('change', () => { etat.corsUrl = url.value; redessiner(); });
  const origine = el('input', { type: 'text', class: 'field', spellcheck: 'false', value: etat.corsOrigine || 'https://example.org',
    placeholder: t('origine de la page, par exemple https://app.example.org'), dataset: { champ: 'cors-origine' } });
  origine.addEventListener('change', () => { etat.corsOrigine = origine.value.trim(); redessiner(); });
  const methode = el('select', { dataset: { champ: 'cors-methode' } });
  for (const m of ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE']) methode.appendChild(el('option', { value: m, text: m, selected: m === (etat.corsMethode || 'GET') }));
  methode.addEventListener('change', () => { etat.corsMethode = methode.value; redessiner(); });
  box.appendChild(el('div', { class: 'actions' }, [url]));
  box.appendChild(el('div', { class: 'actions' }, [origine, methode]));
  const entetes = el('textarea', { class: 'field', rows: '3', spellcheck: 'false', dataset: { champ: 'cors-entetes' },
    placeholder: t('en-tetes que la page envoie, un par ligne : Content-Type: application/json') });
  entetes.value = etat.corsEntetes || '';
  entetes.addEventListener('change', () => { etat.corsEntetes = entetes.value; redessiner(); });
  box.appendChild(entetes);
  const credits = el('input', { type: 'checkbox', checked: !!etat.corsCredits, dataset: { champ: 'cors-credits' } });
  credits.addEventListener('change', () => { etat.corsCredits = credits.checked; redessiner(); });
  const prive = el('input', { type: 'checkbox', checked: !!etat.corsPrive, dataset: { champ: 'cors-prive' } });
  prive.addEventListener('change', () => { etat.corsPrive = prive.checked; redessiner(); });
  box.appendChild(el('div', { class: 'actions' }, [
    el('label', { class: 'inline' }, [credits, el('span', { text: t('avec les cookies (credentials: include)') })]),
    el('label', { class: 'inline' }, [prive, el('span', { text: t('cible sur un reseau prive') })])
  ]));

  const o = (etat.corsOrigine || 'https://example.org').trim();
  const demande = { methode: etat.corsMethode || 'GET', entetes: lignesVersEntetes(etat.corsEntetes || ''), reseauPrive: !!etat.corsPrive };
  const besoin = besoinPrealable(demande);
  const etape1 = el('div', { class: 'find info' }, [el('h4', { text: t('1. Requete preliminaire (OPTIONS)') })]);
  if (besoin.necessaire) {
    etape1.appendChild(el('p', { class: 'note', text: t('Necessaire, parce que :') }));
    for (const r of besoin.raisons) etape1.appendChild(el('p', { class: 'note', text: '·  ' + traduireRaison(r) }));
  } else etape1.appendChild(el('p', { class: 'note', text: t('Pas necessaire : requete « simple », envoyee directement.') }));
  box.appendChild(etape1);

  const ajout = entetesAAjouter({ origine: o, methode: demande.methode, entetesNonSurs: besoin.entetesNonSurs, credits: !!etat.corsCredits, reseauPrive: !!etat.corsPrive });
  const texteAjout = (besoin.necessaire ? '# ' + t('Reponse a OPTIONS') + '\n' + ajout.prealable.map(([n, v]) => n + ': ' + v).join('\n') + '\n\n' : '')
    + '# ' + t('Reponse a la requete') + '\n' + ajout.reelle.map(([n, v]) => n + ': ' + v).join('\n');

  const actions = el('div', { class: 'actions' });
  actions.appendChild(button('Copier les en-tetes a ajouter au serveur', () => copy(texteAjout, 'En-tetes copies')));
  const sonder = async (origineEssai, cle) => {
    const res = await cmd('sonderCors', { url: etat.corsUrl, origine: origineEssai, methode: demande.methode,
      entetes: besoin.entetesNonSurs, reseauPrive: demande.reseauPrive });
    if (res.error) { toast(te(res.error), false); return { error: res.error }; }
    return { [cle]: res.resultat };
  };
  if (!envoiPermis()) actions.appendChild(boutonAutoriser(redessiner));
  else {
    actions.appendChild(button(etat.corsEnCours ? 'Sonde…' : 'Sonder le serveur', async () => {
      if (etat.corsEnCours) return;
      etat.corsUrl = url.value.trim();
      if (!/^https?:\/\//i.test(etat.corsUrl)) return toast('Adresse http ou https attendue', false);
      etat.corsEnCours = true;
      redessiner();
      const r = await sonder(o, 'resultat');
      etat.corsEnCours = false;
      etat.corsResultat = r.resultat || null;
      etat.corsErreur = r.error || null;
      redessiner();
    }, { class: 'accent' }));
    actions.appendChild(button('Chercher une origine reflechie', async () => {
      if (etat.corsEnCours) return;
      etat.corsUrl = url.value.trim();
      if (!/^https?:\/\//i.test(etat.corsUrl)) return toast('Adresse http ou https attendue', false);
      etat.corsEnCours = true;
      redessiner();
      const quelconque = 'https://swift-' + Math.random().toString(36).substring(2, 10) + '.example';
      const a = await sonder(quelconque, 'r');
      const b = await sonder('null', 'r');
      etat.corsEnCours = false;
      etat.corsDangers = dangersCors([
        a.r ? { origine: quelconque, reponse: a.r.reelle } : null, b.r ? { origine: 'null', reponse: b.r.reelle } : null
      ].filter(Boolean));
      etat.corsDangersFaits = true;
      redessiner();
    }));
  }
  box.appendChild(actions);

  /* Des en-tetes colles dans le texte de travail : juges hors ligne. */
  const colles = lignesVersEntetes(entree).filter(h => /^access-control-/i.test(h.name));
  const juger = (titre, reponse, prealable) => {
    const carte = el('div', { class: 'find' }, [el('h4', { text: t(titre) })]);
    if (prealable && besoin.necessaire) {
      const v = jugerPrealable({ origine: o, methode: demande.methode, entetesNonSurs: besoin.entetesNonSurs, credits: !!etat.corsCredits, reseauPrive: !!etat.corsPrive, reponse: prealable });
      carte.appendChild(el('p', { class: v.ok ? 'note' : 'note warn', text: v.ok ? t('Requete preliminaire acceptee.') : t('Requete preliminaire refusee : la requete ne partira pas.') }));
      listeEtapes(carte, v);
      if (v.ok) add(carte, kv('Gardee en cache', tp('{s} s par Firefox, {c} s par Chromium', { s: v.cacheFirefox, c: v.cacheChromium })));
    }
    const v2 = jugerReponse({ origine: o, credits: !!etat.corsCredits, reponse });
    carte.appendChild(el('p', { class: v2.ok ? 'note' : 'note warn', text: v2.ok ? t('La page lit la reponse.') : t('La page ne lit pas la reponse : erreur CORS dans la console.') }));
    listeEtapes(carte, v2);
    if (v2.ok) {
      add(carte, kv('En-tetes lisibles par la page', v2.lisibles.join(', ') || '—'));
      add(carte, kv('En-tetes caches a la page', v2.caches.join(', ') || '—'));
    }
    for (const c of v2.conseils) carte.appendChild(el('p', { class: 'note', text: t(c) }));
    return carte;
  };
  if (colles.length) {
    const reponse = { statut: 200, entetes: lignesVersEntetes(entree) };
    box.appendChild(juger('En-tetes du texte de travail', reponse, reponse));
  }
  if (etat.corsErreur) box.appendChild(el('p', { class: 'note warn', text: t('Echec : ') + te(etat.corsErreur) }));
  const r = etat.corsResultat;
  if (r) {
    if (r.prealable.erreur) box.appendChild(el('p', { class: 'note warn', text: t('Requete preliminaire : ') + te(r.prealable.erreur) }));
    const carte = juger('Reponse du serveur', r.reelle, r.prealable);
    add(carte, kv('Statut OPTIONS', r.prealable.statut, { always: true }));
    add(carte, kv('Statut GET', r.reelle.statut, { always: true }));
    box.appendChild(carte);
  }
  if (etat.corsDangersFaits) {
    const carte = el('div', { class: 'find' + ((etat.corsDangers || []).some(d => d.grave) ? ' warn' : '') }, [el('h4', { text: t('Origines d essai') })]);
    if (!(etat.corsDangers || []).length) carte.appendChild(el('p', { class: 'note', text: t('Ni une origine quelconque ni « null » ne sont acceptees.') }));
    for (const d of etat.corsDangers || []) carte.appendChild(el('p', { class: d.grave ? 'note warn' : 'note', text: tp(d.cle, d.valeurs || {}) }));
    box.appendChild(carte);
  }
  box.appendChild(el('p', { class: 'note', text: t('La sonde envoie OPTIONS avec Origin et Access-Control-Request-*, poses par SWIFT comme le ferait le navigateur, puis la requete en GET pour ne rien modifier sur le serveur. Sans vos cookies.') }));
  return box;
}

/* -------------------------------- robots.txt ------------------------------ */
const ETATS = { bloque: 'bloque', partiel: 'en partie', libre: 'libre' };

export function panneauRobots(entree, etat, redessiner) {
  const box = frag();
  box.appendChild(sec('robots.txt', 'RFC 9309 : qui peut visiter quoi, et quels robots d IA entrent'));
  const colle = /^\s*user-agent\s*:/im.test(entree) ? entree : null;
  if (etat.robotsHote == null) {
    etat.robotsHote = colle ? '' : hoteDepuisTexte(entree);
    rempliDepuisTexte(etat, ['robotsHote']);
  }
  const champ = el('input', { type: 'text', class: 'field', spellcheck: 'false', value: etat.robotsHote || '',
    placeholder: t('nom de domaine ou adresse, par exemple example.com'), dataset: { champ: 'robots-hote' } });
  champ.addEventListener('change', () => { etat.robotsHote = champ.value; });
  const actions = el('div', { class: 'actions' }, [champ]);
  if (!envoiPermis()) actions.appendChild(boutonAutoriser(redessiner));
  else {
    actions.appendChild(button(etat.robotsEnCours ? 'Lecture…' : 'Lire le robots.txt', async () => {
      if (etat.robotsEnCours) return;
      etat.robotsHote = champ.value.trim();
      if (!hoteAVerifier(etat.robotsHote)) return toast('Nom de domaine ou adresse attendu, par exemple example.com', false);
      etat.robotsEnCours = true;
      redessiner();
      const res = await cmd('lireRobots', { hote: etat.robotsHote });
      etat.robotsEnCours = false;
      if (res.error) toast(te(res.error), false);
      else etat.robotsResultat = res.resultat;
      redessiner();
    }, { class: 'accent' }));
  }
  actions.appendChild(button('Copier un robots.txt qui bloque les robots d IA', () => copy(robotsBloquantIa(), 'robots.txt copie')));
  box.appendChild(actions);

  const r = etat.robotsResultat;
  let texte = colle;
  let statut = 200;
  if (!colle && r) {
    texte = r.corps || '';
    statut = r.statut;
    const sens = sensDuStatut(r.statut);
    const carte = el('div', { class: 'find info' }, [el('h4', { text: r.urlFinale || r.url })]);
    if (r.erreur) carte.appendChild(el('p', { class: 'note warn', text: t('Echec : ') + te(r.erreur) }));
    carte.appendChild(el('p', { class: sens.sorte === 'lu' ? 'note' : 'note warn', text: tp(sens.cle, { s: r.statut }) }));
    add(carte, kv('Taille', r.taille != null ? tp('{n} octets', { n: r.taille }) : null));
    add(carte, kv('Type de contenu', r.typeContenu));
    add(carte, kv('Duree mesuree', ms(r.duree)));
    if (r.typeContenu && !/text\/plain/i.test(r.typeContenu) && r.statut === 200) {
      carte.appendChild(el('p', { class: 'note', text: t('Servi autrement qu en text/plain : certains robots l ignorent.') }));
    }
    box.appendChild(carte);
    if (sens.sorte !== 'lu') texte = sens.sorte === 'absent' ? '' : 'User-agent: *\nDisallow: /';
  }
  if (texte == null) {
    box.appendChild(el('p', { class: 'note', text:
      t('Collez un robots.txt dans le texte de travail, ou lisez celui d un site : SWIFT dit, pour chaque robot et chaque adresse, si la visite est permise et par quelle ligne, et ce que le site permet aux robots d IA (GPTBot, ClaudeBot, Google-Extended, CCBot…).') }));
    return box;
  }
  const robots = lireRobots(texte);
  if (statut >= 200 && statut < 300) {
    box.appendChild(sec('Groupes', robots.groupes.length));
    for (const g of robots.groupes) add(box, kv(g.agents.join(', '), tp('{n} regle(s), ligne {l}', { n: g.regles.length, l: g.ligne })));
    for (const s of robots.sitemaps) add(box, kv('Sitemap', s, { copy: true }));
    for (const a of robots.autres) add(box, kv(a.cle, a.valeur + '  ·  ' + t('hors RFC 9309, ignore par Google')));
    for (const x of robots.ignorees) box.appendChild(el('p', { class: 'note warn', text: tp('Ligne {l} ignoree : {texte}', { l: x.ligne, texte: x.texte }) }));
    if (robots.tropGrand) box.appendChild(el('p', { class: 'note warn', text: t('Plus de 500 Kio : un robot peut ignorer la suite.') }));
  }

  /* Tester une adresse. */
  box.appendChild(sec('Tester une adresse'));
  const agent = el('input', { type: 'text', class: 'field', spellcheck: 'false', value: etat.robotsAgent || 'Googlebot',
    placeholder: t('robot, par exemple Googlebot'), dataset: { champ: 'robots-agent' } });
  agent.addEventListener('change', () => { etat.robotsAgent = agent.value; redessiner(); });
  const chemin = el('input', { type: 'text', class: 'field', spellcheck: 'false', value: etat.robotsChemin || '/',
    placeholder: t('adresse ou chemin, par exemple /admin/'), dataset: { champ: 'robots-chemin' } });
  chemin.addEventListener('change', () => { etat.robotsChemin = chemin.value; redessiner(); });
  box.appendChild(el('div', { class: 'actions' }, [agent, chemin]));
  const v = estAutorise(robots, etat.robotsAgent || 'Googlebot', etat.robotsChemin || '/');
  const verdict = el('div', { class: 'find ' + (v.autorise ? 'info' : 'warn') }, [
    el('h4', { text: v.autorise ? t('Visite permise') : t('Visite interdite') })
  ]);
  add(verdict, kv('Chemin compare', v.chemin));
  add(verdict, kv('Groupe suivi', v.source === 'nomme' ? t('celui qui nomme ce robot') : v.source === 'etoile' ? t('le groupe « * »') : t('aucun : rien n est interdit')));
  if (v.regle) add(verdict, kv('Regle decisive', tp('ligne {l} : {type}: {chemin}', { l: v.regle.ligne, type: v.regle.ecrit, chemin: v.regle.chemin }), { hl: true }));
  if (v.toujours) verdict.appendChild(el('p', { class: 'note', text: t('/robots.txt est toujours permis.') }));
  box.appendChild(verdict);

  const tableau = (titre, liste) => {
    const bilan = bilanRobots(robots, liste);
    box.appendChild(sec(titre, tp('{b} bloque(s) sur {n}', { b: bilan.filter(x => x.statut === 'bloque').length, n: bilan.length })));
    for (const x of bilan) {
      add(box, kv(x.agent, t(ETATS[x.statut]) + '  ·  ' + x.proprietaire + (x.usage ? '  ·  ' + t(x.usage) : ''), { hl: x.statut === 'bloque' }));
    }
  };
  tableau('Robots d intelligence artificielle', ROBOTS_IA);
  tableau('Moteurs et apercus de liens', ROBOTS_MOTEURS);
  return box;
}
