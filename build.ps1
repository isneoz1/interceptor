# Fabrication du paquet SWIFT - cree par D4RK
#   .\build.ps1            -> dist/swift-<version>.xpi
#   .\build.ps1 -Verify    -> verifie seulement, ne construit pas

param([switch]$Verify)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

$manifest = Get-Content 'manifest.json' -Raw | ConvertFrom-Json
$version  = $manifest.version
Write-Host "SWIFT $version - by D4RK" -ForegroundColor DarkYellow

# --- Verification d integrite -------------------------------------------------
$required = @(
  'manifest.json',
  'background/background.html',
  'background/background.js',
  'background/api/rpc.js',
  'background/api/status.js',
  'background/api/files.js',
  'background/api/tooling.js',
  'background/api/replay.js',
  'background/api/surface.js',
  'background/core/config.js',
  'background/core/store.js',
  'background/core/dedup.js',
  'background/core/analyzer.js',
  'background/core/analyzer-regles.js',
  'background/core/secrets.js',
  'background/core/debug.js',
  'background/core/persist.js',
  'background/capture/webrequest.js',
  'background/capture/streamfilter.js',
  'background/capture/debit.js',
  'background/capture/bodies.js',
  'background/capture/security.js',
  'background/capture/dnsinfo.js',
  'background/capture/navigation.js',
  'background/capture/cookies.js',
  'background/capture/proxy.js',
  'background/capture/probe.js',
  'background/ingest/page.js',
  'background/ingest/promote.js',
  'background/ingest/har.js',
  'background/ingest/curl.js',
  'background/rules/engine.js',
  'background/rules/intercept.js',
  'background/export/har.js',
  'background/export/report.js',
  'background/export/codegen.js',
  'background/export/codegen-util.js',
  'background/export/codegen-clients.js',
  'background/export/postman.js',
  'background/export/save.js',
  'background/lib/util.js',
  'background/lib/emitter.js',
  'content/bridge.js',
  'content/hooks.js',
  'ui/theme.css',
  'ui/app.js',
  'ui/console.html',
  'ui/console.css',
  'ui/console.js',
  'ui/popup.html',
  'ui/popup.css',
  'ui/popup.js',
  'ui/lib/dom.js',
  'ui/lib/format.js',
  'ui/lib/filters.js',
  'ui/lib/columns.js',
  'ui/lib/i18n.js',
  'ui/lib/dict-en.js',
  'ui/lib/dict-en-menus.js',
  'ui/lib/dict-en-tools.js',
  'ui/lib/codecs.js',
  'ui/lib/bytes.js',
  'ui/lib/codecs-bases.js',
  'ui/lib/codecs-text.js',
  'ui/lib/codecs-format.js',
  'ui/lib/codecs-web.js',
  'ui/lib/catalogue.js',
  'ui/lib/hashes.js',
  'ui/lib/hashes-plus.js',
  'ui/lib/sha3.js',
  'ui/lib/blake2.js',
  'ui/lib/sommes.js',
  'ui/lib/empreintes-tout.js',
  'ui/lib/otp.js',
  'ui/lib/obfuscation.js',
  'ui/lib/obfuscation-lire.js',
  'ui/lib/jwt.js',
  'ui/lib/crypto-outils.js',
  'ui/lib/binaires.js',
  'ui/lib/asn1.js',
  'ui/lib/minutage.js',
  'ui/lib/redessin.js',
  'ui/lib/protections.js',
  'ui/lib/csp-observee.js',
  'ui/lib/oauth.js',
  'ui/lib/saml.js',
  'ui/lib/dict-en-securite.js',
  'ui/console/securite-detail.js',
  'ui/lib/signatures-http.js',
  'ui/lib/webauthn.js',
  'ui/lib/dns-message.js',
  'ui/lib/cles-publiques.js',
  'ui/lib/dict-en-preuves.js',
  'ui/lib/dict-en-morceaux.js',
  'ui/console/preuves-detail.js',
  'ui/lib/dict-en-erreurs.js',
  'background/core/webauthn-liens.js',
  'background/core/analyzer-faits.js',
  'background/capture/empreintes.js',
  'ui/lib/mqtt.js',
  'ui/lib/sous-protocoles.js',
  'ui/lib/sous-protocoles-plus.js',
  'ui/lib/dict-en-lecture.js',
  'ui/console/certificat.js',
  'ui/lib/charsets.js',
  'ui/lib/entetes-analyse.js',
  'ui/lib/net-plus.js',
  'ui/lib/ref-reseau.js',
  'ui/lib/diff.js',
  'ui/lib/motifs.js',
  'ui/lib/entites-html.js',
  'ui/lib/dict-en-panneaux2.js',
  'ui/lib/dict-en-reseau.js',
  'ui/lib/dict-en-console.js',
  'ui/lib/dict-en-alertes.js',
  'ui/lib/dict-en-code.js',
  'ui/console/dock.js',
  'ui/console/tools-code.js',
  'ui/console/tools-otp.js',
  'ui/console/tools-crypto.js',
  'ui/console/tools-binaire.js',
  'ui/console/tools-entetes.js',
  'ui/console/tools-diff.js',
  'ui/console/tools-chercher.js',
  'ui/lib/net.js',
  'ui/lib/temps.js',
  'ui/lib/generateurs.js',
  'ui/lib/ref-http.js',
  'ui/lib/ref-entetes.js',
  'ui/lib/ref-mime.js',
  'ui/lib/ref-ports.js',
  'ui/lib/dict-en-outils.js',
  'ui/lib/dict-en-panneaux.js',
  'ui/lib/dict-en-ref-http.js',
  'ui/lib/dict-en-ref-entetes.js',
  'ui/lib/dict-en-ref-reseau.js',
  'ui/console/tools-temps.js',
  'ui/console/tools-generer.js',
  'ui/console/tools-import.js',
  'ui/console/tools-reseau.js',
  'ui/console/tools-reference.js',
  'ui/console/tools-chiffres.js',
  'ui/lib/inspect.js',
  'ui/console/requests.js',
  'ui/console/detail.js',
  'ui/console/detail-parts.js',
  'ui/console/detail-more.js',
  'ui/console/rowmenu.js',
  'ui/console/rowsize.js',
  'ui/console/raccourcis.js',
  'ui/console/signaux-detail.js',
  'ui/lib/date-http.js',
  'ui/lib/cycle-vie.js',
  'ui/lib/limites-debit.js',
  'ui/lib/liens-http.js',
  'ui/lib/ref-liens.js',
  'ui/lib/alt-svc.js',
  'ui/lib/cache-status.js',
  'ui/lib/priorite-http.js',
  'ui/lib/dict-en-signaux.js',
  'ui/lib/dict-en-ref-liens.js',
  'ui/lib/json-exact.js',
  'ui/lib/arbre-json.js',
  'ui/lib/texte-long.js',
  'ui/lib/proxy-status.js',
  'ui/lib/ref-proxy-status.js',
  'ui/lib/dict-en-ref-proxy.js',
  'ui/lib/json-patch.js',
  'ui/lib/dict-en-patch.js',
  'ui/console/patch-detail.js',
  'ui/console/tools-patch.js',
  'ui/lib/appui.js',
  'ui/lib/jwks.js',
  'ui/lib/decouverte.js',
  'ui/lib/dict-en-jose.js',
  'ui/console/jose-detail.js',
  'background/core/jose-liens.js',
  'ui/lib/cle-formes.js',
  'ui/lib/dict-en-cles.js',
  'ui/console/tools-cle.js',
  'ui/lib/dict-en-exports.js',
  'ui/lib/dict-en-bibliotheques.js',
  'ui/lib/dict-en-messages.js',
  'ui/lib/dict-en-parite.js',
  'ui/lib/defang.js',
  'ui/lib/metadonnees-image.js',
  'ui/console/tools-metadonnees.js',
  'ui/lib/user-agent.js',
  'ui/console/ua-detail.js',
  'background/api/menus.js',
  'ui/console/statusbar.js',
  'ui/console/header.js',
  'ui/console/replay.js',
  'ui/console/alerts.js',
  'ui/console/streams.js',
  'ui/console/journal.js',
  'ui/console/stats.js',
  'ui/console/rules.js',
  'ui/console/settings.js',
  'ui/console/settings-groups.js',
  'ui/console/help.js',
  'ui/console/tutorial.js',
  'ui/console/summary.js',
  'ui/console/compare.js',
  'ui/console/tools.js',
  'ui/console/tools-panels.js',
  'ui/console/sitemap.js',
  'ui/console/debug.js',
  'ui/console/intercept.js',
  'ui/console/content-en.js',
  'ui/console/content-fr.js',
  'ui/lib/icones.js',
  'ui/lib/graphql-http.js',
  'ui/lib/dict-en-graphql.js',
  'ui/console/graphql-detail.js',
  'ui/lib/rapports.js',
  'ui/lib/dict-en-rapports.js',
  'ui/console/rapports-detail.js',
  'ui/lib/schema-json.js',
  'ui/lib/dict-en-openapi.js',
  'background/export/openapi.js',
  'ui/lib/xml-lecture.js',
  'ui/lib/rpc-http.js',
  'ui/console/rpc-detail.js',
  'ui/lib/probleme-http.js',
  'ui/console/probleme-detail.js',
  'ui/lib/corps-controles.js',
  'ui/console/corps-detail.js',
  'ui/lib/dict-en-api.js',
  'ui/lib/security-txt.js',
  'ui/console/security-txt-detail.js',
  'ui/lib/verdict.js',
  'ui/lib/fetch-metadata.js',
  'ui/lib/clear-site-data.js',
  'ui/lib/source-map.js',
  'ui/console/lectures-detail.js',
  'ui/lib/dict-en-lectures2.js',
  'ui/console/visite.js',
  'ui/lib/dict-en-guide.js',
  # 6.1 : lire une reponse collee, et les outils qui interrogent le reseau
  'ui/lib/reponse-brute.js',
  'ui/console/tools-reponse.js',
  'ui/console/tools-requete.js',
  'ui/console/tools-websocket.js',
  'ui/lib/dict-en-direct.js',
  # 6.2 : enqueter sur un site — verification, DNS sur HTTPS, RDAP, GraphQL, flux
  'background/api/enquete.js',
  'ui/lib/flux-sse.js',
  'ui/lib/dns-requete.js',
  'ui/lib/dns-lectures.js',
  'ui/lib/rdap.js',
  'ui/lib/aiguillage.js',
  'ui/lib/graphql-schema.js',
  'ui/lib/collection-requetes.js',
  'ui/lib/verification-site.js',
  'ui/lib/dict-en-enquete.js',
  'ui/console/tools-verifier.js',
  'ui/console/tools-dns.js',
  'ui/console/tools-rdap.js',
  'ui/console/tools-sse.js',
  'ui/console/tools-graphql.js',
  # 6.3 : enqueter sur un site, API, HAR, courriel, PKI, webhooks, produire
  'background/api/enquete-plus.js',
  'background/capture/entetes-forces.js',
  'ui/lib/yaml.js',
  'ui/lib/redirections.js',
  'ui/lib/certificats-emis.js',
  'ui/lib/cors-simulation.js',
  'ui/lib/robots.js',
  'ui/lib/openapi.js',
  'ui/lib/har-comparer.js',
  'ui/lib/courriel.js',
  'ui/lib/courriel-dns.js',
  'ui/lib/chaine-certificats.js',
  'ui/lib/der-ecrire.js',
  'ui/lib/csr.js',
  'ui/lib/webhooks.js',
  'ui/lib/types-json.js',
  'ui/lib/entetes-securite.js',
  'ui/lib/dict-en-outils63.js',
  'ui/console/tools-enquete.js',
  'ui/console/tools-api.js',
  'ui/console/tools-har.js',
  'ui/console/tools-courriel.js',
  'ui/console/tools-pki.js',
  'ui/console/tools-webhook.js',
  'ui/console/tools-produire.js',
  # 6.4 : bilan complet, confidentialite, performance, OAuth, cookies, surveillance, tests d API, exports en tests
  'background/api/analyses.js',
  'background/core/surveillance.js',
  'background/export/codegen-tests.js',
  'ui/lib/tests-api.js',
  'ui/lib/oauth-flux.js',
  'ui/lib/analyse-site.js',
  'ui/lib/bilan-complet.js',
  'ui/lib/dict-en-outils64.js',
  'ui/console/tools-bilan.js',
  'ui/console/tools-site.js',
  'ui/console/tools-oauth.js',
  'ui/console/tools-cookies.js',
  'ui/console/tools-surveillance.js',
  'icons/icon.svg'
)
$missing = $required | Where-Object { -not (Test-Path $_) }
if ($missing) {
  Write-Host "Fichiers manquants :" -ForegroundColor Red
  $missing | ForEach-Object { Write-Host "  $_" -ForegroundColor Red }
  exit 1
}

# Les surfaces declarees dans le manifest doivent exister sur le disque.
$surfaces = @(
  $manifest.background.page,
  $manifest.browser_action.default_popup,
  $manifest.sidebar_action.default_panel,
  $manifest.options_ui.page
) | Where-Object { $_ }
$badSurface = $surfaces | Where-Object { -not (Test-Path $_) }
if ($badSurface) {
  Write-Host "Surface declaree dans le manifest mais absente :" -ForegroundColor Red
  $badSurface | ForEach-Object { Write-Host "  $_" -ForegroundColor Red }
  exit 1
}

# Les dossiers de travail d outils (.claude : un worktree y recopie tout le
# projet) ne font pas partie du projet.
$horsProjet = { $_.FullName -notlike '*\dist\*' -and $_.FullName -notlike '*\.claude\*' }
$jsCount  = (Get-ChildItem -Recurse -Filter *.js | Where-Object $horsProjet).Count
$allFiles = Get-ChildItem -Recurse -File | Where-Object $horsProjet
Write-Host "  $($required.Count) fichiers requis presents"
Write-Host "  $jsCount modules JavaScript"
Write-Host "  $($allFiles.Count) fichiers au total"
Write-Host "  surfaces : popup, panneau lateral, console plein ecran, page d options"

# Les tests du noyau tournent sans navigateur : on les lance si Node est present.
$node = Get-Command node -ErrorAction SilentlyContinue
if ($node) {
  # Chaque suite garde son propre message d echec : savoir laquelle a lache
  # vaut mieux qu un « les tests echouent ». On retient au passage le nombre
  # d assertions annonce, pour le confronter ensuite au README.
  $suites = @(
    @{ titre = 'Tests du noyau';             fichier = 'tests/core.test.mjs';
       echec = 'Les tests du noyau echouent' },
    @{ titre = 'Exhaustivite de l affichage'; fichier = 'tests/detail-coverage.test.mjs';
       echec = 'Un champ capture n est pas affiche' },
    @{ titre = 'Chargement de l interface';   fichier = 'tests/ui-load.test.mjs';
       echec = 'Un module d interface ne se charge pas' },
    @{ titre = 'Boite a outils';              fichier = 'tests/outils.test.mjs';
       echec = 'Un outil ne rend pas la valeur attendue' },
    @{ titre = 'Outils avances';              fichier = 'tests/avance.test.mjs';
       echec = 'Un outil avance ne rend pas la valeur attendue' },
    @{ titre = 'Rendu de l interface';        fichier = 'tests/rendu.test.mjs';
       echec = 'Une vue, un onglet ou un panneau ne se rend pas' },
    @{ titre = 'Lectures du trafic';          fichier = 'tests/lectures.test.mjs';
       echec = 'Une lecture du trafic est fausse ou invente une valeur' },
    @{ titre = 'Outils de securite';          fichier = 'tests/securite.test.mjs';
       echec = 'Un outil de securite affirme ce qui n est pas prouve' },
    @{ titre = 'Signatures, WebAuthn et DNS';  fichier = 'tests/decodeurs.test.mjs';
       echec = 'Une signature, une ceremonie WebAuthn ou un message DNS est mal lu' },
    @{ titre = 'Protocoles et formats d API'; fichier = 'tests/protocoles.test.mjs';
       echec = 'Une lecture d API (GraphQL, JSON-RPC, SOAP, RFC 9457), un rapport ou une description OpenAPI est faux' },
    @{ titre = 'Signaux HTTP';                fichier = 'tests/signaux.test.mjs';
       echec = 'Une date, une depreciation, un quota, un lien, un cache ou une priorite est mal lu' },
    @{ titre = 'Comparaisons et donnees exactes'; fichier = 'tests/comparaison.test.mjs';
       echec = 'Une comparaison, un nombre JSON, un decodage CBOR ou MessagePack, ou un affichage coupe est faux' },
    @{ titre = 'JSON Patch, Merge Patch et Pointer'; fichier = 'tests/patch.test.mjs';
       echec = 'Un JSON Patch, un Merge Patch ou un JSON Pointer est mal applique, mal produit ou mal lu' },
    @{ titre = 'Clics et saisie a travers les redessins'; fichier = 'tests/saisie.test.mjs';
       echec = 'Un clic se perd pendant un redessin, ou un champ d une vue vivante n a pas de nom stable' },
    @{ titre = 'JWT, jeux de cles et decouverte'; fichier = 'tests/jose.test.mjs';
       echec = 'Un JWT, un jeu de cles JWK ou un document de decouverte est mal verifie ou mal lu' },
    @{ titre = 'Une cle publique sous toutes ses formes'; fichier = 'tests/cles.test.mjs';
       echec = 'Une forme ou une empreinte de cle publique differe de celle d OpenSSL, d OpenSSH ou de Node' },
    @{ titre = 'La langue de chacun'; fichier = 'tests/langue.test.mjs';
       echec = 'Une installation neuve ne suit pas la langue de Firefox, ou un fichier exporte, un menu ou un raccourci n est pas dans la langue choisie' },
    @{ titre = 'Ce que font les meilleurs outils'; fichier = 'tests/parite.test.mjs';
       echec = 'Une regle de parametres, un modele de Charles, une reponse simulee depuis un fichier ou la neutralisation d une adresse differe de sa reference' },
    @{ titre = 'Ce qu une image revele'; fichier = 'tests/images.test.mjs';
       echec = 'Une metadonnee d image differe de ce que GDI+ a ecrit, ou une image mal formee fait planter la lecture' },
    @{ titre = 'Ce qu un navigateur annonce'; fichier = 'tests/navigateurs.test.mjs';
       echec = 'Un User-Agent est lu autrement que ua-parser-js, ou un indice client est mal interprete' },
    @{ titre = 'Interroger le reseau'; fichier = 'tests/reseau.test.mjs';
       echec = 'Une reponse collee, une requete envoyee, une resolution DNS, une session WebSocket ou une vue en direct est fausse' },
    @{ titre = 'Enqueter sur un site'; fichier = 'tests/enquete.test.mjs';
       echec = 'Un flux, une question DNS, une reponse RDAP, un schema GraphQL, une collection, le bilan d un site ou une suggestion d outil est faux' },
    @{ titre = 'Les outils de la 6.3'; fichier = 'tests/outils63.test.mjs';
       echec = 'Une lecture YAML, une redirection, un verdict CORS, un robots.txt, une description d API, un courriel, une chaine de certificats, un CSR, un webhook, des types ou des en-tetes de securite sont faux' },
    @{ titre = 'Les outils de la 6.4'; fichier = 'tests/outils64.test.mjs';
       echec = 'Un test d API, une connexion OAuth, la confidentialite ou la performance d un site, un cookie, le bilan complet, une simulation, un export en tests ou la surveillance sont faux' }
  )

  $totalAssertions = 0
  foreach ($suite in $suites) {
    Write-Host "`n$($suite.titre) :" -ForegroundColor DarkGray
    $sortie = & node $suite.fichier 2>&1
    $sortie | ForEach-Object { Write-Host $_ }
    if ($LASTEXITCODE -ne 0) {
      Write-Host "$($suite.echec) : construction interrompue." -ForegroundColor Red
      exit 1
    }
    foreach ($ligne in $sortie) {
      if ("$ligne" -match '([0-9]+) verifications') { $totalAssertions += [int]$Matches[1] }
    }
  }

  # Le compte se cite dans le README, le badge et le changelog. Un chiffre que
  # personne ne recompte finit toujours par mentir : on le recompte ici.
  $readme = Get-Content -Raw -Path 'README.md'
  if ($readme -match 'Assertions-([0-9]+)-') {
    $annonce = [int]$Matches[1]
    if ($annonce -ne $totalAssertions) {
      Write-Host "Le README annonce $annonce assertions, la suite en compte $totalAssertions." -ForegroundColor Red
      Write-Host "Mettez le chiffre a jour (badge, README, CHANGELOG)." -ForegroundColor Red
      exit 1
    }
    Write-Host "`n  $totalAssertions assertions, conformes au README" -ForegroundColor DarkGray
  }
} else {
  Write-Host "  (Node absent : tests du noyau ignores)" -ForegroundColor DarkGray
}

if ($Verify) { Write-Host "`nVerification terminee." -ForegroundColor Green; exit 0 }

# --- Assemblage ---------------------------------------------------------------
$dist = Join-Path $root 'dist'
$stage = Join-Path $dist '_stage'
if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
New-Item -ItemType Directory -Force -Path $stage | Out-Null

# _locales porte le nom et la description : sans lui, le manifeste renvoie
# a des messages absents et Firefox refuse de charger l extension.
$include = @('manifest.json', '_locales', 'background', 'content', 'ui', 'icons')
foreach ($item in $include) {
  Copy-Item $item -Destination $stage -Recurse -Force
}

$xpi = Join-Path $dist "swift-$version.xpi"
if (Test-Path $xpi) { Remove-Item $xpi -Force }

# Compress-Archive de Windows PowerShell 5.1 ecrit les chemins des entrees avec
# des antislashs (« ui\console.js ») : une archive ZIP les veut separes par des
# barres obliques (APPNOTE 4.4.17), et Firefox ne trouve plus les fichiers d un
# tel paquet. L archive s ecrit donc ici, entree par entree, avec des barres
# obliques, sous PowerShell 5.1 comme sous PowerShell 7.
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$flux = [System.IO.File]::Open($xpi, [System.IO.FileMode]::CreateNew)
try {
  $archive = New-Object System.IO.Compression.ZipArchive($flux, [System.IO.Compression.ZipArchiveMode]::Create)
  try {
    foreach ($fichier in Get-ChildItem -Path $stage -Recurse -File) {
      $nom = $fichier.FullName.Substring($stage.Length + 1).Replace('\', '/')
      [void][System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
        $archive, $fichier.FullName, $nom, [System.IO.Compression.CompressionLevel]::Optimal)
    }
  } finally { $archive.Dispose() }
} finally { $flux.Dispose() }
Remove-Item $stage -Recurse -Force

$size = [math]::Round((Get-Item $xpi).Length / 1KB, 1)
Write-Host ""
Write-Host "Paquet : $xpi  ($size Ko)" -ForegroundColor Green
Write-Host "Chargement : about:debugging#/runtime/this-firefox -> Charger un module temporaire" -ForegroundColor DarkGray
