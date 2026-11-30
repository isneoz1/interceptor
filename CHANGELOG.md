# Changelog

All notable changes to this project are documented here.
Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versioning follows
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [6.4.0] — 2026-11-30

The investigation tools in one click, and what a site does with you: a full report of a domain,
the privacy and the performance of a site read in the capture, OAuth sign-ins rebuilt end to
end, the browser's cookies, monitoring with notifications — and API tests, mocks from OpenAPI
and sessions exported as test suites. Fifty-two tools in eight families.

### Added

- **Full report** (*Investigate a site*): one domain, one click — the site check, the DNS in
  twelve questions, the registration (expiry, transfer lock, DNSSEC), the issued certificates
  checked against the domain's CAA policy (an authority that issued without being allowed is
  flagged), robots.txt, CORS probed with an arbitrary origin and with `null`, and the security
  headers against the recommendation. Kept per domain, compared with the previous report, copied
  as Markdown or saved as a standalone HTML page.
- **Site privacy** (*Investigate a site*), read in the capture: the third parties a site's pages
  contact, grouped by domain with the category Firefox's tracking protection gives them, the
  cookies they set, and what they learn — an email address in clear or hashed, a phone number,
  the page you visit, visitor identifiers, screen measurements, high-entropy client hints.
- **Page performance** (*Investigate a site*): the waterfall of a captured page, its weight by
  type, the document's first byte, the third-party share, and what slows it down — missing
  compression, short caches, render-blocking resources, heavy images and scripts, HTTP/1.1,
  redirects, errors, fonts, duplicates — each with what to do.
- **OAuth sign-ins**: OAuth 2.0 and OpenID Connect flows of the capture, or of a pasted HAR,
  rebuilt — the returned state against the one sent, the code_verifier recomputed against the
  code_challenge, the id_token's nonce, audience, issuer and signature verified with the
  captured key set, `Cache-Control: no-store` on token responses, a client secret sent from the
  browser, a token later sent in an address.
- **Browser cookies**: the cookies Firefox keeps for a domain, partitions included, each judged,
  values hidden until shown, edited, deleted, exported as JSON or `cookies.txt`.
- **Monitoring** (*Query the network*): sites, domains, DNS records and API addresses checked
  from every 15 minutes to every day; changes and thresholds (a certificate within 14 days, a
  domain within 30, an error) go into a history and, if allowed, into notifications. The only
  requests SWIFT sends without a click — the ones the user schedules, while replay is allowed.
- **API tests** in *Send a request*: one check per line (`status`, `time`, `header`, `json`,
  `body`), `set name = json $.path` to keep a value for the next request, a whole collection
  run in order, and its report in Markdown or JUnit XML.
- **Mocks from OpenAPI** in *Explore an API*: one disabled mock rule per operation, answering the
  example of its success response.
- **Test exports**: four new generators — Playwright, Cypress, Hurl and REST Client (`.http`) —
  for one request or a whole selection (one test file), 43 formats in all.
- A 24th test suite, `tests/outils64.test.mjs`, with an id_token signed by a real RSA key: 5,273
  assertions in all, every one passing.

### Fixed

- **A captured form is replayed and exported as it was sent.** Firefox hands a form over already
  decoded; SWIFT kept it one field per line, so *Replay*, *Copy body*, the HAR export and every
  code generator sent `a=1` and `b=2` on two lines instead of `a=1&b=2`. The body is now the one
  the server received — URL-encoded, or multipart with its boundary — and sessions saved by
  earlier versions are repaired when replayed or exported.
- Found while checking 6.4 in a real Firefox: an OAuth sign-in whose authorization request and
  return share one redirected capture line is rebuilt step by step, and a site served on its own
  port (`localhost:8443`) is no longer split from its own resources in *Site privacy* and *Page
  performance*.

## [6.3.0] — 2026-11-28

Twelve new tools — forty-six in all, in eight families — and a new family, **Investigate a
site**: where a link really leads, which certificates exist for a domain, why a CORS request
fails, which crawlers a site lets in. Then an API explored from its description, an email
judged from its headers, two HARs compared, a certificate chain verified, a webhook checked, a
key and its CSR made, types written from JSON and security headers generated — all in the
browser.

### Added

- **Follow redirects** (*Investigate a site*): a link read without clicking — Microsoft Safe
  Links, Proofpoint URL Defense v1, v2 and v3, Google (`/url`, Ads, AMP), Facebook, Instagram,
  LinkedIn, Slack, YouTube, Reddit, Steam, DuckDuckGo, Bing, Yahoo, VK, Barracuda, Cisco Secure
  Email, Symantec, Trend Micro and Sophos unwrapped wrapper after wrapper, a defanged link
  refanged; tracking parameters removed (`utm_*`, `fbclid`, `gclid`, `msclkid` and seventy
  more, the site-specific ones only on their site); an open-redirect parameter flagged; every
  link of a pasted email listed. Then followed live without your cookies: each hop as the
  capture saw it, and a `meta refresh` or script redirect in the page. The unwrapped destination
  is followed, so the protection service records no click.
- **Issued certificates** (*Investigate a site*): a domain's Certificate Transparency logs from
  crt.sh or Cert Spotter — valid, expiring, recent, revoked, by authority, and every name seen.
- **CORS check** (*Investigate a site*): the Fetch standard step by step — is a preflight needed
  and why (a safelisted header whose value is not, such as `Content-Type: application/json` or
  a quoted charset), does the response allow it, how long it is cached, which headers the page
  may read, what to add on the server, and dangerous configurations (a reflected origin, `null`
  accepted, with cookies). The live probe sends `OPTIONS` with `Origin` and
  `Access-Control-Request-*`, headers `fetch` cannot set: the capture sets them on that marked
  request only (`background/capture/entetes-forces.js`).
- **robots.txt reader** (*Investigate a site*): RFC 9309 applied — groups, product tokens,
  longest match, `allow` on a tie, `*` and `$`, percent-encoding, the status of the file — the
  deciding line for any crawler and address, and which of 33 AI crawlers and 12 search engines
  and link previews get in; a robots.txt that shuts the AI crawlers out.
- **Explore an API**: OpenAPI 3.0/3.1 and Swagger 2.0, in JSON or YAML, pasted, fetched, or
  found at a site's usual locations; operations by tag, `$ref` resolved with cycles, example
  bodies written from the schema, one click to prepare an operation in *Send a request* (secrets
  as `{{variables}}`) or copy it as cURL, and a check of the description itself.
- **Email headers**: the route in travel order with each hop's delay and TLS, the originating
  address, SPF, DKIM, DMARC, ARC and compauth read in `Authentication-Results`, DMARC alignment,
  Microsoft's anti-spam verdict (SCL, SFV, CAT, BCL) in plain words, and the signs of spoofing.
- **Compare two HARs**: requests added or gone, statuses changed, slower, heavier, new errors,
  totals by host, type and protocol; a single HAR gives its summary.
- **Certificate chain**: PEM certificates in any order put back in chain order, each signature
  verified with the issuer's key by WebCrypto (RSA, RSA-PSS, ECDSA P-256/P-384/P-521, Ed25519),
  names, dates, `cA`, `keyCertSign`, `pathLenConstraint`, SAN, the 398-day limit.
- **Webhook signature**: verify or sign for GitHub, GitLab, Stripe, Slack, Shopify, Standard
  Webhooks (Svix, Clerk, Resend…), Twilio, Zoom, Paddle, Twitch, Calendly, HubSpot, Square,
  Typeform, Linear, Dropbox, Sentry, Coinbase, Vercel, Intercom, Bitbucket, WooCommerce, Asana,
  Mailgun, Discord (Ed25519) and SendGrid (ECDSA), with each service's timestamp tolerance.
- **Key and CSR**: RSA, ECDSA or Ed25519 keys made in the browser, a PKCS #10 request with its
  alternative names or a self-signed X.509 v3 certificate written in DER — verified by OpenSSL
  and Node — and a pasted request read with its signature verified.
- **Types from JSON**: TypeScript, Zod, Go, Python (Pydantic), Rust (serde), Java, C#, Kotlin,
  Swift and Dart, or JSON Schema, from one response or several merged samples.
- **Security headers**: HSTS, CSP, frames, nosniff, Referrer-Policy, Permissions-Policy, COOP,
  COEP, CORP… written for nginx, Apache, Caddy, IIS, HAProxy, Traefik, Express, Next.js,
  Netlify and Cloudflare Pages, Vercel, Firebase, PHP and ASP.NET Core, and compared with the
  headers you paste.
- **A YAML reader** (`ui/lib/yaml.js`): YAML 1.2 — block and flow collections, every scalar
  style and escape, folding and chomping, anchors, aliases, `<<` merges, tags, several
  documents — with lossless numbers and an alias-bomb guard. A new **YAML to JSON**
  transformation (141 in all), and **Structures** opens a JSON, YAML or XML text as a tree.
- **PKCE pairs** in *Generate* (RFC 7636); in *DNS resolution*, **the SPF expanded include by
  include** with its DNS lookups counted against the limit of ten, and **DKIM keys** looked up
  under 41 common selectors.
- The toolbox suggests the new tools for what you paste: email headers, a HAR, an OpenAPI
  description, a robots.txt, a CSR, a certificate chain, a signed webhook, a wrapped or tracked
  link, YAML, a JSON to type.
- A 23rd test suite, `tests/outils63.test.mjs` (276 assertions), and `tests/vecteurs-pki.json`,
  certificates and a request made by OpenSSL 3.5: 5,072 assertions in all, every one passing.

### Changed

- The toolbox has eight families: *Investigate a site* joins *Query the network*, and both send
  nothing until you click, and only once replay is allowed.
- A field the toolbox filled from the working text — an address, a domain, a cURL command in
  *Send a request* — now follows when the working text changes; a field you typed is still never
  overwritten.

## [6.2.0] — 2026-11-28

Investigate a site — its TLS, its DNS, its owner, its API — and never wonder which tool to use:
the toolbox now says what you pasted and offers the tool that reads it.

### Added

- **Check a site**: a domain name, one click. Three requests leave without your cookies — the
  home page over https, the same over http, `/.well-known/security.txt` — and everything is
  read in what the capture kept of them: the **TLS session** (version, suite and its strength,
  key exchange, post-quantum hybrids such as `mlkem768x25519` named, ECH), the **certificate**
  (days left, issuer, the names it covers read in its own bytes with RFC 6125's wildcard rule,
  trusted by Firefox or not, Certificate Transparency — and, when Firefox hands over no chain,
  that said rather than hidden), **http to https** (an internal redirect of Firefox told apart
  from the server's), the redirect chain, the page's **protections** by the detail's own code,
  the **cookies** set on a first visit and the attributes they lack, **HTTP/3** advertised by
  Alt-Svc, the advertised server software, and **`security.txt`** against RFC 9116. Facts, not a
  grade; each request opens in the detail; the summary copies as text.
- **DNS over HTTPS, every record type**, in the DNS resolution tool: a question written in the
  RFC 1035 wire format — byte for byte the example of RFC 8484, padded to 128 bytes (RFC 8467),
  the DO bit on request — sent to Cloudflare, Google, Quad9 or a resolver of your own, and the
  answer read by the decoder SWIFT already had: MX, TXT, CAA, HTTPS/SVCB, SOA, SRV, PTR (an IP
  address becomes its `in-addr.arpa` or `ip6.arpa` name), DS, DNSKEY. **Read in plain words**:
  SPF (RFC 7208 — the final policy, the ten-lookup limit, `ptr`, two records), DMARC
  (RFC 7489), MTA-STS, TLS-RPT, DKIM, BIMI, ownership proofs, CAA (RFC 8659), null MX
  (RFC 7505), HTTPS records (RFC 9460 — HTTP/3, ECH, address hints, aliases), SOA.
- **Domain summary**: twelve questions at once — addresses, alias, HTTPS, MX, SPF, DMARC,
  MTA-STS, TLS-RPT, CAA, NS, SOA — summed up as web, mail, security and zone, line by line.
- **Whois lookup (RDAP)**: a domain, an IP address or an AS number asked of the registry that
  IANA's bootstrap files designate (RFC 9224, kept for a day), or of a server you give;
  registration, expiry and change dates with the days left, **statuses explained** in plain
  words, the registrar and its IANA number, the abuse contact (jCard, RFC 7095), name servers,
  DNSSEC; for an address, its range, prefixes, type and country. A thin registry's link to the
  registrar is one click away.
- **GraphQL client**: query, variables, the operation to run, sent through replay and read
  like any captured GraphQL call — the data, and the errors a 200 status hides. **Read the
  schema** sends the standard introspection query (replay now passes on up to 32 MB for it),
  lists every Query, Mutation and Subscription field with its signature, searches types and
  fields, and **Prepare the query** writes a ready-to-send operation with its variables.
- **HTTP stream (SSE)**: a streamed response read live — Server-Sent Events parsed as the
  WHATWG HTML standard says, JSON lines, or text — with GET, or POST with headers and a body,
  the way streaming APIs answer; `Last-Event-ID` to resume, `retry`, comments and an
  unfinished last event shown. The stream survives a change of tool or view.
- **Saved requests and variables** in Send a request: `{{name}}` replaced in the address, the
  headers and the body (a variable without a value stops the send and is named), requests
  saved under a name in the browser, a collection exported to JSON and imported back — and
  **Postman collections** (v2.0 and v2.1, folders, disabled headers, urlencoded and GraphQL
  bodies) imported too.
- **The toolbox suggests the tool.** Under the working text, *This text looks like* names what
  was pasted — a JWT, a cURL command, a raw request or response, a domain, an IP address, an AS
  number, a certificate, a public key, JSON, a JSON Patch, a GraphQL query, XML, a serialised
  PHP value, headers, a timestamp, an identifier, a digest, an image, base64, hexadecimal… —
  and one click opens the tool that reads it. Five megabytes are looked at in milliseconds.
- The Help's quick guide gains seven lines, its toolbox table four tools; the Tutorial's
  Toolbox lesson presents them and the suggestions.

### Changed

- The toolbox holds **34 tools in 7 families**; *Query the network* now has seven.
- The DNS resolution tool moves to its own module and gains its mode switch; Firefox's
  resolver works as before.
- The layout audit (`tools/affichage.mjs`) opens **each of the 34 toolbox panels** at every
  width, with a working text, instead of the first one only.
- **A large response opens ten times faster.** The Response tab of a 5 MB JSON body took
  about 190 ms in the scrolling audit, after a busy page: the compression measurement encoded
  the whole body before anything showed. It now runs just after the display, like the JSON
  findings, and the tab opens in about 20 ms. The JSON scan that finds integers beyond 2^53 and
  keys written twice allocates far less — a short list per object instead of a `Set`, one copy
  per key — and is a third faster, with results identical on 20,000 random texts; the OAuth
  token-response reading no longer parses a body that cannot be one.

### Tests

- A twenty-second suite, `tests/enquete.test.mjs` (237 assertions): Server-Sent Events against
  the WHATWG standard's own examples and **500 random cuttings** of one stream; the DNS question
  byte for byte like RFC 8484's example; SPF, DMARC, CAA, null MX and HTTPS records read on a
  response made by dnspython; RDAP server choice and responses per RFC 9224, 9083 and 7095; the
  tool suggested for 33 kinds of pasted text; the GraphQL schema and the query it writes, parsed
  back; Postman v2.1 collections; the site summary, certificate names included; the three new
  core commands through the real dispatcher, refused without replay allowed; every new panel
  driven by its buttons; the faster reading of large bodies kept exact; and all of it in English.
- `tests/rendu.test.mjs` and `tests/langue.test.mjs` render the thirty-three toolbox panels,
  `tests/saisie.test.mjs` checks the names of their fields under seven inputs.
- Checked outside the suites, in a real Firefox 161 with the add-on installed, against a local
  HTTP and HTTPS server: the site check (TLS 1.3, `mlkem768x25519`, a self-signed certificate
  reported as untrusted, HSTS, CSP, cookies, HTTP/3, `security.txt`), DNS over HTTPS and the
  domain summary, RDAP, GraphQL introspection and a prepared query, an SSE stream read live,
  variables and a saved request kept across a reload; no internal error was logged. The six
  browser audits pass.

4592 assertions across twenty-two suites, plus six browser audits.

## [6.1.1] — 2026-11-23

Two defects in 6.1.0's new tools, found by reading them again the same day, and a continuous
integration that no longer leans on deprecated actions.

### Fixed

- **A WebSocket session redrew the toolbox while another tool was on screen.** The connection
  rightly survives a change of tool, but every burst of messages redrew the toolbox: the
  other tool's panel was recomputed up to eight times a second, and a text selection in it
  was lost. The redraw now runs only while the WebSocket client is on screen.
- **A double click sent twice.** Two clicks on « Send » in Send a request, or on « Resolve »
  in DNS resolution — or a click while the previous one was still running — sent the request,
  or the lookup, twice.

### Changed

- **Continuous integration** runs the suites on Node 20, 22, 24 and 26, on Linux and Windows,
  with `actions/checkout`, `setup-node` and `upload-artifact` v7, which run on Node 24: the
  v4 actions ran on Node 20, which GitHub has deprecated.

### Tests

- `tests/reseau.test.mjs` (169 assertions): a double click on « Send » or « Resolve » sends
  once, and a message that arrives while another tool is on screen is kept without
  redrawing anything — each check fails without its fix.

4281 assertions across twenty-one suites, plus six browser audits.

## [6.1.0] — 2026-11-23

Four tools that talk to the network — only when you click — and a console where every view
follows the traffic by itself.

### Added

- **A seventh toolbox family, *Query the network*** — the only one that sends anything, and
  only on your click. The toolbox now holds 30 tools in 7 families.
- **Send a request**: a request written from scratch — method, address, headers, body — or
  taken from the working text: an address, a cURL command or a raw HTTP request, read by the
  same parsers as the import. It leaves from the browser by the same path as a replay, with
  the site's cookies and the `X-Swift-Replay` header, and shows up in the table; the status
  and its meaning, the duration, the size, the headers the browser refused to set, the
  headers and the body come back in the panel, and every send of the session stays listed.
  Like any request SWIFT sends, it needs replay to be allowed — the panel offers the button.
- **WebSocket client**: a connection opened to the address of your choice, with subprotocols
  if you need them; text sent as is, or bytes written in hexadecimal; every message sent and
  received shown **live**, newest first — binary ones in hexadecimal, a long one with its
  length and « Show all » — with at most one redraw per 120 ms burst. The closing is read
  with the meaning of its code, and an error says what usually causes it, since a WebSocket
  never tells the page. The connection lives outside the view: changing tool or view does
  not cut it. Needs replay to be allowed.
- **DNS resolution**: a host name — or the host of an address — asked of Firefox's own
  resolver on your click (`browser.dns.resolve`), over DNS over HTTPS when its TRR setting is
  on: the addresses with their category, the canonical name, whether TRR answered and the
  measured duration; Firefox's cache bypassed or not, IPv4 or IPv6 only. An international
  name goes out in punycode, an IP address is not sent, and a name that RFC 1123 refuses is
  stopped before it leaves.
- **Read a response**: paste the headers of a response — the output of `curl -I`, `curl -i`,
  `curl -iL` with its redirects, `curl -v`, or a block copied from elsewhere — and they are
  read exactly like a captured response, by the Headers tab's own code: protections,
  RFC 9111 freshness, CSP (one declared in a `<meta>` tag of a pasted body included), CORS,
  server signals, report collection, tokens. Give the address, and whether it is a page:
  HSTS and framing depend on it. A line that is neither a status line nor a header is shown,
  never dropped in silence; with several responses — redirects, `100 Continue`,
  `103 Early Hints` — the last one is read, the one the browser keeps, and a status line
  written inside a body stays body.
- **The Help's quick guide** gains five lines: judge a site's headers without capturing it,
  send a request from scratch, try a WebSocket server, find where a domain name leads, and
  watch things change live. Its toolbox table, the security section and the Toolbox lesson
  of the Tutorial describe the four tools, and say which family sends something.

### Changed

- **Every view is live.** Security, the three logs (cookies, navigation, context), the
  Summary and Sites and paths waited for a click on « Refresh »: they now read the core
  again whenever its counters move — at most once a second — and keep your scroll position,
  your filter and what you were typing. A Comparison whose requests are still receiving
  reads them again by itself, at most once a second, each one keeping its side.
- **The Summary keeps the rankings you unfolded** with « Show all » across those redraws:
  each one folded back up every second while you read it.
- The guided tour says that every view follows the traffic live, and an empty Security view
  says that its list fills itself as you browse.
- The toolbox header says that everything is computed locally, *except what you send*.
- **The website** presents the four new tools in four cards, and says that the only traffic
  SWIFT ever sends is what you start yourself: a replay, a request you write, a WebSocket you
  open, a name you look up.
- `tools/chrome.mjs` falls back on Microsoft Edge, a Chromium shipped with every Windows, so
  the browser audits run on a machine without Chrome; `SWIFT_CHROME` still forces a path.

### Fixed

- **IP address categories were shown in French on an English screen** — « privee
  (RFC 1918) », « boucle locale » — by the Address tool, since its first version: none of
  the 27 had a translation. They all do, and the DNS resolution tool uses them too.
- **The Security view stayed on the previous tab's alerts** after a change of scope, until
  « Refresh ». It reads the new scope at once.
- **The website left one figure alone on its line**, next to an empty band, between 800 and
  1,000 px wide: six figures in columns sized automatically made five and one. They now sit
  six, three or two to a row.
- The layout audit (`tools/affichage.mjs`) took a bold word wrapping inside its own sentence
  for an overlap: an inline element follows the text and is no longer counted.

### Tests

- A twenty-first suite, `tests/reseau.test.mjs` (164 assertions), goes through the real code
  path, from the click in the panel to the core's own command dispatcher, with only
  `fetch`, `dns.resolve` and `WebSocket` imitated so that nothing leaves: RFC 9112 (§2.1,
  §4, §5.1, §5.2) and what `curl -I`, `-iL` and `-v` write; the pasted response read by the
  Headers tab's code, a `<meta>` CSP included; a request taken from an address, a cURL
  command and a raw request, then sent by the real replay down to `fetch` — `X-Swift-Replay`,
  credentials, forbidden headers refused and named, no body on a GET — and refused while
  replay is not allowed; the DNS flags, punycode and the names RFC 1123 refuses; a WebSocket
  session driven end to end, close codes included, and a burst of messages that redraws the
  panel once; Security, the logs and the Comparison reading the core again on their own, and
  only when something changed; and every state of these panels in English.
- `tests/rendu.test.mjs` and `tests/langue.test.mjs` render the twenty-nine toolbox panels,
  `tests/saisie.test.mjs` checks the names of their fields under seven inputs.
- Checked outside the suites, in a real Firefox 160 with the add-on installed: each of the
  four tools driven through its own interface against a local HTTP and WebSocket server — the
  server received the composed request with `X-Swift-Replay` and without the refused
  `Cookie`, the request showed up in the table, the WebSocket echoed text and bytes and was
  closed with code 4001 and its reason, `localhost` resolved to `127.0.0.1` and `::1` — and the
  cookie log and the Security view updated without a click; no internal error was logged.
  The six browser audits pass.

4276 assertions across twenty-one suites, plus six browser audits.

## [6.0.0] — 2026-11-22

Simple to pick up: a guided tour, a quick guide, ready-made searches and an empty table that
says what to do — and the bugs that made SWIFT look empty or broken when it was not.

### Added

- **A guided tour of the console**, thirteen steps: the capture button, the search, the
  one-click filters, the table, the scope, the sidebar, Export, Actions, the dock, Settings
  and the status bar, each lit up in turn with two sentences, then `Ctrl+K`. It shows only
  what exists on screen — a zone hidden at this width is skipped, never lit up in the void —
  takes the arrow keys and `Esc`, and clicks nothing for you. It starts by itself after
  installation (the console now opens on the request table rather than the help page), and
  again from Help, the Tutorial, the Actions menu, `Ctrl+K` and an empty table.
- **Help opens on a quick guide**, *I want to… → do this*: thirteen everyday tasks in one line
  each, in both languages, and a **clickable table of contents** over all its sections.
- **Twelve ready-made searches** behind the `?` next to the search box — what fails, server
  errors, data sent, responses over a megabyte, requests over a second, critical alerts, third
  parties that set cookies, GraphQL mutations, pages served without a CSP, cleartext traffic,
  addresses whose retirement is announced, pinned rows — then the full syntax. It used to open
  the whole Help, away from the table, to learn how to write `status:>=400`.
- **An empty table says why it is empty**, with the button that fixes it: a filter (« Clear the
  filter »), capture paused (« Resume capture »), traffic captured in other tabs only (« Show
  all of Firefox », with the count), or nothing yet (the tour, the tutorial, the help, and a
  `Ctrl+K` tip).
- **Build a signed test token**, in the JWT tool: the header and payload of the pasted token,
  or of a template, edited by hand and signed with HS256, HS384 or HS512 using your shared key
  (text or `oct` JWK), then verified at once with the same key. Both texts are encoded exactly
  as written — a large integer keeps its digits, the member order stays — and the result is
  byte-identical to the example of RFC 7515 Appendix A.1. Only shared keys: signing with RS,
  PS or ES would take a private key, which the toolbox never accepts.
- The Tutorial's first lesson and its last offer the tour; the Help's table of views now lists
  all of them, Sites and paths, Interception, Internal log and Help included.

### Changed

- **Clear asks twice.** The first click arms the button (« Confirm? », in red), the second —
  within four seconds — clears; in the console and in the compact window alike. It sat next to
  « Actions », and one click too many lost a whole session. Chosen from `Ctrl+K`, it still
  clears at once.
- **The search box keeps its room.** Below about 1,240 px at the chosen text size — half a
  screen, a detached window, enlarged text — the header puts the search on its own line
  instead of crushing it to a few pixels under the scope list. The scope list itself is
  capped, its long tab titles no longer widen the header.
- **In a narrow window** (the sidebar), the one-click filters and the status bar keep to one
  line that scrolls sideways, instead of five and three: in a 350 × 760 px sidebar the table
  shows sixteen rows instead of nine. Settings put a wide control under its explanation, a log line puts its
  detail under the time and event, and the keyboard shortcuts read in one column.
- **The text-size setting applies everywhere**: the table headers, the detail tabs, the
  menus, the chips, section titles, the status bar, the palette and the tutorial followed a
  fixed size — at 130 %, column labels stayed at 10.5 px over 15 px rows.
- The sidebar reduced to icons keeps its urgent counters — a serious alert, an internal error,
  a suspended request — as a dot on the icon, and each button is named for screen readers;
  its tooltip gives the view's name and what it shows.
- **The copyright notice names D4RK**, in `LICENSE` and at the end of the README, as the author
  credit has since 5.8. The licence is still MIT.
- **Private vulnerability reporting and Discussions are on.** `SECURITY.md` and the issue form
  sent people to both, and neither existed for them.

### Fixed

- **A console opened in a tab or a detached window showed an empty table.** « Active tab »
  meant the tab the console itself was in, so nothing captured elsewhere was in scope. It now
  means the web tab you used last, named in the scope's tooltip. In the sidebar, « Active
  tab » stayed on the tab of the moment it opened: it now follows you when you switch tabs,
  in its own window, and moves on when that tab is closed.
- **Menus spilled out of the window.** Anchored to an edge of their button, they ran off the
  left of a narrow window, labels cut and out of reach. They are now measured once open, turned
  to the side where they fit, shifted if they fit on neither, and opened upwards near the bottom.
- **The row context menu went off the bottom of a low window**, with no way to scroll: its
  height was estimated at thirty pixels an entry. It is measured, bounded by the window, and
  scrolls. `Esc` now closes it too.
- **The detail panel kept 46 % of the height in the sidebar**: the default height, written into
  the page, overrode the narrow-window rules (56 %, then 62 %), and the 620 px rule came before
  the 760 px one that overrode it. Only a height you drag is kept now, and the rules are in
  order — as are the 420 px rules of `theme.css`, which `console.css` overrode.
- **The table header let rows show through** when the table, wider than the window, scrolled
  sideways: the cells beyond the first screen had no background.
- **The help and the tutorial described what SWIFT no longer does**: the security lesson listed
  e-mail addresses, card numbers and missing security headers among the alerts — removed in
  4.x because they cannot be proven — and three lessons named views that had been renamed
  (Diagnostics, Context). The English help still called two views by their old names. The
  HAR import lesson sent you to a Settings section; it now opens the Actions menu where the
  import is.
- **The compact window was French on an English screen** when empty, and so was its capture
  button's tooltip: neither went through the translator.
- **`build.ps1` under Windows PowerShell 5.1 wrote a package Firefox could not read**: its
  `Compress-Archive` names the entries with backslashes (`ui\console.js`), where a ZIP archive
  requires forward slashes (APPNOTE 4.4.17). The script now writes the archive itself, entry by
  entry, the same under PowerShell 5.1 and 7.
- **The Hashes line of the help left out most of the tool**: SHA-3, Keccak, SHAKE, BLAKE2,
  RIPEMD-160, SM3, MD4, NTLM, xxHash, MurmurHash3 and the twenty named CRC variants.
- **The bug report form matches the interface**: the version is at the bottom of Help, not in
  Settings, and the button is called Export journal.
- **A diagnostics export can quote the address of a page**, in an error message. The form, the
  README and `CONTRIBUTING.md` now say so, and ask you to read the file before you attach it.

### Tests

- `tests/jose.test.mjs`: the signed token built from the header and payload of RFC 7515
  Appendix A.1 — taken from the published token itself, CRLFs included — is that token, byte
  for byte; HS384 and HS512 tokens verify with their key and not with another; a payload is
  encoded exactly as written, a 20-digit integer and a space included; every impossible input
  (unreadable or array header, unreadable payload, RS256, `hs256`, `none`, empty key) is
  refused with a message that has its English translation; 400 KB are signed and verified.
- `tests/ui-load.test.mjs` loads the two new modules and holds the new help section to its
  English twin.
- Checked outside the suites, in a real browser: every view rendered in both languages and
  compared fragment by fragment, the console booted against sample traffic at 350, 380, 1000
  and 1280 px, in both themes and at 130 % text size, the tour step by step, the compact
  window empty in English.

4047 assertions across twenty suites, plus six browser audits.

## [5.9.0] — 2026-11-07

What the best tools do, done the same way and checked against them: Charles's No Caching,
Block Cookies, Throttle and Map Local, Requestly's query parameters, CyberChef's defang — and
what a photo or a browser gives away.

### Added

- **Throttle** (Charles's « Throttle »), a new rule action: the page receives the response
  body at the rate you choose, in kB/s, as on a slow network — the first second at once, then
  the rest at the rate; a server that falls silent stores up no credit. A response that
  arrives much faster is paused at its source rather than piled up in memory. Checked in a
  real Firefox, add-on installed: 1,000,000 bytes take 9 s at 100 kB/s (20 ms without the
  rule) and arrive intact, recorded whole by SWIFT. It does not add to a mock or a replacement
  on the same request, which are written in one block.
- **URL parameters** (Requestly's « Query Param »), a new rule action: add, replace or remove
  parameters. The request is redirected to the same address with its parameters rewritten;
  the other parameters keep their exact spelling, and the rewritten address passes without a
  second redirect — even once the browser has rewritten it by the WHATWG URL Standard (an
  apostrophe becomes `%27`): a value already there, written another way, is left alone.
  Several parameter rules on one request apply together. Checked in a real Firefox, add-on
  installed: one request reaches the server.
- **A mocked response loaded from a file** (Charles's « Map Local »), up to 5 MB, served with
  its exact bytes: a UTF-8 text stays editable, and any other file — Latin-1 text, an image, an
  Office document, a PDF — is kept in base64.
- **Five new templates**: Charles's **No Caching** and **Block Cookies**, header by header as
  its documentation describes them, **Throttle**, adding a URL parameter, and removing tracking
  parameters (`utm_*`, `fbclid`, `gclid`).
- **Image metadata** — a new toolbox tool, the twenty-sixth, and a block in the Response tab
  of a captured image: what a JPEG, PNG or WebP reveals to anyone who downloads it — **where
  the photo was taken** (EXIF GPS and XMP position), the author, the copyright, the camera's
  make, model and serial number, the lens, the owner, the dates and time zones, the software,
  the XMP packet and the PNG text blocks — said in one sentence, then field by field. A file
  built to stall it is read in milliseconds: a value is kept on 4,096 characters (the cut is
  marked and counted), 200 entries, 20 errors, 16 EXIF blocks and 16 XMP packets at most, the XMP
  is read on 1 MB, and at most 50 compressed text blocks are inflated, each only as far as its
  value needs.
- **What the browser announces**, in the Headers tab and the Headers tool: the `User-Agent`
  read — browser, engine, system, mobile, automated client, a browser built on Chromium named
  by its own token — and what the string no longer says, never given as the real version:
  Windows 11 behind `Windows NT 10.0` (« Windows 10/11 »), macOS frozen at 10.15
  (« 10.15+ »), the iOS version frozen at 18.6 then 18.7 since iOS 26 (the version is taken
  from Safari's, which ships with iOS), a reduced Chrome version, `Android 10; K` (no
  version). Safari is named only on Apple's systems. The client hints (`Sec-CH-UA`…), when the
  browser sends them, tell Windows 11 from Windows 10 by Microsoft's rule, and the decoy brand
  is recognised. The string is read on its first 2,048 characters: a page that sets its own
  User-Agent cannot freeze the console.
- **Defang and refang**, two new transformations (140 in all): URLs, domains, IPv4 and IPv6
  addresses neutralised for a report — `https://evil.example` becomes `hxxps[://]evil[.]example`
  — with exactly the results of CyberChef's own regular expressions, computed without their
  backtracking: 40 KB of dotted text took them 1.8 s, it takes milliseconds.
- The **System state** view counts the addresses rewritten by a URL-parameter rule and the
  responses throttled, next to the other rule counters.
- **A website**, <https://isneoz1.github.io/interceptor/>: the film plays inline, and the page
  keeps the promise it makes — no script, nothing loaded from anyone else, and its numbers
  are held to the code by the tests.

### Changed

- **Rules that modify headers add up**: two rules on the same request — No Caching and Block
  Cookies on one host — both act. The first one used to win alone.
- A rule that **removes** a header removes every copy of it, and one that **sets** a header
  leaves a single one: a second `Cache-Control: max-age` survived No Caching.
- The notice above the rules engine switch lists every change it allows: blocking,
  redirection, header and URL-parameter rewriting, mocked responses and throttling.
- **The demonstration shows 5.9** (`docs/demo.mp4`, three and a half minutes):
  what the browser announces and what a captured photo gives away in the detail panel, the
  Image metadata tool and defang in the toolbox, and Charles's No Caching and Throttle
  templates in the rules. Its captions are written with English quotation marks.
- **A twenty-second teaser** (`docs/teaser.gif`, `docs/teaser.mp4`) replaces the 14 MB GIF at the
  top of the README, so the first screen appears at once.

### Fixed

- **A rule on the body did nothing when body capture was off** (the « Quiet observation »
  profile): a mock or a replacement silently stopped applying. The stream is now opened for
  such a rule; it applies, and nothing is recorded.
- **The templates targeted `exemple.com`**, a real domain that belongs to someone, instead of
  `example.com`, reserved for examples (RFC 2606). The redirect template also dropped the
  path (`https://api-recette.exemple.com/` for every address): it now keeps it with `$1`.
- **A rule made from a template, copied or added was named in French on an English screen**,
  and so was the mocked body of the JSON template.
- **French left on English screens**: forty one-line messages (« Regles copiees », « Modele
  ajoute »…) that reached the translator by a detour; the titles of « Try everything »'s
  results; the stream number and the readings title, assembled before translation.
- **The help and the tutorial gave stale numbers**: 138 transformations, « five templates »,
  « twenty-one families of tools », « thirty-three headers ». They now give 140, twelve,
  twenty-six tools in six families and thirty-four, and a test recounts them.
- **More French on English screens, older than 5.9**, found by rendering the Rules view with
  a card for every action: the empty choice of the Method and Resource type lists (« toutes »,
  « tous »), the tooltips of the move-up and move-down buttons, the labels of the redirect and
  find-and-replace editors; the « Encadrement » line of the response protections (Framing);
  and the tooltips of « Import a HAR file » in Settings and of the marker button in the
  Internal log.

- **The comparison with Firefox's network panel was unfair, and in places false.** It denied
  the panel a stack trace and WebSocket parsers it has. Every row now states what the panel
  does, from Mozilla's documentation, and what SWIFT adds. « No browser does this » is gone
  from the description of the digest check: it could not be proven.

### Tests

- `tests/parite.test.mjs` (new suite, 98 checks): the URL-parameter rule and its single pass,
  also after thirty values have been put through Node's `URL`, which follows the same
  standard as the browser, and two parameter rules applied together; No Caching and Block
  Cookies against Charles's documentation, both on the same request, and headers present
  twice; files loaded into a mock — UTF-8, Latin-1, BOM, ZIP, PNG — served with their exact
  bytes; a throttle or a mock without a value, and a malformed rule from an imported file that
  does nothing rather than break the request; the templates on `example.com`, named in English
  on an English screen; defang and refang against CyberChef's examples and against its own
  expressions on 60,000 random texts, and hostile texts under 300 ms; the throttle on a
  simulated clock — one second of credit at most, a page gone, a stream suspended and resumed —
  then in the real stream filter with real timers; a mock and a throttle that apply with body
  capture off.
- `tests/images.test.mjs` (new suite, 106 checks): a JPEG whose EXIF tags were written by
  Windows GDI+, compared with what GDI+ reads back; XMP; a PNG reloaded by GDI+; a WebP encoded
  and decoded by Chrome (`tests/vecteurs-images.json`); files truncated at every byte and
  random bytes; files built to stall the reader — NUL-filled comments and EXIF tags, a `zTXt`
  bomb, unclosed XMP, thousands of blocks of every kind — read in under a second, long values
  cut and said so; a `UserComment` read whole, in any script and in the byte order of the file;
  a GPS time written as text; every error
  message translated; the tool and the Response tab block in both languages.
- `tests/navigateurs.test.mjs` (new suite, 67 checks): the 428 test strings of ua-parser-js
  1.0.41 (`tests/vecteurs-ua.json`, MIT): no browser, system or engine named wrongly, and at
  least 61, 22 and 11 named; frozen versions never given as real ones (macOS, Android, iOS 26);
  Safari only on Apple's systems; crawlers that write no version recognised, a phone called
  CUBOT and the JavaFX browser not taken for robots; hostile strings of 100,000 characters read in milliseconds; client hints and
  Microsoft's thresholds; the Headers tool and the detail block in both languages, every
  label translated.
- `tests/ui-load.test.mjs`: the help and the tutorial, in both languages, must give the right
  number of transformations, analysed headers, rule templates, tools and families; every
  label of the rule editor must have its translation; the website must state the numbers of
  the code, run no script and load nothing from anyone else. Its source-reading helpers moved
  to `tests/sources.mjs`, shared with the language suite.
- `tests/langue.test.mjs`: every one-line message, every button tooltip and every name of
  the response protections must have its English translation; the twenty-five toolbox
  panels are rendered in both languages; and the Rules view, with a card for every action and
  every template, is rendered in English: any text the translator does not know — a single
  word included — fails, a positive control proves such a word would be seen, and a Throttle
  card without a value says the 50 kB/s the engine applies.
- `tests/rendu.test.mjs` renders the twenty-five panels against its hostile inputs.

4038 assertions across twenty suites, plus six browser audits.

## [5.8.0] — 2026-10-29

One public key, every form; SWIFT in the language of whoever uses it; and the author credit is
now D4RK.

### Added

- **Public key** — a new toolbox tool, the twenty-fifth. Paste a public key in any form —
  PEM (SubjectPublicKeyInfo or PKCS #1), a certificate, a JWK or a whole key set, an OpenSSH
  line or a whole `authorized_keys` file (options and comments included), base64 DER — and
  get all the others back: PEM, PKCS #1, JWK, OpenSSH line. With them, the **`pin-sha256`
  pin** (RFC 7469 §2.4), the **OpenSSH fingerprints** in SHA256 and MD5, the **JWK thumbprint**
  (RFC 7638), the **key identifier** a certificate carries (RFC 5280 §4.2.1.2, method 1) and the
  certificate's SHA-256 fingerprint. Keys pasted together are compared: the same key in two
  forms is recognised. RSA, ECDSA P-256 / P-384 / P-521, Ed25519 and Ed448 (which has no
  OpenSSH form, and says so). A private key is refused.
- **Security tab**: each certificate gets a button that shows every form of its key, and the
  public key fingerprint Firefox reports is labelled as what it is, the `pin-sha256` pin.
- **The language of whoever uses SWIFT.** A new install follows Firefox's language: French in
  a French Firefox, English everywhere else — it used to start in French for everyone. A
  language already chosen is kept. Settings → Interface → Language now offers « Firefox's »
  first, then French and English.

### Changed

- The author credit is now **D4RK**: the console and popup headers, the toolbar button's
  title, the help, the manifest and package author, the author of exported files and the
  comment of exported HAR files, the README and every source file header. The add-on ID
  stays `swift@neoz`: it is permanent, and a new ID would make Firefox treat SWIFT as a
  different add-on.
- **Everything SWIFT writes follows the interface language**: the right-click menu (renamed as
  soon as the language changes), the critical alert notification, the rule « Block <host> »
  made from the right-click menu, and every exported file — findings report, CSV, HAR and
  sanitised HAR, Postman collection, generated code and Markdown sheets. Dates follow the
  regional format of Firefox. The `_swift` field of a HAR keeps each record exactly as
  stored, so a re-import restores it unchanged.
- **A CSV that opens with a double click**, wherever you are: its separator is a semicolon
  where the regional format writes decimals with a comma, a comma where it uses a point. A
  cell that contains the separator is quoted.
- **Keyboard shortcuts** are described in Firefox's language in « Manage Extension
  Shortcuts » (`_locales`); they were in French for everyone.
- **The demonstration is now a three-minute tour in eleven chapters** (`docs/demo.mp4`,
  `docs/demo.gif`): the table and its search, every tab of the detail panel, the findings, the
  palette, every view, ten toolbox tools fed with real values, rules and interception, compare
  and export, the settings, both languages and both themes, the four windows, the tutorial and
  the help — each shot captioned with what it shows. The scene it films now feeds the cookie,
  navigation and context logs through the real capture layers, and gives its WebSocket and SSE
  streams the exact shape the kernel records (a ping frame the page cannot see is gone).

### Fixed

- **A CSV cell could run as a formula.** A text starting with `=`, `+`, `-` or `@` — a
  `Content-Type` is chosen by the server — was written as is, and a spreadsheet would run it
  when the file was opened (OWASP, « CSV Injection »). It is now kept as text, behind an
  apostrophe; numbers are untouched.
- An exported HAR announced SWIFT **version 1.0.0**, written by hand, whatever version was
  installed: the version is now read from the manifest.
- **French left on English screens**, found by rendering every tool, view and tab in both
  languages: the navigation log (« onglet 3 / cadre 0 », « ERREUR ») and the notes of the
  navigation and context logs; the stream title; the timestamp readings and their local time
  (now written in the interface language, not the system's); the generator's buttons and its
  sixteen edge cases; the twenty search patterns and their notes; the hash identification
  notes and a UUID's age (« il y a 839 jours »); JWT claim names; the character names in
  Measurements; the Compare context; port descriptions in the URL tool; the titles of « Try
  everything »; a session cookie and the proxy hops in the Headers tool. Each text was either
  shown without being translated, or assembled before translation, which no dictionary entry
  can match.

### Tests

- `tests/cles.test.mjs` (new suite, 221 checks): seven keys made by OpenSSL 3.5, each read in
  every form it has and giving back all the others byte for byte — the PEM and `pin-sha256`
  of OpenSSL, the JWK of Node, the OpenSSH line and fingerprints of OpenSSH 10.3, the
  certificate fingerprint and key identifier of OpenSSL (`tests/vecteurs-cles.json`).
- `tests/ui-load.test.mjs`: the number of toolbox tabs written in words in the help and the
  tutorial, in both languages, must match the toolbox.
- `tests/langue.test.mjs` (new suite, 122 checks): the language a new install picks from
  Firefox's, every exported file without a word of French in English and unchanged in
  French, the CSV separator for ten regions and no formula in a CSV cell, the right-click menu, the notification and the
  shortcuts in both languages, and a HAR exported in English that keeps its truncated bodies
  once re-imported. Checked as well in a real Firefox, add-on installed, in French and in
  English. The twenty-four toolbox tools are rendered in both languages with thirty-one real
  pastes, and a guard reads the whole source: no text is assembled before being translated.
- `tests/rendu.test.mjs`: the three logs are compared in both languages, and a view or a
  tab whose two renderings differ in shape now fails instead of being skipped in silence.
  The toolbox panel list is shared with the language suite (`tests/panneaux-outils.mjs`).
- `tests/core.test.mjs`: the HAR announces the version of the manifest.

3714 assertions across seventeen suites, plus six browser audits.

## [5.7.0] — 2026-10-21

SWIFT now verifies the JWTs a request carries on its own, with the key their issuer
publishes, when the capture holds it — and reads the key sets and discovery documents that
make it possible.

### Added

- **Every JWT a request carries, verified with its issuer's key.** The Headers tab lists each
  token found in the `Authorization` header, a cookie, the address or a body: algorithm,
  designated key (`kid`), issuer, subject, audience, and its dates against the moment of
  capture (already expired, not yet valid). Its signature is verified without pasting
  anything when the capture holds the issuer's key set: the issuer's discovery document
  gives the address of its keys (`jwks_uri`), and the token's `kid` picks the key (RFC 7515
  §4.1.4). The verdict names the key and where it was published; a key set captured
  elsewhere also verifies, and the tab then says that nothing links it to the issuer. A
  token the issuer's own key does not verify is called a wrong signature — a key of another
  issuer proves nothing against it; a token signed with a shared key (HMAC) is
  said to be verifiable only with the server's secret; an encrypted token (JWE) is not
  taken for a signed one.
- **JWK key sets** (RFC 7517) read in the Response tab, key by key — type, curve or modulus
  size, algorithm, use, RFC 7638 thumbprint — with what is wrong: a **private key published**
  in a public set, an RSA key under 2048 bits (RFC 7518 §3.3, §3.5), a `kid` shared by two keys
  of the same type (RFC 7517 §4.5).
- **OAuth and OpenID Connect discovery documents** (RFC 8414, OpenID Connect Discovery 1.0)
  checked: the `issuer` must be the one the document's address designates — both placements
  of `.well-known` for an issuer with a path, a final `/` allowed — or the document must not be
  used (RFC 8414 §3.3, Discovery §4.3); https where required, required members, RS256 among the
  ID token algorithms, PKCE and `S256` (RFC 8414 §2, RFC 7636 §4.2). A button opens the
  captured key set.
- **EdDSA**: `EdDSA` (RFC 8037), `Ed25519` and `Ed448` (RFC 9864) tokens are verified in the
  toolbox and the detail panel, wherever the browser supports the curve; `EdDSA` is noted as
  deprecated by RFC 9864. The toolbox's key field also takes an `oct` JWK for HMAC, and a
  whole key set, from which the key the token designates is chosen.

### Fixed

- The JWT tools upper-cased `alg` before reading it: a token announcing `hs256` was verified
  as HS256. `alg` is case-sensitive (RFC 7515 §4.1.1); such a token is now called what it is,
  an unknown algorithm a conforming server refuses.
- The help and the tutorial said the toolbox had twenty-one tabs; it has twenty-four.

### Tests

- `tests/jose.test.mjs` (new suite, 88 checks), against vectors extracted from the texts and
  verified at extraction (`tests/vecteurs-jose.json`): RFC 7515 Appendix A (HS256, RS256,
  ES256, ES512, the unsecured example), RFC 8037 A.3 and A.4, RFC 9864, RFC 7517 Appendix A,
  RFC 8414 §3.2 and OpenID Connect Discovery §4.2; the choice of a key by `kid`, type, `use`,
  `key_ops` and `alg`; the kernel finding an issuer's keys in the capture; the Headers tab,
  the Response tab and the toolbox in both languages.

3347 assertions across fifteen suites, plus six browser audits.

## [5.6.0] — 2026-10-20

SWIFT now reads, applies and produces JSON patches. And no click is lost any more: typing in
a field and then clicking, or clicking while a view redraws itself, used to need a second
click — and what was typed could vanish under a redraw.

### Added

- **JSON Patch, JSON Merge Patch and JSON Pointer** (RFC 6902, RFC 7396, RFC 6901), read
  without converting a number, so an integer beyond 2^53 keeps its digits.
  - **Request tab**: a body sent as `application/json-patch+json` or
    `application/merge-patch+json` is read operation by operation, in plain words. What makes
    the patch invalid is named — `op` or `path` written twice (RFC 6902 §4), an unknown
    operation, a missing member, a malformed JSON Pointer, a move into one of its own children
    — and so is a `value` or `from` written twice, which RFC 6902 does not forbid but each
    JSON reader may read its own way (RFC 8259 §4): ambiguous, not invalid. A success status
    (200, 201, 203, 204, 205) answered to an invalid patch is pointed out, since RFC 6902 §5
    says it cannot succeed; a 202, which only says the request was accepted, is not.
  - **Toolbox**: a new tool, the twenty-fourth — **JSON Patch**. It applies a JSON Patch to
    the working text, in order and entirely or not at all, naming the operation that failed;
    applies a merge patch; or produces either one from a second document. Removing the whole
    document is refused: RFC 6902 never defines it (erratum 4787, held for a future revision).
    A merge patch that would have to set a `null` says it cannot — in RFC 7396, `null`
    means "remove".
  - **Comparison view**: two JSON bodies are also compared by **structure** — the JSON Patch
    that leads from one to the other, whatever the formatting and the order of members,
    listed in plain words and ready to copy; computed on request beyond a million characters.
- `tools/firefox.mjs`: headless Firefox driven over WebDriver BiDi, with no dependency. The
  interaction audit now runs its gestures in Firefox as well as in Chrome.

### Fixed

- **A click could be lost.** A field is saved when it loses the focus — that is, at the
  press on the next button — and its view redrew itself at once, between the press and the
  release: the button under the mouse was replaced, and the click went nowhere. In the
  toolbox, typing then clicking the next field or button needed a second click. A table row
  clicked while live traffic redrew the table did not open; a button of the Statistics view,
  redrawn every second, could miss a click; so could the sidebar, rebuilt after each saved
  setting. A redraw asked for during a press now waits until the click has landed, and one
  made by the click itself replaces it.
- **What was typed could be lost.** The Interception view redrew itself every second, even
  when nothing had changed: the field being typed in lost the focus, and its filter went back
  to the saved value. The Settings and Rules views redraw after every saved setting, taking
  the focus away from the field just clicked. Every field of a view that redraws itself now
  carries a stable name: it keeps its focus, its cursor and what was typed but not yet saved,
  which is saved when the field is left. Firefox, unlike Chrome, does not save a field removed
  from the page, so this was lost in Firefox only. The Interception view now redraws only when
  its queue or its settings change.
- **The storage purge could almost never be confirmed**: the Statistics view redraws every
  second and rebuilt the button disarmed, so the confirming click only armed it again. The
  two-step buttons of the Rules (*Delete everything*) and Settings (*Restore default settings*)
  views now keep their state across redraws too.
- In the English interface, those two buttons showed their confirmation in French
  (*Confirmer ?*) and came back in French, and the rules JSON editor said
  *N regle(s) enregistree(s).*
- Settings: the result of importing a settings file (*N setting(s) applied*) was erased by
  the redraw that followed it.
- The README stated 161 required files and nine test suites where 5.5.0 had 214 and twelve,
  and ~48,700 lines where it had 49,257; once JSON Patch arrived, it would have said 23
  tools. CONTRIBUTING listed four browser audits out of six. These figures are now counted
  by the tests.
- The tests counted every JavaScript file below the project, including a tool's work copy in
  `.claude/`: a worktree there doubled the module count and failed the suite.

### Tests

- `tests/patch.test.mjs` (new suite, 76 checks): all 112 cases of the community
  `json-patch-tests` suite (Apache-2.0, RFC 6902 Appendix A included), its 4 disabled cases
  too — read losslessly, an `op` written twice is seen; the 15 cases of RFC 7396 Appendix A
  and its §3 example, written byte for byte; the RFC 6901 examples of §5 and §6, its syntax,
  the `~01` decoding order and the key written twice that makes a reference undefined; 3,000
  produced patches applied back to the second document; 3,000 generated patches that give the
  same result, or fail at the same operation, applied at once or operation by operation;
  large inputs under 1.5 s; the equality of RFC 6902 §4.6; 3,000 hostile inputs; the Request tab, the toolbox panel and the Comparison view in both
  languages.
- `tests/saisie.test.mjs` (new suite, 400 checks): the deferred redraw, with real events on
  an `EventTarget`, and a redraw asked for during a redraw of the same view run after it;
  every field of every view that redraws itself named, uniquely and in no other view, under
  seven inputs per toolbox panel; the Interception view redrawn only on change.
- `tests/ui-load.test.mjs`: the README's numbers of tools, required files, test suites and
  lines of code; every suite of `tests/` run by both `npm test` and the build; the suite
  count in CONTRIBUTING.
- `tools/interaction.mjs`: clicks with a real mouse — press, then release — after typing and
  during redraws, in Chrome and in Firefox, where gestures that headless Firefox cannot
  measure (it fires no `blur` or `change` without an active window) are reported as such.

3254 assertions across fourteen suites, plus six browser audits.

## [5.5.0] — 2026-10-13

SWIFT now shows numbers as they were sent, compares texts of any size exactly, and no longer
cuts anything on screen without saying so. A proxy that generated a 502 or 504 itself is
named, with the reason.

### Added

- **The intermediaries crossed** (`Proxy-Status`, RFC 9209): each proxy from the origin to
  you, and the one that generated the response itself — named under the verdict, *Response
  generated by the intermediary ExampleCDN: connection_timeout*. The error is explained from
  the IANA registry (33 types, including `incremental_refused` from RFC 10036), with its
  recommended status and its own parameters (`alert-id` names the TLS alert); `next-hop`,
  `next-protocol`, `received-status`, `details`, and the DNS aliases of RFC 9532, decoded.
  An `error` written as a string, as in the example of §2.1.5, is read and pointed out
  (§2.1.1, erratum 9168). The registry is a **new reference table**, the sixteenth, searchable
  from `Ctrl+K`.
- **Numbers keep their digits.** JSON is read without converting its numbers: the formatted
  body, the comparison, the toolbox transformations, the JSON tree, and the GraphQL,
  JSON-RPC, JWT, RFC 9457 and PHP readers show an integer beyond 2^53 as it was sent —
  `JSON.parse` turns `1234567890123456789` into `1234567890123456800`. The Request and
  Response tabs list, with their JSONPath, the integers a JavaScript client will read
  rounded, and the keys written twice in the same object (RFC 8259 §4).
- **Comparisons without a size limit**: the shortest list of changes (Myers' algorithm,
  linear space), used by both the Comparison view and the toolbox. On huge texts with
  thousands of changes, beyond a search budget, it anchors on the lines that appear once on
  each side (the "patience" principle) and solves the gaps between them: 200,000 lines with
  20,000 changes give the same 20,000 hunks as GNU `diff`, in half a second, and the result
  says it may not be the shortest. The unified format is now
  a real patch — hunks, context, `\ No newline at end of file` — that `patch` and `git apply`
  accept, byte-identical to GNU `diff -u` on its reference cases.
- **CBOR as RFC 8949 defines it**: bignums (tags 2 and 3) and 64-bit integers with all their
  digits, an embedded document (tag 24) decoded, byte strings in diagnostic notation
  (`h'0102'`, `(_ h'01', h'02')`), `undefined` and `simple(n)` written as §8 writes them.
- The Summary's rankings and charts say how many lines they have — *first 15 of 87* — and
  a **Show all** button shows the rest, in batches. The copied summary lists every domain.
- **Tous les chemins / All paths** writes every path, in JSONPath form (`$['a.b'][0]`).

### Fixed

- **The Comparison view could call two different bodies identical.** Beyond 1,200 lines it
  switched to a set difference: a removed line that also existed elsewhere — a `},` in
  formatted JSON — vanished from the result. It also cut the copied comparison at 500
  lines, cut both URLs in the middle (two URLs that differ only there looked the same),
  counted an unknown duration or size as 0, merged repeated headers with commas
  (`Set-Cookie` must not be combined), and wrote "Gauche" and "Droite" in the English
  interface.
- The formatted body view rounded integers beyond 2^53, so the comparison could show two
  different identifiers as the same line.
- JSON-RPC: a response carrying the wrong id was not pointed out when the two ids differed
  only beyond 2^53.
- The toolbox's **unified format** had no hunk headers, so neither `patch` nor `git apply`
  could apply it, contrary to what its comment said; the comparison refused texts over 4,000
  lines, and word by word over 4,000 words.
- The toolbox's JSON transformations rounded large integers, dropped duplicate keys and lost
  a `__proto__` key; *headers to JSON*, *cookies to JSON*, *form to JSON* and *CSV to JSON*
  kept only the last of two values with the same name. *PHP to JSON* rounded 64-bit
  integers.
- CBOR: an integer above 2^53 was refused outright ("length outside safe integers"); an
  indefinite-length byte string was not read, so the rest of the document was misread; the
  value 31 on an integer was read as −1 or 0; `0xf8` followed by a byte below 32, and text chunks
  of the wrong type, were accepted although RFC 8949 calls them ill-formed. MessagePack
  64-bit integers were shown as text, and a timestamp lost its nanoseconds — half a second
  was shown as `.000` — or broke the whole decoding when out of the date range.
- The decoders' placeholders (`(binaire 01 02)`, `(non defini)`, `(valeur simple 16)`) and
  the Protocol Buffers tree were written in French in the English interface and in the
  exported JSON.
- A JWT whose `exp` lies beyond the date range made the whole token unreadable.
- **A name sent by a server or a page could show a JavaScript function.** A header, a
  `Cache-Control` directive, a digest algorithm, a JWT claim, a `Referrer-Policy` token, a
  RateLimit unit, an ALPN identifier, a CSP report field, a SOAP fault element or an XML
  entity called `constructor` or `toString` was displayed as `function Object() { [native
  code] }`, one called `__proto__` as `[object Object]`, and the pasted-headers tool crashed on
  it; in the search, `state:constructor` matched every request. The 33 lookup tables that
  receive such names, and the translation helper, no longer see inherited members.
- A JSON-RPC response without an `id` was shown with "id null"; it now says the id is absent.
- A CBOR bignum was decoded byte by byte, in quadratic time (eight seconds for 200 KB); and
  a document embedded with tag 24 escaped the nesting limit.
- Formatting a large JSON body, and the checks run on every JSON body, built a tree with one
  object per value — hundreds of megabytes for five megabytes of small numbers. They now
  read the text in one pass: memory follows its depth, and a 60 MB body can be formatted.
- Comparing huge texts made of a few repeated lines, beyond the search budget, reported 0 %
  in common where two thirds were shared; the comparison now works slice by slice, and an
  overall figure that is not proven minimal says "at least".
- Searching the reference for "nul" matched the proxy errors that have no fixed status.
- **Nothing on screen is cut without saying so any more**: a multipart part showed its first
  4,000 characters, a body's base64 its first 20,000, a decoding result 4,000, a generated
  code 20,000, a character-set trial 2,000, an XOR candidate 500, all without a way to see the
  rest; pattern findings stopped at 300, the toolbox comparison at 600 lines, the
  reference's **All** search at 60 results, *All paths* at 500 (while announcing 500); a
  Caesar shift copied only its first 400 characters. Long texts now show their start, their
  exact length and a **Show all** button; lists render in batches.
- In the English interface, the "characters shown" count used French thousands separators.
- The Summary computed its time range by spreading the whole capture into `Math.min`, which
  can exceed the engine's argument limit on a very long capture.

### Tests

- `tests/comparaison.test.mjs` (new suite, 156 checks): every detail tab and several tools
  rendered with `constructor`, `__proto__` and `toString` everywhere, in both languages; the
  Comparison view rendered with two requests in both languages; the comparison engine against the
  longest common subsequence on two thousand random cases, 200,000 lines; the unified diff
  against GNU diffutils 3.12 and re-applied on a thousand cases (and on six hundred with GNU
  `patch` 2.7.6, run locally); lossless JSON against `JSON.parse` on twenty thousand texts
  and `JSON.stringify` on three thousand values; the transformations and readers with large
  integers, duplicate keys and `__proto__`; CBOR and MessagePack against vectors generated by
  the Python `cbor2` 6.1.5 and `msgpack` 1.2.3 libraries, the 81 examples of RFC 8949
  Appendix A and its 94 ill-formed sequences; and a guard that fails on any new silent cut.
- `tests/signaux.test.mjs`: every example of RFC 9209 and RFC 9532, the IANA registries of
  proxy error types and parameters against a snapshot, hostile values, the verdict line.
- `tests/ui-load.test.mjs`: the translation check now covers `SyntaxError`, `TypeError` and
  local `erreur(…)` helpers, which it did not see; the README's number of proxy error types.

2767 assertions across twelve suites, plus six browser audits.

## [5.4.0] — 2026-10-12

SWIFT now reads what a server announces in its headers: how long an address will live, how
much quota is left, which links to follow, and what the caches did with the response. Each
reading follows the text that defines it, and every example of those texts is a test.

### Added

- **The future of an address.** `Deprecation` (RFC 9745) and `Sunset` (RFC 8594): the date
  an API is deprecated, the date it should stop responding, the documentation linked with
  `rel="deprecation"` or `rel="sunset"`. A deprecation is a hint, not an outage (§5); a past
  sunset means "at any time" (§3); a sunset before the deprecation is pointed out (§4). The
  forms of the first drafts (`true`, an HTTP date) are recognised and named. Found with
  `tag:deprecie`, gathered in a new Summary ranking, and stated under the verdict.
- **Rate limits.** `Retry-After` (RFC 9110 §10.2.3) as seconds or date, with what it means for
  a 503 and for a redirect; `RateLimit` and `RateLimit-Policy` in the three generations of
  the IETF draft that servers still send — drafts -08 to -11, draft -07, drafts -00 to -06
  (whose first four also carry the policies in `RateLimit-Limit`) —
  each named as such, since it is not an RFC yet; and `X-RateLimit-*`, which no
  specification defines, with the rule used to read its reset value. An exhausted quota, a
  `Retry-After` earlier than the announced window, values served by a cache: said.
  `tag:quota`, `tag:retry-after`. A 429 or 503 now says under its verdict how long the
  server asked to wait.
- **Link headers** (RFC 8288): every link with its relation explained from the **IANA
  registry of link relations — all 134, a new reference table** searchable from the palette.
  Relative targets resolved, `anchor`, `title*` decoded (RFC 8187), the deprecated `rev`
  and links without `rel` pointed out. For `preload`, `modulepreload` and `prefetch`, the
  number of requests to that address in the capture.
- **Alternative services** (`Alt-Svc`, RFC 7838): each alternative in order of preference,
  how long it stays valid once `Age` is deducted, `persist`, `clear`, and whether the
  response already came over the preferred protocol.
- **The caches crossed** (`Cache-Status`, RFC 9211): each cache from the origin to you, a hit
  or why the request went forward, the remaining freshness, whether it stored the response.
  `CDN-Cache-Control` (RFC 9213): what CDNs are told, next to what the other caches are told.
- **Priority** (RFC 9218): the urgency and incremental flag the browser asked for, the
  server's own view, and the values the RFC says to ignore.
- A strict reader for the three HTTP date forms (RFC 9110 §5.6.7). Two other writings are read
  and pointed out — the IMF form with a zone other than GMT, which RFC 9745's own example
  uses, and ISO 8601 — and anything else, or an impossible date, is refused. It does not
  rely on `Date.parse`, whose leniency differs between Firefox and Node.

### Fixed

- The **"Elapsed time"** format of the time column wrote French in the English interface
  ("il y a 5 s"), and durations of a day or more kept the French "j" ("3 j 4 h") in the JWT
  panel and the time tool.
- The Help listed reference tables with figures that had aged (62 statuses, 9 methods,
  129 headers) and left out five tables; it now names every table. The number of tables
  is computed where it is shown, and a test checks the one in the README.

### Tests

- `tests/signaux.test.mjs` (new suite): the HTTP dates against ECMA-262's `toUTCString`
  on five hundred instants; the examples of RFC 9745, RFC 8594, RFC 9110, RFC 8288, RFC 7838,
  RFC 9211, RFC 9213, RFC 9218 and of drafts -11, -07 and -05 of the RateLimit draft; the
  link registry against a snapshot of the IANA registry; the kernel tags, the summary,
  the verdict lines and the Headers tab in both languages. Every reader also takes 3,000
  hostile values and a 200 KB one without throwing, and a response with 5,000 links, or one
  with 10,000 exhausted quotas, draws its tab in under a second.
- `tests/ui-load.test.mjs`: the README's number of reference tables and link relations.

2569 assertions across eleven suites, plus six browser audits.

## [5.3.0] — 2026-10-07

The Summary view now says where bandwidth is wasted — measured, not estimated.

### Added

- **The same addresses downloaded several times**: GET requests answered 2xx from the
  network (not from the cache) for the same URL, ranked by the volume they cost. It may be
  intended (polling) or a missing cache; the view states the fact.
- **The compression possible across the whole capture**, on demand: the kernel compresses
  with gzip every text response served without compression — only when its captured text
  gives back the exact bytes received — and gives the total saving and the largest ones.
- **Domains in error**, next to the other breakdowns.

### Fixed

- **Turning body capture off did not stop fetch and XHR bodies.** The page probes read
  them in every case, and the kernel kept them as a fallback without asking the settings:
  with "Response bodies" off — or the **Quiet observation** profile, which promises
  "metadata only, no content kept" — every fetch and XHR body was still stored. The
  kernel now applies "Request bodies", "Response bodies" and "Resource types without
  bodies" to what the probes send, and the request body cap as well, which they escaped.
  The same profile also left **Server-Sent Events** messages on, content included; it now
  turns them off. Nothing ever left the machine: this was about what stays in memory.
- The **Maximum** profile said "capture everything" but left JavaScript cookies,
  WebTransport and page vitals as it found them. It now turns on every layer except two it
  names: the proxy, which asks for a permission, and worker frames, which change what a
  worker reads from `self.location`.
- In the Statuses chart, **101** (opening a WebSocket) and requests still in progress were
  drawn in red, like errors. They keep the neutral colour.
- Three texts were French in the English interface: a bar tooltip of the throughput chart,
  the alert count of the "most flagged" ranking, and the whole **copied summary**.
- **A request opened from another view stayed off screen.** From the Summary, the alerts,
  the site map or a cURL import, the detail opened but the table kept following the newest
  rows: the selected row was not even drawn. The same happened when walking the table
  with the arrow keys. The row is now brought into view — one row at a time with the
  keys, centred when it comes from elsewhere — and a request hidden by the current filter
  says so instead of opening silently.
- **Reading a request suspends Follow**, and closing its detail resumes it: new rows no
  longer push the open one out of sight. Pressing F or the Follow button stays your choice.
- The **"Follow the stream by default"** setting was saved but read by nothing: the table
  followed in every case. It now applies when the console opens and whenever it is changed.
  A test now requires every setting to be read by the code.
- The **keyboard shortcut sheet** (the ? key) was in French in the English interface. The
  sheet and both help pages now read one list; the help pages had drifted to ten and
  thirteen shortcuts out of seventeen.
- The English help lacked the "Language and comfort" section and the line on resizing
  columns; the help also described three console windows where there are four (the
  detached window was missing). A test now requires both languages to have the same
  sections and lessons, item for item.
- The **simple mode** description forgot the Toolbox, which simple mode keeps. A test now
  checks the sentence against the views actually kept.
- The tutorial's Layers line now names **IM**, the mark of an imported request.
- The Help printed its **bold markers** as is ("\*\*Tutorial\*\*"): only the tutorial knew how
  to render them. Both now share the same renderer.
- In English, labels built by hand kept the French space before the colon ("Maximum :
  Capture everything", "id : 42" in JSON trees, the dock and OTP messages, the quick-filter
  tooltips). Punctuation now follows the language.
- The **copied comparison** of two requests started in French ("SWIFT — comparaison") in
  the English interface.
- The README's settings section described three profiles that do not exist ("Full",
  "Discreet", "Security") and nine groups out of ten. It is rewritten from the real tables —
  each group with its number of settings, each profile with what it actually changes — and
  a test keeps it in step. The same review corrected three other places: the popup is a
  page of its own, not the console page, and the detached window was missing from the
  surfaces; the analyser section lacked the two GraphQL facts; the code tree lacked three
  kernel files. Tests now hold each of them, and every search criterion, to the code.
- The submission notes for addons.mozilla.org (`docs/amo-listing.md`) said
  `webRequestBlocking` served interception alone. Firefox also requires it to read response
  bodies (`filterResponseData`) and TLS details (`getSecurityInfo`), and the rules use it;
  the notes now say so, and that the listeners change nothing when no rule applies. They
  also named local storage where persistence uses IndexedDB.
- The "WebSocket frames" switch and the frame size limit also govern **WebRTC data channel
  messages and WebTransport datagrams**; their descriptions now say so, and that an SSE
  message follows the limit for received bodies.

### Removed

- The **"Offer the tutorial on install"** setting. Nothing read it, and it could not act:
  no setting exists before the extension is installed. On install, SWIFT opens its Help,
  which points to the Tutorial, as it already did.

### Tests

- `tests/core.test.mjs`: the settings applied to what the page probes send — request and
  response bodies, resource types without bodies, the request body cap.
- `tests/rendu.test.mjs`: Follow mode and the opened row — brought into view, centred from
  afar, one row at a time with the keys, suspended while reading and resumed on close, the
  setting applied when it changes and only then; raw bold markers and the colon's spacing.
- `tests/ui-load.test.mjs`: one shortcut list, translated; both help pages and both
  tutorials item for item; every setting read by the code; the two profiles held to their
  promise; the README's settings groups, profiles, search criteria, analyser facts and
  kernel files held to the code.
- `tools/defilement.mjs`: a request opened from another view among 20,000 rows, then walked
  with the arrow keys in a real browser. On the previous code it reports five anomalies.

2404 assertions across ten suites, plus six browser audits.

## [5.2.0] — 2026-10-06

Simpler to read: every request now opens on a one-sentence verdict. And three readings
that only existed as reference entries until now.

### Added

- **The verdict in one sentence**, at the top of the Summary tab, with a button to the tab
  that holds the details: *Succeeded: 200 OK, in 168 ms*, *Refused by the server: 403
  Forbidden*, *Network failure* with the meaning of Firefox's error, *Blocked by the
  “Trackers” rule*, *Response mocked by a rule*, *Redirected to …*, *Not modified (304)*, an
  RFC 9457 problem's title — and, rather than "succeeded", *Response 200, but 1 GraphQL
  error in the body* (likewise for JSON-RPC errors and SOAP faults). A second line counts the
  security alerts. Nothing is guessed: each verdict reuses a reading proven elsewhere, in a
  fixed order (a blocked request has no status; a 200 carrying an error is not a success).
- **Where a request comes from**, as Firefox declares it (W3C Fetch Metadata):
  `Sec-Fetch-Site`, `-Mode`, `-Dest` and `-User` in plain words — same origin, same site or
  another site; navigation, CORS or no-CORS call; image, script, fetch…; triggered by the
  user or not. An unknown value is shown as is, with no meaning invented.
- **`Clear-Site-Data`**: what a response makes the browser erase — cache, cookies, storage,
  open pages, Client Hints — with a value outside the grammar or unknown to the
  specification, and a response served without https, which the browser does not process.
- **Source maps (ECMA-426)**: a script or stylesheet that announces one — `SourceMap`
  header, which wins, the deprecated `X-SourceMap`, or a `sourceMappingURL` comment (the old
  `//@` form named) — shows the map's address, resolved against the file; an embedded
  `data:` map is said as such. Tagged `source-map`. Announced is not reachable: the map is
  not downloaded.

### Tests

- `tests/protocoles.test.mjs`: every kind of verdict, including the order of precedence;
  the values of each Fetch Metadata header from its specification; Clear-Site-Data's six
  types, its grammar and the https rule; source-map precedence, resolution and forms.

2084 assertions across ten suites, plus six browser audits.

## [5.1.0] — 2026-10-06

More API readings, each checked against the examples of its own specification — and two
checks on bodies that no browser makes.

### Added

- **JSON-RPC 2.0 over HTTP.** The method is written next to the path, like a GraphQL
  operation, with an *RPC* column, a quick filter chip and the `rpc:` search. The Request
  tab shows each call — method, id or notification, parameters —, the Response tab each
  result and error with the meaning of the standard codes. Facts: errors behind an HTTP 2xx,
  a notification that got a response (§4.1), a request left without a response in a batch
  (§6), an empty array returned for a batch, a response whose id is not the request's,
  invalid elements counted rather than dropped. The meaning of the standard error codes comes
  from the same table as for JSON-RPC in WebSocket frames.
- **SOAP 1.1 and 1.2.** The envelope is recognised by the namespace of its root element:
  operation and its namespace, `SOAPAction` or the `action` parameter of
  `application/soap+xml`, header blocks; in the response, the fault — code, subcode,
  reason, actor, node, role, detail — and the SOAP 1.1 rule that a fault is served with
  HTTP 500. No status rule is claimed for SOAP 1.2. The XML reader is the one SAML already
  used, now shared.
- **HTTP problems (RFC 9457).** An `application/problem+json` response is read member by
  member — type (about:blank when absent), title, status, detail, instance, extension
  members — and its `status` member is compared with the status actually served, which
  §3.1.2 requires to be the same.
- **Body checks.** A body announced as JSON that is an HTML page, XML or empty; JSON served
  as `text/html`; an image whose bytes are those of another format (PNG, JPEG, GIF, WebP,
  AVIF, ICO, BMP signatures). For text served without compression, **what gzip would have
  saved, measured** by compressing the bytes received — and only when the text gives back
  those exact bytes.
- **`security.txt` (RFC 9116).** When the browser loads one, it is read field by field and
  checked: Contact and Expires present, Expires once, in RFC 3339, not past and less than a
  year away, https addresses, the loading address among the Canonical ones, https,
  `text/plain`, its place under `/.well-known/`, an OpenPGP cleartext signature (recognised,
  not verified). Tagged `security-txt`.

### Tests

- `tests/protocoles.test.mjs`: every JSON-RPC exchange of §7 of its specification, the
  SOAP 1.1 Note and SOAP 1.2 Primer examples, the RFC 9457 and RFC 9116 examples, hostile
  and truncated envelopes, and the measured gzip decompressed back to the identical text by
  `node:zlib`.
- The interface suite now checks the label and tooltip of every table column.

2042 assertions across ten suites, plus six browser audits.

## [5.0.0] — 2026-10-06

INTERCEPTOR becomes **SWIFT**: a new name, a new logo and a new interface — and three readings
of traffic that browsers do not offer: the GraphQL operation behind each call, the reports
the browser sends on its own, and an OpenAPI description of the API calls seen.

### Changed — read before upgrading

- **The add-on is now called SWIFT and its ID is `swift@neoz`** (it was
  `interceptor@neoz`). Firefox treats a new ID as a new add-on: an installed 4.x copy does
  not update in place — remove it, then install 5.0. Settings and the persisted session live
  in the browser's storage of the old ID: to bring the settings over, export them from 4.x
  (Export → *Export settings*) and paste the file into the import field of the Settings view
  in 5.0.
- The package is `swift-<version>.xpi`, the replay and probe headers are
  `X-Swift-Replay` and `X-Swift-Probe`, and SWIFT's own HAR field is `_swift`. **A HAR
  exported by an earlier version (`_interceptor`) is still restored in full.** The
  repository keeps its address.
- **A new logo**: an "S" drawn as two opposing arrows — the request leaving, the response
  coming back — on a blue-to-violet tile, legible down to 16 pixels.
- **A new interface.** Navy-tinted surfaces and a single indigo accent taken from the logo, in
  both themes; one set of original line icons for the navigation and the icon buttons,
  instead of Unicode symbols that changed shape from one font to another and sometimes
  turned into colour emoji; a capture button that shows its state by its colour; a
  magnifier in every search field; column labels in small capitals; the open view marked with
  the logo's gradient. Every text and background pair is still measured against WCAG 2.1,
  now 55 pairs per theme instead of 49.
- **Severity "high" is orange**, no longer the accent colour: a selected row and a
  high-severity finding could not be told apart.

### Added

- **GraphQL over HTTP.** Every GraphQL call looks the same on the network — `POST /graphql`,
  status 200. The operation that runs now has **its own column** and **search filter**
  (`gql:mutation`, `gql:GetUser`) and a quick filter chip. The Request tab reads the four
  forms (URL parameters, JSON body, batch, file-upload multipart form), picks the operation
  the way GraphQL's GetOperation does, and names a document with several operations and no
  `operationName`, or an `operationName` that names none. An Apollo persisted query is
  shown with its hash, **recomputed with SHA-256** against the text sent with it. The
  Response tab gives the real verdict — complete result, partial result, execution error,
  request error (GraphQL §7.1) — every error with its path, position and code, an HTTP 200
  that hides errors, the status rules of `application/graphql-response+json`, and the schema
  an introspection query handed out. A mutation sent with `GET`, which GraphQL over HTTP
  §4.3 forbids, is pointed out along with what the server did. The analyser records two
  facts, never alerts: a mutation executed from a `GET`, and a schema handed to anyone.
  The document reader is checked against **graphql-core**, the Python port of the reference
  implementation, on 27 documents chosen for their traps (strings, block strings, comments,
  default values, directives, fragments).
- **Browser reports.** The `POST`s a browser sends on its own are opened report by report:
  `application/reports+json` (Reporting API) and `application/csp-report` (CSP
  `report-uri`) — CSP violation, network error with the meaning of each of the 30 NEL error
  types, deprecation, intervention, Permissions-Policy violation; a type without a table
  shows its fields as they came. Report-only CSP violations are told apart from blocked
  ones. They are tagged `rapport-navigateur`. The Headers tab reads **report collection**:
  `Reporting-Endpoints` (a structured-field dictionary), `Report-To` and `NEL` — and says
  which endpoints the browser ignores (a value that is not a string, an origin that is not
  secure, a response served without a secure connection), the NEL sampling fractions with
  their defaults, and `max_age: 0`, which removes the policy. Field names and rules come from
  the W3C and WICG specifications, read in their text.
- **OpenAPI 3.1 export.** Export → *OpenAPI 3.1 description of the API calls*: operations,
  path parameters, request and response schemas, statuses and Bearer or Basic
  authentication, ready for Swagger UI, Redoc, Postman or a client generator. It holds what
  crossed the network and says so: a path segment becomes a parameter only when shaped like
  an identifier (integer, UUID, 16 or more hexadecimal digits), a query parameter is never
  marked required, a truncated body is not read, and **no captured value is copied into the
  document**. One origin per document; the export says which one, and how many calls to other
  origins it left out. Checked with **openapi-spec-validator** (`tools/verifier-openapi.mjs`
  and `.py` redo the check).
- **JSON to JSON Schema 2020-12** in the toolbox (138 transformations): from one document or
  several examples in JSON Lines. A property is required only when present in every example,
  a format (date-time, date, uuid, uri) is claimed only when every value matches it, and a
  value too large to be read in full gets no constraint rather than a false one. Every
  example is accepted by its schema under **jsonschema** (Draft 2020-12, formats checked) —
  a 300,000-element array included.

### Fixed

- **The text of the primary button read at 3.26:1** on the dark accent, below the 4.5 that
  WCAG asks of text of that size, and the armed *Delete* button at 2.86:1. The white was
  written straight into the stylesheet, where the contrast test could not see it; solid
  fills are now tokens of their own, and the test measures the text on them.
- **The time column cut the time** (`17:07:39.9…`) as soon as the text size was above 100%:
  the default column widths did not follow the text. They do now; a width dragged by hand
  stays the one you chose.
- **The open view lost its highlight in the navigation** after any change of setting —
  switching the language, the simple mode. It is kept, and screen readers are now told which
  view is open.
- The icon buttons of the detail panel had no name for screen readers; the pin button now
  announces whether the row is pinned. Its tooltip, and those of the throughput chart, were
  French in the English interface.
- **Seventeen more texts were French in the English interface**: the popup's *Full
  console* and *Sidebar* buttons and two of its tooltips; in the console, the tooltips of the
  capture button (both states), *Follow*, *Compare*, *Block*, the language button, the saved
  filters, the search help and the *bodies* box, and four names read by screen readers
  (navigation, request table, detail tabs, placement). They were set by small helpers or
  written in the HTML pages, where the translation check did not look. It now reads both:
  every text of the pages must have its translation and be set again by the script.
- At start-up, the throughput chart drew **a solid block**: a single measurement filled the
  whole width, as if thirty seconds of traffic had been seen. Each second now has its own
  bar.
- The toolbox family names used a colour that does not exist (`--muted`), so they were drawn
  in the body text colour.
- The method in the detail header showed in grey instead of its colour.
- The popup screenshot of the documentation was cut on the right: it was taken at 380 × 560
  pixels, the popup measures 420 × 600.
- The manifest now declares that SWIFT collects no data
  (`data_collection_permissions: none`), which addons.mozilla.org requires of every new
  extension; Mozilla's linter reports no error on the package.

### Tests

- **`tests/protocoles.test.mjs`**, a tenth suite: GraphQL documents compared with
  `graphql-core` (`tests/vecteurs-graphql.json`), the Apollo persisted-query example, the
  four transport forms and the facts about responses; browser reports and report
  collection, with the field names of the specifications; JSON Schema inference and the
  OpenAPI export. `tools/verifier-openapi.mjs` and `.py` check the export with
  `openapi-spec-validator` and `jsonschema`.
- The contrast test measures the text of solid buttons and of a selected row: 55 pairs per
  theme.
- The interface suite reads the labels set by helper functions and every text of the HTML
  pages, which must be translated and set again by the script.
- The display audit refuses a truncated column header — even with an ellipsis — runs at 1280
  pixels as well, and can run in French (`--lang=fr`).

1956 assertions across ten suites, plus six browser audits.

## [4.6.0] — 2026-09-29

Three readings of traffic that no browser offers, each verified against an independent
reference — and an English interface that no longer shows French: about a hundred places
in the page, and the 290 error messages.

### Added

- **HTTP message signatures (RFC 9421).** When a request or a response carries
  `Signature-Input` and `Signature`, the Headers tab shows what the signature covers and its
  parameters, rebuilds **the exact signature base** from what Firefox reported, and verifies
  it with a key you paste: RSA-PSS, RSA PKCS #1 v1.5, ECDSA P-256 and P-384, Ed25519 (from
  Firefox 129) and HMAC. Request components covered by a response (`;req`), strict
  structured-field serialisation (`;sf`), dictionary members (`;key`) and byte-wrapped fields
  (`;bs`) are handled. What cannot be rebuilt — a trailer, a header Firefox did not report, a
  parameter repeated in the URL — is named, so a false "invalid" is never shown. Facts:
  nothing covered, content not covered by a digest, expired or created after the capture, a
  symmetric algorithm, a label present in only one of the two headers.
- **Passkeys (WebAuthn).** A registration or a sign-in in a request body is opened: signed
  origin and challenge, the domain fingerprint `rpIdHash` — recomputed to name the domain it
  matches —, the presence and verification flags, a synced key, the signature counter, the
  authenticator model (AAGUID), the attestation format and the public key (COSE, copied as a
  JWK). A sign-in signature is **verified automatically** with the public key of the
  registration when that registration was captured, or with a key you paste, and its
  challenge is traced back to the response that issued it — the kernel searches the bodies,
  which the interface never holds. Server options are read as well: a challenge shorter than
  16 bytes, user verification "discouraged".
- **DNS over HTTPS (RFC 8484).** Queries (`?dns=` or `application/dns-message`) and answers
  are decoded record by record — A, AAAA, CNAME, NS, PTR, DNAME, MX, TXT, SOA, SRV, CAA,
  HTTPS / SVCB, DS, DNSKEY, RRSIG, and any other type in the generic RFC 3597 form — with the
  EDNS options: client subnet, padding, cookies, and extended DNS errors named from the IANA
  registry. *Open in the toolbox* lands on the message already decoded.
- **Two toolbox transformations**, DNS message and WebAuthn decoding. Neither runs under
  "Try everything": twelve arbitrary bytes make a DNS header and thirty-seven an
  authenticatorData, so proposing them would be a false lead — the help says so.
- **A public key can be pasted as it comes**: PEM (`PUBLIC KEY`, or `RSA PUBLIC KEY` in
  PKCS #1 form), a certificate — the first of a pasted chain —, bare base64, or a complete
  JWK pair, of which only the public part is used. This holds wherever a key is asked for,
  JWT and detached signatures included.

### Fixed — the English interface

- **About a hundred places showed French in the English interface.** Sentences built by
  concatenation (`12 caracteres`, `3 requetes reanalysees`, `Rapport ecrit — …`, the counts
  of the Alerts, Compare, Logs and Live streams views), and buttons, tooltips and
  placeholders written straight into the page — the body viewer's *Formatted*, *Raw*, *Copy*
  and *Toolbox*, the whole Replay panel, *Copy the base64* on a binary body.
  None of them could reach the translator: no dictionary entry matches half a sentence.
  They are templates now, and the interface suite reads every call to refuse a new one.
- **Error messages were French in both languages**: a decoder that refuses an input says why
  (`caractere invalide dans le base32 : 9`), and of the 290 messages of the interface, one
  had a translation. They all do now — the 223 fixed ones through the dictionary, the 67
  that carry a value through templates with holes (`te()`), so the example reads *invalid
  character in the base32: 9*. The suite refuses a new message without one.
- **The contributing guide announced five test suites** (there were eight; there are nine).

### Tests

- **`tests/decodeurs.test.mjs`**: every example of RFC 9421 — signature bases identical byte
  for byte, signatures verified with the published keys, a tampered base refused —, every
  case where a base cannot be rebuilt, the strict RFC 9651 serialisation, WebAuthn
  ceremonies made by Yubico's `fido2` in ES256, EdDSA and RS256, DNS messages made by
  `dnspython` and the RFC 8484 example, and hostile inputs.
- The render suite renders each new section in both languages; the interface suite refuses a
  displayed text written in the page or built by pieces, and an error message without a
  translation.
- The browser audits no longer fail before starting when headless Chrome is slow to open its
  first tab.

1788 assertions across nine suites, plus six browser audits.

## [4.5.0] — 2026-09-24

Security tools that read what the traffic already shows — each a fact with its source, and
an alert only where a weakness is provable.

### Added

- **Response protections.** For every response, in the Headers tab: HSTS (and whether Firefox
  already enforces it for the host, from the preload list or an earlier visit), CSP — from the
  header or a `<meta>` tag of the document —, framing protection (`frame-ancestors` wins over
  `X-Frame-Options`, and `ALLOW-FROM` is said to be ignored), `nosniff`, the effective
  Referrer-Policy (Firefox's default when none is set), Permissions-Policy, COOP / COEP / CORP and
  cross-origin isolation, and what the server says about itself. **Facts, never alerts**: a
  missing protection is not a vulnerability by itself.
- **A CSP derived from what the page actually loaded**, ready to try in Report-Only — and what
  the network cannot show, stated plainly: inline code and `eval()`, `base-uri`,
  `form-action`, `frame-ancestors`, and whatever was not loaded during the capture.
- **OAuth 2.0 / OpenID Connect**: authorization and token requests, token responses — flow,
  PKCE, `state`, `nonce`, redirect URI — checked against RFC 6749, RFC 7636 and RFC 9700. No
  secret is ever reproduced: its presence is stated, not its value.
- **SAML 2.0** in both bindings, decoded — issuer, subject, audience, validity at capture time,
  and **which element is signed**: the response, the assertion, or nothing. The XML is read
  structurally, so each signature is placed in its real parent. SHA-1 is named where it is
  used. Also in the toolbox, as a transformation. The message comes from the network, so it is
  read in a single pass — a hostile one cannot freeze the tab — and a DEFLATE bomb is stopped
  at 4 MB.
- **Subresource Integrity** hashes for scripts and stylesheets, computed on the exact bytes the
  page received, with a ready `integrity` tag.
- **CSP nonce reused** — the one new **alert**: the same nonce in the CSP of two distinct
  responses. Cached responses and `304`s are not counted, nor the same HAR imported twice.
- **Facts, not alerts**: a request parameter that comes back verbatim in the response (and
  whether its special characters came back unescaped), and a redirect that leads exactly to a
  parameter's value. The search is bounded; a count past the bound is shown as a minimum
  (`1000+`).

### Fixed — values that were not true

- **The analyser could miss what a response body contains.** It ran when the request completed,
  and the stream filter can deliver the body after that — its end-of-stream is signalled
  separately and decompression is asynchronous. Nothing re-ran it, so a secret in that body
  went unreported. The analysis is now redone when the body arrives, as it already was for a
  body reported by the page probe.
- **Content-Digest could report a false mismatch.** The check re-encoded the stored *text* of the
  body. That text is decoded, stripped of its BOM, sometimes converted from another character
  set — and when the server compressed the response, the digest covers the compressed stream,
  which Firefox decodes before any extension sees it. Digests are now checked at capture time
  on the exact bytes received: a match proves itself, a mismatch is asserted only for a
  response that was not compressed, and otherwise the tab says why there is no verdict. A
  request body is only verified when its text is proven to reproduce the bytes sent.
- **A compressed body could exhaust memory.** When a body still reaches the extension
  compressed, the extension decompresses it, and nothing capped the result: a megabyte of gzip
  can unfold into a gigabyte in the background page. Decompression now stops at 64 MB and keeps
  the stream as received, marked not decompressed.
- **The help said Firefox decodes Brotli before the extension, as if gzip were not.** Firefox
  decodes every content coding before any extension sees the body; the help now says so, and
  that the compressed stream itself is not seen.
- **Sentences of the detail panel, Comparison, the logs and Live streams stayed French in the
  English interface**, with the values *yes*, *in flight*, *SameSite missing* and the colour
  names: they were written into the page without going through the translator. The render suite now compares every detail tab in
  both languages.
- **The built-in help gave wrong counts**: 121 transformations (there are 135), eleven timestamp
  origins (fourteen), twenty-four analysed headers (thirty-three). The showcase image computes
  its count from the catalogue instead of a number written by hand.

### Tests

- **`tests/securite.test.mjs`**: the analyser's facts and the nonce alert, digests on the real
  bytes (gzip made by `node:zlib`, hashes by `node:crypto`), request-body exactness, every
  protection, the derived CSP, OAuth and SAML in both bindings — including hostile SAML input,
  DEFLATE bombs and the bounds of the analyser.
- The translation checks now cover alert titles and proofs, and every template of the new
  tools; the render suite checks that each new section appears where it should, and fails on
  a tab that throws instead of skipping it.

1547 assertions across eight suites, plus six browser audits.

## [4.4.0] — 2026-09-23

Everything this release adds follows one rule: **show what the browser actually measured
or sent, and say so when it did not**. Several things the console displayed were not true,
and they are fixed here too.

### Fixed — values that were not true

- **Network timing invented a "sending" phase.** The probe computed `send` with the same
  formula as `wait`, so the waiting time appeared twice and the total was wrong. The browser
  does not expose when a request finishes sending; that phase is now reported as not
  measured, and the tab says it is included in *Waiting for the first byte*.
- **Resources from another origin showed 0 ms of DNS, 0 bytes, and seconds of "receiving".**
  When a response carries no `Timing-Allow-Origin`, the browser zeroes the timestamps and
  sizes it exposes to the page. Those zeros were displayed as measurements, and
  `receive` became the absolute clock — 1219 ms for a 25-byte file in the new audit. The
  probe now recognises the mask: the Timeline tab shows the total duration, which is always
  provided, and states that the detail is hidden — naming the cause only when the captured
  headers prove it.
- **TLS was counted twice.** The connection phase already contained the TLS handshake, which
  was then added again. Phases are now disjoint (TCP, then TLS); the HAR export puts TLS back
  inside `connect` as HAR 1.2 requires and no longer adds it to the total, and the HAR import
  does the reverse.
- **A certificate's DNS names were cut at 24 characters.** The certificate summary read the
  names from a 24-byte preview, so `api.long-subdomain-for-tests.example.com` appeared
  truncated, as if it were complete. IP addresses appeared as hexadecimal.
- **`CA:FALSE` was never shown.** It is encoded as two bytes that the reader skipped, so every
  ordinary server certificate lost its "certificate authority: no".
- **False WebSocket labels.** Any text starting with a digit from 0 to 6 was read as
  Engine.IO: `2024-09-23` became a *ping*, `3` a *pong*. A chat message `ERROR` or `ABORT`
  became a STOMP frame, and a batched WAMP frame became *SignalR type undefined*. Each reader
  now requires the exact form its specification defines.
- **Binary frames were given a single arbitrary format.** When several decoders accepted the
  same bytes, only the first was named. All of them are now named, and on a connection whose
  negotiated subprotocol is `mqtt` or `wamp.2.msgpack`, the frame is read as that protocol
  instead.
- **Seven filter fields lost what was typed**: five kept only the first letter, two lost the
  focus after a pause. *Live streams*, the three logs,
  *Sites and paths*, the internal log and the toolbox reference rebuilt their own filter
  field on each keystroke: the focus left with the old field, so typing `abc` gave `a`, or
  the field lost the focus after a pause. The focus and cursor are now kept across redraws.
- **Reading a live session was impossible.** *Live streams* and *Security* redraw on every
  traffic change, and *Live streams* also on every refresh while following a session; each
  redraw recreated the scrolling pane, sending the reader back to the top several times a
  second. The reading position is now kept — measured at 6,000 px into a 3,000-frame
  session. Choosing another stream, direction or filter still starts from the top.
- **Live streams slowed down on long sessions.** Every message was built at once, and every
  redraw re-read every frame of the session. Messages are now drawn in batches as you
  scroll, like the detail panel, and a frame's reading is computed once. Recognising
  subprotocols is also cheaper: 20,000 plain-text frames now take 39 ms instead of 3.9 s,
  because a reader that cannot match a frame no longer throws an exception to say so.
- **Much of the English interface was still in French.** Text that reaches the translator
  through a variable was invisible to the translation checks: the TLS session block, the
  page-probe block, all 12 HTTP cache explanations, the freshness verdict, all 31 CSP
  directive meanings and the timeline phase names. All are translated, and two new checks
  make the gap impossible to reopen.

### Added

- **Eight more WebSocket subprotocols, read by their specification**: GraphQL over
  WebSocket (`graphql-transport-ws` and Apollo's older `graphql-ws`, with the operation
  name), JSON-RPC 2.0, WAMP (JSON, batched, MessagePack, CBOR), SockJS (and the STOMP it
  carries), Phoenix Channels, Action Cable, Pusher, and binary **MQTT 3.1.1 / 5**, packet by
  packet — the version is read from the connection's own `CONNECT`, and an MQTT password is
  reported by its length, never its value.
- **No label without proof.** A reading appears only when its form cannot belong to anything
  else, or when the connection says so: the subprotocol the server negotiated, or a URL such
  as `/socket.io/?EIO=4` or `/123/abc/websocket`. The Streams tab now also shows the
  **negotiated subprotocol**, which the probe captured but the panel never displayed, and
  which protocol the connection designates, and by what proof.
- **Every certificate of the chain, read in full** from its DER bytes, like Firefox's own
  certificate viewer: covered names by type, key algorithm and size, usages, CA flag, the
  declared validation level (DV, OV, IV, EV), OCSP and CRL locations, the issuer's
  certificate, key identifiers, and the embedded Certificate Transparency proofs with their
  log and timestamp. The toolbox and the Security tab share one renderer; a click copies the
  PEM or opens it in the toolbox.
- **Firefox Network Monitor search criteria**: `has-response-header:`,
  `has-request-header:`, `set-cookie-name:`, `set-cookie-domain:`, `set-cookie-value:`,
  `larger-than:`, `is:running`, `is:cached`, `is:from-cache`, `regexp:`, plus Firefox's
  names for criteria that already existed.
- **The status seen by the page** (`responseStatus`), when the browser exposes it — the only
  status available for a response served by the cache or a Service Worker.
- **`tools/minutage.mjs`**, a browser audit: a same-origin resource with a known server
  delay and two cross-origin resources, with and without `Timing-Allow-Origin`.
- **`tools/interaction.mjs`**, a browser audit that types into every filter one key at a
  time, and reads through redraws on a 3,000-frame session.

### Tests

- **`tests/lectures.test.mjs`** (166 assertions): HAR timing rules, every subprotocol and
  **every text that must receive no label**, MQTT packet by packet, and the certificate
  reader cross-checked against the OpenSSL X.509 parser built into Node.
- The translator can now report every text it could not translate; the render suite uses it
  while rendering everything in English.

1384 assertions across seven suites, plus six browser audits.

## [4.3.0] — 2026-09-17

### Added

- **A WebSocket session that is still receiving now grows as you watch it.** The detail
  panel was drawn when you opened a row and nothing refreshed it: `onDelta` redrew the
  *views*, never the open panel. To see what had arrived since, you had to close the row and
  open it again — which, for a game or a market feed, meant never really seeing it.

  Frames are **appended**, not redrawn. Redrawing would restart the batch render and send
  the reader back to the first 150 of them; on a fifty-thousand-frame session, "following"
  would have meant returning to the beginning at every new arrival.

  And it only follows while you are **at the bottom of the panel**. Someone reading further
  up is never moved under their eyes. It is the behaviour of a log you are tailing, and the
  one the request table already applies with its **Follow** button. At most three refreshes
  a second.

- **The anti-CSP fallback captures WebSocket frames.** When a page's security policy
  forbids injecting a script — which is the case on many games, banks and hardened sites —
  the bridge falls back to Firefox's Xray vision, which does not depend on it. That fallback
  covered `fetch`, XHR and `sendBeacon`, and said so itself: *"WebSocket frames unavailable
  on this document"*. It was true, and it was exactly what was missing for "every site".

  The constructor cannot be replaced there — an exported function called with `new` would
  not return a real WebSocket — but it does not need to be. To receive anything a page must
  register a handler, and there are only two ways: `onmessage` or
  `addEventListener('message')`. To send, it goes through `send`. All three live on the
  prototype and are reachable under Xray.

  **This path exists only in Firefox**: `wrappedJSObject` and `exportFunction` belong to its
  engine. The audits in this repository run in Chromium and therefore cannot exercise it —
  said here rather than left to be assumed.

- **No WebSocket escapes the probe any more, whatever its age.** The `Proxy` on the
  constructor sees everything built *after* us. A connection opened before — a delayed
  injection, a document already alive, a script that ran faster than we did — slipped
  through entirely: neither its outgoing nor its incoming frames.

  Since a page must register a handler to receive, and both ways go through the prototype, a
  connection that escaped us is now adopted the moment it is used. `tools/sockets.mjs` opens
  one **before** loading the probe and checks its frames are captured all the same.

1202 assertions across six suites, plus four browser audits.

## [4.2.0] — 2026-09-17

### Fixed

- **The probes were detectable, and that is a bug in itself.** The promise at the top of
  `content/hooks.js` is that they are *purely passive*. A page that notices `fetch` has been
  replaced is no longer being observed — it is being **changed**. Plenty of sites check
  exactly this and behave differently, or refuse to run, when they find an altered function.

  Measured by having a page take stock of itself, installing the probes, and taking stock
  again:

  | What the page could see | Before | After |
  |---|---|---|
  | `fetch` name, length, prototype | `fetch\|1\|undefined` | `\|2\|object` |
  | `XMLHttpRequest.open` | `open\|2\|undefined` | `\|3\|object` |
  | `XMLHttpRequest.send` | `send\|0\|undefined` | `\|1\|object` |
  | `navigator.sendBeacon` | `sendBeacon\|1\|undefined` | `\|2\|object` |
  | `WebSocket.prototype.send` | `send\|1\|undefined` | `\|1\|object` |
  | `[native code]` in `toString()` | yes | **no** |

  Three giveaways, each enough on its own: the **name** disappeared, the **length** changed
  because the probe declared its own parameters, and a **`prototype`** appeared — a native
  method has none, an ordinary function does, and `delete f.prototype` cannot remove it
  since the property is not configurable.

  The six replaced functions are now built in a form that has no prototype, carry the name
  and length of what they replace, and `Function.prototype.toString` returns the original
  text. The constructors — `WebSocket`, `Worker`, `RTCPeerConnection`, `EventSource` — never
  had the problem: a `Proxy` already forwards its target's name, length and text.

  The presence flag on `window` is non-enumerable now, so page code that walks `window` does
  not trip over a property that would not be there without us.

### Added

- **`tools/transparence.mjs`** — has a page measure itself before and after the probes are
  installed, and compares 42 observations: names, lengths and prototypes, `instanceof` and
  prototype chains, `[native code]`, property descriptors, the type of error thrown by
  malformed calls, subclassing, and return values for awkward call shapes. Anything that
  differs is a finding. It also checks the probes actually ran — an audit that breaks
  nothing because it installed nothing proves nothing.

4.2.0 is the version number that was asked for; it skips 4.0 and 4.1.

1191 assertions across six suites, plus four browser audits.

## [3.13.0] — 2026-09-17

### Added

- **A binary WebSocket frame now carries its bytes.** It used to carry only its size:
  `binary, 42 B`, and nothing else. For a binary protocol — protobuf, MessagePack, CBOR,
  all common over WebSocket — that was everything you got, while the toolbox has been able
  to read all three from the start.

  The bytes are kept now, bounded by the same setting as text (`maxFrameBytes`), and the
  Streams tab reads them: it names the format when one of the three readers recognises it,
  shows the opening bytes in hexadecimal, and a click drops the frame into the toolbox. A
  frame none of them recognises is shown as bytes and nothing more — no format is invented.

  `Blob` payloads are read too, asynchronously, keeping the moment the frame occurred so
  the order stays true.

- **WebRTC data channels are captured.** The probe noted that a channel had been *created*
  and nothing else. A `RTCDataChannel` is exactly a socket: bidirectional, carrying text and
  bytes. Each channel is now a row of its own with its frames — same display, same binary
  reading, same counters — on both sides: the channel the page opens and the one the peer
  opens. It says what it is rather than posing as a WebSocket.

- **WebTransport carries its data.** Open and close were seen; what went through was not.
  Outgoing datagrams are captured by wrapping the writer, incoming ones through `tee()` —
  which splits the stream so the page receives exactly what it would have received without
  us — and stream creation is counted, with its direction.

- **WebSocket frames inside workers**, behind a setting that is **off by default**.

  Worth stating plainly: the **handshake** of every WebSocket was already captured wherever
  it was opened — page, `Worker`, `SharedWorker`, Service Worker — because `webRequest` sees
  it at the network layer. URL, headers, status 101 and timing were never missing. What was
  missing were the **frames** of those opened outside the page context, since the probe
  replaces `window.WebSocket` and a worker has its own `self.WebSocket`.

  Reaching inside means loading the worker script from a Blob that installs the probe first.
  One thing then changes and the page can see it: `self.location` becomes the Blob URL.
  Relative resolution is corrected — `importScripts`, `fetch` and `XMLHttpRequest` resolve
  against the original URL — but a worker that reads `self.location` itself will see
  something else. Hence the setting, off by default, saying what it costs. If the Blob is
  refused, by a strict `worker-src` policy for instance, the original URL is used and the
  site starts normally, simply without the probe.

- **`tools/sockets.mjs`** starts a real WebSocket server — RFC 6455 handshake and framing,
  fifty lines, no dependency — and proves all of the above against it: a connection from the
  page, one from a `Worker`, one from a `SharedWorker`, and a WebRTC data channel between
  two peer connections. It also checks the page is **not disturbed**: its worker still
  receives its own messages, and a relative `importScripts` inside that worker still
  resolves.

1191 assertions across six suites.

## [3.12.0] — 2026-09-14

### Changed

- **The heaviest surfaces are between 7 and 86 times faster.** Measured in Chrome with the
  detail panel actually open — a closed panel measures zero, which is how these costs went
  unnoticed for so long.

  | | Before | After |
  |---|---|---|
  | A 5 MB response body | **2 159 ms** | 25 ms |
  | A 1 MB response body | 289 ms | 35 ms |
  | Streams tab, 20 000 WebSocket frames | 92 ms, 60 015 nodes | 3 ms, 467 nodes |
  | Timeline tab, 5 000 events | 16 ms | 3 ms |
  | Sites and paths, 20 000 requests | 126 ms | 17 ms |

  Nothing is hidden and nothing is dropped:

  - **A large body shows its first 200 000 characters and says so**, with a button to show
    all of it. The figure is not arbitrary: a `<pre>` costs about a quarter of a
    millisecond per kilobyte, so that is where the panel stops feeling instant. **Copy** and
    **Toolbox** still work on the whole body — only the view is bounded, never the data.
    Formatting is no longer applied on its own past that size either: it re-reads and
    rewrites the entire body, which on 5 MB costs 50 ms by itself.
  - **WebSocket frames, SSE messages and timeline events render in batches.** None of the
    three is capped by any setting — `maxWebSocketFrames` defaults to unlimited — so a long
    session accumulates tens of thousands. The rest arrives as you scroll, and a test
    scrolls to the end to confirm all 20 000 come back.
  - **Sites and paths no longer builds what is collapsed.** A closed `<details>` shows
    nothing; its contents are built the moment it is opened. Opening fills on the click
    itself, before the browser paints, so a branch is never briefly empty.

- **A batch list waits until it is in the page before observing.** An `IntersectionObserver`
  requires its root to already be an ancestor of what it observes; a root that is not one
  yet reports "never visible" **permanently** — the intersection is not recomputed when the
  ancestry appears. The detail panel builds its tabs detached and inserts them afterwards,
  which is exactly that case: the frame list stopped at 150 of 20 000. The observer now
  waits for insertion, so the real scrolling frame is known and the 600 px margin means
  something again.

1185 assertions across six suites.

## [3.11.0] — 2026-09-12

### Fixed

- **Three views could spin forever and freeze the tab.** The shape was the same in each:
  `render()` sees its state empty, asks the kernel, and the answer comes back carrying
  nothing — no error either. The state stays empty, the answer triggers another render, and
  round it goes.

  The loop runs entirely on microtasks, so it never yields: the tab stops responding, a core
  runs flat out, and nothing short of closing it helps. It takes only an answer without the
  expected field — a command not yet registered while the kernel starts, or an older build.

  - **Internal log** — `charger()` left `cache` empty when the reply had no journal. It now
    always leaves a usable shape, and a failed read says so with a **Try again** button
    instead of an endless "Reading the log…".
  - **Settings** — a reply without `config` re-asked for it on every render. One request at
    a time now, and no redraw unless the answer actually brought something.
  - **Security** — `cache = res` assumed the reply carried `findings`; `render()` then
    counted `cache.findings.length` and threw mid-draw, leaving the view half-painted. The
    reply is normalised before use.

- **The batch-rendered lists stopped loading, permanently.** An `IntersectionObserver` only
  fires when the state *changes*. When a batch was not enough to push the sentinel out of
  the visible zone — short items, tall window, a scrolling ancestor guessed wrong — it
  stayed "visible": no change, so no callback, and scrolling did not help either, since
  scrolling did not change its state any more than the batch had.

  Measured on 3 000 items: **300 were posted, and no amount of scrolling produced the other
  2 700.** The module now keeps posting while the sentinel stays in the zone, measuring
  instead of waiting for a callback that will never come. An empty list no longer leaves its
  sentinel behind either.

- **The sidebar had a horizontal scrollbar on every view.** A Firefox sidebar is 350 px
  wide; the header action row is 390 px and carried `flex-shrink: 0`, pushing the page to
  400 px. It may wrap now. And `.cols2` asked for columns of at least 300 px, which
  overflows a 279 px frame by 21 px — `min(300px, 100%)` says the same intention without
  ever exceeding the frame.

### Added

- **`tools/defilement.mjs`** — fills the store with 20 000 requests and scrolls the table a
  thousand steps down and back up in a real browser, checking at each step that the drawn
  rows follow one another with no gap and no repeated index, that they cover the visible
  area, that `scrollHeight` does not move between frames, and that the batch lists keep
  posting. Result: 39 to 52 rows drawn at a time, 0.01 ms per step, nothing to report.

- **`tools/affichage.mjs`** — opens every view at 350, 700, 1100 and 1600 px and looks for a
  page that overflows sideways, an element wider than its frame with nothing able to scroll
  it into view, siblings that overlap when they should stack, and text cut off silently.

- **The rendering suite now counts the commands each view sends the kernel.** A view that
  re-renders itself in a loop asks for hundreds; a healthy one asks for a handful. The
  counter is installed before the first render and cuts the run short past the ceiling —
  **a test that fails is worth infinitely more than a test that hangs**, which is what this
  suite did for nineteen minutes in CI before the cause was found.

- CI jobs carry a `timeout-minutes` now, so a hang fails in ten minutes rather than running
  for six hours.

1180 assertions across six suites.

## [3.10.0] — 2026-09-12

### Fixed

- **The Timeline tab crashed on any request carrying network timings.** A local
  `const t = rec.perf.timings` shadowed the imported translation function of the same
  name, and the next line called `t(label)` — invoking the timings object as if it were a
  function. Every record imported from a HAR file carries that block: DevTools, Charles and
  Fiddler all write it. The tab went blank on opening.

  Six other places shadow `t` without calling it in that scope. The trap was not armed
  there, but it was laid. They are renamed too.

- **A malformed HAR file could leave a half-built row in the table, and blank the tabs that
  read it.** Everything under the `_interceptor` extension was copied straight into the
  record — `rec.ws = extra.websocket`, and so on. A `websocket` worth `{}` was enough for
  `rec.ws.frames.length` to empty the Streams tab three clicks later.

  The import is the only boundary where data written elsewhere enters the store, so it now
  coerces every value to the expected shape, once, rather than defending against it at
  every place that reads it.

  `store.create` registers a row the moment it is created, so an error halfway through left
  a half-filled one in the table — counted as skipped, and plainly visible. It is removed
  now, and a test checks that what the importer reports matches what the store holds.

- **Half the "nothing to show" screens were displayed in French whatever the language.**
  Thirteen views have one; five passed their text through the translator, eight did not —
  and those are the first screens anyone sees after installing: an empty console, in
  French. There is a single builder now, which translates both texts.

- **The tutorial showed English lessons with French buttons and a French checklist.** Its
  twelve lessons have their text in `content-en.js`, but only the title, goal and body were
  transposed — the 43 action buttons and checklist items came from the French file. For the
  one view whose entire job is to welcome someone new, that was the worst place to leave it.

- **Six strings assembled at runtime could never be translated at all** — "12 lignes",
  "1 hote(s)", "0 flux", the chronogram scale, "https (protocole non mesure)". A text built
  by concatenation is never a dictionary key: they are templates now.

### Changed

- **The test harness now imitates a DOM faithfully enough to render the interface.** It
  did not report `nodeType`, so `ui/lib/dom.js` treated every child element as a string and
  built `"[object Object]"` instead. Any test that constructed a view was only ever reading
  its first layer — which is why none of the bugs above had been caught.

  It reports `nodeType` and `firstChild` now, resolves simple selectors inside a node it
  just built, implements `insertBefore`, and returns a plausible geometry instead of zeros
  so the virtual table actually draws rows. `installerPage()` puts the identifiers the real
  HTML pages declare into the document, which is what lets the views render at all.

- **A sixth suite, `rendu.test.mjs`, renders the interface for real.** Sixteen views against
  three captures, the eleven detail tabs, the twenty-two toolbox panels against thirty-two
  hostile inputs, 264 deliberately malformed HAR files — and a fragment-by-fragment
  comparison of both languages, so no French sentence can stay on an English screen.

1167 assertions across six suites.

## [3.9.0] — 2026-09-12

### Added

- **The reference gained an "All" family, and it is the default.** Fourteen tables answered
  fourteen separate questions: you had to know which one held your answer before you could
  ask. **All** searches every one of them at once and says where each result came from.

  `timeout` returns `408 Request Timeout`, `504 Gateway Timeout`, the `Timeout` header,
  `SETTINGS_TIMEOUT` and `NS_ERROR_NET_TIMEOUT` — four different tables, one search.

  It searches the explanations as well as the names, which is what makes it useful when you
  cannot name what you are looking for: `ocsp` finds `bad_certificate_status_response`,
  whose name says nothing about OCSP, and `preflight` finds both `OPTIONS` and
  `Access-Control-Max-Age`.

  It is the default family now, because arriving at the reference with a value in hand and
  landing on the status codes only helped when the value happened to be a status code.

  The `Ctrl+K` palette is unaffected — it already reached every line by name — and **All**
  adds nothing to it, so the 691 entries are never offered twice.

1149 assertions across five suites.

## [3.8.0] — 2026-09-12

### Added

- **The method and status tables now cover their IANA registries entirely.** Statuses went
  from 60 of 61 to 61 of 61 — the missing one being `104 Upload Resumption Supported`.
  Methods went from 9 of 40 to **40 of 40**.

  A browser never sends `PROPFIND`, `MKCALENDAR` or `ORDERPATCH`. But INTERCEPTOR also reads
  imported captures and the traffic of third-party clients, and there a method with no
  explanation helps nobody. Each one carries the properties the registry itself declares —
  safe, idempotent, cacheable — not a guess from the name. `LOCK` is marked non-idempotent
  because every call creates another lock, which is exactly what the registry says.

- **`Ctrl+K` now answers questions, not just "where is that screen".** The command palette
  searches the **691 reference lines** alongside the views, tools and actions: every header,
  status code, method, media type, port, TLS cipher suite, TLS alert, HTTP/2, HTTP/3 and
  QUIC error, DNS record type and DNS response code.

  Type `cache-status`, `429` or `PROPFIND`, press Enter, and the reference opens on that
  entry, already explained. The search existed before — inside the tool. Reaching it took
  four gestures for a one-second question: open the toolbox, find the Reference tab, pick
  the right family, then search. Now it takes one.

  Commands keep priority when both match: `cookies` still offers the Cookies view before the
  `Cookie` header. Entries carry a weight that moves them behind an equally good command
  without ever hiding them, so the palette does not get harder to use as the tables grow.

  The entries are built from the panel tables themselves, so a table added later becomes
  searchable from `Ctrl+K` the same day. A test opens all 691 of them one by one and checks
  that each really lands on its own line.

### Fixed

- **250 reference descriptions had no English translation.** The panel called the translator
  on every one of them; the dictionary simply did not have them. In an interface set to
  English, the TLS alerts, the HTTP/3 and QUIC errors, the DNS record types and their
  response codes were displayed **entirely in French** — five whole tables — along with the
  hundred headers and thirty-one methods added to cover the IANA registries.

  All 250 are now written, and a test reads the fourteen tables directly: adding a line
  without its translation fails the suite. Protocol names stay untouched on purpose —
  `PROTOCOL_ERROR`, `AAAA` and `PostgreSQL` are spelled the same everywhere, and translating
  them would make them impossible to look up.

- **`yes` and `no` were displayed as `oui` and `non`** in nineteen places, including the
  method properties, the certificate summary and the comparison view. A value is usually
  captured data, which must never be translated — but these two are interface words, and
  only two of the twenty-one call sites remembered it.

- **A port range was never translated either** — "port systeme (1 a 1023)" had its English
  entry all along, and nothing called for it. Same for the authentication and cipher fields
  of a TLS suite card.

- **The test harness silently dropped nested nodes.** `ui/lib/dom.js` tells a node from a
  string by its `nodeType`; the stub DOM had none, so every child element became the string
  `"[object Object]"`. Any test that built a view was only ever reading its first layer.
  The stub now reports `nodeType` and `firstChild`, which is what made the 691-entry
  rendering test possible in the first place.

- **The README figures are all recounted now, everywhere they appear.** The same number is
  often printed twice — once in the summary table, once in the tool description — and only
  the first was checked, so the second drifted in silence: it still claimed 62 statuses and
  9 methods. Six more figures joined the check, including the 691 reference lines.

1140 assertions across five suites.

## [3.7.0] — 2026-09-12

### Added

- **The header reference now covers the IANA permanent registry entirely** — 187 of 187,
  up from 87. Plus 42 headers the registry has never taken in but that real traffic carries
  anyway: `X-Forwarded-For`, `CF-Ray`, `RateLimit`, `Sec-GPC`, `Idempotency-Key`. 229 in all.

  "Every header in the world" is not a measurable claim. The IANA registry is: an official,
  enumerable list that changes over time. So that is what was measured against, and what is
  now enforced — **a test fails when the registry gains an entry the table lacks**. A figure
  nobody recounts ends up lying.

  Each description was written from the specification IANA cites for that entry, not from
  what the name suggests. Where an entry belongs to a protocol the browser does not speak —
  WebDAV, CalDAV, OData, SOAP — that is said plainly: knowing you are looking at a header
  from another world beats thinking you understood it.

  Among the additions that matter for real traffic: `Cache-Status` and `CDN-Cache-Control`
  for CDN debugging, `Proxy-Status` for knowing which hop failed and why, `Deprecation` and
  `Sunset` for API lifecycle, `DPoP` for modern OAuth, `Client-Cert` for mTLS terminated at a
  proxy, `Last-Event-ID` for resuming an SSE stream, and the `Signature` / `Signature-Input`
  pair that INTERCEPTOR already parses as structured fields.

1104 assertions across five suites.

## [3.6.0] — 2026-09-10

### Changed

- **Structured fields move from RFC 8941 to RFC 9651.** The 2024 revision supersedes the
  2021 one and adds two base types, taking the total from six to eight:

  - **Date** — `@1659578233`, seconds since the Unix epoch. The panel shows the readable
    instant alongside, because the value is in seconds while everything in JavaScript is in
    milliseconds. A decimal is refused, as the specification requires, and so is a value
    outside years 1 to 9999.
  - **Display string** — `%"This is intended for display to %c3%bcsers."`, percent-encoded
    UTF-8 meant for a human to read. Distinct from an ordinary string, which carries only
    ASCII — and that distinction is the whole point of having the type.

  This is not a cosmetic gap. A reader that does not know a type does not merely miss that
  member: it rejects **the entire header**. A single `@1659578233` made everything around it
  unreadable.

  Verified against the specification's own examples, including the display string from
  section 3.3.8 verbatim. The six original types are untouched.

1098 assertions across five suites.

## [3.5.0] — 2026-09-10

### Added

- **Body integrity, verified rather than repeated.** A server can announce the digest of
  what it sends. Reading that announcement is of limited use — but INTERCEPTOR holds the
  body, so it recomputes the digest and says whether it **matches**, showing both values
  when it does not. No browser does this, and it is exactly the promise of the project: not
  "the server announces sha-256=…", but whether that claim survives contact with the bytes.

  RFC 9530 (`Content-Digest`, `Repr-Digest`, structured fields), the older RFC 3230 `Digest`
  form still widely deployed, and `Content-MD5`. On the request side too, where the client
  is the one making the claim.

  What cannot be recomputed here says so — `unixsum`, `crc32c` — rather than leaving an
  absent verdict to be read as approval. Algorithms outside the IANA registry are described
  as unknown, never guessed. `Want-Content-Digest` is read as well, where a weight of zero
  means "not this one" rather than "a little".

- **`Server-Timing`, next to the duration actually measured.** A request took 214 ms; how
  many does the server claim? That is the only way to tell whether the problem is on its
  side or on the way there. The panel now shows each measurement and what is left over —
  network, queueing, or time the server does not count.

  A server can claim *more* than the measured duration, through overlapping measurements or
  asynchronous work counted separately. That is stated plainly instead of producing a
  negative remainder that would mean nothing.

1081 assertions across five suites.

## [3.4.0] — 2026-09-10

### Changed

- **A new visual direction.** The interface was deep indigo with neon accents, violet-cyan
  gradients, glowing card borders and frosted overlays. That combination has become the
  signature of an interface assembled without intent, and it was working against a tool
  whose whole job is to make dense data readable.

  It is now neutral greys, a single restrained blue, and one-pixel rules doing the
  structural work. Card gradients, hover glows and the blur behind modals are gone. Corner
  radii tighten from 6/9/14 to 3/5/8 — a data tool reads better in crisp frames than in
  pills. Severity moves to a two-pixel edge on the left of a card rather than a tinted
  background, so text always sits on a plain surface.

  The active row and the active view now carry the same inset bar, so one signal means one
  thing everywhere. Hover marks the border instead of lifting the element: in a dense table,
  things that jump under the pointer are tiring to read.

  Every pair is still measured. A restrained direction earns no more licence for grey on
  grey than a loud one, and all of them clear the WCAG 2.1 thresholds as before.

- The icon, the social preview card and the README showcase images follow the same palette.

1033 assertions across five suites.

## [3.3.0] — 2026-09-10

### Added

- **gRPC-Web bodies are read.** gRPC does not travel through a browser as-is: HTTP/2 and
  HTTP trailers are out of reach of page code, so what actually gets captured is gRPC-Web.
  Its body is a run of length-prefixed frames, and the panel now decodes them, along with
  the protobuf inside each one — the protobuf decoder was already there.

  What matters most is the trailers frame. **A gRPC-Web call can answer HTTP 200 and still
  have failed**: the verdict lives in `grpc-status`, never in the HTTP status. That is the
  classic trap of the protocol, and it is now stated plainly, with the status name and what
  it means. Compressed frames say so instead of being handed to the protobuf decoder, which
  would produce nonsense. A body cut short by the capture limit is reported as truncated
  rather than passed off as complete.

  Both encodings are handled: `application/grpc-web+proto` and the base64
  `application/grpc-web-text+proto`.

- **CORS preflights are paired with the request they authorised.** When a CORS request
  fails, the browser shows the error on *that* request — while the cause sits in the
  response to the `OPTIONS` a few rows above, usually already forgotten.

  Each preflight is now matched with the request that followed it, and the panel says
  whether the response actually permitted it, citing the header that decided: a missing
  `Access-Control-Allow-Methods`, an origin that does not match, a header left out of
  `Access-Control-Allow-Headers`, a preflight that answered 4xx — and the rule most often
  forgotten, `Access-Control-Allow-Origin: *` together with credentials, which no browser
  accepts and which produces an error mentioning neither.

  The rules are those of the Fetch specification, including the details that trip people
  up: safelisted methods need no mention, safelisted headers need no permission, and `*` in
  `Access-Control-Allow-Headers` does not cover `Authorization`.

  A preflight with no request after it is reported too — that absence is itself an answer.

### Fixed

- `lireGrpcWeb` accepted a base64 string whose length was not a multiple of four. The
  alphabet check passed, then `atob` threw a `DOMException` that no caller was prepared for.
  Found by feeding degenerate input to every function that reads a value off the wire.

### Checked

- Every one of the 134 transformations was called with 42 degenerate inputs — empty
  strings, lone surrogates, control bytes, truncated JSON, ten-thousand-character
  strings - for 5628 calls in total. None crashes; each either answers or refuses
  explicitly. The same sweep over the 26 functions that read headers, bodies and frames
  found exactly one unhandled path, the one fixed above.

1033 assertions across five suites.

## [3.2.0] — 2026-09-09

### Added

- **Command palette** (`Ctrl+K`). Seventeen views, twenty-three tools and the header
  actions are reachable by name instead of by hunting. Typing filters on subsequences, so
  three letters are usually enough: `chm` finds *Sites and paths*, `cook` finds *Cookies*.
  Matched letters are highlighted, so you can see why a result ranked where it did.

  The ranking is deliberately predictable rather than clever - a word start beats a letter
  in the middle, a short label beats a long one, and ties keep declaration order. The same
  letters always bring back the same first result, which is what makes it usable once you
  know it by heart.

  The registry is built from the real `VIEWS` and tool tables, never from a copied list: a
  view added later appears in the palette without anyone remembering to register it, and a
  view removed disappears from it.

- **WebSocket subprotocol decoding.** A frame reading `42["order",{"id":77}]` says nothing
  as it stands. It is an Engine.IO type-4 packet carrying a socket.io type-2 event named
  `order`, and the Live streams view now says so above the raw frame, which stays visible.
  **Engine.IO / socket.io**, **STOMP 1.2** and **SignalR** are read, each following its
  published specification; when the shape does not match, nothing is invented.

  The probe now also records the subprotocol the server actually *negotiated* - it was only
  sending the list the page requested, and the server's choice is what decides how to read
  the frames that follow. That choice disambiguates: a frame reading `2` is an Engine.IO
  ping as readily as it is plain text.

- **HAR export with secrets masked**, next to the faithful one. A HAR is made to be
  shared - attached to a ticket, sent to a colleague, dropped into an online analyser - and
  it carries the `Authorization` header, session cookies and API keys pasted into a URL.
  Exporting and sharing is disclosing.

  The sanitised export blanks secret-bearing headers by name, query parameters whose name
  announces a secret, and anything the analyser's own patterns recognise wherever it sits,
  response bodies included. It reuses those patterns rather than keeping a second list, so
  what the analyser flags is exactly what the export masks. The file states how many values
  it masked, so a sanitised export is never mistaken for traffic that had nothing to hide.
  The faithful export stays: you need it to replay.

### Fixed

- The keyboard handler called `ev.target.matches()` without checking there was an element
  to call it on. An event addressed to the document itself has no `matches`, and the whole
  handler threw before reaching any shortcut.

960 assertions across five suites.

## [3.1.1] — 2026-09-09

### Fixed

Two whole views were still French while the interface was in English, and the
test that was supposed to catch exactly that could not see them.

- **System state.** Every one of its labels goes through the dictionary, but
  none had an entry, because they live in `grid([['Label', value]])` tables
  rather than in literal `t('...')` calls - and the coverage test only ever
  read literal calls. Its values were worse: `"yes · API yes"`, `"3 blocked ·
  1 redirected"` and the rest were assembled with `+` at runtime, so no key
  could ever match them. They are templates filled in by `tp()` now.
- **The rules view.** The sentence that tells you in plain language what a rule
  will do - *"If host contains "api.example.com", then the request leaves 750
  ms late"* - was concatenated the same way. That is the sentence you read
  before turning on something that modifies traffic, so it mattered most.
- **The search-syntax table** in the help, whose 38 field descriptions come
  from `FIELDS` in `filters.js`, and three help paragraphs built inline.
- **The column list** in the settings showed `"Heure — Heure"`: neither half
  went through the dictionary.
- **Nine `aria-label` attributes** stayed French in English mode. They are
  invisible, but they are the only name a screen reader gets.
- The masked-secret preview ended in `car.`, an abbreviation the kernel emits
  itself - and the kernel has no dictionary. It now shows the length alone,
  which reads the same in every language.

### Changed

- `node tools/captures.mjs --texte --lang=fr|en` writes what each view
  actually renders instead of screenshots. Rendering twice and diffing is the
  only check that nothing can slip past: a fragment identical in both
  languages is either a proper noun or a missing translation. It found all of
  the above, and took the count from 126 suspects to 36 - all of them sample
  URLs, API names, or words that are the same word in both languages.
- The coverage test now compares runtime values rather than source literals,
  so a string containing a backslash matches its entry instead of being
  reported as untranslated.
- Screenshots show the real version from the manifest, and the author no
  longer renders as `undefined` in the help.

## [3.1.0] — 2026-09-08

### Changed

- **New icon.** The previous one was Mozilla's Firefox Developer Edition logo. The file is
  MPL-2.0, but the Firefox logo is a registered trademark of the Mozilla Foundation, and a
  third-party add-on carrying it implies an endorsement that does not exist - which is a
  rejection ground on addons.mozilla.org. The replacement is an original drawing under the
  same MIT licence as the rest of the repository: three traffic rows of unequal width,
  crossed by the vertical interception bar, with the green capture indicator from the
  console header. `node tools/apercu-icone.mjs` renders it at the sizes Firefox actually
  uses, on light and dark backgrounds, because an icon is judged at 16 px in a toolbar.

### Fixed

- **The settings page was half French in English mode.** Its text lives in a table and is
  rendered through `t(group.note)` and `t(field[3])`; the coverage test only ever read
  literal `t('...')` calls, so 73 visible strings had no dictionary entry and silently fell
  back to French. All translated, and the test now imports the tables themselves.
- **Two settings texts bypassed the dictionary entirely.** The quick-profile summary
  concatenated names and descriptions straight into the DOM, and the language hint
  interpolated a computed number into its own string, which no key can ever match. The
  latter is now a template filled in by `tp()` after translation.
- **Figures that had drifted**, each recounted against the code: 144 -> 154 modules,
  ~28,000 -> ~30,800 lines, 101 -> 113 interface modules, five -> six view families,
  seven -> eight capture layers, 883 -> 895 assertions. And one that was wrong rather than
  stale: "six layers see the same request", repeated in seven places, when only three can
  produce a record for one real request - `webRequest`, the page probes and
  `PerformanceObserver`. `tls` and `proxy` only tag a record that already exists.

### Added

- `tools/banniere.mjs` renders the social preview card GitHub serves to X, Reddit, Discord
  and LinkedIn, built from the real console screenshot rather than a mockup.
- The test suite now recounts every figure the README quotes, and `build.ps1` refuses to
  package when the assertion badge disagrees with what the five suites actually report. The
  count had been wrong three times before this.

## [3.0.0] — 2026-09-07

First public release.

### Added

- **Eight capture layers** running in parallel: `webRequest` (9 events), response bodies via
  `StreamFilter`, TLS via `securityInfo`, DNS resolution, navigation context, cookie
  mutations, page probes (`fetch`, `XHR`, WebSocket, SSE, Beacon, WebRTC, Service Workers,
  JS stacks, `PerformanceObserver`), and an optional passive proxy layer.
- **Anti-duplicate correlator**: one real request produces one row, whichever layers saw it.
  Observations with no parent are promoted to their own row rather than dropped.
- **17 views** across traffic, logs, tools, traffic control, system and learning.
- **12-tab detail panel**, including a Raw tab that prints the complete record.
- **Security analyser** that only reports provable, exploitable findings, each carrying its
  evidence.
- **Toolbox**: 125 transformations in 23 families, all computed locally.
- **Rule engine**: block, redirect, upgrade to HTTPS, rewrite headers, mock responses,
  inject latency, replace body patterns. Off by default.
- **Manual interception** with an auto-release safety net.
- **Request replay** with full editing.
- **Export** to HAR 1.2, JSON, CSV, Postman, Markdown report, URL list; **code generation**
  in 39 formats; **import** from HAR, session JSON and `curl`.
- Bilingual interface (English / French), four ready-made capture profiles, and offline
  reference tables covering 62 statuses, 129 headers, 70 media types, 83 ports, 31 TLS
  cipher suites, TLS alerts, QUIC and HTTP/3 errors, and DNS records.

### Fixed

- **Rule engine — unparseable URL expression widened a rule instead of narrowing it.**
  A malformed regular expression compiled to `null`, which the matcher read as "no URL
  condition", so the rule matched *all* traffic. A forgotten parenthesis on a blocking rule
  would have blocked the entire browser. Such a rule is now inert, and the interface says so.
- **`build.ps1` could not be parsed by Windows PowerShell 5.1.** The file was UTF-8 without
  a BOM and contained em dashes, which the default `powershell.exe` reads as ANSI,
  desynchronising the parser. The script is now ASCII and runs on both 5.1 and 7.
- **`windowId` was captured but never displayed**, contrary to the project's own rule that
  every captured field is shown somewhere.
- **English mode was incomplete.** The status bar, the severity tiles, the quick-filter
  chips, the follow button, the journal labels, the rule action names, the size units and
  the resource-type labels were rendered without going through the translation function, or
  were built before the language was known. In English they stayed French. Every call site
  now translates, the affected views rebuild when the configuration arrives, and a new test
  fails the build if any displayed string lacks a dictionary entry.
- **CSP findings could not be translated.** They were assembled by string concatenation, so
  the resulting sentence never matched a dictionary key. They are now templates plus values,
  the same convention the analyser already used for its evidence.

### Added after the first release

- **HPACK header decompression (RFC 7541).** An HTTP/2 HEADERS frame carries a
  compressed block, and the frame decoder used to stop at its edge with "compressed
  HPACK, not decompressed here". It now reads the block through: prefixed integers
  (section 5.1), literal strings with Huffman coding (section 5.2 and Appendix B),
  the 61-entry static table, and a dynamic table carried across the frames of a
  connection. Verified against every complete example in Appendix C, and against the
  published Huffman encoding of `www.example.com`.

- **Header parameter encodings (RFC 8187, 2231, 2047, 6266).** A real
  `Content-Disposition` rarely says `filename=report.pdf`; it says
  `filename*=UTF-8''%e2%82%ac%20rates`, sometimes split across `name*0`/`name*1`
  continuations, sometimes carrying an email-style `=?UTF-8?B?...?=` word. All three
  are now decoded, the extended form takes priority over the plain one as RFC 6266
  requires, and the header analyser shows the real filename instead of the raw value.
  Path traversal, control characters and bidirectional marks in a proposed filename
  are reported. Three matching transformations were added to the toolbox.

- **Transport encodings and 64-bit digests.** Z85 (ZeroMQ RFC 32) and uuencode
  (POSIX) join the alphabet family; SipHash-2-4 and xxHash64 join the digests;
  the JWT panel gains the JWK thumbprint of RFC 7638. Z85 matches the vector
  published in the ZeroMQ specification, SipHash matches the five reference
  vectors of its own implementation, xxHash64 matches the documented value for
  the empty input, and the thumbprint matches the example in RFC 7638 section 3.1.
  132 transformations in total.

- **Structured fields (RFC 8941).** Modern HTTP headers share one grammar — list,
  dictionary or item, built on six base types. `Priority: u=1, i` is now read as a
  dictionary of two members, one of them an implicit boolean, instead of an opaque
  string. Nine headers are parsed with the form their own specification requires.
  Checked against the examples of sections 3.1 to 3.3.

- **PHP `serialize()`.** The format turns up constantly in session cookies, hidden
  fields and job queues, and stayed opaque without a reader. All forms are parsed —
  null, boolean, integer, float including `INF` and `NAN`, string counted in *bytes*,
  array, object, PHP 8.1 enum, and both reference kinds — along with the NUL-encoded
  `protected` and `private` visibility that would otherwise print as invisible
  characters. Nothing is executed: the structure is read, no object is reconstructed.
  Two more transformations, 134 in total.

- **Identifiers are decoded, not merely recognised.** The Identify panel reported
  "looks like a UUID" and stopped there. It now reads what the identifier actually
  contains: a UUID gives its version, its variant and — for v1, v6 and v7 — the
  timestamp, clock sequence and node it embeds, including whether that node is a real
  machine address or a random draw. ULID, Snowflake (Twitter, Discord, Instagram),
  MongoDB ObjectId and KSUID give their creation date, machine, sequence and counter.
  When several readings hold, all are shown with their dates: the tool proposes, it
  does not choose. Checked against the RFC 9562 worked example, Discord's documented
  snowflake, the KSUID reference example, and the 48-bit bound of the ULID timestamp.

- **The toolbox is organised by intent.** Twenty-three tools sat in one flat row of
  tabs that wrapped onto two lines and could not be scanned. They are now grouped into
  six named families — decode and convert, encryption and digests, network and HTTP,
  read and measure, search and compare, produce — so you look for what you want to do
  rather than for a tool name.

- **Three more timestamp origins**, bringing the total to fourteen read side by side:
  NTP (RFC 5905, seconds since 1900), GPS (seconds since 6 January 1980), and the
  packed 32-bit MS-DOS date used in ZIP archives, whose fields are juxtaposed bits
  rather than a count and whose resolution is two seconds.

- **A neon visual direction, with readability enforced rather than assumed.** Deep
  indigo surfaces, a violet accent, neon state colours, rounded cards with a glow on
  their border. The glow stays on edges and never sits behind text, where it would
  blur it. Every colour pair declared in the theme is now measured against the WCAG
  2.1 contrast formula by `tests/contraste.mjs`, and the build stops if one falls
  below the reading threshold: 39 pairs per theme, all passing, the tightest at 4.53
  against a threshold of 3. The high-contrast setting switches gradients and glows
  off entirely rather than dimming them, and reduced-motion removes the hover lift.

### Fixed after the first release

- **The table jumped while scrolling with the wheel.** The two spacers that hold the
  place of the undrawn rows were rounded independently. With a fractional row height —
  which is what `calc(28px * scale)` produces at any zoom other than 100% — their sum
  changed by up to a pixel at every notch, so `scrollHeight` moved under the scrollbar
  and the content shifted. The spacers are now exact, so spacer + drawn rows + spacer
  always equals the total height. Measured over sixty real wheel events: the old
  arithmetic produced fourteen different total heights, the new one produces a single
  constant. The window computation moved into `ui/lib/fenetre-virtuelle.js`, a pure
  function with its own tests, and the table is no longer rebuilt when the visible
  window has not moved.
- **Five views silently truncated long lists.** Beyond the internal logs and the
  Security view, the live streams stopped at 200 connections, the site map at 200
  requests per path, and JSON path search announced a result count larger than what
  it drew. All now render in batches; no list is capped.
- **Two views froze on long lists, and silently truncated them.** The internal logs
  built up to three thousand rows in one pass and dropped the rest; the Security view
  did the same at two thousand findings. Both now render in batches through
  `ui/lib/liste-progressive.js`: the first batch is immediate, the next arrive as you
  approach the bottom, and nothing is capped. Measured on four thousand findings: 150
  cards drawn at once, the rest following the scroll.
- **Two colour pairs in the light theme were below the reading threshold** and had
  been since the first release: white on the accent button (4.03) and amber on a light
  surface (4.43). Both corrected, both now measured by the test.
- **Nine translation keys were defined twice**, the later one silently overriding the
  earlier. Two were user-visible mistakes: the `Duration` column showed *Lifetime*, and
  *Active interception* stayed in French. All duplicates are gone, and a test now fails
  the build if any key is defined more than once.

### Internal

- Six finished modules were reachable from no import — 886 lines of RFC-accurate code that
  never ran. They are now wired where the data is:
  CSP analysis and RFC 9111 cache freshness into the Headers tab, `multipart/form-data`
  decoding into the Request tab, RFC 3986 canonical URLs and homograph detection into the
  URL panel, reverse DNS names into the Address panel, WebSocket and HTTP/2 frame decoding
  into the Binary panel, and TLS / QUIC / HTTP-3 / DNS tables into the Reference panel.
- Test suite added: 1081 assertions across five suites, running under Node with no browser
  and no dependencies, validated against published RFC vectors. `build.ps1` already required
  these suites but the directory was absent, so packaging failed wherever Node was
  installed.
- Documentation screenshots are generated by `tools/captures.mjs`, which renders the real
  console against the real kernel rather than producing mockups.

[Unreleased]: https://github.com/isneoz1/interceptor/compare/v6.4.0...HEAD
[6.4.0]: https://github.com/isneoz1/interceptor/releases/tag/v6.4.0
[6.3.0]: https://github.com/isneoz1/interceptor/releases/tag/v6.3.0
[6.2.0]: https://github.com/isneoz1/interceptor/releases/tag/v6.2.0
[6.1.1]: https://github.com/isneoz1/interceptor/releases/tag/v6.1.1
[6.1.0]: https://github.com/isneoz1/interceptor/releases/tag/v6.1.0
[6.0.0]: https://github.com/isneoz1/interceptor/releases/tag/v6.0.0
[5.9.0]: https://github.com/isneoz1/interceptor/releases/tag/v5.9.0
[5.8.0]: https://github.com/isneoz1/interceptor/releases/tag/v5.8.0
[5.7.0]: https://github.com/isneoz1/interceptor/releases/tag/v5.7.0
[5.6.0]: https://github.com/isneoz1/interceptor/releases/tag/v5.6.0
[5.5.0]: https://github.com/isneoz1/interceptor/releases/tag/v5.5.0
[5.4.0]: https://github.com/isneoz1/interceptor/releases/tag/v5.4.0
[5.3.0]: https://github.com/isneoz1/interceptor/releases/tag/v5.3.0
[5.2.0]: https://github.com/isneoz1/interceptor/releases/tag/v5.2.0
[5.1.0]: https://github.com/isneoz1/interceptor/releases/tag/v5.1.0
[5.0.0]: https://github.com/isneoz1/interceptor/releases/tag/v5.0.0
[4.6.0]: https://github.com/isneoz1/interceptor/releases/tag/v4.6.0
[4.5.0]: https://github.com/isneoz1/interceptor/releases/tag/v4.5.0
[4.4.0]: https://github.com/isneoz1/interceptor/releases/tag/v4.4.0
[4.3.0]: https://github.com/isneoz1/interceptor/releases/tag/v4.3.0
[4.2.0]: https://github.com/isneoz1/interceptor/releases/tag/v4.2.0
[3.13.0]: https://github.com/isneoz1/interceptor/releases/tag/v3.13.0
[3.12.0]: https://github.com/isneoz1/interceptor/releases/tag/v3.12.0
[3.11.0]: https://github.com/isneoz1/interceptor/releases/tag/v3.11.0
[3.10.0]: https://github.com/isneoz1/interceptor/releases/tag/v3.10.0
[3.9.0]: https://github.com/isneoz1/interceptor/releases/tag/v3.9.0
[3.8.0]: https://github.com/isneoz1/interceptor/releases/tag/v3.8.0
[3.7.0]: https://github.com/isneoz1/interceptor/releases/tag/v3.7.0
[3.6.0]: https://github.com/isneoz1/interceptor/releases/tag/v3.6.0
[3.5.0]: https://github.com/isneoz1/interceptor/releases/tag/v3.5.0
[3.4.0]: https://github.com/isneoz1/interceptor/releases/tag/v3.4.0
[3.3.0]: https://github.com/isneoz1/interceptor/releases/tag/v3.3.0
[3.2.0]: https://github.com/isneoz1/interceptor/releases/tag/v3.2.0
[3.1.1]: https://github.com/isneoz1/interceptor/releases/tag/v3.1.1
[3.1.0]: https://github.com/isneoz1/interceptor/releases/tag/v3.1.0
[3.0.0]: https://github.com/isneoz1/interceptor/releases/tag/v3.0.0
