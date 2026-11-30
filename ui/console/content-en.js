/* English content for the Help and Tutorial views — SWIFT (by D4RK)
 *
 * The French text lives in the views themselves; this file mirrors it in
 * English so the language switch changes everything, not just the labels.
 */

export const HELP_SECTIONS = [
  {
    h: 'Where to start',
    p: ['New here? Start the **guided tour** with the button above: two minutes to learn where everything is. Then open the **Tutorial** in the sidebar: twelve guided lessons whose buttons really perform the action described, and whose checkboxes read your real capture. This page is the full reference, to keep at hand.'],
    ul: []
  },
  {
    h: 'Quick guide: I want to…',
    p: ['The most useful moves, one line each. The **guided tour** shows where everything is; the **Tutorial** teaches how to use it, lesson by lesson.'],
    table: [
      ['See what fails', 'The “Errors” chip under the toolbar, or status:>=400 in the search box.'],
      ['Find an API call', 'The “API” chip, or method:POST host:api.; gql: and rpc: find a GraphQL or JSON-RPC operation by its name.'],
      ['Read everything about a request', 'Click its row: the bottom panel opens twelve tabs, from the one-sentence verdict to the raw record.'],
      ['Understand a token', 'The Headers tab of the detail reads every JWT, dates it, and verifies its signature when the capture holds its issuer’s keys.'],
      ['Compare two requests', 'Ctrl+click two rows, then “Compare” or the C key.'],
      ['Send a request again, edited', 'The Replay tab of the detail, once replay is allowed in Settings -> Active interception.'],
      ['Block or slow down a site', 'Right-click a row -> “Block this host”, or a template in the Rules view: Throttle, No Caching, Block Cookies…'],
      ['Share a capture without leaking it', 'Export -> “HAR 1.2 — secrets masked, for sharing”: tokens, cookies and keys lose their value.'],
      ['Follow a WebSocket', 'The Live streams view, or the Streams tab in the connection’s detail.'],
      ['Judge a site’s headers without capturing it', 'Toolbox -> Read a response: paste the output of curl -I, it is read like a captured response.'],
      ['Send a request from scratch', 'Toolbox -> Send a request, once replay is allowed: an address, a cURL command or a raw request is enough.'],
      ['Try a WebSocket server', 'Toolbox -> WebSocket client: open the connection, send, read every message live.'],
      ['Find where a domain name leads', 'Toolbox -> DNS resolution: the addresses Firefox gets, over DNS over HTTPS when it is on.'],
      ['Check a site’s security', 'Toolbox -> Check a site: a domain name, one click — TLS, certificate, redirects, protections, cookies, security.txt.'],
      ['Find out who owns a domain', 'Toolbox -> Whois lookup (RDAP): registrar, registration and expiry dates, abuse contact.'],
      ['Read a domain’s MX, SPF or DMARC', 'Toolbox -> DNS resolution, DNS over HTTPS mode: one type, or “Domain summary”.'],
      ['Try a GraphQL API', 'Toolbox -> GraphQL client: “Read the schema”, then “Prepare the query” on a field.'],
      ['Follow an SSE stream', 'Toolbox -> HTTP stream (SSE): every event live, even over POST.'],
      ['Keep your requests', 'Toolbox -> Send a request -> Saved requests, with {{name}} variables.'],
      ['Read a suspicious link without clicking', 'Toolbox -> Follow redirects: Safe Links, Proofpoint, Google… unwrapped, tracking removed, then the actual chain live.'],
      ['Find which certificates exist for a domain', 'Toolbox -> Issued certificates: the Certificate Transparency logs, subdomains included.'],
      ['Understand a CORS error', 'Toolbox -> CORS check: the preflight step by step, then the server’s actual response.'],
      ['Find which crawlers a site lets in', 'Toolbox -> robots.txt reader: each address tested, and AI crawlers blocked or not.'],
      ['Try an API described in OpenAPI', 'Toolbox -> Explore an API: each operation is prepared in one click in “Send a request”.'],
      ['See what changed between two loads', 'Toolbox -> Compare two HARs: added, gone, slower, heavier, new errors.'],
      ['Judge a suspicious email', 'Toolbox -> Email headers: SPF, DKIM, DMARC, route and signs of spoofing.'],
      ['Check a certificate chain', 'Toolbox -> Certificate chain: order, signatures, dates and name, checked in the browser.'],
      ['Verify a webhook', 'Toolbox -> Webhook signature: GitHub, Stripe, Slack, Shopify… recomputed with your secret.'],
      ['Create a certificate request', 'Toolbox -> Key and CSR: the key and the request created in the browser, or a self-signed certificate.'],
      ['Write an API’s types', 'Toolbox -> Types from JSON: TypeScript, Zod, Go, Python, Rust, Java, C#, Kotlin, Swift, Dart.'],
      ['Secure your site’s headers', 'Toolbox -> Security headers: the nginx, Apache, Caddy, IIS… configuration ready to copy.'],
      ['Get a full report on a site', 'Toolbox -> Full report: one domain, one click — site, DNS, registration, certificates, robots.txt, CORS, headers.'],
      ['See what a site sends to third parties', 'Toolbox -> Site privacy: trackers, third-party cookies, personal data sent.'],
      ['Find out why a page is slow', 'Toolbox -> Page performance: the waterfall, and what to fix.'],
      ['Check a “Sign in with…” flow', 'Toolbox -> OAuth sign-ins: state, PKCE, nonce, id_token signature.'],
      ['Manage a site’s cookies', 'Toolbox -> Browser cookies: read, judge, edit, delete, export.'],
      ['Be told when a site changes', 'Toolbox -> Monitoring: certificate, domain, DNS, API, with notifications.'],
      ['Test an API automatically', 'Toolbox -> Send a request: one check per line, then “Run the collection”.'],
      ['Not know which tool to pick', 'Paste the text into the toolbox: the “This text looks like” line suggests the right tool.'],
      ['Watch things change live', 'Nothing to do: every view follows the traffic by itself — table, streams, security, logs, summary, comparison — without making you lose your place.'],
      ['Decode an unknown value', 'Toolbox -> Transform -> “Try everything”.'],
      ['Sign a test token', 'Toolbox -> JWT -> “Build a signed token”, with your own shared key.'],
      ['Find a feature', 'Ctrl+K, then a few letters of what you are looking for.'],
      ['Keep the interface simple', 'Settings -> Interface -> Simple mode: seven views, the essentials.']
    ]
  },
  {
    h: 'Three steps to get going',
    p: ['SWIFT starts on its own and captures continuously. There is nothing to configure to begin.'],
    ul: [
      '1. Browse normally: every request appears live in the Requests view.',
      '2. Click a row: the bottom panel shows EVERYTHING captured, tab by tab.',
      '3. The left sidebar gives access to security alerts, streams, logs and settings.'
    ]
  },
  {
    h: 'Language and comfort',
    p: ['On first launch, SWIFT speaks Firefox\'s language: French if Firefox is in French, English otherwise. The FR / EN button in the header then switches the whole interface, the help, the tutorial, the right-click menu and exported files between French and English. Settings -> Interface also offers simple mode, the light or dark theme, high contrast, text size and table density.'],
    ul: []
  },
  {
    h: 'The four windows',
    p: ['The same interface comes in four shapes. The dock button, at the top of the console, switches between them and remembers your choice for the icon click.'],
    table: [
      ['Full console', 'Full-screen tab. Alt+Shift+I, or Actions -> Open in a tab.'],
      ['Detached window', 'A window of its own: right, left, top, bottom, centre, full screen, or wherever you leave it.'],
      ['Sidebar panel', 'Stays beside the page while you browse. Alt+Shift+S.'],
      ['Compact window', 'Click the toolbar icon, by default. Ctrl+Shift+Y.']
    ]
  },
  {
    h: 'Keyboard shortcuts',
    p: ['The last four work anywhere in Firefox. You can change them in about:addons, from the gear menu, under extension shortcuts.'],
    raccourcis: true
  },
  {
    h: 'The request table',
    ul: [
      'Columns: the Columns button offers more than thirty. Your choice is kept.',
      'Sort: click a column header; click again to reverse the order.',
      'Resize: drag the right edge of a header. Widths are remembered.',
      'Follow: the table sticks to the newest requests and freezes as soon as you scroll up. Opening a request suspends it while you read; closing the detail resumes it.',
      'Selection: Ctrl+click and Shift+click. Exports and deletion then act on the selection.',
      'Pin: the star column marks a row so the "flag:" filter can find it again.',
      'No display cap: only visible rows are drawn, the whole list stays reachable.'
    ]
  },
  {
    h: 'The views',
    table: [
      ['Requests', 'The full flow, with the twelve-tab detail panel.'],
      ['Security', 'Every alert found automatically, sorted by severity.'],
      ['Summary', 'Session aggregates: statuses, types, heaviest domains and domains in error, slowest requests, addresses downloaded several times, addresses announcing their retirement, measured possible compression, throughput over time.'],
      ['Sites and paths', 'What exists on each visited host, rebuilt from the observed traffic.'],
      ['Comparison', 'Two selected requests, compared line by line (headers and bodies).'],
      ['Live streams', 'WebSocket and Server-Sent Events, message by message, live.'],
      ['Cookies', 'Every cookie set, changed or removed, including those written in JavaScript.'],
      ['Navigation', 'The eight Firefox navigation events.'],
      ['Workers and WebRTC', 'Workers, Service Workers, WebRTC, WebTransport, page perception metrics.'],
      ['System state', 'Real state of every layer, core figures, coverage test.'],
      ['Internal log', 'SWIFT’s own errors and commands, to export for a bug report.'],
      ['Rules', 'Blocking, redirecting, rewriting headers and URL parameters, mocked responses (typed or loaded from a file), throttling — with a visual editor and ready-made templates.'],
      ['Interception', 'Requests held before they leave, to edit then release one by one.'],
      ['Toolbox', 'Fifty-two tools in eight families on a single working text: encodings, encryption, binary formats, certificates and their chain, hashes, webhooks, network, headers, API descriptions, OAuth sign-ins, browser cookies, emails, HARs, timestamps, image metadata, HTTP reference, types and configurations to produce — and what you start yourself: a request and its tests, GraphQL, a stream, a WebSocket, a DNS lookup, an RDAP question, monitoring, and the investigation of a site — its full report, checking it, following its redirects, reading its issued certificates, its CORS, its robots.txt, its privacy, its performance.'],
      ['Settings', 'Everything configurable, with ready-made profiles.'],
      ['Tutorial', 'Twelve guided lessons with progress tracking.'],
      ['Help', 'This manual, offline, matching the installed version exactly.']
    ]
  },
  {
    h: 'The toolbox',
    p: [
      'One working text, fifty-two tabs looking at it. You paste a value once — from the clipboard, from a row context menu, or from a detail tab — and every tool works on it. Everything is computed in the page, except two families — “Query the network” (a request, GraphQL, a stream, a WebSocket, a DNS lookup, an RDAP question) and “Investigate a site” (checking it, following its redirects, its issued certificates, its CORS, its robots.txt) — which send nothing until you click. Under the working text, the “This text looks like” line suggests the tools that can read it: one click takes you there.'
    ],
    table: [
      ['Transform', '141 transformations in eighteen families: base64 and base64 URL, base32, base58, base45, Ascii85, URL, HTML entities, hexadecimal, binary, octal, Unicode escapes, punycode, addresses defanged for a report and refanged, JSON, YAML both ways (anchors, aliases and “<<” merges included), CSV, XML, SAML, DNS messages, WebAuthn, gzip and deflate, letter case, lines, string escaping, Protocol Buffers, MessagePack, CBOR, ASN.1. "Try everything" applies every decoding — except DNS and WebAuthn, which would read any bytes — and keeps only the readable results.'],
      ['Keys and trials', 'XOR with a repeated key, a sweep of the 255 single-byte keys, all twenty-five Caesar shifts, Vigenere. These ciphers protect nothing: they read back a deliberately obscured value.'],
      ['Certificate chain', 'PEM certificates pasted in any order, put back in chain order; each signature verified with the issuer’s key (RSA, RSA-PSS, ECDSA, Ed25519), the dates, the authority constraints, the name covered, the SHA-256 fingerprint.'],
      ['Webhook signature', 'A received webhook request and the shared secret: the signature recomputed and compared, the timestamp judged — GitHub, GitLab, Stripe, Slack, Shopify, Standard Webhooks, Twilio, Zoom, Paddle, Twitch, HubSpot, Discord, SendGrid and about twenty others. Or a body signed as the service would, ready to send to your own endpoint.'],
      ['Public key', 'A public key pasted in any form — PEM, certificate, JWK or key set, an OpenSSH line or a whole authorized_keys file, base64 DER — and all the others: PEM, PKCS #1, JWK, OpenSSH line, with its pin-sha256 pin (RFC 7469), its OpenSSH fingerprints (SHA256 and MD5), its JWK thumbprint (RFC 7638) and its key identifier (RFC 5280). Several keys pasted together are compared: the same key in two forms is recognised.'],
      ['JWT', 'Header, payload, validity, time left. The signature is really verified: HS256 to HS512 with the shared key (text or an “oct” JWK), RS, PS, ES and EdDSA (Ed25519) with the public key pasted as PEM or JWK, or the issuer\'s whole key set (JWKS), from which the key the token designates is chosen. The algorithm is read to the letter: “hs256” is not HS256. With no key the screen says so, rather than letting a decoded token pass for a valid one. And a test token can be built: header and payload written by hand, signed with HS256, HS384 or HS512 using your key, then verified at once.'],
      ['Encryption', 'AES-GCM, AES-CBC and AES-CTR both ways, with initialisation vector and authenticated data; PBKDF2 and HKDF derivation; verification of a detached RSA, RSA-PSS, ECDSA or HMAC signature. Everything goes through the browser engine, nothing leaves the machine.'],
      ['Hashes', 'MD5, SHA-1 and SHA-2, SHA-3, Keccak and SHAKE, BLAKE2b and BLAKE2s, RIPEMD-160, SM3, MD4 and NTLM, xxHash32 and xxHash64, MurmurHash3, CRC-32 and twenty named CRC variants, Adler-32, FNV-1a, djb2, byte sum, and HMAC with a key.'],
      ['Binary', 'Protocol Buffers, MessagePack and CBOR read byte by byte, without a schema; ASN.1, DER and a summary of an X.509 certificate (subject, issuer, validity, names covered, usages); thirty-seven character sets and mojibake repair.'],
      ['Measurements', 'Characters, bytes, lines, words, Shannon entropy, character frequency, and detection of the invisible characters used to hide content.'],
      ['Image metadata', 'What a JPEG, PNG or WebP image reveals to anyone who downloads it: the GPS position where it was taken, the author, the camera and its serial number, the software, the XMP. Pasted in base64, hexadecimal or as a data URI; the Response tab of a captured image shows it too.'],
      ['Hexadecimal', 'The classic dump: offset, sixteen bytes, readable column.'],
      ['Identify', 'What the shape of the text suggests: hash family, file signature in the first bytes, alphabet used. Candidates, never a verdict.'],
      ['Timestamp', 'Fourteen possible epochs (Unix in seconds, milliseconds, microseconds and nanoseconds, Windows FILETIME, Chrome, HFS, Apple, .NET ticks, Excel serial, Julian day, NTP, GPS, and the MS-DOS date of ZIP archives) and every notation of one instant. It also reads durations written "1d12h".'],
      ['Numbers', 'An integer rewritten in every base, without losing a digit, with its properties and its reading as an IPv4 address or a port.'],
      ['Structures', 'URL parameters, cookies and headers recognised in the pasted text; a pasted JSON (read without loss), YAML (Kubernetes manifests, docker-compose, CI) or XML opens as a tree.'],
      ['Email headers', 'A message’s pasted headers: where it comes from (route from server to server, delays, encryption, originating address), what SPF, DKIM, DMARC and ARC say, domain alignment, Microsoft’s anti-spam verdict (SCL, SFV, CAT), and signs of spoofing — a misleading display name, replies going elsewhere, punycode. Nothing goes on the network.'],
      ['Headers', 'Thirty-four headers broken down in detail: Set-Cookie and its attributes, content security policy, HSTS, Cache-Control, weighted Accept, Authorization, User-Agent (browser, engine, system). Every real gap is flagged — a missing attribute, a directive that cancels the protection.'],
      ['Find', 'Twenty ready-made patterns (email, address, hash, token, private key), paths inside a JSON document, CSS and XPath selectors in HTML, and the Luhn checksum.'],
      ['Regular expression', 'Matches, captured groups, position, and the replacement applied.'],
      ['Compare two HARs', 'Two HAR recordings side by side — before and after a deployment: requests added or gone, statuses changed, slower, heavier, new errors, totals by host and by type; a single HAR gives its summary. Parameters that change on every load are ignored.'],
      ['Compare', 'The working text against another one, with no size limit: lines added, removed, in common, the shortest list of changes (on huge, very different texts, an exact list that says when it may not be the shortest), the first difference down to the character, word-by-word comparison, and a unified format that patch and git apply can apply.'],
      ['JSON Patch', 'Applies a JSON Patch (RFC 6902) to the working text, entirely or not at all, or a merge patch (RFC 7396); or produces the one that leads to a second document. Lossless: a large integer keeps its digits, and a pointer that designates a key written twice fails, as RFC 6901 requires.'],
      ['URL', 'Every part of a URL, the service known behind the port, and a warning when a punycode domain looks like another one.'],
      ['IP address', 'Full subnet computation for IPv4 or IPv6: mask, wildcard, network, broadcast, usable range, reverse name, category (RFC 1918, 6598, 4193...) and a membership test against a prefix. Plus splitting into subnets, summarising a list of prefixes, turning a range into prefixes and enumerating addresses.'],
      ['Explore an API', 'An OpenAPI 3 or Swagger 2 description, in JSON or YAML, pasted or fetched — or looked for at a site’s usual locations: each operation with its parameters, an example body written from the schema, its responses and its authentication; one click prepares it in “Send a request”, secrets as {{variables}}. Then the description check. And “Create the mocks”: one rule per operation, answering the description’s example.'],
      ['Read a response', 'A pasted response — the output of curl -I, -i, -iL or -v, a block copied from elsewhere — read like a captured response: protections, HTTP freshness, CSP (one in a meta tag of the pasted body too), CORS, server signals, report collection, tokens. Of several responses, the last one is read; a line that is not a header is shown. Judge a site without capturing it.'],
      ['Check a site', 'A domain name, one click: the TLS session and the certificate (validity, names covered, transparency), the move from http to https, the page’s protections, the cookies set on a first visit, HTTP/3, the advertised software and security.txt — three requests without your cookies, read in the capture. Needs replay to be allowed.'],
      ['Send a request', 'A request written from scratch, or taken from a cURL command or a raw HTTP request, sent from the browser with the X-Swift-Replay header: the response shows here, the request shows up in the table. Variables {{name}} replaced when sending, requests saved under a name, a collection that exports and imports — Postman’s included. Tests under each request, one line each (status == 200, json $.id exists, time < 800), and set token = json $.access_token to keep a value: “Run the collection” sends everything in order and gives a report, in Markdown or JUnit XML. Needs replay to be allowed.'],
      ['GraphQL client', 'A GraphQL query and its variables, sent through replay: the data, and the errors a 200 status hides. Introspection reads the server’s schema; each entry point becomes a query ready to send. Needs replay to be allowed.'],
      ['HTTP stream (SSE)', 'A streamed response, read live: Server-Sent Events, JSON lines or text, with GET or with POST, headers and a body — like the APIs that answer word by word. The stream survives a change of tool. Needs replay to be allowed.'],
      ['WebSocket client', 'A connection opened to the address of your choice: messages sent as text or as hexadecimal bytes, messages received live, newest first, and the closing with the meaning of its code. Needs replay to be allowed.'],
      ['DNS resolution', 'A name asked of the Firefox resolver — DNS over HTTPS when it is on: addresses and their category, canonical name, measured duration, cache bypassed or not, IPv4 or IPv6 only. Or, over DNS over HTTPS from the chosen resolver, every type — MX, TXT, CAA, HTTPS, SOA, DNSSEC — read in plain words (SPF, DMARC, MTA-STS…), a domain summary in twelve questions, the SPF expanded include by include (the ten-lookup limit counted) and the DKIM keys of common selectors.'],
      ['Whois lookup (RDAP)', 'Who registered a domain and when it expires, its registrar, its statuses explained, its name servers, DNSSEC, the abuse contact; who an IP address or an autonomous system belongs to — from the registry IANA designates. Needs replay to be allowed.'],
      ['Follow redirects', 'A wrapped link — Microsoft Safe Links, Proofpoint, Google, Facebook, LinkedIn, Bing, Sophos, Cisco… — read without clicking, cleaned of its tracking (utm_*, fbclid, gclid), then followed live, hop by hop, without your cookies; a redirect hidden in the page (meta refresh, script) is flagged. Needs replay to be allowed for live following.'],
      ['Issued certificates', 'The certificates issued for a domain according to the Certificate Transparency logs (crt.sh or Cert Spotter): authorities, dates, revocations, and every name seen — subdomains never published. Needs replay to be allowed.'],
      ['CORS check', 'What the browser would do for a page from another origin, step by step according to the Fetch specification: is a preflight needed and why, does it allow the request, does the page read the response and which headers; what to add on the server; an arbitrary or “null” origin accepted. The live probe sets Origin as the browser would. Needs replay to be allowed.'],
      ['robots.txt reader', 'RFC 9309 applied: for each crawler and each address, is the visit allowed, and by which line; what the site allows AI crawlers (GPTBot, ClaudeBot, Google-Extended, CCBot…) and search engines; a robots.txt that shuts out AI, ready to copy. Pasted, or read on the site.'],
      ['Reference', 'Offline, complete tables: status codes, methods, headers (the whole IANA permanent registry), media types, ports, TLS cipher suites, TLS alerts, WebSocket close codes, HTTP/2, HTTP/3 and QUIC errors, DNS record types and response codes, Firefox network errors, and link relations (IANA registry). All searches every table at once, names and descriptions alike; so does Ctrl+K.'],
      ['Full report', 'One domain, one click: the site check, the DNS in twelve questions, the registration (expiry, transfer lock, DNSSEC), the issued certificates checked against the CAA policy, the robots.txt, CORS probed with an arbitrary origin and with “null”, the security headers. The report is kept, says what changed since the previous one, copies as Markdown and saves as an HTML page. Needs replay to be allowed.'],
      ['Site privacy', 'From the capture, sending nothing: the third parties a site’s pages contact, the category Firefox’s tracking protection gives them, the cookies they set, and what they learn — an email address in clear or hashed, a phone number, the address of the visited page, visitor identifiers, screen measurements, client hints.'],
      ['Page performance', 'From the capture: the loading waterfall, the weight by type, the first byte, the third-party share, and what slows it down — missing compression, short cache, render-blocking resources, heavy images and scripts, HTTP/1.1, redirects, errors, fonts, duplicates —, with what to do.'],
      ['OAuth sign-ins', 'The OAuth 2.0 and OpenID Connect sign-ins of the capture or of a HAR, rebuilt: the returned state, the code_verifier recomputed, the nonce, audience, issuer and signature of the id_token verified with the captured key set, the token response’s cache, a secret sent by the browser, a token in an address.'],
      ['Browser cookies', 'The cookies Firefox keeps for a domain, partitions included, judged one by one; values hidden until you ask for them; editing, deletion, export as JSON or cookies.txt.'],
      ['Monitoring', 'Sites, domains, DNS records and API addresses checked from every 15 minutes to every day: what changes and what crosses a threshold goes into the history and, if you allow it, into a notification. The only requests sent without a click, the ones you schedule. Needs replay to be allowed.'],
      ['Generate', 'UUID v3, v4, v5 and v7, ULID, NanoID, random sequences, OAuth PKCE pairs (RFC 7636), passwords with their real entropy, hardware address, private address, dynamic port, and sixteen edge-case values that break sloppy validators.'],
      ['Import a request', 'A cURL command or a raw HTTP request becomes a row in the table, in the "pending" state. It is not sent: the "Replay" tab of its detail does that, if you ask for it.'],
      ['Types from JSON', 'An API response, or several samples, gives its types ready to paste: TypeScript, Zod, Go, Python (Pydantic), Rust (serde), Java, C#, Kotlin, Swift, Dart, or a JSON Schema. A field missing from one sample becomes optional, a field sometimes null nullable; an integer too large is flagged.'],
      ['Security headers', 'HSTS, CSP (strict with a nonce, “self” or your own), frames, nosniff, Referrer-Policy, Permissions-Policy, COOP, COEP, CORP: a few choices, then the configuration for nginx, Apache, Caddy, IIS, HAProxy, Traefik, Express, Next.js, Netlify, Vercel, Firebase, PHP or ASP.NET Core. Pasted headers are compared with the recommendation.'],
      ['Key and CSR', 'A key pair (RSA, ECDSA, Ed25519) created in the browser, a PKCS #10 certificate request with its alternative names, or a self-signed certificate for a test server; a pasted request is read and its signature verified. The private key never leaves the page.']
    ]
  },
  {
    h: 'What is captured',
    p: ['Several layers watch the traffic in parallel, then a correlator merges them.'],
    table: [
      ['webRequest', 'The 9 network lifecycle events, on every URL.'],
      ['StreamFilter', 'Full response bodies. The stream is rewritten byte for byte to the page: capturing cannot break a site.'],
      ['Page probes', 'fetch, XHR, sendBeacon, WebSocket frames, SSE messages, JavaScript stacks, Service Workers, WebRTC.'],
      ['PerformanceObserver', 'Precise timing, real protocol, sizes, Server-Timing. Sees even the memory cache.'],
      ['TLS and DNS', 'Version, cipher suite, full certificate chain; canonical name and addresses.'],
      ['Proxy', 'Routing decision. Optional, off by default.'],
      ['Firefox classification', 'The browser own tracking-protection verdict, separate from our list.'],
      ['JavaScript cookies', 'document.cookie writes, with the call stack that caused them.'],
      ['WebTransport', 'HTTP/3 sessions, when the API exists in this Firefox.'],
      ['Page perception', 'First paint, largest contentful paint, layout shifts, long tasks.']
    ]
  },
  {
    h: 'What is read inside the traffic',
    p: ['Some exchanges tell nothing to whoever only looks at the URL and the status. A request detail opens them.'],
    table: [
      ['GraphQL', 'The operation that runs (GraphQL column, gql: search), the variables, batches, the Apollo persisted query with its SHA-256 recomputed, and the real verdict of the response: complete, partial, execution error or request error.'],
      ['Browser reports', 'CSP violations, network errors (NEL), deprecated APIs, interventions: the POSTs the browser sends on its own, read field by field (tag:rapport-navigateur), and the Reporting-Endpoints, Report-To and NEL headers that ask for them.'],
      ['JSON-RPC and SOAP', 'The method or operation next to the path (rpc: search), the parameters, the results, the errors with the meaning of their code, the SOAP fault — and whether the HTTP status agrees with the body.'],
      ['gRPC-Web', 'The frames, the protobuf they carry, and the grpc-status of the trailers: it alone says whether the call succeeded.'],
      ['HTTP problems', 'An error described as application/problem+json (RFC 9457): type, title, detail, and the status member compared with the status actually served.'],
      ['Body checks', 'A body announced as JSON that is an HTML page, an image announced as PNG that is a JPEG; and, for text served without compression, what gzip would have made of it, measured on the bytes received.'],
      ['security.txt', 'The file where a site says how to report a vulnerability (RFC 9116): contacts, expiry, policy, signature, and what is missing (tag:security-txt).'],
      ['Verdict', 'At the top of the Summary tab, what happened in one sentence — succeeded, refused, blocked by a rule, a 200 hiding a GraphQL error — and the button that opens the tab with the details.'],
      ['Origin', 'What Firefox says about where a request comes from (Sec-Fetch-*): same site or another site, navigation or call, triggered by the user or not.'],
      ['Clear-Site-Data', 'What a response makes the browser clear: cache, cookies, storage, open pages.'],
      ['Source maps', 'The address of the map that links a minified script to its original code (tag:source-map).'],
      ['Server signals', 'What the headers announce: an address’s deprecation and end date (RFC 9745, RFC 8594, tag:deprecie), the quota left and when to retry (RateLimit, Retry-After, tag:quota), the links to follow or preload (Link, with the IANA registry), alternative services such as HTTP/3 (Alt-Svc), the caches crossed (Cache-Status, CDN-Cache-Control), the intermediaries crossed and the one that produced a 502 or 504 (Proxy-Status, with the IANA registry of error types) and the priority asked for (Priority).'],
      ['Signatures and passkeys', 'HTTP message signatures (RFC 9421) rebuilt and verified, WebAuthn registrations and sign-ins, DNS over HTTPS.'],
      ['Security', 'OAuth 2.0 and OpenID Connect, SAML, content digests, response protections, a CSP derived from what actually loaded.'],
      ['Tokens and keys', 'Every JWT the request carries (header, cookie, address, body), dated against the capture, and its signature verified with the key its issuer publishes, when the capture holds that key set. A key set received (RFC 7517) is read key by key — a published private key is flagged — and an OAuth or OpenID Connect discovery document is checked: its issuer must be the one its address designates.'],
      ['Images', 'What a captured image reveals to anyone who downloads it — the GPS position where it was taken, the author, the camera and its serial number, the software — read from its EXIF, XMP and PNG text blocks, in the Response tab.'],
      ['Browser', 'What the User-Agent and the client hints (Sec-CH-UA) announce: browser, engine, system, mobile, automated client — and what the string no longer says: Windows 11 announces itself as "Windows NT 10.0", macOS stays frozen at 10.15. In the Headers tab.']
    ]
  },
  {
    h: 'Why there are never duplicates',
    p: [
      'Three layers can see the same request: webRequest, the page probes and PerformanceObserver. Without correlation, one row per layer would appear.',
      'webRequest is authoritative: its requestId is unique, redirects included. An observation from another layer joins a row only if that layer has not already contributed to it. An observation that finds no home becomes its own row: nothing is ever lost.',
      'The Layers column shows who fed each row: WR webRequest, JS page probes, PF performance, TLS, PX proxy.'
    ]
  },
  {
    h: 'Automatic analysis: only demonstrable flaws',
    p: ['Every finished request is audited without any action from you. One rule governs the whole list: an alert only comes out if it is DEMONSTRABLE from what was captured, and if it matches a genuinely exploitable flaw. Every alert shows its evidence — the observed fact that justifies it.'],
    ul: [
      'Exposed secret: 61 vendor-specific formats (AWS, GitHub, GitLab, Stripe, Slack, npm, Datadog, PEM private keys...). Those formats cannot be confused with anything else.',
      'Credentials written in the URL, or a token passed in the query string: the value ends up in logs, history and the Referer header.',
      'JWT signed with « alg: none »: its payload can be changed without any key.',
      'Sent in the clear: http carrying a cookie, an Authorization header or a body — therefore interceptable and alterable.',
      'Mixed content, untrusted certificate, domain mismatch, expired certificate, TLS 1.0 or 1.1, broken cipher suite.',
      'Exploitable CORS: origin mirrored back, or « null », with Allow-Credentials — any site can then read the authenticated response.',
      'Cookies: set in the clear without Secure, __Host- or __Secure- prefix not respected, SameSite=None without Secure — cases where the browser rejects the cookie.',
      'Your own patterns: Settings -> Analysis -> Custom secret patterns.'
    ]
  },
  {
    h: 'Exports',
    table: [
      ['HAR 1.2', 'Read by Firefox DevTools, Charles, Fiddler, Postman. Enriched with layers, TLS, stacks and alerts.'],
      ['Sanitised HAR', 'The same HAR, shareable: headers, parameters and values that carry a secret lose their value, and the file says how many.'],
      ['JSON', 'Complete records and core statistics.'],
      ['CSV', 'Spreadsheet-friendly table, UTF-8 with BOM.'],
      ['Markdown', 'Alert report sorted by severity.'],
      ['cURL script', 'Every filtered request, ready to replay from a terminal.'],
      ['Postman collection', 'v2.1 format, grouped by domain, with the responses actually observed.'],
      ['OpenAPI 3.1', 'The API calls described: operations, path parameters, schemas of the bodies sent and received, statuses, authentication. One origin per document, only what was observed, with no captured value.'],
      ['URL list', 'A text file, one URL per line.'],
      ['HAR import', 'Read a capture made elsewhere. A HAR exported by SWIFT comes back identical.']
    ],
    p: ['Per request, the Copy menu produces cURL, wget, HTTPie, fetch, Node, Python, PowerShell, the raw HTTP request or response, a Markdown sheet or the complete JSON record.']
  },
  {
    h: 'Changing traffic: rules and replay',
    p: [
      'By default SWIFT observes without ever modifying or emitting anything.',
      'The Rules view can block, redirect (with $1..$9 capture groups), force HTTPS, rewrite headers and mock a response. While mocking, the real server body is still recorded: the page receives the mock, you see both. The original status code is kept, because Firefox does not let an extension rewrite it.',
      'It also adds, replaces or removes URL parameters (the others keep their exact spelling), loads a mocked response from a file, images included, and throttles a response: the page receives it at the chosen rate, as on a slow network. The templates reproduce Charles\'s "No Caching", "Block Cookies" and "Throttle" tools as its documentation describes them, and target example.com, the domain reserved for examples: just replace it with yours.',
      'Several header or URL-parameter rules aimed at the same request all apply, in order; for blocking, redirecting or forcing HTTPS, the first one decides.',
      'The Replay tab, inside a request detail, sends an editable copy of the request. Rules and replay are off by default and require explicit confirmation. Use them only on targets you are responsible for.'
    ]
  },
  {
    h: 'Real limits',
    p: ['No Firefox extension can go beyond these. Nothing is being worked around here.'],
    ul: [
      'Privileged pages: about:config, about:addons, New Tab, error pages. Every extension is barred from them.',
      'Domains reserved by Mozilla: accounts.firefox.com, addons.mozilla.org.',
      'Traffic outside Firefox: the browser is observed, not the system.',
      'JavaScript stacks for requests issued from a Worker.',
      'WebRTC data-channel payloads (signalling and candidates are logged).',
      'Compressed bodies: Firefox decodes them (gzip, deflate, Brotli, zstd) before any extension, so the compressed stream itself is not seen. A body that still arrives compressed is decompressed here when it is gzip or deflate.'
    ]
  },
  {
    h: 'Extension security',
    ul: [
      'No network output, except deliberate actions, always on a click: the coverage test (towards the active tab own origin), replaying and sending requests, and in the toolbox checking a site, the GraphQL, stream and WebSocket clients, DNS lookups (by Firefox or by the chosen DNS-over-HTTPS resolver) and RDAP questions.',
      'No innerHTML on captured data: an observed site cannot inject anything into this interface.',
      'No eval, no executed string. Strict CSP on extension pages.',
      'Random per-document token between page and extension; interface commands require an internal sender.',
      'Least privilege: the proxy and notifications permissions are optional and requested only when enabled.'
    ]
  },
  {
    h: 'Memory and performance',
    p: [
      'Every limit means 0 = unlimited by default. Without caps everything stays in RAM: over a long session with heavy streams, usage can reach several gigabytes.',
      'The Balanced profile in the settings applies sensible caps in one click.'
    ]
  }
];

export const LESSONS = {
  bienvenue: {
    title: 'Welcome',
    goal: 'Understand what SWIFT does',
    body: [
      { p: 'SWIFT watches everything Firefox sends and receives: pages, images, API calls, WebSockets, cookies, certificates. It starts on its own and needs no configuration.' },
      { p: 'Several capture layers watch the traffic at once, and a correlator glues them back together: one real request always yields one row, never two.' },
      { ul: [
        'The **console** (this page) is the full workbench.',
        'The **sidebar panel** follows traffic while you browse: Alt+Shift+S.',
        'The **compact window** (toolbar icon) is for a quick glance.'
      ] },
      { p: 'The green button at the top left shows capture is running. Click it to pause, click again to resume.' }
    ]
  },
  tableau: {
    title: 'Reading the table',
    goal: 'Know what each column tells you',
    body: [
      { p: 'Open a site in another tab, then come back: rows arrive live. The table has no display cap, even with hundreds of thousands of rows.' },
      { ul: [
        'The **colour bar** on the left shows the risk level found by the analysis.',
        'The **Layers** column shows who saw the request: WR webRequest, JS page probes, PF performance, TLS, PX proxy; IM for an imported request (cURL or HAR).',
        'Clicking a **column header** sorts; a second click reverses the order.',
        'The **Columns** button offers more than thirty: add Server, Protocol or Tags.',
        'The **Follow** button sticks the view to the newest requests; it freezes as soon as you scroll up, and while you read an open request.'
      ] },
      { p: 'Ctrl+click adds a row to the selection, Shift+click selects a range. Exports and deletion then act on the selection.' }
    ]
  },
  filtrer: {
    title: 'Filter and search',
    goal: 'Find one request among thousands',
    body: [
      { p: 'The search box takes free text, but above all precise criteria. Type, and the list narrows instantly.' },
      { code: 'method:POST          POST requests\nstatus:>=400         everything failing\nhost:api.example.com one domain\nsize:>100000         large responses\nduration:>1000       slow requests\ntag:tracker          what the analysis flagged\n-image               exclude images\n/\\/v[0-9]+\\//        regular expression' },
      { p: 'The chips under the toolbar are one-click filters: API, Pages, Errors, Alerts, Third-party, Streams, Pinned…' },
      { p: 'The **bodies** checkbox hands the search to the core: it then searches bodies, headers, WebSocket frames and JavaScript stacks. Bodies never travel to the interface in bulk.' }
    ]
  },
  detail: {
    title: 'The request detail',
    goal: 'See everything about one request',
    body: [
      { p: 'Click a row: the bottom panel opens with twelve tabs. Drag the grey bar to resize it, and move between requests with the up and down arrows.' },
      { ul: [
        '**Overview**: method, status, server, DNS, TLS, context, layers, applied rules.',
        '**Headers**: URL parameters, sent and received headers, click to copy.',
        '**Request** / **Response**: the full body, formatted or raw, hex preview, image displayed.',
        '**Cookies**: parsed Set-Cookie, observed changes, cookies of the domain.',
        '**Security**: TLS version, cipher suite, whole certificate chain.',
        '**Alerts**: what the analysis found, with the value masked.',
        '**Streams**: WebSocket frames and SSE messages.',
        '**Timing**: DNS, connect, TLS, wait, receive, redirects.',
        '**JS stack**: the line of code that triggered the request.',
        '**Replay**: send the request again after editing it.',
        '**Raw**: the complete record, field by field.'
      ] },
      { p: 'The **Copy** menu produces the request as cURL, wget, HTTPie, fetch, Node, Python, PowerShell, raw HTTP, Markdown or JSON.' }
    ]
  },
  securite: {
    title: 'Security alerts',
    goal: 'Read what the analysis finds on its own',
    body: [
      { p: 'Every finished request is audited automatically, and an alert only comes out when the capture proves it: a secret in a known provider\'s format (AWS, GitHub, Stripe…), credentials or a token in the URL, data sent in the clear, a refused certificate, exploitable CORS, a cookie the browser will reject. A missing security header is not a flaw: it is not reported, and known trackers get a tag, never an alert.' },
      { p: 'Sensitive values are **masked** by default: a key shows as "sk_liv…C0 (32)". Masking can be turned off in the settings when you must see the whole value.' },
      { p: 'The Security view gathers everything, sorted by severity. Clicking an alert opens the request concerned.' },
      { p: 'You can add **your own secret patterns** and **your own tracking domains** in the settings; the format is "Name = regular expression = severity".' }
    ]
  },
  flux: {
    title: 'Streams, cookies and logs',
    goal: 'See what the network alone does not show',
    body: [
      { p: '**Live streams** follows WebSockets and Server-Sent Events message by message, both directions. webRequest only sees the handshake: the content comes from probes placed inside the page.' },
      { p: '**Cookies** logs every set, change and removal, including cookies written in JavaScript, with the call stack that wrote them.' },
      { p: '**Navigation** lists the eight Firefox navigation events. **Workers and WebRTC** gathers Workers, Service Workers, WebRTC, WebTransport and page perception metrics (first paint, largest element, layout shifts).' }
    ]
  },
  synthese: {
    title: 'The figures summary',
    goal: 'Step back and look at a whole session',
    body: [
      { p: 'The **Summary** view aggregates the current capture: status and type breakdown, heaviest domains, slowest requests, third-party share, volume exchanged, throughput over time.' },
      { p: 'Every figure comes from the real records of the chosen scope. Change the scope at the top right to compare one tab with the whole of Firefox.' }
    ]
  },
  exporter: {
    title: 'Export and compare',
    goal: 'Get the data out and confront two requests',
    body: [
      { ul: [
        '**HAR 1.2**: read by DevTools, Charles, Fiddler, Postman.',
        '**Full JSON**: everything, including our extensions.',
        '**CSV**: for a spreadsheet.',
        '**Markdown** alert report.',
        '**cURL script**: every filtered request, ready to replay.',
        '**Postman collection**: grouped by domain, with the observed responses.',
        '**OpenAPI 3.1 description**: the API calls described, for Swagger UI, Redoc or a client generator.',
        '**URL list**: a plain text file.'
      ] },
      { p: 'Exports cover the filtered rows, or your selection when you have one. The file is written by the core: closing this window interrupts nothing.' },
      { p: 'Select exactly **two** rows (Ctrl+click) then click **Compare**: header and body differences appear side by side.' },
      { p: 'You can also **import a HAR** captured elsewhere and read it here.' }
    ]
  },
  regler: {
    title: 'Tune the tool',
    goal: 'Fit the capture to your machine and your need',
    body: [
      { p: 'Every limit means **0 = unlimited** by default. Without caps everything stays in RAM: over a long session with heavy streams, usage can reach several gigabytes.' },
      { ul: [
        '**Maximum**: every layer, no limits. The proxy and worker frames stay your choice.',
        '**Balanced**: observe everything, but cap memory. The best everyday compromise.',
        '**Light**: very long sessions, modest machine.',
        '**Quiet observation**: metadata only, no content kept.'
      ] },
      { p: 'Each capture layer can be switched independently, and the System state view shows for each one the setting AND whether the API really exists in your Firefox.' },
      { p: 'The **language** (Firefox\'s, French or English), **simple mode**, theme, density, text size, contrast, time format, icon click behaviour and badge counter are set there too.' },
      { p: '**Simple mode** keeps only Requests, Security, Summary, Toolbox, Settings, Tutorial and Help: enough to work without ever getting lost. The advanced views come back when you turn it off.' }
    ]
  },
  intervenir: {
    title: 'Changing traffic',
    goal: 'Block, redirect, mock, replay — knowingly',
    body: [
      { p: 'By default SWIFT **observes without ever changing anything**. Two mechanisms can change that, both off at first.' },
      { ul: [
        'The **rules engine**: block a request, redirect it, force HTTPS, rewrite headers or URL parameters, **mock a response** (the real body is still recorded), or slow it down to a chosen rate.',
        '**Replay**: send a request again after editing method, URL, headers or body.'
      ] },
      { p: 'Rules are built with fields and buttons, no JSON required. Twelve templates are provided, Charles\'s No Caching, Block Cookies and Throttle among them. A rule always states in plain words what it will do, as "If … then …".' },
      { p: 'Use this only on targets you are responsible for.' }
    ]
  },
  outils: {
    title: 'The toolbox',
    goal: 'Decode, verify and build a value, without sending anything',
    body: [
      { p: 'One **working text**, fifty-two tabs looking at it. You paste a value once — from the clipboard, from a row context menu, or from the "Toolbox" button on a response body — and every tool works on it.' },
      { p: 'Everything is computed in the page. Only the Query the network family sends anything, and only when you click.' },
      { ul: [
        '**Transform**: 141 transformations. "Try everything" applies each decoding (except DNS and WebAuthn) and keeps only the readable results — the right first move on an unknown value.',
        '**JWT**: header, payload, expiry, and the signature really verified when you provide the key — a shared key, a public key or the issuer\'s key set. In a request\'s detail, the Headers tab verifies it on its own when the capture holds the issuer\'s keys.',
        '**Encryption** and **Hashes**: AES, PBKDF2, HKDF, MD5, SHA, CRC-32, HMAC.',
        '**Binary**: Protocol Buffers, MessagePack, CBOR, X.509 certificates, character sets.',
        '**Headers**, **URL**, **IP address**: what the value really says, and what it lacks.',
        '**Image metadata**: where a photo was taken, who took it and with which camera — what it reveals to anyone who downloads it.',
        '**Reference**: statuses, headers, media types, ports, TLS cipher suites — offline.',
        '**Read a response**, **Send a request**, **WebSocket client**, **DNS resolution**: judge pasted headers, then talk to a server yourself — live.',
        '**Check a site**, **GraphQL client**, **HTTP stream (SSE)**, **Whois lookup (RDAP)**: a site judged in one click, an API read through its schema, a stream followed live, a domain and its owner.',
        '**Follow redirects**, **Issued certificates**, **CORS check**, **robots.txt reader**: a link read without clicking, a domain’s certificates, a CORS error explained, the crawlers a site lets in.',
        '**Explore an API**, **Compare two HARs**, **Email headers**: an API tried from its description, two loads compared, a suspicious email judged.',
        '**Certificate chain**, **Key and CSR**, **Webhook signature**, **Types from JSON**, **Security headers**: PKI, webhooks, types and the server configuration, done in the browser.',
        '**Full report**, **Site privacy**, **Page performance**, **OAuth sign-ins**, **Browser cookies**, **Monitoring**: a site judged in one click, what it does with you, its speed, its sign-ins, its cookies — and what changes, monitored.'
      ] },
      { p: 'A result can be taken as the input of another tool: you chain the steps without ever retyping anything.' },
      { p: 'Not sure which tool to pick? Under the working text, the **This text looks like** line suggests it: one click takes you there.' }
    ]
  },
  limites: {
    title: 'Verify, and know the limits',
    goal: 'Know what is captured, and what cannot be',
    body: [
      { p: 'The **coverage test** in System state fires real requests from the active tab, towards its own origin only: fetch, POST with body, XHR, image, sendBeacon, EventSource, WebSocket and a script tag. It then counts the rows that appeared.' },
      { p: 'What no Firefox extension can do, and SWIFT therefore does not claim to do:' },
      { ul: [
        'Privileged pages: about:config, about:addons, New Tab, error pages.',
        'Domains reserved by Mozilla: accounts.firefox.com, addons.mozilla.org.',
        'Traffic outside Firefox: the browser is observed, not the system.',
        'JavaScript stacks for requests issued from a Worker.',
        'WebRTC data-channel payloads (signalling is logged).',
        'Compressed bodies: Firefox decodes them before any extension; the compressed stream is not seen. If one still arrives compressed, gzip and deflate are decompressed here.'
      ] },
      { p: 'That is everything. The reference help stays available at any time, and this tutorial can be restarted from the settings.' }
    ]
  }
};
