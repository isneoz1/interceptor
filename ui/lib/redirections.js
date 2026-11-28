/* Suivre les redirections — SWIFT (by D4RK)
 *
 * Un lien recu par courriel passe souvent par un ou plusieurs enveloppeurs :
 * Microsoft Safe Links, Proofpoint URL Defense, Google, Facebook, LinkedIn,
 * Slack… La destination est ecrite dans l adresse elle-meme : on la lit sans
 * cliquer, enveloppe apres enveloppe. Puis on retire les parametres de
 * pistage (utm_*, fbclid, gclid…), qui ne changent pas la page.
 *
 * Ce qui ne peut pas se lire hors ligne — un raccourcisseur (bit.ly, t.co),
 * un lien Mimecast — se suit en direct : le noyau envoie la requete sans
 * cookies et rend la chaine que la capture a vue (lib/../api/enquete-plus.js).
 */
import { retablir } from './defang.js';

const MAX_ENVELOPPES = 10;

const decoder = v => { try { return decodeURIComponent(v); } catch { return v; } };
const estWeb = u => /^https?:\/\//i.test(u);
function url(texte) { try { return new URL(texte); } catch { return null; } }

function base64Texte(b64) {
  const propre = String(b64).replace(/-/g, '+').replace(/_/g, '/').replace(/\s+/g, '');
  const complet = propre + '='.repeat((4 - (propre.length % 4)) % 4);
  const binaire = atob(complet);
  return new TextDecoder().decode(Uint8Array.from(binaire, c => c.charCodeAt(0)));
}

/* Proofpoint URL Defense v3 : l adresse entre « __ » porte des « * » ; chaque
   etoile prend le caractere suivant d une liste encodee en base64 apres
   « __; », « ** » suivi d une lettre en prend plusieurs (A = 2, B = 3…). */
const SERIES_V3 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function proofpointV3(href) {
  const m = /\/v3\/__(.+?)__;([^!]*)!/.exec(href);
  if (!m) return null;
  const adresse = decoder(m[1]);
  let remplacements;
  try { remplacements = Array.from(base64Texte(m[2])); } catch { return null; }
  let k = 0;
  return adresse.replace(/\*(\*.)?/g, jeton => {
    if (jeton === '*') return remplacements[k++] || '';
    const longueur = SERIES_V3.indexOf(jeton[2]) + 2;
    const serie = remplacements.slice(k, k + longueur).join('');
    k += longueur;
    return serie;
  });
}

const parametre = (u, ...noms) => {
  for (const nom of noms) {
    const v = u.searchParams.get(nom);
    if (v) return v;
  }
  return null;
};

/* Chaque enveloppe connue : reconnaitre l hote, lire la destination. */
export const ENVELOPPES = [
  { nom: 'Microsoft Safe Links', hote: /(^|\.)safelinks\.protection\.(outlook\.com|office365\.us|outlook\.de|outlook\.cn)$/i,
    lire: u => parametre(u, 'url') },
  { nom: 'Microsoft Teams Safe Links', hote: /^statics\.teams\.cdn\.office\.net$/i, lire: u => parametre(u, 'url') },
  { nom: 'Proofpoint URL Defense v3', hote: /^urldefense\.com$/i, lire: u => proofpointV3(u.href) },
  { nom: 'Proofpoint URL Defense v2', hote: /^urldefense\.proofpoint\.com$/i,
    lire: u => {
      if (u.pathname.startsWith('/v2/')) {
        const v = parametre(u, 'u');
        return v ? decoder(v.replace(/-/g, '%').replace(/_/g, '/')) : null;
      }
      if (u.pathname.startsWith('/v3/')) return proofpointV3(u.href);
      return parametre(u, 'u');
    } },
  { nom: 'Google', hote: /^(www\.)?google\.[a-z.]{2,6}$/i,
    lire: u => {
      if (u.pathname === '/url') return parametre(u, 'q', 'url');
      const amp = /^\/amp\/s\/(.+)$/.exec(u.pathname);
      return amp ? 'https://' + amp[1] + u.search : null;
    } },
  { nom: 'Google Ads', hote: /^(www\.)?googleadservices\.com$/i, lire: u => parametre(u, 'adurl') },
  { nom: 'Facebook', hote: /^(l|lm)\.(facebook|messenger)\.com$/i, lire: u => parametre(u, 'u') },
  { nom: 'Instagram', hote: /^l\.instagram\.com$/i, lire: u => parametre(u, 'u') },
  { nom: 'LinkedIn', hote: /^(www\.)?linkedin\.com$/i,
    lire: u => (/^\/(redir\/redirect|safety\/go)/.test(u.pathname) ? parametre(u, 'url') : null) },
  { nom: 'Slack', hote: /^slack-redir\.net$/i, lire: u => parametre(u, 'url') },
  { nom: 'YouTube', hote: /^(www\.|m\.)?youtube\.com$/i, lire: u => (u.pathname === '/redirect' ? parametre(u, 'q') : null) },
  { nom: 'Reddit', hote: /^out\.reddit\.com$/i, lire: u => parametre(u, 'url') },
  { nom: 'Steam', hote: /^steamcommunity\.com$/i, lire: u => (u.pathname.startsWith('/linkfilter') ? parametre(u, 'url', 'u') : null) },
  { nom: 'DuckDuckGo', hote: /^(www\.)?duckduckgo\.com$/i, lire: u => (u.pathname.startsWith('/l/') ? parametre(u, 'uddg') : null) },
  { nom: 'Bing', hote: /^(www\.)?bing\.com$/i,
    lire: u => {
      const v = u.pathname.startsWith('/ck/a') ? parametre(u, 'u') : null;
      if (!v || !v.startsWith('a1')) return null;
      try { return base64Texte(v.substring(2)); } catch { return null; }
    } },
  { nom: 'Yahoo', hote: /^r\.search\.yahoo\.com$/i,
    lire: u => { const m = /\/RU=([^/]+)\//.exec(u.pathname); return m ? decoder(m[1]) : null; } },
  { nom: 'VK', hote: /^(m\.)?vk\.com$/i, lire: u => (u.pathname === '/away.php' ? parametre(u, 'to') : null) },
  { nom: 'Barracuda Link Protection', hote: /^linkprotect\.cudasvc\.com$/i, lire: u => parametre(u, 'a') },
  { nom: 'Cisco Secure Email', hote: /^secure-web\.cisco\.com$/i,
    lire: u => { const m = /^\/[^/]+\/(https?.+)$/i.exec(u.pathname); return m ? decoder(m[1]) : null; } },
  { nom: 'Symantec Click-time', hote: /^clicktime\.symantec\.com$/i, lire: u => parametre(u, 'u') },
  { nom: 'Trend Micro Click-time', hote: /\.trendmicro\.com$/i,
    lire: u => (u.pathname.includes('/clicktime/') ? parametre(u, 'url') : null) },
  { nom: 'Sophos Email', hote: /\.protection\.sophos\.com$/i,
    lire: u => { const v = parametre(u, 'u'); if (!v) return null; try { return base64Texte(v); } catch { return null; } } }
];

/* Ceux qu il faut suivre en direct : la destination n est pas dans l adresse. */
export const RACCOURCISSEURS = new Set([
  'bit.ly', 'bitly.com', 'j.mp', 't.co', 'tinyurl.com', 'goo.gl', 'ow.ly', 'buff.ly', 'is.gd', 'v.gd', 'rebrand.ly',
  'cutt.ly', 'shorturl.at', 'rb.gy', 't.ly', 'tiny.cc', 'lnkd.in', 'amzn.to', 'amzn.eu', 'a.co', 'fb.me', 'apple.co',
  'spoti.fi', 'trib.al', 'dlvr.it', 'ift.tt', 's.id', 'bl.ink', 'qrco.de', 'aka.ms', 'g.co', 'forms.gle', 'x.co',
  'mcaf.ee', '1drv.ms', 'db.tt', 'wp.me', 'flic.kr', 'nyti.ms', 'wapo.st', 'bbc.in', 'cnn.it', 'reut.rs', 'youtu.be',
  'lnk.to', 'snip.ly', 'shorte.st', 'adf.ly', 'bc.vc', 'ouo.io', 'clck.ru', 'surl.li', 'urlz.fr', 'tr.im', 'cli.re',
  'tinu.be', 'gg.gg', 'han.gl', 'me2.do', 'url.kr', 'dub.sh', 'short.gy', 'linktr.ee', 'msft.it', 'go.microsoft.com'
]);
const HOTES_DIRECTS = [/(^|\.)mimecast\.com$/i, /^maps\.app\.goo\.gl$/i, /(^|\.)page\.link$/i, /(^|\.)app\.link$/i,
  /(^|\.)ct\.sendgrid\.net$/i, /(^|\.)list-manage\.com$/i, /(^|\.)hubspotlinks\.com$/i, /(^|\.)mailchi\.mp$/i,
  /(^|\.)click\.(?!$)/i, /(^|\.)links?\.(?!$)/i, /(^|\.)email\.(?!$)/i, /(^|\.)trk\.(?!$)/i, /(^|\.)track\.(?!$)/i];

/* Les noms de parametre qui portent souvent une adresse de destination :
   c est aussi la forme d une redirection ouverte. */
const PARAMETRES_DESTINATION = ['url', 'u', 'q', 'target', 'dest', 'destination', 'redirect', 'redirect_uri',
  'redirect_url', 'redirectUrl', 'return', 'returnTo', 'return_to', 'returnUrl', 'next', 'continue', 'link', 'out',
  'goto', 'to', 'r', 'ru', 'forward', 'location', 'view', 'image_url', 'checkout_url', 'callback'];

/**
 * Deballe un lien enveloppe, autant de fois que necessaire.
 * @returns {{ depart, etapes: [{ par, url }], finale, direct: string|null, suspects: [{ parametre, url }] }}
 *   direct : la raison de suivre en direct (raccourcisseur, service sans
 *   destination lisible), ou null.
 */
export function deballerLien(texte) {
  let brut = String(texte == null ? '' : texte).trim();
  if (/hxxp|\[\.\]|\(\.\)|\[:\/\/\]/i.test(brut)) brut = retablir(brut);
  if (!/^[a-z][a-z0-9+.-]*:/i.test(brut) && /^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(brut)) brut = 'https://' + brut;
  const depart = url(brut);
  if (!depart || !estWeb(depart.href)) return null;
  const etapes = [];
  let courante = depart;
  for (let k = 0; k < MAX_ENVELOPPES; k++) {
    const env = ENVELOPPES.find(e => e.hote.test(courante.hostname));
    const lu = env ? env.lire(courante) : null;
    const suivante = lu ? url(lu.trim()) : null;
    if (!suivante || !estWeb(suivante.href) || suivante.href === courante.href) break;
    etapes.push({ par: env.nom, url: suivante.href });
    courante = suivante;
  }
  const hote = courante.hostname.toLowerCase();
  let direct = null;
  if (RACCOURCISSEURS.has(hote) || RACCOURCISSEURS.has(hote.replace(/^www\./, ''))) direct = 'raccourcisseur';
  else if (HOTES_DIRECTS.some(r => r.test(hote))) direct = 'lien de suivi';
  const suspects = [];
  for (const [nom, valeur] of courante.searchParams) {
    if (!PARAMETRES_DESTINATION.includes(nom)) continue;
    const cible = url(valeur.trim());
    if (cible && estWeb(cible.href) && cible.hostname !== courante.hostname) suspects.push({ parametre: nom, url: cible.href });
  }
  return { depart: depart.href, etapes, finale: courante.href, direct, suspects };
}

/* --------------------------- Parametres de pistage ------------------------ */
export const PARAMETRES_PISTAGE = new Set([
  'fbclid', 'gclid', 'gclsrc', 'gbraid', 'wbraid', 'dclid', 'msclkid', 'mc_cid', 'mc_eid', 'igshid', 'igsh',
  'mkt_tok', 'yclid', 'ysclid', 'twclid', 'ttclid', 'li_fat_id', 'wickedid', 'oly_anon_id', 'oly_enc_id',
  'rb_clickid', 'vero_conv', 'vero_id', '_openstat', 'ref_src', 'ref_url', '_ga', '_gl', 'epik', 'srsltid',
  'irclickid', 'irgwc', 'cjevent', 'awc', 's_kwcid', 'ef_id', 'hsctatracking', 'trk', 'trkcampaign', 'sc_cid',
  'spm', 'scm', 'zanpid', 'ncid', 'cmpid', 'mbid', 'oft_id', 'oft_k', 'oft_lk', 'oft_d', 'oft_c', 'oft_ck', 'oft_ids',
  'oft_sig', 'sms_source', 'sms_click', 'sms_uph', 'ml_subscriber', 'ml_subscriber_hash', 'rtd_cid', 'campid',
  'customid', 'utm', 'icid', 'at_campaign', 'at_medium', 'at_source', 'at_custom1', 'cx_click_id', 'gad_source',
  'gad_campaignid', 'pd_rd_r', 'pd_rd_w', 'pd_rd_wg', 'pd_rd_i', 'pf_rd_r', 'pf_rd_p', 'pf_rd_s', 'pf_rd_t', 'pf_rd_i',
  'pf_rd_m', 'content-id', 'mtm_campaign', 'mtm_kwd', 'mtm_source', 'mtm_medium', 'mtm_content', 'mtm_cid',
  'mtm_group', 'mtm_placement'
]);
const PREFIXES_PISTAGE = ['utm_', 'pk_', 'piwik_', 'mtm_', '__hs', '_hs', 'hsa_', 'matomo_', 'ga_', 'stm_', 'vgo_ee'];
/* Propres a un site : « si » et « feature » ne pistent que la ou ils sont nes. */
const PISTAGE_PAR_SITE = [
  [/(^|\.)(youtube\.com|youtu\.be)$/i, ['si', 'feature', 'pp']],
  [/(^|\.)spotify\.com$/i, ['si', 'context']],
  [/(^|\.)(twitter\.com|x\.com)$/i, ['s', 't', 'ref_src']],
  [/(^|\.)amazon\.[a-z.]+$/i, ['ref', 'ref_', 'psc', 'smid', 'th', 'linkcode', 'tag', 'linkid', 'ascsubtag', 'creative', 'creativeasin', 'qid', 'sr', 'sprefix', 'crid', 'dib', 'dib_tag', 'keywords']],
  [/(^|\.)instagram\.com$/i, ['igsh', 'img_index']],
  [/(^|\.)tiktok\.com$/i, ['is_from_webapp', 'sender_device', 'web_id', 'is_copy_url', '_r', '_t']],
  [/(^|\.)linkedin\.com$/i, ['trackingid', 'refid', 'trk', 'lipi', 'midtoken', 'midsig', 'eid', 'otptoken']],
  [/(^|\.)aliexpress\.[a-z.]+$/i, ['spm', 'scm', 'algo_pvid', 'algo_exp_id', 'pdp_npi', 'btsid', 'ws_ab_test', 'aff_fcid', 'aff_fsk', 'aff_platform', 'sk', 'aff_trace_key', 'terminal_id']],
  [/(^|\.)ebay\.[a-z.]+$/i, ['_trkparms', '_trksid', 'hash', 'amdata', 'mkcid', 'mkrid', 'campid', 'toolid', 'mkevt', 'customid']]
];

/** Retire les parametres de pistage. Rend l adresse propre et ce qui a ete retire. */
export function nettoyerLien(texte) {
  const u = url(String(texte == null ? '' : texte).trim());
  if (!u) return null;
  const propres = PISTAGE_PAR_SITE.filter(([r]) => r.test(u.hostname)).flatMap(([, noms]) => noms);
  const retires = [];
  for (const nom of [...new Set([...u.searchParams.keys()])]) {
    const bas = nom.toLowerCase();
    if (PARAMETRES_PISTAGE.has(bas) || PREFIXES_PISTAGE.some(p => bas.startsWith(p)) || propres.includes(bas)) {
      retires.push(nom);
      u.searchParams.delete(nom);
    }
  }
  /* Amazon : « /ref=... » au bout du chemin. */
  if (/(^|\.)amazon\.[a-z.]+$/i.test(u.hostname) && /\/ref=[^/]*$/.test(u.pathname)) {
    retires.push('/ref=');
    u.pathname = u.pathname.replace(/\/ref=[^/]*$/, '');
  }
  /* Le fragment « #:~:text= » n est qu un surlignage : on le garde. */
  let href = u.href;
  if (!u.search && href.includes('?')) href = href.replace('?', '');
  return { url: href, retires };
}

/* ------------------------- Redirection dans la page ----------------------- */
/** Une redirection que fetch ne suit pas : balise meta refresh ou script. */
export function redirectionDansPage(html, base) {
  const texte = String(html || '');
  const debut = texte.length > 65536 ? texte.substring(0, 65536) : texte;
  const resoudre = cible => { try { return new URL(cible.trim().replace(/^['"]|['"]$/g, ''), base).href; } catch { return null; } };
  const meta = /<meta[^>]+http-equiv\s*=\s*["']?refresh["']?[^>]*>/i.exec(debut);
  if (meta) {
    const contenu = /content\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(meta[0]);
    const valeur = contenu ? (contenu[2] ?? contenu[3] ?? contenu[4] ?? '') : '';
    const m = /^\s*(\d+(?:\.\d+)?)?\s*[;,]?\s*(?:url\s*=\s*)?(.*)$/i.exec(valeur);
    const cible = m && m[2] ? resoudre(m[2]) : null;
    if (cible) return { sorte: 'meta refresh', delai: m[1] ? Number(m[1]) : 0, url: cible };
  }
  const script = /(?:window\.|document\.|top\.|self\.)?location(?:\.href)?\s*=\s*["']([^"']+)["']|location\.(?:replace|assign)\(\s*["']([^"']+)["']\s*\)/.exec(debut);
  if (script) {
    const cible = resoudre(script[1] || script[2]);
    if (cible) return { sorte: 'script', delai: 0, url: cible };
  }
  return null;
}

/** Le texte statut d un saut, en mots : permanente ou non, methode gardee ou non. */
export function natureRedirection(code) {
  switch (Number(code)) {
    case 301: return 'permanente (la methode peut devenir GET)';
    case 302: return 'temporaire (la methode peut devenir GET)';
    case 303: return 'voir ailleurs (toujours en GET)';
    case 307: return 'temporaire, methode et corps gardes';
    case 308: return 'permanente, methode et corps gardes';
    default: return 'redirection';
  }
}
