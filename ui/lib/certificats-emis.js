/* Certificats emis — SWIFT (by D4RK)
 *
 * Chaque certificat TLS public est inscrit dans des journaux Certificate
 * Transparency (RFC 6962) avant d etre accepte par les navigateurs. Les lire
 * dit quels certificats ont ete emis pour un domaine, par qui, quand — et,
 * au passage, quels sous-domaines existent : une cartographie que le
 * proprietaire n a jamais publiee, et le premier signe d un certificat emis
 * a son insu.
 *
 * Deux sources, au format different : crt.sh (Sectigo) et Cert Spotter
 * (SSLMate). Ce module ramene les deux a une meme forme.
 */

/* « C=US, O=Let's Encrypt, CN=R11 » : le champ voulu d un nom distinctif. */
function champDn(dn, cle) {
  const m = new RegExp('(?:^|,\\s*)' + cle + '=("([^"]*)"|[^,]*)', 'i').exec(String(dn || ''));
  return m ? (m[2] != null ? m[2] : m[1]).trim() : '';
}

/** Le nom lisible d une autorite : son organisation, sinon son CN. */
export function nomEmetteur(dn) {
  const o = champDn(dn, 'O');
  const cn = champDn(dn, 'CN');
  return o && cn ? o + ' (' + cn + ')' : o || cn || String(dn || '');
}

const date = v => {
  if (!v) return null;
  const t = Date.parse(/Z$|[+-]\d\d:?\d\d$/.test(v) ? v : v + 'Z');
  return Number.isFinite(t) ? t : null;
};

/**
 * Ramene la reponse d une source a une liste de certificats :
 * { id, noms, emetteur, debut, fin, serie, revoque, lien }.
 */
export function lireJournal(source, json) {
  if (!Array.isArray(json)) throw new Error('reponse illisible : un tableau JSON est attendu');
  const vus = new Map();
  for (const x of json) {
    if (!x || typeof x !== 'object') continue;
    let c;
    if (source === 'certspotter') {
      c = {
        id: String(x.id || x.cert_sha256 || ''),
        noms: Array.isArray(x.dns_names) ? x.dns_names.map(String) : [],
        emetteur: x.issuer ? (x.issuer.friendly_name || nomEmetteur(x.issuer.name)) : '',
        debut: date(x.not_before), fin: date(x.not_after),
        serie: '',
        revoque: x.revoked === true || (x.revocation && x.revocation.revoked === true),
        lien: x.cert_sha256 ? 'https://crt.sh/?sha256=' + x.cert_sha256 : null
      };
    } else {
      const noms = String(x.name_value || '').split(/\n+/).map(n => n.trim()).filter(Boolean);
      if (x.common_name && !noms.includes(x.common_name)) noms.unshift(String(x.common_name));
      c = {
        id: String(x.id || ''),
        noms,
        emetteur: nomEmetteur(x.issuer_name),
        debut: date(x.not_before), fin: date(x.not_after),
        serie: String(x.serial_number || ''),
        revoque: false,
        lien: x.id ? 'https://crt.sh/?id=' + x.id : null
      };
    }
    /* Un precertificat et son certificat partagent numero de serie et dates. */
    const cle = c.serie ? c.serie + '|' + c.debut : c.id;
    if (!vus.has(cle)) vus.set(cle, c);
  }
  return [...vus.values()].sort((a, b) => (b.debut || 0) - (a.debut || 0));
}

/** Tous les noms vus, sans doublon, les jokers ramenes a leur domaine. */
export function sousDomaines(certificats, domaine) {
  const d = String(domaine || '').toLowerCase();
  const noms = new Map();
  for (const c of certificats) {
    for (const brut of c.noms) {
      const n = brut.toLowerCase().replace(/\.$/, '');
      if (d && n !== d && !n.endsWith('.' + d) && n !== '*.' + d) continue;
      const garde = noms.get(n) || { nom: n, joker: n.startsWith('*.'), certificats: 0, dernier: 0, valide: false };
      garde.certificats++;
      garde.dernier = Math.max(garde.dernier, c.debut || 0);
      if (c.fin && c.fin > Date.now() && (c.debut || 0) <= Date.now() && !c.revoque) garde.valide = true;
      noms.set(n, garde);
    }
  }
  return [...noms.values()].sort((a, b) => a.nom.localeCompare(b.nom));
}

/** Combien de certificats par autorite, de la plus active a la moins. */
export function parEmetteur(certificats) {
  const compte = new Map();
  for (const c of certificats) compte.set(c.emetteur || '?', (compte.get(c.emetteur || '?') || 0) + 1);
  return [...compte.entries()].map(([emetteur, n]) => ({ emetteur, n })).sort((a, b) => b.n - a.n || a.emetteur.localeCompare(b.emetteur));
}

/** Le bilan : valides, expirant sous trente jours, emis ces sept derniers jours. */
export function bilanCertificats(certificats, maintenant = Date.now()) {
  const jour = 86400000;
  let valides = 0;
  let bientot = 0;
  let recents = 0;
  let revoques = 0;
  for (const c of certificats) {
    if (c.revoque) revoques++;
    if (c.fin && c.fin > maintenant && (c.debut || 0) <= maintenant && !c.revoque) {
      valides++;
      if (c.fin - maintenant < 30 * jour) bientot++;
    }
    if (c.debut && maintenant - c.debut < 7 * jour) recents++;
  }
  return { total: certificats.length, valides, bientot, recents, revoques };
}
