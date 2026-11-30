/* Vue « Aide » — mode d emploi complet, hors ligne — SWIFT (by D4RK) */
import { $, el, clear, button, richText } from '../lib/dom.js';
import { fieldHelp } from '../lib/filters.js';
import { cmd, toast } from '../app.js';
import { t, tp, lang } from '../lib/i18n.js';
import { HELP_SECTIONS as SECTIONS_EN } from './content-en.js';
import { RACCOURCIS } from './raccourcis.js';
import * as visite from './visite.js';

const go = vue => document.dispatchEvent(new CustomEvent('ic:goto', { detail: { view: vue } }));

export const SECTIONS = [
  {
    h: 'Par ou commencer',
    p: ['Si vous decouvrez l outil, lancez la **visite guidee** avec le bouton ci-dessus : deux minutes pour savoir ou se trouve chaque chose. Ouvrez ensuite le **Tutoriel** dans la barre laterale : douze lecons guidees, avec des boutons qui font reellement l action decrite et des verifications qui lisent l etat reel de votre capture. Cette page-ci est la reference complete, a garder sous la main.'],
    ul: []
  },
  {
    h: 'Guide rapide : je veux…',
    p: ['Les gestes les plus utiles, chacun en une ligne. La **visite guidee** montre ou se trouve chaque chose ; le **Tutoriel** apprend a s en servir, lecon par lecon.'],
    table: [
      ['Voir ce qui echoue', 'La puce « Erreurs » sous la barre d outils, ou status:>=400 dans la recherche.'],
      ['Trouver un appel d API', 'La puce « API », ou method:POST host:api. ; gql: et rpc: retrouvent une operation GraphQL ou JSON-RPC par son nom.'],
      ['Tout lire d une requete', 'Cliquez sa ligne : le panneau du bas ouvre douze onglets, du verdict en une phrase a l enregistrement brut.'],
      ['Comprendre un jeton', 'L onglet En-tetes du detail lit chaque JWT, le date, et verifie sa signature quand la capture contient les cles de son emetteur.'],
      ['Comparer deux requetes', 'Ctrl+clic sur deux lignes, puis « Comparer » ou la touche C.'],
      ['Renvoyer une requete modifiee', 'L onglet Rejouer du detail, une fois le rejeu permis dans Reglages -> Interception active.'],
      ['Bloquer ou ralentir un site', 'Clic droit sur une ligne -> « Bloquer cet hote », ou un modele de la vue Regles : Throttle, No Caching, Block Cookies…'],
      ['Partager une capture sans fuite', 'Exporter -> « HAR 1.2 — secrets masques, pour partage » : jetons, cookies et cles y perdent leur valeur.'],
      ['Suivre une WebSocket', 'La vue Flux temps reel, ou l onglet Flux du detail de la connexion.'],
      ['Juger les en-tetes d un site sans le capturer', 'Boite a outils -> Lire une reponse : collez la sortie de curl -I, elle est lue comme une reponse capturee.'],
      ['Envoyer une requete de zero', 'Boite a outils -> Envoyer une requete, une fois le rejeu permis : une adresse, une commande cURL ou une requete brute suffit.'],
      ['Essayer un serveur WebSocket', 'Boite a outils -> Client WebSocket : ouvrez la connexion, envoyez, lisez chaque message en direct.'],
      ['Savoir ou mene un nom de domaine', 'Boite a outils -> Resolution DNS : les adresses que Firefox obtient, par DNS sur HTTPS s il est actif.'],
      ['Verifier la securite d un site', 'Boite a outils -> Verifier un site : un nom de domaine, un clic — TLS, certificat, redirections, protections, cookies, security.txt.'],
      ['Savoir qui possede un domaine', 'Boite a outils -> Whois (RDAP) : bureau d enregistrement, dates d enregistrement et d expiration, contact abus.'],
      ['Lire les MX, SPF ou DMARC d un domaine', 'Boite a outils -> Resolution DNS, mode DNS sur HTTPS : un type, ou « Bilan du domaine ».'],
      ['Tester une API GraphQL', 'Boite a outils -> Client GraphQL : « Lire le schema », puis « Preparer la requete » sur un champ.'],
      ['Suivre un flux SSE', 'Boite a outils -> Flux HTTP (SSE) : chaque evenement en direct, meme en POST.'],
      ['Garder ses requetes', 'Boite a outils -> Envoyer une requete -> Requetes enregistrees, avec des variables {{nom}}.'],
      ['Lire un lien suspect sans cliquer', 'Boite a outils -> Suivre les redirections : Safe Links, Proofpoint, Google… deballes, pistage retire, puis la chaine reelle en direct.'],
      ['Savoir quels certificats existent pour un domaine', 'Boite a outils -> Certificats emis : les journaux Certificate Transparency, sous-domaines compris.'],
      ['Comprendre une erreur CORS', 'Boite a outils -> Tester le CORS : la requete preliminaire pas a pas, puis la reponse reelle du serveur.'],
      ['Savoir quels robots un site laisse entrer', 'Boite a outils -> Lire un robots.txt : chaque adresse testee, et les robots d IA bloques ou non.'],
      ['Essayer une API decrite en OpenAPI', 'Boite a outils -> Explorer une API : chaque operation se prepare en un clic dans « Envoyer une requete ».'],
      ['Voir ce qui a change entre deux chargements', 'Boite a outils -> Comparer deux HAR : apparues, disparues, plus lentes, plus lourdes, nouvelles erreurs.'],
      ['Juger un courriel suspect', 'Boite a outils -> En-tetes d un e-mail : SPF, DKIM, DMARC, parcours et indices d usurpation.'],
      ['Verifier une chaine de certificats', 'Boite a outils -> Chaine de certificats : ordre, signatures, dates et nom, verifies dans le navigateur.'],
      ['Verifier un webhook', 'Boite a outils -> Signature de webhook : GitHub, Stripe, Slack, Shopify… recalcules avec votre secret.'],
      ['Creer une demande de certificat', 'Boite a outils -> Cle et CSR : la cle et la demande creees dans le navigateur, ou un certificat auto-signe.'],
      ['Ecrire les types d une API', 'Boite a outils -> Types depuis JSON : TypeScript, Zod, Go, Python, Rust, Java, C#, Kotlin, Swift, Dart.'],
      ['Securiser les en-tetes de son site', 'Boite a outils -> En-tetes de securite : la configuration nginx, Apache, Caddy, IIS… prete a copier.'],
      ['Faire le bilan complet d un site', 'Boite a outils -> Bilan complet : un domaine, un clic — site, DNS, enregistrement, certificats, robots.txt, CORS, en-tetes.'],
      ['Voir ce qu un site envoie a des tiers', 'Boite a outils -> Confidentialite d un site : traqueurs, cookies tiers, donnees personnelles envoyees.'],
      ['Savoir pourquoi une page est lente', 'Boite a outils -> Performance d une page : la cascade, et ce qu il faut corriger.'],
      ['Verifier une connexion « Se connecter avec… »', 'Boite a outils -> Connexions OAuth : state, PKCE, nonce, signature de l id_token.'],
      ['Gerer les cookies d un site', 'Boite a outils -> Cookies du navigateur : lire, juger, modifier, supprimer, exporter.'],
      ['Etre prevenu quand un site change', 'Boite a outils -> Surveillance : certificat, domaine, DNS, API, avec notification.'],
      ['Tester une API automatiquement', 'Boite a outils -> Envoyer une requete : une verification par ligne, puis « Lancer la collection ».'],
      ['Ne pas savoir quel outil prendre', 'Collez le texte dans la boite a outils : la ligne « Ce texte ressemble a » propose le bon outil.'],
      ['Voir les choses changer en direct', 'Rien a faire : chaque vue suit le trafic d elle-meme — tableau, flux, securite, journaux, synthese, comparaison — sans vous faire perdre votre place.'],
      ['Decoder une valeur inconnue', 'Boite a outils -> Transformer -> « Tout essayer ».'],
      ['Signer un jeton de test', 'Boite a outils -> JWT -> « Fabriquer un jeton signe », avec votre propre cle partagee.'],
      ['Retrouver une fonction', 'Ctrl+K, puis quelques lettres de ce que vous cherchez.'],
      ['Garder une interface simple', 'Reglages -> Interface -> Mode simple : sept vues, l essentiel.']
    ]
  },
  {
    h: 'Prise en main en trois etapes',
    p: ['SWIFT demarre seul et capture en permanence. Il n y a rien a configurer pour commencer.'],
    ul: [
      '1. Naviguez normalement : chaque requete apparait en direct dans la vue Requetes.',
      '2. Cliquez sur une ligne : le panneau du bas montre TOUT ce qui a ete capture, onglet par onglet.',
      '3. Le bandeau de gauche donne acces aux alertes de securite, aux flux, aux journaux et aux reglages.'
    ]
  },
  {
    h: 'Langue et confort',
    p: ['Au premier lancement, SWIFT parle la langue de Firefox : le francais si Firefox est en francais, l anglais sinon. Le bouton FR / EN de l en-tete bascule ensuite toute l interface, l aide, le tutoriel, le clic droit et les fichiers exportes entre le francais et l anglais. Reglages -> Interface propose aussi le mode simple, le theme clair ou sombre, le contraste renforce, la taille du texte et la densite du tableau.'],
    ul: []
  },
  {
    h: 'Les quatre fenetres',
    p: ['La meme interface se presente sous quatre formes. Le bouton d ancrage, en haut de la console, passe de l une a l autre et retient votre choix pour le clic sur l icone.'],
    table: [
      ['Console complete', 'Onglet plein ecran. Alt+Shift+I, ou le bouton « Actions -> Ouvrir dans un onglet ».'],
      ['Fenetre detachee', 'Une fenetre a part : a droite, a gauche, en haut, en bas, au centre, en plein ecran, ou la ou vous la laissez.'],
      ['Panneau lateral', 'Colle a la fenetre du navigateur pendant que vous naviguez. Alt+Shift+S.'],
      ['Fenetre compacte', 'Clic sur l icone de la barre d outils, par defaut. Ctrl+Shift+Y.']
    ]
  },
  {
    h: 'Raccourcis clavier',
    p: ['Les quatre derniers fonctionnent dans tout Firefox. Vous pouvez les changer dans about:addons, depuis la roue dentee, a la gestion des raccourcis des extensions.'],
    raccourcis: true
  },
  {
    h: 'Le tableau des requetes',
    ul: [
      'Colonnes : le bouton « Colonnes » en propose une trentaine. Votre choix est conserve.',
      'Tri : cliquez sur un en-tete de colonne ; un second clic inverse l ordre.',
      'Largeur : tirez le bord droit d un en-tete. Les largeurs sont conservees.',
      'Suivre : le tableau reste colle aux dernieres requetes et se fige des que vous remontez. Ouvrir une requete le suspend le temps de la lire ; refermer le detail le relance.',
      'Selection : Ctrl+clic et Maj+clic. Les exports et la suppression portent alors sur la selection.',
      'Epingler : la colonne etoile marque une ligne pour la retrouver avec le filtre « flag: ».',
      'Aucune limite d affichage : seules les lignes visibles sont dessinees, la liste entiere reste accessible.'
    ]
  },
  {
    h: 'Les vues',
    table: [
      ['Requetes', 'Le flux complet, avec le detail en douze onglets.'],
      ['Securite', 'Toutes les alertes trouvees automatiquement, classees par gravite.'],
      ['Synthese', 'Agregats de la session : statuts, types, domaines les plus lourds et en erreur, requetes les plus lentes, adresses telechargees plusieurs fois, adresses qui annoncent leur retrait, compression possible mesuree, debit dans le temps.'],
      ['Sites et chemins', 'Ce qui existe sur chaque hote visite, reconstruit a partir du trafic observe.'],
      ['Comparaison', 'Deux requetes selectionnees, confrontees ligne a ligne (entetes et corps).'],
      ['Flux temps reel', 'WebSocket et Server-Sent Events, message par message, en direct.'],
      ['Cookies', 'Chaque pose, modification ou suppression de cookie, y compris en JavaScript.'],
      ['Navigation', 'Les huit evenements de navigation de Firefox.'],
      ['Workers et WebRTC', 'Workers, Service Workers, WebRTC, etat des sondes de page.'],
      ['Etat du systeme', 'Etat reel de chaque couche, chiffres du noyau, test de couverture.'],
      ['Journal interne', 'Les erreurs de SWIFT lui-meme et ses commandes, a exporter pour un rapport de bogue.'],
      ['Regles', 'Blocage, redirection, reecriture d entetes et de parametres d URL, reponse simulee (ecrite ou chargee depuis un fichier), debit limite — avec un editeur visuel et des modeles prets a l emploi.'],
      ['Interception', 'Les requetes suspendues avant leur depart, a modifier puis relacher une par une.'],
      ['Boite a outils', 'Cinquante-deux outils en huit familles sur un seul texte de travail : encodages, chiffrement, formats binaires, certificats et leur chaine, empreintes, webhooks, reseau, entetes, descriptions d API, connexions OAuth, cookies du navigateur, courriels, HAR, horodatages, metadonnees d image, reference HTTP, types et configurations a produire — et ce que vous lancez vous-meme : une requete et ses tests, GraphQL, un flux, un WebSocket, une resolution DNS, une question RDAP, une surveillance, et l enquete sur un site — son bilan complet, le verifier, suivre ses redirections, lire ses certificats emis, son CORS, son robots.txt, sa confidentialite, sa performance.'],
      ['Reglages', 'Tout ce qui se configure, avec des profils prets a l emploi.'],
      ['Tutoriel', 'Douze lecons guidees, avec suivi de progression.'],
      ['Aide', 'Ce mode d emploi, hors ligne, qui suit exactement la version installee.']
    ]
  },
  {
    h: 'La boite a outils',
    p: [
      'Un seul texte de travail, cinquante-deux onglets qui le regardent. On colle une valeur une fois — depuis le presse-papiers, depuis le menu contextuel d une ligne, ou depuis un onglet du detail — et chaque outil travaille dessus. Tout se calcule dans la page, sauf deux familles — « Interroger le reseau » (une requete, GraphQL, un flux, un WebSocket, une resolution DNS, une question RDAP) et « Enqueter sur un site » (le verifier, suivre ses redirections, ses certificats emis, son CORS, son robots.txt) — qui n emettent rien sans votre clic. Sous le texte de travail, la ligne « Ce texte ressemble a » propose les outils qui sauront le lire : un clic y mene.'
    ],
    table: [
      ['Transformer', '141 transformations classees en dix-huit familles : base64 et base64 URL, base32, base58, base45, Ascii85, URL, entites HTML, hexadecimal, binaire, octal, echappements Unicode, punycode, adresses neutralisees pour un rapport (defang) et retablies, JSON, YAML dans les deux sens (ancres, alias et fusion « << » compris), CSV, XML, SAML, messages DNS, WebAuthn, gzip et deflate, casse, lignes, echappements de chaine, Protocol Buffers, MessagePack, CBOR, ASN.1. « Tout essayer » applique chaque decodage — sauf DNS et WebAuthn, qui liraient n importe quels octets — et ne garde que les resultats lisibles.'],
      ['Cles et essais', 'XOR avec cle repetee, recherche des 255 cles d un octet, les vingt-cinq decalages de Cesar, Vigenere. Ces chiffres ne protegent rien : ils relisent une valeur volontairement obscurcie.'],
      ['Chaine de certificats', 'Des certificats PEM colles dans n importe quel ordre, remis dans l ordre de la chaine ; chaque signature verifiee avec la cle de l emetteur (RSA, RSA-PSS, ECDSA, Ed25519), les dates, les contraintes d autorite, le nom couvert, l empreinte SHA-256.'],
      ['Signature de webhook', 'Une requete de webhook recue et le secret partage : la signature recalculee et comparee, l horodatage juge — GitHub, GitLab, Stripe, Slack, Shopify, Standard Webhooks, Twilio, Zoom, Paddle, Twitch, HubSpot, Discord, SendGrid et une vingtaine d autres. Ou un corps signe comme le ferait le service, pret a envoyer a son propre point d entree.'],
      ['Cle publique', 'Une cle publique collee sous n importe quelle forme — PEM, certificat, JWK ou jeu de cles, ligne OpenSSH ou fichier authorized_keys entier, DER en base64 — et toutes les autres : PEM, PKCS #1, JWK, ligne OpenSSH, avec son epingle pin-sha256 (RFC 7469), ses empreintes OpenSSH (SHA256 et MD5), son empreinte JWK (RFC 7638) et son identifiant de cle (RFC 5280). Plusieurs cles collees ensemble sont comparees : la meme cle sous deux formes est reconnue.'],
      ['JWT', 'Entete, charge utile, validite, temps restant. La signature se verifie vraiment : HS256 a HS512 avec la cle partagee (texte ou JWK « oct »), RS, PS, ES et EdDSA (Ed25519) avec la cle publique collee en PEM ou en JWK, ou tout le jeu de cles (JWKS) de l emetteur, dont la cle designee par le jeton est choisie. L algorithme se lit a la lettre : « hs256 » n est pas HS256. Sans cle, l ecran le dit, plutot que de laisser croire qu un jeton decode est un jeton valide. Et un jeton de test se fabrique : entete et charge utile ecrits a la main, signes en HS256, HS384 ou HS512 avec votre cle, puis verifies aussitot.'],
      ['Chiffrement', 'AES-GCM, AES-CBC et AES-CTR dans les deux sens, avec vecteur d initialisation et donnees authentifiees ; derivation PBKDF2 et HKDF ; verification d une signature detachee RSA, RSA-PSS, ECDSA ou HMAC. Tout passe par le moteur du navigateur, rien ne sort de la machine.'],
      ['Empreintes', 'MD5, SHA-1 et SHA-2, SHA-3, Keccak et SHAKE, BLAKE2b et BLAKE2s, RIPEMD-160, SM3, MD4 et NTLM, xxHash32 et xxHash64, MurmurHash3, CRC-32 et vingt variantes de CRC nommees, Adler-32, FNV-1a, djb2, somme des octets, et HMAC avec cle.'],
      ['Binaire', 'Protocol Buffers, MessagePack et CBOR lus octet par octet, sans schema ; ASN.1, DER et resume d un certificat X.509 (sujet, emetteur, validite, noms couverts, usages) ; trente-sept jeux de caracteres et reparation du mojibake.'],
      ['Mesures', 'Caracteres, octets, lignes, mots, entropie de Shannon, frequence des caracteres, et reperage des caracteres invisibles qui servent a masquer du contenu.'],
      ['Metadonnees d image', 'Ce qu une image JPEG, PNG ou WebP revele a qui la telecharge : la position GPS de la prise de vue, l auteur, l appareil et son numero de serie, le logiciel, le XMP. Collee en base64, en hexadecimal ou en URI de donnees ; l onglet Reponse d une image capturee le montre aussi.'],
      ['Hexadecimal', 'Vidage classique : decalage, seize octets, colonne lisible.'],
      ['Identifier', 'Ce que la forme du texte laisse deviner : famille d empreinte, signature de fichier dans les premiers octets, alphabet employe. Des candidats, jamais un verdict.'],
      ['Horodatage', 'Quatorze origines possibles (Unix en secondes, millisecondes, microsecondes et nanosecondes, FILETIME Windows, Chrome, HFS, Apple, ticks .NET, serie Excel, jour julien, NTP, GPS, et la date MS-DOS des archives ZIP) et toutes les ecritures d un meme instant. Lit aussi les durees ecrites « 1d12h ».'],
      ['Nombres', 'Un entier reecrit dans toutes les bases, sans perte de chiffre, avec ses proprietes et sa lecture en adresse IPv4 ou en port.'],
      ['Structures', 'Parametres d URL, cookies et entetes reconnus dans le texte colle ; un JSON (lu sans perte), un YAML (manifestes Kubernetes, docker-compose, CI) ou un XML colle s ouvre en arbre.'],
      ['En-tetes d un e-mail', 'Les en-tetes d un message colles : d ou il vient (parcours de serveur en serveur, delais, chiffrement, adresse d origine), ce que disent SPF, DKIM, DMARC et ARC, l alignement des domaines, l avis de l antispam de Microsoft (SCL, SFV, CAT), et les indices d usurpation — nom affiche trompeur, reponse qui part ailleurs, punycode. Rien ne part sur le reseau.'],
      ['Entetes', 'Trente-quatre entetes decoupes en detail : Set-Cookie et ses attributs, politique de securite, HSTS, Cache-Control, Accept pondere, Authorization, User-Agent (navigateur, moteur, systeme). Chaque manque reel est signale — un attribut absent, une directive qui annule la protection.'],
      ['Chercher', 'Vingt motifs tout prets (courriel, adresse, empreinte, jeton, cle privee), chemins dans un JSON, selecteurs CSS et XPath dans du HTML, et la cle de Luhn.'],
      ['Expression reguliere', 'Correspondances, groupes captures, position, et remplacement applique.'],
      ['Comparer deux HAR', 'Deux enregistrements HAR face a face — avant et apres un deploiement : requetes apparues ou disparues, statuts changes, plus lentes, plus lourdes, nouvelles erreurs, totaux par hote et par type ; un HAR seul donne son bilan. Les parametres qui changent a chaque chargement sont ignores.'],
      ['Comparer', 'Le texte de travail confronte a un autre, sans limite de taille : lignes ajoutees, retirees, communes, la plus courte liste de changements (sur d immenses textes tres differents, une liste exacte qui le dit si elle n est pas la plus courte), premiere difference au caractere pres, comparaison mot a mot, et un format unifie que patch et git apply savent appliquer.'],
      ['JSON Patch', 'Applique au texte de travail un JSON Patch (RFC 6902), en entier ou pas du tout, ou un merge patch (RFC 7396) ; ou produit celui qui mene a un second document. Sans perte : un grand entier garde ses chiffres, et un pointeur qui designe une cle ecrite deux fois echoue, comme le veut RFC 6901.'],
      ['URL', 'Chaque partie d une URL, le service connu derriere le port, et l avertissement quand un domaine punycode ressemble a un autre.'],
      ['Adresse IP', 'Calcul complet d un sous-reseau IPv4 ou IPv6 : masque, joker, reseau, diffusion, plage utilisable, nom inverse, categorie (RFC 1918, 6598, 4193...) et test d appartenance a un prefixe. Plus le decoupage en sous-reseaux, le resume d une liste de prefixes, la conversion d une plage en prefixes et l enumeration des adresses.'],
      ['Explorer une API', 'Une description OpenAPI 3 ou Swagger 2, en JSON ou en YAML, collee ou recuperee — ou cherchee aux emplacements habituels d un site : chaque operation avec ses parametres, un corps d exemple ecrit d apres le schema, ses reponses et son authentification ; un clic la prepare dans « Envoyer une requete », les secrets en {{variables}}. Puis le controle de la description. Et « Creer les simulations » : une regle par operation, qui repond l exemple de la description.'],
      ['Lire une reponse', 'Une reponse collee — la sortie de curl -I, -i, -iL ou -v, un bloc copie ailleurs — lue comme une reponse capturee : protections, fraicheur HTTP, CSP (celle d une balise meta du corps colle aussi), CORS, signaux du serveur, collecte de rapports, jetons. De plusieurs reponses, la derniere est lue ; une ligne qui n est pas un en-tete est montree. Juger un site sans l avoir capture.'],
      ['Verifier un site', 'Un nom de domaine, un clic : la session TLS et le certificat (validite, noms couverts, transparence), le passage de http a https, les protections de la page, les cookies poses a la premiere visite, HTTP/3, le logiciel annonce et security.txt — trois requetes sans vos cookies, lues dans la capture. Demande l autorisation du rejeu.'],
      ['Envoyer une requete', 'Une requete composee de zero, ou reprise d une commande cURL ou d une requete HTTP brute, envoyee depuis le navigateur avec l en-tete X-Swift-Replay : la reponse s affiche, la requete apparait dans le tableau. Des variables {{nom}} remplacees a l envoi, des requetes enregistrees sous un nom, une collection qui s exporte et s importe — Postman compris. Des tests sous chaque requete, une ligne chacun (status == 200, json $.id exists, time < 800), et set jeton = json $.access_token pour garder une valeur : « Lancer la collection » envoie tout dans l ordre et rend un rapport, en Markdown ou en JUnit XML. Demande l autorisation du rejeu.'],
      ['Client GraphQL', 'Une requete GraphQL et ses variables, envoyees par le rejeu : les donnees, et les erreurs que le statut 200 cache. L introspection lit le schema du serveur ; chaque point d entree devient une requete prete a envoyer. Demande l autorisation du rejeu.'],
      ['Flux HTTP (SSE)', 'Une reponse diffusee, lue en direct : Server-Sent Events, lignes JSON ou texte, en GET ou en POST avec en-tetes et corps — comme les API qui repondent mot a mot. Le flux survit a un changement d outil. Demande l autorisation du rejeu.'],
      ['Client WebSocket', 'Une connexion ouverte vers l adresse de votre choix : messages envoyes en texte ou en octets hexadecimaux, messages recus en direct, les plus recents en haut, et la fermeture avec le sens de son code. Demande l autorisation du rejeu.'],
      ['Resolution DNS', 'Un nom demande au resolveur de Firefox — DNS sur HTTPS s il est actif : adresses et leur categorie, nom canonique, duree mesuree, cache ignore ou non, IPv4 ou IPv6 seulement. Ou, par DNS sur HTTPS aupres du resolveur choisi, tous les types — MX, TXT, CAA, HTTPS, SOA, DNSSEC — lus en clair (SPF, DMARC, MTA-STS…), le bilan d un domaine en douze questions, le SPF deplie include par include (la limite des dix recherches comptee) et les cles DKIM des selecteurs courants.'],
      ['Whois (RDAP)', 'Qui a enregistre un domaine et quand il expire, son bureau d enregistrement, ses statuts expliques, ses serveurs de noms, DNSSEC, le contact abus ; a qui appartient une adresse IP ou un systeme autonome — aupres du registre que designe l IANA. Demande l autorisation du rejeu.'],
      ['Suivre les redirections', 'Un lien enveloppe — Microsoft Safe Links, Proofpoint, Google, Facebook, LinkedIn, Bing, Sophos, Cisco… — lu sans cliquer, nettoye de son pistage (utm_*, fbclid, gclid), puis suivi en direct, saut par saut, sans vos cookies ; une redirection cachee dans la page (meta refresh, script) est signalee. Demande l autorisation du rejeu pour le suivi en direct.'],
      ['Certificats emis', 'Les certificats emis pour un domaine d apres les journaux Certificate Transparency (crt.sh ou Cert Spotter) : autorites, dates, revocations, et tous les noms vus — des sous-domaines jamais publies. Demande l autorisation du rejeu.'],
      ['Tester le CORS', 'Ce que ferait le navigateur pour une page d une autre origine, pas a pas selon la specification Fetch : faut-il une requete preliminaire et pourquoi, l autorise-t-elle, la page lit-elle la reponse et quels en-tetes ; ce qu il faut ajouter au serveur ; une origine quelconque ou « null » acceptee. La sonde en direct pose Origin comme le navigateur. Demande l autorisation du rejeu.'],
      ['Lire un robots.txt', 'RFC 9309 appliquee : pour chaque robot et chaque adresse, la visite est-elle permise, et par quelle ligne ; ce que le site permet aux robots d IA (GPTBot, ClaudeBot, Google-Extended, CCBot…) et aux moteurs ; un robots.txt qui ferme la porte aux IA, pret a copier. Colle, ou lu sur le site.'],
      ['Reference', 'Hors ligne, des tables completes : codes de statut, methodes, en-tetes (tout le registre permanent de l IANA), types de media, ports, suites TLS, alertes TLS, fermetures WebSocket, erreurs HTTP/2, HTTP/3 et QUIC, types et codes de reponse DNS, erreurs reseau de Firefox, et relations de liens (registre IANA). « Tout » cherche dans toutes a la fois, sur le nom comme sur la description ; Ctrl+K aussi.'],
      ['Bilan complet', 'Un domaine, un clic : la verification du site, le DNS en douze questions, l enregistrement (expiration, verrou de transfert, DNSSEC), les certificats emis rapproches de la politique CAA, le robots.txt, le CORS essaye avec une origine quelconque et avec « null », les en-tetes de securite. Le bilan se garde, dit ce qui a change depuis le precedent, se copie en Markdown et s enregistre en page HTML. Demande l autorisation du rejeu.'],
      ['Confidentialite d un site', 'D apres la capture, sans rien envoyer : les tiers que contactent les pages d un site, la categorie que leur donne la protection contre le pistage de Firefox, les cookies qu ils posent, et ce qu ils apprennent — adresse de courriel en clair ou hachee, telephone, adresse de la page visitee, identifiants de visiteur, mesures d ecran, indices client.'],
      ['Performance d une page', 'D apres la capture : la cascade de chargement, le poids par type, le premier octet, la part des tiers, et ce qui ralentit — compression absente, cache court, ressources bloquantes, images et scripts lourds, HTTP/1.1, redirections, erreurs, polices, doublons —, avec ce qu il faut faire.'],
      ['Connexions OAuth', 'Les connexions OAuth 2.0 et OpenID Connect de la capture ou d un HAR, reconstruites : le state rendu, le code_verifier recalcule, le nonce, l audience, l emetteur et la signature de l id_token verifiee avec le jeu de cles capture, le cache de la reponse de jeton, un secret envoye par le navigateur, un jeton dans une adresse.'],
      ['Cookies du navigateur', 'Les cookies que Firefox garde pour un domaine, partitions comprises, juges un a un ; valeurs masquees jusqu a ce que vous les demandiez ; modification, suppression, export en JSON ou en cookies.txt.'],
      ['Surveillance', 'Des sites, domaines, enregistrements DNS et adresses d API revus de toutes les 15 minutes a tous les jours : ce qui change et ce qui franchit un seuil va dans l historique et, si vous le permettez, en notification. Ce sont les seules requetes envoyees sans clic, celles que vous programmez. Demande l autorisation du rejeu.'],
      ['Generer', 'UUID v3, v4, v5 et v7, ULID, NanoID, suites aleatoires, paires PKCE d OAuth (RFC 7636), mots de passe avec leur entropie reelle, adresse materielle, adresse privee, port dynamique, et seize valeurs limites qui font tomber les validateurs mal ecrits.'],
      ['Importer une requete', 'Une commande cURL ou une requete HTTP brute devient une ligne du tableau, a l etat « pending ». Elle n est pas emise : l onglet « Rejouer » de son detail s en charge si vous le demandez.'],
      ['Types depuis JSON', 'Une reponse d API, ou plusieurs exemples, donne ses types prets a coller : TypeScript, Zod, Go, Python (Pydantic), Rust (serde), Java, C#, Kotlin, Swift, Dart, ou un schema JSON. Un champ absent d un exemple devient facultatif, un champ parfois null nullable ; un entier trop grand est signale.'],
      ['En-tetes de securite', 'HSTS, CSP (stricte a nonce, « self » ou la votre), cadres, nosniff, Referrer-Policy, Permissions-Policy, COOP, COEP, CORP : quelques choix, puis la configuration pour nginx, Apache, Caddy, IIS, HAProxy, Traefik, Express, Next.js, Netlify, Vercel, Firebase, PHP ou ASP.NET Core. Des en-tetes colles sont compares a la recommandation.'],
      ['Cle et CSR', 'Une paire de cles (RSA, ECDSA, Ed25519) creee dans le navigateur, une demande de certificat PKCS #10 avec ses noms alternatifs, ou un certificat auto-signe pour un serveur de test ; une demande collee est lue et sa signature verifiee. La cle privee ne quitte jamais la page.']
    ]
  },
  {
    h: 'Ce qui est capture',
    p: ['Plusieurs couches observent le trafic en parallele, puis un correlateur les fusionne.'],
    table: [
      ['webRequest', 'Les 9 evenements du cycle de vie reseau, sur toutes les URL.'],
      ['StreamFilter', 'Le corps integral des reponses. Le flux est reecrit a l identique vers la page : la capture ne peut pas casser un site.'],
      ['Sondes de page', 'fetch, XHR, sendBeacon, trames WebSocket, messages SSE, piles JavaScript, Service Workers, WebRTC.'],
      ['PerformanceObserver', 'Chronometrage precis, protocole reel, tailles, Server-Timing. Voit meme le cache memoire.'],
      ['TLS et DNS', 'Version, suite, chaine de certificats complete ; nom canonique et adresses.'],
      ['Proxy', 'Decision de routage. Facultatif, desactive par defaut.'],
      ['Classement Firefox', 'Le verdict de la protection contre le pistage du navigateur lui-meme, distinct de notre propre liste.'],
      ['Cookies JavaScript', 'L ecriture de document.cookie, avec la pile d appel qui l a provoquee.'],
      ['WebTransport', 'Sessions HTTP/3, si l API existe dans ce Firefox.'],
      ['Perception de page', 'Premier affichage, plus grand element affiche, decalages de mise en page, taches longues.']
    ]
  },
  {
    h: 'Ce qui est lu dans le trafic',
    p: ['Certains echanges ne disent rien a qui ne regarde que l URL et le statut. Le detail d une requete les ouvre.'],
    table: [
      ['GraphQL', 'L operation executee (colonne GraphQL, recherche gql:), les variables, les lots, la requete persistee d Apollo dont le SHA-256 est recalcule, et le vrai verdict de la reponse : complete, partielle, erreur d execution ou erreur de requete.'],
      ['Rapports du navigateur', 'Violations de CSP, erreurs reseau (NEL), API depreciees, interventions : les POST que le navigateur envoie de lui-meme, lus champ par champ (tag:rapport-navigateur), et les en-tetes Reporting-Endpoints, Report-To et NEL qui les demandent.'],
      ['JSON-RPC et SOAP', 'La methode ou l operation a cote du chemin (recherche rpc:), les parametres, les resultats, les erreurs avec le sens de leur code, la faute SOAP — et l accord du statut HTTP avec le corps.'],
      ['gRPC-Web', 'Les cadres, le protobuf qu ils portent, et le grpc-status des trailers : lui seul dit si l appel a reussi.'],
      ['Problemes HTTP', 'Une erreur decrite en application/problem+json (RFC 9457) : type, titre, detail, et le membre status confronte au statut reellement servi.'],
      ['Controles du corps', 'Un corps annonce JSON qui est une page HTML, une image annoncee PNG qui est un JPEG ; et, pour un texte servi sans compression, ce que gzip en aurait fait, mesure sur les octets recus.'],
      ['security.txt', 'Le fichier ou un site dit comment lui signaler une faille (RFC 9116) : contacts, expiration, politique, signature, et ce qui manque (tag:security-txt).'],
      ['Verdict', 'En tete de l onglet Resume, ce qui s est passe en une phrase — reussie, refusee, bloquee par une regle, 200 cachant une erreur GraphQL — et le bouton qui ouvre l onglet du detail.'],
      ['Provenance', 'Ce que Firefox dit de l origine d une requete (Sec-Fetch-*) : meme site ou autre site, navigation ou appel, declenchee ou non par l utilisateur.'],
      ['Clear-Site-Data', 'Ce qu une reponse fait effacer au navigateur : cache, cookies, stockage, pages ouvertes.'],
      ['Cartes de source', 'L adresse de la carte qui relie un script minifie a son code d origine (tag:source-map).'],
      ['Signaux du serveur', 'Ce que les en-tetes annoncent : la depreciation et la date de fin d une adresse (RFC 9745, RFC 8594, tag:deprecie), le quota restant et quand reessayer (RateLimit, Retry-After, tag:quota), les liens a suivre ou a precharger (Link, avec le registre IANA), les services alternatifs comme HTTP/3 (Alt-Svc), les caches traverses (Cache-Status, CDN-Cache-Control), les intermediaires traverses et celui qui a produit une erreur 502 ou 504 (Proxy-Status, avec le registre IANA des types d erreur) et la priorite demandee (Priority).'],
      ['Signatures et cles d acces', 'Signatures de messages HTTP (RFC 9421) reconstruites et verifiees, inscriptions et connexions WebAuthn, DNS par HTTPS.'],
      ['Securite', 'OAuth 2.0 et OpenID Connect, SAML, empreintes de contenu, protections de la reponse, CSP deduite des chargements reels.'],
      ['Jetons et cles', 'Chaque jeton JWT de la requete (entete, cookie, adresse, corps), date par rapport a la capture, et sa signature verifiee avec la cle que son emetteur publie, quand la capture contient son jeu de cles. Un jeu de cles recu (RFC 7517) est lu cle par cle — une cle privee publiee est signalee — et un document de decouverte OAuth ou OpenID Connect est controle : son emetteur doit etre celui que designe son adresse.'],
      ['Images', 'Ce qu une image capturee revele a qui la telecharge — la position GPS de la prise de vue, l auteur, l appareil et son numero de serie, le logiciel — lu dans ses blocs EXIF, XMP et texte PNG, dans l onglet Reponse.'],
      ['Navigateur', 'Ce que le User-Agent et les indices clients (Sec-CH-UA) annoncent : navigateur, moteur, systeme, mobile, client automatique — et ce que la chaine ne dit plus : Windows 11 s annonce « Windows NT 10.0 », macOS reste fige a 10.15. Dans l onglet En-tetes.']
    ]
  },
  {
    h: 'Pourquoi il n y a jamais de doublon',
    p: [
      'Trois couches peuvent voir la meme requete : webRequest, les sondes de page et PerformanceObserver. Sans correlation, une ligne apparaitrait par couche.',
      'webRequest fait autorite : son requestId est unique, redirections comprises. Une observation venue ' +
      'd une autre couche ne rejoint une ligne que si cette couche n y a pas deja contribue. Une observation ' +
      'qui ne trouve pas sa place devient sa propre ligne : rien n est jamais perdu.',
      'La colonne Couches montre qui a alimente chaque ligne : WR webRequest, JS sondes de page, PF performance, TLS, PX proxy.'
    ]
  },
  {
    h: 'Analyse automatique : uniquement des failles demontrables',
    p: ['Chaque requete terminee est auditee sans aucune action de votre part. Une seule regle gouverne cette liste : une alerte ne sort que si elle est DEMONTRABLE a partir de ce qui a ete capture, et si elle correspond a une faille reellement exploitable. Chaque alerte affiche sa preuve — le fait observe qui la justifie.'],
    ul: [
      'Secret expose : 61 formats proprietaires (AWS, GitHub, GitLab, Stripe, Slack, npm, Datadog, cles privees PEM...). Ces formats ne se confondent avec rien.',
      'Identifiants ecrits dans l URL, ou jeton passe en query string : la valeur finit dans les journaux, l historique et l entete Referer.',
      'Jeton JWT signe avec « alg: none » : sa charge utile se modifie sans cle.',
      'Envoi en clair : http avec un cookie, un entete Authorization ou un corps — donc interceptable et modifiable.',
      'Contenu mixte, certificat non fiable, domaine non concordant, certificat expire, TLS 1.0 ou 1.1, suite de chiffrement cassee.',
      'CORS exploitable : origine renvoyee en miroir, ou « null », avec Allow-Credentials — n importe quel site lit alors la reponse authentifiee.',
      'Cookies : pose en clair sans Secure, prefixe __Host- ou __Secure- non respecte, SameSite=None sans Secure — cas ou le navigateur rejette le cookie.',
      'Vos propres motifs : Reglages -> Analyse -> Motifs de secret personnels.'
    ]
  },
  {
    h: 'Exports',
    table: [
      ['HAR 1.2', 'Relu par les outils de developpement de Firefox, Charles, Fiddler, Postman. Enrichi des couches, du TLS, des piles et des alertes.'],
      ['HAR masque', 'Le meme HAR, partageable : les entetes, parametres et valeurs qui portent un secret perdent leur valeur, et le fichier dit combien.'],
      ['JSON', 'Enregistrements complets et statistiques du noyau.'],
      ['CSV', 'Tableau pour analyse externe, en UTF-8 avec BOM.'],
      ['Markdown', 'Rapport d alertes classe par gravite.'],
      ['Script cURL', 'Toutes les requetes filtrees, pretes a rejouer en ligne de commande.'],
      ['Collection Postman', 'Format v2.1, groupee par domaine, avec les reponses reellement observees.'],
      ['OpenAPI 3.1', 'Les appels d API decrits : operations, parametres de chemin, schemas des corps envoyes et recus, statuts, authentification. Une origine par document, seulement ce qui a ete observe, sans aucune valeur capturee.'],
      ['Liste d URL', 'Un fichier texte, une URL par ligne.'],
      ['Import HAR', 'Relire ici une capture faite ailleurs. Un HAR exporte par SWIFT est restaure a l identique.']
    ],
    p: ['Par requete, le menu « Copier » produit cURL, wget, HTTPie, fetch, Node, Python, PowerShell, la requete ou la reponse HTTP brute, une fiche Markdown ou l enregistrement JSON complet.']
  },
  {
    h: 'Modifier le trafic : regles et rejeu',
    p: [
      'Par defaut, SWIFT observe sans jamais rien modifier ni emettre.',
      'La vue Regles permet de bloquer, de rediriger (avec groupes captures $1..$9), de forcer le HTTPS, ' +
      'de reecrire des entetes, et de simuler une reponse. Lors d une simulation, le corps reel du serveur ' +
      'reste enregistre : la page recoit le contenu simule, vous voyez les deux. Le code de statut d origine ' +
      'est conserve, Firefox ne permettant pas de le reecrire depuis une extension.',
      'Elle ajoute, remplace ou retire aussi des parametres d URL (les autres gardent leur ecriture exacte), ' +
      'charge une reponse simulee depuis un fichier, image comprise, et limite le debit d une reponse : la page ' +
      'la recoit au rythme choisi, comme sur un reseau lent. Les modeles reprennent les outils « No Caching », ' +
      '« Block Cookies » et « Throttle » de Charles tels que sa documentation les decrit, et visent example.com, ' +
      'le domaine reserve aux exemples : il suffit de le remplacer par le votre.',
      'Plusieurs regles d entetes ou de parametres d URL qui visent la meme requete s appliquent toutes, dans ' +
      'l ordre ; pour bloquer, rediriger ou forcer le HTTPS, la premiere decide.',
      'L onglet Rejouer, dans le detail d une requete, renvoie une requete modifiable. Regles et rejeu sont ' +
      'desactives par defaut et demandent une confirmation explicite. A n utiliser que sur des cibles dont ' +
      'vous avez la responsabilite.'
    ]
  },
  {
    h: 'Limites reelles',
    p: ['Aucune extension Firefox ne peut les depasser. Rien n est contourne ici.'],
    ul: [
      'Pages privilegiees : about:config, about:addons, Nouvel onglet, pages d erreur. Toute extension y est interdite.',
      'Domaines reserves par Mozilla : accounts.firefox.com, addons.mozilla.org.',
      'Trafic hors Firefox : SWIFT observe le navigateur, pas le systeme.',
      'Requetes emises depuis un Worker : capturees, mais sans pile JavaScript.',
      'Flux de donnees WebRTC : la signalisation et les candidats sont journalises, pas le contenu des flux.',
      'Corps compresses : Firefox les decode (gzip, deflate, Brotli, zstd) avant toute extension, et le flux compresse lui-meme n est pas vu. Un corps qui arrive encore compresse est decompresse ici s il est en gzip ou deflate.'
    ]
  },
  {
    h: 'Securite de l extension',
    ul: [
      'Aucune sortie reseau, sauf des actions volontaires, toujours sur un clic : le test de couverture (vers l origine de l onglet actif), le rejeu et l envoi de requetes, et dans la boite a outils la verification d un site, les clients GraphQL, de flux et WebSocket, la resolution DNS (par Firefox ou par le resolveur DNS sur HTTPS choisi) et les questions RDAP.',
      'Aucun innerHTML sur des donnees capturees : un site observe ne peut rien injecter dans cette interface.',
      'Aucun eval, aucune chaine executee. CSP stricte sur les pages de l extension.',
      'Jeton aleatoire par document entre la page et l extension ; les commandes d interface exigent un expediteur interne.',
      'Moindre privilege : les permissions proxy et notifications sont facultatives et demandees au moment de leur activation.'
    ]
  },
  {
    h: 'Memoire et performances',
    p: [
      'Toutes les limites valent 0 = illimite par defaut. Sans plafond, tout reste en memoire vive : sur une ' +
      'session longue avec des flux volumineux, la consommation peut atteindre plusieurs gigaoctets.',
      'Le profil « Equilibre » des reglages pose des plafonds raisonnables en un clic.'
    ]
  }
];

export function render() {
  const pane = clear($('#view-help'));
  const box = el('div', { class: 'pane narrow help' });
  pane.appendChild(box);

  box.appendChild(el('h2', { text: lang() === 'en' ? 'SWIFT — user manual' : 'SWIFT — mode d emploi' }));
  box.appendChild(el('p', { text: lang() === 'en'
    ? 'Network supervision station for Firefox, created by D4RK. This page holds everything you need to know: it works offline and always matches the installed version.'
    : 'Poste de supervision reseau pour Firefox, cree par D4RK. Cette page contient tout ce qu il faut savoir : elle fonctionne hors ligne et suit exactement la version installee.' }));

  /* Deux portes d entree avant la reference : la visite montre ou se trouve
     chaque chose, le tutoriel apprend a s en servir. */
  box.appendChild(el('div', { class: 'actions' }, [
    button('Visite guidee de l interface', () => visite.demarrer(), { class: 'accent' }),
    button('Ouvrir le tutoriel', () => go('tutorial'))
  ]));

  const sections = lang() === 'en' ? SECTIONS_EN : SECTIONS;
  const titreSyntaxe = lang() === 'en' ? 'Search syntax' : 'Syntaxe de recherche';
  const titreInstallation = lang() === 'en' ? 'Permanent installation' : 'Installation permanente';

  /* Le sommaire : une page de vingt sections ne se parcourt pas a la molette
     quand on cherche une seule reponse. */
  const sommaire = el('nav', { class: 'help-toc', 'aria-label': t('Sommaire de l aide') });
  sections.forEach((section, i) => sommaire.appendChild(lienSommaire(section.h, 'aide-' + i)));
  sommaire.appendChild(lienSommaire(titreSyntaxe, 'aide-syntaxe'));
  sommaire.appendChild(lienSommaire(titreInstallation, 'aide-installation'));
  box.appendChild(sommaire);

  sections.forEach((section, i) => {
    box.appendChild(el('h2', { id: 'aide-' + i, text: section.h }));
    for (const p of section.p || []) box.appendChild(richText('p', p));
    if (section.ul) {
      const ul = el('ul');
      for (const li of section.ul) ul.appendChild(richText('li', li));
      box.appendChild(ul);
    }
    if (section.table) box.appendChild(table(['', ''], section.table));
    /* Les raccourcis viennent de la liste que lit aussi la fenetre « ? ». */
    if (section.raccourcis) box.appendChild(table(['', ''], RACCOURCIS.map(([k, d]) => [t(k), t(d)])));
  });

  /* Syntaxe de recherche : construite depuis le code, donc toujours exacte. */
  box.appendChild(el('h2', { id: 'aide-syntaxe', text: titreSyntaxe }));
  box.appendChild(el('p', { text: t(
    'Ecrivez du texte libre, ou combinez les criteres ci-dessous. Prefixez par un tiret pour exclure : « -image ». Encadrez de guillemets pour chercher une expression avec des espaces. Une expression reguliere s ecrit entre deux barres obliques : /\\/api\\/v[0-9]+\\//.') }));
  box.appendChild(table(lang() === 'en' ? ['Criterion', 'Meaning'] : ['Critere', 'Signification'],
    /* Le tableau se construit ici pour les deux langues : la description de
       chaque critere vient des donnees, donc elle passe par le dictionnaire,
       et le suffixe des comparaisons par un gabarit plutot qu une addition. */
    fieldHelp().map(f => [
      f.name + ':' + (f.kind === 'num' ? '>100' : f.kind === 'bool' ? t('oui') : t('valeur')),
      f.alias
        ? tp('meme critere que {champ} — le nom que lui donne le moniteur reseau de Firefox', { champ: f.alias + ':' })
        : f.kind === 'num' ? tp('{aide}  (comparaisons > >= < <= =)', { aide: t(f.help) }) : t(f.help)
    ])));
  box.appendChild(el('p', { text: t(
    'La case « corps » a cote de la recherche delegue le travail au noyau : il cherche aussi dans les corps, les entetes, les trames WebSocket, les messages SSE et les piles JavaScript. Les corps ne transitent jamais en masse vers l interface, seuls les identifiants correspondants reviennent.') }));

  box.appendChild(el('h2', { id: 'aide-installation', text: titreInstallation }));
  box.appendChild(el('p', { text: t(
    'Un chargement temporaire (about:debugging) disparait a la fermeture de Firefox. Pour une installation durable il faut un paquet .xpi signe par Mozilla, ou Firefox Developer Edition / Nightly avec xpinstall.signatures.required = false dans about:config.') }));

  const about = el('p', { class: 'note' });
  box.appendChild(about);
  cmd('about', {}).then(res => {
    if (res && !res.error) {
      about.textContent = tp('Version {v} — {auteur} — console : {url}',
        { v: res.version, auteur: res.author, url: res.consoleUrl });
    }
  });

  /* button() traduit son libelle ; un <button> ecrit a la main, non. */
  box.appendChild(el('div', { class: 'actions' }, [
    button('Copier l adresse de cette console', () => {
      navigator.clipboard.writeText(location.href)
        .then(() => toast(t('Adresse de la console copiee')), () => {});
    })
  ]));
}

/* Une entree du sommaire : elle amene le titre de sa section en haut du cadre. */
function lienSommaire(titre, cible) {
  const lien = el('button', { class: 'chip', type: 'button' }, titre);
  lien.addEventListener('click', () => {
    const titreSection = document.getElementById(cible);
    if (titreSection && typeof titreSection.scrollIntoView === 'function') titreSection.scrollIntoView({ block: 'start' });
  });
  return lien;
}

function table(head, rows) {
  const hote = el('table');
  if (head && head.some(Boolean)) {
    const tr = el('tr');
    for (const h of head) tr.appendChild(el('th', { text: h }));
    hote.appendChild(tr);
  }
  for (const row of rows) {
    const tr = el('tr');
    for (const cell of row) tr.appendChild(el('td', { text: cell }));
    hote.appendChild(tr);
  }
  return hote;
}
