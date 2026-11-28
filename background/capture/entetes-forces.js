/* En-tetes forces pour les sondes de SWIFT — SWIFT (by D4RK)
 *
 * fetch() refuse de poser Origin et Access-Control-Request-* : ce sont des
 * en-tetes interdits. Pour sonder le CORS d un serveur comme le ferait une
 * page d une autre origine, le noyau marque sa requete d un en-tete
 * X-Swift-Forcage et depose ici les en-tetes voulus ; la capture
 * (onBeforeSendHeaders, bloquant) les pose sur la requete marquee et retire
 * la marque, avant que rien ne parte.
 *
 * Seule une requete qui porte une marque deposee ici est touchee : le trafic
 * des pages ne l est jamais. Une consigne expire au bout d une minute ; elle
 * vaut pour chaque saut d une redirection, qui renvoie la meme marque.
 */
export const ENTETE_FORCAGE = 'X-Swift-Forcage';
const DUREE = 60000;
const consignes = new Map();

const oublierVieilles = () => {
  const limite = Date.now() - DUREE;
  for (const [marque, c] of consignes) if (c.a < limite) consignes.delete(marque);
};

/** Depose des en-tetes a poser ({ name, value }) ; rend la marque a envoyer. */
export function deposerForcage(entetes) {
  oublierVieilles();
  const marque = globalThis.crypto && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).substring(2);
  consignes.set(marque, { entetes: (entetes || []).filter(h => h && h.name), a: Date.now() });
  return marque;
}

export function retirerForcage(marque) { consignes.delete(marque); }

/**
 * Pour onBeforeSendHeaders : rend { requestHeaders } si la requete porte une
 * marque, null sinon. Une marque inconnue ou expiree est retiree quand meme.
 */
export function forcerEntetes(details) {
  const liste = details && details.requestHeaders;
  if (!Array.isArray(liste)) return null;
  const k = liste.findIndex(h => String(h.name || '').toLowerCase() === 'x-swift-forcage');
  if (k < 0) return null;
  const c = consignes.get(liste[k].value);
  const restants = liste.filter((h, j) => j !== k);
  if (!c || c.a < Date.now() - DUREE) return { requestHeaders: restants };
  const noms = new Set(c.entetes.map(h => String(h.name).toLowerCase()));
  return {
    requestHeaders: [
      ...restants.filter(h => !noms.has(String(h.name || '').toLowerCase())),
      ...c.entetes.filter(h => h.value != null).map(h => ({ name: h.name, value: String(h.value) }))
    ]
  };
}
