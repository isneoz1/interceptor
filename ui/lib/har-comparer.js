/* Comparer deux HAR — SWIFT (by D4RK)
 *
 * Deux enregistrements HAR (HTTP Archive 1.2) de la meme page — avant et
 * apres un deploiement, avec et sans une extension, sur deux machines — mis
 * face a face : requetes apparues ou disparues, statuts changes, ce qui est
 * devenu plus lent ou plus lourd, les nouvelles erreurs, et les totaux par
 * hote et par type. Un seul HAR donne son propre bilan.
 *
 * Deux requetes se correspondent par methode et adresse ; les parametres
 * qui changent a chaque chargement (_, t, ts, cb, v, nonce…) sont ignores,
 * et, sur demande, toute la chaine de requete.
 */

const VOLATILS = new Set(['_', 't', 'ts', 'cb', 'v', 'ver', 'timestamp', 'nonce', 'rand', 'random', 'cachebust', 'cache_bust',
  'rnd', 'r', 'z', 'bust', '_t', '_ts', 'time', 'callback', 'jsonp']);

const nombre = v => (Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : 0);

function famille(mime, url) {
  const m = String(mime || '').toLowerCase();
  if (/html/.test(m)) return 'document';
  if (/css/.test(m)) return 'feuille de style';
  if (/javascript|ecmascript/.test(m)) return 'script';
  if (/^image\//.test(m)) return 'image';
  if (/font|woff|otf|ttf/.test(m)) return 'police';
  if (/json|xml|protobuf|grpc/.test(m)) return 'donnees';
  if (/^(audio|video)\//.test(m)) return 'media';
  if (/\.(js|mjs)(\?|$)/i.test(url)) return 'script';
  if (/\.css(\?|$)/i.test(url)) return 'feuille de style';
  return 'autre';
}

/** Lit un HAR en entrees simples. */
export function lireHar(source) {
  const har = typeof source === 'string' ? JSON.parse(source) : source;
  const log = har && har.log;
  if (!log || !Array.isArray(log.entries)) throw new Error('HAR illisible : log.entries est attendu');
  const entrees = log.entries.map((e, k) => {
    const req = e.request || {};
    const rep = e.response || {};
    const contenu = rep.content || {};
    const url = String(req.url || '');
    let hote = '';
    try { hote = new URL(url).host; } catch { hote = ''; }
    const debut = Date.parse(e.startedDateTime);
    const transfert = nombre(rep._transferSize) || (nombre(rep.bodySize) + nombre(rep.headersSize));
    return {
      rang: k, methode: String(req.method || 'GET').toUpperCase(), url, hote, statut: Number(rep.status) || 0,
      mime: String(contenu.mimeType || '').split(';')[0], famille: famille(contenu.mimeType, url),
      taille: nombre(contenu.size) || nombre(rep.bodySize), transfert, temps: nombre(e.time),
      attente: nombre(e.timings && e.timings.wait), debut: Number.isFinite(debut) ? debut : null,
      protocole: String(rep.httpVersion || ''), ip: String(e.serverIPAddress || ''),
      cache: !!(e.cache && (e.cache.beforeRequest || e.cache.afterRequest)) || rep.status === 304
    };
  });
  return { entrees, createur: log.creator ? [log.creator.name, log.creator.version].filter(Boolean).join(' ') : '', pages: (log.pages || []).length };
}

/** La cle de correspondance d une requete. */
export function cleRequete(e, { sansRequete = false } = {}) {
  let u;
  try { u = new URL(e.url); } catch { return e.methode + ' ' + e.url; }
  u.hash = '';
  if (sansRequete) u.search = '';
  else {
    const garder = [...u.searchParams.entries()].filter(([n]) => !VOLATILS.has(n.toLowerCase())).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    u.search = new URLSearchParams(garder).toString();
  }
  return e.methode + ' ' + u.href;
}

/** Les totaux d un HAR. */
export function totauxHar(entrees) {
  let octets = 0;
  let poids = 0;
  let erreurs = 0;
  let debut = Infinity;
  let fin = 0;
  for (const e of entrees) {
    octets += e.transfert;
    poids += e.taille;
    if (e.statut >= 400 || e.statut === 0) erreurs++;
    if (e.debut != null) { debut = Math.min(debut, e.debut); fin = Math.max(fin, e.debut + e.temps); }
  }
  return { requetes: entrees.length, octets, poids, erreurs, duree: Number.isFinite(debut) ? Math.round(fin - debut) : 0 };
}

function grouper(entrees, cle) {
  const m = new Map();
  for (const e of entrees) {
    const k = e[cle] || '—';
    const g = m.get(k) || { n: 0, octets: 0, temps: 0 };
    g.n++;
    g.octets += e.transfert;
    g.temps += e.temps;
    m.set(k, g);
  }
  return m;
}

/** Compare deux HAR lus par lireHar. */
export function comparerHar(a, b, options = {}) {
  const parCle = entrees => {
    const m = new Map();
    for (const e of entrees) {
      const k = cleRequete(e, options);
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(e);
    }
    return m;
  };
  const ma = parCle(a.entrees);
  const mb = parCle(b.entrees);
  const ajoutees = [];
  const retirees = [];
  const paires = [];
  for (const [k, liste] of ma) {
    const autres = mb.get(k) || [];
    liste.forEach((e, i) => { if (i < autres.length) paires.push({ cle: k, a: e, b: autres[i] }); else retirees.push(e); });
  }
  for (const [k, liste] of mb) {
    const avant = ma.get(k) || [];
    liste.forEach((e, i) => { if (i >= avant.length) ajoutees.push(e); });
  }
  const statuts = paires.filter(p => p.a.statut !== p.b.statut);
  const plusLentes = paires.filter(p => p.b.temps - p.a.temps > 50).sort((x, y) => (y.b.temps - y.a.temps) - (x.b.temps - x.a.temps));
  const plusLourdes = paires.filter(p => p.b.transfert - p.a.transfert > 1024).sort((x, y) => (y.b.transfert - y.a.transfert) - (x.b.transfert - x.a.transfert));
  const nouvellesErreurs = [...paires.filter(p => p.b.statut >= 400 && p.a.statut < 400).map(p => p.b), ...ajoutees.filter(e => e.statut >= 400 || e.statut === 0)];
  const ta = totauxHar(a.entrees);
  const tb = totauxHar(b.entrees);
  const comparerGroupes = cle => {
    const ga = grouper(a.entrees, cle);
    const gb = grouper(b.entrees, cle);
    const noms = [...new Set([...ga.keys(), ...gb.keys()])];
    return noms.map(nom => ({ nom, a: ga.get(nom) || { n: 0, octets: 0, temps: 0 }, b: gb.get(nom) || { n: 0, octets: 0, temps: 0 } }))
      .sort((x, y) => Math.abs(y.b.octets - y.a.octets) - Math.abs(x.b.octets - x.a.octets));
  };
  return {
    ajoutees, retirees, statuts, plusLentes, plusLourdes, nouvellesErreurs, communes: paires.length,
    totaux: { a: ta, b: tb }, parHote: comparerGroupes('hote'), parFamille: comparerGroupes('famille'),
    protocoles: { a: [...grouper(a.entrees, 'protocole').entries()], b: [...grouper(b.entrees, 'protocole').entries()] }
  };
}

/** Le bilan d un seul HAR : les plus lentes, les plus lourdes, les erreurs, par hote et par type. */
export function bilanHar(h) {
  const parTemps = [...h.entrees].sort((x, y) => y.temps - x.temps);
  const parPoids = [...h.entrees].sort((x, y) => y.transfert - x.transfert);
  const groupes = cle => [...grouper(h.entrees, cle).entries()].map(([nom, g]) => ({ nom, ...g })).sort((x, y) => y.octets - x.octets);
  return {
    totaux: totauxHar(h.entrees), plusLentes: parTemps, plusLourdes: parPoids,
    erreurs: h.entrees.filter(e => e.statut >= 400 || e.statut === 0), parHote: groupes('hote'), parFamille: groupes('famille'),
    protocoles: groupes('protocole'), depuisCache: h.entrees.filter(e => e.cache).length
  };
}

/** Le texte ressemble-t-il a un HAR ? */
export function ressembleHar(texte) {
  const t = String(texte == null ? '' : texte);
  const debut = t.length > 2000 ? t.substring(0, 2000) : t;
  return /^\s*\{\s*"log"\s*:/.test(debut) && /"entries"\s*:/.test(t.length > 200000 ? t.substring(0, 200000) : t);
}
