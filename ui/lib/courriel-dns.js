/* SPF deplie et selecteurs DKIM — SWIFT (by D4RK)
 *
 * Un SPF qui tient en une ligne cache souvent une vingtaine de recherches :
 * chaque include: en appelle d autres. Au-dela de dix (RFC 7208, 4.6.4),
 * le SPF entier echoue — et le courrier legitime part en indesirable sans
 * que rien ne le dise. Ici, chaque include et chaque redirect est suivi,
 * chaque recherche comptee, chaque boucle et chaque cible vide signalee.
 *
 * Et les cles DKIM d un domaine : on ne peut pas les lister, seulement les
 * deviner. Les selecteurs des services les plus courants (Google, Microsoft
 * 365, Mailchimp, SendGrid, Amazon SES…) sont essayes un par un.
 *
 * `interroger(nom)` est fourni par l appelant (DNS sur HTTPS, par le noyau) :
 * il rend { textes: [TXT], vide } ou { erreur }.
 */
import { lireSpf, lireDkim, texteTxt } from './dns-lectures.js';

/** Les chaines TXT d une reponse lue par lib/dns-message.js. */
export function txtDeReponse(m) {
  return ((m && m.reponses) || []).filter(rr => rr.typeNom === 'TXT').map(rr => texteTxt(rr.donnees));
}

export const SELECTEURS_DKIM = [
  'google', 'selector1', 'selector2', 'default', 'dkim', 'mail', 'k1', 'k2', 'k3', 's1', 's2', 'smtp', 'email', 'key1', 'key2',
  'mandrill', 'mxvault', 'everlytickey1', 'everlytickey2', 'dk', 'zoho', 'zmail', 'protonmail', 'protonmail2', 'protonmail3',
  'fm1', 'fm2', 'fm3', 'sig1', 'mailjet', 'mte1', 'pm', 'pm-bounces', 'smtpapi', 'm1', 'mesmtp', 'cm', 'ctct1', 'ctct2', 'hs1', 'hs2'
];

/**
 * Deplie un SPF. Rend { arbre, recherches, vides, faits, adresses }.
 * Chaque noeud : { domaine, via, enregistrement, mecanismes, enfants, erreur }.
 */
export async function deplierSpf(domaine, interroger, { profondeurMax = 10 } = {}) {
  let recherches = 0;
  let vides = 0;
  const faits = [];
  const vus = new Set();
  const adresses = [];
  const noeud = async (nom, via, profondeur) => {
    const n = { domaine: nom, via, enregistrement: null, mecanismes: [], enfants: [], erreur: null };
    if (vus.has(nom)) {
      n.erreur = 'boucle';
      faits.push({ grave: true, cle: 'boucle : {d} est inclus deux fois', valeurs: { d: nom } });
      return n;
    }
    vus.add(nom);
    const r = await interroger(nom);
    if (r.erreur) { n.erreur = r.erreur; return n; }
    const spf = r.textes.filter(t => /^v=spf1(\s|$)/i.test(t.trim()));
    if (!spf.length) {
      n.erreur = 'aucun enregistrement SPF';
      if (via) { vides++; faits.push({ grave: true, cle: '{d} ({via}) ne publie aucun SPF : le SPF qui l inclut echoue', valeurs: { d: nom, via } }); }
      return n;
    }
    if (spf.length > 1) faits.push({ grave: true, cle: '{d} publie {n} enregistrements SPF : erreur permanente (RFC 7208, 4.5)', valeurs: { d: nom, n: spf.length } });
    n.enregistrement = spf[0];
    const lu = lireSpf(spf[0]);
    n.mecanismes = lu ? lu.mecanismes : [];
    for (const m of n.mecanismes) {
      if (['a', 'mx', 'ptr', 'exists'].includes(m.type)) recherches++;
      if (m.type === 'ip4' || m.type === 'ip6') adresses.push({ adresse: m.valeur, depuis: nom, qualificatif: m.qualificatif });
    }
    const suivre = [
      ...n.mecanismes.filter(m => m.type === 'include').map(m => ['include', m.valeur]),
      ...((lu && lu.modificateurs) || []).filter(m => m.nom === 'redirect').map(m => ['redirect', m.valeur])
    ];
    for (const [sorte, cible] of suivre) {
      recherches++;
      if (!cible || profondeur >= profondeurMax || recherches > 40) {
        n.enfants.push({ domaine: cible, via: sorte, enregistrement: null, mecanismes: [], enfants: [], erreur: 'non suivi' });
        continue;
      }
      n.enfants.push(await noeud(String(cible).toLowerCase().replace(/\.$/, ''), sorte, profondeur + 1));
    }
    return n;
  };
  const arbre = await noeud(String(domaine).toLowerCase().replace(/\.$/, ''), null, 0);
  if (recherches > 10) faits.push({ grave: true, cle: '{n} recherches DNS : plus de dix, le SPF echoue (permerror)', valeurs: { n: recherches } });
  else if (arbre.enregistrement) faits.push({ grave: false, cle: '{n} recherche(s) DNS sur dix permises', valeurs: { n: recherches } });
  if (vides > 2) faits.push({ grave: true, cle: '{n} recherches sans reponse : plus de deux, le SPF echoue (RFC 7208, 4.6.4)', valeurs: { n: vides } });
  return { arbre, recherches, vides, faits, adresses };
}

/** L arbre en lignes, pour l afficher : [{ profondeur, domaine, via, enregistrement, erreur }]. */
export function lignesSpf(arbre) {
  const sortie = [];
  const visiter = (n, p) => {
    sortie.push({ profondeur: p, domaine: n.domaine, via: n.via, enregistrement: n.enregistrement, erreur: n.erreur });
    for (const e of n.enfants) visiter(e, p + 1);
  };
  visiter(arbre, 0);
  return sortie;
}

/** Les selecteurs DKIM trouves : [{ selecteur, texte, cle }], dans l ordre de la liste. */
export async function chercherSelecteursDkim(domaine, interroger, selecteurs = SELECTEURS_DKIM, parallele = 6) {
  const d = String(domaine).toLowerCase().replace(/\.$/, '');
  const trouves = [];
  let k = 0;
  const ouvrier = async () => {
    while (k < selecteurs.length) {
      const s = selecteurs[k++];
      const r = await interroger(s + '._domainkey.' + d);
      if (r.erreur || !r.textes.length) continue;
      const texte = r.textes.find(x => /(^|;)\s*(v=DKIM1|p=)/i.test(x)) || r.textes[0];
      trouves.push({ selecteur: s, texte, cle: lireDkim(texte) });
    }
  };
  await Promise.all(Array.from({ length: Math.min(parallele, selecteurs.length) }, ouvrier));
  return trouves.sort((a, b) => selecteurs.indexOf(a.selecteur) - selecteurs.indexOf(b.selecteur));
}
