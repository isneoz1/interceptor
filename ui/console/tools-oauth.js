/* Panneau « Connexions OAuth » — SWIFT (by D4RK)
 *
 * Les connexions OAuth 2.0 et OpenID Connect de la capture — ou d un HAR
 * colle — remises dans l ordre, chacune avec ses etapes et ce qui ne va pas
 * (lib/oauth-flux.js). Rien n est envoye.
 */
import { el, frag, kv, sec, add, button } from '../lib/dom.js';
import { t, tp } from '../lib/i18n.js';
import { state, cmd, toast } from '../app.js';
import { clock } from '../lib/format.js';
import { candidatesOAuth, analyserConnexions, enregistrementsDeHar } from '../lib/oauth-flux.js';
import { ressembleHar } from '../lib/har-comparer.js';

const ETAPES = { autorisation: 'demande d autorisation', par: 'demande poussee (PAR)', retour: 'retour sur redirect_uri', jeton: 'echange contre les jetons',
  userinfo: 'informations utilisateur', decouverte: 'document de decouverte', jwks: 'jeu de cles' };

function ouvrirDansLeDetail(id) {
  document.dispatchEvent(new CustomEvent('ic:goto', { detail: { view: 'requests', id } }));
}

export function panneauOauth(entree, etat, redessiner) {
  const box = frag();
  box.appendChild(sec('Connexions OAuth', 'OAuth 2.0 et OpenID Connect, de la demande aux jetons'));
  const har = ressembleHar(entree);
  const actions = el('div', { class: 'actions' });
  actions.appendChild(button(etat.oauthEnCours ? 'Analyse…' : 'Analyser la capture', async () => {
    if (etat.oauthEnCours) return;
    etat.oauthEnCours = true;
    redessiner();
    const ids = candidatesOAuth([...state.records.values()]).map(r => r.id);
    const lot = ids.length ? await cmd('detailsLot', { ids }) : { records: [] };
    etat.oauthResultat = await analyserConnexions((lot && lot.records) || []);
    etat.oauthSource = 'capture';
    etat.oauthEnCours = false;
    redessiner();
  }, { class: 'accent' }));
  if (har) {
    actions.appendChild(button('Analyser le HAR du texte de travail', async () => {
      try {
        etat.oauthResultat = await analyserConnexions(enregistrementsDeHar(entree));
        etat.oauthSource = 'har';
      } catch (e) { toast(String((e && e.message) || e), false); }
      redessiner();
    }));
  }
  box.appendChild(actions);
  const r = etat.oauthResultat;
  if (!r) {
    box.appendChild(el('p', { class: 'note', text:
      t('Connectez-vous a un site (« Se connecter avec… », un SSO) avec la capture active, puis « Analyser la capture » : chaque connexion est reconstruite — demande, retour, echange du code, jetons — et jugee : state, PKCE, flux implicite, jeton dans une adresse, nonce, audience, emetteur et signature de l id_token. Un HAR colle se lit aussi.') }));
    return box;
  }
  if (r.sansCorps) box.appendChild(el('p', { class: 'note warn', text: t('Des corps de reponse manquent : activez la capture des corps (Reglages) pour lire les jetons et le jeu de cles.') }));
  box.appendChild(sec('Connexions', r.flux.length));
  if (!r.flux.length) box.appendChild(el('p', { class: 'note', text: t('Aucune connexion OAuth ou OpenID Connect dans ces requetes.') }));
  r.flux.forEach((f, k) => {
    const graves = f.constats.filter(c => c.grave).length;
    const carte = el('div', { class: 'find ' + (graves ? 'warn' : 'info') }, [el('h4', { text: (k + 1) + '. ' + (f.client || t('client inconnu')) + (f.emetteur ? '  ·  ' + f.emetteur : '') })]);
    add(carte, kv('Flux', f.responseType ? 'response_type=' + f.responseType : f.echange ? 'grant_type=' + f.echange.grantType : null));
    add(carte, kv('Portee', f.scope));
    add(carte, kv('redirect_uri', f.redirect, { copy: true }));
    add(carte, kv('PKCE', f.challenge ? (f.methode || 'plain') : t('absent'), { hl: !f.challenge && /code/.test(f.responseType) }));
    add(carte, kv('state', f.state != null ? t('present') : t('absent'), { hl: f.state == null && !!f.responseType }));
    if (/id_token|openid/.test(f.responseType + ' ' + f.scope)) add(carte, kv('nonce', f.nonce != null ? t('present') : t('absent'), { hl: f.nonce == null }));
    if (f.jetons.idLu) add(carte, kv('id_token', [f.jetons.idLu.alg, f.jetons.idLu.iss, f.jetons.signature === true ? t('signature verifiee') : f.jetons.signature === false ? t('signature fausse') : ''].filter(Boolean).join('  ·  ')));
    for (const e of f.etapes) {
      const ligne = el('div', { class: 'kv copyable' }, [el('span', { text: t(ETAPES[e.sorte] || e.sorte) }), el('b', { text: (e.statut != null ? e.statut + '  ·  ' : '') + e.url + (e.a ? '  ·  ' + clock(e.a) : '') })]);
      if (etat.oauthSource === 'capture' && typeof e.id === 'number') ligne.addEventListener('click', () => ouvrirDansLeDetail(e.id));
      carte.appendChild(ligne);
    }
    for (const c of f.constats) carte.appendChild(el('p', { class: c.grave ? 'note warn' : 'note', text: (c.grave ? '⚠  ' : '·  ') + tp(c.cle, c.valeurs) }));
    box.appendChild(carte);
  });
  if (r.decouvertes.length) {
    box.appendChild(sec('Documents de decouverte', r.decouvertes.length));
    for (const d of r.decouvertes) add(box, kv(d.issuer, d.jwks_uri || '—', { copy: true }));
  }
  if (r.jeux.length) {
    box.appendChild(sec('Jeux de cles captures', r.jeux.length));
    for (const j of r.jeux) add(box, kv(j.url, tp('{n} cle(s)', { n: j.cles })));
  }
  return box;
}
