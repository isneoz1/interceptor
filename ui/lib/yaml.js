/* Lecture YAML — SWIFT (by D4RK)
 *
 * YAML 1.2, le format des descriptions OpenAPI, des manifestes Kubernetes,
 * des fichiers docker-compose, GitHub Actions et GitLab CI. Le texte est lu
 * en arbre au format de lib/json-exact.js : chaque nombre garde son ecriture
 * (un identifiant de vingt chiffres reste exact), chaque cle sa place.
 *
 * Ce qui est lu :
 *   - collections en bloc (listes « - », tables « cle: valeur », cles
 *     explicites « ? ») et en flux ([a, b], {a: 1}), sur plusieurs lignes ;
 *   - scalaires simples, entre guillemets simples ou doubles (tous les
 *     echappements de YAML 1.2), blocs litteraux « | » et replies « > » avec
 *     leurs indicateurs (+, -, 1 a 9), pliage des lignes selon la norme ;
 *   - ancres &a, alias *a, cle de fusion « << » (docker-compose, GitLab CI) ;
 *   - etiquettes !!str, !!int, !!float, !!bool, !!null ; une etiquette
 *     propre (!Ref, !Sub de CloudFormation) garde sa valeur et le dit ;
 *   - plusieurs documents (---, ...), directives %YAML et %TAG.
 *
 * Schema « core » de YAML 1.2 : null, ~, true, false, entiers decimaux,
 * 0o octaux, 0x hexadecimaux, flottants. « yes », « no », « on », « off »
 * restent du texte, comme le veut YAML 1.2 (YAML 1.1 en faisait des booleens).
 *
 * Un alias reutilise le noeud ancre sans le recopier ; une bombe d alias
 * (« billion laughs ») est arretee avant de deplier des millions de noeuds.
 */
import { ecrireJsonExact, versValeur } from './json-exact.js';

const LIMITE_NOEUDS = 2000000;

const estBlanc = c => c === ' ' || c === '\t';
const estFin = c => c === undefined || c === '\n';
const estSeparateur = c => c === undefined || c === ' ' || c === '\t' || c === '\n';
const estIndicateurFlux = c => c === ',' || c === '[' || c === ']' || c === '{' || c === '}';

const chaine = valeur => ({ type: 'chaine', valeur, brut: JSON.stringify(valeur) });
const nombre = brut => ({ type: 'nombre', brut });
const litteral = brut => ({ type: 'litteral', brut });
const NUL = () => litteral('null');

/* Un entier ou un flottant YAML, ecrit comme JSON l accepte. */
function entierJson(texte) {
  let t = texte;
  let signe = '';
  if (t[0] === '+' || t[0] === '-') { if (t[0] === '-') signe = '-'; t = t.substring(1); }
  t = t.replace(/^0+(?=\d)/, '');
  return signe + t;
}
function flottantJson(texte) {
  let t = texte;
  let signe = '';
  if (t[0] === '+' || t[0] === '-') { if (t[0] === '-') signe = '-'; t = t.substring(1); }
  const e = t.search(/[eE]/);
  let mantisse = e < 0 ? t : t.substring(0, e);
  const exposant = e < 0 ? '' : 'e' + t.substring(e + 1);
  if (mantisse.startsWith('.')) mantisse = '0' + mantisse;
  if (mantisse.endsWith('.')) mantisse += '0';
  mantisse = mantisse.replace(/^0+(?=\d)/, '');
  return signe + mantisse + exposant;
}

const RE_NUL = /^(?:null|Null|NULL|~)$/;
const RE_VRAI = /^(?:true|True|TRUE)$/;
const RE_FAUX = /^(?:false|False|FALSE)$/;
const RE_ENTIER = /^[-+]?[0-9]+$/;
const RE_OCTAL = /^0o[0-7]+$/;
const RE_HEXA = /^0x[0-9a-fA-F]+$/;
const RE_FLOTTANT = /^[-+]?(?:\.[0-9]+|[0-9]+(?:\.[0-9]*)?)(?:[eE][-+]?[0-9]+)?$/;
const RE_INFINI = /^[-+]?\.(?:inf|Inf|INF)$/;
const RE_NAN = /^\.(?:nan|NaN|NAN)$/;

/** La valeur d un scalaire simple selon le schema core de YAML 1.2. */
export function resoudreScalaire(texte) {
  if (texte === '' || RE_NUL.test(texte)) return NUL();
  if (RE_VRAI.test(texte)) return litteral('true');
  if (RE_FAUX.test(texte)) return litteral('false');
  if (RE_ENTIER.test(texte)) return nombre(entierJson(texte));
  if (RE_OCTAL.test(texte)) return nombre(BigInt('0o' + texte.substring(2)).toString());
  if (RE_HEXA.test(texte)) return nombre(BigInt(texte).toString());
  if (RE_FLOTTANT.test(texte)) return nombre(flottantJson(texte));
  if (RE_INFINI.test(texte) || RE_NAN.test(texte)) return Object.assign(chaine(texte), { horsJson: true });
  return chaine(texte);
}

/* Le texte d un noeud scalaire, pour une etiquette qui le retype. */
const texteDe = noeud => (noeud.type === 'chaine' ? noeud.valeur : noeud.brut);

/**
 * Lit un flux YAML.
 * @returns {{ documents: object[], avertissements: string[] }} un arbre par
 *          document, au format de lib/json-exact.js
 */
export function lireYaml(texte, { limite = LIMITE_NOEUDS } = {}) {
  let s = String(texte == null ? '' : texte);
  if (s.charCodeAt(0) === 0xfeff) s = s.substring(1);
  s = s.replace(/\r\n?/g, '\n');
  const n = s.length;
  let i = 0;
  const ancres = new Map();
  const avertissements = [];
  const avertir = m => { if (!avertissements.includes(m) && avertissements.length < 50) avertissements.push(m); };

  const ligneDe = p => {
    let l = 1;
    for (let k = s.indexOf('\n'); k >= 0 && k < p; k = s.indexOf('\n', k + 1)) l++;
    return l;
  };
  const erreur = (quoi, p = i) => { throw new SyntaxError('YAML illisible : ' + quoi + ' (ligne ' + ligneDe(p) + ')'); };
  const col = p => p - s.lastIndexOf('\n', p - 1) - 1;

  const sauterBlancs = () => { while (i < n && estBlanc(s[i])) i++; };
  const sauterCommentaire = () => { if (s[i] === '#') while (i < n && s[i] !== '\n') i++; };

  /* Jusqu au prochain contenu, a travers lignes vides et commentaires. Une
     tabulation dans l indentation d une ligne qui porte du contenu est une
     erreur en YAML. */
  const prochainContenu = (flux = false) => {
    for (;;) {
      sauterBlancs();
      if (s[i] === '#' && (i === 0 || estSeparateur(s[i - 1]))) sauterCommentaire();
      if (i >= n) return false;
      if (s[i] !== '\n') return true;
      i++;
      if (flux) continue;
      let j = i;
      while (s[j] === ' ') j++;
      if (s[j] === '\t') {
        let k = j;
        while (estBlanc(s[k])) k++;
        if (k < n && s[k] !== '\n' && s[k] !== '#') erreur('tabulation dans l indentation', j);
      }
    }
  };

  const marqueurDocument = (p = i) => col(p) === 0
    && (s.startsWith('---', p) || s.startsWith('...', p)) && estSeparateur(s[p + 3]);

  /* ----------------------------- Proprietes ------------------------------ */
  const lireNomAncre = () => {
    const debut = ++i;
    while (i < n && !estSeparateur(s[i]) && !estIndicateurFlux(s[i])) i++;
    if (i === debut) erreur('nom d ancre vide');
    return s.substring(debut, i);
  };
  const lireEtiquette = () => {
    const debut = i++;
    if (s[i] === '<') {
      const fin = s.indexOf('>', i);
      if (fin < 0) erreur('etiquette non fermee');
      i = fin + 1;
    } else {
      while (i < n && !estSeparateur(s[i]) && !estIndicateurFlux(s[i])) i++;
    }
    return s.substring(debut, i);
  };
  const lireProprietes = () => {
    let ancre = null;
    let etiquette = null;
    for (;;) {
      if (s[i] === '&' && ancre == null) { ancre = lireNomAncre(); sauterBlancs(); continue; }
      if (s[i] === '!' && etiquette == null) { etiquette = lireEtiquette(); sauterBlancs(); continue; }
      return { ancre, etiquette };
    }
  };

  const ETIQUETTES = new Map([
    ['!!str', 'str'], ['!<tag:yaml.org,2002:str>', 'str'],
    ['!!int', 'int'], ['!<tag:yaml.org,2002:int>', 'int'],
    ['!!float', 'float'], ['!<tag:yaml.org,2002:float>', 'float'],
    ['!!bool', 'bool'], ['!<tag:yaml.org,2002:bool>', 'bool'],
    ['!!null', 'null'], ['!<tag:yaml.org,2002:null>', 'null'],
    ['!!map', 'map'], ['!<tag:yaml.org,2002:map>', 'map'],
    ['!!seq', 'seq'], ['!<tag:yaml.org,2002:seq>', 'seq'],
    ['!!binary', 'binary'], ['!!timestamp', 'timestamp'], ['!!set', 'set'], ['!!omap', 'omap'], ['!!pairs', 'pairs']
  ]);

  /* Applique etiquette et ancre a un noeud termine. `simple` : le scalaire
     etait ecrit sans guillemets, donc soumis a la resolution du schema. */
  const habiller = (noeud, { ancre, etiquette }, simple, texteSimple) => {
    let v = noeud;
    if (etiquette != null && etiquette !== '!') {
      const sorte = ETIQUETTES.get(etiquette);
      const scalaire = v.type !== 'objet' && v.type !== 'tableau';
      if (sorte === 'str' && scalaire) v = chaine(simple ? texteSimple : texteDe(v));
      else if ((sorte === 'int' || sorte === 'float') && scalaire) {
        const t = simple ? texteSimple : texteDe(v);
        const r = resoudreScalaire(t.trim());
        if (r.type !== 'nombre') erreur(etiquette + ' sur une valeur qui n est pas un nombre : ' + t);
        v = r;
      } else if (sorte === 'bool' && scalaire) {
        const t = (simple ? texteSimple : texteDe(v)).trim();
        if (RE_VRAI.test(t)) v = litteral('true');
        else if (RE_FAUX.test(t)) v = litteral('false');
        else erreur('!!bool sur une valeur qui n est ni vraie ni fausse : ' + t);
      } else if (sorte === 'null' && scalaire) v = NUL();
      else if (!sorte) avertir('etiquette ignoree, valeur gardee : ' + etiquette);
    } else if (etiquette === '!' && v.type !== 'objet' && v.type !== 'tableau') {
      /* « ! » seul : scalaire non specifique, donc du texte. */
      v = chaine(simple ? texteSimple : texteDe(v));
    }
    if (v.horsJson) { avertir('valeur sans equivalent JSON, gardee en texte : ' + v.valeur); delete v.horsJson; }
    if (ancre != null) ancres.set(ancre, v);
    return v;
  };

  const lireAlias = () => {
    const nom = lireNomAncre();
    if (!ancres.has(nom)) erreur('alias inconnu : ' + nom);
    return ancres.get(nom);
  };

  /* ------------------------------ Guillemets ----------------------------- */
  /* Pliage d une fin de ligne dans un scalaire entre guillemets : les blancs
     de fin sont retires, une fin de ligne seule devient une espace, chaque
     ligne vide une fin de ligne. */
  const plierLigne = () => {
    let vides = 0;
    i++;
    for (;;) {
      sauterBlancs();
      if (s[i] === '\n') { vides++; i++; continue; }
      break;
    }
    if (i >= n) erreur('guillemet non ferme');
    if (marqueurDocument()) erreur('guillemet non ferme');
    return vides ? '\n'.repeat(vides) : ' ';
  };

  const ECHAPPEMENTS = {
    0: '\0', a: '\x07', b: '\b', t: '\t', '\t': '\t', n: '\n', v: '\v', f: '\f', r: '\r', e: '\x1b',
    ' ': ' ', '"': '"', '/': '/', '\\': '\\', N: '\x85', _: '\xa0', L: ' ', P: ' '
  };

  const guillemetsDoubles = () => {
    const debut = i++;
    let out = '';
    let attente = '';
    for (;;) {
      if (i >= n) erreur('guillemet double non ferme', debut);
      const c = s[i];
      if (c === '"') { i++; break; }
      if (c === '\\') {
        out += attente; attente = '';
        const e = s[i + 1];
        if (e === '\n') {
          i += 2;
          while (estBlanc(s[i])) i++;
          continue;
        }
        if (e === 'x' || e === 'u' || e === 'U') {
          const longueur = e === 'x' ? 2 : e === 'u' ? 4 : 8;
          const hexa = s.substring(i + 2, i + 2 + longueur);
          if (!new RegExp('^[0-9a-fA-F]{' + longueur + '}$').test(hexa)) erreur('echappement \\' + e + ' incomplet');
          const code = parseInt(hexa, 16);
          if (code > 0x10ffff) erreur('point de code hors d Unicode : \\' + e + hexa);
          out += String.fromCodePoint(code);
          i += 2 + longueur;
          continue;
        }
        if (e === undefined || !Object.prototype.hasOwnProperty.call(ECHAPPEMENTS, e)) erreur('echappement inconnu : \\' + (e || ''));
        out += ECHAPPEMENTS[e];
        i += 2;
        continue;
      }
      if (c === '\n') { attente = ''; out += plierLigne(); continue; }
      if (estBlanc(c)) { attente += c; i++; continue; }
      out += attente + c; attente = '';
      i++;
    }
    return { valeur: out + attente, uneLigne: !s.substring(debut, i).includes('\n') };
  };

  const guillemetsSimples = () => {
    const debut = i++;
    let out = '';
    let attente = '';
    for (;;) {
      if (i >= n) erreur('guillemet simple non ferme', debut);
      const c = s[i];
      if (c === "'") {
        if (s[i + 1] === "'") { out += attente + "'"; attente = ''; i += 2; continue; }
        i++;
        break;
      }
      if (c === '\n') { attente = ''; out += plierLigne(); continue; }
      if (estBlanc(c)) { attente += c; i++; continue; }
      out += attente + c; attente = '';
      i++;
    }
    return { valeur: out + attente, uneLigne: !s.substring(debut, i).includes('\n') };
  };

  /* ------------------------------- Simples ------------------------------- */
  /* Une ligne de scalaire simple, jusqu a « : », « # » precede d un blanc, la
     fin de ligne et, dans un flux, une virgule ou un crochet. */
  const ligneSimple = flux => {
    const debut = i;
    while (i < n) {
      const c = s[i];
      if (c === '\n') break;
      if (c === ':' && (estSeparateur(s[i + 1]) || (flux && estIndicateurFlux(s[i + 1])))) break;
      if (c === '#' && estBlanc(s[i - 1])) break;
      if (flux && estIndicateurFlux(c)) break;
      i++;
    }
    let fin = i;
    while (fin > debut && estBlanc(s[fin - 1])) fin--;
    return s.substring(debut, fin);
  };

  const commencementSimpleInterdit = c => c === '#' || c === '&' || c === '*' || c === '!' || c === '|' || c === '>'
    || c === "'" || c === '"' || c === '%' || c === '@' || c === '`' || estIndicateurFlux(c);

  /* Un scalaire simple, poursuivi sur les lignes plus indentees que le
     parent. Les lignes se joignent par une espace, une ligne vide donne une
     fin de ligne. */
  const scalaireSimple = (parent, flux) => {
    const c = s[i];
    if (commencementSimpleInterdit(c) && !(c === '%' && col(i) > 0)) erreur('caractere reserve en debut de valeur : ' + c);
    if ((c === '-' || c === '?' || c === ':') && estSeparateur(s[i + 1])) erreur('indicateur inattendu : ' + c);
    let texte = ligneSimple(flux);
    for (;;) {
      /* Arrete sur un commentaire, « : », un indicateur de flux ou la fin. */
      if (s[i] !== '\n') break;
      let j = i;
      let vides = 0;
      for (;;) {
        j++;
        let k = j;
        while (estBlanc(s[k])) k++;
        if (s[k] === '\n') { vides++; j = k; continue; }
        j = k;
        break;
      }
      if (j >= n || s[j] === '#') break;
      if (flux) {
        if (estIndicateurFlux(s[j]) || (s[j] === ':' && (estSeparateur(s[j + 1]) || estIndicateurFlux(s[j + 1])))) break;
      } else {
        const debutLigne = s.lastIndexOf('\n', j - 1) + 1;
        let indentation = 0;
        while (s[debutLigne + indentation] === ' ') indentation++;
        if (indentation <= parent || marqueurDocument(debutLigne)) break;
      }
      const sauve = i;
      i = j;
      const suite = ligneSimple(flux);
      if (!suite) { i = sauve; break; }
      if (!flux && s[i] === ':' && estSeparateur(s[i + 1])) erreur('deux-points inattendus dans une valeur sur plusieurs lignes');
      texte += (vides ? '\n'.repeat(vides) : ' ') + suite;
    }
    return texte;
  };

  /* ---------------------------- Blocs | et > ----------------------------- */
  const scalaireBloc = parent => {
    const style = s[i++];
    let garder = 'clip';
    let explicite = 0;
    for (let k = 0; k < 2; k++) {
      if (s[i] === '+' || s[i] === '-') { garder = s[i] === '+' ? 'keep' : 'strip'; i++; }
      else if (s[i] >= '1' && s[i] <= '9') { explicite = Number(s[i]); i++; }
    }
    sauterBlancs();
    if (s[i] === '#' && estBlanc(s[i - 1])) sauterCommentaire();
    if (!estFin(s[i])) erreur('en-tete de bloc invalide');
    if (s[i] === '\n') i++;
    const base = Math.max(parent, -1);
    let indentation = explicite ? base + explicite : -1;
    if (indentation < 0) {
      /* Detectee sur la premiere ligne non vide. */
      let j = i;
      for (;;) {
        let k = j;
        let sp = 0;
        while (s[k] === ' ') { k++; sp++; }
        if (s[k] === '\n') { j = k + 1; continue; }
        indentation = k >= n ? base + 1 : Math.max(sp, base + 1);
        if (k < n && sp <= base) indentation = base + 1;
        break;
      }
    }
    const lignes = [];
    let finContenu = i;
    while (i < n) {
      const debut = i;
      let sp = 0;
      while (s[i] === ' ' && sp < indentation) { i++; sp++; }
      const fin = s.indexOf('\n', i);
      const reste = s.substring(i, fin < 0 ? n : fin);
      if (sp < indentation && reste.trim() !== '') { i = debut; break; }
      if (indentation === 0 && marqueurDocument(debut)) { i = debut; break; }
      if (sp < indentation || reste === '') lignes.push(null);
      else { lignes.push(reste); finContenu = fin < 0 ? n : fin; }
      i = fin < 0 ? n : fin + 1;
    }
    let dernier = lignes.length - 1;
    while (dernier >= 0 && lignes[dernier] === null) dernier--;
    let corps = '';
    if (style === '|') {
      corps = lignes.slice(0, dernier + 1).map(l => (l === null ? '' : l)).join('\n');
    } else {
      let vides = 0;
      let precedente = null;
      for (let k = 0; k <= dernier; k++) {
        const l = lignes[k];
        if (l === null) { vides++; continue; }
        if (precedente === null) corps += '\n'.repeat(vides) + l;
        else if (/^[ \t]/.test(l) || /^[ \t]/.test(precedente)) corps += '\n' + '\n'.repeat(vides) + l;
        else corps += (vides ? '\n'.repeat(vides) : ' ') + l;
        vides = 0;
        precedente = l;
      }
    }
    /* Les fins de ligne apres la derniere ligne de contenu : « clip » en
       garde une, « strip » aucune, « keep » toutes. */
    const sauts = dernier >= 0 ? (s.substring(finContenu, i).match(/\n/g) || []).length : lignes.length;
    if (garder === 'strip') return corps;
    if (garder === 'keep') return corps + '\n'.repeat(sauts);
    return corps + (dernier >= 0 && sauts > 0 ? '\n' : '');
  };

  /* -------------------------------- Flux --------------------------------- */
  const sauterFlux = () => { if (!prochainContenu(true)) erreur('collection en flux non fermee'); };

  const noeudFlux = () => {
    const props = lireProprietes();
    if (props.ancre != null || props.etiquette != null) {
      if (!prochainContenu(true)) erreur('collection en flux non fermee');
      if (s[i] === ',' || s[i] === ']' || s[i] === '}' || (s[i] === ':' && estSeparateur(s[i + 1]))) {
        return habiller(NUL(), props, true, '');
      }
    }
    const c = s[i];
    if (c === '[') return habiller(listeFlux(), props, false);
    if (c === '{') return habiller(tableFlux(), props, false);
    if (c === '"') return habiller(chaine(guillemetsDoubles().valeur), props, false);
    if (c === "'") return habiller(chaine(guillemetsSimples().valeur), props, false);
    if (c === '*') return lireAlias();
    const t = scalaireSimple(-1, true);
    return habiller(resoudreScalaire(t), props, true, t);
  };

  const listeFlux = () => {
    i++;
    const elements = [];
    for (;;) {
      sauterFlux();
      if (s[i] === ']') { i++; break; }
      let cle;
      let explicite = false;
      if (s[i] === '?' && estSeparateur(s[i + 1])) { i++; sauterFlux(); explicite = true; }
      const avant = s[i];
      cle = (explicite && (s[i] === ':' || s[i] === ',' || s[i] === ']')) ? NUL() : noeudFlux();
      sauterFlux();
      const json = avant === '"' || avant === "'" || avant === '[' || avant === '{';
      if (s[i] === ':' && (estSeparateur(s[i + 1]) || estIndicateurFlux(s[i + 1]) || json)) {
        i++;
        sauterFlux();
        const valeur = (s[i] === ',' || s[i] === ']') ? NUL() : noeudFlux();
        elements.push({ type: 'objet', membres: [membre(cle, valeur)] });
        sauterFlux();
      } else if (explicite) {
        elements.push({ type: 'objet', membres: [membre(cle, NUL())] });
      } else elements.push(cle);
      if (s[i] === ',') { i++; continue; }
      if (s[i] === ']') { i++; break; }
      erreur('virgule ou « ] » attendu');
    }
    return { type: 'tableau', elements };
  };

  const tableFlux = () => {
    i++;
    const membres = [];
    for (;;) {
      sauterFlux();
      if (s[i] === '}') { i++; break; }
      if (s[i] === '?' && estSeparateur(s[i + 1])) { i++; sauterFlux(); }
      const avant = s[i];
      const cle = (s[i] === ':' && estSeparateur(s[i + 1])) ? NUL() : noeudFlux();
      sauterFlux();
      const json = avant === '"' || avant === "'" || avant === '[' || avant === '{';
      let valeur = NUL();
      if (s[i] === ':' && (estSeparateur(s[i + 1]) || estIndicateurFlux(s[i + 1]) || json)) {
        i++;
        sauterFlux();
        if (s[i] !== ',' && s[i] !== '}') valeur = noeudFlux();
        sauterFlux();
      }
      ajouterMembre(membres, cle, valeur);
      if (s[i] === ',') { i++; continue; }
      if (s[i] === '}') { i++; break; }
      erreur('virgule ou « } » attendue');
    }
    return finirTable(membres);
  };

  /* ------------------------------- Tables -------------------------------- */
  const texteCle = cle => {
    if (cle.type === 'chaine') return cle.valeur;
    if (cle.type === 'nombre' || cle.type === 'litteral') return cle.brut;
    avertir('cle complexe ecrite en JSON');
    return ecrireJsonExact(cle, '');
  };
  const membre = (cle, valeur) => {
    const texte = texteCle(cle);
    return { cle: texte, brutCle: JSON.stringify(texte), valeur };
  };
  /* « << » ecrit sans guillemets : la cle de fusion. */
  const estFusion = cle => cle.type === 'chaine' && cle.fusion === true;

  const ajouterMembre = (membres, cle, valeur) => {
    if (estFusion(cle)) {
      const sources = valeur.type === 'objet' ? [valeur]
        : valeur.type === 'tableau' && valeur.elements.every(e => e.type === 'objet') ? valeur.elements : null;
      if (sources) { membres.push({ fusion: sources }); return; }
    }
    membres.push(membre(cle, valeur));
  };

  /* Les cles ecrites gagnent sur les cles fusionnees ; entre sources
     fusionnees, la premiere gagne. Une cle en double garde sa place et prend
     la derniere valeur, et le dit. */
  const finirTable = membres => {
    const ecrites = membres.some(m => m.fusion) ? new Set(membres.filter(m => !m.fusion).map(m => m.cle)) : null;
    const vus = new Map();
    const sortie = [];
    for (const m of membres) {
      if (m.fusion) {
        for (const source of m.fusion) {
          for (const x of source.membres) {
            if (ecrites.has(x.cle) || vus.has(x.cle)) continue;
            vus.set(x.cle, sortie.length);
            sortie.push({ cle: x.cle, brutCle: x.brutCle, valeur: x.valeur });
          }
        }
        continue;
      }
      if (vus.has(m.cle)) {
        avertir('cle en double : ' + m.cle);
        sortie[vus.get(m.cle)] = m;
        continue;
      }
      vus.set(m.cle, sortie.length);
      sortie.push(m);
    }
    return { type: 'objet', membres: sortie };
  };

  /* --------------------------- Noeuds en bloc ---------------------------- */
  /* Une cle implicite tient sur une ligne : scalaire, guillemets, alias ou
     flux. Rend le noeud lu et dit si « : » suit. */
  const lireCleOuValeur = (parent, props, enLigne) => {
    const debut = i;
    const c = s[i];
    let noeud;
    let simple = false;
    let texteSimple = '';
    let uneLigne = true;
    if (c === '"' || c === "'") {
      const q = c === '"' ? guillemetsDoubles() : guillemetsSimples();
      noeud = chaine(q.valeur);
      uneLigne = q.uneLigne;
    } else if (c === '*') {
      noeud = lireAlias();
    } else if (c === '[' || c === '{') {
      noeud = c === '[' ? listeFlux() : tableFlux();
      uneLigne = !s.substring(debut, i).includes('\n');
    } else {
      const ligne = ligneSimple(false);
      if (s[i] === ':' && estSeparateur(s[i + 1])) {
        if (commencementSimpleInterdit(c) && !(c === '%' && col(debut) > 0)) erreur('caractere reserve en debut de cle : ' + c);
        const cle = resoudreScalaire(ligne);
        if (ligne === '<<') cle.fusion = true;
        return { cle: habiller(cle, props, true, ligne), estCle: true };
      }
      i = debut;
      texteSimple = scalaireSimple(parent, false);
      noeud = resoudreScalaire(texteSimple);
      simple = true;
      return { valeur: habiller(noeud, props, simple, texteSimple), estCle: false };
    }
    const apres = i;
    sauterBlancs();
    if (s[i] === ':' && estSeparateur(s[i + 1])) {
      if (!uneLigne) erreur('une cle implicite doit tenir sur une ligne', debut);
      if (enLigne === 'cle') erreur('une cle ne peut pas commencer sur la ligne d une autre cle', debut);
      return { cle: habiller(noeud, props, false), estCle: true };
    }
    i = apres;
    return { valeur: c === '*' ? noeud : habiller(noeud, props, false), estCle: false };
  };

  /* Apres « cle: » ou « - » sans rien sur la ligne : la valeur est sur les
     lignes suivantes, plus indentee — ou une liste au meme niveau qu une cle. */
  const valeurSuivante = (indentation, memeNiveauListe) => {
    if (!prochainContenu()) return null;
    if (marqueurDocument()) return null;
    const c = col(i);
    if (c > indentation) return noeudBloc(indentation, null);
    if (memeNiveauListe && c === indentation && s[i] === '-' && estSeparateur(s[i + 1])) return listeBloc(c);
    return null;
  };

  const valeurApresDeuxPoints = indentation => {
    i++;
    sauterBlancs();
    if (estFin(s[i]) || (s[i] === '#' && estBlanc(s[i - 1]))) {
      const v = valeurSuivante(indentation, true);
      return v || NUL();
    }
    return noeudBloc(indentation, 'cle');
  };

  const tableBloc = (indentation, premiere) => {
    const membres = [];
    let entree = premiere;
    for (;;) {
      let cle;
      let valeur;
      if (entree) { cle = entree; entree = null; }
      else if (s[i] === '?' && estSeparateur(s[i + 1])) {
        i++;
        sauterBlancs();
        cle = estFin(s[i]) || s[i] === '#' ? (valeurSuivante(indentation, false) || NUL()) : noeudBloc(indentation, 'tiret');
        if (prochainContenu() && col(i) === indentation && s[i] === ':' && estSeparateur(s[i + 1])) {
          i++;
          sauterBlancs();
          valeur = estFin(s[i]) || s[i] === '#' ? (valeurSuivante(indentation, true) || NUL()) : noeudBloc(indentation, 'tiret');
        } else valeur = NUL();
        ajouterMembre(membres, cle, valeur);
        if (!prochainContenu() || marqueurDocument()) break;
        const c = col(i);
        if (c === indentation) continue;
        if (c > indentation) erreur('indentation incoherente');
        break;
      } else {
        const props = lireProprietes();
        const lu = lireCleOuValeur(indentation, props, null);
        if (!lu.estCle) erreur('« : » attendu apres la cle');
        cle = lu.cle;
      }
      if (!(s[i] === ':' && estSeparateur(s[i + 1]))) erreur('« : » attendu apres la cle');
      valeur = valeurApresDeuxPoints(indentation);
      ajouterMembre(membres, cle, valeur);
      if (!prochainContenu() || marqueurDocument()) break;
      const c = col(i);
      if (c === indentation) {
        if (s[i] === '-' && estSeparateur(s[i + 1])) erreur('element de liste inattendu dans une table');
        continue;
      }
      if (c > indentation) erreur('indentation incoherente');
      break;
    }
    return finirTable(membres);
  };

  const listeBloc = indentation => {
    const elements = [];
    for (;;) {
      i++;
      sauterBlancs();
      if (estFin(s[i]) || (s[i] === '#' && estBlanc(s[i - 1]))) elements.push(valeurSuivante(indentation, false) || NUL());
      else elements.push(noeudBloc(indentation, 'tiret'));
      if (!prochainContenu() || marqueurDocument()) break;
      const c = col(i);
      if (c === indentation && s[i] === '-' && estSeparateur(s[i + 1])) continue;
      if (c > indentation) erreur('indentation incoherente');
      break;
    }
    return { type: 'tableau', elements };
  };

  /* Un noeud en bloc a la position courante. `parent` : l indentation de la
     collection qui le contient (-1 a la racine). `enLigne` : ce qui precede
     sur la ligne — « cle », « tiret », « document » — ou null en debut de
     ligne. */
  function noeudBloc(parent, enLigne) {
    const props = lireProprietes();
    const avecProps = props.ancre != null || props.etiquette != null;
    if (avecProps && (estFin(s[i]) || (s[i] === '#' && estBlanc(s[i - 1])))) {
      /* Les proprietes seules sur leur ligne : le contenu suit, plus bas. */
      const v = valeurSuivante(parent, enLigne === 'cle');
      return habiller(v || NUL(), props, !v, '');
    }
    const c = s[i];
    const colonne = col(i);
    if (c === '|' || c === '>') return habiller(chaine(scalaireBloc(parent)), props, false);
    if (c === '-' && estSeparateur(s[i + 1])) {
      if (enLigne === 'cle' || enLigne === 'document') erreur('une liste ne peut pas commencer sur la ligne d une cle');
      return habiller(listeBloc(colonne), props, false);
    }
    if (c === '?' && estSeparateur(s[i + 1])) {
      if (enLigne === 'cle') erreur('une cle ne peut pas commencer sur la ligne d une autre cle');
      return habiller(tableBloc(colonne, null), props, false);
    }
    const lu = lireCleOuValeur(parent, props, enLigne);
    if (lu.estCle) {
      if (enLigne === 'cle') erreur('une cle ne peut pas commencer sur la ligne d une autre cle');
      return tableBloc(colonne, lu.cle);
    }
    return lu.valeur;
  }

  /* ------------------------------ Documents ------------------------------ */
  const documents = [];
  for (;;) {
    let directives = false;
    let explicite = false;
    ancres.clear();
    for (;;) {
      if (!prochainContenu()) break;
      if (col(i) === 0 && s[i] === '%') {
        directives = true;
        const fin = s.indexOf('\n', i);
        const ligne = s.substring(i, fin < 0 ? n : fin);
        if (/^%TAG\b/.test(ligne)) avertir('directive %TAG ignoree');
        else if (/^%YAML\s+(\d+)\.(\d+)/.test(ligne) && Number(RegExp.$1) > 1) avertir('version YAML superieure a 1.2');
        i = fin < 0 ? n : fin;
        continue;
      }
      break;
    }
    if (i >= n) {
      if (directives) erreur('« --- » attendu apres les directives');
      break;
    }
    if (marqueurDocument() && s.startsWith('---', i)) {
      explicite = true;
      i += 3;
      sauterBlancs();
    } else if (directives) erreur('« --- » attendu apres les directives');
    let racine;
    if (explicite && (estFin(s[i]) || (s[i] === '#' && estBlanc(s[i - 1])))) {
      racine = valeurSuivante(-1, false);
      if (!racine) racine = NUL();
    } else if (marqueurDocument() && s.startsWith('...', i)) {
      racine = NUL();
    } else {
      racine = noeudBloc(-1, explicite ? 'document' : null);
    }
    documents.push(racine);
    if (!prochainContenu()) break;
    if (marqueurDocument() && s.startsWith('...', i)) {
      i += 3;
      sauterBlancs();
      if (s[i] === '#') sauterCommentaire();
      if (!estFin(s[i])) erreur('contenu apres « ... »');
      continue;
    }
    if (marqueurDocument() && s.startsWith('---', i)) continue;
    erreur('contenu inattendu apres la fin du document');
  }

  /* Bombe d alias : le poids d un noeud deplie, calcule une fois par noeud. */
  const poids = new Map();
  const peser = racine => {
    const pile = [[racine, false]];
    while (pile.length) {
      const [noeud, vu] = pile.pop();
      if (poids.has(noeud)) continue;
      const enfants = noeud.type === 'objet' ? noeud.membres.map(m => m.valeur) : noeud.type === 'tableau' ? noeud.elements : null;
      if (!enfants) { poids.set(noeud, 1); continue; }
      if (!vu) {
        pile.push([noeud, true]);
        for (const e of enfants) if (!poids.has(e)) pile.push([e, false]);
        continue;
      }
      let total = 1;
      for (const e of enfants) total += poids.get(e) || 1;
      if (total > limite) throw new Error('YAML : plus de ' + limite + ' noeuds une fois les alias deplies');
      poids.set(noeud, total);
    }
    return poids.get(racine);
  };
  let total = 0;
  for (const d of documents) {
    total += peser(d);
    if (total > limite) throw new Error('YAML : plus de ' + limite + ' noeuds une fois les alias deplies');
  }
  return { documents, avertissements };
}

/** YAML vers JSON : un document donne sa valeur, plusieurs un tableau. */
export function yamlVersJson(texte, indentation = '  ') {
  const { documents } = lireYaml(texte);
  if (!documents.length) return 'null';
  const racine = documents.length === 1 ? documents[0] : { type: 'tableau', elements: documents };
  return ecrireJsonExact(racine, indentation);
}

/** La valeur JavaScript du premier document (les grands entiers restent exacts). */
export function lireYamlValeur(texte) {
  const { documents } = lireYaml(texte);
  return documents.length ? versValeur(documents[0]) : null;
}

/** Ce texte a-t-il l allure d un document YAML plutot que d une phrase ? */
export function ressembleYaml(texte) {
  const t = String(texte == null ? '' : texte);
  const debut = t.length > 20000 ? t.substring(0, 20000) : t;
  if (/^\s*[[{]/.test(debut)) return false;
  if (/^(?:%YAML|---)(?:\s|$)/m.test(debut)) return true;
  const lignes = debut.split(/\r?\n/).filter(l => l.trim() && !/^\s*#/.test(l));
  if (lignes.length < 2) return false;
  const structure = lignes.filter(l => /^\s*-\s+\S|^\s*-$/.test(l) || /^\s*[^\s:#][^:#]*:(\s|$)/.test(l)).length;
  const imbrique = lignes.some(l => /^\s+\S/.test(l));
  return structure >= Math.max(2, lignes.length * 0.7) && (imbrique || lignes.some(l => /^\s*-\s/.test(l)));
}
