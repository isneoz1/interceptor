/* En-tetes de securite — SWIFT (by D4RK)
 *
 * Un jeu d en-tetes de reponse a poser sur un site, choisi en quelques
 * cases, puis ecrit pour le serveur ou la plateforme qui le sert : nginx,
 * Apache, Caddy, IIS, HAProxy, Traefik, Express, Next.js, Netlify et
 * Cloudflare Pages, Vercel, Firebase, PHP, ASP.NET Core.
 *
 * Les valeurs suivent les recommandations courantes (OWASP Secure Headers,
 * MDN, web.dev) : HSTS d un an au moins, CSP stricte a nonce ou « self »,
 * nosniff, Referrer-Policy, Permissions-Policy fermee, isolation d origine
 * (COOP, COEP, CORP), et le retrait des en-tetes qui annoncent le logiciel.
 */

export const OPTIONS_PAR_DEFAUT = {
  hsts: true, hstsAge: 31536000, hstsSous: true, hstsPreload: false,
  csp: 'self', cspPerso: '', cspRapport: '', cspRapportSeul: false,
  cadres: 'DENY', nosniff: true, referrer: 'strict-origin-when-cross-origin', permissions: true,
  coop: 'same-origin', coep: 'aucun', corp: 'same-origin', oac: true, cacheSensible: false, retirer: true
};

export const CSP_MODELES = {
  strict: "script-src 'nonce-{NONCE}' 'strict-dynamic' https: 'unsafe-inline'; object-src 'none'; base-uri 'none'",
  self: "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests",
  api: "default-src 'none'; sandbox"
};

export const ENTETES_A_RETIRER = ['Server', 'X-Powered-By', 'X-AspNet-Version', 'X-AspNetMvc-Version', 'X-Generator'];

/** Les en-tetes a poser : [{ nom, valeur, pourquoi }]. */
export function entetesRecommandes(options) {
  const o = { ...OPTIONS_PAR_DEFAUT, ...(options || {}) };
  const sortie = [];
  const poser = (nom, valeur, pourquoi) => sortie.push({ nom, valeur, pourquoi });
  if (o.hsts) {
    const age = Math.max(0, Math.floor(Number(o.hstsAge) || 0));
    poser('Strict-Transport-Security', 'max-age=' + age + (o.hstsSous ? '; includeSubDomains' : '') + (o.hstsPreload ? '; preload' : ''),
      'le navigateur n essaie plus jamais http pour ce site');
  }
  let csp = o.csp === 'perso' ? String(o.cspPerso || '').trim() : CSP_MODELES[o.csp] || '';
  if (csp) {
    const ancetres = o.cadres === 'DENY' ? "frame-ancestors 'none'" : o.cadres === 'SAMEORIGIN' ? "frame-ancestors 'self'" : '';
    if (ancetres && !/frame-ancestors/.test(csp)) csp += '; ' + ancetres;
    if (o.cspRapport) csp += '; report-uri ' + o.cspRapport + '; report-to csp';
    poser(o.cspRapportSeul ? 'Content-Security-Policy-Report-Only' : 'Content-Security-Policy', csp,
      'limite ce que la page peut charger et executer : la parade principale contre le XSS');
    if (o.cspRapport) poser('Reporting-Endpoints', 'csp="' + o.cspRapport + '"', 'ou le navigateur envoie les rapports de violation');
  }
  if (o.cadres === 'DENY' || o.cadres === 'SAMEORIGIN') poser('X-Frame-Options', o.cadres, 'empeche d afficher le site dans un cadre d un autre site (clickjacking)');
  if (o.nosniff) poser('X-Content-Type-Options', 'nosniff', 'le navigateur s en tient au Content-Type annonce');
  if (o.referrer) poser('Referrer-Policy', o.referrer, 'ce que les autres sites apprennent de l adresse d ou l on vient');
  if (o.permissions) {
    poser('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), hid=(), magnetometer=(), gyroscope=(), accelerometer=(), browsing-topics=()',
      'ferme les capteurs et API sensibles que le site n utilise pas');
  }
  if (o.coop && o.coop !== 'aucun') poser('Cross-Origin-Opener-Policy', o.coop, 'isole la fenetre des pages d autres origines qu elle ouvre');
  if (o.coep && o.coep !== 'aucun') poser('Cross-Origin-Embedder-Policy', o.coep, 'n incorpore que des ressources qui l acceptent (isolation complete)');
  if (o.corp && o.corp !== 'aucun') poser('Cross-Origin-Resource-Policy', o.corp, 'qui peut incorporer les ressources du site');
  if (o.oac) poser('Origin-Agent-Cluster', '?1', 'isole l origine dans son propre processus quand c est possible');
  if (o.cacheSensible) poser('Cache-Control', 'no-store', 'rien n est garde en cache : pour les pages qui montrent des donnees personnelles');
  return sortie;
}

const echapperDouble = v => String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
const echapperSimple = v => String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
const echapperXml = v => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const json = v => JSON.stringify(v, null, 2);

/* Chaque cible : son nom, et l ecriture de la configuration. */
export const CIBLES = [
  { id: 'nginx', nom: 'nginx', ecrire: (e, r) => ['# inside server { ... } or location { ... }', 'server_tokens off;',
    ...e.map(x => 'add_header ' + x.nom + ' "' + echapperDouble(x.valeur) + '" always;'),
    ...(r.length ? ['# Behind a proxy: do not relay what the application announces', ...r.filter(n => n !== 'Server').map(n => 'proxy_hide_header ' + n + ';')] : [])].join('\n') },
  { id: 'apache', nom: 'Apache', ecrire: (e, r) => ['# httpd.conf, VirtualHost or .htaccess (mod_headers)', ...(r.length ? ['ServerTokens Prod', 'ServerSignature Off'] : []),
    ...e.map(x => 'Header always set ' + x.nom + ' "' + echapperDouble(x.valeur) + '"'),
    ...r.filter(n => n !== 'Server').map(n => 'Header always unset ' + n)].join('\n') },
  { id: 'caddy', nom: 'Caddy', ecrire: (e, r) => ['header {', ...e.map(x => '\t' + x.nom + ' "' + echapperDouble(x.valeur) + '"'), ...r.map(n => '\t-' + n), '}'].join('\n') },
  { id: 'iis', nom: 'IIS (web.config)', ecrire: (e, r) => ['<configuration>', '  <system.webServer>', '    <httpProtocol>', '      <customHeaders>',
    ...r.filter(n => n !== 'Server').map(n => '        <remove name="' + n + '" />'),
    ...e.map(x => '        <add name="' + x.nom + '" value="' + echapperXml(x.valeur) + '" />'), '      </customHeaders>', '    </httpProtocol>',
    ...(r.includes('Server') ? ['    <security>', '      <requestFiltering removeServerHeader="true" />', '    </security>'] : []), '  </system.webServer>', '</configuration>'].join('\n') },
  { id: 'haproxy', nom: 'HAProxy', ecrire: (e, r) => ['# frontend or backend', ...e.map(x => 'http-response set-header ' + x.nom + ' "' + echapperDouble(x.valeur) + '"'),
    ...r.map(n => 'http-response del-header ' + n)].join('\n') },
  { id: 'traefik', nom: 'Traefik', ecrire: (e, r) => ['http:', '  middlewares:', '    entetes-securite:', '      headers:', '        customResponseHeaders:',
    ...e.map(x => '          ' + x.nom + ': ' + JSON.stringify(x.valeur)), ...r.map(n => '          ' + n + ': ""')].join('\n') },
  { id: 'express', nom: 'Express (Node.js)', ecrire: (e, r) => ["app.disable('x-powered-by');", 'app.use((req, res, next) => {',
    ...e.map(x => "  res.setHeader('" + x.nom + "', '" + echapperSimple(x.valeur) + "');"), ...r.filter(n => n !== 'X-Powered-By').map(n => "  res.removeHeader('" + n + "');"), '  next();', '});'].join('\n') },
  { id: 'next', nom: 'Next.js', ecrire: e => ['// next.config.js', 'module.exports = {', '  poweredByHeader: false,', '  async headers() {', '    return [{', "      source: '/(.*)',", '      headers: [',
    ...e.map(x => "        { key: '" + x.nom + "', value: '" + echapperSimple(x.valeur) + "' },"), '      ]', '    }];', '  }', '};'].join('\n') },
  { id: 'netlify', nom: 'Netlify et Cloudflare Pages (_headers)', ecrire: e => ['/*', ...e.map(x => '  ' + x.nom + ': ' + x.valeur)].join('\n') },
  { id: 'vercel', nom: 'Vercel (vercel.json)', ecrire: e => json({ headers: [{ source: '/(.*)', headers: e.map(x => ({ key: x.nom, value: x.valeur })) }] }) },
  { id: 'firebase', nom: 'Firebase Hosting (firebase.json)', ecrire: e => json({ hosting: { headers: [{ source: '**', headers: e.map(x => ({ key: x.nom, value: x.valeur })) }] } }) },
  { id: 'php', nom: 'PHP', ecrire: (e, r) => ['<?php', ...r.filter(n => n !== 'Server').map(n => "header_remove('" + n + "');"),
    ...e.map(x => "header('" + echapperSimple(x.nom + ': ' + x.valeur) + "');")].join('\n') },
  { id: 'aspnet', nom: 'ASP.NET Core', ecrire: (e, r) => ['app.Use(async (context, next) =>', '{', '    var h = context.Response.Headers;',
    ...e.map(x => '    h["' + x.nom + '"] = "' + echapperDouble(x.valeur) + '";'), ...r.map(n => '    h.Remove("' + n + '");'), '    await next();', '});',
    ...(r.includes('Server') ? ['// Kestrel : builder.WebHost.ConfigureKestrel(o => o.AddServerHeader = false);'] : [])].join('\n') }
];

/** La configuration d une cible. */
export function configurationPour(id, options) {
  const cible = CIBLES.find(c => c.id === id) || CIBLES[0];
  const o = { ...OPTIONS_PAR_DEFAUT, ...(options || {}) };
  return cible.ecrire(entetesRecommandes(o), o.retirer ? ENTETES_A_RETIRER : []);
}

/** Les en-tetes recommandes, compares a ceux d une reponse : absent, different, conforme. */
export function comparerAuxEntetes(recommandes, entetes) {
  const actuels = new Map((entetes || []).map(h => [String(h.name).toLowerCase(), String(h.value)]));
  return recommandes.map(r => {
    const v = actuels.get(r.nom.toLowerCase());
    return { ...r, actuel: v == null ? null : v, etat: v == null ? 'absent' : v.trim() === r.valeur ? 'conforme' : 'different' };
  });
}
