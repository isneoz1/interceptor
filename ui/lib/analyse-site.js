/* Ce qu un site fait de vous, et a quelle vitesse — SWIFT (by D4RK)
 *
 * Deux lectures du trafic capture d un site, sans rien envoyer :
 *
 *   confidentialite  les tiers contactes, regroupes par domaine, avec la
 *                    categorie que leur donne la protection contre le
 *                    pistage de Firefox ; les cookies qu ils posent et
 *                    recoivent ; ce que les requetes leur apprennent —
 *                    adresse de courriel, en clair ou hachee, numero de
 *                    telephone, adresse de la page visitee, identifiants de
 *                    visiteur, mesures d ecran, indices client a forte
 *                    entropie ;
 *   performance      la cascade de chargement, le poids par type, et ce qui
 *                    ralentit : reponses non compressees, cache court ou
 *                    absent, images lourdes, HTTP/1.1, ressources
 *                    bloquantes, redirections, doublons, erreurs.
 *
 * Les resumes de la capture suffisent pour l essentiel ; le detail (en-tetes,
 * corps envoyes, minutage du navigateur) precise ce qui peut l etre.
 */
import { domaineOrganisationnel } from './courriel.js';

/* La protection contre le pistage de Firefox (urlClassification). */
export const CATEGORIES_FIREFOX = new Map([
  ['tracking', 'pistage'], ['tracking_ad', 'publicite'], ['tracking_analytics', 'mesure d audience'], ['tracking_social', 'reseaux sociaux'],
  ['tracking_content', 'contenu pisteur'], ['any_basic_tracking', 'pistage (liste de base)'], ['any_strict_tracking', 'pistage (liste stricte)'],
  ['any_social_tracking', 'reseaux sociaux'], ['fingerprinting', 'empreinte du navigateur'], ['fingerprinting_content', 'empreinte du navigateur'],
  ['cryptomining', 'minage de cryptomonnaie'], ['cryptomining_content', 'minage de cryptomonnaie'], ['emailtracking', 'pistage des courriels'],
  ['emailtracking_content', 'pistage des courriels'], ['consentmanager', 'gestion du consentement'], ['antifraud', 'anti-fraude']
]);

const hoteDe = url => { try { return new URL(url).hostname.toLowerCase(); } catch { return ''; } };
/* Le nom d hote sans le port : une page de localhost:8443 et ses ressources,
   rangees d apres l initiateur (qui n a pas de port), sont le meme site. */
const sansPort = h => String(h || '').toLowerCase().replace(/^(\[[^\]]+\]):\d+$/, '$1').replace(/^([^:[\]]+):\d+$/, '$1');
const hoteRequete = r => hoteDe(r.url) || sansPort(r.host);
/* Une adresse IP reste entiere : 127.0.0.1 n est pas un domaine « 0.1 ». */
const domaine = h => (/^\d{1,3}(\.\d{1,3}){3}$|:/.test(String(h || '')) ? String(h) : domaineOrganisationnel(h));
/** Le site d un nom d hote : port ote, adresse IP entiere, domaine organisationnel sinon. */
export const siteDHote = h => domaine(sansPort(h));
/** Une requete part-elle hors du site ? */
export const estTiers = (r, site) => domaine(hoteRequete(r)) !== site;

/** Le site d une requete : l hote du document qui l a demandee, ou le sien pour une page. */
export function siteDe(r) {
  if (r.type === 'main_frame') return domaine(hoteRequete(r));
  const h = hoteDe(r.initiator || '');
  return h ? domaine(h) : '';
}

/** Les sites dont la capture a vu des pages, du plus charge au moins charge. */
export function sitesCaptures(resumes) {
  const m = new Map();
  for (const r of resumes || []) {
    const s = siteDe(r);
    if (!s || /^(moz-extension|about|chrome)/.test(s)) continue;
    const g = m.get(s) || { site: s, requetes: 0, pages: 0 };
    g.requetes++;
    if (r.type === 'main_frame') g.pages++;
    m.set(s, g);
  }
  return [...m.values()].filter(g => g.pages > 0).sort((a, b) => b.requetes - a.requetes);
}

export const requetesDuSite = (resumes, site) => (resumes || []).filter(r => siteDe(r) === site);

const entete = (liste, nom) => {
  const h = (liste || []).find(x => String(x.name).toLowerCase() === nom);
  return h ? String(h.value) : null;
};

/* ----------------------------- Confidentialite ---------------------------- */
const RE_COURRIEL = /[A-Za-z0-9._%+-]+(?:@|%40)[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const RE_TELEPHONE = /(?:^|[=&\s"'])(\+|%2B)\d{7,15}(?=$|[&\s"'])/;
const PARAMETRES_PAGE = ['dl', 'url', 'page', 'href', 'location', 'loc', 'u', 'referrer', 'ref', 'r', 'dr', 'p', 'page_url', 'pageurl', 'source_url'];
const PARAMETRES_IDENTIFIANT = new Map([
  ['cid', 'identifiant Google Analytics'], ['_ga', 'identifiant Google Analytics'], ['uid', 'identifiant d utilisateur'], ['user_id', 'identifiant d utilisateur'],
  ['userid', 'identifiant d utilisateur'], ['fbp', 'identifiant Facebook (_fbp)'], ['_fbp', 'identifiant Facebook (_fbp)'], ['fbc', 'clic Facebook (_fbc)'],
  ['anonymousid', 'identifiant de visiteur'], ['visitorid', 'identifiant de visiteur'], ['visitor_id', 'identifiant de visiteur'], ['deviceid', 'identifiant d appareil'],
  ['device_id', 'identifiant d appareil'], ['ajs_anonymous_id', 'identifiant de visiteur (Segment)'], ['_hjid', 'identifiant Hotjar'], ['muid', 'identifiant Microsoft']
]);
const PARAMETRES_ECRAN = ['sr', 'vp', 'sd', 'screen', 'screen_resolution', 'viewport', 'resolution', 'colordepth', 'tz', 'timezone', 'ul'];
const INDICES_FORTS = ['sec-ch-ua-full-version-list', 'sec-ch-ua-full-version', 'sec-ch-ua-platform-version', 'sec-ch-ua-model', 'sec-ch-ua-arch', 'sec-ch-ua-bitness'];

/** Ce qu une requete apprend a un tiers : [{ sorte, detail }]. */
export function donneesEnvoyees(rec, siteHote) {
  const sortie = [];
  const url = String(rec.finalUrl || rec.url || '');
  let u = null;
  try { u = new URL(url); } catch { u = null; }
  const corps = rec.requestBody && typeof rec.requestBody.text === 'string' ? rec.requestBody.text : '';
  const textes = [decodeURIComponentSur(u ? u.search : ''), corps.length > 65536 ? corps.substring(0, 65536) : corps];
  for (const t of textes) {
    if (RE_COURRIEL.test(t)) sortie.push({ sorte: 'adresse de courriel' });
    if (RE_TELEPHONE.test(t)) sortie.push({ sorte: 'numero de telephone' });
  }
  if (u) {
    for (const [nom, valeur] of u.searchParams) {
      const n = nom.toLowerCase();
      if (/^(em|email|hashed_?email|sha256_?email|ud\[em\])$/.test(n) && /^[0-9a-f]{64}$/i.test(valeur)) sortie.push({ sorte: 'adresse de courriel hachee' });
      if (PARAMETRES_PAGE.includes(n) && siteHote && hoteDe(valeur).endsWith(siteHote)) sortie.push({ sorte: 'adresse de la page visitee' });
      if (PARAMETRES_IDENTIFIANT.has(n)) sortie.push({ sorte: PARAMETRES_IDENTIFIANT.get(n) });
      if (PARAMETRES_ECRAN.includes(n)) sortie.push({ sorte: 'mesures de l ecran ou du fuseau' });
      if (/^(lat|latitude|lon|lng|longitude|geo)$/.test(n)) sortie.push({ sorte: 'position geographique' });
    }
  }
  const referer = entete(rec.requestHeaders, 'referer');
  if (referer && siteHote && hoteDe(referer).endsWith(siteHote) && /[?]/.test(referer)) sortie.push({ sorte: 'adresse de la page, parametres compris (Referer)' });
  if (entete(rec.requestHeaders, 'cookie')) sortie.push({ sorte: 'cookies' });
  if (INDICES_FORTS.some(n => entete(rec.requestHeaders, n))) sortie.push({ sorte: 'indices client a forte entropie' });
  const vus = new Set();
  return sortie.filter(x => (vus.has(x.sorte) ? false : vus.add(x.sorte)));
}

function decodeURIComponentSur(s) { try { return decodeURIComponent(s.replace(/\+/g, ' ')); } catch { return s; } }

/**
 * Le rapport de confidentialite d un site.
 * @param resumes  les resumes de la capture
 * @param details  Map id -> enregistrement detaille (facultatif)
 */
export function rapportConfidentialite(resumes, site, details = new Map()) {
  const requetes = requetesDuSite(resumes, site);
  const tiers = requetes.filter(r => estTiers(r, site));
  const parDomaine = new Map();
  for (const r of tiers) {
    const d = domaine(hoteRequete(r));
    const g = parDomaine.get(d) || { domaine: d, requetes: 0, octets: 0, hotes: new Set(), categories: new Set(), cookiesPoses: 0, donnees: new Map() };
    g.requetes++;
    g.octets += Number(r.transferSize || r.size || 0);
    g.hotes.add(hoteRequete(r));
    for (const c of String(r.classified || '').split(/\s+/).filter(Boolean)) g.categories.add(CATEGORIES_FIREFOX.get(c) || c);
    g.cookiesPoses += Number(r.setCookies || 0);
    const detail = details.get(r.id);
    if (detail) for (const x of donneesEnvoyees(detail, site)) g.donnees.set(x.sorte, (g.donnees.get(x.sorte) || 0) + 1);
    parDomaine.set(d, g);
  }
  const domaines = [...parDomaine.values()].map(g => ({ ...g, hotes: [...g.hotes].sort(), categories: [...g.categories].sort(),
    donnees: [...g.donnees.entries()].map(([sorte, n]) => ({ sorte, n })) })).sort((a, b) => b.requetes - a.requetes);
  const traqueurs = domaines.filter(d => d.categories.length);
  const envois = new Map();
  for (const d of domaines) for (const x of d.donnees) envois.set(x.sorte, (envois.get(x.sorte) || []).concat(d.domaine));
  return {
    site, requetes: requetes.length, tiers: tiers.length, domaines, traqueurs,
    cookiesTiers: domaines.reduce((n, d) => n + d.cookiesPoses, 0),
    empreinte: domaines.filter(d => d.categories.includes('empreinte du navigateur')).map(d => d.domaine),
    envois: [...envois.entries()].map(([sorte, liste]) => ({ sorte, domaines: liste })),
    detailsLus: details.size
  };
}

/* ------------------------------- Performance ------------------------------ */
const TEXTUEL = /^(text\/|application\/(javascript|x-javascript|ecmascript|json|ld\+json|xml|manifest\+json|wasm)|image\/svg\+xml)/i;
const FAMILLES = [['main_frame', 'document'], ['sub_frame', 'document'], ['stylesheet', 'feuille de style'], ['script', 'script'], ['image', 'image'],
  ['imageset', 'image'], ['font', 'police'], ['xmlhttprequest', 'donnees'], ['media', 'media'], ['websocket', 'donnees'], ['beacon', 'donnees'], ['ping', 'donnees']];
const familleDe = type => (FAMILLES.find(([t]) => t === type) || [null, 'autre'])[1];

function maxAge(cache, expires, date) {
  const c = String(cache || '').toLowerCase();
  if (/no-store|no-cache/.test(c)) return 0;
  const m = /max-age=(\d+)/.exec(c);
  if (m) return Number(m[1]);
  if (expires && date) { const e = Date.parse(expires) - Date.parse(date); if (Number.isFinite(e)) return Math.max(0, Math.round(e / 1000)); }
  return null;
}

/** Le rapport de performance d un site, d apres sa capture. */
export function rapportPerformance(resumes, site, details = new Map()) {
  const requetes = requetesDuSite(resumes, site).filter(r => r.startTime).sort((a, b) => a.startTime - b.startTime);
  if (!requetes.length) return null;
  const t0 = requetes[0].startTime;
  const fin = Math.max(...requetes.map(r => r.endTime || r.startTime + (r.duration || 0)));
  const cascade = requetes.map(r => ({ id: r.id, url: r.url, type: familleDe(r.type), debut: r.startTime - t0, duree: Math.max(0, r.duration || ((r.endTime || r.startTime) - r.startTime)),
    octets: Number(r.transferSize || r.size || 0), statut: r.statusCode, protocole: r.protocol || '', cache: !!r.fromCache, tiers: estTiers(r, site) }));
  const parType = new Map();
  for (const c of cascade) {
    const g = parType.get(c.type) || { type: c.type, requetes: 0, octets: 0 };
    g.requetes++;
    g.octets += c.octets;
    parType.set(c.type, g);
  }
  const constats = [];
  const ajouter = (cle, liste, conseil) => { if (liste.length) constats.push({ cle, conseil, liste: liste.map(r => r.url || r) }); };
  const document = requetes.find(r => r.type === 'main_frame');
  const docDetail = document ? details.get(document.id) : null;
  const ttfb = docDetail && docDetail.perf && docDetail.perf.timings && Number.isFinite(docDetail.perf.timings.wait) && docDetail.perf.timings.wait >= 0 ? docDetail.perf.timings.wait : null;
  const nonCompresses = [];
  const sansCache = [];
  const bloquants = [];
  for (const r of requetes) {
    const d = details.get(r.id);
    if (!d || r.fromCache) continue;
    const mime = String(r.mime || entete(d.responseHeaders, 'content-type') || '');
    if (TEXTUEL.test(mime) && Number(r.size || 0) > 1024 && !entete(d.responseHeaders, 'content-encoding') && r.statusCode === 200) nonCompresses.push(r);
    if (['stylesheet', 'script', 'font', 'image', 'imageset'].includes(r.type) && r.statusCode === 200) {
      const age = maxAge(entete(d.responseHeaders, 'cache-control'), entete(d.responseHeaders, 'expires'), entete(d.responseHeaders, 'date'));
      if (age == null || age < 86400) sansCache.push(r);
    }
    if (d.perf && d.perf.renderBlockingStatus === 'blocking') bloquants.push(r);
  }
  ajouter('{n} reponse(s) texte sans compression', nonCompresses, 'servez-les en gzip, Brotli ou zstd : souvent quatre fois moins d octets');
  ajouter('{n} ressource(s) statique(s) au cache court ou absent', sansCache, 'nommez les fichiers d apres leur contenu et servez-les avec Cache-Control: max-age=31536000, immutable');
  ajouter('{n} ressource(s) qui bloquent l affichage', bloquants, 'chargez les scripts en defer ou async, les feuilles de style non critiques plus tard');
  ajouter('{n} image(s) de plus de 200 Ko en JPEG, PNG ou GIF', requetes.filter(r => (r.type === 'image' || r.type === 'imageset') && Number(r.size || 0) > 200000 && /jpe?g|png|gif/i.test(r.mime || '')), 'AVIF ou WebP, a la taille affichee (srcset)');
  ajouter('{n} script(s) de plus de 500 Ko', requetes.filter(r => r.type === 'script' && Number(r.size || 0) > 500000), 'decoupez le code et ne chargez que ce que la page utilise');
  ajouter('{n} requete(s) en HTTP/1.1', requetes.filter(r => /^http\/1/i.test(r.protocol || '')), 'HTTP/2 ou HTTP/3 multiplexent les requetes sur une connexion');
  ajouter('{n} requete(s) redirigee(s)', requetes.filter(r => r.redirects > 0), 'chaque redirection coute un aller-retour : pointez directement vers l adresse finale');
  ajouter('{n} requete(s) en erreur', requetes.filter(r => r.statusCode >= 400 || r.state === 'error'), 'une ressource absente coute une requete pour rien');
  ajouter('{n} police(s) qui ne sont pas en WOFF2', requetes.filter(r => r.type === 'font' && r.mime && !/woff2/i.test(r.mime)), 'WOFF2 est compresse et compris de tous les navigateurs actuels');
  const comptes = new Map();
  for (const r of requetes) if (!r.fromCache && r.method === 'GET') comptes.set(r.url, (comptes.get(r.url) || 0) + 1);
  ajouter('{n} adresse(s) chargee(s) plusieurs fois', [...comptes.entries()].filter(([, n]) => n > 1).map(([u]) => u), 'un cache absent ou une page qui recharge la meme chose');
  const octets = cascade.reduce((n, c) => n + c.octets, 0);
  const octetsTiers = cascade.filter(c => c.tiers).reduce((n, c) => n + c.octets, 0);
  return {
    site, cascade, duree: fin - t0, requetes: requetes.length, octets, octetsTiers, partTiers: octets ? Math.round(octetsTiers * 100 / octets) : 0,
    parType: [...parType.values()].sort((a, b) => b.octets - a.octets), ttfb, documentDuree: document ? document.duration || null : null,
    depuisCache: requetes.filter(r => r.fromCache).length, constats, detailsLus: details.size
  };
}

/* --------------------------------- Cookies -------------------------------- */
const SESSION = /sess|sid\b|^sid|token|auth|jwt|login|remember|csrf|xsrf/i;
const JOUR = 86400;

/** Ce qui ne va pas dans un cookie du navigateur (API browser.cookies). */
export function auditerCookie(c, { maintenant = Date.now() } = {}) {
  const constats = [];
  const dire = (grave, cle, valeurs) => constats.push({ grave, cle, valeurs: valeurs || {} });
  if (!c.secure) dire(SESSION.test(c.name), 'sans Secure : il part aussi en http, en clair');
  if (c.sameSite === 'no_restriction' && !c.secure) dire(true, 'SameSite=None sans Secure : les navigateurs le refusent');
  if (SESSION.test(c.name) && !c.httpOnly) dire(true, 'cookie de session lisible par JavaScript (pas de HttpOnly) : un script injecte peut le voler');
  if (!c.sameSite || c.sameSite === 'unspecified') dire(false, 'SameSite absent : Firefox le traite comme Lax');
  if (c.name.startsWith('__Host-') && (!c.secure || !c.hostOnly || c.path !== '/')) dire(true, 'prefixe __Host- non respecte : il faut Secure, Path=/ et aucun Domain');
  if (c.name.startsWith('__Secure-') && !c.secure) dire(true, 'prefixe __Secure- sans Secure');
  if (c.expirationDate && c.expirationDate - maintenant / 1000 > 400 * JOUR) dire(false, 'expire dans plus de 400 jours : Chrome le ramene a 400');
  if ((c.name.length + String(c.value || '').length) > 4096) dire(false, 'plus de 4096 octets : au-dela de la limite des navigateurs');
  if (c.partitionKey && c.partitionKey.topLevelSite) dire(false, 'partitionne pour {s} (protection totale contre les cookies)', { s: c.partitionKey.topLevelSite });
  return constats;
}

/** cookies.txt au format Netscape, que lisent curl, wget et yt-dlp. */
export function cookiesNetscape(cookies) {
  const lignes = ['# Netscape HTTP Cookie File', '# SWIFT (by D4RK)', ''];
  for (const c of cookies) {
    const domaineCookie = (c.hostOnly ? '' : (c.domain.startsWith('.') ? '' : '.')) + c.domain;
    lignes.push([(c.httpOnly ? '#HttpOnly_' : '') + domaineCookie, c.hostOnly ? 'FALSE' : 'TRUE', c.path || '/', c.secure ? 'TRUE' : 'FALSE',
      c.session || !c.expirationDate ? '0' : String(Math.floor(c.expirationDate)), c.name, c.value].join('\t'));
  }
  return lignes.join('\n') + '\n';
}
