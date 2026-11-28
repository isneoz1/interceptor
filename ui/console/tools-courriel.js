/* Panneau « En-tetes d un e-mail » — SWIFT (by D4RK)
 *
 * Les en-tetes d un message colles dans le texte de travail : le bilan
 * d authentification, les indices d usurpation, le parcours de serveur en
 * serveur avec ses delais, l avis de l antispam (lib/courriel.js). Un clic
 * mene l adresse d origine a « Whois (RDAP) », un domaine a « Resolution
 * DNS » pour lire son SPF et son DMARC.
 */
import { el, frag, kv, sec, add, button } from '../lib/dom.js';
import { t, tp } from '../lib/i18n.js';
import { ms } from '../lib/format.js';
import { bilanCourriel, ressembleCourriel, SFV, CAT, sensScl } from '../lib/courriel.js';
import { ouvrir } from './tools.js';

const dateUtc = v => (v ? new Date(v).toISOString().replace('T', ' ').replace(/\.\d+Z$/, ' UTC') : '—');
const RESULTATS_BONS = new Set(['pass']);

function ligneResultat(hote, libelle, r, detail) {
  if (!r) { add(hote, kv(libelle, t('absent'), { always: true })); return; }
  add(hote, kv(libelle, r.resultat + (detail ? '  ·  ' + detail : ''), { hl: !RESULTATS_BONS.has(r.resultat) }));
}

export function panneauCourriel(entree, etat, redessiner) {
  const box = frag();
  box.appendChild(sec('En-tetes d un e-mail', 'd ou vient un message, et peut-on le croire'));
  if (!String(entree || '').trim() || (!ressembleCourriel(entree) && !/^(received|from|return-path):/im.test(entree))) {
    box.appendChild(el('p', { class: 'note', text:
      t('Collez les en-tetes d un message dans le texte de travail — Gmail : ⋮ puis « Afficher l original » ; Outlook : « Afficher la source du message » ; Thunderbird : Ctrl+U. SWIFT lit SPF, DKIM, DMARC et ARC, l alignement des domaines, le parcours de serveur en serveur et ses delais, l avis de l antispam de Microsoft, et signale les indices d usurpation. Rien ne part sur le reseau.') }));
    return box;
  }
  const b = bilanCourriel(entree);

  const carte = el('div', { class: 'find info' }, [el('h4', { text: b.sujet || t('(sans objet)') })]);
  if (b.de) add(carte, kv('De', (b.de.nom ? b.de.nom + '  <' + b.de.adresse + '>' : b.de.adresse), { copy: true, hl: true }));
  if (b.repondreA) add(carte, kv('Repondre a', b.repondreA.adresse, { copy: true }));
  if (b.cheminRetour) add(carte, kv('Adresse de retour', b.cheminRetour.adresse, { copy: true }));
  add(carte, kv('A', b.a, { copy: true }));
  add(carte, kv('Date', b.date ? dateUtc(b.date) : null));
  add(carte, kv('Message-ID', b.messageId, { copy: true }));
  add(carte, kv('Logiciel d envoi', b.client));
  add(carte, kv('Adresse IP d origine', b.ipOrigine, { copy: true, hl: !!b.ipOrigine }));
  box.appendChild(carte);

  const authentification = el('div', { class: 'find' }, [el('h4', { text: t('Authentification') })]);
  ligneResultat(authentification, 'SPF', b.spf, b.domaineSpf ? tp('domaine {d}', { d: b.domaineSpf }) + (b.alignementSpf ? '  ·  ' + tp('aligne ({a})', { a: t(b.alignementSpf) }) : '  ·  ' + t('non aligne')) : '');
  if (!b.dkim.length) add(authentification, kv('DKIM', b.signatures.length ? tp('{n} signature(s), resultat absent', { n: b.signatures.length }) : t('absent'), { always: true, hl: !b.signatures.length }));
  for (const d of b.dkim) {
    const domaine = (d.proprietes['header.d'] || d.proprietes['header.i'] || '').replace(/^.*@/, '');
    const al = b.alignementDkim.find(x => x.domaine === domaine);
    ligneResultat(authentification, 'DKIM', d, [domaine && tp('domaine {d}', { d: domaine }), d.proprietes['header.s'] && tp('selecteur {s}', { s: d.proprietes['header.s'] }),
      al ? (al.alignement ? tp('aligne ({a})', { a: t(al.alignement) }) : t('non aligne')) : ''].filter(Boolean).join('  ·  '));
  }
  ligneResultat(authentification, 'DMARC', b.dmarc, [b.dmarc && b.dmarc.proprietes['header.from'], b.dmarc && (b.dmarc.proprietes.action || b.dmarc.proprietes['policy.dmarc'])].filter(Boolean).join('  ·  '));
  if (b.arc || b.arcSceaux.length) ligneResultat(authentification, 'ARC', b.arc || { resultat: tp('{n} sceau(x)', { n: b.arcSceaux.length }) }, b.arcSceaux.length ? tp('{n} relais', { n: b.arcSceaux.length }) : '');
  if (b.compauth) ligneResultat(authentification, 'compauth', b.compauth, b.compauth.proprietes.reason ? tp('raison {r}', { r: b.compauth.proprietes.reason }) : '');
  if (b.auth[0] && b.auth[0].serveur) add(authentification, kv('Juge par', b.auth[0].serveur));
  box.appendChild(authentification);

  box.appendChild(sec('Indices', b.indices.length));
  if (!b.indices.length) box.appendChild(el('p', { class: 'note', text: t('Aucun indice d usurpation dans les en-tetes.') }));
  for (const i of b.indices) box.appendChild(el('p', { class: i.grave ? 'note warn' : 'note', text: (i.grave ? '⚠  ' : '·  ') + tp(i.cle, i.valeurs) }));

  const actions = el('div', { class: 'actions' });
  if (b.ipOrigine) actions.appendChild(button('Qui possede l adresse d origine ?', () => { etat.rdapRequete = b.ipOrigine; ouvrir('rdap'); }));
  if (b.de && b.de.domaine) actions.appendChild(button(tp('SPF et DMARC de {d}', { d: b.de.domaine }), () => { etat.dnsNom = b.de.domaine; etat.dnsMode = 'doh'; etat.dnsType = 'TXT'; ouvrir('dns'); }));
  if (actions.childNodes.length) box.appendChild(actions);

  box.appendChild(sec('Parcours', tp('{n} serveur(s)', { n: b.sauts.length })));
  b.sauts.forEach((s, k) => {
    const etape = el('div', { class: 'find' }, [el('h4', { text: tp('Saut {n}', { n: k + 1 }) + '  ·  ' + (s.par || '?') })]);
    add(etape, kv('Depuis', s.deComplet || s.de));
    add(etape, kv('Adresse IP', s.ip, { copy: true }));
    add(etape, kv('Protocole', s.avec + (s.authentifie ? '  ·  ' + t('expediteur authentifie') : '')));
    add(etape, kv('Chiffre', s.tls ? (s.versionTls ? 'TLS ' + s.versionTls : t('oui')) : t('non'), { hl: !s.tls }));
    add(etape, kv('Recu le', s.date ? dateUtc(s.date) : s.dateTexte));
    if (s.delai != null) add(etape, kv('Delai depuis le saut precedent', ms(Math.max(0, s.delai)), { hl: s.delai > 300000 }));
    box.appendChild(etape);
  });

  const a = b.antispam;
  if (a.microsoft || a.scl != null || a.spamassassin || a.score) {
    const anti = el('div', { class: 'find' }, [el('h4', { text: t('Antispam') })]);
    if (a.scl != null) add(anti, kv('SCL (Microsoft)', a.scl + '  ·  ' + t(sensScl(a.scl))));
    if (a.microsoft) {
      const m = a.microsoft;
      if (m.SFV) add(anti, kv('SFV', m.SFV + (SFV.has(m.SFV) ? '  ·  ' + t(SFV.get(m.SFV)) : '')));
      if (m.CAT) add(anti, kv('CAT', m.CAT + (CAT.has(m.CAT) ? '  ·  ' + t(CAT.get(m.CAT)) : ''), { hl: m.CAT !== 'NONE' }));
      add(anti, kv('Pays de l expediteur', m.CTRY));
      add(anti, kv('Adresse IP vue par Microsoft', m.CIP, { copy: true }));
      add(anti, kv('Nom inverse', m.PTR));
      add(anti, kv('Langue', m.LANG));
      if (m.IPV) add(anti, kv('IPV', m.IPV === 'NLI' ? t('adresse sur aucune liste de reputation') : m.IPV === 'CAL' ? t('adresse autorisee par l administrateur') : m.IPV));
    }
    if (a.bcl) add(anti, kv('BCL (courrier en nombre)', a.bcl));
    add(anti, kv('SpamAssassin', a.spamassassin));
    add(anti, kv('Score', a.score));
    box.appendChild(anti);
  }
  if (b.signatures.length) {
    box.appendChild(sec('Signatures DKIM', b.signatures.length));
    for (const s of b.signatures) {
      add(box, kv(tp('{d} · selecteur {s}', { d: s.d || '?', s: s.s || '?' }), [s.a, s.c, s.h ? tp('{n} en-tete(s) signes', { n: s.h.split(':').length }) : '',
        s.t ? dateUtc(Number(s.t) * 1000) : ''].filter(Boolean).join('  ·  ')));
    }
  }
  const tousLes = el('details', {}, [el('summary', { text: tp('Tous les en-tetes ({n})', { n: b.entetes.length }) })]);
  let construit = false;
  tousLes.addEventListener('toggle', () => {
    if (!tousLes.open || construit) return;
    construit = true;
    for (const h of b.entetes) add(tousLes, kv(h.nom, h.valeur, { copy: true }));
  });
  box.appendChild(tousLes);
  return box;
}
