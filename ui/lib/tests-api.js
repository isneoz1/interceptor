/* Tests d API — SWIFT (by D4RK)
 *
 * Une ligne par verification, sous chaque requete enregistree :
 *
 *   status == 200              status in 200..299        status != 500
 *   time < 800                 (en millisecondes)
 *   header content-type contains json
 *   header x-request-id exists
 *   json $.data.id exists      json $.items[0].prix > 10
 *   json $.statut == "ok"      json $.liste length >= 1   json $.id type number
 *   body contains "Bienvenue"  body matches /jeton=\w+/
 *   set jeton = json $.access_token
 *   set requete = header x-request-id
 *   set code = body /code=(\w+)/
 *
 * « set » garde une valeur de la reponse dans une variable {{nom}} : la
 * requete suivante de la collection s en sert (le jeton d une connexion, un
 * identifiant cree). Lancer la collection envoie chaque requete dans
 * l ordre et rend un rapport, en Markdown ou en JUnit XML pour une
 * integration continue.
 *
 * Rien ne s execute : ce sont des comparaisons, pas du JavaScript.
 */
import { chercherJson } from './motifs.js';
import { lireJson, NombreExact, ecrireValeurJson } from './json-exact.js';

const OPERATEURS = ['==', '!=', '>=', '<=', '>', '<', 'contains', 'matches', 'exists', 'absent', 'in', 'length', 'type'];

/* Une valeur ecrite dans un test : nombre, texte entre guillemets, JSON. */
function lireAttendu(texte) {
  const t = String(texte == null ? '' : texte).trim();
  if (t === '') return '';
  if (/^-?\d+(\.\d+)?([eE][-+]?\d+)?$/.test(t)) return Number(t);
  if (t === 'true') return true;
  if (t === 'false') return false;
  if (t === 'null') return null;
  if (/^".*"$/.test(t) || /^'.*'$/.test(t)) return t.substring(1, t.length - 1);
  if (/^[[{]/.test(t)) { try { return JSON.parse(t); } catch { return t; } }
  return t;
}

function expressionReguliere(texte) {
  const m = /^\/(.*)\/([a-z]*)$/.exec(String(texte).trim());
  if (!m) throw new Error('expression reguliere attendue entre barres obliques : ' + texte);
  return new RegExp(m[1], m[2]);
}

/**
 * Lit les tests d une requete. Chaque ligne : { ligne, sorte, cible, operateur, attendu, variable }.
 * Une ligne vide ou commencant par # est ignoree ; une ligne illisible est rendue avec son erreur.
 */
export function lireTests(texte) {
  const sortie = [];
  String(texte == null ? '' : texte).split(/\r?\n/).forEach((brut, k) => {
    const l = brut.trim();
    if (!l || l.startsWith('#') || l.startsWith('//')) return;
    const base = { ligne: k + 1, texte: l };
    let m = /^set\s+([A-Za-z_][\w-]*)\s*=\s*(status|time|json|header|body)\b\s*(.*)$/i.exec(l);
    if (m) {
      sortie.push({ ...base, sorte: 'set', variable: m[1], source: m[2].toLowerCase(), cible: m[3].trim() });
      return;
    }
    m = /^(status|time)\s+(==|!=|>=|<=|>|<|in)\s+(.+)$/i.exec(l);
    if (m) {
      sortie.push({ ...base, sorte: m[1].toLowerCase(), operateur: m[2].toLowerCase(), attendu: m[3].trim() });
      return;
    }
    m = /^header\s+([!#$%&'*+.^_`|~0-9A-Za-z-]+)\s+(exists|absent)\s*$/i.exec(l)
      || /^header\s+([!#$%&'*+.^_`|~0-9A-Za-z-]+)\s+(==|!=|contains|matches)\s+(.+)$/i.exec(l);
    if (m) {
      sortie.push({ ...base, sorte: 'header', cible: m[1].toLowerCase(), operateur: m[2].toLowerCase(), attendu: m[3] == null ? null : m[3].trim() });
      return;
    }
    m = /^json\s+(\S+)\s+(exists|absent)\s*$/i.exec(l)
      || /^json\s+(\S+)\s+length\s+(==|!=|>=|<=|>|<)\s+(.+)$/i.exec(l)
      || /^json\s+(\S+)\s+type\s+(string|number|boolean|object|array|null)\s*$/i.exec(l)
      || /^json\s+(\S+)\s+(==|!=|>=|<=|>|<|contains|matches)\s+(.+)$/i.exec(l);
    if (m) {
      const longueur = /\slength\s/i.test(l);
      const type = /\stype\s/i.test(l) && !longueur;
      sortie.push({ ...base, sorte: 'json', cible: m[1], operateur: type ? 'type' : longueur ? 'length ' + m[2] : m[2].toLowerCase(),
        attendu: type ? m[2].toLowerCase() : m[3] == null ? null : m[3].trim() });
      return;
    }
    m = /^body\s+(contains|matches)\s+(.+)$/i.exec(l);
    if (m) {
      sortie.push({ ...base, sorte: 'body', operateur: m[1].toLowerCase(), attendu: m[2].trim() });
      return;
    }
    sortie.push({ ...base, sorte: 'erreur', erreur: 'ligne de test illisible : ' + l });
  });
  return sortie;
}

const enNombre = v => (v instanceof NombreExact ? Number(v.brut) : typeof v === 'number' ? v : Number(v));
const texteDe = v => (v == null ? String(v) : v instanceof NombreExact ? v.brut : typeof v === 'object' ? ecrireValeurJson(v, '') : String(v));

function comparer(obtenu, operateur, attenduBrut) {
  const attendu = lireAttendu(attenduBrut);
  switch (operateur) {
    case '==': return typeof attendu === 'object' && attendu !== null ? texteDe(obtenu) === JSON.stringify(attendu) : texteDe(obtenu) === texteDe(attendu);
    case '!=': return texteDe(obtenu) !== texteDe(attendu);
    case '>': return enNombre(obtenu) > enNombre(attendu);
    case '<': return enNombre(obtenu) < enNombre(attendu);
    case '>=': return enNombre(obtenu) >= enNombre(attendu);
    case '<=': return enNombre(obtenu) <= enNombre(attendu);
    case 'contains': return texteDe(obtenu).includes(String(attendu));
    case 'matches': return expressionReguliere(attenduBrut).test(texteDe(obtenu));
    case 'in': {
      const p = /^(\d+)\s*\.\.\s*(\d+)$/.exec(String(attenduBrut).trim());
      if (p) return enNombre(obtenu) >= Number(p[1]) && enNombre(obtenu) <= Number(p[2]);
      return String(attenduBrut).split(/[,\s]+/).filter(Boolean).map(Number).includes(enNombre(obtenu));
    }
    default: throw new Error('operateur inconnu : ' + operateur);
  }
}

function typeJson(v) {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  if (v instanceof NombreExact) return 'number';
  return typeof v;
}

const entete = (reponse, nom) => {
  const h = (reponse.entetes || []).find(x => String(x.name).toLowerCase() === nom);
  return h ? String(h.value) : null;
};

/**
 * Evalue les tests sur une reponse { statut, entetes, corps, duree }.
 * Rend { resultats: [{ ligne, texte, ok, obtenu, erreur }], variables: { nom: valeur } }.
 */
export function evaluerTests(tests, reponse) {
  const resultats = [];
  const variables = {};
  let json;
  let jsonLu = false;
  const lireCorpsJson = () => {
    if (!jsonLu) {
      jsonLu = true;
      try { json = { valeur: lireJson(reponse.corps || '') }; } catch (e) { json = { erreur: e }; }
    }
    if (json.erreur) throw new Error('la reponse n est pas du JSON');
    return json.valeur;
  };
  for (const t of tests) {
    const r = { ligne: t.ligne, texte: t.texte, ok: false, obtenu: null, erreur: null };
    try {
      if (t.sorte === 'erreur') throw new Error(t.erreur);
      if (t.sorte === 'set') {
        let v = null;
        if (t.source === 'status') v = reponse.statut;
        else if (t.source === 'time') v = reponse.duree;
        else if (t.source === 'header') v = entete(reponse, t.cible.toLowerCase());
        else if (t.source === 'json') { const trouves = chercherJson(lireCorpsJson(), t.cible); v = trouves.length ? trouves[0].valeur : null; }
        else if (t.source === 'body') { const m = expressionReguliere(t.cible).exec(reponse.corps || ''); v = m ? (m[1] !== undefined ? m[1] : m[0]) : null; }
        if (v == null) throw new Error('rien a garder pour ' + t.variable);
        variables[t.variable] = texteDe(v);
        r.ok = true;
        r.obtenu = texteDe(v);
      } else if (t.sorte === 'status' || t.sorte === 'time') {
        r.obtenu = t.sorte === 'status' ? reponse.statut : reponse.duree;
        r.ok = comparer(r.obtenu, t.operateur, t.attendu);
      } else if (t.sorte === 'header') {
        const v = entete(reponse, t.cible);
        r.obtenu = v;
        r.ok = t.operateur === 'exists' ? v != null : t.operateur === 'absent' ? v == null : v != null && comparer(v, t.operateur, t.attendu);
      } else if (t.sorte === 'json') {
        const trouves = chercherJson(lireCorpsJson(), t.cible);
        const v = trouves.length ? trouves[0].valeur : undefined;
        r.obtenu = v === undefined ? null : texteDe(v);
        if (t.operateur === 'exists') r.ok = trouves.length > 0;
        else if (t.operateur === 'absent') r.ok = trouves.length === 0;
        else if (t.operateur === 'type') r.ok = trouves.length > 0 && typeJson(v) === t.attendu;
        else if (t.operateur.startsWith('length')) {
          const n = Array.isArray(v) ? v.length : typeof v === 'string' ? v.length : v && typeof v === 'object' ? Object.keys(v).length : NaN;
          r.obtenu = String(n);
          r.ok = comparer(n, t.operateur.split(' ')[1], t.attendu);
        } else r.ok = trouves.length > 0 && comparer(v, t.operateur, t.attendu);
      } else if (t.sorte === 'body') {
        r.obtenu = (reponse.corps || '').length + ' caracteres';
        r.ok = comparer(reponse.corps || '', t.operateur, t.attendu);
      }
    } catch (e) {
      r.ok = false;
      r.erreur = String((e && e.message) || e);
    }
    resultats.push(r);
  }
  return { resultats, variables };
}

/** Ajoute ou remplace des variables dans le texte « nom = valeur » de la collection. */
export function fusionnerVariables(texte, nouvelles) {
  const lignes = String(texte || '').split(/\r?\n/);
  for (const [nom, valeur] of Object.entries(nouvelles || {})) {
    const k = lignes.findIndex(l => new RegExp('^\\s*' + nom.replace(/[-]/g, '\\-') + '\\s*=').test(l));
    const ligne = nom + ' = ' + valeur;
    if (k >= 0) lignes[k] = ligne; else lignes.push(ligne);
  }
  return lignes.filter((l, k) => l.trim() || k < lignes.length - 1).join('\n').replace(/^\n+/, '');
}

const echapperXml = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Le rapport d une execution en JUnit XML, lu par GitLab, GitHub Actions, Jenkins. */
export function rapportJunit(execution) {
  const cas = execution.requetes.flatMap(r => (r.resultats.length ? r.resultats : [{ texte: 'reponse recue', ok: !r.erreur, erreur: r.erreur }])
    .map(x => ({ classe: r.nom, nom: x.texte, ok: x.ok, message: x.erreur || (x.ok ? '' : 'obtenu : ' + x.obtenu), duree: r.duree })));
  const echecs = cas.filter(c => !c.ok).length;
  return '<?xml version="1.0" encoding="UTF-8"?>\n<testsuite name="SWIFT" tests="' + cas.length + '" failures="' + echecs + '" time="' + (execution.duree / 1000).toFixed(3) + '">\n'
    + cas.map(c => '  <testcase classname="' + echapperXml(c.classe) + '" name="' + echapperXml(c.nom) + '" time="' + ((c.duree || 0) / 1000).toFixed(3) + '">'
      + (c.ok ? '' : '<failure message="' + echapperXml(c.message) + '"/>') + '</testcase>').join('\n') + '\n</testsuite>\n';
}

/** Le meme rapport en Markdown ; `t` traduit les libelles. */
export function rapportMarkdown(execution, t = x => x) {
  const lignes = ['# ' + t('Execution de la collection'), ''];
  for (const r of execution.requetes) {
    lignes.push('## ' + r.nom + ' — ' + r.methode + ' ' + r.url, '', (r.erreur ? '✗ ' + r.erreur : '· ' + r.statut + ' · ' + r.duree + ' ms'), '');
    for (const x of r.resultats) lignes.push('- ' + (x.ok ? '✓' : '✗') + ' `' + x.texte + '`' + (x.ok ? '' : ' — ' + (x.erreur || t('obtenu') + ' : ' + x.obtenu)));
    lignes.push('');
  }
  return lignes.join('\n');
}

export { OPERATEURS };
