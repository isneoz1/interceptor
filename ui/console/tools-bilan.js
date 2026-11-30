/* Panneau « Bilan complet » — SWIFT (by D4RK)
 *
 * Un nom de domaine, un clic : la verification du site, son DNS en douze
 * questions, son enregistrement (RDAP), ses certificats emis rapproches de
 * sa politique CAA, son robots.txt, son CORS essaye avec une origine
 * quelconque et avec « null », ses en-tetes de securite. Les requetes
 * partent ensemble, du noyau, sans vos cookies ; le rapport se copie en
 * Markdown, s enregistre en page HTML, et dit ce qui a change depuis le
 * bilan precedent du meme domaine (lib/bilan-complet.js).
 */
import { el, frag, kv, sec, add, button } from '../lib/dom.js';
import { t, tp, te, deuxPoints } from '../lib/i18n.js';
import { cmd, toast, copy } from '../app.js';
import { clock, ms } from '../lib/format.js';
import { hoteAVerifier, bilanSite } from '../lib/verification-site.js';
import { QUESTIONS_BILAN, bilanDomaine, lireCaa } from '../lib/dns-lectures.js';
import { lireMessageDns } from '../lib/dns-message.js';
import { base64VersOctets } from '../lib/bytes.js';
import { dangersCors } from '../lib/cors-simulation.js';
import { assemblerBilan, comparerBilans, bilanMarkdown, bilanHtml, SYMBOLES_BILAN } from '../lib/bilan-complet.js';
import { envoiPermis, boutonAutoriser, rempliDepuisTexte } from './tools-requete.js';
import { hoteDepuisTexte } from './tools-verifier.js';
import { lang } from '../lib/i18n.js';

const CLE_BILANS = 'swift-bilans';
const ETAPES = ['site', 'dns', 'rdap', 'certificats', 'robots', 'cors'];
const NOMS_ETAPES = { site: 'site et TLS', dns: 'DNS', rdap: 'enregistrement', certificats: 'certificats emis', robots: 'robots.txt', cors: 'CORS' };

const traduireValeurs = l => {
  const valeurs = { ...(l.valeurs || {}) };
  for (const cle of l.aTraduire || []) valeurs[cle] = t(valeurs[cle]);
  return valeurs;
};

function bilansGardes() {
  try { return JSON.parse((globalThis.localStorage && globalThis.localStorage.getItem(CLE_BILANS)) || '{}') || {}; } catch { return {}; }
}
function garderBilan(b) {
  try {
    const tous = bilansGardes();
    tous[b.hote] = b;
    const cles = Object.keys(tous).sort((x, y) => (tous[y].a || 0) - (tous[x].a || 0));
    for (const k of cles.filter((x, i) => i >= 30)) delete tous[k];
    globalThis.localStorage.setItem(CLE_BILANS, JSON.stringify(tous));
  } catch { /* stockage plein : le bilan reste a l ecran */ }
}

export function telecharger(nom, texte, type) {
  try {
    const url = URL.createObjectURL(new Blob([texte], { type }));
    const a = el('a', { href: url, download: nom });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    toast(tp('Fichier enregistre : {f}', { f: nom }));
  } catch { copy(texte, 'Rapport copie'); }
}

/** Le bilan d un domaine : chaque source interrogee, ce qui manque n empeche pas le reste. */
export async function lancerBilan(cible, avancer = () => {}) {
  const h = hoteAVerifier(cible);
  const nom = h.nom;
  const fait = cle => avancer(cle);
  const site = (async () => {
    const res = await cmd('verifierSite', { hote: h.cible });
    fait('site');
    if (res.error) return { erreur: res.error };
    const sondes = res.resultat.sondes || [];
    const lot = await cmd('detailsLot', { ids: sondes.map(s => s.recordId).filter(x => x != null) });
    const parId = new Map(((lot && lot.records) || []).map(r => [r.id, r]));
    const parRole = {};
    for (const s of sondes) parRole[s.role] = { sonde: s, rec: s.recordId != null ? parId.get(s.recordId) || null : null };
    return { sections: bilanSite({ hote: res.resultat.hote, https: parRole.https || {}, http: parRole.http || {}, securityTxt: parRole['security.txt'] || {}, maintenant: Date.now() }),
      entetes: parRole.https && parRole.https.sonde ? parRole.https.sonde.entetes || [] : [] };
  })();
  const dns = (async () => {
    const reponses = new Map();
    let echecs = 0;
    await Promise.all(QUESTIONS_BILAN.map(async ([prefixe, type]) => {
      const res = await cmd('dnsDoh', { nom: prefixe + nom, type, resolveur: 'cloudflare' });
      if (res.error) { echecs++; reponses.set(prefixe + '|' + type, null); return; }
      try { reponses.set(prefixe + '|' + type, lireMessageDns(base64VersOctets(res.resultat.octets))); } catch { reponses.set(prefixe + '|' + type, null); }
    }));
    fait('dns');
    if (echecs === QUESTIONS_BILAN.length) return { erreur: 'resolveur injoignable' };
    const m = reponses.get('|CAA');
    const caa = ((m && m.reponses) || []).filter(rr => rr.typeNom === 'CAA').map(rr => lireCaa(rr.donnees)).filter(x => x && x.etiquette === 'issue' && x.emetteur).map(x => x.emetteur.toLowerCase());
    return { bilan: bilanDomaine(reponses), caa };
  })();
  const rdap = cmd('rdap', { requete: nom }).then(r => { fait('rdap'); return r.error ? { erreur: r.error } : { json: r.resultat.json }; });
  const certificats = cmd('certificatsEmis', { domaine: nom, source: 'crtsh', sousDomaines: false, expires: false })
    .then(r => { fait('certificats'); return r.error ? { erreur: r.error } : { source: 'crtsh', json: r.resultat.json }; });
  const robots = cmd('lireRobots', { hote: h.cible }).then(r => { fait('robots'); return r.error ? { erreur: r.error } : r.resultat; });
  const cors = (async () => {
    const quelconque = 'https://swift-' + Math.random().toString(36).substring(2, 10) + '.example';
    const essais = [];
    for (const origine of [quelconque, 'null']) {
      const r = await cmd('sonderCors', { url: 'https://' + h.cible + '/', origine, methode: 'GET' });
      if (!r.error) essais.push({ origine, reponse: r.resultat.reelle });
    }
    fait('cors');
    return essais.length ? dangersCors(essais) : { erreur: 'sonde impossible' };
  })();
  const [s, d, rd, ct, rb, co] = await Promise.all([site, dns, rdap, certificats, robots, cors]);
  return assemblerBilan({
    hote: nom, site: s.sections || [], dns: d.bilan || null, caa: d.caa || [], rdap: rd, certificats: ct,
    robots: rb && !rb.erreur ? { statut: rb.statut, corps: rb.corps } : rb, cors: Array.isArray(co) ? co : null, entetes: s.entetes || null
  });
}

export function panneauBilan(entree, etat, redessiner) {
  const box = frag();
  box.appendChild(sec('Bilan complet', 'un domaine, un clic : tout ce que savent les outils d enquete'));
  box.appendChild(el('p', { class: 'note warn', text:
    t('Une trentaine de requetes partent du navigateur, sans vos cookies : la page d accueil, son http et son security.txt, douze questions DNS sur HTTPS, le registre RDAP, crt.sh, le robots.txt et deux sondes CORS. Elles portent l en-tete X-Swift-Replay et apparaissent dans le tableau.') }));
  if (etat.bilanHote == null) {
    etat.bilanHote = hoteDepuisTexte(entree);
    rempliDepuisTexte(etat, ['bilanHote']);
  }
  const champ = el('input', { type: 'text', class: 'field', spellcheck: 'false', value: etat.bilanHote || '',
    placeholder: t('nom de domaine, par exemple example.com'), dataset: { champ: 'bilan-hote' } });
  champ.addEventListener('change', () => { etat.bilanHote = champ.value; });
  const actions = el('div', { class: 'actions' }, [champ]);
  if (!envoiPermis()) actions.appendChild(boutonAutoriser(redessiner));
  else {
    actions.appendChild(button(etat.bilanEnCours ? tp('Bilan en cours… {n} sur {t}', { n: (etat.bilanFaits || []).length, t: ETAPES.length }) : 'Lancer le bilan', async () => {
      if (etat.bilanEnCours) return;
      etat.bilanHote = champ.value.trim();
      if (!hoteAVerifier(etat.bilanHote)) return toast('Nom de domaine ou adresse attendu, par exemple example.com', false);
      etat.bilanEnCours = true;
      etat.bilanFaits = [];
      redessiner();
      const debut = Date.now();
      try {
        const b = await lancerBilan(etat.bilanHote, cle => { etat.bilanFaits = [...(etat.bilanFaits || []), cle]; redessiner(); });
        b.duree = Date.now() - debut;
        const avant = bilansGardes()[b.hote] || null;
        etat.bilanChangements = avant ? comparerBilans(avant, b) : null;
        etat.bilanPrecedent = avant ? avant.a : null;
        etat.bilan = b;
        garderBilan(b);
      } catch (e) { toast(te(e), false); }
      etat.bilanEnCours = false;
      redessiner();
    }, { class: 'accent' }));
  }
  box.appendChild(actions);
  if (etat.bilanEnCours) {
    box.appendChild(el('p', { class: 'note', text: t('Fait : ') + ((etat.bilanFaits || []).map(c => t(NOMS_ETAPES[c])).join(', ') || '—') }));
  }

  const b = etat.bilan;
  if (!b) {
    const gardes = Object.values(bilansGardes()).sort((x, y) => (y.a || 0) - (x.a || 0));
    box.appendChild(el('p', { class: 'note', text:
      t('Le bilan reunit Verifier un site, Resolution DNS, Whois (RDAP), Certificats emis, Lire un robots.txt, Tester le CORS et En-tetes de securite. Il se garde : le suivant dit ce qui a change.') }));
    if (gardes.length) {
      box.appendChild(sec('Bilans precedents', gardes.length));
      for (const g of gardes.filter((x, i) => i < 10)) {
        const ligne = el('div', { class: 'kv copyable' }, [el('span', { text: g.hote }), el('b', { text: clock(g.a) + '  ·  ' + tp('{i} a corriger', { i: (g.resume || {}).inoperant || 0 }) })]);
        ligne.addEventListener('click', () => { etat.bilan = g; etat.bilanChangements = null; etat.bilanHote = g.hote; redessiner(); });
        box.appendChild(ligne);
      }
    }
    return box;
  }
  const r = b.resume;
  const carte = el('div', { class: 'find ' + (r.inoperant ? 'warn' : 'info') }, [
    el('h4', { text: tp('Bilan de {hote}', { hote: b.hote }) }),
    el('p', { class: 'note', text: tp('{p} en place, {m} a ameliorer, {a} absent(s), {i} a corriger', { p: r.present, m: r.partiel, a: r.absent, i: r.inoperant }) })
  ]);
  add(carte, kv('Etabli le', clock(b.a)));
  if (b.duree) add(carte, kv('Duree mesuree', ms(b.duree)));
  carte.appendChild(el('div', { class: 'actions' }, [
    button('Copier en Markdown', () => copy(bilanMarkdown(b, t, tp), 'Rapport copie')),
    button('Enregistrer en HTML', () => telecharger('bilan-' + b.hote + '.html', bilanHtml(b, t, tp, lang()), 'text/html')),
    button('Enregistrer en Markdown', () => telecharger('bilan-' + b.hote + '.md', bilanMarkdown(b, t, tp), 'text/markdown'))
  ]));
  box.appendChild(carte);

  if (etat.bilanChangements) {
    box.appendChild(sec('Depuis le bilan precedent', etat.bilanPrecedent ? clock(etat.bilanPrecedent) : ''));
    if (!etat.bilanChangements.length) box.appendChild(el('p', { class: 'note', text: t('Rien n a change.') }));
    for (const c of etat.bilanChangements.filter((x, i) => i < 60)) {
      const texteDe = l => (l ? SYMBOLES_BILAN[l.etat] + ' ' + tp(l.texte, traduireValeurs(l)) : '—');
      add(box, kv(deuxPoints(t(c.section), t(c.nom || '')), texteDe(c.avant) + '  →  ' + texteDe(c.apres), { hl: c.apres && c.apres.etat === 'inoperant' }));
    }
  }
  for (const s of b.sections) {
    box.appendChild(sec(s.nom, s.lignes.length));
    for (const l of s.lignes) add(box, kv(l.nom || '·', SYMBOLES_BILAN[l.etat] + '  ' + tp(l.texte, traduireValeurs(l)), { hl: l.etat === 'inoperant' }));
  }
  return box;
}
