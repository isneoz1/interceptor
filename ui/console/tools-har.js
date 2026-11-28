/* Panneau « Comparer deux HAR » — SWIFT (by D4RK)
 *
 * Le premier HAR est le texte de travail (ou un fichier), le second un
 * fichier ou un texte colle. Seul, un HAR donne son bilan : les requetes les
 * plus lentes et les plus lourdes, les erreurs, par hote et par type.
 * Ensemble, ils disent ce qui a change (lib/har-comparer.js).
 */
import { el, frag, kv, sec, add, button } from '../lib/dom.js';
import { t, tp, te } from '../lib/i18n.js';
import { toast } from '../app.js';
import { ms, bytes } from '../lib/format.js';
import { lireHar, comparerHar, bilanHar, ressembleHar } from '../lib/har-comparer.js';

const premiers = (liste, n) => liste.filter((x, k) => k < n);
const signe = n => (n > 0 ? '+' : n < 0 ? '−' : '±');
const ecart = (a, b, f) => f(a) + '  →  ' + f(b) + '  (' + signe(b - a) + f(Math.abs(b - a)) + ')';
const court = url => (url.length > 140 ? url.substring(0, 140) + '…' : url);

function choixFichier(cle, etat, redessiner) {
  const fichier = el('input', { type: 'file', accept: '.har,application/json', dataset: { champ: 'har-fichier-' + cle } });
  fichier.addEventListener('change', async () => {
    const f = fichier.files && fichier.files[0];
    if (!f) return;
    try {
      etat['har' + cle] = { nom: f.name, texte: await f.text() };
      redessiner();
    } catch (e) { toast(te(e), false); }
  });
  return fichier;
}

function lire(texte) {
  try { return { har: lireHar(texte) }; } catch (e) { return { erreur: e }; }
}

export function panneauHar(entree, etat, redessiner) {
  const box = frag();
  box.appendChild(sec('Comparer deux HAR', 'avant et apres : requetes, temps, poids, erreurs'));
  const actions = el('div', { class: 'actions' }, [
    el('label', { class: 'inline' }, [el('span', { text: t('HAR A') }), choixFichier('A', etat, redessiner)]),
    el('label', { class: 'inline' }, [el('span', { text: t('HAR B') }), choixFichier('B', etat, redessiner)])
  ]);
  const sansRequete = el('input', { type: 'checkbox', checked: !!etat.harSansRequete, dataset: { champ: 'har-sans-requete' } });
  sansRequete.addEventListener('change', () => { etat.harSansRequete = sansRequete.checked; redessiner(); });
  actions.appendChild(el('label', { class: 'inline' }, [sansRequete, el('span', { text: t('ignorer la chaine de requete') })]));
  if (etat.harA || etat.harB) actions.appendChild(button('Oublier les fichiers', () => { etat.harA = null; etat.harB = null; redessiner(); }, { class: 'ghost' }));
  box.appendChild(actions);
  const autre = el('textarea', { class: 'field', rows: '3', spellcheck: 'false', dataset: { champ: 'har-autre' },
    placeholder: t('second HAR, colle ici (ou choisissez un fichier)') });
  autre.value = etat.harAutre || '';
  autre.addEventListener('change', () => { etat.harAutre = autre.value; redessiner(); });
  box.appendChild(autre);

  const texteA = etat.harA ? etat.harA.texte : ressembleHar(entree) ? entree : '';
  const texteB = etat.harB ? etat.harB.texte : etat.harAutre || '';
  if (!texteA) {
    box.appendChild(el('p', { class: 'note', text:
      t('Mettez un HAR dans le texte de travail (ou choisissez un fichier A) : son bilan s affiche. Ajoutez un second HAR (fichier B ou texte colle) pour voir ce qui a change — requetes apparues ou disparues, statuts, plus lentes, plus lourdes, nouvelles erreurs. Les HAR exportes par SWIFT, Firefox, Chrome et Edge se lisent tous.') }));
    return box;
  }
  const a = lire(texteA);
  if (a.erreur) { box.appendChild(el('p', { class: 'note warn', text: t('HAR A illisible : ') + te(a.erreur) })); return box; }
  const b = texteB.trim() ? lire(texteB) : null;
  if (b && b.erreur) box.appendChild(el('p', { class: 'note warn', text: t('HAR B illisible : ') + te(b.erreur) }));

  if (!b || b.erreur) {
    const bl = bilanHar(a.har);
    const carte = el('div', { class: 'find info' }, [el('h4', { text: (etat.harA && etat.harA.nom) || t('HAR du texte de travail') })]);
    add(carte, kv('Requetes', bl.totaux.requetes, { always: true }));
    add(carte, kv('Transfere', bytes(bl.totaux.octets), { always: true }));
    add(carte, kv('Contenu decode', bytes(bl.totaux.poids)));
    add(carte, kv('Duree totale', ms(bl.totaux.duree), { always: true }));
    add(carte, kv('Erreurs', bl.totaux.erreurs, { hl: bl.totaux.erreurs > 0 }));
    add(carte, kv('Depuis le cache', bl.depuisCache));
    add(carte, kv('Outil', a.har.createur));
    box.appendChild(carte);
    box.appendChild(sec('Plus lentes'));
    for (const e of premiers(bl.plusLentes, 10)) add(box, kv(ms(e.temps), e.methode + ' ' + court(e.url), { copy: true }));
    box.appendChild(sec('Plus lourdes'));
    for (const e of premiers(bl.plusLourdes, 10)) add(box, kv(bytes(e.transfert), e.methode + ' ' + court(e.url), { copy: true }));
    if (bl.erreurs.length) {
      box.appendChild(sec('Erreurs', bl.erreurs.length));
      for (const e of premiers(bl.erreurs, 50)) add(box, kv(String(e.statut || t('echec')), e.methode + ' ' + court(e.url), { copy: true, hl: true }));
    }
    box.appendChild(sec('Par hote', bl.parHote.length));
    for (const g of premiers(bl.parHote, 30)) add(box, kv(g.nom, tp('{n} requete(s) · {o}', { n: g.n, o: bytes(g.octets) })));
    box.appendChild(sec('Par type', bl.parFamille.length));
    for (const g of bl.parFamille) add(box, kv(t(g.nom), tp('{n} requete(s) · {o}', { n: g.n, o: bytes(g.octets) })));
    box.appendChild(sec('Protocoles', bl.protocoles.length));
    for (const g of bl.protocoles) add(box, kv(g.nom || '—', tp('{n} requete(s) · {o}', { n: g.n, o: bytes(g.octets) })));
    return box;
  }

  const c = comparerHar(a.har, b.har, { sansRequete: !!etat.harSansRequete });
  const carte = el('div', { class: 'find info' }, [el('h4', { text: ((etat.harA && etat.harA.nom) || 'A') + '  →  ' + ((etat.harB && etat.harB.nom) || 'B') })]);
  add(carte, kv('Requetes', ecart(c.totaux.a.requetes, c.totaux.b.requetes, String), { always: true }));
  add(carte, kv('Transfere', ecart(c.totaux.a.octets, c.totaux.b.octets, bytes), { always: true }));
  add(carte, kv('Duree totale', ecart(c.totaux.a.duree, c.totaux.b.duree, ms), { always: true }));
  add(carte, kv('Erreurs', ecart(c.totaux.a.erreurs, c.totaux.b.erreurs, String), { hl: c.totaux.b.erreurs > c.totaux.a.erreurs }));
  add(carte, kv('Requetes communes', c.communes, { always: true }));
  box.appendChild(carte);
  const liste = (titre, entrees, valeur) => {
    if (!entrees.length) return;
    box.appendChild(sec(titre, entrees.length));
    for (const e of premiers(entrees, 50)) add(box, kv(valeur(e), e.methode + ' ' + court(e.url), { copy: true }));
  };
  liste('Nouvelles erreurs', c.nouvellesErreurs, e => String(e.statut || t('echec')));
  liste('Apparues dans B', c.ajoutees, e => String(e.statut));
  liste('Disparues de B', c.retirees, e => String(e.statut));
  if (c.statuts.length) {
    box.appendChild(sec('Statut change', c.statuts.length));
    for (const p of premiers(c.statuts, 50)) add(box, kv(p.a.statut + ' → ' + p.b.statut, p.b.methode + ' ' + court(p.b.url), { copy: true, hl: p.b.statut >= 400 }));
  }
  if (c.plusLentes.length) {
    box.appendChild(sec('Plus lentes dans B', c.plusLentes.length));
    for (const p of premiers(c.plusLentes, 20)) add(box, kv(ecart(p.a.temps, p.b.temps, ms), p.b.methode + ' ' + court(p.b.url), { copy: true }));
  }
  if (c.plusLourdes.length) {
    box.appendChild(sec('Plus lourdes dans B', c.plusLourdes.length));
    for (const p of premiers(c.plusLourdes, 20)) add(box, kv(ecart(p.a.transfert, p.b.transfert, bytes), p.b.methode + ' ' + court(p.b.url), { copy: true }));
  }
  box.appendChild(sec('Par hote', c.parHote.length));
  for (const g of premiers(c.parHote, 30)) add(box, kv(g.nom, tp('{a} → {b} requete(s) · {oa} → {ob}', { a: g.a.n, b: g.b.n, oa: bytes(g.a.octets), ob: bytes(g.b.octets) })));
  box.appendChild(sec('Par type', c.parFamille.length));
  for (const g of c.parFamille) add(box, kv(t(g.nom), tp('{a} → {b} requete(s) · {oa} → {ob}', { a: g.a.n, b: g.b.n, oa: bytes(g.a.octets), ob: bytes(g.b.octets) })));
  return box;
}
