/* Lectures groupees et cookies du navigateur — commandes du noyau — SWIFT (by D4RK)
 *
 *   detailsLot      le detail de plusieurs enregistrements en un appel : les
 *                   outils qui lisent toute une capture (connexions OAuth,
 *                   confidentialite, performance) n en font pas cent ;
 *   cookiesListe    les cookies du navigateur pour un domaine, partitions
 *                   comprises (protection totale contre les cookies) ;
 *   cookieSupprimer, cookieEcrire  sur demande, depuis la boite a outils.
 *
 * Aucune n emet de trafic : elles lisent la capture ou le magasin de cookies.
 */
import { B } from '../lib/util.js';
import { store, detail } from '../core/store.js';
import { analyze } from '../core/analyzer.js';

const MAX_LOT = 400;
const propre = c => ({
  name: c.name, value: c.value, domain: c.domain, hostOnly: !!c.hostOnly, path: c.path, secure: !!c.secure, httpOnly: !!c.httpOnly,
  sameSite: c.sameSite || null, session: !!c.session, expirationDate: c.expirationDate || null, storeId: c.storeId || null,
  firstPartyDomain: c.firstPartyDomain || null, partitionKey: c.partitionKey || null
});
const nomDomaine = d => String(d == null ? '' : d).trim().replace(/^\.+/, '').replace(/\.$/, '').toLowerCase();

/* L adresse qui designe un cookie pour l API (remove, set). */
const urlDuCookie = c => (c.secure ? 'https://' : 'http://') + nomDomaine(c.domain) + (c.path || '/');

export const ANALYSES_COMMANDS = {
  detailsLot: ({ ids }) => {
    const liste = (Array.isArray(ids) ? ids : []).filter(x => x != null);
    const records = [];
    for (const id of liste.length > MAX_LOT ? liste.slice(-MAX_LOT) : liste) {
      const rec = store.get(id);
      if (!rec) continue;
      if (!rec.analysis) analyze(rec);
      records.push(detail(rec));
    }
    return { ok: true, records, tronque: liste.length > MAX_LOT };
  },

  cookiesListe: async ({ domaine }) => {
    const d = nomDomaine(domaine);
    if (!d || !/^[a-z0-9.-]+$/.test(d)) return { error: 'nom de domaine invalide : ' + String(domaine == null ? '' : domaine) };
    let cookies;
    try { cookies = await B.cookies.getAll({ domain: d, partitionKey: {} }); }
    catch { cookies = await B.cookies.getAll({ domain: d }); }
    return { ok: true, cookies: (cookies || []).map(propre).sort((a, b) => (a.domain + a.name < b.domain + b.name ? -1 : 1)) };
  },

  cookieSupprimer: async ({ cookie }) => {
    if (!cookie || !cookie.name || !cookie.domain) return { error: 'cookie incomplet' };
    const details = { url: urlDuCookie(cookie), name: cookie.name };
    if (cookie.storeId) details.storeId = cookie.storeId;
    if (cookie.firstPartyDomain) details.firstPartyDomain = cookie.firstPartyDomain;
    if (cookie.partitionKey) details.partitionKey = cookie.partitionKey;
    try { await B.cookies.remove(details); return { ok: true }; }
    catch (e) { return { error: String((e && e.message) || e) }; }
  },

  cookieEcrire: async ({ cookie }) => {
    if (!cookie || !cookie.name || !cookie.domain) return { error: 'cookie incomplet' };
    const details = { url: urlDuCookie(cookie), name: String(cookie.name), value: String(cookie.value == null ? '' : cookie.value),
      path: cookie.path || '/', secure: !!cookie.secure, httpOnly: !!cookie.httpOnly };
    if (!cookie.hostOnly) details.domain = cookie.domain;
    if (cookie.sameSite && cookie.sameSite !== 'unspecified') details.sameSite = cookie.sameSite;
    if (!cookie.session && cookie.expirationDate) details.expirationDate = Number(cookie.expirationDate);
    if (cookie.storeId) details.storeId = cookie.storeId;
    if (cookie.firstPartyDomain) details.firstPartyDomain = cookie.firstPartyDomain;
    if (cookie.partitionKey) details.partitionKey = cookie.partitionKey;
    try { const c = await B.cookies.set(details); return { ok: true, cookie: c ? propre(c) : null }; }
    catch (e) { return { error: String((e && e.message) || e) }; }
  }
};
