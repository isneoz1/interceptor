/* Panneaux « Chaine de certificats » et « Cle et CSR » — SWIFT (by D4RK)
 *
 * Chaine de certificats : des PEM colles, remis dans l ordre, chaque
 * signature verifiee par WebCrypto (lib/chaine-certificats.js).
 * Cle et CSR : une paire de cles, une demande de certificat PKCS #10 ou un
 * certificat auto-signe, faits dans le navigateur ; ou une demande collee,
 * lue et verifiee (lib/csr.js). La cle privee ne quitte jamais la page.
 */
import { el, frag, kv, sec, add, button } from '../lib/dom.js';
import { t, tp, te } from '../lib/i18n.js';
import { toast, copy } from '../app.js';
import { verifierChaine } from '../lib/chaine-certificats.js';
import { TYPES_CLE, genererCle, importerClePrivee, creerCsr, creerAutoSigne, lireCsr, lireNoms } from '../lib/csr.js';
import { poser } from './tools.js';

const dateUtc = v => (v ? String(v).replace('T', ' ').replace(/\.\d+Z$|Z$/, ' UTC') : '—');
const ROLES = { feuille: 'feuille', intermediaire: 'intermediaire', racine: 'racine' };

/* ---------------------------- Chaine de certificats ----------------------- */
export function panneauChaine(entree, etat, redessiner) {
  const box = frag();
  box.appendChild(sec('Chaine de certificats', 'ordre, signatures, validite et noms, verifies dans le navigateur'));
  const nom = el('input', { type: 'text', class: 'field', spellcheck: 'false', value: etat.chaineNom || '',
    placeholder: t('nom attendu (facultatif), par exemple www.example.com'), dataset: { champ: 'chaine-nom' } });
  nom.addEventListener('change', () => { etat.chaineNom = nom.value.trim(); redessiner(); });
  box.appendChild(el('div', { class: 'actions' }, [nom]));
  if (!/-----BEGIN (?:X509 |TRUSTED )?CERTIFICATE-----/.test(entree)) {
    box.appendChild(el('p', { class: 'note', text:
      t('Collez un ou plusieurs certificats PEM dans le texte de travail — fullchain.pem, la sortie de « openssl s_client -showcerts », un certificat envoye depuis l onglet Securite. SWIFT les remet dans l ordre, verifie chaque signature avec la cle de l emetteur (RSA, RSA-PSS, ECDSA, Ed25519), les dates, les contraintes d autorite et le nom.') }));
    return box;
  }
  const cle = (etat.chaineNom || '') + '\n' + entree;
  if (etat.chaineSource !== cle) {
    etat.chaineSource = cle;
    etat.chaineResultat = null;
    etat.chaineErreur = null;
    verifierChaine(entree, { nom: etat.chaineNom || '' })
      .then(r => { if (etat.chaineSource === cle) { etat.chaineResultat = r; redessiner(); } })
      .catch(e => { if (etat.chaineSource === cle) { etat.chaineErreur = e; redessiner(); } });
  }
  if (etat.chaineErreur) { box.appendChild(el('p', { class: 'note warn', text: t('Certificats illisibles : ') + te(etat.chaineErreur) })); return box; }
  const r = etat.chaineResultat;
  if (!r) { box.appendChild(el('p', { class: 'note', text: t('Verification…') })); return box; }
  const graves = r.maillons.reduce((n, m) => n + m.constats.filter(c => c.grave).length, 0);
  box.appendChild(el('div', { class: 'find ' + (graves ? 'warn' : 'info') }, [
    el('h4', { text: graves ? tp('{n} probleme(s) dans la chaine', { n: graves }) : r.complete ? t('Chaine complete et coherente') : t('Chaine coherente, mais sans racine') }),
    el('p', { class: 'note', text: r.complete
      ? t('Elle monte jusqu a une racine auto-signee. Que cette racine soit de confiance depend du magasin du navigateur ou du systeme.')
      : t('Elle s arrete avant une racine : un serveur n envoie normalement pas la racine, le client la trouve dans son magasin.') })
  ]));
  r.maillons.forEach((m, k) => {
    const s = m.cert.resume;
    const carte = el('div', { class: 'find' + (m.constats.some(c => c.grave) ? ' warn' : '') }, [
      el('h4', { text: (k + 1) + '. ' + t(ROLES[m.role]) + '  ·  ' + (s.sujet || '?') })
    ]);
    add(carte, kv('Emetteur', s.emetteur));
    add(carte, kv('Valide du', dateUtc(s.valideDes)));
    add(carte, kv('Valide jusqu au', dateUtc(s.valideJusqua)));
    if (m.signature) add(carte, kv('Signature', m.signature.nom + '  ·  ' + (m.signature.ok === true ? t('verifiee') : m.signature.ok === false ? t('fausse') : te(m.signature.raison || '')), { hl: m.signature.ok !== true }));
    add(carte, kv('Cle', [s.algorithmeDeCle, s.courbe, s.tailleDeCle ? tp('{n} bits', { n: s.tailleDeCle }) : ''].filter(Boolean).join('  ·  ')));
    if (m.role === 'feuille') add(carte, kv('Noms couverts', [...s.noms, ...(s.adressesIp || [])].join(', '), { copy: true }));
    add(carte, kv('Autorite', s.autorite ? t('oui') : t('non')));
    add(carte, kv('Numero de serie', s.numeroDeSerie, { copy: true }));
    add(carte, kv('Empreinte SHA-256', m.empreinte, { copy: true }));
    for (const c of m.constats) carte.appendChild(el('p', { class: c.grave ? 'note warn' : 'note', text: (c.grave ? '⚠  ' : '·  ') + tp(c.cle, c.valeurs) }));
    box.appendChild(carte);
  });
  if (r.restes.length) {
    box.appendChild(sec('Hors de la chaine', r.restes.length));
    for (const s of r.restes) add(box, kv(s.sujet || '?', tp('emis par {e}', { e: s.emetteur || '?' })));
  }
  return box;
}

/* ---------------------------------- Cle et CSR ---------------------------- */
const CHAMPS_SUJET = [['CN', 'Nom commun (CN)', 'www.example.com'], ['O', 'Organisation (O)', 'Example Inc.'], ['OU', 'Service (OU)', ''],
  ['L', 'Ville (L)', 'Paris'], ['ST', 'Region (ST)', ''], ['C', 'Pays (C), deux lettres', 'FR'], ['emailAddress', 'Courriel', '']];

function commandeOpenssl(type, sujet, noms) {
  const cle = type.startsWith('rsa') ? 'rsa:' + type.substring(3) : type === 'ed25519' ? 'ed25519' : 'ec -pkeyopt ec_paramgen_curve:' + (type === 'p384' ? 'P-384' : 'P-256');
  const subj = ['C', 'ST', 'L', 'O', 'OU', 'CN', 'emailAddress'].filter(k => sujet[k]).map(k => '/' + k + '=' + String(sujet[k]).replace(/\//g, '\\/')).join('');
  const san = noms.map(n => (n.sorte === 'IP' ? 'IP:' : n.sorte === 'URI' ? 'URI:' : n.sorte === 'courriel' ? 'email:' : 'DNS:') + n.valeur).join(',');
  return 'openssl req -new -newkey ' + cle + ' -nodes -keyout key.pem -out request.csr -subj "' + subj + '"' + (san ? ' -addext "subjectAltName=' + san + '"' : '');
}

function blocPem(titre, texte, nomCopie, avertir) {
  const carte = el('div', { class: 'find' + (avertir ? ' warn' : '') }, [el('h4', { text: t(titre) })]);
  if (avertir) carte.appendChild(el('p', { class: 'note warn', text: t('Gardez cette cle secrete. Elle a ete creee dans cette page et n a ete envoyee nulle part.') }));
  carte.appendChild(el('pre', { class: 'pre', text: texte }));
  carte.appendChild(el('div', { class: 'actions' }, [
    button('Copier', () => copy(texte, nomCopie)),
    button('Mettre dans le texte de travail', () => poser(texte, { bascule: false }))
  ]));
  return carte;
}

export function panneauCsr(entree, etat, redessiner) {
  const box = frag();
  box.appendChild(sec('Cle et CSR', 'paire de cles, demande de certificat, certificat auto-signe — dans le navigateur'));

  /* Une demande collee : lue et verifiee. */
  if (/-----BEGIN (?:NEW )?CERTIFICATE REQUEST-----/.test(entree)) {
    if (etat.csrLueSource !== entree) {
      etat.csrLueSource = entree;
      etat.csrLue = null;
      lireCsr(entree).then(r => { if (etat.csrLueSource === entree) { etat.csrLue = r; redessiner(); } })
        .catch(e => { if (etat.csrLueSource === entree) { etat.csrLue = { erreur: e }; redessiner(); } });
    }
    const l = etat.csrLue;
    const carte = el('div', { class: 'find info' }, [el('h4', { text: t('Demande de certificat du texte de travail') })]);
    if (!l) carte.appendChild(el('p', { class: 'note', text: t('Lecture…') }));
    else if (l.erreur) carte.appendChild(el('p', { class: 'note warn', text: te(l.erreur) }));
    else {
      add(carte, kv('Sujet', l.sujet, { copy: true, hl: true }));
      add(carte, kv('Noms alternatifs (SAN)', l.noms.join(', '), { copy: true }));
      add(carte, kv('Cle', [l.algorithmeCle, l.courbe, l.tailleCle ? tp('{n} bits', { n: l.tailleCle }) : ''].filter(Boolean).join('  ·  ')));
      add(carte, kv('Signature', l.algorithme + '  ·  ' + (l.signature.ok === true ? t('verifiee : la demande est signee par sa propre cle') : l.signature.ok === false ? t('fausse : une autorite la refusera') : te(l.signature.raison || '')), { hl: l.signature.ok !== true }));
      if (!l.noms.length) carte.appendChild(el('p', { class: 'note warn', text: t('Aucun nom alternatif : les autorites publiques ajoutent le CN, mais les navigateurs ne lisent que les SAN.') }));
    }
    box.appendChild(carte);
  }

  if (!etat.csrSujet) etat.csrSujet = { CN: '', O: '', OU: '', L: '', ST: '', C: '', emailAddress: '' };
  const type = el('select', { dataset: { champ: 'csr-type' } });
  for (const x of TYPES_CLE) type.appendChild(el('option', { value: x.id, text: x.nom, selected: x.id === (etat.csrType || 'p256') }));
  type.addEventListener('change', () => { etat.csrType = type.value; });
  box.appendChild(el('div', { class: 'actions' }, [el('label', { class: 'inline' }, [el('span', { text: t('Type de cle') }), type])]));
  for (const [cle, libelle, exemple] of CHAMPS_SUJET) {
    const champ = el('input', { type: 'text', class: 'field', spellcheck: 'false', value: etat.csrSujet[cle] || '',
      placeholder: t(libelle) + (exemple ? '  ·  ' + exemple : ''), dataset: { champ: 'csr-' + cle } });
    champ.addEventListener('change', () => { etat.csrSujet[cle] = champ.value; });
    box.appendChild(champ);
  }
  const noms = el('textarea', { class: 'field', rows: '2', spellcheck: 'false', dataset: { champ: 'csr-noms' },
    placeholder: t('noms alternatifs : www.example.com example.com 192.0.2.1 — le CN y est ajoute') });
  noms.value = etat.csrNoms || '';
  noms.addEventListener('change', () => { etat.csrNoms = noms.value; });
  box.appendChild(noms);
  const jours = el('input', { type: 'number', class: 'field', min: '1', max: '3650', value: String(etat.csrJours || 365), style: 'max-width:120px', dataset: { champ: 'csr-jours' } });
  jours.addEventListener('change', () => { etat.csrJours = Number(jours.value) || 365; });
  const autorite = el('input', { type: 'checkbox', checked: !!etat.csrAutorite, dataset: { champ: 'csr-autorite' } });
  autorite.addEventListener('change', () => { etat.csrAutorite = autorite.checked; });
  box.appendChild(el('div', { class: 'actions' }, [
    el('label', { class: 'inline' }, [el('span', { text: t('Validite du certificat auto-signe (jours)') }), jours]),
    el('label', { class: 'inline' }, [autorite, el('span', { text: t('autorite de certification (CA)') })])
  ]));
  const existante = el('textarea', { class: 'field', rows: '2', spellcheck: 'false', dataset: { champ: 'csr-cle' },
    placeholder: t('facultatif : votre cle privee PKCS #8 (-----BEGIN PRIVATE KEY-----), sinon une cle neuve est creee') });
  existante.value = etat.csrCleExistante || '';
  existante.addEventListener('change', () => { etat.csrCleExistante = existante.value; });
  box.appendChild(existante);

  const produire = async quoi => {
    if (etat.csrEnCours) return;
    const sujet = { ...etat.csrSujet };
    for (const k of Object.keys(sujet)) sujet[k] = String(sujet[k] || '').trim();
    let liste;
    try {
      liste = lireNoms(etat.csrNoms || '');
    } catch (e) { toast(te(e), false); return; }
    /* Le CN rejoint les noms alternatifs quand c est un nom d hote ; un CN
       comme « Jeanne Dupont » (certificat client) reste dans le sujet seul. */
    let duCn = [];
    try { duCn = sujet.CN && !/\s/.test(sujet.CN) ? lireNoms(sujet.CN) : []; } catch { duCn = []; }
    if (duCn.length && !liste.some(n => n.valeur === duCn[0].valeur)) liste = [...duCn, ...liste];
    etat.csrEnCours = true;
    redessiner();
    try {
      const cle = String(etat.csrCleExistante || '').trim() ? await importerClePrivee(etat.csrCleExistante, etat.csrType || 'p256') : await genererCle(etat.csrType || 'p256');
      const resultat = quoi === 'csr' ? await creerCsr({ cle, sujet, noms: liste })
        : await creerAutoSigne({ cle, sujet, noms: liste, jours: etat.csrJours || 365, autorite: !!etat.csrAutorite });
      etat.csrResultat = { quoi, pem: resultat.pem, cle, commande: commandeOpenssl(cle.type, sujet, liste) };
    } catch (e) { toast(te(e), false); }
    etat.csrEnCours = false;
    redessiner();
  };
  box.appendChild(el('div', { class: 'actions' }, [
    button(etat.csrEnCours ? 'Creation…' : 'Creer la cle et la demande (CSR)', () => produire('csr'), { class: 'accent' }),
    button('Creer un certificat auto-signe', () => produire('cert'))
  ]));

  const r = etat.csrResultat;
  if (!r) {
    box.appendChild(el('p', { class: 'note', text:
      t('Remplissez au moins le nom commun : SWIFT cree la cle dans le navigateur (WebCrypto), puis la demande a envoyer a une autorite (Let s Encrypt, votre PKI), ou un certificat auto-signe pour un serveur de test. Collez une demande dans le texte de travail pour la lire et verifier sa signature.') }));
    return box;
  }
  box.appendChild(blocPem(r.quoi === 'csr' ? 'Demande de certificat (CSR)' : 'Certificat auto-signe', r.pem, r.quoi === 'csr' ? 'Demande copiee' : 'Certificat copie'));
  box.appendChild(blocPem('Cle privee (PKCS #8)', r.cle.pemPrive, 'Cle privee copiee', true));
  box.appendChild(blocPem('Cle publique (SPKI)', r.cle.pemPublic, 'Cle publique copiee'));
  box.appendChild(blocPem('Cle privee en JWK', JSON.stringify(r.cle.jwkPrive, null, 2), 'JWK copiee', true));
  const cmd = el('div', { class: 'find' }, [el('h4', { text: t('La meme chose avec OpenSSL') }), el('pre', { class: 'pre', text: r.commande })]);
  cmd.appendChild(el('div', { class: 'actions' }, [button('Copier', () => copy(r.commande, 'Commande copiee'))]));
  box.appendChild(cmd);
  return box;
}
