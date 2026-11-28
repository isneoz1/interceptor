/* Ecriture DER (ASN.1) — SWIFT (by D4RK)
 *
 * Le pendant en ecriture de lib/asn1.js : de quoi composer une demande de
 * certificat (PKCS #10), un certificat X.509 ou une signature ECDSA, octet
 * par octet, selon les regles DER de X.690 — longueur la plus courte,
 * entiers sans zero de tete superflu, booleen vrai valant 0xFF.
 *
 * Et une lecture minimale qui garde les positions : verifier une signature
 * demande les octets exacts de la partie signee, en-tete compris, que
 * l arbre de lib/asn1.js ne garde pas.
 */

export function concat(parties) {
  const liste = parties.filter(Boolean).map(p => (p instanceof Uint8Array ? p : Uint8Array.from(p)));
  const out = new Uint8Array(liste.reduce((n, p) => n + p.length, 0));
  let k = 0;
  for (const p of liste) { out.set(p, k); k += p.length; }
  return out;
}

export function longueur(n) {
  if (n < 0x80) return [n];
  const octets = [];
  for (let v = n; v > 0; v = Math.floor(v / 256)) octets.unshift(v & 0xff);
  return [0x80 | octets.length, ...octets];
}

/** Un element : etiquette, longueur, contenu (octets ou tableau de nombres). */
export const tlv = (etiquette, contenu) => {
  const c = contenu instanceof Uint8Array ? contenu : Uint8Array.from(contenu || []);
  return concat([[etiquette], longueur(c.length), c]);
};

export const sequence = (...parties) => tlv(0x30, concat(parties));
/* SET OF en DER : les elements tries par leurs octets (X.690, 11.6). */
export const ensemble = (...parties) => {
  const tries = parties.filter(Boolean).map(p => (p instanceof Uint8Array ? p : Uint8Array.from(p))).sort((a, b) => {
    for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return a[i] - b[i];
    return a.length - b.length;
  });
  return tlv(0x31, concat(tries));
};

/** INTEGER depuis des octets non signes, un nombre ou un BigInt. */
export function entier(valeur) {
  let octets;
  if (valeur instanceof Uint8Array || Array.isArray(valeur)) octets = [...valeur];
  else {
    let v = BigInt(valeur);
    if (v < 0n) throw new Error('entier negatif non pris en charge');
    octets = [];
    do { octets.unshift(Number(v & 0xffn)); v >>= 8n; } while (v > 0n);
  }
  while (octets.length > 1 && octets[0] === 0 && !(octets[1] & 0x80)) octets.shift();
  if (!octets.length) octets = [0];
  if (octets[0] & 0x80) octets.unshift(0);
  return tlv(0x02, Uint8Array.from(octets));
}

export function oid(texte) {
  const parties = String(texte).split('.').map(x => BigInt(x));
  if (parties.length < 2) throw new Error('OID invalide : ' + texte);
  const octets = [];
  const ecrire = v => {
    const pile = [Number(v & 0x7fn)];
    for (let r = v >> 7n; r > 0n; r >>= 7n) pile.unshift(Number(r & 0x7fn) | 0x80);
    octets.push(...pile);
  };
  ecrire(parties[0] * 40n + parties[1]);
  for (const p of parties.slice(2)) ecrire(p);
  return tlv(0x06, Uint8Array.from(octets));
}

const texteUtf8 = s => new TextEncoder().encode(String(s));
export const utf8 = s => tlv(0x0c, texteUtf8(s));
export const imprimable = s => tlv(0x13, texteUtf8(s));
export const ia5 = s => tlv(0x16, texteUtf8(s));
export const nul = () => Uint8Array.from([0x05, 0x00]);
export const booleen = v => Uint8Array.from([0x01, 0x01, v ? 0xff : 0x00]);
export const octetsChaine = o => tlv(0x04, o);
export const bits = (o, inutilises = 0) => tlv(0x03, concat([[inutilises], o]));
export const explicite = (n, contenu) => tlv(0xa0 | n, contenu);
export const implicite = (n, contenu) => tlv(0x80 | n, contenu);

/** UTCTime jusqu en 2049, GeneralizedTime au-dela (RFC 5280, 4.1.2.5). */
export function temps(date) {
  const d = new Date(date);
  const p = (n, l = 2) => String(n).padStart(l, '0');
  const an = d.getUTCFullYear();
  const reste = p(d.getUTCMonth() + 1) + p(d.getUTCDate()) + p(d.getUTCHours()) + p(d.getUTCMinutes()) + p(d.getUTCSeconds()) + 'Z';
  if (an >= 1950 && an < 2050) return tlv(0x17, texteUtf8(p(an % 100) + reste));
  return tlv(0x18, texteUtf8(p(an, 4) + reste));
}

/* ------------------------------ ECDSA ------------------------------------- */
/** r || s (WebCrypto) vers SEQUENCE { r INTEGER, s INTEGER } (X.509, CSR). */
export function ecdsaBrutVersDer(brut) {
  const moitie = brut.length / 2;
  return sequence(entier(brut.subarray(0, moitie)), entier(brut.subarray(moitie)));
}

/** SEQUENCE { r, s } vers r || s, chacun sur `taille` octets. */
export function ecdsaDerVersBrut(der, taille) {
  const seq = lireTlv(der, 0);
  if (seq.etiquette !== 0x30) throw new Error('signature ECDSA illisible');
  const [r, s] = enfantsTlv(der, seq);
  if (!r || !s || r.etiquette !== 0x02 || s.etiquette !== 0x02) throw new Error('signature ECDSA illisible');
  const ajuster = n => {
    let o = der.subarray(n.debutContenu, n.fin);
    while (o.length > taille && o[0] === 0) o = o.subarray(1);
    if (o.length > taille) throw new Error('signature ECDSA trop longue pour la courbe');
    const out = new Uint8Array(taille);
    out.set(o, taille - o.length);
    return out;
  };
  return concat([ajuster(r), ajuster(s)]);
}

/* ------------------------- Lecture avec positions ------------------------- */
/** Un element TLV a la position i : etiquette, debut, debut du contenu, fin. */
export function lireTlv(o, i) {
  if (i + 2 > o.length) throw new Error('DER tronque');
  const etiquette = o[i];
  if ((etiquette & 0x1f) === 0x1f) throw new Error('etiquette longue non geree');
  let n = o[i + 1];
  let j = i + 2;
  if (n & 0x80) {
    const k = n & 0x7f;
    if (k === 0 || k > 4) throw new Error('longueur DER invalide');
    n = 0;
    for (let x = 0; x < k; x++) n = n * 256 + o[j++];
  }
  if (j + n > o.length) throw new Error('longueur au-dela des donnees');
  return { etiquette, debut: i, debutContenu: j, fin: j + n };
}

export function enfantsTlv(o, parent) {
  const out = [];
  for (let i = parent.debutContenu; i < parent.fin;) {
    const e = lireTlv(o, i);
    out.push(e);
    i = e.fin;
  }
  return out;
}

export const octetsDe = (o, e) => o.subarray(e.debut, e.fin);
export const contenuDe = (o, e) => o.subarray(e.debutContenu, e.fin);

/** Le texte d un OID encode (contenu d un OBJECT IDENTIFIER). */
export function oidTexte(contenu) {
  const parties = [];
  let v = 0n;
  for (const b of contenu) {
    v = (v << 7n) | BigInt(b & 0x7f);
    if (!(b & 0x80)) { parties.push(v); v = 0n; }
  }
  if (!parties.length) return '';
  const premier = parties[0];
  const a = premier < 40n ? 0n : premier < 80n ? 1n : 2n;
  return [a, premier - a * 40n, ...parties.slice(1)].join('.');
}

export function enPem(der, etiquette) {
  let binaire = '';
  for (const b of der) binaire += String.fromCharCode(b);
  const b64 = btoa(binaire);
  const lignes = b64.match(/.{1,64}/g) || [];
  return '-----BEGIN ' + etiquette + '-----\n' + lignes.join('\n') + '\n-----END ' + etiquette + '-----\n';
}
