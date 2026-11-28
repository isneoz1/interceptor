/* robots.txt — SWIFT (by D4RK)
 *
 * Lecture et application de RFC 9309 (Robots Exclusion Protocol) :
 *   - groupes : une ou plusieurs lignes user-agent, puis leurs regles ; deux
 *     groupes pour le meme robot se fondent en un ;
 *   - un robot suit le groupe qui cite son nom (sans casse, le nom etant le
 *     debut de la valeur fait de lettres, « - » et « _ »), sinon le groupe
 *     « * », sinon rien ne lui est interdit ;
 *   - la regle dont le motif est le plus long gagne ; a longueur egale, allow
 *     gagne ; « * » vaut toute suite de caracteres, « $ » final la fin ;
 *   - chemins et motifs compares encodes en pourcentage, hexadecimal en
 *     majuscules ; /robots.txt est toujours permis ;
 *   - statut du fichier : 4xx, tout est permis ; 5xx ou injoignable, tout est
 *     interdit.
 *
 * Avec la liste des robots d intelligence artificielle connus, pour dire d un
 * coup d oeil lesquels un site laisse entrer.
 */

/* Les robots d IA et ceux des moteurs, avec qui les fait tourner et pourquoi. */
export const ROBOTS_IA = [
  ['GPTBot', 'OpenAI', 'entrainement'], ['OAI-SearchBot', 'OpenAI', 'recherche'], ['ChatGPT-User', 'OpenAI', 'a la demande d un utilisateur'],
  ['ClaudeBot', 'Anthropic', 'entrainement'], ['Claude-SearchBot', 'Anthropic', 'recherche'], ['Claude-User', 'Anthropic', 'a la demande d un utilisateur'],
  ['anthropic-ai', 'Anthropic', 'ancien nom'], ['Claude-Web', 'Anthropic', 'ancien nom'],
  ['Google-Extended', 'Google', 'entrainement (Gemini)'], ['GoogleOther', 'Google', 'recherche et developpement'],
  ['Google-CloudVertexBot', 'Google', 'agents Vertex AI'], ['Applebot-Extended', 'Apple', 'entrainement'],
  ['PerplexityBot', 'Perplexity', 'recherche'], ['Perplexity-User', 'Perplexity', 'a la demande d un utilisateur'],
  ['CCBot', 'Common Crawl', 'corpus ouvert'], ['Bytespider', 'ByteDance', 'entrainement'], ['Amazonbot', 'Amazon', 'entrainement et Alexa'],
  ['meta-externalagent', 'Meta', 'entrainement'], ['meta-externalfetcher', 'Meta', 'a la demande d un utilisateur'],
  ['FacebookBot', 'Meta', 'entrainement'], ['cohere-ai', 'Cohere', 'a la demande d un utilisateur'],
  ['cohere-training-data-crawler', 'Cohere', 'entrainement'], ['MistralAI-User', 'Mistral AI', 'a la demande d un utilisateur'],
  ['DuckAssistBot', 'DuckDuckGo', 'reponses'], ['YouBot', 'You.com', 'recherche'], ['Diffbot', 'Diffbot', 'extraction'],
  ['AI2Bot', 'Allen Institute', 'entrainement'], ['Ai2Bot-Dolma', 'Allen Institute', 'entrainement'], ['Omgilibot', 'Webz.io', 'corpus'],
  ['ImagesiftBot', 'Hive', 'images'], ['Timpibot', 'Timpi', 'index'], ['PanguBot', 'Huawei', 'entrainement'], ['Kangaroo Bot', 'Kangaroo LLM', 'entrainement']
].map(([agent, proprietaire, usage]) => ({ agent, proprietaire, usage }));

export const ROBOTS_MOTEURS = [
  ['Googlebot', 'Google'], ['Bingbot', 'Microsoft'], ['DuckDuckBot', 'DuckDuckGo'], ['Applebot', 'Apple'], ['YandexBot', 'Yandex'],
  ['Baiduspider', 'Baidu'], ['Qwantbot', 'Qwant'], ['facebookexternalhit', 'Meta (apercus)'], ['Twitterbot', 'X (apercus)'],
  ['LinkedInBot', 'LinkedIn (apercus)'], ['Slackbot', 'Slack (apercus)'], ['Discordbot', 'Discord (apercus)']
].map(([agent, proprietaire]) => ({ agent, proprietaire }));

const CLES = new Map([['user-agent', 'user-agent'], ['useragent', 'user-agent'], ['user agent', 'user-agent'],
  ['allow', 'allow'], ['disallow', 'disallow'], ['dissallow', 'disallow'], ['dissalow', 'disallow'], ['disalow', 'disallow'],
  ['diasllow', 'disallow'], ['disallaw', 'disallow'], ['sitemap', 'sitemap'], ['site-map', 'sitemap']]);

/** Le nom de produit d une valeur user-agent : « Googlebot/2.1 » donne googlebot. */
export function nomDeProduit(valeur) {
  const v = String(valeur || '').trim();
  if (v === '*') return '*';
  const m = /^[A-Za-z_-]+/.exec(v);
  return m ? m[0].toLowerCase() : '';
}

/* Encodage en pourcentage des octets hors ASCII, hexadecimal en majuscules. */
export function normaliserChemin(chemin) {
  let out = '';
  for (const c of String(chemin)) {
    const code = c.codePointAt(0);
    if (code > 0x7e || code <= 0x20) {
      for (const o of new TextEncoder().encode(c)) out += '%' + o.toString(16).toUpperCase().padStart(2, '0');
    } else out += c;
  }
  return out.replace(/%([0-9a-fA-F]{2})/g, (m, h) => '%' + h.toUpperCase());
}

/** Lit un robots.txt en groupes. */
export function lireRobots(texte) {
  let s = String(texte == null ? '' : texte);
  if (s.charCodeAt(0) === 0xfeff) s = s.substring(1);
  const taille = new TextEncoder().encode(s).length;
  const groupes = [];
  const sitemaps = [];
  const autres = [];
  const ignorees = [];
  let courant = null;
  let dernierEtaitAgent = false;
  s.split(/\r\n|\r|\n/).forEach((ligneBrute, k) => {
    const ligne = ligneBrute.replace(/#.*$/, '').trim();
    if (!ligne) return;
    const deux = ligne.indexOf(':');
    if (deux < 0) { ignorees.push({ ligne: k + 1, texte: ligneBrute.trim() }); return; }
    const cleBrute = ligne.substring(0, deux).trim();
    const cle = CLES.get(cleBrute.toLowerCase());
    const valeur = ligne.substring(deux + 1).trim();
    if (cle === 'user-agent') {
      if (!courant || !dernierEtaitAgent) { courant = { agents: [], regles: [], ligne: k + 1 }; groupes.push(courant); }
      courant.agents.push(valeur);
      dernierEtaitAgent = true;
      return;
    }
    dernierEtaitAgent = false;
    if (cle === 'sitemap') { sitemaps.push(valeur); return; }
    if (cle === 'allow' || cle === 'disallow') {
      if (!courant) { ignorees.push({ ligne: k + 1, texte: ligneBrute.trim(), raison: 'regle avant toute ligne user-agent' }); return; }
      courant.regles.push({ type: cle, chemin: valeur, ligne: k + 1, ecrit: cleBrute });
      return;
    }
    autres.push({ cle: cleBrute, valeur, ligne: k + 1 });
  });
  return { groupes, sitemaps, autres, ignorees, taille, tropGrand: taille > 512000 };
}

/** Le motif correspond-il au debut du chemin ? Sans retour arriere. */
export function motifCorrespond(motif, chemin) {
  let positions = [0];
  for (let k = 0; k < motif.length; k++) {
    const c = motif[k];
    if (c === '$' && k === motif.length - 1) return positions.includes(chemin.length);
    if (c === '*') {
      const debut = positions[0];
      positions = [];
      for (let p = debut; p <= chemin.length; p++) positions.push(p);
      continue;
    }
    const suivantes = [];
    for (const p of positions) if (p < chemin.length && chemin[p] === c) suivantes.push(p + 1);
    if (!suivantes.length) return false;
    positions = suivantes;
  }
  return true;
}

/** Les regles qui s appliquent a un robot, groupes fondus. */
export function groupePour(robots, agent) {
  const nom = nomDeProduit(agent);
  const cites = robots.groupes.filter(g => g.agents.some(a => nomDeProduit(a) === nom && nom && nom !== '*'));
  if (cites.length) return { source: 'nomme', groupes: cites, regles: cites.flatMap(g => g.regles) };
  const etoile = robots.groupes.filter(g => g.agents.some(a => a.trim() === '*'));
  if (etoile.length) return { source: 'etoile', groupes: etoile, regles: etoile.flatMap(g => g.regles) };
  return { source: 'aucun', groupes: [], regles: [] };
}

/* Le chemin et la requete d une adresse, ou un chemin donne tel quel. */
function cheminDe(adresse) {
  const t = String(adresse == null ? '' : adresse).trim();
  try {
    const u = new URL(t);
    return u.pathname + u.search;
  } catch {
    return t.startsWith('/') ? t : '/' + t;
  }
}

/** Ce robot peut-il visiter cette adresse ? */
export function estAutorise(robots, agent, adresse) {
  const chemin = normaliserChemin(cheminDe(adresse));
  const groupe = groupePour(robots, agent);
  if (chemin === '/robots.txt') return { autorise: true, regle: null, source: groupe.source, chemin, toujours: true };
  let meilleure = null;
  for (const r of groupe.regles) {
    if (!r.chemin) continue;
    const motif = normaliserChemin(r.chemin);
    if (!motifCorrespond(motif, chemin)) continue;
    if (!meilleure || motif.length > meilleure.longueur
      || (motif.length === meilleure.longueur && r.type === 'allow' && meilleure.regle.type !== 'allow')) {
      meilleure = { regle: r, longueur: motif.length };
    }
  }
  return { autorise: !meilleure || meilleure.regle.type === 'allow', regle: meilleure ? meilleure.regle : null, source: groupe.source, chemin };
}

/** Ce que dit le statut HTTP du fichier, selon RFC 9309 (section 2.3.1). */
export function sensDuStatut(statut) {
  const s = Number(statut);
  if (!s) return { sorte: 'injoignable', cle: 'robots.txt injoignable : un robot doit tout considerer comme interdit' };
  if (s >= 200 && s < 300) return { sorte: 'lu', cle: 'robots.txt lu' };
  if (s === 429) return { sorte: 'erreur', cle: 'statut 429 : RFC 9309 dit « tout permis » (4xx), Google le traite comme une erreur serveur (tout interdit)' };
  if (s >= 400 && s < 500) return { sorte: 'absent', cle: 'statut {s} : pas de robots.txt, tout est permis' };
  if (s >= 500) return { sorte: 'erreur', cle: 'statut {s} : erreur du serveur, un robot doit tout considerer comme interdit' };
  return { sorte: 'autre', cle: 'statut {s}' };
}

/** Pour chaque robot connu : bloque, partiellement bloque, ou libre. */
export function bilanRobots(robots, liste = ROBOTS_IA) {
  return liste.map(r => {
    const g = groupePour(robots, r.agent);
    const racine = estAutorise(robots, r.agent, '/');
    const interdits = g.regles.filter(x => x.type === 'disallow' && x.chemin).length;
    const statut = !racine.autorise ? 'bloque' : interdits ? 'partiel' : 'libre';
    return { ...r, statut, source: g.source };
  });
}

/** Un robots.txt qui ferme la porte aux robots d IA choisis. */
export function robotsBloquantIa(agents = ROBOTS_IA.map(r => r.agent)) {
  const lignes = ['# AI crawlers', ...agents.map(a => 'User-agent: ' + a), 'Disallow: /', ''];
  return lignes.join('\n');
}
