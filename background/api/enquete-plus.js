/* Enqueter sur un site, suite — commandes du noyau — SWIFT (by D4RK)
 *
 *   suivreRedirections  envoie la requete sans cookies et rend chaque saut
 *                       que la capture a vu (statut, Location, adresse IP),
 *                       plus le debut de la page d arrivee ;
 *   certificatsEmis     les certificats emis pour un domaine, d apres les
 *                       journaux Certificate Transparency (crt.sh ou
 *                       Cert Spotter) ;
 *   sonderCors          une requete preliminaire OPTIONS et une requete GET,
 *                       portant l Origin choisie : ce que le serveur repond a
 *                       une page de cette origine ;
 *   lireRobots          /robots.txt d un site (RFC 9309) ;
 *   recupererDescription une description OpenAPI ou Swagger, a une adresse
 *                       donnee ou cherchee aux emplacements habituels.
 *
 * Memes regles que les autres : un clic, le rejeu autorise, aucun cookie de
 * l utilisateur, l en-tete X-Swift-Replay, et chaque requete au tableau.
 */
import { config } from '../core/config.js';
import { store } from '../core/store.js';
import { DESACTIVE, avecDelai, message, enregistrementMarque, sonder } from './enquete.js';
import { deposerForcage, retirerForcage, ENTETE_FORCAGE } from '../capture/entetes-forces.js';
import { NOM_HOTE, hoteAVerifier } from '../../ui/lib/verification-site.js';

const uuid = () => (globalThis.crypto && typeof crypto.randomUUID === 'function'
  ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).substring(2));

function adresseWeb(texte) {
  try {
    const u = new URL(String(texte || '').trim());
    return (u.protocol === 'https:' || u.protocol === 'http:') && u.hostname ? u.href : null;
  } catch { return null; }
}

const entetesDe = res => {
  const liste = [];
  res.headers.forEach((value, name) => liste.push({ name, value }));
  return liste;
};

async function lireTexte(res, limite) {
  const texte = await res.text().catch(() => '');
  return { texte: texte.length > limite ? texte.substring(0, limite) : texte, tronque: texte.length > limite, taille: texte.length };
}

/* Les emplacements habituels d une description d API. */
export const EMPLACEMENTS_OPENAPI = [
  '/openapi.json', '/openapi.yaml', '/swagger.json', '/swagger.yaml', '/v3/api-docs', '/v2/api-docs',
  '/api-docs', '/api/openapi.json', '/api/swagger.json', '/swagger/v1/swagger.json', '/api/v1/openapi.json',
  '/docs/openapi.json', '/.well-known/openapi.json', '/openapi/v3/api-docs', '/api/docs/openapi.json'
];

export const ENQUETE_PLUS_COMMANDS = {
  /* ------------------------- Suivre les redirections ---------------------- */
  suivreRedirections: async ({ url }) => {
    if (!config.get('replayEnabled')) return { error: DESACTIVE };
    const depart = adresseWeb(url);
    if (!depart) return { error: 'adresse web invalide : ' + String(url == null ? '' : url) };
    const marque = uuid();
    const sonde = await sonder(depart, marque, true);
    const id = await enregistrementMarque(marque);
    const rec = id != null ? store.records.get(id) : null;
    const garder = ['location', 'server', 'refresh', 'set-cookie', 'strict-transport-security', 'cache-control', 'via', 'x-powered-by'];
    const sauts = rec ? (rec.redirects || []).map(r => ({
      de: r.from, vers: r.to, statut: r.statusCode, ligne: r.statusLine || null, ip: r.ip || null,
      entetes: (r.headers || []).filter(h => garder.includes(String(h.name).toLowerCase()))
    })) : [];
    return { ok: true, resultat: { depart, a: Date.now(), sonde, sauts, recordId: id, ip: rec ? rec.ip || null : null } };
  },

  /* --------------------------- Certificats emis --------------------------- */
  certificatsEmis: async ({ domaine, source = 'crtsh', sousDomaines = true, expires = false }) => {
    if (!config.get('replayEnabled')) return { error: DESACTIVE };
    const d = String(domaine == null ? '' : domaine).trim().replace(/^\*\./, '').replace(/\.$/, '').toLowerCase();
    if (!NOM_HOTE.test(d)) return { error: 'nom de domaine invalide : ' + d };
    const url = source === 'certspotter'
      ? 'https://api.certspotter.com/v1/issuances?domain=' + encodeURIComponent(d)
        + (sousDomaines ? '&include_subdomains=true' : '') + '&expand=dns_names&expand=issuer&expand=revocation'
      : 'https://crt.sh/?q=' + encodeURIComponent(sousDomaines ? '%.' + d : d) + '&output=json' + (expires ? '' : '&exclude=expired') + '&deduplicate=Y';
    const debut = Date.now();
    try {
      const res = await avecDelai(url, {
        method: 'GET', credentials: 'omit', cache: 'no-store', headers: { Accept: 'application/json', 'X-Swift-Replay': '1' }
      }, 45000);
      const { texte } = await lireTexte(res, 32 * 1024 * 1024);
      if (!res.ok) return { error: 'le journal a repondu ' + res.status + (texte ? ' : ' + texte.substring(0, 200) : '') };
      let json;
      try { json = JSON.parse(texte || '[]'); } catch { return { error: 'reponse illisible : un tableau JSON est attendu' }; }
      return { ok: true, resultat: { domaine: d, source, url, sousDomaines: !!sousDomaines, expires: !!expires, a: debut, duree: Date.now() - debut, json } };
    } catch (e) {
      return { error: 'journal injoignable : ' + message(e) };
    }
  },

  /* ---------------------------------- CORS -------------------------------- */
  sonderCors: async ({ url, origine, methode = 'GET', entetes = [], reseauPrive = false }) => {
    if (!config.get('replayEnabled')) return { error: DESACTIVE };
    const cible = adresseWeb(url);
    if (!cible) return { error: 'adresse web invalide : ' + String(url == null ? '' : url) };
    const o = String(origine == null ? '' : origine).trim();
    let origineNette = o === 'null' ? 'null' : null;
    if (!origineNette) {
      try { const u = new URL(o); if (/^https?:$/.test(u.protocol)) origineNette = u.origin; } catch { origineNette = null; }
    }
    if (!origineNette) return { error: 'origine invalide : ' + o };
    const m = String(methode || 'GET').trim().toUpperCase();
    if (!/^[!#$%&'*+.^_`|~0-9A-Z-]+$/.test(m)) return { error: 'methode invalide : ' + m };
    const noms = [...new Set((Array.isArray(entetes) ? entetes : String(entetes).split(','))
      .map(x => String(x).trim().toLowerCase()).filter(Boolean))].sort();
    if (noms.some(x => !/^[!#$%&'*+.^_`|~0-9a-z-]+$/.test(x))) return { error: 'nom d en-tete invalide' };

    const envoyer = async (methodeEnvoi, forces) => {
      const marque = deposerForcage(forces);
      const debut = Date.now();
      try {
        const res = await avecDelai(cible, {
          method: methodeEnvoi, credentials: 'omit', cache: 'no-store', redirect: 'manual',
          headers: { 'X-Swift-Replay': '1', [ENTETE_FORCAGE]: marque }
        });
        await res.text().catch(() => '');
        return { statut: res.status, type: res.type, entetes: entetesDe(res), duree: Date.now() - debut, erreur: null };
      } catch (e) {
        return { statut: null, entetes: [], duree: Date.now() - debut, erreur: message(e) };
      } finally { retirerForcage(marque); }
    };
    const forcesPrealable = [{ name: 'Origin', value: origineNette }, { name: 'Access-Control-Request-Method', value: m }];
    if (noms.length) forcesPrealable.push({ name: 'Access-Control-Request-Headers', value: noms.join(',') });
    if (reseauPrive) forcesPrealable.push({ name: 'Access-Control-Request-Private-Network', value: 'true' });
    const prealable = await envoyer('OPTIONS', forcesPrealable);
    /* La requete reelle part en GET : sonder ne doit rien modifier sur le
       serveur, et les en-tetes CORS d une reponse dependent de l origine. */
    const reelle = await envoyer('GET', [{ name: 'Origin', value: origineNette }]);
    return { ok: true, resultat: { url: cible, origine: origineNette, methode: m, entetes: noms, reseauPrive: !!reseauPrive, a: Date.now(), prealable, reelle } };
  },

  /* ------------------------------- robots.txt ----------------------------- */
  lireRobots: async ({ hote }) => {
    if (!config.get('replayEnabled')) return { error: DESACTIVE };
    const h = hoteAVerifier(hote);
    if (!h) return { error: 'adresse a verifier invalide : ' + String(hote == null ? '' : hote) };
    const url = 'https://' + h.cible + '/robots.txt';
    const debut = Date.now();
    try {
      const res = await avecDelai(url, {
        method: 'GET', credentials: 'omit', cache: 'no-store', redirect: 'follow',
        headers: { Accept: 'text/plain, */*', 'X-Swift-Replay': '1' }
      });
      /* RFC 9309 : un analyseur doit lire au moins 500 Kio. */
      const { texte, tronque, taille } = await lireTexte(res, 512000);
      return { ok: true, resultat: { hote: h.nom, url, urlFinale: res.url || url, redirige: res.redirected, statut: res.status,
        typeContenu: res.headers.get('content-type') || '', corps: texte, tronque, taille, duree: Date.now() - debut, erreur: null } };
    } catch (e) {
      return { ok: true, resultat: { hote: h.nom, url, statut: null, corps: '', duree: Date.now() - debut, erreur: message(e) } };
    }
  },

  /* ------------------------- Description d une API ------------------------ */
  recupererDescription: async ({ url, chercher = false }) => {
    if (!config.get('replayEnabled')) return { error: DESACTIVE };
    const base = adresseWeb(url) || (hoteAVerifier(url) ? 'https://' + hoteAVerifier(url).cible + '/' : null);
    if (!base) return { error: 'adresse web invalide : ' + String(url == null ? '' : url) };
    const lire = async adresse => {
      const debut = Date.now();
      try {
        const res = await avecDelai(adresse, {
          method: 'GET', credentials: 'omit', cache: 'no-store', redirect: 'follow',
          headers: { Accept: 'application/json, application/yaml, application/x-yaml, text/yaml, */*;q=0.5', 'X-Swift-Replay': '1' }
        });
        const { texte, tronque } = await lireTexte(res, 16 * 1024 * 1024);
        return { url: adresse, urlFinale: res.url || adresse, statut: res.status, typeContenu: res.headers.get('content-type') || '',
          corps: texte, tronque, duree: Date.now() - debut, erreur: null };
      } catch (e) {
        return { url: adresse, statut: null, corps: '', duree: Date.now() - debut, erreur: message(e) };
      }
    };
    if (!chercher) return { ok: true, resultat: { essais: [await lire(base)] } };
    const origine = new URL(base).origin;
    const essais = [];
    for (const chemin of EMPLACEMENTS_OPENAPI) {
      const r = await lire(origine + chemin);
      essais.push(r);
      if (r.statut === 200 && /^\s*(\{[\s\S]*"(openapi|swagger)"\s*:|(openapi|swagger)\s*:)/m.test(r.corps.substring(0, 4096))) break;
    }
    return { ok: true, resultat: { essais } };
  }
};
