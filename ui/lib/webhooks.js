/* Signatures de webhooks — SWIFT (by D4RK)
 *
 * Un webhook recu (GitHub, Stripe, Slack, Shopify…) porte une signature :
 * le corps exact, parfois un horodatage ou un identifiant, passes dans un
 * HMAC avec le secret partage. La verifier dit si le message vient bien du
 * service ; la recalculer dit pourquoi un serveur la refuse — corps
 * reformate, mauvais secret, horodatage trop vieux, mauvais en-tete.
 *
 * Et dans l autre sens : signer un corps comme le ferait le service, pour
 * tester son propre point d entree sans attendre un vrai evenement.
 *
 * Tout est calcule ici, par WebCrypto ; le secret ne quitte pas la page.
 * Comparaisons a temps constant.
 */
import { ecdsaDerVersBrut } from './der-ecrire.js';

const enc = new TextEncoder();
const octets = v => (v instanceof Uint8Array ? v : enc.encode(String(v == null ? '' : v)));
const hex = o => [...o].map(b => b.toString(16).padStart(2, '0')).join('');
const b64 = o => { let s = ''; for (const b of o) s += String.fromCharCode(b); return btoa(s); };
function deB64(texte) {
  const p = String(texte).replace(/-/g, '+').replace(/_/g, '/').replace(/\s+/g, '');
  const bin = atob(p + '='.repeat((4 - (p.length % 4)) % 4));
  return Uint8Array.from(bin, c => c.charCodeAt(0));
}
const deHex = h => Uint8Array.from(String(h).match(/[0-9a-f]{2}/gi) || [], x => parseInt(x, 16));

const subtle = () => {
  const s = globalThis.crypto && globalThis.crypto.subtle;
  if (!s) throw new Error('WebCrypto indisponible');
  return s;
};
export async function hmac(algo, cle, donnees) {
  const k = await subtle().importKey('raw', octets(cle), { name: 'HMAC', hash: algo }, false, ['sign']);
  return new Uint8Array(await subtle().sign('HMAC', k, octets(donnees)));
}

/** Comparaison a temps constant de deux textes. */
export function egaux(a, b) {
  const x = String(a == null ? '' : a);
  const y = String(b == null ? '' : b);
  let d = x.length ^ y.length;
  const n = Math.max(x.length, y.length);
  for (let i = 0; i < n; i++) d |= (x.charCodeAt(i) | 0) ^ (y.charCodeAt(i) | 0);
  return d === 0;
}

/** La valeur d un en-tete, sans casse. */
export function entete(entetes, nom) {
  const n = String(nom).toLowerCase();
  const h = (entetes || []).find(x => String(x.name).toLowerCase() === n);
  return h ? String(h.value) : null;
}

/** Une requete brute (ligne de requete facultative, en-tetes, ligne vide, corps). */
export function lireRequeteBrute(texte) {
  const s = String(texte == null ? '' : texte);
  const t = s.replace(/^﻿/, '');
  if (/^\s*[[{]/.test(t)) return { methode: null, chemin: null, entetes: [], corps: t };
  const sep = /\r?\n\r?\n/.exec(t);
  const tete = sep ? t.substring(0, sep.index) : t;
  const corps = sep ? t.substring(sep.index + sep[0].length) : '';
  const lignes = tete.split(/\r?\n/);
  let methode = null;
  let chemin = null;
  const premiere = /^([A-Z]+)\s+(\S+)\s+HTTP\/[\d.]+$/.exec(lignes[0] || '');
  if (premiere) { methode = premiere[1]; chemin = premiere[2]; lignes.shift(); }
  const entetes = [];
  for (const l of lignes) {
    const k = l.indexOf(':');
    if (k > 0) entetes.push({ name: l.substring(0, k).trim(), value: l.substring(k + 1).trim() });
  }
  return { methode, chemin, entetes, corps };
}

const age = (ts, maintenant) => Math.round(maintenant / 1000 - Number(ts));

/* Les fournisseurs. `verifier` rend { ok, attendu, recu, horodatage, raison }.
   `signer` rend les en-tetes a envoyer. */
export const FOURNISSEURS = [
  { id: 'github', nom: 'GitHub', reperes: ['x-hub-signature-256', 'x-github-event'],
    async verifier({ secret, corps, entetes }) {
      const recu = entete(entetes, 'x-hub-signature-256');
      if (recu) { const attendu = 'sha256=' + hex(await hmac('SHA-256', secret, corps)); return { ok: egaux(attendu, recu), attendu, recu }; }
      const ancien = entete(entetes, 'x-hub-signature');
      const attendu = 'sha1=' + hex(await hmac('SHA-1', secret, corps));
      return { ok: ancien ? egaux(attendu, ancien) : false, attendu, recu: ancien, raison: ancien ? 'X-Hub-Signature (SHA-1, ancien) : preferez X-Hub-Signature-256' : 'en-tete X-Hub-Signature-256 absent' };
    },
    async signer({ secret, corps }) { return [['X-Hub-Signature-256', 'sha256=' + hex(await hmac('SHA-256', secret, corps))], ['X-GitHub-Event', 'ping']]; } },
  { id: 'gitlab', nom: 'GitLab', reperes: ['x-gitlab-token', 'x-gitlab-event'],
    async verifier({ secret, entetes }) { const recu = entete(entetes, 'x-gitlab-token'); return { ok: recu != null && egaux(secret, recu), attendu: secret, recu, raison: 'GitLab envoie le secret lui-meme, sans signature : seul TLS le protege' }; },
    async signer({ secret }) { return [['X-Gitlab-Token', secret], ['X-Gitlab-Event', 'Push Hook']]; } },
  { id: 'stripe', nom: 'Stripe', reperes: ['stripe-signature'], tolerance: 300,
    async verifier({ secret, corps, entetes, maintenant }) {
      const recu = entete(entetes, 'stripe-signature') || '';
      const t = (/(?:^|,)\s*t=(\d+)/.exec(recu) || [])[1];
      const v1 = [...recu.matchAll(/(?:^|,)\s*v1=([0-9a-f]+)/g)].map(m => m[1]);
      if (!t || !v1.length) return { ok: false, recu, raison: 'Stripe-Signature sans t= ou v1=' };
      const attendu = hex(await hmac('SHA-256', secret, t + '.' + corps));
      return { ok: v1.some(v => egaux(v, attendu)), attendu: 't=' + t + ',v1=' + attendu, recu, horodatage: Number(t), age: age(t, maintenant) };
    },
    async signer({ secret, corps, maintenant }) { const t = Math.floor(maintenant / 1000); return [['Stripe-Signature', 't=' + t + ',v1=' + hex(await hmac('SHA-256', secret, t + '.' + corps))]]; } },
  { id: 'slack', nom: 'Slack', reperes: ['x-slack-signature'], tolerance: 300,
    async verifier({ secret, corps, entetes, maintenant }) {
      const ts = entete(entetes, 'x-slack-request-timestamp');
      const recu = entete(entetes, 'x-slack-signature');
      if (!ts) return { ok: false, recu, raison: 'X-Slack-Request-Timestamp absent' };
      const attendu = 'v0=' + hex(await hmac('SHA-256', secret, 'v0:' + ts + ':' + corps));
      return { ok: egaux(attendu, recu), attendu, recu, horodatage: Number(ts), age: age(ts, maintenant) };
    },
    async signer({ secret, corps, maintenant }) { const ts = String(Math.floor(maintenant / 1000)); return [['X-Slack-Request-Timestamp', ts], ['X-Slack-Signature', 'v0=' + hex(await hmac('SHA-256', secret, 'v0:' + ts + ':' + corps))]]; } },
  { id: 'shopify', nom: 'Shopify', reperes: ['x-shopify-hmac-sha256'],
    async verifier({ secret, corps, entetes }) { const recu = entete(entetes, 'x-shopify-hmac-sha256'); const attendu = b64(await hmac('SHA-256', secret, corps)); return { ok: egaux(attendu, recu), attendu, recu }; },
    async signer({ secret, corps }) { return [['X-Shopify-Hmac-Sha256', b64(await hmac('SHA-256', secret, corps))]]; } },
  { id: 'standard', nom: 'Standard Webhooks (Svix, Clerk, Resend, Supabase…)', reperes: ['webhook-signature', 'svix-signature'], tolerance: 300,
    async verifier({ secret, corps, entetes, maintenant }) {
      const id = entete(entetes, 'webhook-id') || entete(entetes, 'svix-id');
      const ts = entete(entetes, 'webhook-timestamp') || entete(entetes, 'svix-timestamp');
      const recu = entete(entetes, 'webhook-signature') || entete(entetes, 'svix-signature') || '';
      if (!id || !ts) return { ok: false, recu, raison: 'webhook-id ou webhook-timestamp absent' };
      const attendu = 'v1,' + b64(await hmac('SHA-256', cleStandard(secret), id + '.' + ts + '.' + corps));
      return { ok: recu.split(/\s+/).some(s => egaux(s, attendu)), attendu, recu, horodatage: Number(ts), age: age(ts, maintenant) };
    },
    async signer({ secret, corps, maintenant, id }) {
      const ts = String(Math.floor(maintenant / 1000));
      const ident = id || 'msg_' + hex(crypto.getRandomValues(new Uint8Array(12)));
      return [['webhook-id', ident], ['webhook-timestamp', ts], ['webhook-signature', 'v1,' + b64(await hmac('SHA-256', cleStandard(secret), ident + '.' + ts + '.' + corps))]];
    } },
  { id: 'twilio', nom: 'Twilio', reperes: ['x-twilio-signature'], besoinUrl: true,
    async verifier({ secret, corps, entetes, url }) { const recu = entete(entetes, 'x-twilio-signature'); const attendu = b64(await hmac('SHA-1', secret, texteTwilio(url, corps))); return { ok: egaux(attendu, recu), attendu, recu }; },
    async signer({ secret, corps, url }) { return [['X-Twilio-Signature', b64(await hmac('SHA-1', secret, texteTwilio(url, corps)))]]; } },
  { id: 'zoom', nom: 'Zoom', reperes: ['x-zm-signature'], tolerance: 300,
    async verifier({ secret, corps, entetes, maintenant }) {
      const ts = entete(entetes, 'x-zm-request-timestamp');
      const recu = entete(entetes, 'x-zm-signature');
      const attendu = 'v0=' + hex(await hmac('SHA-256', secret, 'v0:' + ts + ':' + corps));
      return { ok: egaux(attendu, recu), attendu, recu, horodatage: Number(ts), age: age(ts, maintenant) };
    },
    async signer({ secret, corps, maintenant }) { const ts = String(Math.floor(maintenant / 1000)); return [['x-zm-request-timestamp', ts], ['x-zm-signature', 'v0=' + hex(await hmac('SHA-256', secret, 'v0:' + ts + ':' + corps))]]; } },
  { id: 'paddle', nom: 'Paddle', reperes: ['paddle-signature'], tolerance: 300,
    async verifier({ secret, corps, entetes, maintenant }) {
      const recu = entete(entetes, 'paddle-signature') || '';
      const ts = (/ts=(\d+)/.exec(recu) || [])[1];
      const h1 = [...recu.matchAll(/h1=([0-9a-f]+)/g)].map(m => m[1]);
      if (!ts || !h1.length) return { ok: false, recu, raison: 'Paddle-Signature sans ts= ou h1=' };
      const attendu = hex(await hmac('SHA-256', secret, ts + ':' + corps));
      return { ok: h1.some(h => egaux(h, attendu)), attendu: 'ts=' + ts + ';h1=' + attendu, recu, horodatage: Number(ts), age: age(ts, maintenant) };
    },
    async signer({ secret, corps, maintenant }) { const ts = Math.floor(maintenant / 1000); return [['Paddle-Signature', 'ts=' + ts + ';h1=' + hex(await hmac('SHA-256', secret, ts + ':' + corps))]]; } },
  { id: 'twitch', nom: 'Twitch EventSub', reperes: ['twitch-eventsub-message-signature'], tolerance: 600,
    async verifier({ secret, corps, entetes, maintenant }) {
      const id = entete(entetes, 'twitch-eventsub-message-id') || '';
      const ts = entete(entetes, 'twitch-eventsub-message-timestamp') || '';
      const recu = entete(entetes, 'twitch-eventsub-message-signature');
      const attendu = 'sha256=' + hex(await hmac('SHA-256', secret, id + ts + corps));
      const t = Date.parse(ts);
      return { ok: egaux(attendu, recu), attendu, recu, horodatage: Number.isFinite(t) ? Math.floor(t / 1000) : null, age: Number.isFinite(t) ? Math.round((maintenant - t) / 1000) : null };
    },
    async signer({ secret, corps, maintenant, id }) {
      const ident = id || crypto.randomUUID();
      const ts = new Date(maintenant).toISOString();
      return [['Twitch-Eventsub-Message-Id', ident], ['Twitch-Eventsub-Message-Timestamp', ts], ['Twitch-Eventsub-Message-Signature', 'sha256=' + hex(await hmac('SHA-256', secret, ident + ts + corps))]];
    } },
  { id: 'calendly', nom: 'Calendly', reperes: ['calendly-webhook-signature'], tolerance: 180,
    async verifier({ secret, corps, entetes, maintenant }) {
      const recu = entete(entetes, 'calendly-webhook-signature') || '';
      const t = (/t=(\d+)/.exec(recu) || [])[1];
      const v1 = (/v1=([0-9a-f]+)/.exec(recu) || [])[1];
      if (!t || !v1) return { ok: false, recu, raison: 'Calendly-Webhook-Signature sans t= ou v1=' };
      const attendu = hex(await hmac('SHA-256', secret, t + '.' + corps));
      return { ok: egaux(attendu, v1), attendu: 't=' + t + ',v1=' + attendu, recu, horodatage: Number(t), age: age(t, maintenant) };
    },
    async signer({ secret, corps, maintenant }) { const t = Math.floor(maintenant / 1000); return [['Calendly-Webhook-Signature', 't=' + t + ',v1=' + hex(await hmac('SHA-256', secret, t + '.' + corps))]]; } },
  { id: 'hubspot', nom: 'HubSpot (v3)', reperes: ['x-hubspot-signature-v3'], besoinUrl: true, tolerance: 300,
    async verifier({ secret, corps, entetes, url, methode, maintenant }) {
      const ts = entete(entetes, 'x-hubspot-request-timestamp') || '';
      const recu = entete(entetes, 'x-hubspot-signature-v3');
      const attendu = b64(await hmac('SHA-256', secret, String(methode || 'POST').toUpperCase() + url + corps + ts));
      return { ok: egaux(attendu, recu), attendu, recu, horodatage: Math.floor(Number(ts) / 1000), age: Math.round((maintenant - Number(ts)) / 1000) };
    },
    async signer({ secret, corps, url, methode, maintenant }) { const ts = String(maintenant); return [['X-HubSpot-Request-Timestamp', ts], ['X-HubSpot-Signature-v3', b64(await hmac('SHA-256', secret, String(methode || 'POST').toUpperCase() + url + corps + ts))]]; } },
  { id: 'square', nom: 'Square', reperes: ['x-square-hmacsha256-signature'], besoinUrl: true,
    async verifier({ secret, corps, entetes, url }) { const recu = entete(entetes, 'x-square-hmacsha256-signature'); const attendu = b64(await hmac('SHA-256', secret, url + corps)); return { ok: egaux(attendu, recu), attendu, recu }; },
    async signer({ secret, corps, url }) { return [['x-square-hmacsha256-signature', b64(await hmac('SHA-256', secret, url + corps))]]; } },
  { id: 'typeform', nom: 'Typeform', reperes: ['typeform-signature'],
    async verifier({ secret, corps, entetes }) { const recu = entete(entetes, 'typeform-signature'); const attendu = 'sha256=' + b64(await hmac('SHA-256', secret, corps)); return { ok: egaux(attendu, recu), attendu, recu }; },
    async signer({ secret, corps }) { return [['Typeform-Signature', 'sha256=' + b64(await hmac('SHA-256', secret, corps))]]; } },
  ...[
    ['linear', 'Linear', 'linear-signature', 'SHA-256', 'hex', ''],
    ['dropbox', 'Dropbox', 'x-dropbox-signature', 'SHA-256', 'hex', ''],
    ['sentry', 'Sentry', 'sentry-hook-signature', 'SHA-256', 'hex', ''],
    ['coinbase', 'Coinbase Commerce', 'x-cc-webhook-signature', 'SHA-256', 'hex', ''],
    ['vercel', 'Vercel', 'x-vercel-signature', 'SHA-1', 'hex', ''],
    ['intercom', 'Intercom', 'x-hub-signature', 'SHA-1', 'hex', 'sha1='],
    ['bitbucket', 'Bitbucket', 'x-hub-signature', 'SHA-256', 'hex', 'sha256='],
    ['woocommerce', 'WooCommerce', 'x-wc-webhook-signature', 'SHA-256', 'base64', ''],
    ['asana', 'Asana', 'x-hook-signature', 'SHA-256', 'hex', '']
  ].map(([id, nom, nomEntete, algo, forme, prefixe]) => ({
    id, nom, reperes: [nomEntete],
    async verifier({ secret, corps, entetes }) {
      const recu = entete(entetes, nomEntete);
      const mac = await hmac(algo, secret, corps);
      const attendu = prefixe + (forme === 'hex' ? hex(mac) : b64(mac));
      return { ok: egaux(attendu, recu), attendu, recu };
    },
    async signer({ secret, corps }) { const mac = await hmac(algo, secret, corps); return [[nomEntete.replace(/(^|-)([a-z])/g, (m, s, c) => s + c.toUpperCase()), prefixe + (forme === 'hex' ? hex(mac) : b64(mac))]]; }
  })),
  { id: 'mailgun', nom: 'Mailgun', reperes: [],
    async verifier({ secret, corps }) {
      let json;
      try { json = JSON.parse(corps); } catch { return { ok: false, raison: 'corps JSON attendu (signature.timestamp, token, signature)' }; }
      const s = (json && json.signature) || {};
      const attendu = hex(await hmac('SHA-256', secret, String(s.timestamp || '') + String(s.token || '')));
      return { ok: egaux(attendu, s.signature), attendu, recu: s.signature, horodatage: Number(s.timestamp) };
    },
    async signer() { return []; } },
  { id: 'discord', nom: 'Discord (Ed25519)', reperes: ['x-signature-ed25519'], clePublique: true,
    async verifier({ secret, corps, entetes }) {
      const sig = entete(entetes, 'x-signature-ed25519');
      const ts = entete(entetes, 'x-signature-timestamp') || '';
      if (!sig) return { ok: false, raison: 'X-Signature-Ed25519 absent' };
      try {
        const cle = await subtle().importKey('raw', deHex(secret), { name: 'Ed25519' }, false, ['verify']);
        return { ok: await subtle().verify({ name: 'Ed25519' }, cle, deHex(sig), octets(ts + corps)), recu: sig, horodatage: Number(ts) };
      } catch (e) { return { ok: false, raison: 'cle publique Ed25519 en hexadecimal attendue (64 caracteres) : ' + String(e && e.message || e) }; }
    } },
  { id: 'sendgrid', nom: 'SendGrid (ECDSA)', reperes: ['x-twilio-email-event-webhook-signature'], clePublique: true,
    async verifier({ secret, corps, entetes }) {
      const sig = entete(entetes, 'x-twilio-email-event-webhook-signature');
      const ts = entete(entetes, 'x-twilio-email-event-webhook-timestamp') || '';
      if (!sig) return { ok: false, raison: 'X-Twilio-Email-Event-Webhook-Signature absent' };
      try {
        const cle = await subtle().importKey('spki', deB64(String(secret).replace(/-----[^-]+-----/g, '')), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
        return { ok: await subtle().verify({ name: 'ECDSA', hash: 'SHA-256' }, cle, ecdsaDerVersBrut(deB64(sig), 32), octets(ts + corps)), recu: sig, horodatage: Number(ts) };
      } catch (e) { return { ok: false, raison: 'cle publique de verification (base64) attendue : ' + String(e && e.message || e) }; }
    } }
];

/* Standard Webhooks : le secret « whsec_… » est du base64 ; sans le prefixe,
   on l essaie en base64, puis tel quel. */
function cleStandard(secret) {
  const s = String(secret || '');
  const corps = s.startsWith('whsec_') ? s.substring(6) : s;
  try { if (/^[A-Za-z0-9+/=_-]+$/.test(corps) && corps.length >= 16) return deB64(corps); } catch { /* tel quel */ }
  return octets(s);
}

/* Twilio : l adresse complete, puis chaque parametre POST trie par nom,
   nom et valeur colles. Un corps JSON n entre pas dans le calcul. */
function texteTwilio(url, corps) {
  let texte = String(url || '');
  if (/^[^{[][^=&]*=/.test(String(corps || '')) || /^\s*$/.test(String(corps || ''))) {
    const params = [...new URLSearchParams(String(corps || '')).entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    for (const [k, v] of params) texte += k + v;
  }
  return texte;
}

/** Le fournisseur que designent les en-tetes recus. */
export function detecterFournisseur(entetes, corps = '') {
  const noms = new Set((entetes || []).map(h => String(h.name).toLowerCase()));
  if (noms.has('x-hub-signature-256') || noms.has('x-github-event')) return 'github';
  if (noms.has('x-hub-signature') && noms.has('x-event-key')) return 'bitbucket';
  for (const f of FOURNISSEURS) if (f.reperes.some(r => noms.has(r))) return f.id;
  if (/"signature"\s*:\s*\{[^}]*"token"/.test(String(corps))) return 'mailgun';
  return null;
}

export const fournisseur = id => FOURNISSEURS.find(f => f.id === id) || null;

/** Verifie un webhook ; rend aussi l ecart de l horodatage avec la tolerance du service. */
export async function verifierWebhook({ id, secret, corps, entetes, url = '', methode = 'POST', maintenant = Date.now() }) {
  const f = fournisseur(id);
  if (!f) throw new Error('fournisseur inconnu : ' + id);
  if (!secret) throw new Error(f.clePublique ? 'cle publique vide' : 'secret vide');
  const r = await f.verifier({ secret, corps: String(corps == null ? '' : corps), entetes, url, methode, maintenant });
  const perime = f.tolerance && r.age != null && Number.isFinite(r.age) ? Math.abs(r.age) > f.tolerance : false;
  return { ...r, fournisseur: f.nom, tolerance: f.tolerance || null, perime };
}

/** Les en-tetes qu enverrait le service pour ce corps. */
export async function signerWebhook({ id, secret, corps, url = '', methode = 'POST', maintenant = Date.now(), ident }) {
  const f = fournisseur(id);
  if (!f || !f.signer) throw new Error('signature impossible pour ce fournisseur');
  if (!secret) throw new Error('secret vide');
  return (await f.signer({ secret, corps: String(corps == null ? '' : corps), url, methode, maintenant, id: ident })).map(([name, value]) => ({ name, value }));
}
