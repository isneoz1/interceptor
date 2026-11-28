/* Panneaux « Types depuis JSON » et « En-tetes de securite » — SWIFT (by D4RK)
 *
 * Types depuis JSON : une reponse d API devient des types prets a coller,
 * dans dix langages, ou un schema JSON (lib/types-json.js).
 * En-tetes de securite : quelques choix, puis la configuration du serveur
 * ou de la plateforme ; des en-tetes colles sont compares a la
 * recommandation (lib/entetes-securite.js).
 */
import { el, frag, kv, sec, add, button } from '../lib/dom.js';
import { t, tp, te } from '../lib/i18n.js';
import { copy } from '../app.js';
import { typesDepuisJson, LANGAGES_TYPES } from '../lib/types-json.js';
import { jsonVersSchema } from '../lib/schema-json.js';
import { OPTIONS_PAR_DEFAUT, CIBLES, entetesRecommandes, configurationPour, comparerAuxEntetes } from '../lib/entetes-securite.js';
import { lignesVersEntetes } from './tools-requete.js';

const AVERTISSEMENTS_TYPES = {
  'grand entier': 'Un entier depasse 2^53 : en JavaScript (number), Swift (Int) ou Dart, il perd sa valeur exacte. Preferez une chaine ou un BigInt.',
  'types melanges': 'Un champ change de type d un exemple a l autre : il devient une union, ou un type libre.'
};

/* ------------------------------ Types depuis JSON ------------------------- */
export function panneauTypes(entree, etat, redessiner) {
  const box = frag();
  box.appendChild(sec('Types depuis JSON', 'dix langages, et le schema JSON'));
  const langage = el('select', { dataset: { champ: 'types-langage' } });
  for (const l of [...LANGAGES_TYPES, { id: 'schema', nom: 'JSON Schema 2020-12' }]) {
    langage.appendChild(el('option', { value: l.id, text: l.nom, selected: l.id === (etat.typesLangage || 'typescript') }));
  }
  langage.addEventListener('change', () => { etat.typesLangage = langage.value; redessiner(); });
  const nom = el('input', { type: 'text', class: 'field', spellcheck: 'false', value: etat.typesNom || 'Root', style: 'max-width:220px',
    placeholder: t('nom du type racine'), dataset: { champ: 'types-nom' } });
  nom.addEventListener('change', () => { etat.typesNom = nom.value.trim() || 'Root'; redessiner(); });
  box.appendChild(el('div', { class: 'actions' }, [langage, nom]));
  if (!String(entree || '').trim()) {
    box.appendChild(el('p', { class: 'note', text:
      t('Collez une reponse JSON — ou plusieurs exemples, en tableau ou en JSON Lines : un champ absent d un exemple devient facultatif, un champ parfois null devient nullable. TypeScript, Zod, Go, Python (Pydantic), Rust (serde), Java, C#, Kotlin, Swift, Dart, et JSON Schema.') }));
    return box;
  }
  let code;
  let info = null;
  try {
    if ((etat.typesLangage || 'typescript') === 'schema') code = jsonVersSchema(entree);
    else {
      info = typesDepuisJson(entree, etat.typesLangage || 'typescript', { nomRacine: etat.typesNom || 'Root' });
      code = info.code;
    }
  } catch (e) {
    box.appendChild(el('p', { class: 'note warn', text: t('JSON illisible : ') + te(e) }));
    return box;
  }
  if (info) {
    add(box, kv('Types ecrits', info.structures, { always: true }));
    add(box, kv('Exemples fondus', info.echantillons, { always: true }));
    for (const a of info.avertissements) box.appendChild(el('p', { class: 'note warn', text: t(AVERTISSEMENTS_TYPES[a] || a) }));
  }
  box.appendChild(el('div', { class: 'actions' }, [button('Copier le code', () => copy(code, 'Code copie'), { class: 'accent' })]));
  box.appendChild(el('pre', { class: 'pre', text: code }));
  return box;
}

/* ----------------------------- En-tetes de securite ----------------------- */
const REFERRERS = ['strict-origin-when-cross-origin', 'no-referrer', 'same-origin', 'strict-origin', 'origin-when-cross-origin', 'no-referrer-when-downgrade'];

function selection(cle, valeurs, etat, redessiner, libelles = {}) {
  const s = el('select', { dataset: { champ: 'sec-' + cle } });
  for (const v of valeurs) s.appendChild(el('option', { value: v, text: libelles[v] ? t(libelles[v]) : v, selected: v === etat.secOptions[cle] }));
  s.addEventListener('change', () => { etat.secOptions[cle] = s.value; redessiner(); });
  return s;
}
function caseACocher(cle, libelle, etat, redessiner) {
  const c = el('input', { type: 'checkbox', checked: !!etat.secOptions[cle], dataset: { champ: 'sec-' + cle } });
  c.addEventListener('change', () => { etat.secOptions[cle] = c.checked; redessiner(); });
  return el('label', { class: 'inline' }, [c, el('span', { text: t(libelle) })]);
}

export function panneauSecurite(entree, etat, redessiner) {
  const box = frag();
  box.appendChild(sec('En-tetes de securite', 'choisir, puis copier la configuration de son serveur'));
  if (!etat.secOptions) etat.secOptions = { ...OPTIONS_PAR_DEFAUT };
  const o = etat.secOptions;
  box.appendChild(el('div', { class: 'actions' }, [
    caseACocher('hsts', 'HSTS (https seulement)', etat, redessiner),
    caseACocher('hstsSous', 'sous-domaines compris', etat, redessiner),
    caseACocher('hstsPreload', 'preload', etat, redessiner),
    selection('hstsAge', ['31536000', '63072000', '15768000', '86400'], etat, redessiner, { 31536000: 'un an', 63072000: 'deux ans', 15768000: 'six mois', 86400: 'un jour (essai)' })
  ]));
  box.appendChild(el('div', { class: 'actions' }, [
    el('label', { class: 'inline' }, [el('span', { text: t('Politique de contenu (CSP)') }),
      selection('csp', ['self', 'strict', 'api', 'perso', 'aucune'], etat, redessiner, { self: 'tout depuis le site (self)', strict: 'stricte, a nonce', api: 'API JSON (rien a charger)', perso: 'la mienne', aucune: 'aucune' })]),
    caseACocher('cspRapportSeul', 'en rapport seulement (Report-Only)', etat, redessiner)
  ]));
  if (o.csp === 'perso') {
    const perso = el('textarea', { class: 'field', rows: '2', spellcheck: 'false', dataset: { champ: 'sec-csp-perso' }, placeholder: "default-src 'self'; img-src 'self' https:" });
    perso.value = o.cspPerso || '';
    perso.addEventListener('change', () => { o.cspPerso = perso.value; redessiner(); });
    box.appendChild(perso);
  }
  const rapport = el('input', { type: 'text', class: 'field', spellcheck: 'false', value: o.cspRapport || '',
    placeholder: t('adresse de rapport CSP (facultatif), par exemple https://example.com/csp'), dataset: { champ: 'sec-rapport' } });
  rapport.addEventListener('change', () => { o.cspRapport = rapport.value.trim(); redessiner(); });
  box.appendChild(rapport);
  box.appendChild(el('div', { class: 'actions' }, [
    el('label', { class: 'inline' }, [el('span', { text: t('Cadres') }), selection('cadres', ['DENY', 'SAMEORIGIN', 'aucun'], etat, redessiner, { DENY: 'interdits', SAMEORIGIN: 'meme origine', aucun: 'permis' })]),
    el('label', { class: 'inline' }, [el('span', { text: t('Referrer-Policy') }), selection('referrer', REFERRERS, etat, redessiner)])
  ]));
  box.appendChild(el('div', { class: 'actions' }, [
    el('label', { class: 'inline' }, [el('span', { text: t('COOP') }), selection('coop', ['same-origin', 'same-origin-allow-popups', 'aucun'], etat, redessiner, { aucun: 'aucun' })]),
    el('label', { class: 'inline' }, [el('span', { text: t('COEP') }), selection('coep', ['aucun', 'require-corp', 'credentialless'], etat, redessiner, { aucun: 'aucun' })]),
    el('label', { class: 'inline' }, [el('span', { text: t('CORP') }), selection('corp', ['same-origin', 'same-site', 'cross-origin', 'aucun'], etat, redessiner, { aucun: 'aucun' })])
  ]));
  box.appendChild(el('div', { class: 'actions' }, [
    caseACocher('nosniff', 'nosniff', etat, redessiner),
    caseACocher('permissions', 'fermer capteurs et API sensibles (Permissions-Policy)', etat, redessiner),
    caseACocher('oac', 'Origin-Agent-Cluster', etat, redessiner),
    caseACocher('cacheSensible', 'pages privees : no-store', etat, redessiner),
    caseACocher('retirer', 'retirer Server et X-Powered-By', etat, redessiner)
  ]));

  const recommandes = entetesRecommandes(o);
  box.appendChild(sec('En-tetes', recommandes.length));
  for (const r of recommandes) add(box, kv(r.nom, r.valeur + '  ·  ' + t(r.pourquoi), { copy: true }));
  if (o.csp === 'strict') box.appendChild(el('p', { class: 'note warn', text: t('{NONCE} : une valeur aleatoire neuve a chaque reponse, reprise dans chaque <script nonce="…">. Sans elle, la politique stricte bloque tous les scripts.') }));
  if (o.hstsPreload) box.appendChild(el('p', { class: 'note warn', text: t('preload : inscrivez ensuite le domaine sur hstspreload.org. Le retrait prend des mois : tous les sous-domaines doivent servir https.') }));
  if (o.coep === 'require-corp') box.appendChild(el('p', { class: 'note warn', text: t('require-corp bloque toute ressource d une autre origine qui ne l autorise pas (CORP ou CORS) : verifiez images, polices et scripts tiers.') }));

  const cible = el('select', { dataset: { champ: 'sec-cible' } });
  for (const c of CIBLES) cible.appendChild(el('option', { value: c.id, text: t(c.nom), selected: c.id === (etat.secCible || 'nginx') }));
  cible.addEventListener('change', () => { etat.secCible = cible.value; redessiner(); });
  const config = configurationPour(etat.secCible || 'nginx', o);
  box.appendChild(sec('Configuration'));
  box.appendChild(el('div', { class: 'actions' }, [cible, button('Copier la configuration', () => copy(config, 'Configuration copiee'), { class: 'accent' })]));
  box.appendChild(el('pre', { class: 'pre', text: config }));

  /* Des en-tetes de reponse colles : ce qui manque ou differe. */
  const actuels = lignesVersEntetes(entree);
  if (actuels.length >= 2) {
    const comparaison = comparerAuxEntetes(recommandes, actuels);
    box.appendChild(sec('Comparaison avec le texte de travail', tp('{n} absent(s)', { n: comparaison.filter(c => c.etat === 'absent').length })));
    for (const c of comparaison) {
      add(box, kv(c.nom, c.etat === 'absent' ? t('absent') : c.etat === 'conforme' ? t('conforme') : tp('autre valeur : {v}', { v: c.actuel }), { hl: c.etat === 'absent' }));
    }
    const annonces = actuels.filter(h => /^(server|x-powered-by|x-aspnet-version|x-aspnetmvc-version|x-generator)$/i.test(h.name));
    for (const h of annonces) add(box, kv(h.name, tp('annonce « {v} » : a retirer', { v: h.value }), { hl: true }));
  }
  return box;
}
