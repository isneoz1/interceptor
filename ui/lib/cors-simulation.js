/* CORS, pas a pas — SWIFT (by D4RK)
 *
 * Ce que ferait le navigateur, selon la specification Fetch, pour une page
 * de l origine O qui appelle une adresse d une autre origine :
 *
 *   1. faut-il une requete preliminaire (OPTIONS) ? — methode hors de GET,
 *      HEAD et POST, en-tete hors de la liste sure, ou valeur d en-tete sure
 *      mais non conforme (Content-Type: application/json) ;
 *   2. la reponse preliminaire l autorise-t-elle ? — statut 2xx, origine,
 *      identifiants, methode, chaque en-tete, reseau prive ;
 *   3. la reponse reelle est-elle lisible ? — origine, identifiants, et
 *      quels en-tetes la page pourra lire (Access-Control-Expose-Headers).
 *
 * Chaque verdict cite l en-tete qui le fonde. Puis vient ce qu il faudrait
 * ajouter au serveur, et ce qui serait dangereux (origine refletee avec les
 * cookies, origine « null » acceptee).
 */
import { entete } from './cors-preflight.js';

/* https://fetch.spec.whatwg.org/#cors-safelisted-method */
const METHODES_SURES = new Set(['GET', 'HEAD', 'POST']);
/* https://fetch.spec.whatwg.org/#cors-safelisted-request-header */
const TYPES_SIMPLES = new Set(['application/x-www-form-urlencoded', 'multipart/form-data', 'text/plain']);
/* https://fetch.spec.whatwg.org/#cors-safelisted-response-header-name */
export const REPONSE_LISIBLE = ['cache-control', 'content-language', 'content-length', 'content-type', 'expires', 'last-modified', 'pragma'];
/* https://fetch.spec.whatwg.org/#forbidden-request-header : la page ne peut
   pas les poser, ils ne declenchent donc rien. */
const INTERDITS = new Set(['accept-charset', 'accept-encoding', 'access-control-request-headers', 'access-control-request-method',
  'connection', 'content-length', 'cookie', 'cookie2', 'date', 'dnt', 'expect', 'host', 'keep-alive', 'origin', 'referer',
  'set-cookie', 'te', 'trailer', 'transfer-encoding', 'upgrade', 'via']);

const octetInterdit = c => (c < 0x20 && c !== 0x09) || c === 0x22 || c === 0x28 || c === 0x29 || c === 0x3a || c === 0x3c
  || c === 0x3e || c === 0x3f || c === 0x40 || c === 0x5b || c === 0x5c || c === 0x5d || c === 0x7b || c === 0x7d || c === 0x7f;

/** Un en-tete demande est-il « sur » au sens de Fetch ? Rend null, ou la raison { cle, valeurs }. */
export function enteteNonSur(nom, valeur) {
  const n = String(nom).toLowerCase();
  const v = String(valeur == null ? '' : valeur);
  const octetsInterdits = [...v].some(c => octetInterdit(c.charCodeAt(0)));
  if (new TextEncoder().encode(v).length > 128) return { cle: 'valeur de plus de 128 octets' };
  if (n === 'accept') return octetsInterdits ? { cle: 'caractere non permis dans {nom}', valeurs: { nom } } : null;
  if (n === 'accept-language' || n === 'content-language') {
    return /^[0-9A-Za-z *,\-.;=]*$/.test(v) ? null : { cle: 'caractere non permis dans {nom}', valeurs: { nom } };
  }
  if (n === 'content-type') {
    if (octetsInterdits) return { cle: 'caractere non permis dans {nom}', valeurs: { nom } };
    const essence = v.split(';')[0].trim().toLowerCase();
    return TYPES_SIMPLES.has(essence) ? null
      : { cle: 'Content-Type {type} : seuls text/plain, multipart/form-data et application/x-www-form-urlencoded sont surs', valeurs: { type: essence || '—' } };
  }
  if (n === 'range') return /^bytes=\d+-\d*$/.test(v.trim()) ? null : { cle: 'Range autre qu une plage d octets simple' };
  return { cle: 'en-tete hors de la liste sure' };
}

/** Faut-il une requete preliminaire ? Chaque raison : { cle, valeurs, prefixe }. */
export function besoinPrealable({ methode = 'GET', entetes = [], reseauPrive = false } = {}) {
  const m = String(methode).toUpperCase();
  const raisons = [];
  if (!METHODES_SURES.has(m)) raisons.push({ cle: 'la methode {m} n est pas GET, HEAD ou POST', valeurs: { m } });
  const nonSurs = [];
  let total = 0;
  for (const h of entetes) {
    const nom = String(h.name || '').trim();
    if (!nom || INTERDITS.has(nom.toLowerCase()) || /^(proxy-|sec-)/i.test(nom)) continue;
    const raison = enteteNonSur(nom, h.value);
    if (raison) { nonSurs.push(nom.toLowerCase()); raisons.push({ ...raison, prefixe: nom }); }
    else total += new TextEncoder().encode(String(h.value || '')).length;
  }
  if (total > 1024) raisons.push({ cle: 'les en-tetes surs depassent 1024 octets ensemble' });
  if (reseauPrive) raisons.push({ cle: 'la cible est sur un reseau prive (Private Network Access)' });
  return { necessaire: raisons.length > 0, raisons, entetesNonSurs: [...new Set(nonSurs)].sort() };
}

const liste = valeur => String(valeur == null ? '' : valeur).split(',').map(x => x.trim()).filter(Boolean);
const etape = (ok, cle, valeurs) => ({ ok, cle, valeurs: valeurs || {} });

/* L origine : citee, ou « * » sans identifiants. */
function jugerOrigine(reponse, origine, credits, etapes) {
  const acao = entete(reponse, 'access-control-allow-origin');
  const acac = String(entete(reponse, 'access-control-allow-credentials') || '').trim();
  if (acao == null) { etapes.push(etape(false, 'Access-Control-Allow-Origin est absent : la page ne lira pas la reponse')); return false; }
  const v = acao.trim();
  let ok = true;
  if (v.includes(',') || v.split(/\s+/).length > 1) { etapes.push(etape(false, 'Access-Control-Allow-Origin porte plusieurs valeurs ({v}) : une seule est permise', { v })); ok = false; }
  else if (v === '*') {
    if (credits) { etapes.push(etape(false, 'Access-Control-Allow-Origin vaut « * » : avec les identifiants (cookies), l origine doit etre citee')); ok = false; }
    else etapes.push(etape(true, 'Access-Control-Allow-Origin vaut « * » : toute origine, sans identifiants'));
  } else if (v !== origine) { etapes.push(etape(false, 'Access-Control-Allow-Origin vaut « {v} », pas « {o} »', { v, o: origine })); ok = false; }
  else etapes.push(etape(true, 'Access-Control-Allow-Origin cite l origine « {o} »', { o: origine }));
  if (credits) {
    if (acac !== 'true') { etapes.push(etape(false, 'Access-Control-Allow-Credentials doit valoir « true » (exactement) pour envoyer les cookies')); ok = false; }
    else etapes.push(etape(true, 'Access-Control-Allow-Credentials vaut « true »'));
  }
  return ok;
}

/** La reponse preliminaire autorise-t-elle la requete ? */
export function jugerPrealable({ origine, methode = 'GET', entetesNonSurs = [], credits = false, reseauPrive = false, reponse }) {
  const etapes = [];
  const statut = Number(reponse && reponse.statut);
  const entetes = (reponse && reponse.entetes) || [];
  let ok = true;
  if (reponse && reponse.type === 'opaqueredirect') {
    etapes.push(etape(false, 'la requete preliminaire est redirigee : une redirection fait echouer le CORS preliminaire'));
    return { ok: false, etapes };
  }
  if (!(statut >= 200 && statut <= 299)) { etapes.push(etape(false, 'statut {s} : une reponse preliminaire doit etre 2xx', { s: statut || '—' })); ok = false; }
  else etapes.push(etape(true, 'statut {s}', { s: statut }));
  if (!jugerOrigine(entetes, origine, credits, etapes)) ok = false;

  const m = String(methode).toUpperCase();
  const methodes = liste(entete(entetes, 'access-control-allow-methods'));
  if (!METHODES_SURES.has(m)) {
    if (methodes.includes(m)) etapes.push(etape(true, 'Access-Control-Allow-Methods cite {m}', { m }));
    else if (methodes.includes('*') && !credits) etapes.push(etape(true, 'Access-Control-Allow-Methods vaut « * »'));
    else {
      etapes.push(etape(false, methodes.includes('*')
        ? 'Access-Control-Allow-Methods vaut « * », qui ne vaut rien avec les identifiants : citez {m}'
        : 'Access-Control-Allow-Methods ne cite pas {m} (la casse compte)', { m }));
      ok = false;
    }
  }
  const permis = liste(entete(entetes, 'access-control-allow-headers')).map(x => x.toLowerCase());
  for (const nom of entetesNonSurs) {
    if (permis.includes(nom)) etapes.push(etape(true, 'Access-Control-Allow-Headers cite {nom}', { nom }));
    else if (permis.includes('*') && !credits && nom !== 'authorization') etapes.push(etape(true, 'Access-Control-Allow-Headers vaut « * » : {nom} passe', { nom }));
    else {
      etapes.push(etape(false, nom === 'authorization' && permis.includes('*')
        ? 'Authorization doit etre cite nommement : « * » ne le couvre jamais'
        : 'Access-Control-Allow-Headers ne cite pas {nom}', { nom }));
      ok = false;
    }
  }
  if (reseauPrive) {
    const pna = String(entete(entetes, 'access-control-allow-private-network') || '').trim();
    if (pna === 'true') etapes.push(etape(true, 'Access-Control-Allow-Private-Network vaut « true »'));
    else { etapes.push(etape(false, 'Access-Control-Allow-Private-Network: true est absent : une page publique ne peut pas joindre ce reseau prive')); ok = false; }
  }
  const age = entete(entetes, 'access-control-max-age');
  let cache = 5;
  if (age != null && /^\d+$/.test(age.trim())) cache = Number(age.trim());
  return { ok, etapes, cache, cacheFirefox: Math.min(cache, 86400), cacheChromium: Math.min(cache, 7200) };
}

/** La reponse reelle est-elle lisible, et quels en-tetes la page lit-elle ? */
export function jugerReponse({ origine, credits = false, reponse }) {
  const etapes = [];
  const entetes = (reponse && reponse.entetes) || [];
  const ok = jugerOrigine(entetes, origine, credits, etapes);
  const expose = liste(entete(entetes, 'access-control-expose-headers')).map(x => x.toLowerCase());
  const presents = [...new Set(entetes.map(h => String(h.name).toLowerCase()))];
  const lisibles = [];
  const caches = [];
  for (const nom of presents) {
    if (nom === 'set-cookie' || nom === 'set-cookie2') { caches.push(nom); continue; }
    if (REPONSE_LISIBLE.includes(nom) || expose.includes(nom) || (expose.includes('*') && !credits)) lisibles.push(nom);
    else caches.push(nom);
  }
  const acao = String(entete(entetes, 'access-control-allow-origin') || '').trim();
  const vary = liste(entete(entetes, 'vary')).map(x => x.toLowerCase());
  const conseils = [];
  if (acao && acao !== '*' && !vary.includes('origin') && !vary.includes('*')) {
    conseils.push('Access-Control-Allow-Origin cite une origine sans « Vary: Origin » : un cache peut servir cette reponse a une autre origine');
  }
  return { ok, etapes, lisibles: lisibles.sort(), caches: caches.sort(), conseils };
}

/** Ce que le serveur devrait repondre pour que cela passe. */
export function entetesAAjouter({ origine, methode = 'GET', entetesNonSurs = [], credits = false, reseauPrive = false, exposer = [] }) {
  const prealable = [['Access-Control-Allow-Origin', origine]];
  if (credits) prealable.push(['Access-Control-Allow-Credentials', 'true']);
  const m = String(methode).toUpperCase();
  if (!METHODES_SURES.has(m)) prealable.push(['Access-Control-Allow-Methods', m]);
  if (entetesNonSurs.length) prealable.push(['Access-Control-Allow-Headers', entetesNonSurs.join(', ')]);
  if (reseauPrive) prealable.push(['Access-Control-Allow-Private-Network', 'true']);
  prealable.push(['Access-Control-Max-Age', '7200']);
  prealable.push(['Vary', 'Origin']);
  const reelle = [['Access-Control-Allow-Origin', origine]];
  if (credits) reelle.push(['Access-Control-Allow-Credentials', 'true']);
  if (exposer.length) reelle.push(['Access-Control-Expose-Headers', exposer.join(', ')]);
  reelle.push(['Vary', 'Origin']);
  return { prealable, reelle };
}

/**
 * Les configurations dangereuses, lues dans les reponses a des origines
 * d essai : une origine quelconque reflechie, ou « null » accepte.
 */
export function dangersCors(essais) {
  const dangers = [];
  for (const e of essais || []) {
    const entetes = (e.reponse && e.reponse.entetes) || [];
    const acao = String(entete(entetes, 'access-control-allow-origin') || '').trim();
    const acac = String(entete(entetes, 'access-control-allow-credentials') || '').trim() === 'true';
    if (!acao) continue;
    if (e.origine === 'null' && acao === 'null') {
      dangers.push({ grave: acac, cle: acac
        ? 'l origine « null » est acceptee avec les cookies : une iframe sandboxee de n importe quel site lit les reponses au nom de l utilisateur'
        : 'l origine « null » est acceptee (iframes sandboxees, fichiers locaux)' });
    } else if (e.origine !== 'null' && acao === e.origine) {
      dangers.push({ grave: acac, cle: acac
        ? 'une origine quelconque ({o}) est reflechie avec les cookies : tout site peut lire les reponses au nom de l utilisateur'
        : 'une origine quelconque ({o}) est reflechie : equivalent a « * »', valeurs: { o: e.origine } });
    }
  }
  return dangers;
}
