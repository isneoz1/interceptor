/* Chaine de certificats — SWIFT (by D4RK)
 *
 * Des certificats colles en PEM, dans n importe quel ordre — un fichier
 * fullchain.pem, la sortie de « openssl s_client -showcerts » — remis dans
 * l ordre de la chaine, puis chaque maillon verifie comme le ferait un
 * client TLS (RFC 5280, 6.1, dans ses grandes lignes) :
 *   - la signature de chaque certificat, verifiee par WebCrypto avec la cle
 *     de son emetteur : RSA PKCS #1 v1.5, RSA-PSS, ECDSA P-256/P-384/P-521,
 *     Ed25519 ;
 *   - l emetteur nomme correspond au sujet du suivant, identifiants de cle
 *     compris ;
 *   - chaque emetteur est une autorite (cA) qui peut signer des certificats
 *     (keyCertSign), dans la limite de pathLenConstraint ;
 *   - chacun est en cours de validite ; la feuille couvre le nom demande.
 *
 * La confiance dans la racine n est pas jugee ici : elle depend du magasin
 * du navigateur. On dit seulement si la chaine monte jusqu a une racine
 * auto-signee, ou ou elle s arrete.
 */
import { lireTlv, enfantsTlv, octetsDe, contenuDe, oidTexte, ecdsaDerVersBrut } from './der-ecrire.js';
import { resumerCertificat } from './asn1.js';
import { base64VersOctets } from './bytes.js';
import { nomCouvre } from './verification-site.js';

/** Tous les blocs CERTIFICATE d un texte, dans l ordre. */
export function lireCertificatsPem(texte) {
  const out = [];
  for (const m of String(texte == null ? '' : texte).matchAll(/-----BEGIN (?:X509 |TRUSTED )?CERTIFICATE-----([\s\S]*?)-----END (?:X509 |TRUSTED )?CERTIFICATE-----/g)) {
    out.push(base64VersOctets(m[1].replace(/\s+/g, '')));
  }
  return out;
}

const egal = (a, b) => a && b && a.length === b.length && a.every((x, i) => x === b[i]);
const hex = o => [...o].map(b => b.toString(16).padStart(2, '0')).join(':').toUpperCase();

/** Les morceaux d un certificat dont la verification a besoin. */
export function decouperCertificat(der) {
  const cert = lireTlv(der, 0);
  const [tbs, algo, signature] = enfantsTlv(der, cert);
  if (!tbs || !algo || !signature || signature.etiquette !== 0x03) throw new Error('ce bloc n est pas un certificat X.509');
  const champs = enfantsTlv(der, tbs);
  const d = champs[0] && champs[0].etiquette === 0xa0 ? 1 : 0;
  const [algoOid, algoParams] = enfantsTlv(der, algo);
  const spki = champs[d + 5];
  const [spkiAlgo] = enfantsTlv(der, spki);
  const [cleOid, cleParams] = enfantsTlv(der, spkiAlgo);
  let pathLen = null;
  for (const c of champs) {
    if (c.etiquette !== 0xa3) continue;
    const [exts] = enfantsTlv(der, c);
    for (const ext of enfantsTlv(der, exts)) {
      const parties = enfantsTlv(der, ext);
      if (oidTexte(contenuDe(der, parties[0])) !== '2.5.29.19') continue;
      const valeur = parties[parties.length - 1];
      const contraintes = lireTlv(der, valeur.debutContenu);
      for (const e of enfantsTlv(der, contraintes)) {
        if (e.etiquette === 0x02) pathLen = Number(BigInt('0x' + ([...contenuDe(der, e)].map(b => b.toString(16).padStart(2, '0')).join('') || '0')));
      }
    }
  }
  const bitsSignature = contenuDe(der, signature);
  return {
    tbs: octetsDe(der, tbs), algorithme: oidTexte(contenuDe(der, algoOid)), parametres: algoParams ? octetsDe(der, algoParams) : null,
    signature: bitsSignature.subarray(1), emetteur: octetsDe(der, champs[d + 2]), sujet: octetsDe(der, champs[d + 4]),
    spki: octetsDe(der, spki), algorithmeCle: oidTexte(contenuDe(der, cleOid)),
    courbe: cleParams && cleParams.etiquette === 0x06 ? oidTexte(contenuDe(der, cleParams)) : null, pathLen
  };
}

const HACHAGES = new Map([['1.3.14.3.2.26', 'SHA-1'], ['2.16.840.1.101.3.4.2.1', 'SHA-256'], ['2.16.840.1.101.3.4.2.2', 'SHA-384'], ['2.16.840.1.101.3.4.2.3', 'SHA-512']]);
const COURBES = new Map([['1.2.840.10045.3.1.7', ['P-256', 32]], ['1.3.132.0.34', ['P-384', 48]], ['1.3.132.0.35', ['P-521', 66]]]);
export const ALGORITHMES_SIGNATURE = new Map([
  ['1.2.840.113549.1.1.5', { nom: 'RSA PKCS #1 v1.5 SHA-1', algo: 'RSASSA-PKCS1-v1_5', hash: 'SHA-1', faible: true }],
  ['1.2.840.113549.1.1.11', { nom: 'RSA PKCS #1 v1.5 SHA-256', algo: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }],
  ['1.2.840.113549.1.1.12', { nom: 'RSA PKCS #1 v1.5 SHA-384', algo: 'RSASSA-PKCS1-v1_5', hash: 'SHA-384' }],
  ['1.2.840.113549.1.1.13', { nom: 'RSA PKCS #1 v1.5 SHA-512', algo: 'RSASSA-PKCS1-v1_5', hash: 'SHA-512' }],
  ['1.2.840.113549.1.1.10', { nom: 'RSA-PSS', algo: 'RSA-PSS' }],
  ['1.2.840.10045.4.1', { nom: 'ECDSA SHA-1', algo: 'ECDSA', hash: 'SHA-1', faible: true }],
  ['1.2.840.10045.4.3.2', { nom: 'ECDSA SHA-256', algo: 'ECDSA', hash: 'SHA-256' }],
  ['1.2.840.10045.4.3.3', { nom: 'ECDSA SHA-384', algo: 'ECDSA', hash: 'SHA-384' }],
  ['1.2.840.10045.4.3.4', { nom: 'ECDSA SHA-512', algo: 'ECDSA', hash: 'SHA-512' }],
  ['1.3.101.112', { nom: 'Ed25519', algo: 'Ed25519' }],
  ['1.3.101.113', { nom: 'Ed448', algo: 'Ed448' }],
  ['1.2.840.113549.1.1.4', { nom: 'RSA MD5', algo: null, faible: true }]
]);

/* RSASSA-PSS-params (RFC 4055) : hachage [0], sel [2] — SHA-1 et 20 par defaut. */
function parametresPss(params) {
  let hash = 'SHA-1';
  let sel = 20;
  if (!params || params[0] !== 0x30) return { hash, sel };
  const seq = lireTlv(params, 0);
  for (const e of enfantsTlv(params, seq)) {
    if (e.etiquette === 0xa0) {
      const algo = lireTlv(params, e.debutContenu);
      const [o] = enfantsTlv(params, algo);
      hash = HACHAGES.get(oidTexte(contenuDe(params, o))) || hash;
    } else if (e.etiquette === 0xa2) {
      const n = lireTlv(params, e.debutContenu);
      sel = [...contenuDe(params, n)].reduce((v, b) => v * 256 + b, 0);
    }
  }
  return { hash, sel };
}

/**
 * La signature de `donnees` est-elle de la cle `spki` ? Rend { ok, nom, raison }.
 * Partage par les certificats et les demandes de certificat.
 */
export async function verifierSignatureDer({ donnees, signature, algorithme, parametres, spki, algorithmeCle, courbe }) {
  const a = ALGORITHMES_SIGNATURE.get(algorithme);
  if (!a) return { ok: null, nom: algorithme, raison: 'algorithme de signature non pris en charge : ' + algorithme };
  if (!a.algo) return { ok: null, nom: a.nom, raison: 'algorithme de signature trop ancien pour etre verifie : ' + a.nom };
  const subtle = globalThis.crypto && globalThis.crypto.subtle;
  if (!subtle) return { ok: null, nom: a.nom, raison: 'WebCrypto indisponible' };
  try {
    if (a.algo === 'RSASSA-PKCS1-v1_5') {
      const cle = await subtle.importKey('spki', spki, { name: a.algo, hash: a.hash }, false, ['verify']);
      return { ok: await subtle.verify({ name: a.algo }, cle, signature, donnees), nom: a.nom, faible: !!a.faible };
    }
    if (a.algo === 'RSA-PSS') {
      const p = parametresPss(parametres);
      const cle = await subtle.importKey('spki', spki, { name: 'RSA-PSS', hash: p.hash }, false, ['verify']);
      return { ok: await subtle.verify({ name: 'RSA-PSS', saltLength: p.sel }, cle, signature, donnees), nom: 'RSA-PSS ' + p.hash };
    }
    if (a.algo === 'ECDSA') {
      const c = COURBES.get(courbe);
      if (!c) return { ok: null, nom: a.nom, raison: 'courbe non prise en charge : ' + courbe };
      const cle = await subtle.importKey('spki', spki, { name: 'ECDSA', namedCurve: c[0] }, false, ['verify']);
      return { ok: await subtle.verify({ name: 'ECDSA', hash: a.hash }, cle, ecdsaDerVersBrut(signature, c[1]), donnees), nom: a.nom + ' ' + c[0], faible: !!a.faible };
    }
    const cle = await subtle.importKey('spki', spki, { name: a.algo }, false, ['verify']);
    return { ok: await subtle.verify({ name: a.algo }, cle, signature, donnees), nom: a.nom };
  } catch (e) {
    return { ok: null, nom: a.nom, raison: 'verification impossible : ' + String((e && e.message) || e) };
  }
}

/** Un certificat lu : ses morceaux et son resume lisible. */
export function lireCertificat(der) {
  return { der, morceaux: decouperCertificat(der), resume: resumerCertificat(der) };
}

/* L emetteur de c parmi les autres : meme nom, et meme identifiant de cle
   quand les deux le donnent. */
function emetteurDe(c, candidats) {
  const parNom = candidats.filter(x => x !== c && egal(x.morceaux.sujet, c.morceaux.emetteur));
  if (parNom.length <= 1) return parNom[0] || null;
  const aki = c.resume.identifiantCleAutorite;
  return parNom.find(x => aki && x.resume.identifiantCle === aki) || parNom[0];
}

/** Remet les certificats dans l ordre : feuille d abord, racine en dernier. */
export function ordonnerChaine(certificats) {
  const emetteurs = new Set();
  for (const c of certificats) {
    const e = emetteurDe(c, certificats);
    if (e) emetteurs.add(e);
  }
  const feuilles = certificats.filter(c => !emetteurs.has(c));
  const depart = feuilles.find(c => !c.resume.autorite) || feuilles[0] || certificats[0];
  const chaine = [];
  for (let c = depart; c && !chaine.includes(c); c = emetteurDe(c, certificats)) chaine.push(c);
  return { chaine, restes: certificats.filter(c => !chaine.includes(c)) };
}

/**
 * Verifie une chaine collee.
 * @returns {{ maillons: [{ cert, role, signature, constats }], restes, complete, autoSignee }}
 */
export async function verifierChaine(texte, { nom = '', maintenant = Date.now() } = {}) {
  const ders = lireCertificatsPem(texte);
  if (!ders.length) throw new Error('aucun certificat PEM (-----BEGIN CERTIFICATE-----) dans ce texte');
  const certificats = ders.map(lireCertificat);
  const { chaine, restes } = ordonnerChaine(certificats);
  const maillons = [];
  for (let k = 0; k < chaine.length; k++) {
    const c = chaine[k];
    const emetteur = chaine[k + 1] || null;
    const autoSignee = egal(c.morceaux.sujet, c.morceaux.emetteur);
    const constats = [];
    const constat = (grave, cle, valeurs) => constats.push({ grave, cle, valeurs: valeurs || {} });
    const debut = Date.parse(c.resume.valideDes);
    const fin = Date.parse(c.resume.valideJusqua);
    if (Number.isFinite(debut) && debut > maintenant) constat(true, 'pas encore valide');
    if (Number.isFinite(fin) && fin < maintenant) constat(true, 'expire depuis {n} jour(s)', { n: Math.ceil((maintenant - fin) / 86400000) });
    else if (Number.isFinite(fin) && fin - maintenant < 30 * 86400000) constat(false, 'expire dans {n} jour(s)', { n: Math.floor((fin - maintenant) / 86400000) });
    const signeur = emetteur || (autoSignee ? c : null);
    let signature = null;
    if (signeur) {
      signature = await verifierSignatureDer({
        donnees: c.morceaux.tbs, signature: c.morceaux.signature, algorithme: c.morceaux.algorithme, parametres: c.morceaux.parametres,
        spki: signeur.morceaux.spki, algorithmeCle: signeur.morceaux.algorithmeCle, courbe: signeur.morceaux.courbe
      });
      if (signature.ok === false) constat(true, emetteur ? 'la signature ne correspond pas a la cle de l emetteur' : 'la signature ne correspond pas a sa propre cle');
      if (signature.faible) constat(true, 'signe avec {a}, refuse par les navigateurs', { a: signature.nom });
    }
    if (emetteur) {
      if (!emetteur.resume.autorite) constat(true, 'son emetteur n est pas une autorite de certification (cA absent)');
      if (emetteur.resume.usages.length && !emetteur.resume.usages.includes('signature de certificat')) constat(true, 'la cle de son emetteur n a pas l usage « signature de certificat »');
      const aki = c.resume.identifiantCleAutorite;
      const ski = emetteur.resume.identifiantCle;
      if (aki && ski && aki !== ski) constat(true, 'identifiant de cle d autorite different de celui de l emetteur');
      /* pathLenConstraint : combien d intermediaires (hors feuille et hors
         auto-emis) peuvent suivre cet emetteur. */
      const intermediaires = chaine.slice(1, k + 1).filter(x => !egal(x.morceaux.sujet, x.morceaux.emetteur)).length;
      if (emetteur.morceaux.pathLen != null && intermediaires > emetteur.morceaux.pathLen) {
        constat(true, 'chaine plus longue que ne le permet pathLenConstraint ({n}) de l emetteur', { n: emetteur.morceaux.pathLen });
      }
      const debutE = Date.parse(emetteur.resume.valideDes);
      if (Number.isFinite(debutE) && Number.isFinite(debut) && debut < debutE) constat(false, 'emis avant le debut de validite de son emetteur');
    } else if (!autoSignee) {
      constat(true, 'son emetteur manque : {e}', { e: c.resume.emetteur });
    }
    const role = k === 0 && !(chaine.length === 1 && autoSignee && c.resume.autorite) ? 'feuille' : autoSignee ? 'racine' : 'intermediaire';
    if (role === 'feuille') {
      if (nom && !c.resume.noms.some(n => nomCouvre(n, nom)) && !(c.resume.adressesIp || []).includes(nom)) constat(true, 'ne couvre pas {nom}', { nom });
      if (!c.resume.noms.length && !(c.resume.adressesIp || []).length) constat(false, 'aucun nom alternatif (SAN) : les navigateurs ignorent le CN');
      if (c.resume.usagesEtendus.length && !c.resume.usagesEtendus.some(u => /serveur|server|toute|any/i.test(u))) constat(false, 'usages etendus sans authentification de serveur TLS');
      if (Number.isFinite(debut) && Number.isFinite(fin) && fin - debut > 398 * 86400000) constat(false, 'valide plus de 398 jours : refuse par les navigateurs pour un certificat public');
      if (c.resume.autorite) constat(false, 'la feuille est elle-meme une autorite (cA)');
    }
    if (/RSA/i.test(c.resume.algorithmeDeCle || '') && c.resume.tailleDeCle && c.resume.tailleDeCle < 2048) constat(true, 'cle RSA de {n} bits : moins de 2048', { n: c.resume.tailleDeCle });
    maillons.push({ cert: c, role, autoSignee, signature, constats, empreinte: null });
  }
  const derniere = chaine[chaine.length - 1];
  const autoSignee = !!derniere && egal(derniere.morceaux.sujet, derniere.morceaux.emetteur);
  for (const m of maillons) {
    const empreinte = await globalThis.crypto.subtle.digest('SHA-256', m.cert.der);
    m.empreinte = hex(new Uint8Array(empreinte));
  }
  return { maillons, restes: restes.map(r => r.resume), complete: autoSignee, autoSignee };
}
