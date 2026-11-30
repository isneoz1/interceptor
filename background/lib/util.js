/* SWIFT (by D4RK) — utilitaires partages (cree par D4RK) */

export const B = typeof browser !== 'undefined' ? browser : chrome;

export function headerGet(list, name) {
  if (!list) return undefined;
  const target = name.toLowerCase();
  for (const h of list) if (h && h.name && h.name.toLowerCase() === target) return h.value;
  return undefined;
}

export function headersToObject(list) {
  const out = {};
  if (!list) return out;
  for (const h of list) {
    const k = String(h.name || '').toLowerCase();
    out[k] = k in out ? out[k] + ', ' + h.value : h.value;
  }
  return out;
}

export function parseContentType(value) {
  if (!value) return { mime: '', charset: '' };
  const [rawMime, ...params] = String(value).split(';');
  let charset = '';
  for (const p of params) {
    const m = /^\s*charset\s*=\s*"?([^";]+)"?/i.exec(p);
    if (m) charset = m[1].trim().toLowerCase();
  }
  return { mime: rawMime.trim().toLowerCase(), charset };
}

/**
 * Le corps d un formulaire tel qu il part sur le reseau. Firefox n en donne que
 * les champs (formData) : urlencode par defaut, multipart avec la frontiere de
 * l en-tete Content-Type quand on la connait (un fichier n y est plus que son
 * nom : Firefox n en livre pas le contenu).
 */
export function texteFormulaire(formData, contentType) {
  const paires = [];
  for (const [k, vs] of Object.entries(formData || {})) for (const v of [].concat(vs)) paires.push([k, String(v)]);
  const ct = String(contentType || '');
  const m = /multipart\/form-data/i.test(ct) ? /boundary=(?:"([^"]+)"|([^;\s]+))/i.exec(ct) : null;
  if (m) {
    const frontiere = m[1] || m[2];
    const nom = s => s.replace(/"/g, '%22').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
    return paires.map(([k, v]) => '--' + frontiere + '\r\nContent-Disposition: form-data; name="' + nom(k) + '"\r\n\r\n' + v + '\r\n').join('')
      + '--' + frontiere + '--\r\n';
  }
  return new URLSearchParams(paires).toString();
}

/* Avant la 6.4, un formulaire capture etait garde une ligne par champ, valeurs decodees. */
const lignesFormulaire = formData => Object.entries(formData).map(([k, vs]) => [].concat(vs).map(v => k + '=' + v).join('\n')).join('\n');

/**
 * Le corps d une requete capturee, pret a etre renvoye : le texte garde, ou
 * le formulaire reconstruit quand seul son ancien resume ligne a ligne existe.
 */
export function texteDuCorps(corps, entetes) {
  if (!corps) return null;
  const texte = typeof corps.text === 'string' ? corps.text : '';
  if (corps.formData && typeof corps.formData === 'object' && (!texte || texte === lignesFormulaire(corps.formData))) {
    return texteFormulaire(corps.formData, headerGet(entetes, 'content-type') || corps.contentType || '') || null;
  }
  return texte || null;
}

const TEXTUAL = /^(text\/|image\/svg|application\/(json|.*\+json|javascript|x-javascript|ecmascript|xml|.*\+xml|xhtml|x-www-form-urlencoded|graphql|x-ndjson|ndjson|csv|yaml|x-yaml|toml|x-sh|sql))/i;

export function isTextualMime(mime) {
  if (!mime) return true; // pas de type => on tente le texte, on retombe en binaire si echec
  return TEXTUAL.test(mime);
}

const BINARY_HINT = /[\u0000-\u0008\u000E-\u001F]/;
export function looksBinary(text) {
  if (!text) return false;
  const sample = text.length > 4096 ? text.slice(0, 4096) : text;
  if (!BINARY_HINT.test(sample)) return false;
  let ctrl = 0;
  for (let i = 0; i < sample.length; i++) {
    const c = sample.charCodeAt(i);
    if (c === 0 || (c < 9) || (c > 13 && c < 32)) ctrl++;
  }
  return ctrl / sample.length > 0.02;
}

export function bytesToBase64(u8) {
  let out = '';
  const CH = 0x8000;
  for (let i = 0; i < u8.length; i += CH) {
    out += String.fromCharCode.apply(null, u8.subarray(i, i + CH));
  }
  return btoa(out);
}

export function concatChunks(chunks, total) {
  const out = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) { out.set(c, off); off += c.length; }
  return out;
}

/** URL normalisee servant de cle de correlation entre les couches de capture. */
export function normalizeUrl(url) {
  try {
    const u = new URL(url);
    u.hash = '';
    return u.href;
  } catch { return String(url || ''); }
}

export function hostOf(url) {
  try { return new URL(url).host; } catch { return ''; }
}

export function pathOf(url) {
  try { const u = new URL(url); return (u.pathname || '/') + (u.search || ''); }
  catch { return String(url || ''); }
}

export function schemeOf(url) {
  try { return new URL(url).protocol.replace(':', ''); } catch { return ''; }
}

export function truncateText(text, max) {
  if (typeof text !== 'string') return { text: '', truncated: false, size: 0 };
  const size = text.length;
  if (size <= max) return { text, truncated: false, size };
  return { text: text.slice(0, max), truncated: true, size };
}

export function throttleFlush(fn, ms) {
  let timer = null;
  return () => {
    if (timer) return;
    timer = setTimeout(() => { timer = null; fn(); }, ms);
  };
}

/* Un flux compresse de 1 Mo peut se deplier en 1 Go et emporter la page de
   fond : au-dela, on garde le flux tel quel, marque non decompresse. */
export const DECOMPRESSE_MAX = 64 * 1024 * 1024;

/** Decompression best-effort si le flux brut arrive encore encode. */
export async function maybeDecompress(bytes, contentEncoding, plafond = DECOMPRESSE_MAX) {
  const enc = String(contentEncoding || '').toLowerCase().trim();
  const isGzipMagic = bytes.length > 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;
  const isZlibMagic = bytes.length > 2 && bytes[0] === 0x78 && [0x01, 0x5e, 0x9c, 0xda].includes(bytes[1]);
  let format = null;
  if (isGzipMagic && enc.includes('gzip')) format = 'gzip';
  else if (isZlibMagic && (enc.includes('deflate') || enc.includes('zlib'))) format = 'deflate';
  if (!format || typeof DecompressionStream === 'undefined') return { bytes, decompressed: false };
  const lecteur = new Blob([bytes]).stream().pipeThrough(new DecompressionStream(format)).getReader();
  try {
    const morceaux = [];
    let total = 0;
    for (;;) {
      const { done, value } = await lecteur.read();
      if (done) break;
      total += value.length;
      if (total > plafond) {
        await lecteur.cancel().catch(() => {});
        return { bytes, decompressed: false };
      }
      morceaux.push(value);
    }
    return { bytes: concatChunks(morceaux, total), decompressed: true };
  } catch {
    return { bytes, decompressed: false };
  }
}

export function decodeBytes(bytes, charset) {
  const cs = charset && charset !== 'utf8' ? charset : 'utf-8';
  try { return new TextDecoder(cs, { fatal: false }).decode(bytes); }
  catch { return new TextDecoder('utf-8', { fatal: false }).decode(bytes); }
}
