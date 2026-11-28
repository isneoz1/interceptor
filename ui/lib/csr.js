/* Cle, demande de certificat et certificat auto-signe — SWIFT (by D4RK)
 *
 * Tout se fait dans le navigateur, par WebCrypto : la cle privee ne quitte
 * jamais la page. On choisit un type de cle (RSA 2048 a 4096, ECDSA P-256 ou
 * P-384, Ed25519), un sujet et des noms ; on obtient :
 *   - la cle privee (PKCS #8) et la cle publique (SPKI) en PEM, et en JWK ;
 *   - une demande de certificat PKCS #10 (RFC 2986) a envoyer a une autorite,
 *     noms alternatifs (SAN) dans une extensionRequest ;
 *   - ou un certificat X.509 v3 auto-signe (RFC 5280) pour un serveur de
 *     test : contraintes de base, usages, SAN, identifiants de cle.
 *
 * Et la lecture d une demande collee : son sujet, ses noms, sa cle, et sa
 * signature verifiee — une demande signee par une autre cle que la sienne
 * est refusee par toute autorite.
 */
import {
  concat, sequence, ensemble, entier, oid, utf8, imprimable, ia5, nul, booleen, octetsChaine, bits, explicite, implicite,
  temps, tlv, ecdsaBrutVersDer, lireTlv, enfantsTlv, octetsDe, contenuDe, oidTexte, enPem
} from './der-ecrire.js';
import { verifierSignatureDer, ALGORITHMES_SIGNATURE } from './chaine-certificats.js';
import { base64VersOctets } from './bytes.js';

export const TYPES_CLE = [
  { id: 'rsa2048', nom: 'RSA 2048', genre: 'RSA', bits: 2048 },
  { id: 'rsa3072', nom: 'RSA 3072', genre: 'RSA', bits: 3072 },
  { id: 'rsa4096', nom: 'RSA 4096', genre: 'RSA', bits: 4096 },
  { id: 'p256', nom: 'ECDSA P-256', genre: 'EC', courbe: 'P-256', hash: 'SHA-256', signature: '1.2.840.10045.4.3.2' },
  { id: 'p384', nom: 'ECDSA P-384', genre: 'EC', courbe: 'P-384', hash: 'SHA-384', signature: '1.2.840.10045.4.3.3' },
  { id: 'ed25519', nom: 'Ed25519', genre: 'Ed25519', signature: '1.3.101.112' }
];
const typeDe = id => TYPES_CLE.find(x => x.id === id) || TYPES_CLE[0];

const subtle = () => {
  const s = globalThis.crypto && globalThis.crypto.subtle;
  if (!s) throw new Error('WebCrypto indisponible');
  return s;
};

function parametresGeneration(type) {
  if (type.genre === 'RSA') return { name: 'RSASSA-PKCS1-v1_5', modulusLength: type.bits, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' };
  if (type.genre === 'EC') return { name: 'ECDSA', namedCurve: type.courbe };
  return { name: 'Ed25519' };
}

/** Une paire de cles, et ses formes exportees. */
export async function genererCle(id) {
  const type = typeDe(id);
  const paire = await subtle().generateKey(parametresGeneration(type), true, ['sign', 'verify']);
  const spki = new Uint8Array(await subtle().exportKey('spki', paire.publicKey));
  const pkcs8 = new Uint8Array(await subtle().exportKey('pkcs8', paire.privateKey));
  const jwkPrive = await subtle().exportKey('jwk', paire.privateKey);
  const jwkPublic = await subtle().exportKey('jwk', paire.publicKey);
  return { type: type.id, nom: type.nom, paire, spki, pkcs8, jwkPrive, jwkPublic,
    pemPrive: enPem(pkcs8, 'PRIVATE KEY'), pemPublic: enPem(spki, 'PUBLIC KEY') };
}

/** Une cle privee PKCS #8 collee (PEM), pour signer avec une cle existante. */
export async function importerClePrivee(pem, id) {
  const m = /-----BEGIN PRIVATE KEY-----([\s\S]*?)-----END PRIVATE KEY-----/.exec(String(pem || ''));
  if (!m) throw new Error('cle privee PKCS #8 attendue (-----BEGIN PRIVATE KEY-----)');
  const pkcs8 = base64VersOctets(m[1].replace(/\s+/g, ''));
  const type = typeDe(id);
  const algo = type.genre === 'RSA' ? { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' } : type.genre === 'EC' ? { name: 'ECDSA', namedCurve: type.courbe } : { name: 'Ed25519' };
  const privee = await subtle().importKey('pkcs8', pkcs8, algo, true, ['sign']);
  const jwk = await subtle().exportKey('jwk', privee);
  const publicJwk = { ...jwk };
  for (const k of ['d', 'p', 'q', 'dp', 'dq', 'qi', 'oth']) delete publicJwk[k];
  publicJwk.key_ops = ['verify'];
  const publique = await subtle().importKey('jwk', publicJwk, algo, true, ['verify']);
  const spki = new Uint8Array(await subtle().exportKey('spki', publique));
  return { type: type.id, nom: type.nom, paire: { privateKey: privee, publicKey: publique }, spki, pkcs8,
    jwkPrive: jwk, jwkPublic: publicJwk, pemPrive: enPem(pkcs8, 'PRIVATE KEY'), pemPublic: enPem(spki, 'PUBLIC KEY') };
}

/* --------------------------------- Noms ----------------------------------- */
export const ATTRIBUTS_NOM = [
  ['C', '2.5.4.6'], ['ST', '2.5.4.8'], ['L', '2.5.4.7'], ['O', '2.5.4.10'], ['OU', '2.5.4.11'], ['CN', '2.5.4.3'],
  ['emailAddress', '1.2.840.113549.1.9.1']
];
const NOMS_OID = new Map([['2.5.4.3', 'CN'], ['2.5.4.6', 'C'], ['2.5.4.7', 'L'], ['2.5.4.8', 'ST'], ['2.5.4.10', 'O'], ['2.5.4.11', 'OU'],
  ['2.5.4.5', 'serialNumber'], ['2.5.4.9', 'street'], ['2.5.4.17', 'postalCode'], ['2.5.4.42', 'GN'], ['2.5.4.4', 'SN'],
  ['0.9.2342.19200300.100.1.25', 'DC'], ['0.9.2342.19200300.100.1.1', 'UID'], ['1.2.840.113549.1.9.1', 'E'], ['2.5.4.97', 'organizationIdentifier']]);

/** Le nom distinctif d un sujet : { CN, O, OU, L, ST, C, emailAddress }. */
export function nomDistinctif(sujet) {
  const rdn = [];
  for (const [cle, o] of ATTRIBUTS_NOM) {
    const v = String((sujet && sujet[cle]) || '').trim();
    if (!v) continue;
    if (cle === 'C' && !/^[A-Za-z]{2}$/.test(v)) throw new Error('le pays (C) s ecrit en deux lettres, par exemple FR');
    const valeur = cle === 'C' ? imprimable(v.toUpperCase()) : cle === 'emailAddress' ? ia5(v) : utf8(v);
    rdn.push(ensemble(sequence(oid(o), valeur)));
  }
  if (!rdn.length) throw new Error('sujet vide : donnez au moins un nom commun (CN)');
  return sequence(...rdn);
}

/** Un Name DER lu en texte « CN=..., O=... ». */
export function nomEnTexte(o, element) {
  const morceaux = [];
  for (const ens of enfantsTlv(o, element)) {
    for (const paire of enfantsTlv(o, ens)) {
      const [type, valeur] = enfantsTlv(o, paire);
      const code = oidTexte(contenuDe(o, type));
      const brut = contenuDe(o, valeur);
      const texte = valeur.etiquette === 0x1e ? new TextDecoder('utf-16be').decode(brut) : new TextDecoder().decode(brut);
      morceaux.push((NOMS_OID.get(code) || code) + '=' + texte);
    }
  }
  return morceaux.join(', ');
}

const IPV4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
function octetsIpv6(texte) {
  const [gauche, droite] = texte.split('::');
  const g = gauche ? gauche.split(':') : [];
  const d = droite !== undefined ? (droite ? droite.split(':') : []) : null;
  const groupes = d === null ? g : [...g, ...Array(8 - g.length - d.length).fill('0'), ...d];
  if (groupes.length !== 8 || groupes.some(x => !/^[0-9a-f]{1,4}$/i.test(x))) return null;
  return groupes.flatMap(x => { const v = parseInt(x, 16); return [v >> 8, v & 0xff]; });
}

/** Les noms alternatifs : DNS, adresse IP, courriel ou URI, devines a leur forme. */
export function lireNoms(texte) {
  return String(texte || '').split(/[\s,;]+/).map(x => x.trim()).filter(Boolean).map(n => {
    if (IPV4.test(n)) return { sorte: 'IP', valeur: n, octets: n.split('.').map(Number) };
    const v6 = n.includes(':') && !/^[a-z][a-z0-9+.-]*:\/\//i.test(n) ? octetsIpv6(n.replace(/^\[|\]$/g, '')) : null;
    if (v6) return { sorte: 'IP', valeur: n, octets: v6 };
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(n)) return { sorte: 'URI', valeur: n };
    if (n.includes('@')) return { sorte: 'courriel', valeur: n };
    if (!/^(\*\.)?([a-z0-9_]([a-z0-9-]{0,61}[a-z0-9])?\.)*[a-z0-9_]([a-z0-9-]{0,61}[a-z0-9])?$/i.test(n)) throw new Error('nom alternatif invalide : ' + n);
    return { sorte: 'DNS', valeur: n.toLowerCase() };
  });
}

function nomsGeneraux(noms) {
  return sequence(...noms.map(n => (n.sorte === 'IP' ? implicite(7, Uint8Array.from(n.octets))
    : n.sorte === 'URI' ? implicite(6, new TextEncoder().encode(n.valeur))
    : n.sorte === 'courriel' ? implicite(1, new TextEncoder().encode(n.valeur))
    : implicite(2, new TextEncoder().encode(n.valeur)))));
}

const extension = (o, valeur, critique = false) => sequence(oid(o), critique ? booleen(true) : null, octetsChaine(valeur));

/* keyUsage (RFC 5280, 4.2.1.3) : bit 0 a gauche. */
function usages(liste) {
  const POS = { digitalSignature: 0, nonRepudiation: 1, keyEncipherment: 2, dataEncipherment: 3, keyAgreement: 4, keyCertSign: 5, cRLSign: 6 };
  let v = 0;
  let dernier = 0;
  for (const u of liste) { v |= 0x80 >> POS[u]; dernier = Math.max(dernier, POS[u]); }
  /* DER : les bits nuls de fin ne s ecrivent pas. */
  return bits(Uint8Array.from([v & 0xff]), 7 - dernier);
}

/* ------------------------------- Signature -------------------------------- */
function identifiantAlgorithme(type) {
  if (type.genre === 'RSA') return sequence(oid('1.2.840.113549.1.1.11'), nul());
  return sequence(oid(type.signature));
}

async function signer(type, privee, donnees) {
  if (type.genre === 'RSA') return new Uint8Array(await subtle().sign({ name: 'RSASSA-PKCS1-v1_5' }, privee, donnees));
  if (type.genre === 'EC') return ecdsaBrutVersDer(new Uint8Array(await subtle().sign({ name: 'ECDSA', hash: type.hash }, privee, donnees)));
  return new Uint8Array(await subtle().sign({ name: 'Ed25519' }, privee, donnees));
}

async function identifiantCle(spki) {
  /* RFC 5280, 4.2.1.2, methode 1 : SHA-1 de la cle publique (BIT STRING). */
  const racine = lireTlv(spki, 0);
  const [, bitsCle] = enfantsTlv(spki, racine);
  const cle = contenuDe(spki, bitsCle).subarray(1);
  return new Uint8Array(await subtle().digest('SHA-1', cle));
}

/** Une demande de certificat PKCS #10. */
export async function creerCsr({ cle, sujet, noms = [] }) {
  const type = typeDe(cle.type);
  const extensions = noms.length ? [extension('2.5.29.17', nomsGeneraux(noms))] : [];
  /* attributes [0] IMPLICIT SET OF Attribute, present meme vide. */
  const requeteExt = extensions.length
    ? tlv(0xa0, sequence(oid('1.2.840.113549.1.9.14'), ensemble(sequence(...extensions))))
    : tlv(0xa0, new Uint8Array(0));
  const info = sequence(entier(0), nomDistinctif(sujet), cle.spki, requeteExt);
  const signature = await signer(type, cle.paire.privateKey, info);
  const der = sequence(info, identifiantAlgorithme(type), bits(signature));
  return { der, pem: enPem(der, 'CERTIFICATE REQUEST') };
}

/** Un certificat X.509 v3 auto-signe. */
export async function creerAutoSigne({ cle, sujet, noms = [], jours = 365, autorite = false, maintenant = Date.now() }) {
  const type = typeDe(cle.type);
  const serie = crypto.getRandomValues(new Uint8Array(16));
  serie[0] = (serie[0] & 0x7f) | 0x01;
  const ski = await identifiantCle(cle.spki);
  const nom = nomDistinctif(sujet);
  const debut = new Date(maintenant - 60000);
  const fin = new Date(maintenant + Math.max(1, Number(jours) || 365) * 86400000);
  const liste = autorite ? ['digitalSignature', 'keyCertSign', 'cRLSign'] : type.genre === 'RSA' ? ['digitalSignature', 'keyEncipherment'] : ['digitalSignature'];
  const extensions = [
    extension('2.5.29.19', sequence(autorite ? booleen(true) : null), true),
    extension('2.5.29.15', usages(liste), true),
    autorite ? null : extension('2.5.29.37', sequence(oid('1.3.6.1.5.5.7.3.1'), oid('1.3.6.1.5.5.7.3.2'))),
    noms.length ? extension('2.5.29.17', nomsGeneraux(noms)) : null,
    extension('2.5.29.14', octetsChaine(ski)),
    extension('2.5.29.35', sequence(implicite(0, ski)))
  ].filter(Boolean);
  const tbs = sequence(explicite(0, entier(2)), entier(serie), identifiantAlgorithme(type), nom, sequence(temps(debut), temps(fin)),
    nom, cle.spki, explicite(3, sequence(...extensions)));
  const signature = await signer(type, cle.paire.privateKey, tbs);
  const der = sequence(tbs, identifiantAlgorithme(type), bits(signature));
  return { der, pem: enPem(der, 'CERTIFICATE') };
}

/* -------------------------------- Lecture --------------------------------- */
const NOMS_COURBES = new Map([['1.2.840.10045.3.1.7', 'P-256'], ['1.3.132.0.34', 'P-384'], ['1.3.132.0.35', 'P-521']]);
const NOMS_CLES = new Map([['1.2.840.113549.1.1.1', 'RSA'], ['1.2.840.10045.2.1', 'EC'], ['1.3.101.112', 'Ed25519'], ['1.3.101.113', 'Ed448'], ['1.2.840.113549.1.1.10', 'RSA-PSS']]);

/** Une demande de certificat collee : sujet, cle, noms, signature verifiee. */
export async function lireCsr(texte) {
  const m = /-----BEGIN (?:NEW )?CERTIFICATE REQUEST-----([\s\S]*?)-----END (?:NEW )?CERTIFICATE REQUEST-----/.exec(String(texte || ''));
  if (!m) throw new Error('aucune demande de certificat (-----BEGIN CERTIFICATE REQUEST-----) dans ce texte');
  const o = base64VersOctets(m[1].replace(/\s+/g, ''));
  const racine = lireTlv(o, 0);
  const [info, algo, sig] = enfantsTlv(o, racine);
  if (!info || !algo || !sig) throw new Error('demande de certificat illisible');
  const [version, sujet, spkiTlv, attributs] = enfantsTlv(o, info);
  const spki = octetsDe(o, spkiTlv);
  const [spkiAlgo, spkiBits] = enfantsTlv(o, spkiTlv);
  const [cleOid, cleParams] = enfantsTlv(o, spkiAlgo);
  const algorithmeCle = oidTexte(contenuDe(o, cleOid));
  const courbe = cleParams && cleParams.etiquette === 0x06 ? oidTexte(contenuDe(o, cleParams)) : null;
  let tailleCle = null;
  if (NOMS_CLES.get(algorithmeCle) === 'RSA') {
    const cle = contenuDe(o, spkiBits).subarray(1);
    const seq = lireTlv(cle, 0);
    const [n] = enfantsTlv(cle, seq);
    let module = contenuDe(cle, n);
    while (module.length && module[0] === 0) module = module.subarray(1);
    tailleCle = module.length * 8 - (module.length ? Math.clz32(module[0]) - 24 : 0);
  }
  const noms = [];
  const extensions = [];
  if (attributs && attributs.etiquette === 0xa0) {
    for (const attr of enfantsTlv(o, attributs)) {
      const [t, valeurs] = enfantsTlv(o, attr);
      if (oidTexte(contenuDe(o, t)) !== '1.2.840.113549.1.9.14') continue;
      const [exts] = enfantsTlv(o, valeurs);
      for (const ext of enfantsTlv(o, exts)) {
        const parties = enfantsTlv(o, ext);
        const code = oidTexte(contenuDe(o, parties[0]));
        extensions.push(code);
        if (code !== '2.5.29.17') continue;
        const valeur = parties[parties.length - 1];
        const gn = lireTlv(o, valeur.debutContenu);
        for (const nomG of enfantsTlv(o, gn)) {
          const brut = contenuDe(o, nomG);
          const n = nomG.etiquette & 0x1f;
          if (n === 7) noms.push(brut.length === 4 ? [...brut].join('.') : [...brut].reduce((s, b, k) => s + (k && !(k % 2) ? ':' : '') + b.toString(16).padStart(2, '0'), ''));
          else noms.push(new TextDecoder().decode(brut));
        }
      }
    }
  }
  const algorithme = oidTexte(contenuDe(o, enfantsTlv(o, algo)[0]));
  const parametres = enfantsTlv(o, algo)[1] ? octetsDe(o, enfantsTlv(o, algo)[1]) : null;
  const verdict = await verifierSignatureDer({
    donnees: octetsDe(o, info), signature: contenuDe(o, sig).subarray(1), algorithme, parametres, spki, algorithmeCle, courbe
  });
  return {
    version: contenuDe(o, version)[0], sujet: nomEnTexte(o, sujet), algorithmeCle: NOMS_CLES.get(algorithmeCle) || algorithmeCle,
    courbe: courbe ? NOMS_COURBES.get(courbe) || courbe : null, tailleCle, noms, extensions,
    algorithme: (ALGORITHMES_SIGNATURE.get(algorithme) || {}).nom || algorithme, signature: verdict, der: o
  };
}
