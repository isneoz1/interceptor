/* Panneaux « Confidentialite d un site » et « Performance d une page » — SWIFT (by D4RK)
 *
 * Tous deux lisent la capture, sans rien envoyer : un site choisi parmi ceux
 * dont la capture a vu des pages, ses requetes, et leur detail lu en un
 * appel au noyau (lib/analyse-site.js).
 */
import { el, frag, kv, sec, add, button } from '../lib/dom.js';
import { t, tp } from '../lib/i18n.js';
import { state, cmd, copy } from '../app.js';
import { bytes, ms } from '../lib/format.js';
import { sitesCaptures, requetesDuSite, rapportConfidentialite, rapportPerformance, siteDHote, estTiers } from '../lib/analyse-site.js';
import { hoteDepuisTexte } from './tools-verifier.js';

const premiers = (liste, n) => liste.filter((x, k) => k < n);
const resumes = () => [...state.records.values()];

/* Le site choisi : celui du texte de travail s il a ete capture, sinon le plus charge. */
function choixDuSite(entree, etat, cle, redessiner) {
  const sites = sitesCaptures(resumes());
  const duTexte = siteDHote(hoteDepuisTexte(entree));
  if (!etat[cle] || !sites.some(s => s.site === etat[cle])) etat[cle] = (sites.find(s => s.site === duTexte) || sites[0] || {}).site || '';
  const choix = el('select', { dataset: { champ: cle } });
  for (const s of sites) choix.appendChild(el('option', { value: s.site, text: tp('{site} — {n} requete(s)', { site: s.site, n: s.requetes }), selected: s.site === etat[cle] }));
  choix.addEventListener('change', () => { etat[cle] = choix.value; redessiner(); });
  return { sites, choix };
}

/* Le detail des requetes voulues, lu une fois par site et par etat de la capture. */
function details(etat, cle, ids, redessiner) {
  const signature = ids.length + ':' + (ids[ids.length - 1] || '');
  const cache = etat[cle];
  if (cache && cache.signature === signature) return cache.parId;
  if (!cache || cache.signature !== signature) {
    etat[cle] = { signature, parId: new Map(), enCours: true };
    cmd('detailsLot', { ids }).then(r => {
      if (etat[cle] && etat[cle].signature === signature) {
        etat[cle] = { signature, parId: new Map(((r && r.records) || []).map(x => [x.id, x])), enCours: false };
        redessiner();
      }
    }).catch(() => {});
  }
  return etat[cle].parId;
}

const SANS_CAPTURE = 'Aucune page capturee : visitez le site avec SWIFT ouvert (capture active), puis revenez ici. Rien n est envoye pour ce bilan, tout se lit dans la capture.';

/* ----------------------------- Confidentialite ---------------------------- */
export function panneauConfidentialite(entree, etat, redessiner) {
  const box = frag();
  box.appendChild(sec('Confidentialite d un site', 'les tiers contactes, et ce qu ils apprennent de vous'));
  const { sites, choix } = choixDuSite(entree, etat, 'confSite', redessiner);
  if (!sites.length) { box.appendChild(el('p', { class: 'note', text: t(SANS_CAPTURE) })); return box; }
  box.appendChild(el('div', { class: 'actions' }, [choix]));
  const site = etat.confSite;
  const requetes = requetesDuSite(resumes(), site);
  const tiers = requetes.filter(r => estTiers(r, site)).map(r => r.id);
  const parId = details(etat, 'confDetails', tiers, redessiner);
  const r = rapportConfidentialite(resumes(), site, parId);
  const carte = el('div', { class: 'find ' + (r.traqueurs.length ? 'warn' : 'info') }, [el('h4', { text: site })]);
  add(carte, kv('Requetes', r.requetes, { always: true }));
  add(carte, kv('Vers des tiers', tp('{n} requete(s), {d} domaine(s)', { n: r.tiers, d: r.domaines.length }), { always: true }));
  add(carte, kv('Traqueurs reconnus par Firefox', r.traqueurs.length, { always: true, hl: r.traqueurs.length > 0 }));
  add(carte, kv('Cookies poses par des tiers', r.cookiesTiers, { always: true, hl: r.cookiesTiers > 0 }));
  if (r.empreinte.length) add(carte, kv('Scripts d empreinte du navigateur', r.empreinte.join(', '), { hl: true }));
  if (etat.confDetails && etat.confDetails.enCours) carte.appendChild(el('p', { class: 'note', text: t('Lecture du detail des requetes tierces…') }));
  box.appendChild(carte);
  if (r.envois.length) {
    box.appendChild(sec('Ce qui part chez des tiers', r.envois.length));
    for (const e of r.envois) add(box, kv(t(e.sorte), e.domaines.join(', '), { hl: /courriel|telephone|position|page/.test(e.sorte) }));
  } else if (r.detailsLus) box.appendChild(el('p', { class: 'note', text: t('Aucune donnee personnelle reconnue dans les requetes tierces.') }));
  box.appendChild(sec('Domaines tiers', r.domaines.length));
  for (const d of premiers(r.domaines, 80)) {
    const ligne = el('div', { class: 'find' + (d.categories.length ? ' warn' : '') }, [el('h4', { text: d.domaine })]);
    add(ligne, kv('Requetes', tp('{n} · {o}', { n: d.requetes, o: bytes(d.octets) })));
    if (d.categories.length) add(ligne, kv('Categorie Firefox', d.categories.map(c => t(c)).join(', '), { hl: true }));
    if (d.cookiesPoses) add(ligne, kv('Cookies poses', d.cookiesPoses));
    if (d.donnees.length) add(ligne, kv('Recoit', d.donnees.map(x => t(x.sorte) + (x.n > 1 ? ' (' + x.n + ')' : '')).join(', '), { hl: true }));
    add(ligne, kv('Hotes', d.hotes.join(', ')));
    box.appendChild(ligne);
  }
  box.appendChild(el('div', { class: 'actions' }, [button('Copier la liste des tiers', () => copy(r.domaines.map(d => d.domaine + '\t' + d.requetes + '\t' + d.categories.join(',')).join('\n'), 'Liste copiee'))]));
  return box;
}

/* ------------------------------- Performance ------------------------------ */
const COULEURS = { document: '#58a6ff', script: '#d29922', 'feuille de style': '#a371f7', image: '#2ea043', police: '#db61a2', donnees: '#8b949e', media: '#1f6feb', autre: '#6e7681' };

export function panneauPerformance(entree, etat, redessiner) {
  const box = frag();
  box.appendChild(sec('Performance d une page', 'la cascade de chargement, et ce qui ralentit'));
  const { sites, choix } = choixDuSite(entree, etat, 'perfSite', redessiner);
  if (!sites.length) { box.appendChild(el('p', { class: 'note', text: t(SANS_CAPTURE) })); return box; }
  box.appendChild(el('div', { class: 'actions' }, [choix]));
  const ids = requetesDuSite(resumes(), etat.perfSite).map(r => r.id);
  const parId = details(etat, 'perfDetails', ids, redessiner);
  const r = rapportPerformance(resumes(), etat.perfSite, parId);
  if (!r) { box.appendChild(el('p', { class: 'note', text: t(SANS_CAPTURE) })); return box; }
  const carte = el('div', { class: 'find info' }, [el('h4', { text: r.site })]);
  add(carte, kv('Requetes', r.requetes, { always: true }));
  add(carte, kv('Transfere', bytes(r.octets), { always: true }));
  add(carte, kv('Duree du chargement', ms(r.duree), { always: true }));
  add(carte, kv('Premier octet du document', r.ttfb != null ? ms(r.ttfb) : null));
  add(carte, kv('Part des tiers', r.partTiers + ' %'));
  add(carte, kv('Depuis le cache', r.depuisCache));
  if (etat.perfDetails && etat.perfDetails.enCours) carte.appendChild(el('p', { class: 'note', text: t('Lecture du detail des requetes…') }));
  box.appendChild(carte);
  box.appendChild(sec('A ameliorer', r.constats.length));
  if (!r.constats.length) box.appendChild(el('p', { class: 'note', text: r.detailsLus ? t('Rien a signaler.') : t('Lecture du detail des requetes…') }));
  for (const c of r.constats) {
    const bloc = el('div', { class: 'find warn' }, [el('h4', { text: tp(c.cle, { n: c.liste.length }) }), el('p', { class: 'note', text: t(c.conseil) })]);
    for (const u of premiers(c.liste, 8)) add(bloc, kv('·', u, { copy: true }));
    if (c.liste.length > 8) bloc.appendChild(el('p', { class: 'note', text: tp('{n} de plus.', { n: c.liste.length - 8 }) }));
    box.appendChild(bloc);
  }
  box.appendChild(sec('Par type', r.parType.length));
  for (const g of r.parType) add(box, kv(t(g.type), tp('{n} requete(s) · {o}', { n: g.requetes, o: bytes(g.octets) })));
  box.appendChild(sec('Cascade', tp('{n} premieres requetes', { n: Math.min(150, r.cascade.length) })));
  const total = Math.max(1, r.duree);
  const cascade = el('div', { class: 'cascade' });
  for (const c of premiers(r.cascade, 150)) {
    let nom = c.url;
    try { const u = new URL(c.url); nom = u.pathname.split('/').pop() || u.hostname; } catch { /* adresse brute */ }
    const gauche = Math.min(99, (c.debut / total) * 100);
    const largeur = Math.max(0.5, Math.min(100 - gauche, (c.duree / total) * 100));
    cascade.appendChild(el('div', { class: 'kv', title: c.url }, [
      el('span', { text: (nom.length > 34 ? nom.substring(0, 34) + '…' : nom) }),
      el('b', { style: 'position:relative;display:block;min-height:10px;width:100%;' }, [
        el('i', { style: 'position:absolute;top:2px;height:8px;border-radius:2px;left:' + gauche.toFixed(2) + '%;width:' + largeur.toFixed(2) + '%;background:' + (COULEURS[c.type] || COULEURS.autre) + ';' + (c.tiers ? 'opacity:.6;' : '') })
      ])
    ]));
  }
  box.appendChild(cascade);
  box.appendChild(el('p', { class: 'note', text: t('Barres pales : tiers. Les durees sont celles que la capture a mesurees, du premier evenement de la requete au dernier.') }));
  return box;
}
