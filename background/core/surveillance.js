/* Surveillance — SWIFT (by D4RK)
 *
 * Des sites, des domaines, des noms et des API, revus a intervalle regulier :
 *
 *   site     la page d accueil en https — statut, adresse finale, version
 *            TLS, jours restants du certificat, HSTS, CSP, logiciel annonce ;
 *   domaine  son enregistrement (RDAP) — expiration, statuts ;
 *   dns      A, AAAA, MX, NS et TXT, par DNS sur HTTPS ;
 *   api      une adresse — statut et temps de reponse.
 *
 * Chaque passage est compare au precedent : ce qui a change, et ce qui
 * franchit un seuil (certificat ou domaine qui expire, erreur), s inscrit
 * dans l historique et, si l utilisateur l a permis, s affiche en
 * notification.
 *
 * Ce sont les seules requetes que SWIFT emet sans clic — celles que
 * l utilisateur a programmees lui-meme, vers les cibles qu il a donnees, et
 * seulement tant que le rejeu est autorise. Sans cookies, avec
 * X-Swift-Replay, visibles dans le tableau.
 */
import { B } from '../lib/util.js';
import { config } from './config.js';
import { store } from './store.js';
import { sonder, enregistrementMarque, ENQUETE_COMMANDS, avecDelai, message } from '../api/enquete.js';
import { lireMessageDns } from '../../ui/lib/dns-message.js';
import { base64VersOctets } from '../../ui/lib/bytes.js';
import { lireRdap, dateEvenement } from '../../ui/lib/rdap.js';
import { hoteAVerifier } from '../../ui/lib/verification-site.js';

const CLE = 'surveillance';
const JOUR = 86400000;
export const SORTES = ['site', 'domaine', 'dns', 'api'];
export const INTERVALLES = [15, 60, 360, 1440];
/* Ce qui change a chaque passage sans rien dire : jamais un « changement ». */
const VOLATILS = new Set(['duree', 'joursCertificat', 'joursDomaine']);

let elements = [];
let charge = false;
let minuteur = null;
let enCours = false;

async function charger() {
  if (charge) return;
  try {
    const lu = await B.storage.local.get(CLE);
    elements = Array.isArray(lu && lu[CLE]) ? lu[CLE] : [];
  } catch { elements = []; }
  charge = true;
}
async function garder() {
  try { await B.storage.local.set({ [CLE]: elements }); } catch { /* stockage plein : on garde en memoire */ }
}

const uuid = () => (globalThis.crypto && typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).substring(2));
const entete = (liste, nom) => {
  const h = (liste || []).find(x => String(x.name).toLowerCase() === nom);
  return h ? String(h.value) : null;
};

/** Une cible valide pour une sorte, ou null. */
export function cibleValide(sorte, cible) {
  const c = String(cible == null ? '' : cible).trim();
  if (sorte === 'api') {
    try { const u = new URL(c); return /^https?:$/.test(u.protocol) ? u.href : null; } catch { return null; }
  }
  const h = hoteAVerifier(c);
  return h ? (sorte === 'site' ? h.cible : h.nom) : null;
}

/* ------------------------------- Les releves ------------------------------- */
async function releveSite(cible, maintenant) {
  const marque = uuid();
  const s = await sonder('https://' + cible + '/', marque, false);
  if (s.erreur) return { faits: { erreur: s.erreur }, alertes: ['injoignable'] };
  const id = await enregistrementMarque(marque);
  const rec = id != null ? store.records.get(id) : null;
  const sec = rec && rec.security ? rec.security : null;
  const cert = sec && Array.isArray(sec.certificates) && sec.certificates[0] ? sec.certificates[0] : null;
  const fin = cert && cert.validityEnd ? Number(cert.validityEnd) : null;
  const faits = {
    statut: s.statut, urlFinale: s.urlFinale || '', tls: sec ? String(sec.protocolVersion || '') : '',
    certificatJusquau: fin ? new Date(fin).toISOString().substring(0, 10) : '', joursCertificat: fin ? Math.floor((fin - maintenant) / JOUR) : null,
    hsts: !!entete(s.entetes, 'strict-transport-security'), csp: !!entete(s.entetes, 'content-security-policy'),
    serveur: entete(s.entetes, 'server') || '', duree: s.duree
  };
  const alertes = [];
  if (s.statut >= 400) alertes.push('erreur');
  if (faits.joursCertificat != null && faits.joursCertificat < 14) alertes.push('certificat');
  return { faits, alertes, recordId: id };
}

async function releveDomaine(cible, maintenant) {
  const res = await ENQUETE_COMMANDS.rdap({ requete: cible });
  if (res.error || !res.resultat || !res.resultat.json) return { faits: { erreur: res.error || 'reponse RDAP illisible' }, alertes: ['injoignable'] };
  const lu = lireRdap(res.resultat.json);
  const exp = dateEvenement(lu, 'expiration');
  const jours = exp ? Math.floor((Date.parse(exp) - maintenant) / JOUR) : null;
  const faits = { expiration: exp ? String(exp).substring(0, 10) : '', joursDomaine: jours, statuts: (lu.statuts || []).slice().sort().join(', '),
    serveursDeNoms: (lu.serveursDeNoms || []).map(n => String(n.nom || '').toLowerCase()).sort().join(', ') };
  const alertes = jours != null && jours < 30 ? ['domaine'] : [];
  if ((lu.statuts || []).some(x => /hold|redemption|pending delete/i.test(x))) alertes.push('statut');
  return { faits, alertes };
}

async function releveDns(cible) {
  const faits = {};
  for (const type of ['A', 'AAAA', 'MX', 'NS', 'TXT']) {
    const res = await ENQUETE_COMMANDS.dnsDoh({ nom: cible, type, resolveur: 'cloudflare' });
    if (res.error) { faits[type] = '?'; continue; }
    try {
      const m = lireMessageDns(base64VersOctets(res.resultat.octets));
      faits[type] = (m.reponses || []).filter(rr => rr.typeNom === type).map(rr => String(rr.donnees)).sort().join(' | ');
    } catch { faits[type] = '?'; }
  }
  return { faits, alertes: Object.values(faits).every(v => v === '?') ? ['injoignable'] : [] };
}

async function releveApi(cible) {
  const debut = Date.now();
  try {
    const r = await avecDelai(cible, { method: 'GET', credentials: 'omit', cache: 'no-store', redirect: 'follow', headers: { 'X-Swift-Replay': '1' } });
    await r.text().catch(() => '');
    const faits = { statut: r.status, duree: Date.now() - debut };
    return { faits, alertes: r.status >= 400 ? ['erreur'] : [] };
  } catch (e) {
    return { faits: { erreur: message(e) }, alertes: ['injoignable'] };
  }
}

const RELEVES = { site: releveSite, domaine: releveDomaine, dns: releveDns, api: releveApi };

/** Ce qui a change d un releve a l autre : [{ cle, avant, apres }]. */
export function changementsEntre(avant, apres) {
  if (!avant) return [];
  const cles = new Set([...Object.keys(avant), ...Object.keys(apres)]);
  const sortie = [];
  for (const k of cles) {
    if (VOLATILS.has(k)) continue;
    const a = avant[k] == null ? '' : String(avant[k]);
    const b = apres[k] == null ? '' : String(apres[k]);
    if (a !== b) sortie.push({ cle: k, avant: a, apres: b });
  }
  return sortie;
}

async function notifier(el, changements, alertes) {
  if (!B.notifications || !B.permissions) return;
  try {
    if (!(await B.permissions.contains({ permissions: ['notifications'] }))) return;
    const texte = [...alertes.map(a => '⚠ ' + a), ...changements.map(c => c.cle + ' : ' + (c.avant || '—') + ' → ' + (c.apres || '—'))].join('\n');
    await B.notifications.create('swift-surveillance-' + el.id + '-' + Date.now(), {
      type: 'basic', iconUrl: B.runtime.getURL('icons/icon.svg'), title: 'SWIFT — ' + el.cible, message: texte.substring(0, 400)
    });
  } catch { /* notifications refusees : l historique suffit */ }
}

/** Releve un element maintenant ; rend le releve. */
export async function relever(el, maintenant = Date.now()) {
  const fonction = RELEVES[el.sorte];
  if (!fonction) return null;
  let r;
  try { r = await fonction(el.cible, maintenant); }
  catch (e) { r = { faits: { erreur: message(e) }, alertes: ['injoignable'] }; }
  const precedent = el.dernier ? el.dernier.faits : null;
  const changements = changementsEntre(precedent, r.faits);
  const nouvellesAlertes = r.alertes.filter(a => !(el.dernier && (el.dernier.alertes || []).includes(a)));
  el.dernier = { a: maintenant, faits: r.faits, alertes: r.alertes, recordId: r.recordId || null };
  if (changements.length || nouvellesAlertes.length || !precedent) {
    el.historique = [{ a: maintenant, changements, alertes: r.alertes, premier: !precedent }, ...(el.historique || [])].slice(0, 50);
  }
  if (precedent && (changements.length || nouvellesAlertes.length)) await notifier(el, changements, nouvellesAlertes);
  return el.dernier;
}

async function tick() {
  if (enCours || !config.get('replayEnabled')) return;
  enCours = true;
  try {
    await charger();
    const maintenant = Date.now();
    let fait = false;
    for (const el of elements) {
      if (!el.actif) continue;
      const echeance = el.dernier ? el.dernier.a + el.intervalle * 60000 : 0;
      if (maintenant < echeance) continue;
      await relever(el, maintenant);
      fait = true;
    }
    if (fait) await garder();
  } finally { enCours = false; }
}

/** Demarre la surveillance : un passage par minute, qui ne releve que ce qui est du. */
export async function demarrerSurveillance() {
  await charger();
  if (!minuteur) minuteur = setInterval(() => { tick().catch(() => {}); }, 60000);
}
export function arreterSurveillance() { if (minuteur) clearInterval(minuteur); minuteur = null; }

const DESACTIVE = 'Le rejeu est desactive. Reglages -> Interception active -> Autoriser le rejeu.';

export const SURVEILLANCE_COMMANDS = {
  surveillanceListe: async () => {
    await charger();
    return { ok: true, elements, enPause: !config.get('replayEnabled') };
  },
  surveillanceAjouter: async ({ sorte, cible, intervalle = 60 }) => {
    await charger();
    if (!SORTES.includes(sorte)) return { error: 'sorte de surveillance inconnue : ' + String(sorte) };
    const c = cibleValide(sorte, cible);
    if (!c) return { error: 'cible invalide : ' + String(cible == null ? '' : cible) };
    if (elements.some(e => e.sorte === sorte && e.cible === c)) return { error: 'deja surveille : ' + c };
    if (elements.length >= 50) return { error: 'cinquante surveillances au plus' };
    const el = { id: uuid(), sorte, cible: c, intervalle: INTERVALLES.includes(Number(intervalle)) ? Number(intervalle) : 60, actif: true, cree: Date.now(), dernier: null, historique: [] };
    elements.push(el);
    await garder();
    return { ok: true, element: el };
  },
  surveillanceRetirer: async ({ id }) => {
    await charger();
    const avant = elements.length;
    elements = elements.filter(e => e.id !== id);
    await garder();
    return avant === elements.length ? { error: 'surveillance introuvable' } : { ok: true };
  },
  surveillanceBasculer: async ({ id, actif }) => {
    await charger();
    const el = elements.find(e => e.id === id);
    if (!el) return { error: 'surveillance introuvable' };
    el.actif = !!actif;
    await garder();
    return { ok: true, element: el };
  },
  surveillanceLancer: async ({ id }) => {
    if (!config.get('replayEnabled')) return { error: DESACTIVE };
    await charger();
    const el = elements.find(e => e.id === id);
    if (!el) return { error: 'surveillance introuvable' };
    await relever(el);
    await garder();
    return { ok: true, element: el };
  }
};

/** Pour les tests : repartir d une liste vide. */
export function oublierSurveillance() { elements = []; charge = true; }
