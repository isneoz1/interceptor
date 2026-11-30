/* Panneau « Surveillance » — SWIFT (by D4RK)
 *
 * Des sites, domaines, noms DNS et API revus a intervalle regulier par le
 * noyau (background/core/surveillance.js) : ce qui change, ce qui franchit
 * un seuil — certificat ou domaine qui expire, erreur — s inscrit dans
 * l historique et, si vous le permettez, s affiche en notification.
 */
import { el, frag, kv, sec, add, button, boutonConfirme } from '../lib/dom.js';
import { t, tp, te } from '../lib/i18n.js';
import { cmd, toast } from '../app.js';
import { clock } from '../lib/format.js';
import { envoiPermis, boutonAutoriser } from './tools-requete.js';
import { hoteDepuisTexte } from './tools-verifier.js';

const SORTES = [['site', 'un site (https, certificat, en-tetes)'], ['domaine', 'un domaine (enregistrement, expiration)'], ['dns', 'des enregistrements DNS'], ['api', 'une adresse d API (statut, temps)']];
const INTERVALLES = [[15, 'toutes les 15 minutes'], [60, 'toutes les heures'], [360, 'toutes les 6 heures'], [1440, 'tous les jours']];
const ALERTES = { injoignable: 'injoignable', erreur: 'reponse en erreur', certificat: 'certificat expirant sous 14 jours', domaine: 'domaine expirant sous 30 jours', statut: 'statut critique du domaine' };
const FAITS = { statut: 'Statut', urlFinale: 'Adresse finale', tls: 'TLS', certificatJusquau: 'Certificat valide jusqu au', joursCertificat: 'Jours restants du certificat',
  hsts: 'HSTS', csp: 'CSP', serveur: 'Serveur annonce', duree: 'Duree', expiration: 'Expiration', joursDomaine: 'Jours restants du domaine', statuts: 'Statuts',
  serveursDeNoms: 'Serveurs de noms', erreur: 'Erreur', A: 'A', AAAA: 'AAAA', MX: 'MX', NS: 'NS', TXT: 'TXT' };

/* La liste lue une fois pour toutes les vues ouvertes : redessiner ne la redemande pas. */
const memoire = { a: 0, elements: null, enPause: false, enCours: null };

async function charger(etat, redessiner) {
  const res = await cmd('surveillanceListe', {});
  memoire.a = Date.now();
  if (!res.error) { etat.survElements = res.elements; etat.survPause = res.enPause; memoire.elements = res.elements; memoire.enPause = res.enPause; }
  try { etat.survNotifications = globalThis.browser && browser.permissions ? await browser.permissions.contains({ permissions: ['notifications'] }) : false; }
  catch { etat.survNotifications = false; }
  redessiner();
}

const valeurFait = v => (v === true ? '✓' : v === false ? '—' : v == null || v === '' ? '—' : String(v));

export function panneauSurveillance(entree, etat, redessiner) {
  const box = frag();
  box.appendChild(sec('Surveillance', 'sites, domaines, DNS et API revus a intervalle regulier'));
  if (etat.survElements == null) {
    etat.survElements = memoire.elements || [];
    etat.survPause = memoire.enPause;
    if (!memoire.enCours && Date.now() - memoire.a > 5000) memoire.enCours = charger(etat, redessiner).catch(() => {}).finally(() => { memoire.enCours = null; });
  }
  if (!envoiPermis() || etat.survPause) {
    box.appendChild(el('p', { class: 'note warn', text: t('En pause : la surveillance n emet rien tant que le rejeu n est pas autorise.') }));
    box.appendChild(el('div', { class: 'actions' }, [boutonAutoriser(() => charger(etat, redessiner))]));
  }
  box.appendChild(el('p', { class: 'note', text:
    t('Ce sont les seules requetes que SWIFT envoie sans clic : celles que vous programmez ici, vers les cibles que vous donnez, sans vos cookies. Chacune apparait dans le tableau avec l en-tete X-Swift-Replay.') }));

  const sorte = el('select', { dataset: { champ: 'surv-sorte' } });
  for (const [v, l] of SORTES) sorte.appendChild(el('option', { value: v, text: t(l), selected: v === (etat.survSorte || 'site') }));
  sorte.addEventListener('change', () => { etat.survSorte = sorte.value; redessiner(); });
  if (etat.survCible == null) etat.survCible = hoteDepuisTexte(entree) || '';
  const cible = el('input', { type: 'text', class: 'field', spellcheck: 'false', value: etat.survCible || '',
    placeholder: (etat.survSorte || 'site') === 'api' ? t('adresse, par exemple https://api.example.com/sante') : t('nom de domaine, par exemple example.com'), dataset: { champ: 'surv-cible' } });
  cible.addEventListener('change', () => { etat.survCible = cible.value; });
  const intervalle = el('select', { dataset: { champ: 'surv-intervalle' } });
  for (const [v, l] of INTERVALLES) intervalle.appendChild(el('option', { value: String(v), text: t(l), selected: v === Number(etat.survIntervalle || 60) }));
  intervalle.addEventListener('change', () => { etat.survIntervalle = Number(intervalle.value); });
  box.appendChild(el('div', { class: 'actions' }, [sorte, cible, intervalle, button('Surveiller', async () => {
    etat.survCible = cible.value.trim();
    const res = await cmd('surveillanceAjouter', { sorte: etat.survSorte || 'site', cible: etat.survCible, intervalle: Number(etat.survIntervalle || 60) });
    if (res.error) return toast(te(res.error), false);
    toast(tp('Surveillance ajoutee : {c}', { c: res.element.cible }));
    if (envoiPermis()) await cmd('surveillanceLancer', { id: res.element.id });
    return charger(etat, redessiner);
  }, { class: 'accent' })]));
  if (!etat.survNotifications) {
    box.appendChild(el('div', { class: 'actions' }, [button('Autoriser les notifications', async () => {
      try {
        const ok = await browser.permissions.request({ permissions: ['notifications'] });
        etat.survNotifications = !!ok;
        toast(ok ? 'Notifications autorisees' : 'Notifications refusees', !!ok);
      } catch (e) { toast(te(e), false); }
      redessiner();
    })]));
  }

  const elements = etat.survElements || [];
  box.appendChild(sec('Surveillances', elements.length));
  if (!elements.length) box.appendChild(el('p', { class: 'note', text: t('Rien n est surveille. Choisissez quoi, une cible et un rythme, puis « Surveiller ».') }));
  for (const e of elements) {
    const d = e.dernier;
    const alertes = (d && d.alertes) || [];
    const carte = el('div', { class: 'find ' + (alertes.length ? 'warn' : 'info') }, [el('h4', { text: e.cible + '  ·  ' + t((SORTES.find(x => x[0] === e.sorte) || [0, e.sorte])[1]) })]);
    add(carte, kv('Rythme', t((INTERVALLES.find(x => x[0] === e.intervalle) || [0, String(e.intervalle)])[1])));
    add(carte, kv('Dernier releve', d ? clock(d.a) : t('pas encore'), { always: true }));
    add(carte, kv('Etat', e.actif ? (alertes.length ? alertes.map(a => t(ALERTES[a] || a)).join(', ') : t('rien a signaler')) : t('en pause'), { hl: alertes.length > 0 }));
    if (d) for (const [k, v] of Object.entries(d.faits)) add(carte, kv(t(FAITS[k] || k), valeurFait(v)));
    const historique = (e.historique || []).filter(h => !h.premier && (h.changements.length || h.alertes.length));
    if (historique.length) {
      const bloc = el('details', {}, [el('summary', { text: tp('Historique ({n})', { n: historique.length }) })]);
      for (const h of historique.filter((x, i) => i < 20)) {
        for (const c of h.changements) add(bloc, kv(clock(h.a) + '  ·  ' + t(FAITS[c.cle] || c.cle), (c.avant || '—') + '  →  ' + (c.apres || '—')));
        for (const a of h.alertes) add(bloc, kv(clock(h.a), t(ALERTES[a] || a), { hl: true }));
      }
      carte.appendChild(bloc);
    }
    const actions = el('div', { class: 'actions' });
    if (envoiPermis()) {
      actions.appendChild(button('Relever maintenant', async () => {
        const res = await cmd('surveillanceLancer', { id: e.id });
        if (res.error) toast(te(res.error), false);
        return charger(etat, redessiner);
      }));
    }
    actions.appendChild(button(e.actif ? 'Mettre en pause' : 'Reprendre', async () => {
      await cmd('surveillanceBasculer', { id: e.id, actif: !e.actif });
      return charger(etat, redessiner);
    }));
    actions.appendChild(boutonConfirme('surv-' + e.id, 'Retirer', tp('Retirer {c} ?', { c: e.cible }), async () => {
      await cmd('surveillanceRetirer', { id: e.id });
      return charger(etat, redessiner);
    }, { class: 'ghost' }));
    carte.appendChild(actions);
    box.appendChild(carte);
  }
  return box;
}
