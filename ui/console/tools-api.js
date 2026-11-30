/* Panneau « Explorer une API » — SWIFT (by D4RK)
 *
 * Une description OpenAPI ou Swagger — collee, ou recuperee a une adresse,
 * ou cherchee aux emplacements habituels d un site — lue en operations :
 * chacune s ouvre en parametres, corps d exemple, reponses et securite, et
 * un clic la prepare dans « Envoyer une requete », secrets en {{variables}}.
 * Sous la liste, le controle de la description (lib/openapi.js).
 */
import { el, frag, kv, sec, add, button } from '../lib/dom.js';
import { t, tp, te } from '../lib/i18n.js';
import { state, cmd, toast, copy, saveConfig } from '../app.js';
import { ecrireValeurJson } from '../lib/json-exact.js';
import {
  lireDescription, filtrerOperations, requeteDOperation, curlDOperation, controlerDescription, parEtiquette, ressembleOpenApi, reglesDeSimulation
} from '../lib/openapi.js';
import { envoiPermis, boutonAutoriser } from './tools-requete.js';
import { ouvrir } from './tools.js';

const LIMITE_AFFICHEES = 400;

function typeDe(schema) {
  if (!schema || typeof schema !== 'object') return '';
  if (schema.$ref) return String(schema.$ref).split('/').pop();
  const type = Array.isArray(schema.type) ? schema.type.join(' | ') : schema.type || '';
  if (type === 'array' && schema.items) return typeDe(schema.items) + '[]';
  return type + (schema.format ? ' (' + schema.format + ')' : '');
}

function detailOperation(desc, op, etat) {
  const hote = el('div');
  if (op.description) hote.appendChild(el('p', { class: 'note', text: op.description.length > 1200 ? op.description.substring(0, 1200) + '…' : op.description }));
  add(hote, kv('operationId', op.id, { copy: true }));
  if (op.deprecie) hote.appendChild(el('p', { class: 'note warn', text: t('Operation marquee comme depreciee.') }));
  for (const p of op.parametres) {
    add(hote, kv(p.nom + '  (' + p.dans + (p.requis ? ', ' + t('requis') : '') + ')',
      [typeDe(p.schema), p.exemple != null ? '= ' + (typeof p.exemple === 'object' ? ecrireValeurJson(p.exemple, '') : String(p.exemple)) : ''].filter(Boolean).join('  ') || '—', { always: true }));
  }
  if (op.corps) {
    add(hote, kv('Corps', (op.corps.types || []).join(', ') + (op.corps.requis ? '  ·  ' + t('requis') : ''), { always: true }));
    if (op.corps.exemple !== undefined && op.corps.exemple !== null) {
      hote.appendChild(el('pre', { class: 'pre', text: typeof op.corps.exemple === 'string' ? op.corps.exemple : ecrireValeurJson(op.corps.exemple, '  ') }));
    }
  }
  for (const r of op.reponses) add(hote, kv(tp('Reponse {code}', { code: r.code }), [r.description, (r.types || []).join(', ')].filter(Boolean).join('  ·  ') || '—', { always: true }));
  add(hote, kv('Authentification', op.securite.length ? op.securite.join(', ') : t('aucune'), { always: true }));
  const actions = el('div', { class: 'actions' });
  actions.appendChild(button('Preparer la requete', () => {
    const r = requeteDOperation(desc, op, { serveur: etat.apiServeur });
    etat.reqMethode = r.methode;
    etat.reqUrl = r.url;
    etat.reqEntetes = r.entetes;
    etat.reqCorps = r.corps;
    toast('Requete preparee dans « Envoyer une requete »');
    ouvrir('requete');
  }, { class: 'accent' }));
  actions.appendChild(button('Copier en cURL', () => copy(curlDOperation(desc, op, { serveur: etat.apiServeur }), 'Commande copiee')));
  hote.appendChild(actions);
  return hote;
}

export function panneauApi(entree, etat, redessiner) {
  const box = frag();
  box.appendChild(sec('Explorer une API', 'OpenAPI 3 ou Swagger 2, en JSON ou en YAML'));

  const colle = ressembleOpenApi(entree) ? entree : null;
  const champ = el('input', { type: 'text', class: 'field', spellcheck: 'false', value: etat.apiUrl || '',
    placeholder: t('adresse de la description, ou d un site pour la chercher'), dataset: { champ: 'api-url' } });
  champ.addEventListener('change', () => { etat.apiUrl = champ.value; });
  const actions = el('div', { class: 'actions' }, [champ]);
  if (!envoiPermis()) actions.appendChild(boutonAutoriser(redessiner));
  else {
    actions.appendChild(button(etat.apiEnCours ? 'Recuperation…' : 'Recuperer', async () => {
      if (etat.apiEnCours) return;
      etat.apiUrl = champ.value.trim();
      if (!etat.apiUrl) return toast('Adresse attendue', false);
      let chercher = false;
      try { chercher = new URL(etat.apiUrl).pathname === '/'; } catch { chercher = true; }
      etat.apiEnCours = true;
      etat.apiErreur = null;
      redessiner();
      const res = await cmd('recupererDescription', { url: etat.apiUrl, chercher });
      etat.apiEnCours = false;
      if (res.error) { etat.apiErreur = res.error; toast(te(res.error), false); redessiner(); return; }
      const trouve = res.resultat.essais.find(e => e.statut === 200 && ressembleOpenApi(e.corps));
      etat.apiEssais = res.resultat.essais;
      if (trouve) { etat.apiTexte = trouve.corps; etat.apiSource = trouve.urlFinale || trouve.url; }
      else etat.apiErreur = 'aucune description OpenAPI trouvee';
      redessiner();
    }, { class: 'accent' }));
  }
  box.appendChild(actions);
  if (etat.apiErreur) box.appendChild(el('p', { class: 'note warn', text: t('Echec : ') + te(etat.apiErreur) }));
  if (etat.apiEssais && etat.apiEssais.length > 1) {
    const essais = el('details', {}, [el('summary', { text: tp('{n} emplacement(s) essaye(s)', { n: etat.apiEssais.length }) })]);
    for (const e of etat.apiEssais) add(essais, kv(e.url, e.statut != null ? String(e.statut) : te(e.erreur || '')));
    box.appendChild(essais);
  }

  const texte = colle || etat.apiTexte;
  if (!texte) {
    box.appendChild(el('p', { class: 'note', text:
      t('Collez une description OpenAPI (openapi.json, swagger.yaml) dans le texte de travail, ou donnez son adresse — ou celle du site : SWIFT essaie /openapi.json, /swagger.json, /v3/api-docs et les autres emplacements habituels. Chaque operation se prepare ensuite en un clic dans « Envoyer une requete ».') }));
    return box;
  }
  let desc;
  try { desc = lireDescription(texte); }
  catch (e) { box.appendChild(el('p', { class: 'note warn', text: t('Description illisible : ') + te(e) })); return box; }

  const carte = el('div', { class: 'find info' }, [el('h4', { text: (desc.titre || t('API sans titre')) + (desc.versionApi ? '  ·  ' + desc.versionApi : '') })]);
  add(carte, kv('Format', desc.sorte + ' ' + desc.version));
  add(carte, kv('Source', colle ? t('texte de travail') : etat.apiSource, { copy: !colle }));
  add(carte, kv('Operations', desc.operations.length, { always: true }));
  add(carte, kv('Schemas', Object.keys(desc.schemas).length, { always: true }));
  add(carte, kv('Schemas de securite', Object.keys(desc.securites).map(n => n + ' (' + ((desc.securites[n] || {}).type || '?') + ')').join(', ')));
  /* Chaque operation simulee par une regle « mock », creee desactivee. */
  carte.appendChild(el('div', { class: 'actions' }, [button('Creer les simulations (regles)', async () => {
    const regles = reglesDeSimulation(desc, { serveur: etat.apiServeur });
    if (!regles.length) return toast('Aucune operation a simuler', false);
    const existantes = ((state.config && state.config.rules) || []).filter(x => !String(x.name || '').startsWith('OpenAPI — ') || !regles.some(n => n.name === x.name));
    const config = await saveConfig({ rules: [...existantes, ...regles] });
    if (config) toast(tp('{n} regle(s) de simulation creee(s), desactivees : activez-les dans la vue Regles', { n: regles.length }));
  })]));
  box.appendChild(carte);
  if (!desc.serveurs.includes(etat.apiServeur)) etat.apiServeur = desc.serveurs[0];
  const serveur = el('select', { dataset: { champ: 'api-serveur' } });
  for (const s of desc.serveurs) serveur.appendChild(el('option', { value: s, text: s, selected: s === etat.apiServeur }));
  serveur.addEventListener('change', () => { etat.apiServeur = serveur.value; });
  const filtre = el('input', { type: 'search', class: 'field', spellcheck: 'false', value: etat.apiFiltre || '',
    placeholder: t('filtrer : chemin, resume, etiquette'), dataset: { champ: 'api-filtre' } });
  filtre.addEventListener('change', () => { etat.apiFiltre = filtre.value; redessiner(); });
  box.appendChild(el('div', { class: 'actions' }, [serveur, filtre]));

  const choisies = filtrerOperations(desc.operations, etat.apiFiltre);
  let montrees = 0;
  for (const g of parEtiquette(choisies)) {
    box.appendChild(sec(g.tag || 'Sans etiquette', g.operations.length));
    for (const op of g.operations) {
      if (montrees++ >= LIMITE_AFFICHEES) break;
      const bloc = el('details', { class: 'operation' });
      bloc.appendChild(el('summary', { text: op.methode + '  ' + op.chemin + (op.resume ? '  —  ' + op.resume : '') + (op.deprecie ? '  ·  ' + t('depreciee') : '') }));
      let construit = false;
      bloc.addEventListener('toggle', () => {
        if (!bloc.open || construit) return;
        construit = true;
        bloc.appendChild(detailOperation(desc, op, etat));
      });
      box.appendChild(bloc);
    }
  }
  if (choisies.length > LIMITE_AFFICHEES) box.appendChild(el('p', { class: 'note', text: tp('{n} operations de plus : filtrez pour les voir.', { n: choisies.length - LIMITE_AFFICHEES }) }));
  if (!choisies.length) box.appendChild(el('p', { class: 'note', text: t('Aucune operation ne correspond au filtre.') }));

  const constats = controlerDescription(desc);
  box.appendChild(sec('Controle de la description', constats.length));
  if (!constats.length) box.appendChild(el('p', { class: 'note', text: t('Rien a signaler.') }));
  for (const c of constats.filter((x, k) => k < 300)) box.appendChild(el('p', { class: c.grave ? 'note warn' : 'note', text: tp(c.cle, c.valeurs || {}) }));
  return box;
}
