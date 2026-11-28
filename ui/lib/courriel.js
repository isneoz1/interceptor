/* En-tetes d un courriel — SWIFT (by D4RK)
 *
 * Un message suspect, ses en-tetes colles (« Afficher l original » dans
 * Gmail, « Afficher la source » dans Outlook, Thunderbird) : d ou il vient
 * vraiment, par quels serveurs il est passe et en combien de temps, ce que
 * disent SPF, DKIM et DMARC, si les domaines sont alignes, ce que l antispam
 * de Microsoft a decide — et les indices d usurpation que l oeil rate :
 * un nom affiche qui contient une autre adresse, une reponse qui part
 * ailleurs, un domaine en punycode.
 *
 * References : RFC 5322 (format), 5321 (Received), 8601
 * (Authentication-Results), 7208 (SPF), 6376 (DKIM), 7489 (DMARC),
 * 8617 (ARC), 2047 (mots codes).
 */
import { decoderMotsCodes } from './entetes-parametres.js';

/** Les en-tetes d un message : depliees, dans l ordre, noms gardes tels quels. */
export function lireEntetesCourriel(texte) {
  let s = String(texte == null ? '' : texte).replace(/\r\n?/g, '\n');
  if (/^From \S+/.test(s)) s = s.substring(s.indexOf('\n') + 1);
  const fin = s.search(/\n[ \t]*\n/);
  const bloc = fin < 0 ? s : s.substring(0, fin);
  const entetes = [];
  for (const ligne of bloc.split('\n')) {
    if (/^[ \t]/.test(ligne) && entetes.length) { entetes[entetes.length - 1].valeur += ' ' + ligne.trim(); continue; }
    const k = ligne.indexOf(':');
    if (k <= 0 || /\s/.test(ligne.substring(0, k))) continue;
    entetes.push({ nom: ligne.substring(0, k), valeur: ligne.substring(k + 1).trim() });
  }
  return entetes;
}

const tous = (entetes, nom) => entetes.filter(h => h.nom.toLowerCase() === nom).map(h => h.valeur);
const premier = (entetes, nom) => tous(entetes, nom)[0];

/** « Nom <adresse@domaine> » : nom decode, adresse, domaine. */
export function lireAdresse(valeur) {
  if (valeur == null) return null;
  const v = String(valeur).trim();
  const m = /^(.*?)<([^>]*)>\s*$/.exec(v);
  let nom = m ? m[1].trim() : '';
  let adresse = (m ? m[2] : v.replace(/\(.*?\)/g, '')).trim();
  if (/^".*"$/.test(nom)) nom = nom.substring(1, nom.length - 1).replace(/\\(.)/g, '$1');
  nom = decoderMotsCodes(nom);
  if (!m && /\s/.test(adresse)) adresse = adresse.split(/\s+/).find(x => x.includes('@')) || adresse;
  const arobase = adresse.lastIndexOf('@');
  return { nom, adresse, domaine: arobase >= 0 ? adresse.substring(arobase + 1).toLowerCase().replace(/[>\]]+$/, '') : '' };
}

/* Les suffixes ou l on enregistre au troisieme niveau : une approximation du
   domaine organisationnel de DMARC, sans la liste publique complete. */
const SUFFIXES_DOUBLES = new Set(['co.uk', 'org.uk', 'ac.uk', 'gov.uk', 'me.uk', 'ltd.uk', 'plc.uk', 'com.au', 'net.au', 'org.au',
  'edu.au', 'gov.au', 'co.nz', 'org.nz', 'co.jp', 'ne.jp', 'or.jp', 'ac.jp', 'com.br', 'net.br', 'org.br', 'com.cn', 'net.cn',
  'org.cn', 'gov.cn', 'co.in', 'net.in', 'org.in', 'co.za', 'com.mx', 'com.ar', 'com.tr', 'co.kr', 'or.kr', 'com.sg', 'com.hk',
  'com.tw', 'co.il', 'com.my', 'co.id', 'com.ph', 'com.vn', 'com.pl', 'com.ua', 'co.th', 'gouv.fr', 'asso.fr', 'com.es',
  'com.pt', 'co.at', 'or.at', 'com.ru', 'com.eg', 'com.sa', 'com.pk', 'com.ng', 'co.ke']);
export function domaineOrganisationnel(domaine) {
  const etiquettes = String(domaine || '').toLowerCase().replace(/\.$/, '').split('.').filter(Boolean);
  if (etiquettes.length <= 2) return etiquettes.join('.');
  const deux = etiquettes.slice(-2).join('.');
  return SUFFIXES_DOUBLES.has(deux) ? etiquettes.slice(-3).join('.') : deux;
}
/** Alignement DMARC : « strict » (meme nom), « relache » (meme domaine organisationnel) ou null. */
export function alignement(a, b) {
  const x = String(a || '').toLowerCase();
  const y = String(b || '').toLowerCase();
  if (!x || !y) return null;
  if (x === y) return 'strict';
  return domaineOrganisationnel(x) === domaineOrganisationnel(y) ? 'relache' : null;
}

/* ------------------------------- Received --------------------------------- */
const IPV4 = /\b((?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3})\b/;
const IPV6 = /\[(?:IPv6:)?([0-9a-fA-F:]+:[0-9a-fA-F:.]*)\]/;
export function estIpPrivee(ip) {
  const v = String(ip || '');
  if (/^(10\.|127\.|192\.168\.|169\.254\.|0\.)/.test(v) || /^172\.(1[6-9]|2\d|3[01])\./.test(v) || /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(v)) return true;
  return /^(::1$|fe80:|fc|fd)/i.test(v);
}

/** Un en-tete Received : de qui, par qui, comment, quand. */
export function lireReceived(valeur) {
  const v = String(valeur);
  const pv = v.lastIndexOf(';');
  const corps = pv >= 0 ? v.substring(0, pv) : v;
  const dateTexte = pv >= 0 ? v.substring(pv + 1).trim() : '';
  const date = Date.parse(dateTexte.replace(/\s*\([^)]*\)\s*$/, ''));
  const mot = cle => {
    const m = new RegExp('(?:^|\\s)' + cle + '\\s+([^\\s;()]+)', 'i').exec(corps);
    return m ? m[1] : '';
  };
  const de = /(?:^|\s)from\s+([\s\S]*?)(?=\s+by\s|\s+with\s|\s+id\s|\s+for\s|$)/i.exec(corps);
  const deTexte = de ? de[1] : '';
  const ip4 = IPV4.exec(deTexte);
  const ip6 = IPV6.exec(deTexte);
  const avec = mot('with');
  const tls = /ESMTPS|ESMTPSA|UTF8SMTPS|LMTPS|version=TLS|TLSv?1[._]?[0-3]|\bTLS\b/i.test(corps);
  const versionTls = (/(?:version=|TLS)(TLS)?v?(1[._][0-3])/i.exec(corps) || [])[2];
  return {
    de: deTexte.split(/\s/)[0] || '', deComplet: deTexte.trim(), ip: ip4 ? ip4[1] : ip6 ? ip6[1] : '',
    par: mot('by'), avec, id: mot('id'), pour: (mot('for') || '').replace(/[<>]/g, ''),
    tls, versionTls: versionTls ? versionTls.replace('_', '.') : '', authentifie: /ESMTPSA|ESMTPA|LMTPSA/i.test(avec),
    date: Number.isFinite(date) ? date : null, dateTexte
  };
}

/* ------------------------- Authentication-Results ------------------------- */
/** RFC 8601 : l identifiant du serveur, puis chaque methode et son resultat. */
export function lireResultatsAuth(valeur) {
  const v = String(valeur).replace(/\([^()]*\)/g, ' ');
  const morceaux = v.split(';').map(x => x.trim()).filter(Boolean);
  const serveur = morceaux.length && !/=/.test(morceaux[0].split(/\s+/)[0]) ? morceaux.shift().split(/\s+/)[0] : '';
  const methodes = [];
  for (const m of morceaux) {
    const r = /^([a-z0-9_-]+)\s*=\s*([a-z0-9_-]+)/i.exec(m);
    if (!r) continue;
    const proprietes = {};
    for (const p of m.substring(r[0].length).matchAll(/([a-z0-9_-]+(?:\.[a-z0-9_-]+)?)\s*=\s*("[^"]*"|[^\s;]+)/gi)) {
      proprietes[p[1].toLowerCase()] = p[2].replace(/^"|"$/g, '');
    }
    methodes.push({ methode: r[1].toLowerCase(), resultat: r[2].toLowerCase(), proprietes });
  }
  return { serveur, methodes };
}

/** DKIM-Signature ou ARC-Message-Signature : ses etiquettes. */
export function lireSignatureDkim(valeur) {
  const tags = {};
  for (const morceau of String(valeur).split(';')) {
    const k = morceau.indexOf('=');
    if (k < 0) continue;
    const nom = morceau.substring(0, k).trim().toLowerCase();
    if (nom) tags[nom] = morceau.substring(k + 1).replace(/\s+/g, nom === 'h' ? '' : ' ').trim();
  }
  return tags;
}

/* ------------------------------ Antispam ---------------------------------- */
export const SFV = new Map([['NSPM', 'pas du spam'], ['SPM', 'spam'], ['SKS', 'marque spam avant le filtrage'], ['SKA', 'autorise par une liste'],
  ['SKB', 'bloque par une liste'], ['SKN', 'marque sur avant le filtrage'], ['SKI', 'boite interne'], ['SKQ', 'libere de la quarantaine'],
  ['BLK', 'expediteur bloque par l utilisateur'], ['SFE', 'expediteur sur de l utilisateur']]);
export const CAT = new Map([['BULK', 'courrier en nombre'], ['DIMP', 'usurpation de domaine'], ['GIMP', 'usurpation detectee par l analyse de la boite'],
  ['HPHSH', 'hameconnage, confiance elevee'], ['HPHISH', 'hameconnage, confiance elevee'], ['HSPM', 'spam, confiance elevee'], ['MALW', 'logiciel malveillant'],
  ['PHSH', 'hameconnage'], ['SPM', 'spam'], ['SPOOF', 'usurpation'], ['UIMP', 'usurpation d utilisateur'], ['AMP', 'anti-malware'],
  ['SAP', 'pieces jointes sures'], ['OSPM', 'spam sortant'], ['NONE', 'aucune']]);
/** X-Forefront-Antispam-Report et X-Microsoft-Antispam, en mots. */
export function lireAntispamMicrosoft(valeur) {
  const champs = {};
  for (const morceau of String(valeur || '').split(';')) {
    const k = morceau.indexOf(':');
    if (k > 0) champs[morceau.substring(0, k).trim().toUpperCase()] = morceau.substring(k + 1).trim();
  }
  return champs;
}
export function sensScl(scl) {
  const n = Number(scl);
  if (!Number.isFinite(n)) return '';
  if (n === -1) return 'expediteur de confiance, filtrage saute';
  if (n <= 1) return 'pas du spam';
  if (n <= 4) return 'douteux';
  if (n <= 6) return 'spam';
  return 'spam, confiance elevee';
}

/* --------------------------------- Bilan ---------------------------------- */
const RE_COURRIEL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const melangeEcritures = s => {
  const latin = /[A-Za-z]/.test(s);
  return latin && /[Ͱ-ϿЀ-ӿ԰-֏]/.test(s);
};

/**
 * Le bilan d un message.
 * @returns { entetes, sujet, de, repondreA, cheminRetour, a, date, messageId, sauts,
 *            auth: [{ serveur, methodes }], spf, dkim, dmarc, arc, compauth, signatures,
 *            alignementDkim, alignementSpf, antispam, ipOrigine, indices: [{ grave, cle, valeurs }] }
 */
export function bilanCourriel(texte) {
  const entetes = lireEntetesCourriel(texte);
  const de = lireAdresse(premier(entetes, 'from'));
  const repondreA = lireAdresse(premier(entetes, 'reply-to'));
  const cheminRetour = lireAdresse(premier(entetes, 'return-path'));
  const sender = lireAdresse(premier(entetes, 'sender'));
  const sujet = decoderMotsCodes(premier(entetes, 'subject') || '');
  const date = Date.parse(premier(entetes, 'date') || '');
  const messageId = (premier(entetes, 'message-id') || '').replace(/[<>]/g, '').trim();
  const recus = tous(entetes, 'received').map(lireReceived);
  /* Le plus ancien en dernier dans le message : on remet dans l ordre du voyage. */
  const sauts = recus.reverse();
  for (let k = 1; k < sauts.length; k++) {
    if (sauts[k].date != null && sauts[k - 1].date != null) sauts[k].delai = sauts[k].date - sauts[k - 1].date;
  }
  const auth = tous(entetes, 'authentication-results').map(lireResultatsAuth);
  const methodesDe = nom => auth.flatMap(a => a.methodes.filter(m => m.methode === nom).map(m => ({ ...m, serveur: a.serveur })));
  const premierRes = nom => methodesDe(nom)[0] || null;
  let spf = premierRes('spf');
  const recuSpf = premier(entetes, 'received-spf');
  if (!spf && recuSpf) {
    const m = /^\s*([a-z]+)/i.exec(recuSpf);
    const envoi = /envelope-from=("?)([^";\s]+)\1/i.exec(recuSpf);
    spf = m ? { methode: 'spf', resultat: m[1].toLowerCase(), proprietes: envoi ? { 'smtp.mailfrom': envoi[2] } : {} } : null;
  }
  const dkim = methodesDe('dkim');
  const dmarc = premierRes('dmarc');
  const arc = premierRes('arc');
  const compauth = premierRes('compauth');
  const signatures = tous(entetes, 'dkim-signature').map(lireSignatureDkim);
  const arcSceaux = tous(entetes, 'arc-seal').map(lireSignatureDkim);

  const domaineDe = de ? de.domaine : '';
  const domainesDkim = [...new Set([...dkim.filter(d => d.resultat === 'pass').map(d => (d.proprietes['header.d'] || d.proprietes['header.i'] || '').replace(/^.*@/, '')),
    ...(dkim.length ? [] : signatures.map(s => s.d || ''))].filter(Boolean))];
  const alignementDkim = domainesDkim.map(d => ({ domaine: d, alignement: alignement(d, domaineDe) }));
  const domaineSpf = (spf && (spf.proprietes['smtp.mailfrom'] || '').replace(/^.*@/, '')) || (cheminRetour ? cheminRetour.domaine : '');
  const alignementSpf = domaineSpf ? alignement(domaineSpf, domaineDe) : null;

  const antispam = {};
  const forefront = premier(entetes, 'x-forefront-antispam-report');
  if (forefront) antispam.microsoft = lireAntispamMicrosoft(forefront);
  const msAntispam = premier(entetes, 'x-microsoft-antispam');
  if (msAntispam) antispam.bcl = (lireAntispamMicrosoft(msAntispam).BCL || '');
  const scl = premier(entetes, 'x-ms-exchange-organization-scl');
  if (scl != null) antispam.scl = scl.trim();
  const spam = premier(entetes, 'x-spam-status');
  if (spam) antispam.spamassassin = spam;
  const score = premier(entetes, 'x-spam-score');
  if (score) antispam.score = score;

  /* L adresse d origine : le premier saut venu d une adresse publique. */
  const externe = sauts.find(s => s.ip && !estIpPrivee(s.ip));
  const xOrig = (premier(entetes, 'x-originating-ip') || '').replace(/[[\]]/g, '').trim();
  const ipOrigine = externe ? externe.ip : (forefront && antispam.microsoft.CIP) || xOrig || '';

  const indices = [];
  const indice = (grave, cle, valeurs) => indices.push({ grave, cle, valeurs: valeurs || {} });
  if (!de) indice(true, 'aucun en-tete From');
  if (de && de.nom) {
    const dansNom = RE_COURRIEL.exec(de.nom);
    if (dansNom && dansNom[0].toLowerCase() !== de.adresse.toLowerCase()) {
      indice(true, 'le nom affiche contient une autre adresse ({x}) que l expediteur reel ({y})', { x: dansNom[0], y: de.adresse });
    }
    if (melangeEcritures(de.nom)) indice(true, 'le nom affiche melange alphabet latin et cyrillique ou grec : lettres sosies possibles');
  }
  if (domaineDe && /(^|\.)xn--/i.test(domaineDe)) indice(true, 'le domaine de l expediteur est en punycode ({d}) : verifiez qu il n imite pas un autre', { d: domaineDe });
  if (repondreA && domaineDe && repondreA.domaine && !alignement(repondreA.domaine, domaineDe)) {
    indice(true, 'les reponses partiront vers {d}, pas vers le domaine de l expediteur', { d: repondreA.domaine });
  }
  if (sender && domaineDe && sender.domaine && !alignement(sender.domaine, domaineDe)) indice(false, 'envoye au nom de {d} par {s} (Sender)', { d: domaineDe, s: sender.adresse });
  if (spf && !['pass', 'none', 'neutral'].includes(spf.resultat)) indice(spf.resultat === 'fail', 'SPF : {r}', { r: spf.resultat });
  if (dkim.length && !dkim.some(d => d.resultat === 'pass')) indice(true, 'DKIM : aucune signature valide');
  if (!dkim.length && !signatures.length) indice(false, 'message non signe (aucune signature DKIM)');
  if (dmarc && dmarc.resultat !== 'pass') indice(true, 'DMARC : {r}', { r: dmarc.resultat });
  if (compauth && compauth.resultat === 'fail') indice(true, 'Microsoft compauth : echec (raison {r})', { r: compauth.proprietes.reason || '?' });
  if (domaineDe && !alignementDkim.some(x => x.alignement) && !alignementSpf) indice(true, 'ni DKIM ni SPF ne sont alignes sur le domaine affiche ({d})', { d: domaineDe });
  for (const s of signatures) if (s.l) indice(false, 'signature DKIM de {d} limitee a {l} octets (l=) : du contenu peut etre ajoute apres', { d: s.d || '?', l: s.l });
  if (messageId && domaineDe && messageId.includes('@')) {
    const dm = messageId.split('@').pop().toLowerCase();
    if (!alignement(dm, domaineDe) && !/(google|outlook|prod\.outlook|amazonses|sendgrid|mailgun|mandrillapp|mailchimp|mcsv|exchange|yahoo|icloud|me\.com|protonmail|zoho|gmx)/i.test(dm)) {
      indice(false, 'Message-ID ecrit par {d}, autre domaine que l expediteur', { d: dm });
    }
  }
  if (!messageId) indice(false, 'aucun Message-ID');
  if (Number.isFinite(date) && sauts.length && sauts[0].date != null) {
    const ecart = sauts[0].date - date;
    if (ecart < -3600000) indice(true, 'date du message posterieure de plus d une heure a sa reception');
    if (ecart > 86400000 * 2) indice(false, 'date du message anterieure de {n} jours a sa premiere reception', { n: Math.round(ecart / 86400000) });
  }
  for (let k = 1; k < sauts.length; k++) if (sauts[k].delai != null && sauts[k].delai < -120000) indice(false, 'le saut {n} est date avant le precedent : horloges decalees ou en-tete ajoute', { n: k + 1 });
  if (antispam.microsoft) {
    const cat = antispam.microsoft.CAT;
    if (cat && cat !== 'NONE') indice(/PHSH|HPHSH|HPHISH|MALW|SPOOF|DIMP|UIMP|GIMP/.test(cat), 'Microsoft classe ce message : {c}', { c: CAT.has(cat) ? CAT.get(cat) : cat });
  }
  if (auth.length > 1) indice(false, '{n} en-tetes Authentication-Results : seul celui de votre serveur fait foi, les autres peuvent etre forges', { n: auth.length });
  return {
    entetes, sujet, de, repondreA, cheminRetour, sender, a: premier(entetes, 'to') || '', date: Number.isFinite(date) ? date : null,
    messageId, sauts, auth, spf, dkim, dmarc, arc, compauth, signatures, arcSceaux, alignementDkim, alignementSpf, domaineSpf,
    antispam, ipOrigine, client: premier(entetes, 'x-mailer') || premier(entetes, 'user-agent') || '', indices
  };
}

/** Le texte ressemble-t-il aux en-tetes d un courriel ? */
export function ressembleCourriel(texte) {
  const t = String(texte == null ? '' : texte);
  const debut = t.length > 20000 ? t.substring(0, 20000) : t;
  const marques = ['received', 'authentication-results', 'dkim-signature', 'message-id', 'return-path', 'arc-seal', 'x-ms-exchange-organization-scl', 'mime-version']
    .filter(n => new RegExp('^' + n + ':', 'im').test(debut)).length;
  return marques >= 2 && /^(from|subject|date|to):/im.test(debut);
}
