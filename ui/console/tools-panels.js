/* Panneaux de la boite a outils — SWIFT (by D4RK)
 *
 * Inspection d une valeur : jeton JWT, empreintes et signatures, mesures,
 * vidage hexadecimal, structures reconnues, expression reguliere.
 * Les autres familles ont leur propre module : tools-temps.js, tools-generer.js,
 * tools-reseau.js, tools-reference.js, tools-chiffres.js, tools-import.js.
 *
 * Chaque panneau lit le meme texte de travail que la vue « Boite a outils » :
 * on colle une fois, tous les outils regardent la meme matiere.
 */
import { el, frag, kv, sec, add, button } from '../lib/dom.js';
import { jsonTree } from '../lib/arbre-json.js';
import { t, tp, te, deuxPoints } from '../lib/i18n.js';
import { copy, toast } from '../app.js';
import {
  decoderJwt, libelleClaim, entropie, vidageHex,
  analyserChaineRequete, analyserCookies, analyserEntetes, mesures
} from '../lib/inspect.js';
import { ALGORITHMES, empreinteHex, hmacHex, crc32, adler32, fnv1a32, djb2, sommeOctets }
  from '../lib/hashes.js';
import { EMPREINTES_SUP, empreinteSup, CRC_VARIANTES, crc, murmur3, xxhash32 }
  from '../lib/empreintes-tout.js';
import { verifierJwt, cleAttendue, ALGORITHMES_JWT, enteteJwt, signerJwtHmac } from '../lib/jwt.js';
import { base64VersOctets } from '../lib/bytes.js';
import { lireJwks, verifierAvecJeu, nomCle } from '../lib/jwks.js';
import { frequences, caracteresCaches } from '../lib/codecs-text.js';
import { dureeLisible } from '../lib/temps.js';
import { lirePhp, versJs, ressemblePhp } from '../lib/php-serialise.js';
import { ecrireValeurJson, lireJson, versValeur } from '../lib/json-exact.js';
import { lireYaml, yamlVersJson, ressembleYaml } from '../lib/yaml.js';
import { lireArbreXml } from '../lib/xml-lecture.js';

/* ---------------------------------- JWT ----------------------------------- */
export function panneauJwt(entree, etat, redessiner, reprendre) {
  const box = frag();
  box.appendChild(sec('Jeton JWT', 'entete, charge utile, validite et signature'));

  if (!String(entree || '').trim()) {
    box.appendChild(el('p', { class: 'note', text: t('Collez un jeton dans le texte de travail.') }));
    box.appendChild(panneauFabriquerJwt(entree, etat, redessiner, reprendre));
    return box;
  }

  let jwt;
  try { jwt = decoderJwt(entree); }
  catch (e) {
    box.appendChild(el('p', { class: 'note', text: t('Ce texte n est pas un JWT : ') + te(e) }));
    box.appendChild(panneauFabriquerJwt(entree, etat, redessiner, reprendre));
    return box;
  }

  add(box, kv('Algorithme', jwt.algorithme, { hl: true }));
  if (jwt.algorithmeNul) {
    box.appendChild(el('p', { class: 'note warn', text:
      t('Algorithme « none » : ce jeton n est pas signe. Un serveur qui l accepte est vulnerable.') }));
  }

  add(box, kv('Emis le', jwt.emisLe));
  add(box, kv('Valide a partir de', jwt.valideDes));
  add(box, kv('Expire le', jwt.expireLe, { hl: true }));
  if (jwt.expire === true) {
    box.appendChild(el('p', { class: 'note warn', text: t('Ce jeton est expire.') }));
  } else if (jwt.resteSecondes != null) {
    add(box, kv('Temps restant', dureeLisible(jwt.resteSecondes)));
  }
  if (jwt.pasEncoreValide) {
    box.appendChild(el('p', { class: 'note warn', text: t('Ce jeton n est pas encore valide.') }));
  }

  box.appendChild(sec('Entete', Object.keys(jwt.entete || {}).length));
  for (const [cle, valeur] of Object.entries(jwt.entete || {})) {
    add(box, kv(t(libelleClaim(cle)) + ' (' + cle + ')', formaterValeur(valeur), { copy: true }));
  }

  box.appendChild(sec('Charge utile', Object.keys(jwt.charge || {}).length));
  for (const [cle, valeur] of Object.entries(jwt.charge || {})) {
    add(box, kv(t(libelleClaim(cle)) + ' (' + cle + ')', formaterValeur(valeur), { copy: true }));
  }

  box.appendChild(sec('Charge utile brute'));
  box.appendChild(el('div', { class: 'tree' }, jsonTree(jwt.charge, 'charge')));

  add(box, kv('Signature', jwt.signature, { copy: true }));
  box.appendChild(panneauSignatureJwt(entree, jwt, etat, redessiner));
  box.appendChild(panneauFabriquerJwt(entree, etat, redessiner, reprendre));
  return box;
}

/* ------------------------- Fabriquer un jeton signe ------------------------ */
/* Pour essayer une API avec un jeton modifie — un role, une expiration — il
   faut le resigner, et donc un autre outil. Ici, l entete et la charge utile
   du jeton colle se reprennent tels quels, se modifient, et se signent avec
   VOTRE cle partagee ; le jeton obtenu est aussitot verifie avec elle.
   Seule la cle partagee (HS256 a HS512) est proposee : signer en RS ou en ES
   demanderait une cle privee, et la boite a outils n en accepte aucune. */
const ENTETE_MODELE = '{"alg":"HS256","typ":"JWT"}';

/* L entete ou la charge du jeton colle, octet pour octet : relu puis reecrit,
   un grand entier perdrait ses chiffres et la signature changerait de sens. */
function partieDuJeton(entree, rang) {
  const parts = String(entree || '').trim().replace(/^Bearer\s+/i, '').split('.');
  if (parts.length !== 3) return null;
  try {
    const texte = new TextDecoder('utf-8', { fatal: true }).decode(base64VersOctets(parts[rang]));
    return texte.trim().startsWith('{') ? texte : null;
  } catch { return null; }
}

function panneauFabriquerJwt(entree, etat, redessiner, reprendre) {
  const box = frag();
  box.appendChild(sec('Fabriquer un jeton signe', 'HS256, HS384 ou HS512, avec votre cle partagee'));

  const enteteDepart = etat.fabEntete != null ? etat.fabEntete : (partieDuJeton(entree, 0) || ENTETE_MODELE);
  const chargeDepart = etat.fabCharge != null ? etat.fabCharge
    : (partieDuJeton(entree, 1) || '{"sub":"1234567890","iat":' + Math.floor(Date.now() / 1000) + '}');

  const champEntete = el('textarea', {
    class: 'field', spellcheck: 'false', rows: '2', dataset: { champ: 'jwt-fab-entete' },
    placeholder: t('entete JSON, par exemple {"alg":"HS256","typ":"JWT"}')
  });
  champEntete.value = enteteDepart;
  const champCharge = el('textarea', {
    class: 'field', spellcheck: 'false', rows: '4', dataset: { champ: 'jwt-fab-charge' },
    placeholder: t('charge utile JSON : sub, exp, role…')
  });
  champCharge.value = chargeDepart;
  const champCle = el('input', {
    type: 'text', class: 'field bloc', spellcheck: 'false', dataset: { champ: 'jwt-fab-cle' },
    placeholder: t('votre cle partagee : un texte, ou une JWK « oct »'), value: etat.fabCle || ''
  });
  const retenir = () => {
    etat.fabEntete = champEntete.value;
    etat.fabCharge = champCharge.value;
    etat.fabCle = champCle.value;
  };
  for (const champ of [champEntete, champCharge, champCle]) champ.addEventListener('change', retenir);
  box.appendChild(champEntete);
  box.appendChild(champCharge);
  box.appendChild(champCle);

  const actions = el('div', { class: 'actions' });
  actions.appendChild(button('Signer le jeton', async () => {
    retenir();
    try {
      const fait = await signerJwtHmac(etat.fabEntete, etat.fabCharge, etat.fabCle);
      const controle = await verifierJwt(fait.jeton, etat.fabCle);
      etat.fabResultat = { ...fait, verifie: !!controle.valide };
      etat.fabErreur = null;
    } catch (e) {
      etat.fabResultat = null;
      etat.fabErreur = te(e);
    }
    redessiner();
  }, { class: 'accent' }));
  actions.appendChild(button('Repartir du modele', () => {
    etat.fabEntete = ENTETE_MODELE;
    etat.fabCharge = null;
    etat.fabResultat = null;
    etat.fabErreur = null;
    redessiner();
  }, { class: 'ghost' }));
  box.appendChild(actions);

  if (etat.fabErreur) {
    box.appendChild(el('p', { class: 'note warn', text: t('Echec : ') + etat.fabErreur }));
  } else if (etat.fabResultat) {
    const r = etat.fabResultat;
    add(box, kv('Jeton signe', r.jeton, { copy: true, hl: true }));
    add(box, kv('Algorithme', r.algorithme));
    box.appendChild(el('p', { class: r.verifie ? 'note ok' : 'note warn', text: r.verifie
      ? t('Verifie aussitot avec la meme cle : signature valide.')
      : t('La verification du jeton fabrique a echoue : ne l employez pas.') }));
    const suite = el('div', { class: 'actions' });
    suite.appendChild(button('Copier le jeton', () => copy(r.jeton, 'Jeton copie')));
    if (typeof reprendre === 'function') suite.appendChild(button('Reprendre comme entree', () => reprendre(r.jeton)));
    box.appendChild(suite);
  }
  box.appendChild(el('p', { class: 'note', text:
    t('Le jeton est signe dans la page, avec la cle que vous donnez : rien n est envoye. Il ne vaut que pour un service qui partage cette cle, et dont vous avez la responsabilite.') }));
  return box;
}

/**
 * Verification reelle de la signature HMAC, quand on connait la cle. Sans cle,
 * on le dit : un jeton decode n est pas un jeton valide.
 */
function panneauSignatureJwt(entree, jwt, etat, redessiner) {
  const box = frag();
  /* « alg » se lit a la lettre : la casse compte (RFC 7515 §4.1.1). */
  const algo = String(jwt.algorithme || '');
  const connu = ALGORITHMES_JWT.includes(algo);

  box.appendChild(sec('Verifier la signature', connu ? algo : algo || 'algorithme absent'));
  add(box, kv('Cle a fournir', t(cleAttendue(algo)), { hl: true }));

  if (!connu) {
    box.appendChild(el('p', { class: 'note', text:
      t('La signature n est pas verifiee : SWIFT ne detient pas la cle du serveur. Un JWT decode n est pas un JWT valide.') }));
    box.appendChild(el('p', { class: 'note', text:
      t('Cet algorithme ne se verifie pas ici : HS, RS, PS, ES et EdDSA (Ed25519, Ed448) le peuvent, a la lettre pres — la casse compte (RFC 7515 §4.1.1).') }));
    return box;
  }

  const champ = el('textarea', {
    class: 'field', spellcheck: 'false', rows: '3',
    placeholder: t('secret partage, cle publique PEM (-----BEGIN PUBLIC KEY-----), JWK, ou le jeu de cles (JWKS) de l emetteur'),
    dataset: { champ: 'jwt-cle' }
  });
  champ.value = etat.cleJwt || '';
  champ.addEventListener('change', () => { etat.cleJwt = champ.value; etat.jwtVerdict = null; redessiner(); });
  box.appendChild(champ);

  const actions = el('div', { class: 'actions' });
  actions.appendChild(button('Verifier', async () => {
    etat.cleJwt = champ.value;
    if (!etat.cleJwt) return toast('Cle vide', false);
    try { etat.jwtVerdict = await verifierCle(entree, etat.cleJwt); }
    catch (e) { etat.jwtVerdict = { valide: false, erreur: te(e) }; }
    redessiner();
  }));
  box.appendChild(actions);

  if (etat.jwtVerdict) {
    const v = etat.jwtVerdict;
    if (v.erreur) {
      box.appendChild(el('p', { class: 'note warn', text: t('Echec : ') + te(v.erreur) }));
    } else if (v.valide) {
      add(box, kv('Verdict', t('signature valide'), { hl: true }));
      add(box, kv('Methode employee', t(v.methode)));
      add(box, kv('Courbe', v.courbe));
      add(box, kv('Cle du jeu', v.cleDuJeu ? nomCle(v.cleDuJeu) : null));
      box.appendChild(el('p', { class: 'note', text:
        t('Signature valide : cette cle est bien celle qui a signe le jeton.') }));
    } else if (v.aucuneCandidate) {
      box.appendChild(el('p', { class: 'note warn', text: v.kid !== null
        ? tp('Aucune cle de ce jeu ne porte le kid « {kid} » que le jeton designe.', { kid: v.kid })
        : tp('Aucune cle de ce jeu ne convient a l algorithme {alg}.', { alg: algo }) }));
    } else {
      add(box, kv('Verdict', t('signature invalide'), { hl: true }));
      box.appendChild(el('p', { class: 'note warn', text:
        t('Signature invalide : cette cle n a pas signe ce jeton.') }));
    }
  } else {
    box.appendChild(el('p', { class: 'note', text:
      t('Tant qu aucune cle n est fournie, la signature n est pas verifiee.') }));
  }
  return box;
}

/* Une cle collee, ou tout un jeu de cles (JWKS) : la cle que le jeton designe
   (kid), ou celles qui conviennent a son algorithme, sont essayees. */
async function verifierCle(jeton, cle) {
  const jeu = lireJwks(String(cle).trim());
  if (!jeu) return verifierJwt(jeton, cle);
  const entete = enteteJwt(jeton);
  const v = await verifierAvecJeu(jeton, jeu, entete);
  if (v.valide) return { valide: true, algorithme: entete.alg, methode: 'cle d un jeu de cles (JWKS)', cleDuJeu: v.cle };
  if (!v.essais.length) return { valide: false, aucuneCandidate: true, kid: typeof entete.kid === 'string' ? entete.kid : null };
  return { valide: false, algorithme: entete.alg };
}

function formaterValeur(v) {
  if (v == null) return '';
  if (typeof v === 'object') return ecrireValeurJson(v, '');
  return String(v);
}

/* ------------------------- Empreintes et signatures ----------------------- */
export function panneauEmpreintes(entree, redessiner, etat) {
  const box = frag();
  const resultats = etat.empreintes;
  box.appendChild(sec('Empreintes', tp('{n} algorithmes', { n: ALGORITHMES.length })));

  const actions = el('div', { class: 'actions' });
  for (const algo of ALGORITHMES) {
    actions.appendChild(button(algo, async () => {
      try { resultats[algo] = await empreinteHex(algo, entree); redessiner(); }
      catch (e) { toast(te(e), false); }
    }));
  }
  actions.appendChild(button('Tout calculer', async () => {
    try {
      for (const algo of ALGORITHMES) resultats[algo] = await empreinteHex(algo, entree);
      redessiner();
    } catch (e) { toast(te(e), false); }
  }));
  box.appendChild(actions);

  for (const algo of ALGORITHMES) {
    if (resultats[algo]) add(box, kv(algo, resultats[algo], { copy: true }));
  }
  if (!Object.keys(resultats).length) {
    box.appendChild(el('p', { class: 'note', text:
      t('Choisissez un algorithme pour calculer l empreinte du texte de travail.') }));
  }
  box.appendChild(el('p', { class: 'note', text:
    t('MD5 et SHA-1 sont casses pour la signature : ils reconnaissent une valeur, ils ne prouvent rien.') }));

  /* --- Empreintes supplementaires : SHA-3, Keccak, SHAKE, RIPEMD, SM3,
         MD4, NTLM, BLAKE2 — calculees sans le navigateur --- */
  box.appendChild(sec('Empreintes supplementaires', tp('{n} familles', { n: EMPREINTES_SUP.length })));
  const supActions = el('div', { class: 'actions' });
  for (const [nom] of EMPREINTES_SUP) {
    supActions.appendChild(button(nom, () => {
      try { resultats[nom] = empreinteSup(nom, entree); redessiner(); }
      catch (e) { toast(te(e), false); }
    }));
  }
  supActions.appendChild(button('Toutes', () => {
    try { for (const [nom] of EMPREINTES_SUP) resultats[nom] = empreinteSup(nom, entree); redessiner(); }
    catch (e) { toast(te(e), false); }
  }));
  box.appendChild(supActions);
  for (const [nom] of EMPREINTES_SUP) {
    if (resultats[nom]) add(box, kv(nom, resultats[nom], { copy: true }));
  }
  box.appendChild(el('p', { class: 'note', text:
    t('MD4 et NTLM ne protegent plus rien : ils servent a relire une valeur, jamais a prouver une identite.') }));

  /* --- Sommes de controle : instantanees, aucune raison de les cacher --- */
  box.appendChild(sec('Sommes de controle', 'calculees a chaque affichage'));
  const somme = sommeOctets(entree);
  add(box, kv('CRC-32', crc32(entree), { copy: true }));
  add(box, kv('Adler-32', adler32(entree), { copy: true }));
  add(box, kv('FNV-1a 32', fnv1a32(entree), { copy: true }));
  add(box, kv('djb2', djb2(entree), { copy: true }));
  add(box, kv('MurmurHash3', murmur3(entree), { copy: true }));
  add(box, kv('xxHash32', xxhash32(entree), { copy: true }));
  add(box, kv('Somme des octets', tp('{somme}  (complement : {complement})', { somme: somme.somme, complement: somme.complement })));

  /* --- Variantes CRC nommees : on choisit, on lit la valeur et son usage --- */
  box.appendChild(sec('Variantes CRC', tp('{n} normalisees', { n: CRC_VARIANTES.length })));
  const crcChoix = el('select', { dataset: { champ: 'crc-variante' } });
  for (const v of CRC_VARIANTES) {
    crcChoix.appendChild(el('option', { value: v.nom, text: v.nom, selected: v.nom === (etat.crcVariante || 'CRC-32/ISO-HDLC') }));
  }
  crcChoix.addEventListener('change', () => { etat.crcVariante = crcChoix.value; etat.crcSortie = null; redessiner(); });
  const crcBarre = el('div', { class: 'actions' }, [crcChoix]);
  crcBarre.appendChild(button('Calculer', () => {
    etat.crcVariante = crcChoix.value;
    etat.crcSortie = crc(entree, etat.crcVariante);
    redessiner();
  }));
  box.appendChild(crcBarre);
  const varActive = CRC_VARIANTES.find(v => v.nom === (etat.crcVariante || 'CRC-32/ISO-HDLC'));
  if (varActive) box.appendChild(el('p', { class: 'note', text: t(varActive.usage) }));
  if (etat.crcSortie) add(box, kv(etat.crcVariante, '0x' + etat.crcSortie, { copy: true }));

  /* ------------------------------ HMAC ------------------------------ */
  box.appendChild(sec('HMAC', 'signature a cle partagee'));
  const cle = el('input', {
    type: 'text', class: 'field', spellcheck: 'false',
    placeholder: t('cle de signature'), value: etat.cleHmac || '', dataset: { champ: 'hmac-cle' }
  });
  cle.addEventListener('change', () => { etat.cleHmac = cle.value; });
  const choix = el('select', { dataset: { champ: 'hmac-algo' } });
  for (const algo of ['SHA-256', 'SHA-384', 'SHA-512', 'SHA-1']) {
    choix.appendChild(el('option', { value: algo, text: algo, selected: etat.algoHmac === algo }));
  }
  choix.addEventListener('change', () => { etat.algoHmac = choix.value; });
  const barre = el('div', { class: 'actions' }, [cle, choix]);
  barre.appendChild(button('Signer', async () => {
    etat.cleHmac = cle.value;
    etat.algoHmac = choix.value;
    try { etat.hmac = await hmacHex(choix.value, cle.value, entree); redessiner(); }
    catch (e) { toast(te(e), false); }
  }));
  box.appendChild(barre);
  if (etat.hmac) add(box, kv('HMAC-' + (etat.algoHmac || 'SHA-256'), etat.hmac, { copy: true }));
  else box.appendChild(el('p', { class: 'note', text:
    t('Le HMAC signe le texte de travail avec la cle donnee : c est ce que verifie un webhook.') }));
  return box;
}

/* --------------------------- Mesures et entropie -------------------------- */
export function panneauMesures(entree) {
  const box = frag();
  const m = mesures(entree);
  const h = entropie(entree);

  box.appendChild(sec('Mesures', 'taille reelle du texte de travail'));
  add(box, kv('Caracteres', m.caracteres, { always: true }));
  add(box, kv('Octets (UTF-8)', m.octets, { always: true }));
  add(box, kv('Lignes', m.lignes, { always: true }));
  add(box, kv('Mots', m.mots, { always: true }));

  box.appendChild(sec('Entropie', 'bits par octet, maximum 8'));
  add(box, kv('Entropie par octet', h.parOctet, { hl: true, always: true }));
  add(box, kv('Entropie totale (bits)', h.bits, { always: true }));
  add(box, kv('Octets distincts', h.distincts, { always: true }));
  box.appendChild(el('p', { class: 'note', text: t(lectureEntropie(h)) }));

  const caches = caracteresCaches(entree);
  box.appendChild(sec('Caracteres invisibles', caches.length));
  if (!caches.length) {
    box.appendChild(el('p', { class: 'note', text: t('Aucun caractere invisible ou trompeur.') }));
  } else {
    box.appendChild(el('p', { class: 'note warn', text:
      t('Des caracteres invisibles se cachent dans ce texte : ils servent a masquer du contenu.') }));
    for (const c of caches) add(box, kv(tp('Position {n}', { n: c.index }), c.code));
  }

  const freq = frequences(entree, 15);
  box.appendChild(sec('Caracteres les plus frequents', freq.length));
  for (const f of freq) {
    add(box, kv(t(f.caractere) + '  ' + f.code, f.nombre + '   ·   ' + f.part + ' %'));
  }
  return box;
}

/** Lecture honnete de l entropie : un indice, jamais un verdict. */
function lectureEntropie(h) {
  if (!h.octets) return 'Texte vide.';
  if (h.parOctet >= 7.5) return 'Tres desordonne : donnees compressees, chiffrees ou binaires.';
  if (h.parOctet >= 5.5) return 'Desordonne : ressemble a un jeton ou a une cle aleatoire.';
  if (h.parOctet >= 3.5) return 'Ordinaire : ressemble a du texte, du JSON ou du code.';
  return 'Tres repetitif : peu de caracteres distincts.';
}

/* --------------------------- Vidage hexadecimal --------------------------- */
export function panneauHex(entree) {
  const box = frag();
  box.appendChild(sec('Vidage hexadecimal', 'decalage, octets, colonne lisible'));
  if (!String(entree || '').length) {
    box.appendChild(el('p', { class: 'note', text: t('Texte de travail vide.') }));
    return box;
  }
  const vidage = vidageHex(entree);
  box.appendChild(el('pre', { class: 'pre nowrap', text: vidage }));
  box.appendChild(el('div', { class: 'actions' },
    button('Copier le vidage', () => copy(vidage, 'Vidage copie'))));
  return box;
}

/* -------------------------- Analyse de structures ------------------------- */
export function panneauAnalyse(entree) {
  const box = frag();
  const brut = String(entree || '');

  const requete = analyserChaineRequete(brut);
  box.appendChild(sec('Parametres d URL', requete.length));
  if (!requete.length) box.appendChild(el('p', { class: 'note', text: t('Aucun couple cle=valeur reconnu.') }));
  for (const p of requete) add(box, kv(p.cle, p.valeur, { copy: true }));

  const cookies = analyserCookies(brut);
  box.appendChild(sec('Cookies', cookies.length));
  if (!cookies.length) box.appendChild(el('p', { class: 'note', text: t('Aucun cookie reconnu.') }));
  for (const c of cookies) add(box, kv(c.cle, c.valeur, { copy: true }));

  const entetes = analyserEntetes(brut);
  const vrais = entetes.filter(h => h.valeur);
  box.appendChild(sec('Entetes', vrais.length));
  if (!vrais.length) box.appendChild(el('p', { class: 'note', text: t('Aucune ligne « Nom: valeur » reconnue.') }));
  for (const h of vrais) add(box, kv(h.cle, h.valeur, { copy: true }));

  /* Serialisation PHP : on la croise dans les cookies de session et les champs
     caches. Sans lecteur, la valeur reste opaque. Rien n est execute ici : on
     lit une structure, on ne reconstruit aucun objet. */
  if (ressemblePhp(brut)) {
    box.appendChild(sec('Serialisation PHP', 'lue, jamais executee'));
    try {
      const { valeur, reste } = lirePhp(brut.trim());
      add(box, kv('Type', valeur.type, { hl: true }));
      if (valeur.classe) add(box, kv('Classe', valeur.classe, { copy: true }));
      if (valeur.taille != null) add(box, kv('Elements', valeur.taille, { always: true }));
      box.appendChild(arbrePhp(valeur));
      if (reste.trim()) {
        box.appendChild(el('p', { class: 'note warn', text:
          t('Texte en trop apres la valeur : ') + reste.slice(0, 60) }));
      }
      const json = ecrireValeurJson(versJs(valeur), '  ');
      box.appendChild(el('div', { class: 'actions' }, [
        button('Copier en JSON', () => copy(json, 'Structure copiee'))
      ]));
    } catch (e) {
      box.appendChild(el('p', { class: 'note warn', text:
        t('Serialisation PHP illisible : ') + te(e) }));
    }
  }

  /* Documents structures, en arbre : JSON lu sans perte, YAML (OpenAPI,
     Kubernetes, docker-compose, CI), XML. */
  const doc = brut.trim();
  let estJson = false;
  if (/^[[{]/.test(doc)) {
    try {
      const valeur = lireJson(doc);
      estJson = true;
      box.appendChild(sec('JSON', 'arbre, lu sans perte'));
      box.appendChild(el('div', { class: 'tree' }, jsonTree(valeur, null)));
    } catch { /* pas du JSON : peut-etre du YAML en flux */ }
  }
  if (!estJson && doc && (ressembleYaml(doc) || /^[[{]/.test(doc))) {
    try {
      const lu = lireYaml(doc);
      if (lu.documents.some(d => d.type === 'objet' || d.type === 'tableau')) {
        box.appendChild(sec('YAML', tp('{n} document(s)', { n: lu.documents.length })));
        for (const a of lu.avertissements) box.appendChild(el('p', { class: 'note', text: te(a) }));
        lu.documents.forEach((d, k) => {
          box.appendChild(el('div', { class: 'tree' }, jsonTree(versValeur(d),
            lu.documents.length > 1 ? tp('document {n}', { n: k + 1 }) : null)));
        });
        box.appendChild(el('div', { class: 'actions' }, [
          button('Copier en JSON', () => copy(yamlVersJson(doc), 'Structure copiee'))
        ]));
      }
    } catch (e) {
      if (ressembleYaml(doc)) box.appendChild(el('p', { class: 'note warn', text: te(e) }));
    }
  }
  if (/^(?:<\?xml|<[A-Za-z][\w:.-]*[\s/>])/.test(doc)) {
    try {
      const { racine, tronque } = lireArbreXml(doc);
      const elements = racine.enfants.filter(x => x.nom);
      if (elements.length) {
        box.appendChild(sec('XML', tp('{n} element(s) a la racine', { n: elements.length })));
        const arbre = el('div', { class: 'tree' });
        for (const x of elements) arbre.appendChild(arbreXml(x));
        box.appendChild(arbre);
        if (tronque) box.appendChild(el('p', { class: 'note', text: t('Document long : seul le debut est montre.') }));
      }
    } catch (e) {
      box.appendChild(el('p', { class: 'note warn', text: t('XML illisible : ') + te(e) }));
    }
  }
  return box;
}

/** Arbre XML : un element ouvre une branche, ses attributs sont precedes de @. */
function arbreXml(noeud, profondeur = 0) {
  if (noeud.texte !== undefined) return el('div', { class: 'row' }, el('span', { class: 'v', text: noeud.texte }));
  const nom = (noeud.prefixe ? noeud.prefixe + ':' : '') + noeud.nom;
  const attrs = Object.entries(noeud.attrs);
  if (!attrs.length && noeud.enfants.length <= 1 && (!noeud.enfants.length || noeud.enfants[0].texte !== undefined)) {
    return el('div', { class: 'row' }, [
      el('span', { class: 'k', text: deuxPoints(nom) }),
      el('span', { class: 'v', text: noeud.enfants.length ? noeud.enfants[0].texte : '' })
    ]);
  }
  const bloc = el('details', { open: profondeur < 2 });
  bloc.appendChild(el('summary', { text: '<' + nom + '>  ·  ' + noeud.enfants.length + ' ' + t('element(s)') }));
  for (const [k, v] of attrs) {
    bloc.appendChild(el('div', { class: 'row' }, [el('span', { class: 'k', text: deuxPoints('@' + k) }), el('span', { class: 'v', text: v })]));
  }
  if (profondeur >= 100) bloc.appendChild(el('div', { class: 'row' }, el('span', { class: 't', text: '…' })));
  else for (const enfant of noeud.enfants) bloc.appendChild(arbreXml(enfant, profondeur + 1));
  return bloc;
}

/** Arbre d une valeur PHP : chaque noeud porte son type et sa portee. */
function arbrePhp(noeud, profondeur = 0) {
  const boite = el('div', { class: 'tree' });
  if (noeud.type === 'tableau') {
    for (const e of noeud.entrees) {
      boite.appendChild(ligneOuBranche(String(e.cle.valeur), e.valeur, profondeur));
    }
    return boite;
  }
  if (noeud.type === 'objet') {
    for (const pr of noeud.proprietes) {
      const nom = pr.nom + (pr.portee !== 'public' ? '  (' + t(pr.portee) + ')' : '');
      boite.appendChild(ligneOuBranche(nom, pr.valeur, profondeur));
    }
    return boite;
  }
  boite.appendChild(el('div', { class: 'row' }, [
    el('span', { class: 'k', text: deuxPoints(t(noeud.type)) }),
    el('span', { class: 'v', text: String(noeud.valeur) })
  ]));
  return boite;
}

function ligneOuBranche(nom, valeur, profondeur) {
  if ((valeur.type === 'tableau' || valeur.type === 'objet') && profondeur < 12) {
    const bloc = el('details', { open: profondeur < 2 });
    const quoi = valeur.type === 'objet' ? valeur.classe : t('tableau');
    bloc.appendChild(el('summary', { text: nom + '  ·  ' + quoi + '  ·  '
      + valeur.taille + ' ' + t('element(s)') }));
    bloc.appendChild(arbrePhp(valeur, profondeur + 1));
    return bloc;
  }
  return el('div', { class: 'row' }, [
    el('span', { class: 'k', text: deuxPoints(nom) }),
    el('span', { class: 'v', text: valeur.type === 'null' ? 'null' : String(valeur.valeur) }),
    el('span', { class: 't', text: t(valeur.type) })
  ]);
}

/* --------------------------- Expressions regulieres ----------------------- */
export function panneauRegex(entree, etat, redessiner) {
  const box = frag();
  box.appendChild(sec('Expression reguliere', 'testee sur le texte de travail'));

  const champ = el('input', {
    type: 'text', class: 'field', spellcheck: 'false',
    placeholder: '([a-z]+)=([0-9]+)', value: etat.motif, dataset: { champ: 'regex-motif' }
  });
  const options = el('input', {
    type: 'text', class: 'field', spellcheck: 'false',
    placeholder: 'gi', value: etat.options, style: 'max-width:90px', dataset: { champ: 'regex-options' }
  });
  const remplacement = el('input', {
    type: 'text', class: 'field', spellcheck: 'false',
    placeholder: t('remplacement, $1 pour un groupe'), value: etat.remplacement || '', dataset: { champ: 'regex-remplacement' }
  });
  champ.addEventListener('change', () => { etat.motif = champ.value; redessiner(); });
  options.addEventListener('change', () => { etat.options = options.value; redessiner(); });
  remplacement.addEventListener('change', () => { etat.remplacement = remplacement.value; redessiner(); });
  box.appendChild(el('div', { class: 'actions' }, [champ, options]));
  box.appendChild(el('div', { class: 'actions' }, [remplacement]));

  if (!etat.motif) {
    box.appendChild(el('p', { class: 'note', text: t('Ecrivez une expression pour voir ses correspondances.') }));
    return box;
  }

  let re;
  try { re = new RegExp(etat.motif, etat.options.includes('g') ? etat.options : etat.options + 'g'); }
  catch (e) {
    box.appendChild(el('p', { class: 'note warn', text: t('Expression invalide : ') + te(e) }));
    return box;
  }

  const trouves = [];
  let m, garde = 0;
  while ((m = re.exec(String(entree))) !== null && garde++ < 500) {
    trouves.push({ texte: m[0], index: m.index, groupes: m.slice(1) });
    if (m.index === re.lastIndex) re.lastIndex++;
  }

  box.appendChild(sec('Correspondances', trouves.length + (garde >= 500 ? ' ' + t('(arretees a 500)') : '')));
  if (!trouves.length) {
    box.appendChild(el('p', { class: 'note', text: t('Aucune correspondance.') }));
    return box;
  }
  for (const tr of trouves) {
    add(box, kv('@' + tr.index, tr.texte + (tr.groupes.length
      ? '   ·   ' + tr.groupes.map((g, i) => '$' + (i + 1) + '=' + g).join('  ') : ''), { copy: true }));
  }

  if (etat.remplacement) {
    const resultat = String(entree).replace(re, etat.remplacement);
    box.appendChild(sec('Apres remplacement', tp('{n} caracteres', { n: resultat.length })));
    box.appendChild(el('pre', { class: 'pre', text: resultat }));
    box.appendChild(el('div', { class: 'actions' },
      button('Copier le resultat', () => copy(resultat, 'Resultat copie'))));
  }
  return box;
}
