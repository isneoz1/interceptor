/* Bilan complet d un site — SWIFT (by D4RK)
 *
 * Un nom de domaine, un clic : tout ce que savent les outils d enquete,
 * reuni en un rapport. Le site (TLS, certificat, redirections, protections,
 * cookies, security.txt — lib/verification-site.js), son DNS (lib/
 * dns-lectures.js), son enregistrement (RDAP), ses certificats emis
 * (Certificate Transparency) rapproches de sa politique CAA, son robots.txt,
 * son CORS essaye avec une origine quelconque, ses en-tetes de securite
 * compares a la recommandation.
 *
 * Chaque ligne garde la forme des bilans existants — { nom, etat, texte,
 * valeurs } — et le meme vocabulaire d etat : present, partiel, absent,
 * inoperant, info. Pas de note : des faits, chacun avec sa source.
 *
 * Le bilan se garde, par domaine, pour dire ensuite ce qui a change.
 */
import { lireRdap, dateEvenement, entiteDeRole } from './rdap.js';
import { lireJournal, bilanCertificats, parEmetteur } from './certificats-emis.js';
import { lireRobots, bilanRobots, ROBOTS_IA } from './robots.js';
import { entetesRecommandes, comparerAuxEntetes, OPTIONS_PAR_DEFAUT } from './entetes-securite.js';

const ligne = (nom, etat, texte, valeurs = {}, aTraduire) => ({ nom, etat, texte, valeurs, aTraduire });
const JOUR = 86400000;

/* Le domaine CAA de chaque grande autorite, reconnue a son nom d emetteur. */
export const AUTORITES_CAA = [
  [/let'?s encrypt|\bISRG\b|\bR1[0-4]\b|\bE[5-9]\b/i, 'letsencrypt.org'], [/digicert|geotrust|rapidssl|thawte/i, 'digicert.com'],
  [/sectigo|comodo|usertrust/i, 'sectigo.com'], [/zerossl/i, 'sectigo.com'], [/google trust services|\bGTS\b|\bWE1\b|\bWR1\b/i, 'pki.goog'],
  [/amazon/i, 'amazon.com'], [/globalsign/i, 'globalsign.com'], [/ssl\.com/i, 'ssl.com'], [/buypass/i, 'buypass.com'], [/entrust/i, 'entrust.net'],
  [/godaddy|starfield/i, 'godaddy.com'], [/microsoft/i, 'microsoft.com'], [/harica/i, 'harica.gr'], [/certum/i, 'certum.pl'], [/actalis/i, 'actalis.it']
];
export function domaineCaaDe(emetteur) {
  const a = AUTORITES_CAA.find(([re]) => re.test(String(emetteur || '')));
  return a ? a[1] : null;
}

/**
 * @param entrees { hote, site: sections de bilanSite, dns: { sections }, caa: [emetteurs],
 *                  rdap: { json } | { erreur }, certificats: { source, json } | { erreur },
 *                  robots: { statut, corps } | { erreur }, cors: [dangers] | { erreur },
 *                  entetes: [{ name, value }] | null }
 */
export function assemblerBilan({ hote, site = [], dns = null, caa = [], rdap = null, certificats = null, robots = null, cors = null, entetes = null, maintenant = Date.now() }) {
  const sections = site.map(s => ({ ...s, source: 'site' }));
  if (dns && dns.sections) for (const s of dns.sections) sections.push({ nom: s.nom, lignes: s.lignes.map(l => ({ nom: l.nom || '', ...l })), source: 'dns' });

  /* Enregistrement du domaine. */
  const enregistrement = [];
  if (rdap && rdap.json) {
    try {
      const lu = lireRdap(rdap.json);
      const registrar = entiteDeRole(lu, 'registrar');
      if (registrar) enregistrement.push(ligne('Bureau d enregistrement', 'info', '{r}', { r: registrar.nom || registrar.organisation || registrar.poignee || '?' }));
      const exp = dateEvenement(lu, 'expiration');
      if (exp) {
        const jours = Math.floor((Date.parse(exp) - maintenant) / JOUR);
        enregistrement.push(ligne('Expiration du domaine', jours < 0 ? 'inoperant' : jours < 30 ? 'inoperant' : jours < 60 ? 'partiel' : 'present',
          jours < 0 ? 'expire depuis {n} jour(s)' : 'expire dans {n} jour(s)', { n: Math.abs(jours) }));
      }
      const statuts = lu.statuts || [];
      enregistrement.push(statuts.some(s => /transfer prohibited/i.test(s))
        ? ligne('Verrou de transfert', 'present', 'transfert bloque par le bureau d enregistrement')
        : ligne('Verrou de transfert', 'partiel', 'aucun verrou de transfert : le domaine peut etre transfere sans etape de plus'));
      if (statuts.some(s => /hold|redemption|pending delete/i.test(s))) enregistrement.push(ligne('Statut', 'inoperant', 'statut critique : {s}', { s: statuts.join(', ') }));
      if (lu.dnssec) enregistrement.push(lu.dnssec.signe ? ligne('DNSSEC', 'present', 'delegation signee ({n} DS)', { n: lu.dnssec.ds }) : ligne('DNSSEC', 'absent', 'delegation non signee'));
    } catch { enregistrement.push(ligne('RDAP', 'info', 'reponse RDAP illisible')); }
  } else if (rdap && rdap.erreur) enregistrement.push(ligne('RDAP', 'info', 'registre injoignable : {e}', { e: rdap.erreur }, ['e']));
  if (enregistrement.length) sections.push({ nom: 'Enregistrement du domaine', lignes: enregistrement, source: 'rdap' });

  /* Certificats emis, rapproches de CAA. */
  const ct = [];
  if (certificats && certificats.json) {
    try {
      const certs = lireJournal(certificats.source || 'crtsh', certificats.json);
      const b = bilanCertificats(certs, maintenant);
      ct.push(ligne('Certificats valides', b.valides ? 'present' : 'info', '{n} certificat(s) valide(s), {t} au total', { n: b.valides, t: b.total }));
      if (b.recents) ct.push(ligne('Emis ces sept derniers jours', 'info', '{n} certificat(s)', { n: b.recents }));
      const autorites = parEmetteur(certs.filter(c => c.fin && c.fin > maintenant));
      for (const a of autorites) {
        const d = domaineCaaDe(a.emetteur);
        const autorise = !caa.length || (d && caa.includes(d));
        ct.push(ligne('Autorite', autorise ? 'info' : 'inoperant', autorise ? '{e} : {n} certificat(s)' : '{e} : {n} certificat(s), hors de la politique CAA ({caa})',
          { e: a.emetteur, n: a.n, caa: caa.join(', ') }));
      }
    } catch { ct.push(ligne('Certificate Transparency', 'info', 'reponse illisible')); }
  } else if (certificats && certificats.erreur) ct.push(ligne('Certificate Transparency', 'info', 'journal injoignable : {e}', { e: certificats.erreur }, ['e']));
  if (ct.length) sections.push({ nom: 'Certificats emis', lignes: ct, source: 'ct' });

  /* robots.txt. */
  const rb = [];
  if (robots && !robots.erreur) {
    if (robots.statut >= 200 && robots.statut < 300) {
      const lu = lireRobots(robots.corps || '');
      const ia = bilanRobots(lu, ROBOTS_IA);
      rb.push(ligne('robots.txt', 'present', '{g} groupe(s), {s} sitemap(s)', { g: lu.groupes.length, s: lu.sitemaps.length }));
      rb.push(ligne('Robots d IA', 'info', '{b} bloque(s) sur {n}', { b: ia.filter(x => x.statut === 'bloque').length, n: ia.length }));
    } else rb.push(ligne('robots.txt', 'info', 'pas de robots.txt (statut {s}) : tout est permis aux robots', { s: robots.statut || '—' }));
  }
  if (rb.length) sections.push({ nom: 'Robots', lignes: rb, source: 'robots' });

  /* CORS avec des origines d essai. */
  if (Array.isArray(cors)) {
    sections.push({ nom: 'CORS', source: 'cors', lignes: cors.length
      ? cors.map(d => ligne('Origines d essai', d.grave ? 'inoperant' : 'partiel', d.cle, d.valeurs || {}))
      : [ligne('Origines d essai', 'present', 'ni une origine quelconque ni « null » ne sont acceptees')] });
  }

  /* En-tetes de securite de la page d accueil. */
  if (Array.isArray(entetes) && entetes.length) {
    const comparaison = comparerAuxEntetes(entetesRecommandes(OPTIONS_PAR_DEFAUT), entetes)
      .filter(c => !['Origin-Agent-Cluster', 'Cross-Origin-Resource-Policy', 'Cross-Origin-Opener-Policy'].includes(c.nom) || c.etat !== 'absent');
    sections.push({ nom: 'En-tetes de securite', source: 'entetes', lignes: comparaison.map(c => ligne(c.nom,
      c.etat === 'conforme' ? 'present' : c.etat === 'absent' ? 'absent' : 'partiel',
      c.etat === 'absent' ? 'absent : {pourquoi}' : c.etat === 'conforme' ? 'present' : 'present, autre valeur : {v}',
      { v: c.actuel, pourquoi: c.pourquoi }, ['pourquoi'])) });
  }

  const resume = { present: 0, partiel: 0, absent: 0, inoperant: 0, info: 0 };
  for (const s of sections) for (const l of s.lignes) resume[l.etat] = (resume[l.etat] || 0) + 1;
  return { hote, a: maintenant, sections, resume };
}

/* La cle d une ligne, pour comparer deux bilans : section, nom, phrase. */
const cleDe = (s, l) => s.nom + '|' + (l.nom || '') + '|' + l.texte;

/** Ce qui a change entre deux bilans : [{ section, nom, avant, apres }], chaque cote { etat, texte, valeurs } ou null. */
export function comparerBilans(avant, apres) {
  const index = b => {
    const m = new Map();
    for (const s of (b && b.sections) || []) for (const l of s.lignes) m.set(cleDe(s, l), { section: s.nom, nom: l.nom || '', l });
    return m;
  };
  const a = index(avant);
  const b = index(apres);
  const changements = [];
  const memeValeurs = (x, y) => JSON.stringify(x.valeurs || {}) === JSON.stringify(y.valeurs || {});
  for (const [k, y] of b) {
    const x = a.get(k);
    if (!x) changements.push({ section: y.section, nom: y.nom, avant: null, apres: y.l });
    else if (x.l.etat !== y.l.etat || !memeValeurs(x.l, y.l)) changements.push({ section: y.section, nom: y.nom, avant: x.l, apres: y.l });
  }
  for (const [k, x] of a) if (!b.has(k)) changements.push({ section: x.section, nom: x.nom, avant: x.l, apres: null });
  return changements;
}

export const SYMBOLES_BILAN = { present: '✓', absent: '—', partiel: '◐', inoperant: '✗', info: '·' };

/* Le texte d une ligne, dans la langue de l interface. */
function texteLigne(l, t, tp) {
  const valeurs = { ...(l.valeurs || {}) };
  for (const cle of l.aTraduire || []) valeurs[cle] = t(valeurs[cle]);
  return tp(l.texte, valeurs);
}

/** Le bilan en Markdown. `t` et `tp` traduisent. */
export function bilanMarkdown(bilan, t = x => x, tp = (x, v) => x.replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : m))) {
  const r = bilan.resume;
  const lignes = ['# ' + tp('Bilan de {hote}', { hote: bilan.hote }), '', new Date(bilan.a).toISOString(), '',
    tp('{p} en place, {m} a ameliorer, {a} absent(s), {i} a corriger', { p: r.present, m: r.partiel, a: r.absent, i: r.inoperant }), ''];
  for (const s of bilan.sections) {
    lignes.push('## ' + t(s.nom), '');
    for (const l of s.lignes) lignes.push('- ' + SYMBOLES_BILAN[l.etat] + ' ' + (l.nom ? '**' + t(l.nom) + '** — ' : '') + texteLigne(l, t, tp));
    lignes.push('');
  }
  return lignes.join('\n');
}

const echapper = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Le bilan en page HTML autonome : rien a charger, aucun script. */
export function bilanHtml(bilan, t = x => x, tp = (x, v) => x.replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : m)), langue = 'fr') {
  const couleurs = { present: '#2ea043', partiel: '#d29922', absent: '#8b949e', inoperant: '#f85149', info: '#58a6ff' };
  const r = bilan.resume;
  const corps = bilan.sections.map(s => '<h2>' + echapper(t(s.nom)) + '</h2><ul>' + s.lignes.map(l => '<li><b style="color:' + couleurs[l.etat] + '">'
    + SYMBOLES_BILAN[l.etat] + '</b> ' + (l.nom ? '<strong>' + echapper(t(l.nom)) + '</strong> — ' : '') + echapper(texteLigne(l, t, tp)) + '</li>').join('') + '</ul>').join('\n');
  return '<!doctype html>\n<html lang="' + langue + '"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'">'
    + '<title>' + echapper(tp('Bilan de {hote}', { hote: bilan.hote })) + '</title><style>body{font:15px/1.5 system-ui,sans-serif;max-width:900px;margin:2em auto;padding:0 1em;color:#1f2328}'
    + 'h1{font-size:1.6em}h2{font-size:1.15em;margin-top:1.6em;border-bottom:1px solid #d0d7de}ul{list-style:none;padding:0}li{padding:.2em 0}small{color:#57606a}</style></head><body>'
    + '<h1>' + echapper(tp('Bilan de {hote}', { hote: bilan.hote })) + '</h1><p><small>' + echapper(new Date(bilan.a).toISOString()) + ' · SWIFT (by D4RK)</small></p>'
    + '<p>' + echapper(tp('{p} en place, {m} a ameliorer, {a} absent(s), {i} a corriger', { p: r.present, m: r.partiel, a: r.absent, i: r.inoperant })) + '</p>'
    + corps + '</body></html>\n';
}
