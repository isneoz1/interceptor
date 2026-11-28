/* Panneau « Signature de webhook » — SWIFT (by D4RK)
 *
 * Une requete de webhook recue — en-tetes et corps, colles ou envoyes depuis
 * le tableau — et le secret partage : la signature est recalculee et
 * comparee, l horodatage juge selon la tolerance du service. Dans l autre
 * sens, un corps signe comme le ferait le service, pret a envoyer a son
 * propre point d entree (lib/webhooks.js).
 */
import { el, frag, kv, sec, add, button } from '../lib/dom.js';
import { t, tp, te } from '../lib/i18n.js';
import { toast, copy } from '../app.js';
import { FOURNISSEURS, fournisseur, detecterFournisseur, verifierWebhook, signerWebhook, lireRequeteBrute } from '../lib/webhooks.js';
import { ouvrir } from './tools.js';

export function panneauWebhook(entree, etat, redessiner) {
  const box = frag();
  box.appendChild(sec('Signature de webhook', 'verifier un webhook recu, ou en signer un pour tester'));
  const req = lireRequeteBrute(entree);
  const detecte = detecterFournisseur(req.entetes, req.corps);
  if (!etat.whFournisseur || (detecte && etat.whDetecte !== detecte)) { etat.whFournisseur = detecte || etat.whFournisseur || 'github'; etat.whDetecte = detecte; }
  const f = fournisseur(etat.whFournisseur);

  const choix = el('select', { dataset: { champ: 'wh-fournisseur' } });
  for (const x of FOURNISSEURS) choix.appendChild(el('option', { value: x.id, text: x.nom, selected: x.id === etat.whFournisseur }));
  choix.addEventListener('change', () => { etat.whFournisseur = choix.value; etat.whResultat = null; redessiner(); });
  const secret = el('input', { type: 'password', class: 'field', spellcheck: 'false', autocomplete: 'off', value: etat.whSecret || '',
    placeholder: f && f.clePublique ? t('cle publique du service') : t('secret partage (signing secret)'), dataset: { champ: 'wh-secret' } });
  secret.addEventListener('change', () => { etat.whSecret = secret.value; });
  box.appendChild(el('div', { class: 'actions' }, [choix, secret]));
  if (detecte) box.appendChild(el('p', { class: 'note', text: tp('Reconnu a ses en-tetes : {f}.', { f: fournisseur(detecte).nom }) }));
  if (f && f.besoinUrl) {
    const url = el('input', { type: 'text', class: 'field', spellcheck: 'false', value: etat.whUrl || '',
      placeholder: t('adresse complete du point d entree, telle que le service l appelle'), dataset: { champ: 'wh-url' } });
    url.addEventListener('change', () => { etat.whUrl = url.value.trim(); });
    box.appendChild(url);
  }

  add(box, kv('En-tetes lus', req.entetes.length, { always: true }));
  add(box, kv('Corps', tp('{n} octets', { n: new TextEncoder().encode(req.corps).length }), { always: true }));

  const actions = el('div', { class: 'actions' });
  actions.appendChild(button('Verifier la signature', async () => {
    etat.whSecret = secret.value;
    if (!etat.whSecret) return toast('Secret vide', false);
    try {
      etat.whResultat = await verifierWebhook({ id: etat.whFournisseur, secret: etat.whSecret, corps: req.corps, entetes: req.entetes,
        url: etat.whUrl || '', methode: req.methode || 'POST' });
    } catch (e) { etat.whResultat = { erreur: e }; }
    redessiner();
  }, { class: 'accent' }));
  if (f && f.signer && !f.clePublique && f.id !== 'mailgun') {
    actions.appendChild(button('Signer ce corps', async () => {
      etat.whSecret = secret.value;
      if (!etat.whSecret) return toast('Secret vide', false);
      try { etat.whSignes = await signerWebhook({ id: etat.whFournisseur, secret: etat.whSecret, corps: req.corps, url: etat.whUrl || '', methode: req.methode || 'POST' }); }
      catch (e) { toast(te(e), false); }
      redessiner();
    }));
  }
  box.appendChild(actions);

  const r = etat.whResultat;
  if (r && r.erreur) box.appendChild(el('p', { class: 'note warn', text: te(r.erreur) }));
  else if (r) {
    const carte = el('div', { class: 'find ' + (r.ok && !r.perime ? 'info' : 'warn') }, [
      el('h4', { text: r.ok ? (r.perime ? t('Signature juste, mais horodatage hors tolerance') : t('Signature valide')) : t('Signature invalide') })
    ]);
    add(carte, kv('Recue', r.recu, { copy: true }));
    add(carte, kv('Attendue', r.attendu, { copy: true, hl: !r.ok }));
    if (r.age != null && Number.isFinite(r.age)) add(carte, kv('Age du message', tp('{n} s', { n: r.age }) + (r.tolerance ? '  ·  ' + tp('tolerance {n} s', { n: r.tolerance }) : ''), { hl: r.perime }));
    if (r.raison) carte.appendChild(el('p', { class: 'note', text: te(r.raison) }));
    if (!r.ok) {
      carte.appendChild(el('p', { class: 'note', text: t('Causes frequentes : corps reformate (JSON remis en forme, CRLF devenu LF), secret de test au lieu du secret de production, signature lue sur le mauvais en-tete, corps lu apres un decodage. Le calcul porte sur les octets exacts recus.') }));
    }
    box.appendChild(carte);
  }
  if (etat.whSignes && etat.whSignes.length) {
    const lignes = etat.whSignes.map(h => h.name + ': ' + h.value).join('\n');
    const carte = el('div', { class: 'find' }, [el('h4', { text: t('En-tetes a envoyer') }), el('pre', { class: 'pre', text: lignes })]);
    carte.appendChild(el('div', { class: 'actions' }, [
      button('Copier', () => copy(lignes, 'En-tetes copies')),
      button('Preparer l envoi', () => {
        etat.reqMethode = 'POST';
        etat.reqUrl = etat.whUrl || 'https://';
        etat.reqEntetes = 'Content-Type: application/json\n' + lignes;
        etat.reqCorps = req.corps;
        ouvrir('requete');
      })
    ]));
    box.appendChild(carte);
  }
  if (!String(entree || '').trim()) {
    box.appendChild(el('p', { class: 'note', text:
      t('Collez la requete recue (en-tetes, ligne vide, corps) ou envoyez-la depuis le tableau. GitHub, GitLab, Stripe, Slack, Shopify, Standard Webhooks (Svix, Clerk, Resend), Twilio, Zoom, Paddle, Twitch, Calendly, HubSpot, Square, Typeform, Linear, Dropbox, Sentry, Coinbase, Vercel, Intercom, Bitbucket, WooCommerce, Asana, Mailgun, Discord et SendGrid. Le secret reste dans la page.') }));
  }
  return box;
}
