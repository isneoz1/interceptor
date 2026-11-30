/* Panneau « Cookies du navigateur » — SWIFT (by D4RK)
 *
 * Les cookies que Firefox garde pour un domaine, partitions comprises : lus,
 * juges (Secure, HttpOnly, SameSite, prefixes, duree, taille — lib/
 * analyse-site.js), modifies, supprimes, exportes en JSON ou au format
 * cookies.txt de curl et wget. Les valeurs restent masquees tant qu on ne
 * demande pas a les voir. Rien ne part sur le reseau.
 */
import { el, frag, kv, sec, add, button, boutonConfirme } from '../lib/dom.js';
import { t, tp, te } from '../lib/i18n.js';
import { cmd, toast, copy } from '../app.js';
import { auditerCookie, cookiesNetscape } from '../lib/analyse-site.js';
import { domaineOrganisationnel } from '../lib/courriel.js';
import { hoteDepuisTexte } from './tools-verifier.js';
import { rempliDepuisTexte } from './tools-requete.js';

const SAMESITE = { no_restriction: 'None', lax: 'Lax', strict: 'Strict', unspecified: '—' };
const cleCookie = c => c.storeId + '|' + c.domain + '|' + c.path + '|' + c.name + '|' + JSON.stringify(c.partitionKey || null);

async function lire(etat, redessiner) {
  etat.cookiesEnCours = true;
  redessiner();
  const res = await cmd('cookiesListe', { domaine: etat.cookiesDomaine });
  etat.cookiesEnCours = false;
  if (res.error) { etat.cookiesErreur = res.error; toast(te(res.error), false); }
  else { etat.cookiesErreur = null; etat.cookiesListe = res.cookies; }
  redessiner();
}

export function panneauCookies(entree, etat, redessiner) {
  const box = frag();
  box.appendChild(sec('Cookies du navigateur', 'lire, juger, modifier, supprimer, exporter'));
  if (etat.cookiesDomaine == null) {
    etat.cookiesDomaine = domaineOrganisationnel(String(hoteDepuisTexte(entree) || '').replace(/:\d+$/, '')) || '';
    rempliDepuisTexte(etat, ['cookiesDomaine']);
  }
  if (!etat.cookiesReveles) etat.cookiesReveles = new Set();
  const champ = el('input', { type: 'text', class: 'field', spellcheck: 'false', value: etat.cookiesDomaine || '',
    placeholder: t('nom de domaine, par exemple example.com'), dataset: { champ: 'cookies-domaine' } });
  champ.addEventListener('change', () => { etat.cookiesDomaine = champ.value.trim(); });
  box.appendChild(el('div', { class: 'actions' }, [champ, button(etat.cookiesEnCours ? 'Lecture…' : 'Lire les cookies', () => {
    etat.cookiesDomaine = champ.value.trim();
    if (!etat.cookiesDomaine) return toast('Nom de domaine attendu, par exemple example.com', false);
    return lire(etat, redessiner);
  }, { class: 'accent' })]));
  if (etat.cookiesErreur) box.appendChild(el('p', { class: 'note warn', text: t('Echec : ') + te(etat.cookiesErreur) }));
  const liste = etat.cookiesListe;
  if (!liste) {
    box.appendChild(el('p', { class: 'note', text:
      t('Les cookies que Firefox garde pour ce domaine et ses sous-domaines, y compris ceux poses dans une partition (protection totale contre les cookies). Chacun est juge : Secure, HttpOnly, SameSite, prefixes __Host- et __Secure-, duree, taille. Les valeurs restent masquees jusqu a ce que vous les demandiez.') }));
    return box;
  }
  const graves = liste.reduce((n, c) => n + auditerCookie(c).filter(x => x.grave).length, 0);
  const carte = el('div', { class: 'find ' + (graves ? 'warn' : 'info') }, [el('h4', { text: tp('{n} cookie(s) pour {d}', { n: liste.length, d: etat.cookiesDomaine }) })]);
  add(carte, kv('Sessions', liste.filter(c => c.session).length, { always: true }));
  add(carte, kv('Partitionnes', liste.filter(c => c.partitionKey && c.partitionKey.topLevelSite).length, { always: true }));
  add(carte, kv('Problemes', graves, { always: true, hl: graves > 0 }));
  carte.appendChild(el('div', { class: 'actions' }, [
    button('Copier en JSON', () => copy(JSON.stringify(liste, null, 2), 'Cookies copies')),
    button('Copier au format cookies.txt', () => copy(cookiesNetscape(liste), 'Cookies copies')),
    boutonConfirme('cookies-tout', 'Tout supprimer', tp('Supprimer les {n} cookies ?', { n: liste.length }), async () => {
      for (const c of liste) await cmd('cookieSupprimer', { cookie: c });
      toast(tp('{n} cookie(s) supprime(s)', { n: liste.length }));
      return lire(etat, redessiner);
    })
  ]));
  box.appendChild(carte);
  for (const c of liste) {
    const cle = cleCookie(c);
    const revele = etat.cookiesReveles.has(cle);
    const constats = auditerCookie(c);
    const bloc = el('div', { class: 'find' + (constats.some(x => x.grave) ? ' warn' : '') }, [el('h4', { text: c.name + '  ·  ' + c.domain + c.path })]);
    add(bloc, kv('Valeur', revele ? c.value || '—' : '•'.repeat(Math.min(24, Math.max(4, String(c.value || '').length))), { copy: revele, always: true }));
    add(bloc, kv('Attributs', [c.secure ? 'Secure' : '', c.httpOnly ? 'HttpOnly' : '', 'SameSite=' + (SAMESITE[c.sameSite] || c.sameSite || '—'), c.hostOnly ? t('hote seul') : t('sous-domaines compris')].filter(Boolean).join('  ·  ')));
    add(bloc, kv('Expire', c.session || !c.expirationDate ? t('a la fin de la session') : new Date(c.expirationDate * 1000).toISOString().replace('T', ' ').replace(/\.\d+Z$/, ' UTC')));
    if (c.partitionKey && c.partitionKey.topLevelSite) add(bloc, kv('Partition', c.partitionKey.topLevelSite));
    if (c.storeId && c.storeId !== 'firefox-default') add(bloc, kv('Conteneur', c.storeId));
    for (const x of constats) bloc.appendChild(el('p', { class: x.grave ? 'note warn' : 'note', text: (x.grave ? '⚠  ' : '·  ') + tp(x.cle, x.valeurs) }));
    const actions = el('div', { class: 'actions' });
    actions.appendChild(button(revele ? 'Masquer la valeur' : 'Voir la valeur', () => {
      if (revele) etat.cookiesReveles.delete(cle); else etat.cookiesReveles.add(cle);
      redessiner();
    }));
    if (revele) {
      const valeur = el('input', { type: 'text', class: 'field', spellcheck: 'false', value: c.value || '', dataset: { champ: 'cookie-valeur-' + cle } });
      actions.appendChild(valeur);
      actions.appendChild(button('Enregistrer la valeur', async () => {
        const res = await cmd('cookieEcrire', { cookie: { ...c, value: valeur.value } });
        if (res.error) return toast(te(res.error), false);
        toast('Cookie enregistre');
        return lire(etat, redessiner);
      }));
    }
    actions.appendChild(boutonConfirme('cookie-' + cle, 'Supprimer', tp('Supprimer le cookie {n} ?', { n: c.name }), async () => {
      const res = await cmd('cookieSupprimer', { cookie: c });
      if (res.error) return toast(te(res.error), false);
      toast('Cookie supprime');
      return lire(etat, redessiner);
    }));
    bloc.appendChild(actions);
    box.appendChild(bloc);
  }
  return box;
}
