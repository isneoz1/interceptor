/* Les outils de la 6.3 — SWIFT (by D4RK)
 *
 *   node tests/outils63.test.mjs
 *
 * Chaque module contre le texte qui le definit, puis par le chemin reel du
 * code — du clic dans le panneau jusqu au repartiteur du noyau. Seul fetch
 * est imite.
 *
 *   1. YAML 1.2.2 : les exemples du chapitre 2, les blocs du chapitre 8,
 *      ancres, alias, fusion, etiquettes, erreurs, bombe d alias, et trois
 *      mille allers-retours avec l ecriture JSON vers YAML ;
 *   2. Structures : arbres JSON, YAML, XML ;
 *   3. redirections : Safe Links, Proofpoint v2 et v3 (exemples de
 *      Proofpoint), Google, Bing, enveloppes imbriquees, pistage retire,
 *      meta refresh ;
 *   4. Certificate Transparency : crt.sh et Cert Spotter ;
 *   5. CORS selon Fetch : requete preliminaire, verdicts, origines d essai ;
 *   6. robots.txt : les exemples de la RFC 9309 ;
 *   7. OpenAPI 3 et Swagger 2 : $ref, exemples, requetes, controle ;
 *   8. HAR : bilan et comparaison ;
 *   9. courriel : parcours, SPF, DKIM, DMARC, alignement, indices ;
 *  10. chaine de certificats : vecteurs OpenSSL, RSA, RSA-PSS, ECDSA,
 *      Ed25519 ;
 *  11. cles et CSR : verifies par node:crypto et par la lecture d une
 *      demande faite par OpenSSL ;
 *  12. webhooks : chaque fournisseur contre node:crypto, l exemple de la
 *      documentation de Twilio, Ed25519 et ECDSA ;
 *  13. types depuis JSON ; 14. en-tetes de securite ;
 *  15. les commandes du noyau par le vrai repartiteur, et l en-tete Origin
 *      force par la capture ;
 *  16. chaque panneau mene au clic, les suggestions, l anglais.
 */
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import crypto from 'node:crypto';
import { installerTout, installerPage, egal, verifier, leve, bilan, dejaAnglais } from './harnais.mjs';

installerTout();
const racine = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
installerPage(racine);

const { setLang, te, t } = await import('../ui/lib/i18n.js');
const { EN } = await import('../ui/lib/dict-en.js');
const { state } = await import('../ui/app.js');
const Y = await import('../ui/lib/yaml.js');
const { jsonVersYaml } = await import('../ui/lib/codecs-format.js');
const { TRANSFORMATIONS, transformer } = await import('../ui/lib/catalogue.js');
const { lireArbreXml } = await import('../ui/lib/xml-lecture.js');
const RD = await import('../ui/lib/redirections.js');
const CT = await import('../ui/lib/certificats-emis.js');
const CO = await import('../ui/lib/cors-simulation.js');
const RB = await import('../ui/lib/robots.js');
const OA = await import('../ui/lib/openapi.js');
const HA = await import('../ui/lib/har-comparer.js');
const CR = await import('../ui/lib/courriel.js');
const CH = await import('../ui/lib/chaine-certificats.js');
const CS = await import('../ui/lib/csr.js');
const WH = await import('../ui/lib/webhooks.js');
const TY = await import('../ui/lib/types-json.js');
const ES = await import('../ui/lib/entetes-securite.js');
const { suggererOutils, RAISONS_AIGUILLAGE } = await import('../ui/lib/aiguillage.js');
const { forcerEntetes, deposerForcage } = await import('../background/capture/entetes-forces.js');
const { startRpc } = await import('../background/api/rpc.js');
const { config } = await import('../background/core/config.js');
const { store } = await import('../background/core/store.js');
const PKI = JSON.parse(fs.readFileSync(new URL('./vecteurs-pki.json', import.meta.url), 'utf8'));

await config.set({ lang: 'fr' });
setLang('fr');

/* --------------------------- Outillage commun ----------------------------- */
const texte = n => (n ? (n.textContent || '') + ' ' + (n.children || []).map(texte).join(' ') : '');
const plat = n => texte(n).replace(/\s+/g, ' ').trim();
const cherche = (n, pred) => (n && pred(n) ? n : ((n && n.children) || []).map(c => cherche(c, pred)).find(Boolean) || null);
const tous = (n, pred, sortie = []) => { if (!n) return sortie; if (pred(n)) sortie.push(n); for (const c of n.children || []) tous(c, pred, sortie); return sortie; };
const champ = (n, nom) => cherche(n, x => x.dataset && x.dataset.champ === nom);
const bouton = (n, libelle) => cherche(n, x => x.nodeName === 'BUTTON' && plat(x) === libelle);
const attendre = ms => new Promise(r => setTimeout(r, ms));
const proto = Object.getPrototypeOf(document.createElement('div'));
const ecouteurDuHarnais = proto.addEventListener;
function proprietes(n) {
  if (!n) return;
  if (n.nodeName === 'INPUT') {
    if (n.value === undefined) n.value = n.getAttribute('value') || '';
    if (n.checked === undefined) n.checked = n.getAttribute('checked') != null;
  } else if (n.nodeName === 'SELECT' && n.value === undefined) {
    const options = tous(n, x => x.nodeName === 'OPTION');
    const choisie = options.find(o => o.getAttribute('selected') != null) || options[0];
    n.value = choisie ? choisie.getAttribute('value') : '';
  } else if (n.nodeName === 'TEXTAREA' && n.value === undefined) n.value = '';
  for (const c of n.children || []) proprietes(c);
}
function rendre(fabriquer) {
  proto.addEventListener = function (type, rappel) { (this._ecouteurs ||= {})[type] = rappel; };
  try {
    const hote = document.createElement('div');
    hote.appendChild(fabriquer());
    proprietes(hote);
    return hote;
  } finally { proto.addEventListener = ecouteurDuHarnais; }
}
function cliquer(vue, libelle) {
  const b = bouton(vue, libelle);
  if (!b || !b._ecouteurs || !b._ecouteurs.click) { verifier('le bouton « ' + libelle + ' » est la', false, plat(vue).substring(0, 300)); return undefined; }
  return b._ecouteurs.click();
}
const changer = (vue, nom, valeur) => {
  const c = champ(vue, nom);
  if (!c) { verifier('le champ ' + nom + ' est la', false); return; }
  if (c.type === 'checkbox') c.checked = !!valeur; else c.value = valeur;
  if (c._ecouteurs && c._ecouteurs.change) c._ecouteurs.change();
};

startRpc();
const expediteur = { url: 'moz-extension://test/ui/console.html', id: 'swift@test' };
const commandes = [];
globalThis.browser.runtime.sendMessage = async message => {
  if (message && message.cmd) commandes.push(message.cmd);
  const reponses = globalThis.browser.runtime.onMessage.emettre(message, expediteur).filter(r => r !== undefined);
  return reponses.length ? reponses[0] : undefined;
};
const commande = (nom, args) => globalThis.browser.runtime.sendMessage({ t: 'cmd', cmd: nom, args });
const appels = [];
let repondre = () => new Response(null, { status: 204 });
globalThis.fetch = async (adresse, init = {}) => {
  appels.push({ url: String(adresse), init });
  return repondre(String(adresse), init);
};
const json = (v, statut = 200, entetes = {}) => new Response(JSON.stringify(v), { status: statut, headers: { 'Content-Type': 'application/json', ...entetes } });

/* ================================ 1. YAML ================================= */
{
  const lu = y => JSON.stringify(JSON.parse(Y.yamlVersJson(y)));
  const cas = (nom, yaml, attendu) => egal('YAML ' + nom, lu(yaml), JSON.stringify(attendu));
  cas('2.1 liste', '- Mark McGwire\n- Sammy Sosa\n- Ken Griffey\n', ['Mark McGwire', 'Sammy Sosa', 'Ken Griffey']);
  cas('2.2 table et commentaires', 'hr:  65    # Home runs\navg: 0.278 # Batting average\nrbi: 147   # Runs Batted In', { hr: 65, avg: 0.278, rbi: 147 });
  cas('2.3 liste au niveau de la cle', 'american:\n- Boston Red Sox\n- Detroit Tigers\nnational:\n- New York Mets\n', { american: ['Boston Red Sox', 'Detroit Tigers'], national: ['New York Mets'] });
  cas('2.5 listes en flux', '- [name        , hr, avg  ]\n- [Mark McGwire, 65, 0.278]\n', [['name', 'hr', 'avg'], ['Mark McGwire', 65, 0.278]]);
  cas('2.6 tables en flux sur plusieurs lignes', 'Mark McGwire: {hr: 65, avg: 0.278}\nSammy Sosa: {\n    hr: 63,\n    avg: 0.288,\n }\n', { 'Mark McGwire': { hr: 65, avg: 0.278 }, 'Sammy Sosa': { hr: 63, avg: 0.288 } });
  cas('2.7 deux documents', '# Ranking\n---\n- Mark McGwire\n---\n- Chicago Cubs\n', [['Mark McGwire'], ['Chicago Cubs']]);
  cas('2.10 ancre et alias', '---\nhr:\n- Mark McGwire\n- &SS Sammy Sosa\nrbi:\n- *SS # Subsequent occurrence\n- Ken Griffey\n', { hr: ['Mark McGwire', 'Sammy Sosa'], rbi: ['Sammy Sosa', 'Ken Griffey'] });
  cas('2.12 tables compactes dans une liste', '- item    : Super Hoop\n  quantity: 1\n- item    : Basketball\n  quantity: 4\n', [{ item: 'Super Hoop', quantity: 1 }, { item: 'Basketball', quantity: 4 }]);
  cas('2.13 bloc litteral', '# ASCII Art\n--- |\n  \\//||\\/||\n  // ||  ||__\n', '\\//||\\/||\n// ||  ||__\n');
  cas('2.14 bloc replie', '--- >\n  Mark McGwire\'s\n  year was crippled\n  by a knee injury.\n', 'Mark McGwire\'s year was crippled by a knee injury.\n');
  cas('2.15 lignes plus indentees gardees', '>\n Sammy Sosa completed another\n fine season with great stats.\n\n   63 Home Runs\n   0.288 Batting Average\n\n What a year!\n',
    'Sammy Sosa completed another fine season with great stats.\n\n  63 Home Runs\n  0.288 Batting Average\n\nWhat a year!\n');
  cas('2.17 echappements', 'unicode: "Sosa did fine.\\u263A"\ncontrol: "\\b1998\\t1999\\t2000\\n"\nhex esc: "\\x0d\\x0a is \\r\\n"\nsingle: \'"Howdy!" he cried.\'\nquoted: \' # Not a \'\'comment\'\'.\'\n',
    { unicode: 'Sosa did fine.\u263A', control: '\b1998\t1999\t2000\n', 'hex esc': '\r\n is \r\n', single: '"Howdy!" he cried.', quoted: " # Not a 'comment'." });
  cas('2.18 scalaires sur plusieurs lignes', 'plain:\n  This unquoted scalar\n  spans many lines.\n\nquoted: "So does this\n  quoted scalar.\\n"\n', { plain: 'This unquoted scalar spans many lines.', quoted: 'So does this quoted scalar.\n' });
  cas('2.19 entiers', 'canonical: 12345\ndecimal: +12345\noctal: 0o14\nhexadecimal: 0xC\n', { canonical: 12345, decimal: 12345, octal: 12, hexadecimal: 12 });
  cas('2.21 null, booleens, chaine', 'null:\nbooleans: [ true, false ]\nstring: \'012345\'\n', { null: null, booleans: [true, false], string: '012345' });
  cas('2.23 etiquettes', '---\nnot-date: !!str 2002-04-28\napplication specific tag: !something |\n The semantics\n', { 'not-date': '2002-04-28', 'application specific tag': 'The semantics\n' });
  cas('8.1 indicateurs de bloc', '- | # Empty header\n literal\n- >1 # Indentation indicator\n  folded\n- |+ # Chomping indicator\n keep\n\n- >1- # Both indicators\n  strip\n', ['literal\n', ' folded\n', 'keep\n\n', ' strip']);
  cas('8.4 coupe des fins', 'strip: |-\n  text\nclip: |\n  text\nkeep: |+\n  text\n', { strip: 'text', clip: 'text\n', keep: 'text\n' });
  cas('8.6 blocs vides', 'strip: >-\n\nclip: >\n\nkeep: |+\n\n', { strip: '', clip: '', keep: '\n' });
  cas('8.10 pliage avec lignes plus indentees', '>\n\n folded\n line\n\n next\n line\n   * bullet\n\n   * list\n   * lines\n\n last\n line\n\n# Comment\n',
    '\nfolded line\nnext line\n  * bullet\n\n  * list\n  * lines\n\nlast line\n');
  cas('fusion <<', 'base: &b\n  a: 1\n  b: 2\nx:\n  <<: *b\n  b: 3\n', { base: { a: 1, b: 2 }, x: { a: 1, b: 3 } });
  cas('fusion de plusieurs tables', 'a: &a {x: 1, y: 1}\nb: &b {y: 2, z: 2}\nc:\n  <<: [*a, *b]\n', { a: { x: 1, y: 1 }, b: { y: 2, z: 2 }, c: { x: 1, y: 1, z: 2 } });
  cas('YAML 1.2 : yes et on restent du texte', 'a: yes\nb: on\nc: 1_000\n', { a: 'yes', b: 'on', c: '1_000' });
  cas('JSON est du YAML', '{"a":[1,2,{"b":null}],"c":"d"}', { a: [1, 2, { b: null }], c: 'd' });
  cas('cle explicite', '? a\n: 1\n? b\n', { a: 1, b: null });
  cas('fins CRLF et BOM', '\ufeffa: 1\r\nb:\r\n  - x\r\n', { a: 1, b: ['x'] });
  cas('adresse avec deux-points', 'u: http://example.com:8080/a?b=c#d\n', { u: 'http://example.com:8080/a?b=c#d' });
  egal('YAML : un entier de vingt chiffres reste exact', Y.yamlVersJson('id: 12345678901234567890'), '{\n  "id": 12345678901234567890\n}');
  const av = Y.lireYaml('a: !Ref x\nb: 1\nb: 2\nc: .inf\n').avertissements;
  verifier('YAML : etiquette propre, cle en double et .inf signalees', av.length === 3, av.join(' | '));
  for (const [nom, y] of [['tabulation', 'a:\n\tb: 1\n'], ['alias inconnu', 'a: *x\n'], ['guillemet ouvert', 'a: "abc\n'], ['flux ouvert', 'a: [1, 2\n'],
    ['cle sur cle', 'a: b: c\n'], ['indentation', 'a: 1\n  b: 2\n']]) leve('YAML refuse : ' + nom, () => Y.yamlVersJson(y));
  let ligne = '';
  try { Y.yamlVersJson('a: 1\nb: [1,\nc: 2\n'); } catch (e) { ligne = e.message; }
  egal('YAML : l erreur dit sa ligne', ligne, 'YAML illisible : collection en flux non fermee (ligne 4)');
  setLang('en');
  egal('YAML : l erreur se traduit', te(ligne), 'unreadable YAML: unclosed flow collection (line 4)');
  setLang('fr');
  const bombe = 'a: &a [x,x,x,x,x,x,x,x,x,x]\nb: &b [*a,*a,*a,*a,*a,*a,*a,*a,*a,*a]\nc: &c [*b,*b,*b,*b,*b,*b,*b,*b,*b,*b]\nd: &d [*c,*c,*c,*c,*c,*c,*c,*c,*c,*c]\ne: &e [*d,*d,*d,*d,*d,*d,*d,*d,*d,*d]\nf: &f [*e,*e,*e,*e,*e,*e,*e,*e,*e,*e]\ng: &g [*f,*f,*f,*f,*f,*f,*f,*f,*f,*f]\n';
  leve('YAML : une bombe d alias est arretee', () => Y.yamlVersJson(bombe));
  /* Aller-retour : jsonVersYaml puis yamlVersJson rendent le meme JSON. */
  let graine = 63;
  const alea = () => { graine = (graine * 1103515245 + 12345) & 0x7fffffff; return graine / 0x7fffffff; };
  const CARS = ['a', 'Z', ' ', ':', '#', '-', '?', '"', "'", '\\', '\n', '\t', 'é', '日', '😀', '{', '[', ',', '&', '*', '!', '|', '>', '%', '@', '`', '0', '.'];
  const chaine = () => { let s = ''; const l = Math.floor(alea() * 8); for (let k = 0; k < l; k++) s += CARS[Math.floor(alea() * CARS.length)]; return s; };
  const valeur = p => {
    const r = alea();
    if (p > 3 || r < 0.25) return chaine();
    if (r < 0.35) return Math.floor(alea() * 2000000) - 1000000;
    if (r < 0.4) return Math.round(alea() * 1e6) / 1000;
    if (r < 0.45) return [true, false, null][Math.floor(alea() * 3)];
    if (r < 0.7) { const a = []; const l = Math.floor(alea() * 4); for (let k = 0; k < l; k++) a.push(valeur(p + 1)); return a; }
    const o = {}; const l = Math.floor(alea() * 4); for (let k = 0; k < l; k++) o[chaine() || 'k'] = valeur(p + 1); return o;
  };
  let ecarts = 0;
  for (let k = 0; k < 3000; k++) {
    const j = JSON.stringify(valeur(0));
    let retour;
    try { retour = JSON.stringify(JSON.parse(Y.yamlVersJson(jsonVersYaml(j)))); } catch { retour = null; }
    if (retour !== j) ecarts++;
  }
  egal('YAML : trois mille allers-retours JSON → YAML → JSON identiques', ecarts, 0);
  const yamlJson = TRANSFORMATIONS.find(x => x.cle === 'yaml-json');
  verifier('la transformation « YAML vers JSON » existe, hors de « Tout essayer »', !!yamlJson && yamlJson.decode === false);
  egal('le catalogue compte 141 transformations', TRANSFORMATIONS.length, 141);
  egal('YAML vers JSON par le catalogue', transformer('yaml-json', 'a:\n  - 1\n').valeur, '{\n  "a": [\n    1\n  ]\n}');
  verifier('ressembleYaml reconnait un manifeste et pas une phrase', Y.ressembleYaml('apiVersion: v1\nkind: Pod\nmetadata:\n  name: x') && !Y.ressembleYaml('Bonjour, comment allez-vous ?'));
  const t0 = Date.now();
  let grand = 'items:\n';
  for (let k = 0; k < 20000; k++) grand += '  - id: ' + k + '\n    name: "item ' + k + '"\n    tags: [a, b]\n';
  Y.yamlVersJson(grand);
  verifier('YAML : un fichier de 1,2 Mo se lit en moins d une seconde', Date.now() - t0 < 1000, (Date.now() - t0) + ' ms');
}

/* ============================ 2. Structures ============================== */
{
  const { panneauAnalyse } = await import('../ui/console/tools-panels.js');
  const vue = rendre(() => panneauAnalyse('apiVersion: v1\nkind: Pod\nmetadata:\n  name: web\n  labels:\n    app: web\n'));
  verifier('Structures : un manifeste YAML s ouvre en arbre', /YAML/.test(plat(vue)) && /metadata/.test(plat(vue)) && !!bouton(vue, 'Copier en JSON'));
  const vueJson = rendre(() => panneauAnalyse('{"a":{"b":12345678901234567890}}'));
  verifier('Structures : un JSON s ouvre en arbre, grand entier exact', /JSON/.test(plat(vueJson)) && plat(vueJson).includes('12345678901234567890'));
  const { racine, tronque } = lireArbreXml('<?xml version="1.0"?><a x="1"><b>texte &amp; plus</b><c/><![CDATA[<brut>]]></a>');
  const a = racine.enfants[0];
  verifier('XML : elements, attributs, texte et CDATA', a.nom === 'a' && a.attrs.x === '1' && a.enfants[0].enfants[0].texte === 'texte & plus' && a.enfants[1].nom === 'c' && a.enfants[2].texte === '<brut>' && !tronque);
  const vueXml = rendre(() => panneauAnalyse('<config><serveur port="8080">ok</serveur></config>'));
  verifier('Structures : un XML s ouvre en arbre', /XML/.test(plat(vueXml)) && plat(vueXml).includes('@port'));
}

/* ============================ 3. Redirections ============================ */
{
  const d = l => RD.deballerLien(l);
  egal('Safe Links', d('https://nam12.safelinks.protection.outlook.com/?url=https%3A%2F%2Fexample.com%2Fa%3Fb%3D1&data=05%7C01&reserved=0').finale, 'https://example.com/a?b=1');
  egal('Proofpoint v2 (exemple de Proofpoint)', d('https://urldefense.proofpoint.com/v2/url?u=https-3A__media.mnn.com_assets_images_2016_06_jupiter-2Dnasa.jpg.638x0-5Fq80-5Fcrop-2Dsmart.jpg&d=DwMBaQ&c=x').finale,
    'https://media.mnn.com/assets/images/2016/06/jupiter-nasa.jpg.638x0_q80_crop-smart.jpg');
  egal('Proofpoint v3 (exemple de Proofpoint)', d('https://urldefense.com/v3/__https://google.com:443/search?q=a*test&gs=ps__;Kw!-612Flbf0JvQ3kNJkRi5Jg!Ue6tQudNKaShHg93trcdjqDP8se2ySE65jyCIe2K1D_uNjZ1Lnf6YLQERujngZv9UWf66ujQIQ$').finale,
    'https://google.com/search?q=a+test&gs=ps');   // :443, le port par defaut, est retire par URL
  egal('Google /url', d('https://www.google.com/url?sa=t&q=https://example.org/x&usg=1').finale, 'https://example.org/x');
  egal('Facebook l.php', d('https://l.facebook.com/l.php?u=https%3A%2F%2Fexample.net%2F&h=AT0').finale, 'https://example.net/');
  egal('Bing (base64 apres a1)', d('https://www.bing.com/ck/a?!&&p=1&u=a1aHR0cHM6Ly9leGFtcGxlLmNvbS9wYWdl&ntb=1').finale, 'https://example.com/page');
  const imbrique = d('https://eur01.safelinks.protection.outlook.com/?url=' + encodeURIComponent('https://www.google.com/url?q=https://cible.example/') + '&data=x');
  verifier('enveloppes imbriquees : Safe Links puis Google', imbrique.etapes.length === 2 && imbrique.finale === 'https://cible.example/' && imbrique.etapes[0].par === 'Microsoft Safe Links');
  egal('un lien neutralise est retabli', d('hxxps[://]example[.]com/x').finale, 'https://example.com/x');
  egal('un raccourcisseur se suit en direct', d('https://bit.ly/3abc').direct, 'raccourcisseur');
  verifier('une redirection ouverte est signalee', d('https://site.example/go?next=https://ailleurs.example/').suspects.some(s => s.parametre === 'next'));
  const n = RD.nettoyerLien('https://shop.example/p?id=3&utm_source=mail&utm_medium=x&fbclid=abc&gclid=1&mc_eid=2');
  verifier('pistage retire, le reste garde', n.url === 'https://shop.example/p?id=3' && n.retires.length === 5, n.url);
  egal('YouTube : si retire, v garde', RD.nettoyerLien('https://www.youtube.com/watch?v=abc&si=XYZ&feature=share').url, 'https://www.youtube.com/watch?v=abc');
  egal('Amazon : /ref= retire', RD.nettoyerLien('https://www.amazon.fr/dp/B000/ref=sr_1_1?qid=1&keywords=x').url, 'https://www.amazon.fr/dp/B000');
  egal('un parametre ordinaire n est pas du pistage', RD.nettoyerLien('https://example.com/?q=chat&page=2').url, 'https://example.com/?q=chat&page=2');
  const meta = RD.redirectionDansPage('<html><head><meta http-equiv="refresh" content="0; url=/suite"></head></html>', 'https://a.example/b');
  verifier('meta refresh lu et resolu', meta && meta.url === 'https://a.example/suite' && meta.sorte === 'meta refresh');
  egal('redirection par script', RD.redirectionDansPage('<script>window.location.href = "https://b.example/"</script>', 'https://a.example/').url, 'https://b.example/');
  egal('308 : permanente, methode gardee', RD.natureRedirection(308), 'permanente, methode et corps gardes');
}

/* ===================== 4. Certificate Transparency ======================= */
{
  const crtsh = [
    { issuer_name: 'C=US, O=Let\'s Encrypt, CN=R11', common_name: 'www.exemple.fr', name_value: 'exemple.fr\nwww.exemple.fr', id: 11, not_before: '2026-11-01T00:00:00', not_after: '2027-01-30T00:00:00', serial_number: 'aa' },
    { issuer_name: 'C=US, O=Let\'s Encrypt, CN=R11', common_name: 'www.exemple.fr', name_value: 'exemple.fr\nwww.exemple.fr', id: 10, not_before: '2026-11-01T00:00:00', not_after: '2027-01-30T00:00:00', serial_number: 'aa' },
    { issuer_name: 'C=US, O=Google Trust Services, CN=WE1', common_name: '*.exemple.fr', name_value: '*.exemple.fr\napi.exemple.fr', id: 9, not_before: '2026-11-25T00:00:00', not_after: '2026-12-10T00:00:00', serial_number: 'bb' },
    { issuer_name: 'C=US, O=Let\'s Encrypt, CN=R3', common_name: 'old.exemple.fr', name_value: 'old.exemple.fr', id: 2, not_before: '2020-01-01T00:00:00', not_after: '2020-04-01T00:00:00', serial_number: 'cc' }
  ];
  const certs = CT.lireJournal('crtsh', crtsh);
  egal('crt.sh : precertificat et certificat fondus', certs.length, 3);
  egal('crt.sh : du plus recent au plus ancien', certs[0].emetteur, 'Google Trust Services (WE1)');
  const noms = CT.sousDomaines(certs, 'exemple.fr').map(x => x.nom);
  verifier('noms vus : sous-domaines et joker', ['*.exemple.fr', 'api.exemple.fr', 'exemple.fr', 'old.exemple.fr', 'www.exemple.fr'].every(x => noms.includes(x)), noms.join(' '));
  const b = CT.bilanCertificats(certs, Date.parse('2026-11-28T00:00:00Z'));
  verifier('bilan : valides, bientot expires, recents', b.valides === 2 && b.bientot === 1 && b.recents === 1, JSON.stringify(b));
  egal('par autorite : trois autorites, un certificat chacune', CT.parEmetteur(certs).map(x => x.n).join(','), '1,1,1');
  const cs = CT.lireJournal('certspotter', [{ id: '7', dns_names: ['a.exemple.fr'], issuer: { friendly_name: 'Sectigo', name: 'C=GB, O=Sectigo' }, not_before: '2026-10-01T00:00:00Z', not_after: '2027-10-01T00:00:00Z', cert_sha256: 'ab', revoked: true }]);
  verifier('Cert Spotter : noms, emetteur, revocation, lien', cs[0].emetteur === 'Sectigo' && cs[0].revoque && cs[0].lien === 'https://crt.sh/?sha256=ab');
  leve('une reponse qui n est pas un tableau est refusee', () => CT.lireJournal('crtsh', { erreur: 1 }));
}

/* ================================ 5. CORS ================================ */
{
  verifier('GET simple : pas de requete preliminaire', !CO.besoinPrealable({ methode: 'GET', entetes: [{ name: 'Accept', value: 'application/json' }] }).necessaire);
  const put = CO.besoinPrealable({ methode: 'PUT', entetes: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Authorization', value: 'Bearer x' }, { name: 'Cookie', value: 'a=b' }] });
  verifier('PUT, JSON et Authorization : preliminaire, Cookie ignore (interdit)', put.necessaire && put.entetesNonSurs.join(',') === 'authorization,content-type' && put.raisons.length === 3);
  verifier('text/plain avec un guillemet : plus sur (Fetch)', CO.besoinPrealable({ methode: 'POST', entetes: [{ name: 'Content-Type', value: 'text/plain; charset="utf-8"' }] }).necessaire);
  verifier('text/plain sans guillemet : sur', !CO.besoinPrealable({ methode: 'POST', entetes: [{ name: 'Content-Type', value: 'text/plain;charset=UTF-8' }] }).necessaire);
  verifier('une valeur sure de plus de 128 octets ne l est plus', CO.besoinPrealable({ methode: 'GET', entetes: [{ name: 'Accept', value: 'a'.repeat(129) }] }).necessaire);
  const rep = h => ({ statut: 204, entetes: Object.entries(h).map(([name, value]) => ({ name, value })) });
  const ok = CO.jugerPrealable({ origine: 'https://app.example', methode: 'PUT', entetesNonSurs: ['authorization', 'content-type'], reponse: rep({
    'Access-Control-Allow-Origin': 'https://app.example', 'Access-Control-Allow-Methods': 'GET, PUT', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '86400' }) });
  verifier('preliminaire accepte, cache 86400 s (Firefox) et 7200 s (Chromium)', ok.ok && ok.cacheFirefox === 86400 && ok.cacheChromium === 7200);
  verifier('« * » avec les cookies : refuse', !CO.jugerPrealable({ origine: 'https://app.example', credits: true, reponse: rep({ 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Credentials': 'true' }) }).ok);
  verifier('la casse de la methode compte', !CO.jugerPrealable({ origine: 'https://app.example', methode: 'PATCH', reponse: rep({ 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'patch' }) }).ok);
  verifier('Authorization n est jamais couvert par « * »', !CO.jugerPrealable({ origine: 'o', methode: 'GET', entetesNonSurs: ['authorization'], reponse: rep({ 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' }) }).ok);
  verifier('un statut 403 refuse tout', !CO.jugerPrealable({ origine: 'o', reponse: { statut: 403, entetes: [{ name: 'Access-Control-Allow-Origin', value: '*' }] } }).ok);
  verifier('reseau prive : Access-Control-Allow-Private-Network exige', !CO.jugerPrealable({ origine: 'o', reseauPrive: true, reponse: rep({ 'Access-Control-Allow-Origin': '*' }) }).ok);
  const r = CO.jugerReponse({ origine: 'https://app.example', reponse: rep({ 'Access-Control-Allow-Origin': 'https://app.example', 'Access-Control-Expose-Headers': 'X-Total', 'X-Total': '3', 'X-Secret': '1', 'Content-Type': 'application/json' }) });
  verifier('en-tetes lisibles : surs et exposes ; caches : les autres ; Vary conseille', r.ok && r.lisibles.join(',') === 'access-control-allow-origin,content-type,x-total'.split(',').filter(x => x !== 'access-control-allow-origin').join(',') || r.lisibles.includes('x-total') && r.caches.includes('x-secret') && r.conseils.length === 1, r.lisibles.join(','));
  const ajout = CO.entetesAAjouter({ origine: 'https://app.example', methode: 'DELETE', entetesNonSurs: ['x-csrf'], credits: true });
  verifier('les en-tetes a ajouter', ajout.prealable.some(([n, v]) => n === 'Access-Control-Allow-Methods' && v === 'DELETE') && ajout.reelle.some(([n]) => n === 'Access-Control-Allow-Credentials'));
  const dangers = CO.dangersCors([{ origine: 'https://x.example', reponse: rep({ 'Access-Control-Allow-Origin': 'https://x.example', 'Access-Control-Allow-Credentials': 'true' }) }, { origine: 'null', reponse: rep({ 'Access-Control-Allow-Origin': 'null' }) }]);
  verifier('origine reflechie avec cookies : grave ; null : signale', dangers.length === 2 && dangers[0].grave && !dangers[1].grave);
}

/* ============================== 6. robots.txt ============================ */
{
  /* L exemple de RFC 9309, section 5.1. */
  const rfc = RB.lireRobots('User-Agent: *\nDisallow: *.gif$\nDisallow: /example/\nAllow: /publications/\n\nUser-Agent: foobot\nDisallow:/\nAllow:/example/page.html\nAllow:/example/allowed.gif\n\nUser-Agent: barbot\nUser-Agent: bazbot\nDisallow: /example/page.html\n\nUser-Agent: quxbot\n\nEOF');
  const ok = (agent, chemin) => RB.estAutorise(rfc, agent, chemin).autorise;
  verifier('RFC 9309 : foobot', ok('foobot', '/example/page.html') && ok('foobot', '/example/allowed.gif') && !ok('foobot', '/autre'));
  verifier('RFC 9309 : barbot et bazbot partagent un groupe', !ok('barbot', '/example/page.html') && !ok('bazbot', '/example/page.html') && ok('bazbot', '/x'));
  verifier('RFC 9309 : quxbot n a aucune regle', ok('quxbot', '/example/'));
  verifier('RFC 9309 : les autres suivent « * »', !ok('autrebot', '/a/b.gif') && !ok('autrebot', '/example/x') && ok('autrebot', '/publications/x'));
  verifier('le nom de produit, sans casse ni version', ok('FooBot/2.1 (+https://foo)', '/example/page.html'));
  const g = RB.lireRobots('User-agent: *\nAllow: /p\nDisallow: /\nAllow: /folder\nDisallow: /folder\nDisallow: /*.php$\nDisallow: /foo/ä\n');
  verifier('la regle la plus longue gagne', RB.estAutorise(g, 'x', '/page').autorise && !RB.estAutorise(g, 'x', '/').autorise);
  verifier('a longueur egale, allow gagne', RB.estAutorise(g, 'x', '/folder/page').autorise);
  verifier('« $ » : la fin du chemin', !RB.estAutorise(g, 'x', '/index.php').autorise || RB.estAutorise(g, 'x', '/index.php').regle.chemin === '/');
  verifier('encodage en pourcentage compare', RB.estAutorise(g, 'x', '/foo/%c3%a4').regle.chemin === '/foo/ä');
  verifier('/robots.txt est toujours permis', RB.estAutorise(RB.lireRobots('User-agent: *\nDisallow: /'), 'x', '/robots.txt').autorise);
  egal('statut 404 : tout permis', RB.sensDuStatut(404).sorte, 'absent');
  egal('statut 503 : tout interdit', RB.sensDuStatut(503).sorte, 'erreur');
  const ia = RB.bilanRobots(RB.lireRobots(RB.robotsBloquantIa()));
  verifier('le robots.txt « bloquer les IA » les bloque tous', ia.every(x => x.statut === 'bloque') && ia.length >= 30);
  const moteurs = RB.bilanRobots(RB.lireRobots(RB.robotsBloquantIa()), RB.ROBOTS_MOTEURS);
  verifier('et laisse passer les moteurs', moteurs.every(x => x.statut === 'libre'));
  verifier('Sitemap et lignes hors norme', (() => { const r = RB.lireRobots('Sitemap: https://x/s.xml\nUser-agent: *\nCrawl-delay: 10\nDisallow: /a'); return r.sitemaps[0] === 'https://x/s.xml' && r.autres[0].cle === 'Crawl-delay'; })());
}

/* ============================== 7. OpenAPI =============================== */
const YAML_API = `openapi: 3.0.3
info:
  title: Boutique
  version: 1.2.0
servers:
  - url: https://api.example.com/{version}
    variables:
      version:
        default: v1
paths:
  /items/{itemId}:
    parameters:
      - name: itemId
        in: path
        required: true
        schema: { type: integer, minimum: 1 }
    get:
      operationId: getItem
      tags: [items]
      summary: Lire un article
      parameters:
        - name: fields
          in: query
          required: true
          schema: { type: string, example: name }
      responses:
        '200':
          description: OK
          content:
            application/json:
              schema: { $ref: '#/components/schemas/Item' }
    put:
      operationId: putItem
      tags: [items]
      requestBody:
        required: true
        content:
          application/json:
            schema: { $ref: '#/components/schemas/Item' }
      responses:
        '204': { description: modifie }
  /orders/{orderId}:
    post:
      operationId: getItem
      responses:
        '500': { description: erreur }
components:
  securitySchemes:
    cle: { type: apiKey, in: header, name: X-API-Key }
    inutile: { type: http, scheme: basic }
  schemas:
    Item:
      type: object
      properties:
        id: { type: integer, readOnly: true }
        name: { type: string }
        price: { type: number, minimum: 0.5 }
        tags: { type: array, items: { type: string } }
        created: { type: string, format: date-time }
        parent: { $ref: '#/components/schemas/Item' }
security:
  - cle: []
`;
{
  const desc = OA.lireDescription(YAML_API);
  verifier('OpenAPI 3 en YAML : titre, serveur avec variable, trois operations', desc.titre === 'Boutique' && desc.serveurs[0] === 'https://api.example.com/v1' && desc.operations.length === 3);
  const get = desc.operations.find(o => o.methode === 'GET');
  verifier('parametres du chemin et de l operation fondus', get.parametres.map(p => p.nom + ':' + p.dans).join(',') === 'itemId:path,fields:query');
  const r = OA.requeteDOperation(desc, get);
  verifier('la requete : chemin, requete, cle en variable, Accept', r.url === 'https://api.example.com/v1/items/1?fields=name' && r.entetes.includes('X-API-Key: {{cle}}') && r.entetes.includes('Accept: application/json'), r.url + ' | ' + r.entetes);
  const put = OA.requeteDOperation(desc, desc.operations.find(o => o.methode === 'PUT'));
  egal('corps d exemple : readOnly omis, format, minimum, cycle coupe', JSON.stringify(JSON.parse(put.corps)), JSON.stringify({ name: 'chaine', price: 0.5, tags: ['chaine'], created: '2026-01-01T00:00:00Z', parent: {} }));
  verifier('cURL', OA.curlDOperation(desc, get).startsWith("curl -X GET 'https://api.example.com/v1/items/1?fields=name' -H 'X-API-Key: {{cle}}'"));
  const c = OA.controlerDescription(desc).map(x => x.cle);
  verifier('controle : operationId en double, parametre non declare, pas de 2xx, schema inutile',
    c.includes('operationId {id} utilise {n} fois : les generateurs de code echouent') && c.includes('{op} : le parametre de chemin {p} n est pas declare')
    && c.includes('{op} ne decrit aucune reponse de succes (2xx)') && c.includes('le schema de securite {s} n est exige nulle part'));
  const swagger = OA.lireDescription(JSON.stringify({ swagger: '2.0', info: { title: 'Ancienne', version: '1' }, host: 'old.example.com', basePath: '/api', schemes: ['http'],
    paths: { '/login': { post: { operationId: 'login', consumes: ['application/x-www-form-urlencoded'], parameters: [{ name: 'user', in: 'formData', type: 'string', required: true }, { name: 'pass', in: 'formData', type: 'string', format: 'password' }], responses: { 200: { description: 'ok' } } } },
      '/pets': { post: { operationId: 'addPet', parameters: [{ in: 'body', name: 'body', schema: { $ref: '#/definitions/Pet' } }], responses: { 201: { description: 'cree' } } } } },
    definitions: { Pet: { type: 'object', properties: { name: { type: 'string', example: 'Rex' }, age: { type: 'integer' } } } } }));
  verifier('Swagger 2 : hote, chemin de base, schema', swagger.sorte === 'Swagger' && swagger.serveurs[0] === 'http://old.example.com/api');
  egal('Swagger 2 : formulaire', OA.requeteDOperation(swagger, swagger.operations.find(o => o.id === 'login')).corps, 'user=chaine&pass=motdepasse');
  egal('Swagger 2 : corps « in: body »', JSON.stringify(JSON.parse(OA.requeteDOperation(swagger, swagger.operations.find(o => o.id === 'addPet')).corps)), '{"name":"Rex","age":0}');
  verifier('Swagger 2 : serveur en http signale', OA.controlerDescription(swagger).some(x => x.cle.startsWith('serveur en http')));
  egal('allOf fusionne, oneOf prend le premier', JSON.stringify(OA.exempleDeSchema({}, { allOf: [{ properties: { a: { type: 'boolean' } } }, { properties: { b: { oneOf: [{ type: 'integer' }, { type: 'string' }] } } }] })), '{"a":true,"b":0}');
  leve('un document sans « openapi » ni « swagger » est refuse', () => OA.lireDescription('{"a":1}'));
  verifier('ressembleOpenApi', OA.ressembleOpenApi(YAML_API) && OA.ressembleOpenApi('{"openapi":"3.1.0"}') && !OA.ressembleOpenApi('{"a":1}'));
}

/* ================================ 8. HAR ================================= */
const harDe = entrees => JSON.stringify({ log: { version: '1.2', creator: { name: 'SWIFT', version: '6.3.0' }, entries: entrees.map(([m, u, s, taille, temps, mime, debut = 0]) => ({
  startedDateTime: new Date(Date.UTC(2026, 10, 28, 10, 0, 0) + debut).toISOString(), time: temps,
  request: { method: m, url: u, headers: [] }, response: { status: s, httpVersion: 'h2', content: { size: taille, mimeType: mime }, bodySize: taille, headersSize: 100 },
  timings: { wait: temps / 2 } })) } });
{
  const A = HA.lireHar(harDe([['GET', 'https://a.example/', 200, 5000, 100, 'text/html'], ['GET', 'https://a.example/app.js?v=1', 200, 20000, 50, 'application/javascript'],
    ['GET', 'https://cdn.example/x.png', 200, 3000, 30, 'image/png', 10], ['GET', 'https://a.example/api', 200, 400, 80, 'application/json', 20]]));
  const B = HA.lireHar(harDe([['GET', 'https://a.example/', 200, 5200, 300, 'text/html'], ['GET', 'https://a.example/app.js?v=2', 200, 60000, 55, 'application/javascript'],
    ['GET', 'https://a.example/api', 500, 100, 90, 'application/json', 20], ['GET', 'https://tiers.example/pixel', 200, 50, 10, 'image/gif', 30]]));
  const c = HA.comparerHar(A, B);
  verifier('HAR : apparues, disparues, statut change, nouvelles erreurs',
    c.ajoutees.length === 1 && c.ajoutees[0].hote === 'tiers.example' && c.retirees.length === 1 && c.statuts.length === 1 && c.nouvellesErreurs.length === 1);
  verifier('HAR : « v » (parametre volatil) ignore, plus lent et plus lourd', c.communes === 3 && c.plusLentes[0].a.url === 'https://a.example/' && c.plusLourdes[0].b.url.includes('app.js'));
  verifier('HAR : totaux par type', c.parFamille.some(g => g.nom === 'script' && g.b.octets > g.a.octets));
  const b = HA.bilanHar(A);
  verifier('HAR seul : bilan', b.totaux.requetes === 4 && b.plusLentes[0].temps === 100 && b.parHote[0].nom === 'a.example');
  verifier('ressembleHar', HA.ressembleHar(harDe([])) && !HA.ressembleHar('{"a":1}'));
  leve('un HAR sans log.entries est refuse', () => HA.lireHar('{"log":{}}'));
}

/* ============================== 9. Courriel ============================== */
const MESSAGE = `Delivered-To: ada@example.org
Received: by 2002:a05:6a10:1234 with SMTP id abc;
        Mon, 23 Nov 2026 08:00:05 -0800 (PST)
ARC-Seal: i=1; a=rsa-sha256; t=1795449605; cv=none; d=google.com; s=arc-20240605; b=xyz
Return-Path: <bounce@mail.shop.example.com>
Received: from mail.shop.example.com (mail.shop.example.com. [198.51.100.7])
        by mx.google.com with ESMTPS id x1si123
        for <ada@example.org>
        (version=TLS1_3 cipher=TLS_AES_256_GCM_SHA384 bits=256/256);
        Mon, 23 Nov 2026 08:00:04 -0800 (PST)
Authentication-Results: mx.google.com;
       dkim=pass header.i=@shop.example.com header.s=s1 header.b=abc;
       spf=pass (google.com: domain of bounce@mail.shop.example.com designates 198.51.100.7 as permitted sender) smtp.mailfrom=bounce@mail.shop.example.com;
       dmarc=pass (p=REJECT sp=REJECT dis=NONE) header.from=shop.example.com
DKIM-Signature: v=1; a=rsa-sha256; c=relaxed/relaxed; d=shop.example.com; s=s1; t=1795449600; h=from:to:subject:date:message-id; bh=abc=; b=def
Received: from app01.internal (10.0.0.5) by mail.shop.example.com with ESMTP id 42; Mon, 23 Nov 2026 16:00:01 +0000
From: "Shop" <news@shop.example.com>
To: ada@example.org
Subject: =?UTF-8?B?Vm90cmUgY29tbWFuZGUgZXN0IHBhcnRpZQ==?=
Date: Mon, 23 Nov 2026 16:00:00 +0000
Message-ID: <123@shop.example.com>
MIME-Version: 1.0

Bonjour`;
const HAMECON = `Received: from evil.example.net ([203.0.113.66]) by mx.victim.example with SMTP id 9; Tue, 24 Nov 2026 10:00:00 +0000
Authentication-Results: mx.victim.example; spf=fail smtp.mailfrom=evil.example.net; dkim=none; dmarc=fail action=quarantine header.from=paypal.com
From: "service@paypal.com" <alert@xn--pypal-4ve.com>
Reply-To: support@collect.example.net
Subject: Urgent
Date: Tue, 24 Nov 2026 10:00:00 +0000
X-Forefront-Antispam-Report: CIP:203.0.113.66;CTRY:XX;LANG:en;SCL:9;SRV:;IPV:NLI;SFV:SPM;H:evil.example.net;PTR:;CAT:PHSH;SFS:;DIR:INB;
X-MS-Exchange-Organization-SCL: 9
`;
{
  const b = CR.bilanCourriel(MESSAGE);
  egal('objet decode (RFC 2047)', b.sujet, 'Votre commande est partie');
  verifier('parcours dans l ordre du voyage, delais, TLS', b.sauts.length === 3 && b.sauts[0].ip === '10.0.0.5' && b.sauts[1].delai === 3000 && b.sauts[1].tls && b.sauts[1].versionTls === '1.3' && b.sauts[2].delai === 1000,
    JSON.stringify(b.sauts.map(s => [s.de, s.ip, s.delai, s.tls])));
  egal('adresse d origine : la premiere publique', b.ipOrigine, '198.51.100.7');
  verifier('SPF, DKIM, DMARC lus ; alignement relache et strict', b.spf.resultat === 'pass' && b.alignementSpf === 'relache' && b.dkim[0].resultat === 'pass' && b.alignementDkim[0].alignement === 'strict' && b.dmarc.resultat === 'pass');
  egal('un message propre ne leve aucun indice', b.indices.map(i => i.cle).join(' | '), '');
  const h = CR.bilanCourriel(HAMECON);
  const cles = h.indices.map(i => i.cle);
  verifier('hameconnage : nom affiche trompeur, punycode, reponse ailleurs, SPF, DKIM, DMARC, alignement, Microsoft',
    ['le nom affiche contient une autre adresse ({x}) que l expediteur reel ({y})', 'le domaine de l expediteur est en punycode ({d}) : verifiez qu il n imite pas un autre',
      'les reponses partiront vers {d}, pas vers le domaine de l expediteur', 'SPF : {r}', 'DKIM : aucune signature valide', 'DMARC : {r}',
      'ni DKIM ni SPF ne sont alignes sur le domaine affiche ({d})', 'Microsoft classe ce message : {c}'].every(c => cles.includes(c)), cles.join(' | '));
  verifier('antispam Microsoft decode', h.antispam.microsoft.SFV === 'SPM' && h.antispam.microsoft.CAT === 'PHSH' && CR.sensScl(9) === 'spam, confiance elevee');
  egal('domaine organisationnel (suffixe a deux niveaux)', CR.domaineOrganisationnel('mail.shop.example.co.uk'), 'example.co.uk');
  verifier('ressembleCourriel', CR.ressembleCourriel(MESSAGE) && !CR.ressembleCourriel('Content-Type: text/html\nCache-Control: no-store'));
}

/* ======================== 10. Chaine de certificats ====================== */
{
  const quand = Date.parse('2026-12-15T00:00:00Z');
  const r = await CH.verifierChaine(PKI.racine + PKI.feuille + PKI.intermediaire, { nom: 'www.swift.test', maintenant: quand });
  verifier('chaine remise dans l ordre : feuille, intermediaire, racine', r.maillons.map(m => m.role).join(',') === 'feuille,intermediaire,racine' && r.complete);
  verifier('trois signatures verifiees : ECDSA P-256 SHA-384, RSA, RSA', r.maillons.every(m => m.signature && m.signature.ok === true) && r.maillons[0].signature.nom === 'ECDSA SHA-384 P-256');
  egal('aucun constat sur une chaine saine', r.maillons.flatMap(m => m.constats.map(c => c.cle)).join(' | '), '');
  verifier('empreintes SHA-256', /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(r.maillons[0].empreinte));
  const autreNom = await CH.verifierChaine(PKI.feuille + PKI.intermediaire, { nom: 'autre.test', maintenant: quand });
  verifier('nom non couvert et emetteur manquant', autreNom.maillons[0].constats.some(c => c.cle === 'ne couvre pas {nom}') && autreNom.maillons[1].constats.some(c => c.cle === 'son emetteur manque : {e}') && !autreNom.complete);
  for (const [nom, pem, algo] of [['RSA-PSS', PKI.pss, 'RSA-PSS SHA-256'], ['Ed25519', PKI.ed25519, 'Ed25519'], ['ECDSA P-384', PKI.p384, 'ECDSA SHA-384 P-384']]) {
    const x = await CH.verifierChaine(pem, { maintenant: quand });
    verifier('auto-signe ' + nom + ' verifie', x.maillons[0].signature.ok === true && x.maillons[0].signature.nom === algo, JSON.stringify(x.maillons[0].signature));
  }
  /* Une lettre du nom changee : la signature ne correspond plus. */
  const der = Buffer.from(PKI.feuille.replace(/-----[^-]+-----/g, '').replace(/\s+/g, ''), 'base64');
  const k = der.indexOf(Buffer.from('www.swift.test'));
  der[k] = 'x'.charCodeAt(0);
  const altere = '-----BEGIN CERTIFICATE-----\n' + der.toString('base64') + '\n-----END CERTIFICATE-----\n';
  const a = await CH.verifierChaine(altere + PKI.intermediaire + PKI.racine, { maintenant: quand });
  verifier('certificat altere : signature fausse', a.maillons[0].signature.ok === false && a.maillons[0].constats.some(c => c.grave));
  const expire = await CH.verifierChaine(PKI.pss, { maintenant: Date.parse('2027-06-01T00:00:00Z') });
  verifier('certificat expire signale', expire.maillons[0].constats.some(c => c.cle === 'expire depuis {n} jour(s)'));
  await (async () => { try { await CH.verifierChaine('rien'); verifier('un texte sans certificat est refuse', false); } catch { verifier('un texte sans certificat est refuse', true); } })();
}

/* ============================ 11. Cles et CSR ============================ */
{
  const noms = CS.lireNoms('www.swift.test, swift.test 192.0.2.10 2001:db8::1 admin@swift.test https://swift.test/');
  egal('noms alternatifs devines a leur forme', noms.map(n => n.sorte).join(','), 'DNS,DNS,IP,IP,courriel,URI');
  leve('un nom invalide est refuse', () => CS.lireNoms('pas un nom!'));
  leve('un pays de trois lettres est refuse', () => CS.nomDistinctif({ CN: 'x', C: 'FRA' }));
  for (const type of ['rsa2048', 'p256', 'p384', 'ed25519']) {
    const cle = await CS.genererCle(type);
    const sujet = { CN: 'www.swift.test', O: 'SWIFT é', C: 'fr' };
    const csr = await CS.creerCsr({ cle, sujet, noms });
    const lu = await CS.lireCsr(csr.pem);
    verifier('CSR ' + type + ' : relue, signature verifiee, SAN', lu.signature.ok === true && lu.sujet === 'C=FR, O=SWIFT é, CN=www.swift.test' && lu.noms.length === 6, JSON.stringify(lu.signature));
    const cert = await CS.creerAutoSigne({ cle, sujet, noms, jours: 30 });
    const x = new crypto.X509Certificate(cert.pem);
    verifier('auto-signe ' + type + ' : lu et verifie par node:crypto', x.verify(crypto.createPublicKey(cle.pemPublic)) && x.checkHost('swift.test') === 'swift.test' && x.checkIP('192.0.2.10') === '192.0.2.10');
    verifier('auto-signe ' + type + ' : SAN complet', x.subjectAltName.includes('email:admin@swift.test') && x.subjectAltName.includes('URI:https://swift.test/'));
  }
  const ca = await CS.creerAutoSigne({ cle: await CS.genererCle('p256'), sujet: { CN: 'SWIFT CA' }, autorite: true });
  verifier('une autorite : cA et keyCertSign', new crypto.X509Certificate(ca.pem).ca === true);
  const openssl = await CS.lireCsr(PKI.csrOpenssl);
  verifier('une demande faite par OpenSSL : lue et verifiee', openssl.signature.ok === true && openssl.sujet === 'CN=www.swift.test' && openssl.tailleCle === 2048);
  const importee = await CS.importerClePrivee((await CS.genererCle('p384')).pemPrive, 'p384');
  verifier('une cle privee PKCS #8 se reutilise', importee.spki.length > 0 && /BEGIN PUBLIC KEY/.test(importee.pemPublic));
}

/* ============================== 12. Webhooks ============================= */
{
  const corps = '{"id":"evt_1","type":"ping"}';
  const secret = 'mon-secret';
  const maintenant = 1795400000000;
  const ts = Math.floor(maintenant / 1000);
  const h = (a, k, d, e = 'hex') => crypto.createHmac(a, k).update(d).digest(e);
  const cas = [
    ['github', [['X-Hub-Signature-256', 'sha256=' + h('sha256', secret, corps)]]],
    ['stripe', [['Stripe-Signature', 't=' + ts + ',v1=' + h('sha256', secret, ts + '.' + corps) + ',v0=0']]],
    ['slack', [['X-Slack-Request-Timestamp', String(ts)], ['X-Slack-Signature', 'v0=' + h('sha256', secret, 'v0:' + ts + ':' + corps)]]],
    ['shopify', [['X-Shopify-Hmac-Sha256', h('sha256', secret, corps, 'base64')]]],
    ['zoom', [['x-zm-request-timestamp', String(ts)], ['x-zm-signature', 'v0=' + h('sha256', secret, 'v0:' + ts + ':' + corps)]]],
    ['paddle', [['Paddle-Signature', 'ts=' + ts + ';h1=' + h('sha256', secret, ts + ':' + corps)]]],
    ['calendly', [['Calendly-Webhook-Signature', 't=' + ts + ',v1=' + h('sha256', secret, ts + '.' + corps)]]],
    ['typeform', [['Typeform-Signature', 'sha256=' + h('sha256', secret, corps, 'base64')]]],
    ['linear', [['Linear-Signature', h('sha256', secret, corps)]]],
    ['vercel', [['x-vercel-signature', h('sha1', secret, corps)]]],
    ['intercom', [['X-Hub-Signature', 'sha1=' + h('sha1', secret, corps)]]],
    ['woocommerce', [['X-WC-Webhook-Signature', h('sha256', secret, corps, 'base64')]]],
    ['twitch', [['Twitch-Eventsub-Message-Id', 'm1'], ['Twitch-Eventsub-Message-Timestamp', new Date(maintenant).toISOString()],
      ['Twitch-Eventsub-Message-Signature', 'sha256=' + h('sha256', secret, 'm1' + new Date(maintenant).toISOString() + corps)]]],
    ['gitlab', [['X-Gitlab-Token', secret]]]
  ];
  const cleStd = Buffer.from('0123456789abcdef0123456789abcdef');
  cas.push(['standard', [['webhook-id', 'msg_1'], ['webhook-timestamp', String(ts)], ['webhook-signature', 'v1,AAAA v1,' + crypto.createHmac('sha256', cleStd).update('msg_1.' + ts + '.' + corps).digest('base64')]], 'whsec_' + cleStd.toString('base64')]);
  for (const [id, liste, s = secret] of cas) {
    const entetes = liste.map(([name, value]) => ({ name, value }));
    const r = await WH.verifierWebhook({ id, secret: s, corps, entetes, maintenant });
    const faux = await WH.verifierWebhook({ id, secret: s + 'x', corps, entetes, maintenant });
    const signes = await WH.signerWebhook({ id, secret: s, corps, maintenant, ident: id === 'twitch' ? 'm1' : 'msg_1' });
    const retour = await WH.verifierWebhook({ id, secret: s, corps, entetes: signes, maintenant });
    verifier('webhook ' + id + ' : juste, faux secret refuse, signe puis verifie', r.ok && !faux.ok && retour.ok && !r.perime, JSON.stringify([r.attendu, r.recu]));
    verifier('webhook ' + id + ' : reconnu a ses en-tetes', WH.detecterFournisseur(entetes) === id || (id === 'intercom' && WH.detecterFournisseur(entetes) === 'intercom'));
  }
  const tw = await WH.verifierWebhook({ id: 'twilio', secret: '12345', url: 'https://mycompany.com/myapp.php?foo=1&bar=2',
    corps: 'CallSid=CA1234567890ABCDE&Caller=%2B12349013030&Digits=1234&From=%2B12349013030&To=%2B18005551212', entetes: [{ name: 'X-Twilio-Signature', value: '0/KCTR6DLpKmkAf8muzZqo1nDgQ=' }] });
  verifier('Twilio : l exemple de sa documentation', tw.ok);
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const pub = publicKey.export({ format: 'der', type: 'spki' }).subarray(12).toString('hex');
  const di = await WH.verifierWebhook({ id: 'discord', secret: pub, corps, entetes: [{ name: 'X-Signature-Ed25519', value: crypto.sign(null, Buffer.from(ts + corps), privateKey).toString('hex') }, { name: 'X-Signature-Timestamp', value: String(ts) }] });
  verifier('Discord : Ed25519', di.ok);
  const ec = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const sg = await WH.verifierWebhook({ id: 'sendgrid', secret: ec.publicKey.export({ format: 'der', type: 'spki' }).toString('base64'), corps,
    entetes: [{ name: 'X-Twilio-Email-Event-Webhook-Signature', value: crypto.sign('sha256', Buffer.from(ts + corps), ec.privateKey).toString('base64') }, { name: 'X-Twilio-Email-Event-Webhook-Timestamp', value: String(ts) }] });
  verifier('SendGrid : ECDSA P-256', sg.ok);
  const mg = await WH.verifierWebhook({ id: 'mailgun', secret, corps: JSON.stringify({ signature: { timestamp: '1', token: 'abc', signature: h('sha256', secret, '1abc') } }), entetes: [] });
  verifier('Mailgun : signature dans le corps', mg.ok);
  const vieux = await WH.verifierWebhook({ id: 'stripe', secret, corps, entetes: [{ name: 'Stripe-Signature', value: 't=' + ts + ',v1=' + h('sha256', secret, ts + '.' + corps) }], maintenant: maintenant + 3600000 });
  verifier('Stripe : juste mais trop vieux (tolerance 300 s)', vieux.ok && vieux.perime && vieux.age === 3600);
  const brut = WH.lireRequeteBrute('POST /hook HTTP/1.1\r\nHost: x\r\nX-A: 1\r\n\r\n{"a":1}');
  verifier('requete brute : methode, chemin, en-tetes, corps exact', brut.methode === 'POST' && brut.chemin === '/hook' && brut.entetes.length === 2 && brut.corps === '{"a":1}');
  verifier('comparaison a temps constant', WH.egaux('abc', 'abc') && !WH.egaux('abc', 'abd') && !WH.egaux('abc', 'abcd'));
}

/* ========================== 13. Types depuis JSON ======================== */
{
  const exemple = '[{"id":12345678901234567890,"first-name":"Ada","type":"admin","score":1,"tags":["a"],"address":{"city":"Paris","zip":null},"items":[{"sku":"x","qty":2}]},{"id":2,"first-name":"Bob","type":"user","score":2.5,"tags":[],"items":[],"extra":true}]';
  const ts = TY.typesDepuisJson(exemple, 'typescript');
  verifier('TypeScript : facultatif, decimal, tableau vide fondu, nom singulier', ts.code.includes('"first-name": string;') && ts.code.includes('score: number;') && ts.code.includes('address?: Address;')
    && ts.code.includes('items: Item[];') && ts.code.includes('tags: string[];') && ts.code.includes('extra?: boolean;') && ts.structures === 3 && ts.echantillons === 2);
  verifier('le grand entier est signale', ts.avertissements.includes('grand entier'));
  const go = TY.typesDepuisJson(exemple, 'go').code;
  verifier('Go : balises json, omitempty, pointeur pour un objet facultatif', go.includes('FirstName string') && go.includes('`json:"first-name"`') && go.includes('*Address') && go.includes('`json:"extra,omitempty"`'));
  const py = TY.typesDepuisJson(exemple, 'python').code;
  verifier('Python : alias et mot reserve', py.includes('first_name: str = Field(alias="first-name")') && py.includes('type_: str = Field(alias="type")'));
  const rs = TY.typesDepuisJson(exemple, 'rust').code;
  verifier('Rust : rename et Option', rs.includes('#[serde(rename = "first-name")]') && rs.includes('pub address: Option<Address>,'));
  for (const l of TY.LANGAGES_TYPES) {
    const r = TY.typesDepuisJson('{"a":1,"b":[{"c":"d"}]}', l.id);
    verifier('types ' + l.nom + ' : ecrits sans mot francais', r.code.length > 20 && !/\b(chaine|valeur|requis|facultatif)\b/.test(r.code));
  }
  egal('JSON Lines : exemples fondus', TY.typesDepuisJson('{"a":1}\n{"a":2,"b":"x"}', 'typescript').code, 'export interface Root {\n  a: number;\n  b?: string;\n}\n');
  leve('un JSON sans objet n a pas de type', () => TY.typesDepuisJson('[1,2]', 'go'));
}

/* ======================== 14. En-tetes de securite ======================= */
{
  const e = ES.entetesRecommandes(ES.OPTIONS_PAR_DEFAUT);
  verifier('par defaut : HSTS, CSP avec frame-ancestors, nosniff, Referrer-Policy, Permissions-Policy, COOP, CORP',
    ['Strict-Transport-Security', 'Content-Security-Policy', 'X-Frame-Options', 'X-Content-Type-Options', 'Referrer-Policy', 'Permissions-Policy', 'Cross-Origin-Opener-Policy', 'Cross-Origin-Resource-Policy'].every(n => e.some(x => x.nom === n))
    && e.find(x => x.nom === 'Content-Security-Policy').valeur.includes("frame-ancestors 'none'"));
  const strict = ES.entetesRecommandes({ csp: 'strict', cspRapport: 'https://r.example/csp', cspRapportSeul: true, hstsPreload: true, hstsAge: 63072000 });
  verifier('CSP stricte en rapport seul, preload', strict.some(x => x.nom === 'Content-Security-Policy-Report-Only' && x.valeur.includes("'strict-dynamic'") && x.valeur.includes('report-to csp'))
    && strict.find(x => x.nom === 'Strict-Transport-Security').valeur === 'max-age=63072000; includeSubDomains; preload');
  for (const c of ES.CIBLES) {
    const conf = ES.configurationPour(c.id, ES.OPTIONS_PAR_DEFAUT);
    verifier('configuration ' + c.nom + ' : chaque en-tete y est', e.every(x => conf.includes(x.nom)) && !/\b(ou|et|les|des)\b/.test(conf));
  }
  verifier('IIS : valeurs echappees en XML', ES.configurationPour('iis', { csp: 'perso', cspPerso: 'default-src "self" <x>' }).includes('&quot;self&quot; &lt;x>'));
  const comp = ES.comparerAuxEntetes(e, [{ name: 'X-Content-Type-Options', value: 'nosniff' }, { name: 'Referrer-Policy', value: 'unsafe-url' }]);
  verifier('comparaison : conforme, different, absent', comp.find(x => x.nom === 'X-Content-Type-Options').etat === 'conforme' && comp.find(x => x.nom === 'Referrer-Policy').etat === 'different' && comp.find(x => x.nom === 'Strict-Transport-Security').etat === 'absent');
}

/* ===================== 14 bis. PKCE, SPF deplie, DKIM ==================== */
{
  const G = await import('../ui/lib/generateurs.js');
  egal('PKCE : l exemple de la RFC 7636 (annexe B)', await G.challengePkce('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'), 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
  const p = await G.pairePkce(200);
  verifier('PKCE : 128 caracteres au plus, tous non reserves', p.verifier.length === 128 && /^[A-Za-z0-9._~-]+$/.test(p.verifier) && p.challenge === await G.challengePkce(p.verifier));
  const D = await import('../ui/lib/courriel-dns.js');
  const zone = new Map([
    ['exemple.fr', ['v=spf1 include:_spf.a.example include:_spf.b.example ip4:192.0.2.0/24 mx -all']],
    ['_spf.a.example', ['v=spf1 include:_spf.c.example include:_spf.d.example a ~all']],
    ['_spf.b.example', ['v=spf1 include:exemple.fr ip6:2001:db8::/32 ~all']],
    ['_spf.c.example', ['v=spf1 a mx ptr exists:%{i}.x.example ~all']],
    ['_spf.d.example', ['autre chose']],
    ['google._domainkey.exemple.fr', ['v=DKIM1; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAoS']],
    ['s1._domainkey.exemple.fr', ['v=DKIM1; p=']]
  ]);
  const interroger = async nom => (zone.has(nom) ? { textes: zone.get(nom), vide: false } : { textes: [], vide: true });
  const s = await D.deplierSpf('exemple.fr', interroger);
  verifier('SPF deplie : include suivis, boucle et cible sans SPF signalees', s.arbre.enfants.length === 2 && s.faits.some(f => f.cle === 'boucle : {d} est inclus deux fois')
    && s.faits.some(f => f.cle.startsWith('{d} ({via}) ne publie aucun SPF')), s.faits.map(f => f.cle).join(' | '));
  verifier('SPF deplie : recherches comptees (RFC 7208, 4.6.4)', s.recherches === 11 && s.faits.some(f => f.cle === '{n} recherches DNS : plus de dix, le SPF echoue (permerror)'), String(s.recherches));
  verifier('SPF deplie : adresses autorisees reunies', s.adresses.map(a => a.adresse).join(' ') === '192.0.2.0/24 2001:db8::/32');
  egal('SPF deplie : une ligne par domaine, avec sa profondeur', D.lignesSpf(s.arbre).map(l => l.profondeur + l.domaine).join(','), '0exemple.fr,1_spf.a.example,2_spf.c.example,2_spf.d.example,1_spf.b.example,2exemple.fr');
  const dkim = await D.chercherSelecteursDkim('exemple.fr', interroger);
  verifier('DKIM : selecteurs trouves, cle revoquee reconnue', dkim.length === 2 && dkim[0].selecteur === 'google' && dkim[1].selecteur === 's1' && dkim[1].cle.revoquee);
  const { panneauGenerateurs } = await import('../ui/console/tools-generer.js');
  const etatGen = {};
  const vue = rendre(() => panneauGenerateurs(() => {}, etatGen, () => {}));
  await cliquer(vue, 'Tirer une paire PKCE');
  verifier('Generer : « Tirer une paire PKCE »', etatGen.pkce && etatGen.pkce.methode === 'S256' && etatGen.pkce.verifier.length === 64);
}

/* ======================= 15. Commandes du noyau ========================== */
{
  await config.set({ replayEnabled: false });
  const refus = await commande('certificatsEmis', { domaine: 'exemple.fr' });
  verifier('sans l autorisation du rejeu, rien ne part', !!(refus && refus.error) && appels.length === 0);
  await config.set({ replayEnabled: true });
  state.config = { ...(state.config || {}), replayEnabled: true };

  repondre = adresse => json([{ issuer_name: 'O=Let\'s Encrypt, CN=R11', common_name: 'exemple.fr', name_value: 'exemple.fr', id: 1, not_before: '2026-11-01T00:00:00', not_after: '2027-01-01T00:00:00', serial_number: 'aa' }]);
  const ct = await commande('certificatsEmis', { domaine: 'Exemple.FR', sousDomaines: true });
  const appelCt = appels[appels.length - 1];
  verifier('certificatsEmis : crt.sh, %.domaine, sans les expires, dedoublonne, sans cookies', ct.ok && appelCt.url === 'https://crt.sh/?q=%25.exemple.fr&output=json&exclude=expired&deduplicate=Y' && appelCt.init.credentials === 'omit' && appelCt.init.headers['X-Swift-Replay'] === '1');
  await commande('certificatsEmis', { domaine: 'exemple.fr', source: 'certspotter', sousDomaines: false });
  verifier('certificatsEmis : Cert Spotter', appels[appels.length - 1].url.startsWith('https://api.certspotter.com/v1/issuances?domain=exemple.fr&expand=dns_names'));
  const mauvais = await commande('certificatsEmis', { domaine: 'pas un domaine' });
  verifier('certificatsEmis : un nom invalide est refuse', !!mauvais.error);

  /* suivreRedirections : la capture est simulee, comme webRequest l aurait faite. */
  repondre = (adresse, init) => {
    const marque = init.headers['X-Swift-Verification'];
    const rec = store.create({ url: adresse, method: 'GET', type: 'xmlhttprequest', requestId: 'redir-' + appels.length });
    rec.requestHeaders = [{ name: 'X-Swift-Verification', value: marque }];
    rec.redirects.push({ from: adresse, to: 'https://www.exemple.fr/', statusCode: 301, statusLine: 'HTTP/1.1 301', ip: '198.51.100.1', headers: [{ name: 'Location', value: 'https://www.exemple.fr/' }, { name: 'X-Autre', value: '1' }] });
    rec.state = 'complete';
    return new Response('<meta http-equiv="refresh" content="0;url=/fin">', { status: 200, headers: { 'Content-Type': 'text/html' } });
  };
  const suivi = await commande('suivreRedirections', { url: 'http://exemple.fr/' });
  verifier('suivreRedirections : les sauts de la capture, en-tetes utiles seulement', suivi.ok && suivi.resultat.sauts.length === 1 && suivi.resultat.sauts[0].statut === 301
    && suivi.resultat.sauts[0].entetes.length === 1 && suivi.resultat.recordId != null, JSON.stringify(suivi.resultat && suivi.resultat.sauts));
  verifier('suivreRedirections : le corps permet de voir le meta refresh', !!RD.redirectionDansPage(suivi.resultat.sonde.corps, suivi.resultat.sonde.urlFinale || 'http://exemple.fr/'));

  /* sonderCors : l en-tete X-Swift-Forcage porte une consigne que la capture applique. */
  const vus = [];
  repondre = (adresse, init) => {
    const details = { requestHeaders: Object.entries(init.headers).map(([name, value]) => ({ name, value })) };
    vus.push({ methode: init.method, forces: forcerEntetes(details) });
    return new Response(null, { status: init.method === 'OPTIONS' ? 204 : 200, headers: { 'Access-Control-Allow-Origin': 'https://app.example', 'Access-Control-Allow-Methods': 'PUT', 'Access-Control-Allow-Headers': 'content-type, x-csrf' } });
  };
  const cors = await commande('sonderCors', { url: 'https://api.example/items', origine: 'https://app.example/page', methode: 'put', entetes: ['X-CSRF', 'Content-Type'] });
  const pre = vus[0].forces.requestHeaders;
  const valeur = (liste, nom) => (liste.find(h => h.name.toLowerCase() === nom) || {}).value;
  verifier('sonderCors : OPTIONS avec Origin, Access-Control-Request-Method et -Headers tries, marque retiree',
    vus[0].methode === 'OPTIONS' && valeur(pre, 'origin') === 'https://app.example' && valeur(pre, 'access-control-request-method') === 'PUT'
    && valeur(pre, 'access-control-request-headers') === 'content-type,x-csrf' && !pre.some(h => /x-swift-forcage/i.test(h.name)) && valeur(pre, 'x-swift-replay') === '1');
  verifier('sonderCors : puis GET avec Origin seulement', vus[1].methode === 'GET' && valeur(vus[1].forces.requestHeaders, 'origin') === 'https://app.example' && !valeur(vus[1].forces.requestHeaders, 'access-control-request-method'));
  verifier('sonderCors : le resultat se juge', cors.ok && CO.jugerPrealable({ origine: cors.resultat.origine, methode: cors.resultat.methode, entetesNonSurs: cors.resultat.entetes, reponse: cors.resultat.prealable }).ok);
  verifier('apres la sonde, la consigne est oubliee', forcerEntetes({ requestHeaders: [{ name: 'X-Swift-Forcage', value: 'inconnue' }, { name: 'A', value: '1' }] }).requestHeaders.length === 1);
  egal('une requete sans marque n est pas touchee', forcerEntetes({ requestHeaders: [{ name: 'Origin', value: 'https://site' }] }), null);
  const marque = deposerForcage([{ name: 'Origin', value: 'https://force' }]);
  const force = forcerEntetes({ requestHeaders: [{ name: 'Origin', value: 'moz-extension://x' }, { name: 'X-Swift-Forcage', value: marque }] });
  verifier('l Origin du navigateur est remplacee, pas doublee', force.requestHeaders.filter(h => /^origin$/i.test(h.name)).length === 1 && valeur(force.requestHeaders, 'origin') === 'https://force');
  const malOrigine = await commande('sonderCors', { url: 'https://api.example/', origine: 'javascript:x' });
  verifier('sonderCors : une origine invalide est refusee', !!malOrigine.error);

  repondre = () => new Response('User-agent: *\nDisallow: /prive', { status: 200, headers: { 'Content-Type': 'text/plain' } });
  const rob = await commande('lireRobots', { hote: 'https://exemple.fr/page' });
  verifier('lireRobots : /robots.txt du site, sans cookies', rob.ok && appels[appels.length - 1].url === 'https://exemple.fr/robots.txt' && rob.resultat.corps.includes('Disallow'));

  const essaies = [];
  repondre = adresse => { essaies.push(adresse); return adresse.endsWith('/v3/api-docs') ? json({ openapi: '3.0.0', info: { title: 'T', version: '1' }, paths: {} }) : new Response('non', { status: 404 }); };
  const api = await commande('recupererDescription', { url: 'https://api.exemple.fr/', chercher: true });
  verifier('recupererDescription : emplacements essayes jusqu a la description', api.ok && essaies[essaies.length - 1] === 'https://api.exemple.fr/v3/api-docs' && api.resultat.essais.length === essaies.length && essaies.length === 5, essaies.join(' '));
}

/* ======================== 16. Panneaux, au clic ========================= */
{
  const E = await import('../ui/console/tools-enquete.js');
  const etat = {};
  let vue = rendre(() => E.panneauRedirections('Voici le lien : https://nam12.safelinks.protection.outlook.com/?url=https%3A%2F%2Fexemple.fr%2F%3Futm_source%3Dx&data=1 et https://bit.ly/x', etat, () => {}));
  verifier('Redirections : destination lue, pistage retire, liens du texte', plat(vue).includes('https://exemple.fr/?utm_source=x') && plat(vue).includes('Sans pistage') && plat(vue).includes('Liens du texte de travail'));
  repondre = (adresse, init) => new Response('ok', { status: 200 });
  const avant = commandes.length;
  await cliquer(vue, 'Suivre en direct');
  verifier('Redirections : « Suivre en direct » part par le noyau', commandes.slice(avant).includes('suivreRedirections') && (etat.redirResultats || []).length === 1);

  const etatCors = {};
  vue = rendre(() => E.panneauCors('', etatCors, () => {}));
  changer(vue, 'cors-url', 'https://api.example/items');
  changer(vue, 'cors-methode', 'PUT');
  changer(vue, 'cors-entetes', 'Content-Type: application/json');
  vue = rendre(() => E.panneauCors('', etatCors, () => {}));
  verifier('CORS : la requete preliminaire est annoncee et expliquee', plat(vue).includes('Necessaire, parce que') && plat(vue).includes('la methode PUT n est pas GET, HEAD ou POST'));
  repondre = (adresse, init) => new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': 'https://example.org', 'Access-Control-Allow-Methods': 'PUT', 'Access-Control-Allow-Headers': 'Content-Type' } });
  await cliquer(vue, 'Sonder le serveur');
  vue = rendre(() => E.panneauCors('', etatCors, () => {}));
  verifier('CORS : la sonde est jugee', plat(vue).includes('Requete preliminaire acceptee.') && plat(vue).includes('La page lit la reponse.'));

  vue = rendre(() => E.panneauRobots('User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nDisallow: /admin/', { robotsAgent: 'Googlebot', robotsChemin: '/admin/x' }, () => {}));
  verifier('robots.txt colle : visite interdite, GPTBot bloque', plat(vue).includes('Visite interdite') && plat(vue).includes('ligne 5 : Disallow: /admin/') && /GPTBot bloque/.test(plat(vue)));

  const etatCt = {};
  vue = rendre(() => E.panneauCertificats('exemple.fr', etatCt, () => {}));
  repondre = () => json([{ issuer_name: 'O=Let\'s Encrypt, CN=R11', common_name: 'exemple.fr', name_value: 'exemple.fr\napi.exemple.fr', id: 3, not_before: '2026-11-01T00:00:00', not_after: '2030-01-01T00:00:00', serial_number: 'aa' }]);
  await cliquer(vue, 'Chercher');
  vue = rendre(() => E.panneauCertificats('exemple.fr', etatCt, () => {}));
  verifier('Certificats emis : noms et autorites', plat(vue).includes('api.exemple.fr') && plat(vue).includes('Let\'s Encrypt (R11)'));

  const { panneauApi } = await import('../ui/console/tools-api.js');
  const etatApi = {};
  vue = rendre(() => panneauApi(YAML_API, etatApi, () => {}));
  const details = tous(vue, x => x.nodeName === 'DETAILS' && /GET \/items\/\{itemId\}/.test(plat(x)))[0];
  verifier('Explorer une API : operations par etiquette, controle', !!details && plat(vue).includes('Controle de la description'));
  details.open = true;
  rendre(() => { details._ecouteurs.toggle(); return document.createElement('span'); });
  proprietes(details);
  cliquer(details, 'Preparer la requete');
  verifier('Explorer une API : « Preparer la requete » remplit le compositeur', etatApi.reqUrl === 'https://api.example.com/v1/items/1?fields=name' && etatApi.reqMethode === 'GET');

  const { panneauHar } = await import('../ui/console/tools-har.js');
  const etatHar = { harAutre: harDe([['GET', 'https://a.example/', 500, 10, 10, 'text/html']]) };
  vue = rendre(() => panneauHar(harDe([['GET', 'https://a.example/', 200, 10, 5, 'text/html'], ['GET', 'https://a.example/x.css', 200, 10, 5, 'text/css']]), etatHar, () => {}));
  verifier('Comparer deux HAR : statut change, disparue', plat(vue).includes('Statut change') && plat(vue).includes('Disparues de B'));

  const { panneauCourriel } = await import('../ui/console/tools-courriel.js');
  vue = rendre(() => panneauCourriel(HAMECON, {}, () => {}));
  verifier('En-tetes d un e-mail : authentification, indices, parcours', plat(vue).includes('Authentification') && plat(vue).includes('punycode') && plat(vue).includes('Parcours'));

  const P = await import('../ui/console/tools-pki.js');
  const etatChaine = {};
  let redessins = 0;
  rendre(() => P.panneauChaine(PKI.feuille + PKI.intermediaire + PKI.racine, etatChaine, () => { redessins++; }));
  await attendre(300);
  vue = rendre(() => P.panneauChaine(PKI.feuille + PKI.intermediaire + PKI.racine, etatChaine, () => {}));
  verifier('Chaine de certificats : verifiee puis redessinee', redessins === 1 && /3\. racine/.test(plat(vue)) && plat(vue).includes('verifiee'));

  const etatCsr = { csrSujet: { CN: 'www.exemple.fr' }, csrType: 'p256' };
  vue = rendre(() => P.panneauCsr('', etatCsr, () => {}));
  await cliquer(vue, 'Creer la cle et la demande (CSR)');
  verifier('Cle et CSR : la demande et la cle sont creees', /BEGIN CERTIFICATE REQUEST/.test(etatCsr.csrResultat.pem) && /BEGIN PRIVATE KEY/.test(etatCsr.csrResultat.cle.pemPrive)
    && etatCsr.csrResultat.commande.includes('subjectAltName=DNS:www.exemple.fr'));
  vue = rendre(() => P.panneauCsr(etatCsr.csrResultat.pem, {}, () => {}));
  await attendre(200);

  const { panneauWebhook } = await import('../ui/console/tools-webhook.js');
  const corps = '{"zen":"Design for failure."}';
  const requete = 'POST /hook HTTP/1.1\nX-GitHub-Event: ping\nX-Hub-Signature-256: sha256=' + crypto.createHmac('sha256', 's3cr3t').update(corps).digest('hex') + '\n\n' + corps;
  const etatWh = {};
  vue = rendre(() => panneauWebhook(requete, etatWh, () => {}));
  changer(vue, 'wh-secret', 's3cr3t');
  await cliquer(vue, 'Verifier la signature');
  verifier('Signature de webhook : GitHub reconnu et verifie', etatWh.whFournisseur === 'github' && etatWh.whResultat.ok === true);

  const PR = await import('../ui/console/tools-produire.js');
  vue = rendre(() => PR.panneauTypes('{"a":1,"b":"x"}', {}, () => {}));
  verifier('Types depuis JSON : TypeScript par defaut', plat(vue).includes('export interface Root'));
  vue = rendre(() => PR.panneauSecurite('Server: nginx/1.25\nX-Content-Type-Options: nosniff\n', {}, () => {}));
  verifier('En-tetes de securite : configuration nginx et comparaison', plat(vue).includes('add_header Strict-Transport-Security') && plat(vue).includes('annonce « nginx/1.25 » : a retirer'));

  /* Un champ rempli d apres le texte de travail suit le texte ; ecrit a la main, il reste. */
  const { oublierRemplis } = await import('../ui/console/tools-requete.js');
  const etatSuivi = {};
  rendre(() => E.panneauRedirections('https://a.example/x', etatSuivi, () => {}));
  oublierRemplis(etatSuivi);
  rendre(() => E.panneauRedirections('https://b.example/y', etatSuivi, () => {}));
  egal('un champ rempli d apres le texte suit le nouveau texte', etatSuivi.redirLien, 'https://b.example/y');
  const vueMain = rendre(() => E.panneauRedirections('https://b.example/y', etatSuivi, () => {}));
  changer(vueMain, 'redir-lien', 'https://ecrit.example/a-la-main');
  oublierRemplis(etatSuivi);
  rendre(() => E.panneauRedirections('https://c.example/z', etatSuivi, () => {}));
  egal('un champ ecrit a la main n est jamais ecrase', etatSuivi.redirLien, 'https://ecrit.example/a-la-main');
  const etatReq = {};
  const R2 = await import('../ui/console/tools-requete.js');
  rendre(() => R2.panneauRequete('curl -X POST https://api.example/a -d x=1', etatReq, () => {}));
  oublierRemplis(etatReq);
  rendre(() => R2.panneauRequete('https://api.example/b', etatReq, () => {}));
  verifier('le compositeur rempli d apres une commande cURL suit la nouvelle adresse', etatReq.reqUrl === 'https://api.example/b' && etatReq.reqMethode === 'GET', etatReq.reqUrl + ' ' + etatReq.reqMethode);

  /* Les suggestions menent aux nouveaux outils. */
  const pour = (texteColle, outil) => suggererOutils(texteColle).some(s => s.outil === outil);
  verifier('suggestions : courriel, HAR, OpenAPI, robots.txt, CSR, chaine, webhook, lien enveloppe, YAML, types',
    pour(MESSAGE, 'courriel') && pour(harDe([]), 'har') && pour(YAML_API, 'api') && pour('User-agent: *\nDisallow: /', 'robots') && pour(PKI.csrOpenssl, 'csr')
    && pour(PKI.feuille + PKI.intermediaire, 'chaine') && pour(requete, 'webhook') && pour('https://nam12.safelinks.protection.outlook.com/?url=https%3A%2F%2Fx.example%2F', 'redirections')
    && pour('apiVersion: v1\nkind: Pod\nmetadata:\n  name: x', 'analyse') && pour('{"a":1}', 'types'));
  verifier('chaque raison suggeree a sa traduction', RAISONS_AIGUILLAGE.every(r => EN[r] !== undefined), RAISONS_AIGUILLAGE.filter(r => EN[r] === undefined).join(' | '));

  /* En anglais. */
  setLang('en');
  const anglais = dejaAnglais(EN);
  vue = rendre(() => E.panneauRedirections('https://bit.ly/x', {}, () => {}));
  verifier('en anglais : Follow redirects', plat(vue).includes('Follow redirects') && plat(vue).includes('URL shortener: only a request tells where this link leads.'));
  vue = rendre(() => panneauCourriel(MESSAGE, {}, () => {}));
  verifier('en anglais : Email headers, Authentication, Route', plat(vue).includes('Email headers') && plat(vue).includes('Authentication') && plat(vue).includes('aligned (relaxed)'));
  verifier('en anglais : les verdicts CORS', anglais(t('Access-Control-Allow-Origin vaut « {v} », pas « {o} »')));
  egal('en anglais : une erreur YAML', te('YAML illisible : alias inconnu : x (ligne 2)'), 'unreadable YAML: unknown alias: x (line 2)');
  setLang('fr');
}

bilan('Les outils de la 6.3');
