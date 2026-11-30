/* Chargement de l interface — SWIFT (cree par D4RK)
 *
 * Un module d interface qui ne se charge pas laisse une vue vide, sans erreur
 * visible ailleurs que dans la console du navigateur. Ce test importe TOUS les
 * modules de `ui/` sous le harnais et echoue au premier qui refuse de se
 * charger, ainsi qu au premier export annonce mais absent.
 *
 * Il verifie aussi que le graphe de modules est complet : aucun import ne
 * pointe dans le vide, et aucun fichier n est laisse en dehors du graphe (un
 * module que plus personne n importe est du code mort qui ne s execute jamais).
 */
import fs from 'fs';
import path from 'path';
import url from 'url';
import { installerTout, egal, proche, verifier, bilan } from './harnais.mjs';
import { racine, relatif, HORS_PROJET, fichiersJs, desechapper, finDeChaine, finDeGroupe, argumentsDe } from './sources.mjs';

installerTout();


/* Les deux points d entree demarrent des leur import : ils construisent la
   page et appellent le noyau. Ils sont couverts par le graphe ci-dessous et
   par la verification des surfaces du script de construction. */
const POINTS_D_ENTREE = ['ui/console.js', 'ui/popup.js'];

/* -------------------------- 1. Chargement effectif ------------------------ */
const modulesUi = fichiersJs(path.join(racine, 'ui')).filter(f => !POINTS_D_ENTREE.includes(f));
let charges = 0;
for (const rel of modulesUi) {
  try {
    const mod = await import(url.pathToFileURL(path.join(racine, rel)).href);
    verifier('le module ' + rel + ' expose au moins un nom', Object.keys(mod).length > 0);
    charges++;
  } catch (e) {
    verifier('le module ' + rel + ' se charge', false, String(e.message).split('\n')[0]);
  }
}
verifier('tous les modules d interface se chargent', charges === modulesUi.length,
  charges + ' / ' + modulesUi.length);
verifier('l interface compte plus de cent modules', modulesUi.length > 100);

/* ------------------------- 2. Graphe complet ------------------------------ */
/* Reconstruit le graphe depuis les points d entree reels de l extension, tels
   que le manifest et les pages HTML les declarent. */
const ENTREES = [
  'background/background.js', 'ui/console.js', 'ui/popup.js',
  'content/bridge.js', 'content/hooks.js'
];

function specificateurs(source) {
  const out = [];
  const re = /(?:import|export)\s+(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
  let m;
  while ((m = re.exec(source))) out.push(m[1] || m[2]);
  return out;
}

const atteints = new Set();
const introuvables = [];
function suivre(rel) {
  if (atteints.has(rel)) return;
  atteints.add(rel);
  const abs = path.join(racine, rel);
  if (!fs.existsSync(abs)) { introuvables.push(rel); return; }
  for (const spec of specificateurs(fs.readFileSync(abs, 'utf8'))) {
    if (!spec.startsWith('.')) continue;
    suivre(relatif(path.resolve(path.dirname(abs), spec)));
  }
}
for (const entree of ENTREES) suivre(entree);

egal('aucun import ne pointe dans le vide', introuvables.join(', '), '');

const tousLesJs = fichiersJs(racine);
const orphelins = tousLesJs.filter(f => !atteints.has(f));
egal('aucun module hors du graphe', orphelins.join(', '), '');
verifier('le graphe couvre tous les fichiers JavaScript', atteints.size === tousLesJs.length,
  atteints.size + ' atteints pour ' + tousLesJs.length + ' fichiers');

/* --------------------- 3. Coherence avec les pages HTML ------------------- */
/* Un `<script src>` qui pointe a cote donne une page blanche. */
for (const page of ['ui/console.html', 'ui/popup.html', 'background/background.html']) {
  const html = fs.readFileSync(path.join(racine, page), 'utf8');
  for (const m of html.matchAll(/src="([^"]+)"/g)) {
    const cible = path.resolve(path.dirname(path.join(racine, page)), m[1]);
    verifier(page + ' reference ' + m[1], fs.existsSync(cible));
  }
  for (const m of html.matchAll(/href="([^"]+\.css)"/g)) {
    const cible = path.resolve(path.dirname(path.join(racine, page)), m[1]);
    verifier(page + ' reference la feuille ' + m[1], fs.existsSync(cible));
  }
}

/* --------------------- 4. Coherence avec le manifest ---------------------- */
const manifest = JSON.parse(fs.readFileSync(path.join(racine, 'manifest.json'), 'utf8'));
const surfaces = [
  manifest.background && manifest.background.page,
  manifest.browser_action && manifest.browser_action.default_popup,
  manifest.sidebar_action && manifest.sidebar_action.default_panel,
  manifest.options_ui && manifest.options_ui.page
].filter(Boolean);
for (const surface of surfaces) {
  verifier('la surface « ' + surface + ' » existe sur le disque',
    fs.existsSync(path.join(racine, surface)));
}
for (const script of (manifest.content_scripts || []).flatMap(c => c.js || [])) {
  verifier('le script de contenu ' + script + ' existe', fs.existsSync(path.join(racine, script)));
}
for (const ressource of manifest.web_accessible_resources || []) {
  verifier('la ressource accessible ' + ressource + ' existe',
    fs.existsSync(path.join(racine, ressource)));
}
/* Un seul auteur partout : la licence et le bas du README ont garde l ancien
   nom quand le credit a change dans le manifest et le paquet. */
const titulaires = [
  JSON.parse(fs.readFileSync(path.join(racine, 'package.json'), 'utf8')).author,
  (/^Copyright \(c\) \d{4} (.+)$/m.exec(fs.readFileSync(path.join(racine, 'LICENSE'), 'utf8')) || [])[1],
  (/^\[MIT\]\(LICENSE\) — © \d{4} (.+)$/m.exec(fs.readFileSync(path.join(racine, 'README.md'), 'utf8')) || [])[1]
];
verifier('le manifest renseigne sa version, et son auteur est celui du paquet, de la licence et du README',
  /^\d+\.\d+\.\d+$/.test(manifest.version) && Boolean(manifest.author) && titulaires.every(t => t === manifest.author),
  manifest.version + ' par ' + manifest.author + ', ailleurs : ' + titulaires.join(', '));

/* ------------------- 5. Lisibilite : contraste mesure -------------------- */
/* Une interface sombre a neons est vite jolie et illisible. Chaque paire
   couleur / fond declaree dans le theme est mesuree selon la formule du
   WCAG 2.1 : la construction s arrete si l une passe sous le seuil. */
const { mesurerTheme, contraste, lireCouleur, aplatir, luminance } =
  await import('./contraste.mjs');

const themes = mesurerTheme(path.join(racine, 'ui/theme.css'));
for (const [nom, paires] of Object.entries(themes)) {
  verifier('le theme ' + nom + ' declare assez de paires a controler', paires.length >= 30,
    paires.length + ' paires');
  for (const p of paires) {
    if (p.ratio >= p.seuil) continue;
    verifier('theme ' + nom + ' : ' + p.quoi, false,
      'contraste ' + p.ratio.toFixed(2) + ', seuil ' + p.seuil);
  }
  const sousLeSeuil = paires.filter(p => p.ratio < p.seuil).length;
  egal('theme ' + nom + ' : aucune paire sous le seuil de lecture', sousLeSeuil, 0);
}

/* La formule elle-meme, verifiee sur les deux extremes connus : le noir sur
   blanc vaut 21, une couleur sur elle-meme vaut 1. */
proche('contraste du noir sur blanc', contraste('#000000', '#FFFFFF'), 21, 0.01);
proche('contraste d une couleur sur elle-meme', contraste('#8A7BFF', '#8A7BFF'), 1, 0.001);
proche('luminance du blanc', luminance(lireCouleur('#FFFFFF')), 1, 0.001);
proche('luminance du noir', luminance(lireCouleur('#000000')), 0, 0.001);
/* Une couleur translucide posee sur un fond doit donner le melange exact. */
const melange = aplatir(lireCouleur('rgba(255, 255, 255, .5)'), lireCouleur('#000000'));
proche('aplatissement d une couleur a demi transparente', melange.r, 127.5, 0.01);

/* --------------------- 6. Invariante du defilement ----------------------- */
/* Le tableau ne dessine que les lignes visibles ; deux cales tiennent la place
   des autres. Si leur somme avec les lignes dessinees ne vaut pas exactement la
   hauteur totale, `scrollHeight` change a chaque image et le defilement saute.
   On le verifie sur des hauteurs fractionnaires, celles que produit la mise a
   l echelle : c est precisement la ou l ancien arrondi derivait. */
const { fenetreVirtuelle, memeFenetre } = await import('../ui/lib/fenetre-virtuelle.js');

const HAUTEURS = [28, 29.96, 30.8, 32.2, 34.16, 23, 26.22];
let derives = 0;
let horsBornes = 0;
for (const h of HAUTEURS) {
  for (const total of [1, 7, 100, 5000, 250000]) {
    const hauteurTotale = total * h;
    for (let pas = 0; pas <= 40; pas++) {
      const scrollTop = (hauteurTotale * pas) / 40;
      const f = fenetreVirtuelle(scrollTop, 800, h, total, 12);
      const somme = f.haut + (f.derniere - f.premiere) * h + f.bas;
      if (Math.abs(somme - hauteurTotale) > 1e-6) derives++;
      if (f.premiere < 0 || f.derniere > total || f.premiere > f.derniere) horsBornes++;
    }
  }
}
egal('la somme des cales et des lignes vaut toujours la hauteur totale', derives, 0);
egal('la fenetre reste dans les bornes du tableau', horsBornes, 0);

/* Une position au-dela du contenu ne doit jamais donner une page vide : c est
   ce qui arrive juste apres un filtrage ou une suppression. */
const trop = fenetreVirtuelle(1e9, 800, 30, 50, 12);
verifier('une position hors contenu affiche quand meme des lignes',
  trop.derniere > trop.premiere);
egal('la derniere ligne reste la derniere', trop.derniere, 50);

const vide = fenetreVirtuelle(0, 800, 30, 0, 12);
egal('aucun contenu : aucune ligne', vide.derniere, 0);
egal('aucun contenu : aucune cale', vide.haut + vide.bas, 0);

/* La marge doit reellement dessiner au-dela de l ecran, dans les deux sens. */
const milieu = fenetreVirtuelle(300 * 30, 600, 30, 1000, 12);
egal('marge appliquee avant la premiere ligne visible', milieu.premiere, 300 - 12);
verifier('marge appliquee apres la derniere ligne visible', milieu.derniere >= 300 + 20 + 12);

/* Des valeurs absurdes ne doivent pas produire NaN ni Infinity. */
for (const [st, vp, h, n] of [[NaN, 800, 30, 10], [-100, 800, 30, 10], [0, 0, 30, 10],
  [0, 800, 0, 10], [0, 800, 30, -5]]) {
  const f = fenetreVirtuelle(st, vp, h, n, 12);
  verifier('entree absurde traitee sans NaN (' + st + ',' + vp + ',' + h + ',' + n + ')',
    Number.isFinite(f.haut) && Number.isFinite(f.bas)
    && Number.isFinite(f.premiere) && Number.isFinite(f.derniere));
}

verifier('deux fenetres identiques sont reconnues',
  memeFenetre({ premiere: 3, derniere: 9 }, { premiere: 3, derniere: 9 }) === true);
verifier('deux fenetres differentes sont distinguees',
  memeFenetre({ premiere: 3, derniere: 9 }, { premiere: 4, derniere: 9 }) === false);
verifier('une fenetre absente n est jamais identique', memeFenetre(null, { premiere: 0, derniere: 0 }) === false);

/* --------------------- 7. Couverture de la traduction -------------------- */
/* Le francais est la langue source : la cle de traduction EST le texte
   francais. Une chaine passee a `t`, `kv`, `sec` ou `button` sans entree au
   dictionnaire reste donc en francais quand l interface est en anglais — sans
   erreur, sans trace, simplement une etiquette qui ne bascule pas.
   Ce test rend cet oubli impossible. */
const { EN } = await import('../ui/lib/dict-en.js');
verifier('le dictionnaire anglais est charge', Object.keys(EN).length > 1500,
  Object.keys(EN).length + ' entrees');

/* Les fonctions qui traduisent leur premier argument. `labelled` (les
   libelles de l editeur de regles) y manquait : « Rediriger vers ($1 = groupe
   capture) » s affichait en francais sur un ecran anglais. */
const APPELS_TRADUITS = /\b(?:t|tp|kv|sec|button|labelled)\(\s*'((?:[^'\\]|\\.)*)'/g;


/* Ce qui n a pas a etre traduit : symboles, syntaxe de filtre, noms propres. */
const SANS_TRADUCTION = new Set([
  'SWIFT', 'D4RK', 'JSON', 'HTTP', 'URL', 'IP', 'TLS', 'DNS', 'CSP', 'JWT',
  'HMAC-', 'Vary', 'Opcode', 'CORS', 'HAR', 'UUID', 'ULID', 'MIME',
  /* Des noms d en-tetes : ils s ecrivent pareil dans toutes les langues. */
  'Deprecation', 'Sunset', 'Retry-After', 'CDN-Cache-Control'
]);

const sansEntree = new Map();
for (const rel of fichiersJs(path.join(racine, 'ui'))) {
  if (rel.includes('/dict-en')) continue;          // le dictionnaire lui-meme
  // i18n.js definit `t` et `tp` : les seules chaines qu il contient sont les
  // exemples de leurs commentaires, jamais du texte affiche.
  if (rel === 'ui/lib/i18n.js') continue;
  const source = fs.readFileSync(path.join(racine, rel), 'utf8');
  for (const m of source.matchAll(APPELS_TRADUITS)) {
    /* On compare des valeurs d execution, pas des litteraux : la cle que
       recoit t() est la chaine une fois deshabillee de ses echappements. Sans
       cela une chaine contenant une barre oblique inverse — un exemple
       d expression reguliere, par exemple — ne correspondrait jamais a son
       entree, et le test reclamerait une traduction qui existe deja. */
    const texte = desechapper(m[1]);
    if (!texte.trim() || !/[a-zA-Z]/.test(texte)) continue;   // symboles seuls
    if (SANS_TRADUCTION.has(texte)) continue;
    if (EN[texte] !== undefined) continue;
    if (!sansEntree.has(texte)) sansEntree.set(texte, rel);
  }
}

for (const [texte, ou] of sansEntree) {
  verifier('la chaine ' + JSON.stringify(texte.slice(0, 60)) + ' a une traduction', false, ou);
}
egal('aucune chaine visible sans traduction anglaise', sansEntree.size, 0);

/* Les libelles statiques passent par de petites fonctions locales —
   set('#console', 'Console complete', 'Ouvrir…') et nommer('#side', '…') —
   que la lecture des appels a t() ne voit pas : « Console complete » et
   « Panneau » sont ainsi restes en francais dans la popup anglaise. Leur texte
   et leur bulle sont donc lus ici aussi. */
const LIBELLES_STATIQUES = /\b(?:set|nommer)\(\s*'#[^']*'\s*,\s*(?:'((?:[^'\\]|\\.)*)'|null)\s*(?:,\s*'((?:[^'\\]|\\.)*)')?/g;
const statiquesSansEntree = [];
for (const rel of fichiersJs(path.join(racine, 'ui'))) {
  if (rel.includes('/dict-en')) continue;
  const source = fs.readFileSync(path.join(racine, rel), 'utf8');
  for (const m of source.matchAll(LIBELLES_STATIQUES)) {
    for (const brut of [m[1], m[2]]) {
      if (brut === undefined) continue;
      const texte = desechapper(brut);
      if (!/[a-zA-Z]/.test(texte) || SANS_TRADUCTION.has(texte) || EN[texte] !== undefined) continue;
      statiquesSansEntree.push(rel + ' : ' + texte);
    }
  }
}
for (const reste of statiquesSansEntree) verifier('le libelle statique a une traduction', false, reste);
egal('aucun libelle statique sans traduction anglaise', statiquesSansEntree.length, 0);

/* Les pages HTML portent un premier texte — libelles, bulles, aria-label,
   invites — que le script remplace dans la langue choisie. Un texte que le
   script ne reprend jamais reste en francais : c etait le cas de la bulle des
   filtres enregistres. Chaque texte des pages doit donc avoir sa traduction ET
   figurer dans le code de l interface, qui le repose par t(). */
const sourcesUi = fichiersJs(path.join(racine, 'ui'))
  .filter(rel => !rel.includes('/dict-en'))
  .map(rel => fs.readFileSync(path.join(racine, rel), 'utf8'))
  .join('\n');
const SANS_TRADUCTION_PAGES = new Set(['SWIFT', 'by D4RK', 'FR', 'req/s']);
const textesDePage = [];
for (const page of ['ui/console.html', 'ui/popup.html']) {
  const html = fs.readFileSync(path.join(racine, page), 'utf8').replace(/<(title|script)[^>]*>[\s\S]*?<\/\1>/g, '');
  for (const m of html.matchAll(/(?:title|aria-label|placeholder)="([^"]*)"/g)) textesDePage.push([page, m[1]]);
  for (const m of html.matchAll(/>([^<>]*[A-Za-z][^<>]*)</g)) textesDePage.push([page, m[1].trim()]);
}
const textesNonRepris = textesDePage.filter(([, texte]) => texte && !SANS_TRADUCTION_PAGES.has(texte)
  && (EN[texte] === undefined || !sourcesUi.includes("'" + texte + "'")));
for (const [page, texte] of textesNonRepris) verifier('le texte de la page est traduit et repose', false, page + ' : ' + texte);
egal('aucun texte des pages HTML laisse en francais', textesNonRepris.length, 0);

/* Une cle definie deux fois est un piege silencieux : la derniere ecrase la
   precedente selon l ordre de fusion, sans erreur ni trace. C est ainsi que la
   colonne « Duree » s est retrouvee traduite par « Lifetime » au lieu de
   « Duration ». Toute redefinition est desormais un echec. */
const CLE_DICT = /^\s*('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")\s*:/;
const definitions = new Map();
for (const rel of fichiersJs(path.join(racine, 'ui/lib'))) {
  if (!/\/dict-en/.test(rel)) continue;
  const source = fs.readFileSync(path.join(racine, rel), 'utf8');
  for (const ligne of source.split('\n')) {
    const m = CLE_DICT.exec(ligne);
    if (!m) continue;
    const cle = m[1].slice(1, -1);
    if (!definitions.has(cle)) definitions.set(cle, []);
    definitions.get(cle).push(rel);
  }
}
const redefinies = [...definitions.entries()].filter(([, ou]) => ou.length > 1);
for (const [cle, ou] of redefinies) {
  verifier('la cle ' + JSON.stringify(cle.slice(0, 40)) + ' n est definie qu une fois',
    false, ou.join(' et '));
}
egal('aucune cle de traduction definie deux fois', redefinies.length, 0);
verifier('le dictionnaire couvre plus de deux mille chaines', definitions.size > 2000,
  definitions.size + ' cles');

/* Le dictionnaire ne doit pas non plus se contredire : une cle traduite par
   elle-meme est soit un mot identique dans les deux langues, soit un oubli. */
const identiques = Object.entries(EN).filter(([cle, valeur]) => cle === valeur);
verifier('les traductions identiques a leur cle restent rares',
  identiques.length < Object.keys(EN).length * 0.2,
  identiques.length + ' entrees identiques sur ' + Object.keys(EN).length);

/* Les chaines qui vivent dans une table, pas dans l appel.
   `settings.js` fait t(groupe.note) et t(champ[3]) : le controle par lecture
   du source ne voit rien de ce texte. On importe donc les tables elles-memes.
   C est ce trou qui laissait soixante-treize phrases de reglages s afficher
   en francais alors que l interface etait en anglais. */
const { GROUPS, PROFILES } = await import('../ui/console/settings-groups.js');
const { TRANSFORMATIONS } = await import('../ui/lib/catalogue.js');

const donneesSansEntree = new Map();
function exigerTraduction(ou, valeur) {
  if (typeof valeur !== 'string') return;
  const texte = valeur.trim();
  if (!texte || !/[a-zA-Z]/.test(texte)) return;
  if (SANS_TRADUCTION.has(texte) || EN[texte] !== undefined) return;
  if (!donneesSansEntree.has(texte)) donneesSansEntree.set(texte, ou);
}

for (const profil of PROFILES) { exigerTraduction('profil', profil[0]); exigerTraduction('profil', profil[1]); }
for (const groupe of GROUPS) {
  exigerTraduction('titre de section', groupe.title);
  exigerTraduction('note de section', groupe.note);
  for (const champ of groupe.fields || []) {
    exigerTraduction('libelle de champ', champ[1]);
    exigerTraduction('aide de champ', champ[3]);
  }
}
for (const tr of TRANSFORMATIONS) exigerTraduction('libelle de transformation', tr.libelle);

/* L aide a la recherche est construite depuis FIELDS : chaque description y
   passe par t(f.help), une variable que la lecture du source ne voit pas. */
const { fieldHelp } = await import('../ui/lib/filters.js');
for (const f of fieldHelp()) if (f.help) exigerTraduction('aide de recherche', f.help);

/* Le sens de chaque directive CSP s affiche au survol, par t(d.sens) :
   trente et une phrases restaient en francais dans l interface anglaise. */
const { DIRECTIVES_CSP } = await import('../ui/lib/csp.js');
for (const d of DIRECTIVES_CSP) exigerTraduction('sens de directive CSP', d.sens);

/* Les alertes de l analyseur naissent dans le noyau, hors de ui/ : leur
   titre et leur preuve sont traduits a l affichage, par t(f.title) et tp(f.preuve).
   Personne ne verifiait qu ils avaient une entree. Une preuve est ecrite en
   morceaux concatenes ('...' + '...') : on les recolle comme le fait le moteur. */
for (const rel of ['background/core/analyzer-regles.js', 'background/core/analyzer-faits.js']) {
  const source = fs.readFileSync(path.join(racine, rel), 'utf8');
  for (const m of source.matchAll(/\btitle:\s*'((?:[^'\\]|\\.)*)'/g)) {
    exigerTraduction('titre d alerte (' + rel + ')', desechapper(m[1]));
  }
  for (const m of source.matchAll(/\bpreuve:\s*((?:'(?:[^'\\]|\\.)*'\s*\+?\s*)+)/g)) {
    const morceaux = [...m[1].matchAll(/'((?:[^'\\]|\\.)*)'/g)].map(x => desechapper(x[1]));
    exigerTraduction('preuve d alerte (' + rel + ')', morceaux.join(''));
  }
}
const { GABARITS_FAITS } = await import('../background/core/analyzer-faits.js');
for (const gabarit of Object.values(GABARITS_FAITS)) exigerTraduction('fait constate', gabarit);
const { FAITS_GRAPHQL, FORMES_GRAPHQL } = await import('../ui/lib/graphql-http.js');
for (const gabarit of Object.values(FAITS_GRAPHQL)) exigerTraduction('fait GraphQL', gabarit);
for (const forme of Object.values(FORMES_GRAPHQL)) exigerTraduction('transport GraphQL', forme);
const { FAITS_RAPPORTS, TYPES_NEL, CHAMPS_RAPPORTS, NOMS_TYPES } = await import('../ui/lib/rapports.js');
for (const gabarit of Object.values(FAITS_RAPPORTS)) exigerTraduction('fait sur un rapport', gabarit);
for (const [, sens] of Object.values(TYPES_NEL)) exigerTraduction('sens d une erreur NEL', sens);
for (const champs of Object.values(CHAMPS_RAPPORTS)) for (const [, libelle] of champs) exigerTraduction('champ de rapport', libelle);
for (const nom of Object.values(NOMS_TYPES)) exigerTraduction('type de rapport', nom);
const { FAITS_RPC } = await import('../ui/lib/rpc-http.js');
const { FAITS_PROBLEME } = await import('../ui/lib/probleme-http.js');
const { FAITS_CORPS } = await import('../ui/lib/corps-controles.js');
for (const gabarit of Object.values(FAITS_RPC)) exigerTraduction('fait JSON-RPC ou SOAP', gabarit);
for (const gabarit of Object.values(FAITS_PROBLEME)) exigerTraduction('fait RFC 9457', gabarit);
for (const gabarit of Object.values(FAITS_CORPS)) exigerTraduction('fait sur un corps', gabarit);
const { FAITS_SECURITY_TXT } = await import('../ui/lib/security-txt.js');
for (const gabarit of Object.values(FAITS_SECURITY_TXT)) exigerTraduction('fait security.txt', gabarit);
const { VERDICTS } = await import('../ui/lib/verdict.js');
const { SENS_SITE, SENS_MODE, SENS_DEST } = await import('../ui/lib/fetch-metadata.js');
const { TYPES_CSD, FAITS_CSD } = await import('../ui/lib/clear-site-data.js');
const { FAITS_SOURCE_MAP } = await import('../ui/lib/source-map.js');
for (const [table, quoi] of [[VERDICTS, 'verdict'], [SENS_SITE, 'Sec-Fetch-Site'], [SENS_MODE, 'Sec-Fetch-Mode'],
  [SENS_DEST, 'Sec-Fetch-Dest'], [TYPES_CSD, 'type Clear-Site-Data'], [FAITS_CSD, 'fait Clear-Site-Data'],
  [FAITS_SOURCE_MAP, 'fait carte de source']]) {
  for (const texte of Object.values(table)) exigerTraduction(quoi, texte);
}
/* Les signaux de la 5.4 : chaque phrase de chaque table a son anglais. */
{
  const { FAITS_DATE } = await import('../ui/lib/date-http.js');
  const { FAITS_CYCLE } = await import('../ui/lib/cycle-vie.js');
  const { FAITS_DEBIT, UNITES_DEBIT } = await import('../ui/lib/limites-debit.js');
  const { FAITS_LIENS } = await import('../ui/lib/liens-http.js');
  const { FAITS_ALTSVC } = await import('../ui/lib/alt-svc.js');
  const { FAITS_CACHE_STATUS, RAISONS_FWD } = await import('../ui/lib/cache-status.js');
  const { FAITS_PRIORITE } = await import('../ui/lib/priorite-http.js');
  const { FAITS_PROXY_STATUS } = await import('../ui/lib/proxy-status.js');
  const { ERREURS_PROXY: REF_PROXY_X, PARAMETRES_PROXY } = await import('../ui/lib/ref-proxy-status.js');
  for (const [table, quoi] of [[FAITS_DATE, 'fait de date HTTP'], [FAITS_CYCLE, 'fait Deprecation / Sunset'],
    [FAITS_DEBIT, 'fait de limite de debit'], [UNITES_DEBIT, 'unite de quota'], [FAITS_LIENS, 'fait Link'],
    [FAITS_ALTSVC, 'fait Alt-Svc'], [FAITS_CACHE_STATUS, 'fait Cache-Status'], [RAISONS_FWD, 'raison fwd'],
    [FAITS_PRIORITE, 'fait Priority'], [FAITS_PROXY_STATUS, 'fait Proxy-Status'],
    [Object.fromEntries(PARAMETRES_PROXY.map(p => [p.cle, p.sens])), 'parametre Proxy-Status'],
    [Object.fromEntries(REF_PROXY_X.flatMap(e => e.extras.map(x => [e.nom + x.cle, x.sens]))), 'parametre propre a une erreur de mandataire'],
    [Object.fromEntries(REF_PROXY_X.filter(e => e.statutRegle).map(e => [e.nom, e.statutRegle])), 'regle de statut d une erreur de mandataire']]) {
    for (const texte of Object.values(table)) exigerTraduction(quoi, texte);
  }
}
/* Les colonnes du tableau : libelle et bulle passent par t() depuis la table,
   ou la lecture des appels ne les voit pas. */
const { COLUMNS: COLONNES_TABLE } = await import('../ui/lib/columns.js');
for (const colonne of Object.values(COLONNES_TABLE)) {
  exigerTraduction('libelle de colonne', colonne.label);
  if (colonne.title) exigerTraduction('titre de colonne', colonne.title);
}

/* Les lectures de securite produisent des gabarits traduits a l affichage :
   les faits OAuth et SAML, les limites de la CSP deduite, les raisons d une
   empreinte non verifiee, et chaque phrase des protections. */
const { FAITS_OAUTH } = await import('../ui/lib/oauth.js');
const { FAITS_SAML } = await import('../ui/lib/saml.js');
const { LIMITES_CSP } = await import('../ui/lib/csp-observee.js');
const { RAISONS: RAISONS_EMPREINTE } = await import('../background/capture/empreintes.js');
/* 4.6 : signatures de messages HTTP, WebAuthn, DNS par HTTPS. Les messages
   d erreur que messagesDnsDe rend eux-memes passent aussi par la traduction. */
const { FAITS_SIGNATURE, ERREURS_BASE } = await import('../ui/lib/signatures-http.js');
const { FAITS_WEBAUTHN, DRAPEAUX } = await import('../ui/lib/webauthn.js');
const { FAITS_DNS } = await import('../ui/lib/dns-message.js');
for (const [quoi, table] of [['fait OAuth', FAITS_OAUTH], ['fait SAML', FAITS_SAML],
  ['limite de la CSP deduite', LIMITES_CSP], ['raison d empreinte', RAISONS_EMPREINTE],
  ['fait de signature HTTP', FAITS_SIGNATURE], ['base de signature impossible', ERREURS_BASE],
  ['fait WebAuthn', FAITS_WEBAUTHN], ['drapeau WebAuthn', Object.fromEntries(DRAPEAUX.map(d => [d[1], d[2]]))],
  ['fait DNS', FAITS_DNS],
  ['erreur DNS du trafic', ['octets du corps envoye non conserves',
    'corps binaire non conserve (reglage « corps binaires »)', 'parametre dns= : base64url illisible']]]) {
  for (const gabarit of Object.values(table)) exigerTraduction(quoi, gabarit);
}
{
  /* protections.js ecrit ses phrases en ligne : toute chaine de plusieurs
     mots y est un texte affiche. */
  const source = fs.readFileSync(path.join(racine, 'ui/lib/protections.js'), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of source.matchAll(/'((?:[^'\\]|\\.)*)'/g)) {
    const texte = desechapper(m[1]);
    if (/\s/.test(texte) && /[a-z]{3}/i.test(texte)) exigerTraduction('protection', texte);
  }
}

/* Les tables d etiquettes passees a allRows(objet, { cle: 'Libelle' }) : allRows
   les traduit par kv(label), donc par une variable. La session TLS et la sonde
   de page ont ainsi affiche quarante-trois libelles en francais dans
   l interface anglaise sans qu aucun controle ne le voie. */
for (const rel of ['ui/console/detail-more.js', 'ui/console/detail-parts.js']) {
  const source = fs.readFileSync(path.join(racine, rel), 'utf8');
  let i = 0;
  while ((i = source.indexOf('allRows(', i)) >= 0) {
    const debut = source.indexOf('{', i);
    if (debut < 0 || source.slice(i, debut).includes(')')) { i += 8; continue; }
    let profondeur = 0;
    let j = debut;
    for (; j < source.length; j++) {
      if (source[j] === '{') profondeur++;
      if (source[j] === '}' && --profondeur === 0) break;
    }
    for (const m of source.slice(debut, j + 1).matchAll(/:\s*'((?:[^'\\]|\\.)*)'/g)) {
      exigerTraduction('etiquette allRows (' + rel + ')', desechapper(m[1]));
    }
    i = j;
  }
}

/* Les actions de la palette de commandes vivent dans une table de console.js,
   qui a besoin d un DOM pour s importer. On lit donc sa source : les cles
   `libelle` et `groupe` n apparaissent que dans ce registre. */
const sourceConsoleJs = fs.readFileSync(path.join(racine, 'ui/console.js'), 'utf8');
for (const m of sourceConsoleJs.matchAll(/(?:libelle|groupe):\s*'((?:[^'\\]|\\.)*)'/g)) {
  exigerTraduction('action de la palette', desechapper(m[1]));
}

for (const [texte, ou] of donneesSansEntree) {
  verifier('la chaine de donnees ' + JSON.stringify(texte.slice(0, 60)) + ' a une traduction',
    false, ou);
}
egal('aucune chaine de donnees sans traduction anglaise', donneesSansEntree.size, 0);
verifier('les tables de donnees verifiees ne sont pas vides',
  GROUPS.length > 5 && PROFILES.length > 2 && TRANSFORMATIONS.length > 100,
  GROUPS.length + ' sections, ' + PROFILES.length + ' profils, ' +
  TRANSFORMATIONS.length + ' transformations');

/* « Observation discrete » promet « aucun contenu conserve » : il laissait
   pourtant passer les messages SSE, contenu compris. Chaque capture de
   contenu doit y etre eteinte — les trames des workers et les datagrammes
   WebTransport suivent l interrupteur des trames WebSocket. */
{
  const discret = PROFILES.find(p => p[0] === 'Observation discrete');
  for (const cle of ['captureRequestBodies', 'captureResponseBodies', 'captureBinaryBodies',
    'captureWebSocketFrames', 'captureSse', 'captureWebRtc']) {
    egal('« Observation discrete » eteint ' + cle, discret && discret[2][cle], false);
  }

  /* « Maximum » disait « tout capturer » et laissait trois couches comme il
     les trouvait. Il les allume toutes, sauf deux choix qu il annonce : le
     proxy (une permission) et les trames des workers (un effet sur la page). */
  const maximum = PROFILES.find(p => p[0] === 'Maximum');
  const couches = GROUPS.find(g => g.title === 'Couches de capture').fields.map(f => f[0]);
  verifier('les couches de capture sont lues dans les reglages', couches.length > 10, couches.length + ' couches');
  for (const cle of couches) {
    if (['captureProxy', 'captureWorkerFrames'].includes(cle)) {
      verifier('« Maximum » laisse ' + cle + ' a votre choix', !(cle in maximum[2]));
    } else {
      egal('« Maximum » allume ' + cle, maximum[2][cle], true);
    }
  }
  for (const cle of Object.keys(maximum[2]).filter(k => /^max/.test(k))) {
    egal('« Maximum » ne plafonne rien : ' + cle, maximum[2][cle], 0);
  }
}

/* ------------ 8 bis. Les tables de reference, en anglais aussi ------------ */
/* Le panneau de reference appelle bien `t` sur chaque description, mais rien
   ne verifiait que le dictionnaire les avait. Il lui en manquait 250 : les
   alertes TLS, les erreurs HTTP/3 et QUIC, les types DNS et leurs codes de
   reponse s affichaient entierement en francais dans une interface reglee sur
   l anglais, comme les cent en-tetes et les trente et une methodes ajoutes
   pour couvrir les registres de l IANA.

   Le controle porte sur les phrases — ce qu une table explique — et non sur
   les noms du protocole : « PROTOCOL_ERROR », « AAAA » ou « PostgreSQL »
   s ecrivent pareil partout, et les traduire les rendrait introuvables. */
const { STATUTS: REF_STATUTS, METHODES: REF_METHODES } = await import('../ui/lib/ref-http.js');
const { ENTETES: REF_ENTETES } = await import('../ui/lib/ref-entetes.js');
const { TYPES_MEDIA: REF_MEDIA } = await import('../ui/lib/ref-mime.js');
const { PORTS: REF_PORTS } = await import('../ui/lib/ref-ports.js');
const { SUITES_TLS: REF_TLS, FERMETURES_WS: REF_WS, ERREURS_H2: REF_H2,
        ERREURS_FIREFOX: REF_FF } = await import('../ui/lib/ref-reseau.js');
const { ALERTES_TLS: REF_ALERTES, ERREURS_H3: REF_H3, ERREURS_QUIC: REF_QUIC,
        TYPES_DNS: REF_DNS, RCODES_DNS: REF_RCODES } = await import('../ui/lib/ref-protocoles.js');
const { RELATIONS_LIENS: REF_LIENS } = await import('../ui/lib/ref-liens.js');
const { ERREURS_PROXY: REF_PROXY } = await import('../ui/lib/ref-proxy-status.js');

const TABLES_DE_REFERENCE = [
  ['codes de statut', REF_STATUTS, ['sens']],
  ['methodes', REF_METHODES, ['sens']],
  ['en-tetes', REF_ENTETES, ['description', 'sens']],
  ['types de media', REF_MEDIA, ['description']],
  ['ports', REF_PORTS, ['note']],
  ['suites TLS', REF_TLS, ['authentification', 'solidite']],
  ['fermetures WebSocket', REF_WS, ['nom', 'sens']],
  ['erreurs HTTP/2', REF_H2, ['sens']],
  ['erreurs reseau', REF_FF, ['sens']],
  ['alertes TLS', REF_ALERTES, ['sens']],
  ['erreurs HTTP/3', REF_H3, ['sens']],
  ['erreurs QUIC', REF_QUIC, ['sens']],
  ['types DNS', REF_DNS, ['sens']],
  ['codes de reponse DNS', REF_RCODES, ['sens']],
  ['relations de liens', REF_LIENS, ['sens']],
  ['erreurs de mandataire', REF_PROXY, ['sens']]
];

let lignesDeReference = 0;
const refSansTraduction = [];
for (const [quoi, table, champs] of TABLES_DE_REFERENCE) {
  verifier('la table « ' + quoi + ' » n est pas vide', table.length > 0);
  lignesDeReference += table.length;
  for (const ligne of table) {
    for (const champ of champs) {
      const texte = ligne[champ];
      if (typeof texte !== 'string' || !texte.trim()) continue;
      if (EN[texte] === undefined) refSansTraduction.push(quoi + ' : ' + texte.slice(0, 70));
    }
  }
}
for (const manque of refSansTraduction.slice(0, 20)) {
  verifier('la phrase de reference a une traduction anglaise', false, manque);
}
egal('les tables de reference sont traduites entierement',
  refSansTraduction.length, 0);
verifier('les tables de reference comptent plus de six cents lignes',
  lignesDeReference > 600, lignesDeReference + ' lignes');

/* ------------- 8 ter. La palette atteint vraiment la reference ------------ */
/* Ctrl+K propose desormais chaque ligne de reference. Encore faut-il que la
   ligne proposee mene a la bonne reponse : la palette passe une famille et un
   mot cherche au panneau, qui doit retrouver l entree. Ce test ouvre les sept
   cents entrees une a une et regarde ce qui s affiche. */
const { entreesReference, panneauReference } = await import('../ui/console/tools-reference.js');
const entrees = entreesReference();

egal('la palette propose autant d entrees que les tables en comptent',
  entrees.length, lignesDeReference);
egal('chaque entree porte un libelle', entrees.filter(e => !e.libelle).length, 0);
egal('chaque entree porte un mot a chercher',
  entrees.filter(e => !String(e.question || '').trim()).length, 0);

function texteDe(noeud) {
  if (!noeud) return '';
  let out = String(noeud.textContent || '');
  for (const enfant of noeud.children || []) out += ' ' + texteDe(enfant);
  return out;
}

const muettes = [];
for (const entree of entrees) {
  const rendu = panneauReference('', { familleRef: entree.famille, questionRef: entree.question },
    () => {});
  if (!texteDe(rendu).includes(String(entree.question))) {
    muettes.push(entree.famille + ' / ' + entree.libelle);
  }
}
for (const muette of muettes.slice(0, 10)) {
  verifier('l entree de palette ouvre bien sa ligne', false, muette);
}
egal('chaque entree de palette retrouve sa ligne dans le panneau', muettes.length, 0);

/* ------------ 8 quater. « Tout » : chercher sans savoir ou -------------- */
/* La palette repond a celui qui connait le nom. « Tout » repond a celui qui
   ne sait pas dans quelle table regarder — et c est lui qui a le plus besoin
   d une reference. */
function texteRendu(famille, question) {
  return texteDe(panneauReference('', { familleRef: famille, questionRef: question },
    () => {}));
}

verifier('« Tout » sans question annonce les 691 lignes',
  texteRendu('tout', '').includes(String(lignesDeReference)),
  'le total n apparait pas');

const CHERCHES = [
  ['429', '429  Too Many Requests', 'un code de statut'],
  ['propfind', 'PROPFIND', 'une methode'],
  ['cache-status', 'Cache-Status', 'un en-tete'],
  ['1011', '1011', 'une fermeture WebSocket'],
  ['NXDOMAIN', 'NXDomain', 'un code de reponse DNS']
];
for (const [question, attendu, quoi] of CHERCHES) {
  verifier('« Tout » trouve ' + quoi + ' avec « ' + question + ' »',
    texteRendu('tout', question).includes(attendu), 'absent du rendu');
}

/* Chercher par le sens, pas seulement par le nom : « ocsp » n apparait dans
   aucun nom d alerte TLS, seulement dans la phrase qui l explique. */
verifier('« Tout » cherche aussi dans les explications',
  texteRendu('tout', 'ocsp').includes('bad_certificate_status_response'),
  'la recherche ne porte que sur les noms');

verifier('« Tout » le dit quand rien ne correspond',
  texteRendu('tout', 'zzzzzzzz').includes('Aucune'), 'pas de message');

/* Elle ne doit pas s enumerer elle-meme, sinon la palette proposerait les
   691 entrees une seconde fois. */
egal('« Tout » n ajoute aucune entree a la palette',
  entrees.filter(e => e.famille === 'tout').length, 0);

/* Le poids doit laisser les vues devant : « cookies » ouvre la vue, pas
   l en-tete du meme nom. Le classement lui-meme se teste dans avance. */
const { filtrer: filtrerPalette } = await import('../ui/lib/palette.js');
const registreExemple = [
  { id: 'vue:cookies', libelle: 'Cookies', groupe: 'Vues' },
  ...entrees.map(e => ({ id: 'ref:' + e.question, libelle: e.libelle, groupe: e.groupe, poids: 15 }))
];
egal('la vue passe devant l en-tete du meme nom',
  filtrerPalette(registreExemple, 'cookie')[0].commande.id, 'vue:cookies');
verifier('un en-tete que rien ne concurrence sort en tete',
  filtrerPalette(registreExemple, 'cache-status')[0].commande.libelle === 'Cache-Status');

/* ------------------ 9. Les chiffres annonces par le README ---------------- */
/* Le README avancait 144 modules quand il y en avait 153, et 101 modules
   d interface pour 113. Aucun de ces chiffres n etait faux le jour ou il a
   ete ecrit : ils ont derive en silence. On les recompte donc ici. */
const readme = fs.readFileSync(path.join(racine, 'README.md'), 'utf8');

/* Le meme chiffre apparait souvent deux fois dans le README — une fois dans
   le tableau d accroche, une fois dans la description de l outil. Ne lire que
   le premier laissait le second deriver sans que rien ne le signale : on les
   releve donc tous, et ils doivent tous dire la meme chose. */
function chiffresAnnonces(motif) {
  const trouves = [...readme.matchAll(motif)].map(m => Number(m[1]));
  return trouves.length ? trouves : null;
}

function compterJs(depuis) {
  let n = 0;
  const parcourir = dir => {
    for (const nom of fs.readdirSync(dir)) {
      if (HORS_PROJET.has(nom)) continue;
      const p = path.join(dir, nom);
      if (fs.statSync(p).isDirectory()) parcourir(p);
      else if (nom.endsWith('.js')) n++;
    }
  };
  parcourir(depuis);
  return n;
}

const { GENERATOR_LABELS } = await import('../background/export/codegen.js');
const { newRecord } = await import('../background/core/store.js');
const sourceConsole = fs.readFileSync(path.join(racine, 'ui/console.js'), 'utf8');
const blocVues = sourceConsole.slice(sourceConsole.indexOf('const VIEWS = {'));
const { FAMILLES } = await import('../ui/console/tools.js');
/* Le README annoncait « nine test suites » quand il y en avait douze, et 161
   fichiers requis pour 219 : ils se recomptent dans build.ps1. */
const sourceBuild = fs.readFileSync(path.join(racine, 'build.ps1'), 'utf8');
const debutRequis = sourceBuild.indexOf('$required = @(');
const fichiersRequis = (sourceBuild.slice(debutRequis, sourceBuild.indexOf('\n)', debutRequis)).match(/^  '/gm) || []).length;
const suitesDuBuild = (sourceBuild.match(/fichier = 'tests\/[a-z0-9-]+\.test\.mjs'/g) || []).length;
const nombreDeVues = (blocVues.match(/^  [a-z]+:\s*\{/gm) || []).length;

const ANNONCES = [
  ['modules JavaScript', /([0-9]+) JavaScript modules/g, compterJs(racine)],
  ['modules d interface', /([0-9]+) interface modules/g, compterJs(path.join(racine, 'ui'))],
  ['transformations', /([0-9]+) transformations/g, TRANSFORMATIONS.length],
  ['generateurs de code', /([0-9]+) code generators/g, GENERATOR_LABELS.length],
  ['champs d un enregistrement', /([0-9]+) fields/g, Object.keys(newRecord()).length],
  ['vues', /([0-9]+) views/g, nombreDeVues],
  /* « 23 tools » est reste ecrit apres l arrivee du vingt-quatrieme : rien
     ne le recomptait. */
  ['outils de la boite', /([0-9]+) tools/g, FAMILLES.flatMap(([, outils]) => outils).length],
  ['fichiers requis', /([0-9]+) required files/g, fichiersRequis],
  ['suites de tests', /([0-9]+) test suites/g, suitesDuBuild],
  /* Les tables de reference : le README annoncait encore 62 statuts et
     9 methodes quand elles en comptaient 63 et 40. */
  ['codes de statut', /([0-9]+) status(?:es| codes)/g, REF_STATUTS.length],
  ['methodes', /([0-9]+) methods/g, REF_METHODES.length],
  ['en-tetes', /([0-9]+) headers/g, REF_ENTETES.length],
  ['types de media', /([0-9]+) media types/g, REF_MEDIA.length],
  ['ports', /([0-9]+) ports/g, REF_PORTS.length],
  ['suites TLS', /([0-9]+) TLS cipher suites/g, REF_TLS.length],
  /* Le total que la palette propose : il se recompte, il ne se recopie pas. */
  ['lignes de reference', /([0-9]+) reference lines/g, lignesDeReference],
  ['reglages', /([0-9]+) settings/g, GROUPS.flatMap(g => g.fields).length],
  /* Le nombre de tables s ecrivait en toutes lettres (« Fourteen ») et
     n etait verifie par rien : il est desormais en chiffres, et compte. */
  ['tables de reference', /([0-9]+) reference tables/g, new Set(entrees.map(e => e.famille)).size],
  ['relations de liens', /([0-9]+) link relations/g, REF_LIENS.length],
  ['erreurs de mandataire', /([0-9]+) proxy error types/g, REF_PROXY.length]
];

/* Chaque fait que l analyseur peut constater est decrit dans la section 10,
   avec son marqueur : les deux faits GraphQL de la 5.0 n y etaient pas. */
{
  const section10 = readme.slice(readme.indexOf('## 10. '), readme.indexOf('## 11. '));
  const sourceFaits = fs.readFileSync(path.join(racine, 'background/core/analyzer-faits.js'), 'utf8');
  const marqueurs = [...new Set([...sourceFaits.matchAll(/tags\.add\((?:[^)]*\? )?'([a-z-]+)'(?: : '([a-z-]+)')?\)/g)]
    .flatMap(m => [m[1], m[2]]).filter(Boolean))].filter(m => m !== 'graphql');
  verifier('les marqueurs des faits sont lus', marqueurs.length >= 5, marqueurs.join(', '));
  for (const m of marqueurs) {
    verifier('la section 10 du README decrit le fait marque « ' + m + ' »', section10.includes('`' + m + '`'));
  }
}

/* Chaque critere de recherche est documente dans la section 9 du README. */
{
  const { fieldHelp } = await import('../ui/lib/filters.js');
  const section9 = readme.slice(readme.indexOf('## 9. Search'), readme.indexOf('## 10. '));
  const criteres = fieldHelp();
  verifier('les criteres de recherche sont lus', criteres.length > 40, criteres.length + ' criteres');
  for (const c of criteres) {
    verifier('le README documente le critere « ' + c.name + ': »', section9.includes('`' + c.name + ':'));
  }
}

/* L arborescence du README detaille quatre dossiers du noyau fichier par
   fichier : trois modules y manquaient, ajoutes apres elle. */
for (const dossier of ['background/core', 'background/capture', 'background/ingest', 'background/rules']) {
  for (const nom of fs.readdirSync(path.join(racine, dossier)).filter(n => n.endsWith('.js'))) {
    verifier('l arborescence du README cite ' + dossier + '/' + nom, readme.includes('── ' + nom + ' '));
  }
}

/* La section des reglages decrivait quatre profils dont trois n existaient
   pas (« Full », « Discreet », « Security ») et neuf groupes pour dix. Elle
   doit nommer chaque groupe avec son nombre de reglages, et chaque profil,
   comme l interface anglaise les nomme. */
for (const groupe of GROUPS) {
  const titre = EN[groupe.title] || groupe.title;
  verifier('le README decrit le groupe de reglages « ' + titre + ' »',
    readme.includes('**' + titre + '** (' + groupe.fields.length + ')'));
}
for (const [nom] of PROFILES) {
  verifier('le README decrit le profil « ' + (EN[nom] || nom) + ' »', readme.includes('| **' + (EN[nom] || nom) + '** |'));
}

for (const [quoi, motif, reel] of ANNONCES) {
  const annonces = chiffresAnnonces(motif);
  verifier('le README annonce le bon nombre de ' + quoi,
    annonces !== null && annonces.every(n => n === reel),
    annonces === null ? 'aucun chiffre trouve dans le README'
                      : 'README ' + annonces.join(' et ') + ', reel ' + reel);
}

/* Chaque suite du dossier tests tourne partout : dans npm test (donc en
   integration continue) comme dans build.ps1. Une suite ajoutee a l un et
   oubliee dans l autre ne verifierait rien la ou elle manque. */
{
  const paquet = JSON.parse(fs.readFileSync(path.join(racine, 'package.json'), 'utf8'));
  const suites = fs.readdirSync(path.join(racine, 'tests')).filter(n => n.endsWith('.test.mjs'));
  const absentes = suites.filter(n => !paquet.scripts.test.includes('node tests/' + n)
    || !sourceBuild.includes("fichier = 'tests/" + n + "'"));
  verifier('npm test et build.ps1 lancent chaque suite du dossier tests', !absentes.length && suitesDuBuild === suites.length,
    absentes.join(', ') || suitesDuBuild + ' dans build.ps1, ' + suites.length + ' sur le disque');
  const contribuer = fs.readFileSync(path.join(racine, 'CONTRIBUTING.md'), 'utf8');
  const annoncees = [...contribuer.matchAll(/([0-9]+) suites/g)].map(m => Number(m[1]));
  /* Le formulaire de bug guide quelqu un qui n a que l interface sous les yeux :
     il envoyait lire la version dans les Reglages, ou elle n est pas, et cliquer
     sur un bouton « Export » qui ne s appelle pas ainsi. */
  const formulaire = fs.readFileSync(path.join(racine, '.github', 'ISSUE_TEMPLATE', 'bug_report.yml'), 'utf8');
  const oublies = ['Systeme', 'Journal interne', 'Exporter le journal', 'Etat du systeme', 'Mode simple', 'Aide']
    .map(cle => EN[cle]).filter(libelle => !libelle || !formulaire.includes(libelle));
  verifier('CONTRIBUTING annonce le bon nombre de suites, et le formulaire de bug cite les vrais libelles de l interface',
    annoncees.length >= 1 && annoncees.every(n => n === suites.length) && !oublies.length,
    'CONTRIBUTING ' + annoncees.join(' et ') + ', reel ' + suites.length + ', absents du formulaire : ' + oublies.join(', '));
}

/* Le nombre d onglets de la boite a outils s ecrit en toutes lettres dans
   l aide et le tutoriel, dans les deux langues : « vingt et un onglets » est
   reste ecrit alors qu il y en avait vingt-quatre. */
{
  const DIZAINE = { fr: ['vingt', 'trente', 'quarante', 'cinquante'], en: ['twenty', 'thirty', 'forty', 'fifty'] };
  const UNITES = {
    fr: ['', ' et un', '-deux', '-trois', '-quatre', '-cinq', '-six', '-sept', '-huit', '-neuf'],
    en: ['', '-one', '-two', '-three', '-four', '-five', '-six', '-seven', '-eight', '-nine']
  };
  const enLettres = (n, langue) => DIZAINE[langue][Math.floor(n / 10) - 2] + UNITES[langue][n % 10];
  const outils = FAMILLES.flatMap(([, liste]) => liste).length;
  const sources = [['ui/console/help.js', /, ([a-z -]+?) onglets qui le regardent/g, 'fr'],
    ['ui/console/content-fr.js', /, ([a-z -]+?) onglets qui le regardent/g, 'fr'],
    ['ui/console/content-en.js', /, ([a-z-]+) tabs looking at it/g, 'en']];
  const lus = [];
  for (const [fichier, motif, langue] of sources) {
    for (const m of fs.readFileSync(path.join(racine, fichier), 'utf8').matchAll(motif)) lus.push([fichier, m[1], enLettres(outils, langue)]);
  }
  verifier('l aide et le tutoriel donnent le bon nombre d onglets de la boite a outils',
    lus.length === 4 && lus.every(([, lu, attendu]) => lu === attendu),
    lus.map(([f, lu, attendu]) => f + ' : « ' + lu + ' » pour « ' + attendu + ' »').join(' ; '));
}

/* Les autres nombres de l aide et du tutoriel : « 138 transformations »,
   « Thirty-three headers », « Five templates » et « Twenty-one families »
   sont restes ecrits apres que le code eut change, faute d etre recomptes. */
{
  const { ENTETES_ANALYSABLES } = await import('../ui/lib/entetes-analyse.js');
  const { PRESETS } = await import('../ui/console/rules.js');
  const MOTS = {
    fr: ['zero', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze',
      'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'],
    en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
      'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
  };
  const DIZAINES = { fr: ['vingt', 'trente', 'quarante', 'cinquante'], en: ['twenty', 'thirty', 'forty', 'fifty'] };
  const enLettres = (n, langue) => {
    if (n < 20) return MOTS[langue][n];
    const unite = n % 10;
    const dizaine = DIZAINES[langue][Math.floor(n / 10) - 2];
    if (!unite) return dizaine;
    return dizaine + (langue === 'fr' && unite === 1 ? ' et un' : '-' + MOTS[langue][unite]);
  };
  const outils = FAMILLES.flatMap(([, liste]) => liste).length;
  /* Un nombre ecrit en toutes lettres, et rien d autre : « Vingt-six »,
     « vingt et un », « Thirty-four ». */
  const N = '([A-Za-z]+(?:-[a-z]+)*(?: et un)?)';
  const motif = suite => new RegExp(N + ' ' + suite, 'g');
  const ANNONCES_AIDE = [
    ['transformations', 'fr', /([0-9]+) transformations/g, String(TRANSFORMATIONS.length)],
    ['transformations', 'en', /([0-9]+) transformations/g, String(TRANSFORMATIONS.length)],
    ['en-tetes decoupes', 'fr', motif('entetes decoupes en detail'), enLettres(ENTETES_ANALYSABLES.length, 'fr')],
    ['en-tetes decoupes', 'en', motif('headers broken down in detail'), enLettres(ENTETES_ANALYSABLES.length, 'en')],
    ['modeles de regles', 'fr', motif('modeles sont fournis'), enLettres(PRESETS.length, 'fr')],
    ['modeles de regles', 'en', motif('templates are provided'), enLettres(PRESETS.length, 'en')],
    ['outils de la vue', 'fr', motif('outils en [a-z]+ familles'), enLettres(outils, 'fr')],
    ['outils de la vue', 'en', motif('tools in [a-z]+ families'), enLettres(outils, 'en')],
    ['familles de la vue', 'fr', /outils en ([a-z]+) familles/g, enLettres(FAMILLES.length, 'fr')],
    ['familles de la vue', 'en', /tools in ([a-z]+) families/g, enLettres(FAMILLES.length, 'en')]
  ];
  const FICHIERS_AIDE = { fr: ['ui/console/help.js', 'ui/console/content-fr.js'], en: ['ui/console/content-en.js'] };
  for (const [quoi, langue, motifAide, attendu] of ANNONCES_AIDE) {
    const lus = FICHIERS_AIDE[langue].flatMap(f => [...fs.readFileSync(path.join(racine, f), 'utf8').matchAll(motifAide)]
      .map(m => [f, m[1].toLowerCase()]));
    verifier('l aide [' + langue + '] annonce le bon nombre de ' + quoi,
      lus.length > 0 && lus.every(([, lu]) => lu === attendu),
      (lus.length ? lus.map(([f, lu]) => f + ' : « ' + lu + ' »').join(' ; ') : 'aucune mention') + ' pour « ' + attendu + ' »');
  }
}

/* « ~48,700 lines » : un ordre de grandeur, que rien ne recomptait — il
   avait deja derive de plus de cinq cents lignes. Juste a un pour cent pres. */
{
  let lignes = 0;
  const parcourir = dir => {
    for (const nom of fs.readdirSync(dir)) {
      if (HORS_PROJET.has(nom)) continue;
      const p = path.join(dir, nom);
      if (fs.statSync(p).isDirectory()) parcourir(p);
      else if (nom.endsWith('.js')) lignes += fs.readFileSync(p, 'utf8').split('\n').length - 1;
    }
  };
  parcourir(racine);
  const annonce = /~([0-9,]+) lines/.exec(readme);
  const chiffre = annonce ? Number(annonce[1].replace(/,/g, '')) : NaN;
  verifier('le README annonce le nombre de lignes a un pour cent pres',
    Math.abs(chiffre - lignes) / lignes < 0.01, 'README ' + (annonce ? annonce[1] : 'aucun') + ', reel ' + lignes);
}

/* Le nombre total d assertions apparait cinq fois dans le README : le badge,
   l accroche, l arborescence, le tableau des suites et la commande a lancer.
   Aucun test ne peut le calculer — les suites tournent dans des processus
   separes — mais rien n empeche de verifier qu elles disent toutes la meme
   chose. C est exactement ce qui avait derive : un chiffre mis a jour, quatre
   laisses derriere. */
const totauxAnnonces = [...readme.matchAll(/Assertions-([0-9]+)|([0-9]+) assertions/g)]
  .map(m => Number(m[1] || m[2]));
verifier('le README annonce partout le meme nombre d assertions',
  totauxAnnonces.length >= 4 && new Set(totauxAnnonces).size === 1,
  totauxAnnonces.join(', '));

/* La page d accueil (docs/index.html) dit les memes chiffres que le code, et
   tient sa promesse : rien n y vient de personne d autre, et elle n execute
   rien. Un chiffre ecrit a la main y mentirait comme ailleurs. */
{
  const site = fs.readFileSync(path.join(racine, 'docs', 'index.html'), 'utf8');
  const compte = nom => ((new RegExp('data-compte="' + nom + '">([0-9,]+)<').exec(site) || [])[1] || '').replace(/,/g, '');
  /* La fiche AMO se colle telle quelle, dans deux langues : chacun de ses
     chiffres vient du code, et ses captures sont des fichiers du depot. */
  const fiche = fs.readFileSync(path.join(racine, 'docs', 'amo-listing.md'), 'utf8');
  const chiffresDeLaFiche = motif => [...new Set([...fiche.matchAll(motif)].map(m => m[1]))].join(' ');
  const outils = String(FAMILLES.flatMap(([, liste]) => liste).length);
  const transformations = String(TRANSFORMATIONS.length);
  egal('le site et la fiche AMO annoncent le bon nombre d outils et de formats',
    compte('outils') + ' ' + chiffresDeLaFiche(/\b(\d+) (?:tools|outils)\b/g) + ' ' + chiffresDeLaFiche(/\b(\d+) formats\b/g),
    outils + ' ' + outils + ' ' + GENERATOR_LABELS.length);
  egal('le site et la fiche AMO annoncent le bon nombre de transformations',
    compte('transformations') + ' ' + chiffresDeLaFiche(/\b(\d+) (?:local )?transformations\b/g), transformations + ' ' + transformations);
  egal('le site annonce le bon nombre d assertions', compte('assertions'), String(totauxAnnonces[0]));
  const { PRESETS } = await import('../ui/console/rules.js');
  verifier('le site et la fiche AMO annoncent le bon nombre de modeles de regles',
    PRESETS.length === 12 && site.includes('Twelve ready-made templates') && fiche.includes('Twelve ready-made rules') && fiche.includes('Douze règles toutes prêtes'), String(PRESETS.length));
  const fichiers = [...site.matchAll(/\b(?:src|poster)="([^"]+)"/g), ...site.matchAll(/<link rel="(?:stylesheet|icon)" href="([^"]+)"/g)].map(m => m[1]);
  const captures = [...fiche.matchAll(/`docs\/(images\/console-[a-z]+\.png)`/g)].map(m => m[1]);
  verifier('le site et la fiche AMO referencent leurs images', fichiers.length >= 8 && captures.length >= 6, fichiers.length + ' fichiers, ' + captures.length + ' captures');
  egal('le site ne charge rien de personne d autre', fichiers.filter(f => /^(https?:)?\/\//.test(f)).join(' '), '');
  egal('chaque fichier du site et de la fiche AMO existe', [...fichiers, ...captures].filter(f => !fs.existsSync(path.join(racine, 'docs', f))).join(' '), '');
  verifier('sa politique de securite le garantit', site.includes("default-src 'none'"));
  egal('le site n execute aucun script', [...site.matchAll(/<script\b([^>]*)>/g)].filter(m => !m[1].includes('application/ld+json')).length, 0);
  verifier('son icone est celle de l extension',
    fs.readFileSync(path.join(racine, 'docs', 'images', 'icon.svg'), 'utf8') === fs.readFileSync(path.join(racine, 'icons', 'icon.svg'), 'utf8'));
}

/* ============ Aucun texte affiche n echappe a la traduction =============== */
/* Deux formes echappaient a tous les controles precedents, qui ne lisent que
   les appels a t(), tp(), kv(), sec() et button() :

     - un texte ecrit directement dans un element : el('button', {…}, 'Envoyer'),
       ou { title: '…' }, { placeholder: '…' }, { text: '…' } ;
     - une phrase construite par morceaux : toast(n + ' requetes reanalysees').
       Aucune cle du dictionnaire ne peut correspondre a une phrase coupee.

   La 4.6 en a trouve plus de soixante-dix, toutes affichees en francais dans
   l interface anglaise. On lit ici chaque appel en suivant ses parentheses,
   ses chaines et ses commentaires. */
/* L expression sans ses appels a t() et tp() : ce qui reste est ecrit en dur. */
function horsTraduction(expr) {
  let sortie = '';
  for (let i = 0; i < expr.length; i++) {
    const c = expr[i];
    if (c === '"' || c === "'" || c === '`') { const f = finDeChaine(expr, i); sortie += expr.slice(i, f + 1); i = f; continue; }
    const appel = /^\b(t|tp)\(/.exec(expr.slice(i));
    if (appel && !/[\w.]/.test(expr[i - 1] || '')) { i = finDeGroupe(expr, i + appel[1].length); continue; }
    sortie += c;
  }
  return sortie;
}
const litterauxDe = expr => [...expr.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map(m => desechapper(m[1]));
const phrase = texte => /[a-z]{3}/i.test(texte) && !SANS_TRADUCTION.has(texte.trim());
/* Valeurs neutres, identiques dans les deux langues : un nom de format, deux
   exemples de syntaxe (JSONPath, selecteur CSS et XPath). */
const NEUTRES = new Set(['ISO', '$.data[0].id', 'a[href], //a/@href']);
const enDur = [];
for (const rel of fichiersJs(path.join(racine, 'ui'))) {
  if (/\/dict-en|\/content-(fr|en)\.js$|\/i18n\.js$/.test(rel)) continue;
  const s = fs.readFileSync(path.join(racine, rel), 'utf8');
  const ligne = i => rel + ':' + s.slice(0, i).split('\n').length;
  for (const m of s.matchAll(/\bel\(/g)) {
    if (/[\w.]/.test(s[m.index - 1] || '')) continue;
    const args = argumentsDe(s, m.index + 2);
    const enfant = /^'((?:[^'\\]|\\.)*)'$/.exec(args[2] || '');
    if (enfant && phrase(desechapper(enfant[1])) && !NEUTRES.has(desechapper(enfant[1]))) enDur.push(ligne(m.index) + ' ' + enfant[0]);
    if ((args[1] || '').startsWith('{')) {
      for (const x of args[1].matchAll(/\b(?:text|title|placeholder):\s*'((?:[^'\\]|\\.)*)'\s*[,}\n]/g)) {
        const texte = desechapper(x[1]);
        if (phrase(texte) && !NEUTRES.has(texte)) enDur.push(ligne(m.index) + ' ' + x[0].trim());
      }
    }
  }
  /* Phrases par morceaux : un « + » hors des chaines, et un litteral de
     plusieurs mots hors de t() et tp(). */
  const morceaux = expr => {
    const reste = horsTraduction(expr || '');
    const sansChaines = reste.replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`/g, '""');
    return /\+/.test(sansChaines) && litterauxDe(reste).some(l => /\s/.test(l.trim()) && phrase(l));
  };
  for (const [fonction, rang] of [['toast', 0], ['copy', 1], ['sec', 1], ['vide', 1], ['kv', 1]]) {
    for (const m of s.matchAll(new RegExp('\\b' + fonction + '\\(', 'g'))) {
      if (/[\w.]/.test(s[m.index - 1] || '')) continue;
      const arg = argumentsDe(s, m.index + fonction.length)[rang];
      if (morceaux(arg)) enDur.push(ligne(m.index) + ' ' + fonction + '(… ' + arg.replace(/\s+/g, ' ').slice(0, 70) + ')');
    }
  }
  for (const m of s.matchAll(/\btext:\s*/g)) {
    let k = m.index + m[0].length;
    for (let n = 0; k < s.length; k++) {
      const c = s[k];
      if (c === '"' || c === "'" || c === '`') { k = finDeChaine(s, k); continue; }
      if ('([{'.includes(c)) n++;
      else if (')]}'.includes(c)) { if (n === 0) break; n--; }
      else if (c === ',' && n === 0) break;
    }
    const arg = s.slice(m.index + m[0].length, k);
    if (morceaux(arg)) enDur.push(ligne(m.index) + ' text: ' + arg.replace(/\s+/g, ' ').slice(0, 70));
  }
}
for (const reste of enDur.slice(0, 20)) verifier('texte affiche passe par la traduction', false, reste);
egal('aucun texte affiche ecrit en dur ni construit par morceaux', enDur.length, 0);

/* ===================== Les messages d erreur se traduisent ================= */
/* Un decodeur qui refuse une entree dit pourquoi, et ce message s affiche.
   Un message fixe doit avoir son entree ; un message qui porte une valeur
   (« caractere invalide dans le base32 : @ ») doit avoir son modele, que
   te() reconnait. Les deux s affichaient en francais dans l interface
   anglaise jusqu a la 4.6. */
{
  const { MODELES_ERREURS } = await import('../ui/lib/dict-en-erreurs.js');
  const { te, setLang } = await import('../ui/lib/i18n.js');
  const prefixes = Object.keys(MODELES_ERREURS).map(m => m.slice(0, m.indexOf('{')));
  const sansTraduction = [];
  for (const rel of fichiersJs(path.join(racine, 'ui'))) {
    if (/\/dict-en/.test(rel)) continue;
    const s = fs.readFileSync(path.join(racine, rel), 'utf8');
    for (const m of s.matchAll(/(?:new (?:Syntax|Type|Range)?Error|\berreur)\(\s*'((?:[^'\\]|\\.)*)'\s*(\+?)/g)) {
      const texte = desechapper(m[1]);
      if (!/[a-z]{3}/i.test(texte)) continue;
      if (m[2]) {
        if (!prefixes.some(p => p && (texte.startsWith(p) || p.startsWith(texte)))) sansTraduction.push(rel + ' : ' + texte + '…');
      } else if (EN[texte] === undefined) sansTraduction.push(rel + ' : ' + texte);
    }
  }
  for (const reste of sansTraduction.slice(0, 20)) verifier('le message d erreur se traduit', false, reste);
  egal('aucun message d erreur sans traduction', sansTraduction.length, 0);

  setLang('en');
  try {
    egal('te : message fixe', te(new Error('message DNS tronque')), 'truncated DNS message');
    egal('te : message a valeur', te('caractere invalide dans le base32 : 9'), 'invalid character in the base32: 9');
    egal('te : valeur au milieu', te('chiffre « 9 » impossible en base 8'), 'digit “9” impossible in base 8');
    egal('te : trou traduit a son tour', te('chiffre attendu (position 3 : « ab »)'), 'digit expected (position 3: “ab”)');
    egal('te : deux niveaux', te('longueur de chaine invalide : « x » (octet 4 : « s:x: »)'),
      'invalid string length: “x” (byte 4: “s:x:”)');
    egal('te : message inconnu rendu tel quel', te('Unexpected token < in JSON'), 'Unexpected token < in JSON');
  } finally { setLang('fr'); }
  egal('te : en francais, le message ne change pas', te('message DNS tronque'), 'message DNS tronque');
}

/* Les raccourcis clavier : une seule liste, lue par la fenetre « ? » et par
   l aide. Recopiee a la main, elle avait diverge (dix-sept, treize, dix
   lignes), et la fenetre s affichait en francais dans l interface anglaise :
   ses textes ne passaient par aucun t(). */
{
  const { RACCOURCIS } = await import('../ui/console/raccourcis.js');
  /* Une touche universelle (« Ctrl+K », « P », « ? ») n a rien a traduire ;
     « Echap », « Maj+clic » ou « 1 a 9 » si. */
  const universelle = touche => touche.split('+').every(m => m.length === 1 || ['Ctrl', 'Alt', 'Shift'].includes(m));
  for (const [touche, effet] of RACCOURCIS) {
    exigerTraduction('raccourci clavier', effet);
    if (!universelle(touche)) exigerTraduction('touche', touche);
  }
  egal('chaque touche n apparait qu une fois', new Set(RACCOURCIS.map(([k]) => k)).size, RACCOURCIS.length);

  /* Les touches du manifeste sont celles que la liste annonce. */
  const duManifeste = Object.values(manifest.commands || {}).map(c => c.suggested_key && c.suggested_key.default);
  for (const touche of duManifeste) {
    verifier('raccourci du manifeste present dans la liste : ' + touche, RACCOURCIS.some(([k]) => k === touche));
  }
  /* L aide dit « les quatre derniers fonctionnent dans tout Firefox » : ce
     sont donc les raccourcis du manifeste, et eux seuls, qui ferment la liste. */
  egal('les raccourcis du manifeste ferment la liste',
    RACCOURCIS.slice(-duManifeste.length).map(([k]) => k).sort().join(' '), [...duManifeste].sort().join(' '));
  egal('le manifeste declare quatre raccourcis, comme l aide l annonce', duManifeste.length, 4);

  /* Aucune liste recopiee ne doit revenir dans les sources. */
  for (const rel of ['ui/console.js', 'ui/console/help.js', 'ui/console/content-en.js']) {
    const source = fs.readFileSync(path.join(racine, rel), 'utf8');
    verifier('pas de table de raccourcis recopiee dans ' + rel, !/\['Ctrl\+Shift\+U',/.test(source));
  }
}

/* « Si un reglage est ajoute, il a un effet reel dans le code », dit le
   gabarit de pull request. Rien ne le verifiait : « Suivre le flux par
   defaut » etait enregistre et lu par personne, et « Proposer le tutoriel a
   l installation » ne pouvait rien faire — avant l installation, aucun
   reglage n existe. Chaque champ doit donc etre lu ailleurs que dans sa
   declaration, sa valeur par defaut ou sa traduction. */
{
  const sources = [];
  const parcourir = dir => {
    for (const nom of fs.readdirSync(dir)) {
      const p = path.join(dir, nom);
      if (fs.statSync(p).isDirectory()) { parcourir(p); continue; }
      if (!nom.endsWith('.js') || nom === 'settings-groups.js' || /^dict-en/.test(nom)) continue;
      let texte = fs.readFileSync(p, 'utf8');
      /* Dans config.js, seules les valeurs par defaut sont ecartees : ses
         methodes (allowUrl, pageOptions…) sont de vrais lecteurs. */
      if (relatif(p) === 'background/core/config.js') {
        const debut = texte.indexOf('export const DEFAULTS');
        texte = texte.slice(0, debut) + texte.slice(texte.indexOf('});', debut) + 3);
      }
      sources.push(texte);
    }
  };
  parcourir(path.join(racine, 'ui'));
  parcourir(path.join(racine, 'background'));
  let champs = 0;
  for (const champ of GROUPS.flatMap(g => g.fields)) {
    champs++;
    const lecture = new RegExp('(\\.|\'|")' + champ[0] + '\\b');
    verifier('le reglage « ' + champ[0] + ' » est lu par le code', sources.some(s => lecture.test(s)));
  }
  verifier('les reglages ont ete passes en revue', champs > 50, champs + ' champs');
}

/* L aide existe en deux langues, ecrites chacune a la main. L anglaise
   n avait pas la section « Langue et confort », ni la ligne sur la largeur
   des colonnes : la meme forme, section par section, est exigee. */
{
  const { SECTIONS } = await import('../ui/console/help.js');
  const { HELP_SECTIONS, LESSONS: LECONS_EN } = await import('../ui/console/content-en.js');
  const { LESSONS: LECONS_FR } = await import('../ui/console/content-fr.js');
  const forme = s => [(s.p || []).length, (s.ul || []).length, (s.table || []).length, !!s.raccourcis].join('/');
  egal('l aide a autant de sections dans les deux langues', HELP_SECTIONS.length, SECTIONS.length);
  for (let i = 0; i < Math.max(SECTIONS.length, HELP_SECTIONS.length); i++) {
    const fr = SECTIONS[i] || {};
    const en = HELP_SECTIONS[i] || {};
    egal('meme forme pour la section « ' + fr.h + ' »', forme(en), forme(fr));
  }
  /* Le mode simple garde les vues sans la marque « advanced » : la phrase qui
     les nomme oubliait la boite a outils, ajoutee apres elle. */
  const vuesSimples = [...sourceConsole.matchAll(/^\s{2}\w+:\s*\{ label: '([^']+)'(.*)$/gm)]
    .filter(m => !/advanced: true|hidden: true/.test(m[2])).map(m => m[1]);
  verifier('les vues du mode simple sont lues dans console.js', vuesSimples.length >= 5, vuesSimples.join(', '));
  const champSimple = GROUPS.flatMap(g => g.fields).find(f => f[0] === 'simpleMode');
  const leconFr = JSON.stringify(LECONS_FR.find(l => l.id === 'regler').body);
  for (const vue of vuesSimples) {
    verifier('le reglage « Mode simple » nomme la vue ' + vue, champSimple[3].includes(vue));
    verifier('le tutoriel nomme la vue ' + vue + ' du mode simple', leconFr.includes(vue));
  }
  const corps = l => (l.body || []).map(b => b.p ? 'p' : 'ul' + (b.ul || []).length).join(',');
  egal('le tutoriel a autant de lecons dans les deux langues', Object.keys(LECONS_EN).length, LECONS_FR.length);
  for (const lecon of LECONS_FR) {
    const en = LECONS_EN[lecon.id];
    verifier('la lecon « ' + lecon.id + ' » existe en anglais', !!en);
    if (en) egal('meme forme pour la lecon « ' + lecon.id + ' »', corps(en), corps(lecon));
  }
}

bilan('Chargement de l interface');
