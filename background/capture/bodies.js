/* Decodage des corps de requete fournis par webRequest — SWIFT (by D4RK) */
import { config } from '../core/config.js';
import { bytesToBase64, decodeBytes, looksBinary, truncateText, texteFormulaire } from '../lib/util.js';

function cap(limit) { return (!limit || limit <= 0) ? Infinity : limit; }

const encodeur = new TextEncoder();
function memesOctets(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

/**
 * details.requestBody peut contenir :
 *   - formData : champs deja parses (multipart / urlencoded)
 *   - raw      : liste d'ArrayBuffer (+ eventuellement des `file` non lisibles)
 *   - error    : Firefox n'a pas pu lire le corps
 */
export function decodeRequestBody(requestBody, contentType) {
  if (!requestBody) return null;

  if (requestBody.error) {
    return { kind: 'error', error: requestBody.error, size: 0, truncated: false, text: '' };
  }

  if (requestBody.formData) {
    const formData = {};
    for (const [k, v] of Object.entries(requestBody.formData)) {
      formData[k] = Array.isArray(v) ? v : [String(v)];
    }
    /* Le texte est le corps tel qu il est parti : urlencode tant que le type
       est inconnu (les en-tetes arrivent apres), reecrit en multipart par
       onBeforeSendHeaders s il le faut. Rejouer ou exporter le formulaire
       renvoie ainsi exactement ce que le serveur a recu. */
    const text = texteFormulaire(formData, contentType);
    const size = encodeur.encode(text).length;
    return { kind: 'formData', formData, text, size, truncated: false, contentType: contentType || '' };
  }

  if (requestBody.raw && requestBody.raw.length) {
    const limit = cap(config.get('maxRequestBodyBytes'));
    const parts = [];
    let total = 0;
    let truncated = false;
    let hasFile = false;

    for (const chunk of requestBody.raw) {
      if (chunk.file) { hasFile = true; continue; }
      if (!chunk.bytes) continue;
      const u8 = new Uint8Array(chunk.bytes);
      total += u8.length;
      if (total > limit) {
        const room = Math.max(0, limit - (total - u8.length));
        if (room > 0) parts.push(u8.subarray(0, room));
        truncated = true;
        break;
      }
      parts.push(u8);
    }

    const merged = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let off = 0;
    for (const p of parts) { merged.set(p, off); off += p.length; }

    const text = decodeBytes(merged, 'utf-8');
    const binary = looksBinary(text);
    const out = {
      kind: binary ? 'binary' : 'raw',
      size: total,
      truncated,
      contentType: contentType || '',
      text: binary ? '' : text,
      base64: null,
      hasFileUpload: hasFile,
      /* Le texte conserve redonne-t-il EXACTEMENT les octets envoyes ? Un BOM
         retire ou une sequence invalide remplacee suffit a changer
         l empreinte : on le verifie en re-encodant, sans le supposer. */
      octetsExacts: !binary && !truncated && !hasFile && memesOctets(encodeur.encode(text), merged)
    };
    if (binary && config.get('captureBinaryBodies')) {
      const blimit = cap(config.get('maxBinaryBodyBytes'));
      const slice = merged.length > blimit ? merged.subarray(0, blimit) : merged;
      out.base64 = bytesToBase64(slice);
      if (slice.length < merged.length) out.truncated = true;
      out.preview = hexPreview(merged);
    }
    return out;
  }

  return { kind: 'empty', size: 0, truncated: false, text: '' };
}

/** Corps remonte par les hooks page (fetch / XHR / beacon) : deja du texte. */
export function normalizePageBody(body) {
  if (body == null) return null;
  const limite = cap(config.get('maxRequestBodyBytes'));
  if (typeof body === 'string') {
    const t = truncateText(body, limite);
    return { kind: 'page', text: t.text, size: t.size, truncated: t.truncated };
  }
  /* La sonde coupe a la taille des corps de reponse, la seule limite qu elle
     connaisse : le plafond des corps de requete s applique donc ici. */
  const t = truncateText(body.text || '', limite);
  return {
    kind: body.kind || 'page',
    text: t.text,
    size: body.size || (body.text ? body.text.length : 0),
    truncated: !!body.truncated || t.truncated,
    contentType: body.contentType || '',
    note: body.note || null
  };
}

export function hexPreview(u8, maxRows = 24) {
  const rows = [];
  const len = Math.min(u8.length, maxRows * 16);
  for (let i = 0; i < len; i += 16) {
    const slice = u8.subarray(i, Math.min(i + 16, len));
    const hex = [...slice].map(b => b.toString(16).padStart(2, '0')).join(' ');
    const ascii = [...slice].map(b => (b >= 32 && b < 127) ? String.fromCharCode(b) : '.').join('');
    rows.push(i.toString(16).padStart(8, '0') + '  ' + hex.padEnd(47, ' ') + '  |' + ascii + '|');
  }
  if (u8.length > len) rows.push('... (' + (u8.length - len) + ' octets supplementaires)');
  return rows.join('\n');
}
