/* Explorer une API — SWIFT (by D4RK)
 *
 * Une description OpenAPI 3.0 / 3.1 ou Swagger 2.0, en JSON ou en YAML, lue
 * en une liste d operations pretes a envoyer : methode, chemin, parametres,
 * corps d exemple ecrit d apres le schema, authentification attendue. Les
 * references internes ($ref) sont resolues, cycles compris ; une reference
 * vers un autre fichier est signalee, pas suivie.
 *
 * Puis un controle de la description elle-meme : identifiants en double,
 * parametres de chemin oublies, operations sans reponse de succes, schemas
 * de securite declares mais jamais exiges, serveurs en http.
 *
 * C est l inverse de l export « OpenAPI 3.1 des appels d API » : la-bas, la
 * capture ecrit une description ; ici, une description ecrit des requetes.
 */
import { lireJson, ecrireValeurJson } from './json-exact.js';
import { lireYamlValeur } from './yaml.js';

export const METHODES_OPENAPI = ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace'];

/** JSON ou YAML, au choix du texte. */
export function lireTexteApi(texte) {
  const t = String(texte == null ? '' : texte).trim();
  if (!t) throw new Error('description vide');
  if (t[0] === '{') {
    try { return lireJson(t); } catch { /* peut-etre du YAML en flux */ }
  }
  return lireYamlValeur(t);
}

/* Un pointeur JSON (RFC 6901) dans le document. */
function suivrePointeur(racine, ref) {
  if (typeof ref !== 'string' || !ref.startsWith('#')) return undefined;
  const morceaux = ref.substring(1).split('/').filter((x, k) => k > 0 || x !== '');
  let v = racine;
  for (const brut of morceaux) {
    const cle = decodeURIComponent(brut).replace(/~1/g, '/').replace(/~0/g, '~');
    if (v == null || typeof v !== 'object' || !Object.prototype.hasOwnProperty.call(v, cle)) return undefined;
    v = v[cle];
  }
  return v;
}

/** Suit les $ref jusqu a un objet ; note les references externes ou cassees. */
export function resoudre(racine, objet, manquantes) {
  let v = objet;
  const vues = new Set();
  while (v && typeof v === 'object' && typeof v.$ref === 'string') {
    if (vues.has(v.$ref)) return {};
    vues.add(v.$ref);
    const cible = suivrePointeur(racine, v.$ref);
    if (cible === undefined) { if (manquantes) manquantes.add(v.$ref); return {}; }
    v = cible;
  }
  return v;
}

const texte = v => (v == null ? '' : String(v));

/* ------------------------------- Exemples --------------------------------- */
const EXEMPLES_FORMAT = {
  'date-time': '2026-01-01T00:00:00Z', date: '2026-01-01', time: '12:00:00', email: 'utilisateur@example.com',
  uuid: '00000000-0000-4000-8000-000000000000', uri: 'https://example.com/', url: 'https://example.com/',
  hostname: 'example.com', ipv4: '192.0.2.1', ipv6: '2001:db8::1', byte: 'U1dJRlQ=', binary: '', password: 'motdepasse',
  duration: 'PT1H', 'uri-reference': '/chemin', 'json-pointer': '/a/b', regex: '^.*$', 'idn-email': 'utilisateur@example.com'
};

/** Une valeur d exemple pour un schema JSON (OpenAPI 3.1 ou 3.0, Swagger 2). */
export function exempleDeSchema(racine, schemaBrut, profondeur = 0, chemin = new Set()) {
  if (!schemaBrut || typeof schemaBrut !== 'object') return null;
  const ref = typeof schemaBrut.$ref === 'string' ? schemaBrut.$ref : null;
  if (ref && chemin.has(ref)) return {};
  const suite = ref ? new Set([...chemin, ref]) : chemin;
  const schema = resoudre(racine, schemaBrut);
  if (profondeur > 8) return null;
  if (schema.example !== undefined) return schema.example;
  if (Array.isArray(schema.examples) && schema.examples.length) return schema.examples[0];
  if (schema.const !== undefined) return schema.const;
  if (schema.default !== undefined) return schema.default;
  if (Array.isArray(schema.enum) && schema.enum.length) return schema.enum[0];
  for (const cle of ['oneOf', 'anyOf']) {
    if (Array.isArray(schema[cle]) && schema[cle].length) return exempleDeSchema(racine, schema[cle][0], profondeur + 1, suite);
  }
  if (Array.isArray(schema.allOf) && schema.allOf.length) {
    const fusion = {};
    for (const s of schema.allOf) {
      const e = exempleDeSchema(racine, s, profondeur + 1, suite);
      if (e && typeof e === 'object' && !Array.isArray(e)) Object.assign(fusion, e);
    }
    return fusion;
  }
  let type = schema.type;
  if (Array.isArray(type)) type = type.find(x => x !== 'null') || 'null';
  if (!type) type = schema.properties ? 'object' : schema.items ? 'array' : undefined;
  if (type === 'object') {
    const out = {};
    for (const [nom, sous] of Object.entries(schema.properties || {})) {
      const s = resoudre(racine, sous);
      if (s && s.readOnly) continue;
      out[nom] = exempleDeSchema(racine, sous, profondeur + 1, suite);
    }
    if (!Object.keys(out).length && schema.additionalProperties && typeof schema.additionalProperties === 'object') {
      out.cle = exempleDeSchema(racine, schema.additionalProperties, profondeur + 1, suite);
    }
    return out;
  }
  if (type === 'array') return schema.items ? [exempleDeSchema(racine, schema.items, profondeur + 1, suite)] : [];
  if (type === 'string') {
    if (schema.format && EXEMPLES_FORMAT[schema.format] !== undefined) return EXEMPLES_FORMAT[schema.format];
    if (schema.pattern) return 'chaine';
    return schema.minLength > 6 ? 'x'.repeat(schema.minLength) : 'chaine';
  }
  if (type === 'integer') return Number.isFinite(schema.minimum) ? Math.ceil(schema.minimum) : 0;
  if (type === 'number') return Number.isFinite(schema.minimum) ? schema.minimum : 0;
  if (type === 'boolean') return true;
  if (type === 'null') return null;
  return null;
}

/* ------------------------------ Description ------------------------------- */
/**
 * Lit une description en un modele commun.
 * @returns {{ sorte, version, titre, versionApi, description, serveurs, operations,
 *             schemas, securites, securiteGlobale, manquantes, racine }}
 */
export function lireDescription(source) {
  const racine = typeof source === 'string' ? lireTexteApi(source) : source;
  if (!racine || typeof racine !== 'object' || Array.isArray(racine)) throw new Error('description illisible : un objet est attendu');
  const swagger = typeof racine.swagger === 'string' || typeof racine.swagger === 'number';
  const openapi = typeof racine.openapi === 'string';
  if (!swagger && !openapi) throw new Error('ni « openapi » ni « swagger » : ce n est pas une description d API');
  const manquantes = new Set();
  const info = racine.info || {};
  let serveurs;
  if (swagger) {
    const schemes = Array.isArray(racine.schemes) && racine.schemes.length ? racine.schemes : ['https'];
    serveurs = racine.host ? schemes.map(s => s + '://' + racine.host + texte(racine.basePath).replace(/\/$/, '')) : [texte(racine.basePath) || '/'];
  } else {
    serveurs = (Array.isArray(racine.servers) ? racine.servers : []).map(s => {
      let u = texte(s && s.url);
      for (const [nom, v] of Object.entries((s && s.variables) || {})) u = u.split('{' + nom + '}').join(texte(v && v.default));
      return u;
    }).filter(Boolean);
    if (!serveurs.length) serveurs = ['/'];
  }
  const securites = swagger ? (racine.securityDefinitions || {}) : ((racine.components || {}).securitySchemes || {});
  const securiteGlobale = Array.isArray(racine.security) ? racine.security : null;
  const operations = [];
  for (const [chemin, itemBrut] of Object.entries(racine.paths || {})) {
    const item = resoudre(racine, itemBrut, manquantes);
    if (!item || typeof item !== 'object') continue;
    const communs = Array.isArray(item.parameters) ? item.parameters.map(p => resoudre(racine, p, manquantes)) : [];
    for (const m of METHODES_OPENAPI) {
      const op = item[m];
      if (!op || typeof op !== 'object') continue;
      const propres = Array.isArray(op.parameters) ? op.parameters.map(p => resoudre(racine, p, manquantes)) : [];
      const tous = [...communs.filter(c => !propres.some(p => p.name === c.name && p.in === c.in)), ...propres];
      const parametres = [];
      let corps = null;
      for (const p of tous) {
        if (!p || typeof p !== 'object') continue;
        if (swagger && p.in === 'body') {
          const types = op.consumes || racine.consumes || ['application/json'];
          corps = { types, requis: !!p.required, schema: p.schema || null, exemple: exempleDeSchema(racine, p.schema) };
          continue;
        }
        const schema = p.schema || (swagger ? { type: p.type, format: p.format, enum: p.enum, default: p.default, items: p.items } : null);
        parametres.push({
          nom: texte(p.name), dans: texte(p.in), requis: p.in === 'path' ? true : !!p.required, description: texte(p.description),
          schema, exemple: p.example !== undefined ? p.example : exempleDeSchema(racine, schema), deprecie: !!p.deprecated
        });
      }
      if (swagger && parametres.some(p => p.dans === 'formData')) {
        const types = op.consumes || racine.consumes || ['application/x-www-form-urlencoded'];
        const form = parametres.filter(p => p.dans === 'formData');
        corps = { types, requis: form.some(p => p.requis), schema: null, exemple: Object.fromEntries(form.map(p => [p.nom, p.exemple])) };
      }
      if (!swagger && op.requestBody) {
        const rb = resoudre(racine, op.requestBody, manquantes);
        const contenu = rb.content || {};
        const types = Object.keys(contenu);
        const prefere = types.find(x => /json/i.test(x)) || types[0];
        const media = prefere ? contenu[prefere] || {} : {};
        let exemple = media.example;
        if (exemple === undefined && media.examples && typeof media.examples === 'object') {
          const premier = Object.values(media.examples)[0];
          const e = resoudre(racine, premier, manquantes);
          if (e && e.value !== undefined) exemple = e.value;
        }
        if (exemple === undefined) exemple = exempleDeSchema(racine, media.schema);
        corps = { types, requis: !!rb.required, schema: media.schema || null, exemple, type: prefere || null };
      }
      const reponses = Object.entries(op.responses || {}).map(([code, r]) => {
        const rr = resoudre(racine, r, manquantes);
        const contenu = (rr && rr.content) || {};
        const types = Object.keys(contenu).concat(swagger ? (op.produces || racine.produces || []) : []);
        /* Un exemple de reponse : celui de la description, sinon ecrit d apres le schema. */
        let exemple;
        let typeExemple = null;
        if (!swagger) {
          typeExemple = Object.keys(contenu).find(x => /json/i.test(x)) || Object.keys(contenu)[0] || null;
          const media = typeExemple ? contenu[typeExemple] || {} : {};
          if (media.example !== undefined) exemple = media.example;
          else if (media.examples && typeof media.examples === 'object') {
            const e = resoudre(racine, Object.values(media.examples)[0], manquantes);
            if (e && e.value !== undefined) exemple = e.value;
          }
          if (exemple === undefined && media.schema) exemple = exempleDeSchema(racine, media.schema);
        } else if (rr && rr.schema) {
          typeExemple = (op.produces || racine.produces || ['application/json'])[0];
          exemple = rr.examples && rr.examples[typeExemple] !== undefined ? rr.examples[typeExemple] : exempleDeSchema(racine, rr.schema);
        }
        return { code, description: texte(rr && rr.description), types, exemple, typeExemple };
      });
      const securite = Array.isArray(op.security) ? op.security : securiteGlobale;
      operations.push({
        id: texte(op.operationId), methode: m.toUpperCase(), chemin, resume: texte(op.summary), description: texte(op.description),
        tags: Array.isArray(op.tags) ? op.tags.map(String) : [], parametres, corps, reponses,
        securite: (securite || []).flatMap(s => Object.keys(s || {})), sansSecurite: Array.isArray(securite) && (!securite.length || securite.some(s => !Object.keys(s || {}).length)),
        deprecie: !!op.deprecated
      });
    }
  }
  const schemas = swagger ? (racine.definitions || {}) : ((racine.components || {}).schemas || {});
  return {
    sorte: swagger ? 'Swagger' : 'OpenAPI', version: texte(swagger ? racine.swagger : racine.openapi), titre: texte(info.title),
    versionApi: texte(info.version), description: texte(info.description), serveurs, operations, schemas, securites,
    securiteGlobale, manquantes: [...manquantes], racine
  };
}

/** Les operations dont le chemin, le resume, l identifiant ou une etiquette contient le motif. */
export function filtrerOperations(operations, motif) {
  const m = String(motif || '').trim().toLowerCase();
  if (!m) return operations;
  return operations.filter(o => [o.methode + ' ' + o.chemin, o.resume, o.id, ...o.tags].some(x => String(x).toLowerCase().includes(m)));
}

/* L en-tete d authentification que demande un schema de securite. */
function enteteSecurite(nom, schema) {
  if (!schema || typeof schema !== 'object') return null;
  const variable = '{{' + nom.replace(/[^A-Za-z0-9_]/g, '_') + '}}';
  if (schema.type === 'apiKey') {
    if (schema.in === 'header') return { entete: [texte(schema.name), variable] };
    if (schema.in === 'query') return { requete: [texte(schema.name), variable] };
    if (schema.in === 'cookie') return { entete: ['Cookie', texte(schema.name) + '=' + variable] };
  }
  if (schema.type === 'http' && /^basic$/i.test(schema.scheme)) return { entete: ['Authorization', 'Basic ' + variable] };
  if (schema.type === 'basic') return { entete: ['Authorization', 'Basic ' + variable] };
  if (schema.type === 'http' || schema.type === 'oauth2' || schema.type === 'openIdConnect') return { entete: ['Authorization', 'Bearer ' + variable] };
  return null;
}

const valeurParametre = v => (v == null ? '' : typeof v === 'object' && !(typeof v.brut === 'string') ? ecrireValeurJson(v, '') : String(v));

/**
 * Une requete prete pour « Envoyer une requete » : methode, adresse, en-tetes
 * (une ligne par en-tete), corps. Les secrets restent des {{variables}}.
 */
export function requeteDOperation(desc, op, { serveur } = {}) {
  let base = String(serveur || desc.serveurs[0] || '').replace(/\/$/, '');
  let chemin = op.chemin;
  for (const p of op.parametres.filter(x => x.dans === 'path')) {
    chemin = chemin.split('{' + p.nom + '}').join(encodeURIComponent(valeurParametre(p.exemple) || p.nom));
  }
  const requete = new URLSearchParams();
  for (const p of op.parametres.filter(x => x.dans === 'query' && x.requis)) requete.append(p.nom, valeurParametre(p.exemple));
  const entetes = [];
  for (const p of op.parametres.filter(x => x.dans === 'header' && x.requis)) entetes.push([p.nom, valeurParametre(p.exemple)]);
  const premier = op.securite[0];
  if (premier) {
    const s = enteteSecurite(premier, desc.securites[premier]);
    if (s && s.entete) entetes.push(s.entete);
    if (s && s.requete) requete.append(s.requete[0], s.requete[1]);
  }
  let corps = '';
  if (op.corps && op.corps.exemple !== undefined && !['GET', 'HEAD'].includes(op.methode)) {
    const type = op.corps.type || op.corps.types[0] || 'application/json';
    entetes.push(['Content-Type', type]);
    if (/x-www-form-urlencoded/i.test(type) && op.corps.exemple && typeof op.corps.exemple === 'object') {
      corps = new URLSearchParams(Object.entries(op.corps.exemple).map(([k, v]) => [k, valeurParametre(v)])).toString();
    } else corps = typeof op.corps.exemple === 'string' ? op.corps.exemple : ecrireValeurJson(op.corps.exemple, '  ');
  }
  const succes = op.reponses.find(r => /^2/.test(r.code));
  const accepte = succes && succes.types.length ? succes.types[0] : null;
  if (accepte) entetes.push(['Accept', accepte]);
  const q = requete.toString().replace(/%7B%7B/g, '{{').replace(/%7D%7D/g, '}}');
  if (!/^https?:\/\//i.test(base)) base = 'https://api.example.com' + (base.startsWith('/') ? base : '');
  return { methode: op.methode, url: base + chemin + (q ? '?' + q : ''), entetes: entetes.map(([n, v]) => n + ': ' + v).join('\n'), corps };
}

const guillemetsShell = s => "'" + String(s).replace(/'/g, "'\\''") + "'";

/** La meme requete en commande cURL. */
export function curlDOperation(desc, op, options) {
  const r = requeteDOperation(desc, op, options);
  const morceaux = ['curl', '-X', r.methode, guillemetsShell(r.url)];
  for (const ligne of r.entetes.split('\n').filter(Boolean)) morceaux.push('-H', guillemetsShell(ligne));
  if (r.corps) morceaux.push('--data-raw', guillemetsShell(r.corps));
  return morceaux.join(' ');
}

/* -------------------------------- Controle -------------------------------- */
/** Ce que la description a d incoherent ou de risque. Chaque constat : { grave, cle, valeurs }. */
export function controlerDescription(desc) {
  const constats = [];
  const ids = new Map();
  for (const o of desc.operations) {
    const qui = o.methode + ' ' + o.chemin;
    if (!o.id) constats.push({ grave: false, cle: '{op} n a pas d operationId', valeurs: { op: qui } });
    else ids.set(o.id, (ids.get(o.id) || 0) + 1);
    const dansChemin = [...o.chemin.matchAll(/\{([^}]+)\}/g)].map(m => m[1]);
    const declares = o.parametres.filter(p => p.dans === 'path').map(p => p.nom);
    for (const n of dansChemin) if (!declares.includes(n)) constats.push({ grave: true, cle: '{op} : le parametre de chemin {p} n est pas declare', valeurs: { op: qui, p: n } });
    for (const n of declares) if (!dansChemin.includes(n)) constats.push({ grave: true, cle: '{op} : le parametre {p} est declare dans le chemin mais n y figure pas', valeurs: { op: qui, p: n } });
    if (!o.reponses.length) constats.push({ grave: true, cle: '{op} ne decrit aucune reponse', valeurs: { op: qui } });
    else if (!o.reponses.some(r => /^2|^default$/.test(r.code))) constats.push({ grave: false, cle: '{op} ne decrit aucune reponse de succes (2xx)', valeurs: { op: qui } });
    if (o.sansSecurite || (!o.securite.length && Object.keys(desc.securites).length)) constats.push({ grave: false, cle: '{op} ne demande aucune authentification', valeurs: { op: qui } });
    for (const s of o.securite) if (!desc.securites[s]) constats.push({ grave: true, cle: '{op} exige le schema de securite {s}, qui n est pas defini', valeurs: { op: qui, s } });
    if (['GET', 'HEAD'].includes(o.methode) && o.corps) constats.push({ grave: false, cle: '{op} decrit un corps de requete : ignore par la plupart des clients', valeurs: { op: qui } });
  }
  for (const [id, n] of ids) if (n > 1) constats.push({ grave: true, cle: 'operationId {id} utilise {n} fois : les generateurs de code echouent', valeurs: { id, n } });
  const utilises = new Set(desc.operations.flatMap(o => o.securite));
  for (const s of Object.keys(desc.securites)) if (!utilises.has(s)) constats.push({ grave: false, cle: 'le schema de securite {s} n est exige nulle part', valeurs: { s } });
  for (const u of desc.serveurs) if (/^http:\/\//i.test(u) && !/^http:\/\/(localhost|127\.|\[::1\])/i.test(u)) constats.push({ grave: true, cle: 'serveur en http, sans chiffrement : {u}', valeurs: { u } });
  if (desc.serveurs.length === 1 && desc.serveurs[0] === '/') constats.push({ grave: false, cle: 'aucun serveur declare : les adresses seront relatives' });
  for (const r of desc.manquantes) constats.push({ grave: true, cle: 'reference introuvable ou externe : {r}', valeurs: { r } });
  for (const [nom, s] of Object.entries(desc.securites)) {
    if (s && s.type === 'apiKey' && s.in === 'query') constats.push({ grave: false, cle: 'le schema {s} passe la cle dans l adresse : elle finit dans les journaux', valeurs: { s: nom } });
    if (s && s.type === 'oauth2' && s.flows && s.flows.implicit) constats.push({ grave: false, cle: 'le schema {s} propose le flux OAuth implicite, deconseille par OAuth 2.1', valeurs: { s: nom } });
    if (s && s.type === 'oauth2' && s.flows && s.flows.password) constats.push({ grave: false, cle: 'le schema {s} propose le flux OAuth « password », retire par OAuth 2.1', valeurs: { s: nom } });
  }
  return constats;
}

/** Les operations par etiquette, dans l ordre d apparition. */
export function parEtiquette(operations) {
  const groupes = new Map();
  for (const o of operations) {
    const cle = o.tags[0] || '';
    if (!groupes.has(cle)) groupes.set(cle, []);
    groupes.get(cle).push(o);
  }
  return [...groupes.entries()].map(([tag, ops]) => ({ tag, operations: ops }));
}

/** Le texte ressemble-t-il a une description OpenAPI ou Swagger ? */
export function ressembleOpenApi(texte) {
  const t = String(texte == null ? '' : texte);
  const debut = t.length > 4096 ? t.substring(0, 4096) : t;
  return /^\s*\{[\s\S]*"(openapi|swagger)"\s*:\s*"?[23]/.test(debut) || /^\s*(openapi|swagger)\s*:\s*["']?[23]/m.test(debut);
}

/* ------------------------------ Simulations -------------------------------- */
const echapperRegex = x => String(x).replace(/[.*+?^$(){}|[\]\\]/g, '\\$&');

/**
 * Une regle de simulation (« mock », vue Regles) par operation : la reponse
 * de succes de la description, son exemple pour corps. Creees desactivees :
 * on les active une a une, ou toutes, dans la vue Regles. Le statut reste
 * celui du serveur ; seul le corps est remplace.
 */
export function reglesDeSimulation(desc, { serveur } = {}) {
  const base = String(serveur || desc.serveurs[0] || '').replace(/\/$/, '');
  const prefixe = /^https?:\/\//i.test(base) ? echapperRegex(base) : '^https?://[^/]+' + echapperRegex(base.replace(/^\/$/, ''));
  const hasard = Math.random().toString(36).substring(2, 7);
  return desc.operations.map((op, k) => {
    const chemin = op.chemin.split(/(\{[^}]+\})/).map(p => (/^\{[^}]+\}$/.test(p) ? '[^/?#]+' : echapperRegex(p))).join('');
    const succes = op.reponses.find(r => /^2/.test(r.code)) || op.reponses.find(r => r.code === 'default') || null;
    const exemple = succes ? succes.exemple : undefined;
    const type = (succes && (succes.typeExemple || succes.types[0])) || 'application/json';
    const corps = exemple === undefined || exemple === null ? '' : typeof exemple === 'string' ? exemple : ecrireValeurJson(exemple, '  ');
    return {
      id: 'openapi-' + hasard + '-' + k, enabled: false, name: 'OpenAPI — ' + op.methode + ' ' + op.chemin,
      match: { urlRegex: (prefixe.startsWith('^') ? '' : '^') + prefixe + chemin + '(?:[?#].*)?$', method: op.methode },
      action: 'mock', mock: { contentType: /json/i.test(type) ? type + (/charset/i.test(type) ? '' : '; charset=utf-8') : type, body: corps }
    };
  });
}
