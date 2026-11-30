<div align="center">

<img src="icons/icon.svg" width="96" alt="SWIFT">

# SWIFT

**See what your browser really sends.**
A network inspector for Firefox: every request captured once, explained in plain words, and changeable.
Free and open source. No proxy, no certificate, no account. Nothing leaves your machine.

Created by **D4RK** · <sub>formerly INTERCEPTOR, renamed in 5.0</sub>

[![Latest release](https://img.shields.io/github/v/release/isneoz1/interceptor?style=flat&label=Release&color=5155E8)](https://github.com/isneoz1/interceptor/releases/latest)
[![Tests](https://github.com/isneoz1/interceptor/actions/workflows/tests.yml/badge.svg)](https://github.com/isneoz1/interceptor/actions/workflows/tests.yml)
![Firefox 115+](https://img.shields.io/badge/Firefox-115%2B-FF6611?style=flat&logo=firefoxbrowser&logoColor=white)
![Manifest V2](https://img.shields.io/badge/Manifest-V2-444?style=flat)
[![MIT licence](https://img.shields.io/badge/Licence-MIT-00DDFF?style=flat)](LICENSE)
![No dependencies](https://img.shields.io/badge/Dependencies-none-2ea043?style=flat)
![5273 assertions](https://img.shields.io/badge/Assertions-5273-2ea043?style=flat)
![English and French](https://img.shields.io/badge/UI-EN%20%2F%20FR-444?style=flat)

[**Website**](https://isneoz1.github.io/interceptor/) · [**Try it in 60 seconds**](#try-it-in-60-seconds) · [**Download**](https://github.com/isneoz1/interceptor/releases/latest) · [**Why not the built-in panel?**](#firefox-already-has-a-network-panel-why-this) · [**Screenshots**](#2-screenshots) · [**How it works**](#4-how-it-works-the-capture-layers) · [**Changelog**](CHANGELOG.md)

<img src="docs/teaser.gif" alt="Twenty seconds of SWIFT at work: searching the requests, reading a token, a 200 that hides an error, what a photo reveals, defanging an address, a one-click rule" width="100%">

<sub>Twenty seconds of the running tool. <a href="https://isneoz1.github.io/interceptor/#film"><b>Watch the whole tour</b></a> — three and a half minutes, eleven chapters.</sub>

</div>

> Firefox's network panel shows one tab's traffic, while it is open.
> SWIFT keeps recording with it closed and **explains what it saw** — the response body read
> off the wire, the JavaScript stack that triggered a call, the TLS suite that carried it, the
> exact reason a cookie will be rejected — and lets you block it, rewrite it, or send it again.
>
> Eight capture layers, zero duplicated rows, no telemetry, no dependencies, and an analyser
> that refuses to report anything it cannot prove.

> [!NOTE]
> **New in 6.4** — the investigation tools in one click, and what a site does with you.
> A **full report** of a domain — its site, DNS, registration, issued certificates checked against
> its CAA policy, robots.txt, CORS and security headers — saved, compared with the last one,
> exported as Markdown or HTML. **Site privacy**: the third parties a page contacts, the trackers
> Firefox recognises, and what they learn — your email, hashed or not, the page you visit, your
> identifiers. **Page performance**: the waterfall and what slows it down. **OAuth sign-ins**
> rebuilt end to end — state, PKCE, nonce, audience and id_token signature checked. **Browser
> cookies** read, judged, edited and exported. **Monitoring** of sites, domains, DNS and APIs, with
> notifications. **API tests** in Send a request, a whole collection run with a JUnit report;
> **mocks** created from an OpenAPI description; sessions exported as **Playwright, Cypress, Hurl
> and REST Client** tests. And a fix: a captured form is now replayed and exported exactly as it
> was sent (`a=1&b=2`), no longer one field per line.
>
> **6.3** — twelve tools and the *Investigate a site* family: redirects, Certificate Transparency,
> CORS, robots.txt, OpenAPI, email headers, HAR comparison, certificate chains, webhooks, keys and
> CSRs, types from JSON, security headers, and a YAML reader.
>
> **6.2** — check a site in one click, DNS over HTTPS read in plain words, Whois (RDAP), a GraphQL
> client, Server-Sent Events, saved requests with `{{variables}}`, and the toolbox that suggests
> the tool.
>
> **6.1** — send a request, open a WebSocket, resolve a name and read a pasted response, all from
> the toolbox; and every view live, from Security to the Comparison.
>
> **6.0** — a two-minute guided tour, a quick guide at the top of Help, twelve ready-made
> searches, an empty table that says why it is empty, a signed test token in the JWT tool —
> and the bugs that made SWIFT look empty or broken when it was not.
>
> [Every earlier version →](CHANGELOG.md)

---

## In one look

<img src="docs/images/vitrine-photo.png" alt="What a photo gives away: SWIFT reads the GPS position, the author and the camera serial number of a captured image" width="100%">

<img src="docs/images/vitrine-capture.png" alt="One request, one row: eight capture layers observe the same call, and a correlator merges them" width="100%">

<img src="docs/images/vitrine-api.png" alt="GraphQL, JSON-RPC and SOAP calls named in the table, and a 200 response that carries an error, read with its path and code" width="100%">

<img src="docs/images/vitrine-signaux.png" alt="An API version announcing its deprecation and end of service, with its remaining quota, read from its response headers" width="100%">

<img src="docs/images/vitrine-palette.png" alt="Ctrl+K opens a command palette over every view, tool and action" width="100%">

<img src="docs/images/vitrine-securite.png" alt="Every finished request is audited on its own, and nothing is reported that cannot be proven" width="100%">

<img src="docs/images/vitrine-outils.png" alt="141 transformations across 52 tools, computed locally, and the tools that query the network on your click" width="100%">

<div align="center">
<sub><b>Every image on this page is a screenshot of the running tool</b>, not a mockup. They are
produced by <code>node tools/captures.mjs</code>, which renders the real console in a headless
browser fed by traffic that went through the <b>real kernel</b> — same store, same analyser,
same statistics as in Firefox.</sub>
</div>

---

## Try it in 60 seconds

No account, no build step, no package to install.

```
1. Download or clone this repository
2. Open  about:debugging#/runtime/this-firefox  in Firefox
3. Click "Load Temporary Add-on…" and pick  manifest.json
```

Capture starts immediately, and a **two-minute guided tour** shows where everything is —
replay it any time from Help. Browse anything, then press **Ctrl+K** and type `req` to open
the request table. There is nothing to configure — and nothing leaves your machine, because
there is nowhere for it to go.

<sub>The extension disappears when Firefox restarts: that is what temporary loading means.
For something lasting, see [Installation](#3-installation).</sub>

### Then, six things to try

1. **See what a photo gives away.** Open a page with photos, click an image in the table,
   open *Response*: its GPS position, its author and its camera, when the file carries them.
2. **Find what fails.** Type `status:5xx` in the search box, or `method:POST host:api.`.
3. **Read a token.** Click a request with an `Authorization: Bearer` header and open *Headers*:
   the claims, the dates, and the signature checked when the issuer's keys were captured.
4. **Slow a site down.** In *Rules*, turn the engine on, click *Throttle a domain*, put your
   host in the card and tick it: the page now loads at 50 kB/s.
5. **Clean your links.** In *Rules*, click *Remove tracking parameters* and tick it: `utm_*`,
   `fbclid` and `gclid` go from every address.
6. **Check a site.** In the *Toolbox*, paste a domain name: the line *This text looks like*
   offers *Check a site*. Allow replay, click *Check*: TLS, certificate, redirects, protections,
   cookies and `security.txt`, line by line.

If SWIFT saves you an hour, a ⭐ on this page is how the next person finds it.

---

## Firefox already has a network panel. Why this?

Because the built-in panel shows what happened, on one tab, while it is open. Most of the time
the question is *why*.

| The question you actually have | The built-in panel | SWIFT |
|---|---|---|
| What happened before I opened the tools? | Nothing: it records while it is open | Everything **from the first request**, with DevTools closed |
| What did the server send back? | The body, up to 1 MiB by default | The body **read off the wire as it arrives**, whole by default |
| Which line of my code caused this call? | A Stack Trace tab, while it is open | The **JavaScript stack** behind `fetch`, `XHR`, `sendBeacon` and WebSocket calls, kept with the capture |
| Why is my CORS request blocked? | The reason on the failed row | The `OPTIONS` preflight **paired with the request it authorised**, naming the header that refused |
| Why is this cookie ignored? | The cookies sent and received | The **exact rule it breaks** — prefix, `SameSite`, `Secure`, domain |
| What did that WebSocket frame mean? | Parsers for JSON, Socket.IO, SockJS, SignalR, WAMP and STOMP | Those too, plus **GraphQL**, **JSON-RPC**, **MQTT**, **Phoenix**, **Action Cable** and **Pusher** — and **never a label without proof** |
| Did my gRPC-Web call succeed? | HTTP 200 | The **`grpc-status` in the trailers**, which is what actually decides |
| What protects this page? | The headers one by one, TLS in the Security tab | **HSTS, CSP, framing, `nosniff`, Referrer-Policy, Permissions-Policy, cross-origin isolation** read together, with what applies when nothing is said |
| Is this token genuine? | The header, as text | Every **JWT verified with the key its issuer publishes**, captured in the same session — or the reason it cannot be |
| What is in this SSO login? | The parameters, as text | The **OAuth 2.0 / OpenID Connect** request checked against RFC 9700, or the **SAML** message decoded — issuer, audience, validity, and **what is actually signed** |
| Is this request really signed? | Two headers, as text | The **HTTP message signature (RFC 9421)** rebuilt byte for byte — what it covers and what it leaves out — and **verified** with the key you paste |
| What did this passkey sign-in prove? | The request body, as sent | The **WebAuthn** ceremony opened — domain fingerprint recomputed, presence and verification flags, synced key or not — and the sign-in **signature verified** with the public key of the captured registration |
| What did this DNS over HTTPS query ask? | Binary `application/dns-message` | The **question and every answer** decoded, with the EDNS options — client subnet, padding, extended DNS errors |
| Where was this photo taken? | The image and its dimensions | The **GPS position, author, camera serial number** and software it carries, said in one sentence |
| Is a secret leaking in this traffic? | — | Every finished request **audited on its own**, with the value masked in the report |
| Can I change a request before it leaves? | Block a URL, throttle, or edit and resend it afterwards | **Pause it, edit it, release it** — or block, redirect, rewrite, mock and throttle by rule |
| Can I share this capture safely? | A HAR file | A HAR with **secrets masked**, next to the faithful one |

It is not a replacement for the DevTools panel. It is what you open when the panel has
stopped being enough.

### And a debugging proxy?

A proxy such as Charles sits between your machine and the network, so it sees what SWIFT
cannot: your other apps and other browsers. In exchange, reading HTTPS means
[trusting its own root certificate](https://www.charlesproxy.com/documentation/using-charles/ssl-certificates/),
and Charles costs [USD 50 per licence](https://www.charlesproxy.com/buy/). SWIFT lives inside
Firefox and reads what Firefox has already decrypted: nothing to set up, nothing to pay, and
its rules include Charles's everyday tools — No Caching, Block Cookies, Throttle and Map Local.

---

## Table of contents

1. [What it is](#1-what-it-is)
2. [Screenshots](#2-screenshots)
3. [Installation](#3-installation)
4. [How it works: the capture layers](#4-how-it-works-the-capture-layers)
5. [One request = one row: the correlator](#5-one-request--one-row-the-correlator)
6. [Surfaces: popup, sidebar, console](#6-surfaces-popup-sidebar-console)
7. [The views, one by one](#7-the-views-one-by-one)
8. [The detail panel: twelve tabs](#8-the-detail-panel-twelve-tabs)
9. [Search: full syntax](#9-search-full-syntax)
10. [The security analyser](#10-the-security-analyser)
11. [The toolbox: 52 tools in 8 families](#11-the-toolbox-52-tools-in-8-families)
12. [Acting on traffic: rules and interception](#12-acting-on-traffic-rules-and-interception)
13. [Replaying a request](#13-replaying-a-request)
14. [Import and export](#14-import-and-export)
15. [Settings](#15-settings)
16. [Keyboard shortcuts](#16-keyboard-shortcuts)
17. [Privacy: what leaves the machine](#17-privacy-what-leaves-the-machine)
18. [Code architecture](#18-code-architecture)
19. [Why the source is in French](#19-why-the-source-is-in-french)
20. [Tests](#20-tests)
21. [Building the package](#21-building-the-package)
22. [Contributing](#22-contributing)
23. [Licence](#23-licence)

---

## 1. What it is

SWIFT is a Firefox extension that observes **everything** the browser sends and
receives, then gives you the means to understand it and act on it.

The browser's built-in network tools show you requests. SWIFT goes further on four
specific points:

| | What SWIFT does |
|---|---|
| **You never hunt for a feature** | `Ctrl+K` opens a command palette over every view, every tool and every action — **and over the 858 reference lines**. Type three letters — `chm` finds *Sites and paths*, `cook` finds *Cookies* — or type `cache-status`, `429`, `PROPFIND` and get the explanation itself. The registry is built from the real tables, so anything added later appears in it without anyone remembering to register it. |
| **It reads what the browser cannot** | A `application/grpc-web+proto` body is a run of length-prefixed frames, and its **real verdict lives in the trailers** — a gRPC-Web call can answer HTTP 200 and still have failed. The detail panel decodes the frames, the protobuf inside them, and the `grpc-status` that actually decides. |
| **It names every API call** | On the wire, every GraphQL request looks the same: `POST /graphql`, status 200. SWIFT reads the document and puts **the operation that runs in its own column** — `query GetUser`, `mutation Save` — searchable with `gql:`. The detail shows the variables, a batch call by call, an Apollo persisted query **with its SHA-256 recomputed**, and the response's real verdict: complete, partial, execution error or request error, each error with its path. A mutation sent with `GET`, which GraphQL over HTTP forbids, is pointed out along with what the server did with it. The document reader is checked against `graphql-core`, the Python port of the reference implementation. **JSON-RPC 2.0 and SOAP** calls get the same treatment: the method or operation next to the path (`rpc:`), results and errors with the meaning of their code, the SOAP fault, and whether the HTTP status agrees with the body — checked against the examples of their specifications. |
| **It reads what the browser reports about itself** | CSP violations, network errors (NEL), deprecated APIs, interventions: browsers send them in `POST`s that nobody reads. SWIFT opens them field by field, and reads the `Reporting-Endpoints`, `Report-To` and `NEL` headers that ask for them — including the endpoints the browser will ignore, and why. |
| **It turns traffic into an API description** | The captured API calls, exported as **OpenAPI 3.1**: operations, path parameters, request and response schemas, status codes, authentication schemes. It describes only what was observed, says so in the document, and copies no captured value into it. Validated with `openapi-spec-validator` and `jsonschema`. |
| **It says what happened, in one sentence** | Every request opens on a verdict: *Succeeded: 200 OK, in 168 ms*, *Refused by the server: 403 Forbidden*, *Blocked by the “Trackers” rule*, *Response 200, but 1 GraphQL error in the body* — with a button to the tab that holds the details. Nothing in it is guessed: each verdict reuses a reading that is proven elsewhere. |
| **It checks what a body claims** | A body announced as JSON that is in fact an HTML error page, an image announced as PNG whose bytes are a JPEG, an RFC 9457 problem whose `status` contradicts the HTTP status: said plainly. For text served without compression, SWIFT compresses the bytes it received and tells you what gzip would have saved — measured, not estimated. A site's `security.txt` is checked against RFC 9116: contacts, expiry, canonical address, signature. |
| **It shows what a photo gives away** | An image published on a site can carry **where it was taken** — GPS latitude, longitude, altitude — with the author's name, the camera's serial number and the software that edited it. SWIFT reads the EXIF, XMP and PNG text blocks of a captured JPEG, PNG or WebP, and says in one sentence what it reveals to anyone who downloads it. Checked against tags written and read back by Windows GDI+. |
| **It reads what the server announces** | `Deprecation` and `Sunset` give the date an API is abandoned and the date it stops (RFC 9745, RFC 8594) — gathered in the Summary, found with `tag:deprecie`, and stated under the verdict. Rate limits say what is left and when to retry: RFC 9110 `Retry-After`, and the three generations of the IETF `RateLimit` draft still in use, each one named. `Link` headers are read against the IANA registry of 134 link relations, and a preloaded resource is checked against the capture: was it requested at all? `Alt-Svc` (the HTTP/3 offer and how long it lasts), `Cache-Status` (each cache on the way, a hit or why it forwarded), `CDN-Cache-Control` and `Priority` complete the picture, and `Proxy-Status` says which proxy produced a 502 or 504 itself, and why, from the IANA registry of 33 proxy error types. Every example of these specifications runs in the tests. |
| **It shows what was sent, exactly** | `JSON.parse` turns every number into a double: `1234567890123456789`, an ID written as a number, comes out as `1234567890123456800`, and a key written twice keeps only its last value. SWIFT reads JSON without converting it, so the formatted body, the comparison, the toolbox and the API readers — GraphQL variables, JSON-RPC ids and results, JWT claims, RFC 9457 problems — show the digits that were sent, and the Response tab names the integers a JavaScript client will read rounded. Checked against `JSON.parse` on twenty thousand generated texts: the same ones accepted, the same ones refused. |
| **It checks, rather than repeats** | When a server announces `Content-Digest: sha-256=…`, SWIFT **recomputes the digest on the exact bytes it captured and says whether it matches**, showing both values when it does not. The digest covers the compressed stream, and Firefox decodes a compressed response before any extension sees it: so a match proves itself, a mismatch is asserted only for a response that was not compressed, and otherwise the tab says why there is no verdict rather than report a false mismatch. RFC 9530 and the older RFC 3230 form, plus `Content-MD5`. |
| **It says where the time went** | `Server-Timing` next to the duration actually measured: the server claims 100 of the 214 ms, and the other 114 are network, queueing, or time it does not count. |
| **It finds the cause, not the symptom** | When a CORS request fails, the browser shows the error on *that* request — while the cause sits in the `OPTIONS` preflight a few rows above. SWIFT pairs the two and says which header blocked it: a missing `Access-Control-Allow-Methods`, an origin that does not match, or the classic `*` with credentials, which no browser accepts. |
| **It misses nothing** | Eight capture layers run in parallel: `webRequest`, response bodies via `StreamFilter`, TLS via `securityInfo`, DNS resolution, navigation, cookies, page probes (`fetch`, `XHR`, WebSocket, SSE, Beacon, WebRTC, `PerformanceObserver`), and an optional passive proxy. What one layer misses, another sees. |
| **It never counts twice** | A correlator pairs observations coming from different layers. One real request produces **one** row, even when five layers saw it. Two identical polling `GET`s stay two separate rows. |
| **It explains** | 63 status codes, 40 methods, **229 headers — the whole of the IANA permanent registry, checked by a test**, plus the de-facto ones the registry has never taken in (`X-Forwarded-For`, `CF-Ray`, `RateLimit`, `Sec-GPC`) — 70 media types, 83 ports, 31 TLS cipher suites, TLS alerts, QUIC and HTTP/3 errors, DNS record types. All described in the tool, offline. |
| **It never guesses** | The security analyser only reports what is **provable** from what was captured. Every finding carries its evidence. A missing hardening header is not a vulnerability, so it is not reported. |

**What it is not**: not a proxy, not a vulnerability scanner, not an attack tool. Everything
happens inside your Firefox, on your machine.

**By the numbers**: 322 JavaScript modules, ~68,000 lines, zero external dependencies,
5273 automated assertions, English and French interface — French on a French Firefox, English otherwise.

---

## 2. Screenshots

> Every image below is a screenshot of the real tool. They are produced by
> `node tools/captures.mjs`, which renders the actual console in a headless Chromium fed by
> traffic that was run through the **real kernel** — same store, same analyser, same
> statistics as in Firefox. These are not mockups.

### The request table

All traffic, one row per request. Configurable columns, sorting, quick facets, virtualised
scrolling (the table stays fluid at tens of thousands of rows).

![Requests view](docs/images/console-requetes.png)

### The command palette

`Ctrl+K` from anywhere. Type a few letters and the matching views, tools and actions rank
themselves; the letters you typed are highlighted so you can see why a result matched. The
list is built from the real view and tool tables, so it never falls out of step with what
the extension can actually do.

**It answers questions too, not just "where is that screen".** The same box searches all
858 reference lines — every header, status code, method, media type, port, TLS cipher
suite, TLS alert, HTTP/2, HTTP/3, QUIC error, DNS record type, DNS response code, link
relation and proxy error type.
Type `cache-status`, `429` or `PROPFIND` and press Enter: the reference opens on that
exact entry, already explained. No tab to find, no table to pick first.

Commands still come first when both match — `cookies` offers the Cookies view before the
`Cookie` header — so the palette never becomes harder to use as the tables grow.

![Command palette](docs/images/console-palette.png)

### The Security view

What the analyser was able to **prove**, ranked by severity, each finding carrying its
evidence and a link back to the originating request.

![Security view](docs/images/console-securite.png)

### A request in detail

Twelve tabs covering the whole record, including a "Raw" tab that prints the complete
object: no captured data can escape display.

![Detail panel](docs/images/console-detail.png)

### GraphQL, named and judged

On the network, one more `POST /graphql` with status 200. In the table, the operation that
ran is written next to the path; in the detail, the response says what the status hides: one
error, at `product.reviews`, so the result is partial.

![GraphQL response read in the detail panel](docs/images/console-graphql.png)

### Headers, read and interpreted

Every header is explained. The **CSP policy** is broken down directive by directive, with a
plain-language statement of what it actually allows. **Cache freshness** is recomputed from
the RFC 9111 formulas, using the headers actually received and the timestamps actually
measured.

![Headers tab](docs/images/console-entetes.png)

### What the server announces

An API that says, in its headers, that this version is deprecated and when it will stop
(RFC 9745, RFC 8594), how much quota is left (the IETF RateLimit draft), which page comes
next (`Link`, read against the IANA registry), whether HTTP/3 is on offer (`Alt-Svc`) and
what each cache did with the response (`Cache-Status`), and which proxy, if any, produced the
response itself (`Proxy-Status`). Each block appears only when the header is there.

![Server signals in the Headers tab](docs/images/console-signaux.png)

### What a photo gives away

The Response tab of a captured image says what it reveals to anyone who downloads it: where it
was taken, who took it, the camera's serial number.

![A captured photo: GPS position, author and camera serial number](docs/images/console-photo.png)

### The numeric summary

The figures for the observed scope: statuses, resource types, real protocols, active capture
layers, content types, analysis tags, and domains by volume, by count and in error; the
requests over time; the slowest, heaviest and most flagged requests, the same addresses
downloaded several times, and the addresses whose server announces their retirement. On demand, it measures what gzip would have saved on the text
responses served without compression.

![Summary view](docs/images/console-synthese.png)

### Sites and paths

What exists on the visited sites, host by host, reconstructed from observed traffic.

![Sites and paths view](docs/images/console-sites.png)

### The toolbox

141 transformations across 52 tools, grouped into eight families by intent: decode, hash, measure, inspect, query the network, investigate a site — everything is
computed locally, except what you send yourself; paste anything, and the toolbox suggests the tool that reads it.

![Toolbox](docs/images/console-outils.png)

### The reference

858 reference lines in 16 reference tables, offline. **All** searches every one of them at once, so you do
not have to know which table answers your question — type `timeout` and get the two status
codes, the header, the HTTP/2 error and the network error together. It searches the
explanations as well as the names: `ocsp` finds the TLS alert that mentions a stapled OCSP
response, which is nowhere in its name.

![Reference tables](docs/images/console-reference.png)

### Rules

Block, redirect, force HTTPS, rewrite headers or URL parameters, mock a response (typed or
loaded from a file), inject latency, throttle a response, replace a pattern inside a body —
and twelve one-click templates, Charles's No Caching, Block Cookies and Throttle among them.

![Rules view](docs/images/console-regles.png)

### System state

What each layer is actually capturing, and the kernel's own counters.

![System state view](docs/images/console-etat.png)

### Settings

Every option, plus four ready-made profiles.

![Settings view](docs/images/console-reglages.png)

### Built-in help

The complete manual, offline, inside the extension.

![Help view](docs/images/console-aide.png)

---

## 3. Installation

### A. Temporary load (simplest way to try it)

1. Open `about:debugging#/runtime/this-firefox` in Firefox.
2. Click **Load Temporary Add-on…**.
3. Pick the `manifest.json` file at the root of the repository.

Capture starts immediately, with nothing to configure. The extension disappears when
Firefox restarts — that is how temporary loading works.

### B. `.xpi` package

Download it from the [latest release](https://github.com/isneoz1/interceptor/releases/latest),
or build it yourself:

```powershell
.\build.ps1
```

The package is written to `dist/swift-<version>.xpi`. Firefox only installs an
**unsigned** `.xpi` on **Developer Edition**, **Nightly** or **ESR**, and only after setting
`xpinstall.signatures.required` to `false` in `about:config`. On a standard Firefox, use the
temporary load above.

### C. First run

Nothing to configure. On first start the console opens on the request table with a
two-minute guided tour of the interface; Help starts with a quick guide, *I want to… → do
this*. After that:

- **Ctrl+Shift+Y** — the compact window
- **Alt+Shift+S** — the sidebar panel
- **Alt+Shift+I** — the full console in a tab
- **Ctrl+Shift+U** — pause / resume capture, even outside the console

### Permissions requested, and why

| Permission | What it is for |
|---|---|
| `<all_urls>`, `webRequest`, `webRequestBlocking` | Seeing requests, reading response bodies and TLS details — Firefox allows both only from a blocking listener — and, if you enable rules or interception, modifying requests |
| `webNavigation` | Knowing which page originated which request |
| `cookies` | Logging every cookie set, changed or removed |
| `dns` | Resolving names to show the address actually contacted |
| `storage`, `unlimitedStorage` | Keeping your settings, and the session if you enable persistence |
| `downloads` | Writing export files to disk |
| `clipboardWrite` | The "Copy" buttons |
| `contextMenus` | The context-menu entries |
| `proxy`, `notifications` | **Optional**: requested only if you turn those features on |

---

## 4. How it works: the capture layers

The kernel (`background/`) starts eight layers in the order of a request's life cycle. Each
one sees something the others cannot.

```
   ┌─ proxy ─────────── earliest hook (optional, passive)
   │
   ├─ webRequest ────── 9 events: onBeforeRequest → onCompleted / onErrorOccurred
   │   ├─ StreamFilter ─ the response body, as it arrives on the wire
   │   ├─ securityInfo ─ certificate, TLS version, cipher suite
   │   └─ dns.resolve ── canonical name and resolved addresses
   │
   ├─ navigation ────── page context: which document, which frame
   │
   ├─ cookies ───────── cookie mutations, including those made from JavaScript
   │
   └─ page probes ───── injected into the page (content/hooks.js):
       fetch, XMLHttpRequest, WebSocket, EventSource (SSE), sendBeacon,
       WebRTC, WebTransport, workers and Service Workers,
       PerformanceObserver, page perception metrics, JS call stacks
```

**Why several layers?** Because none of them is enough on its own:

- `webRequest` does not give you the response body → `StreamFilter` does.
- `webRequest` never sees a request served from cache or by a Service Worker →
  `PerformanceObserver` does.
- `webRequest` cannot tell you *which line of JavaScript* triggered the call → the page
  probe captures the stack.
- Individual WebSocket frames never pass through `webRequest` → the probe reads them.

Each layer can be enabled and disabled independently in the settings, and the **System
state** view shows live what each one is actually capturing.

---

## 5. One request = one row: the correlator

This is the heart of the project, and the hardest problem in it. Three layers can each
report the same request - `webRequest`, the page probes and `PerformanceObserver` - and two
more (`tls`, `proxy`) tag the record afterwards. The result must be a single row.

The correlator (`background/core/dedup.js`) enforces three strict rules:

1. **Two observations from the same layer never merge.**
   Two identical `GET`s issued by a polling loop stay two distinct rows. That is what you
   want to see.

2. **A secondary observation joins a record at most once.**
   Strict 1:1 pairing, FIFO. `webRequest` is the authoritative layer; the others attach to
   it, each exactly once.

3. **An orphan observation becomes its own row.**
   If no parent is found within the correlation window, the observation is promoted to a
   standalone row. **Nothing is ever lost** — a Service Worker request, which appears in no
   `webRequest` event at all, stays visible.

The pairing signature is `METHOD + normalised URL + tab/frame`. URL normalisation
(lowercasing, default port removed, `.` and `..` segments resolved) means
`HTTPS://A.FR:443/x/../y` and `https://a.fr/y` produce the same key.

The **Merges** counter in the status bar shows how many observations were paired. The
**System state** view breaks down layers, promoted orphans and pending queues.

---

## 6. Surfaces: popup, sidebar, console

One **console page** serves as sidebar panel, full-screen tab, detached window and options
page; the popup is a separate, lighter page. The layout adapts to the available width, and
the type scale follows the window — tighter in a narrow sidebar, larger on a wide display,
never below 88 % or above 130 % of the size you chose.

| Surface | How to open | What for |
|---|---|---|
| **Popup** | Click the toolbar icon (by default), `Ctrl+Shift+Y` | A quick glance: counters, pause, jump to the console |
| **Sidebar panel** | `Alt+Shift+S` | Watching while you browse — the page stays visible |
| **Full console** | `Alt+Shift+I` | The complete workstation |
| **Detached window** | The dock button at the top of the console | A window of its own: right, left, top, bottom, centre, full screen, or wherever you leave it |
| **Options page** | Add-ons manager | The same console |

What clicking the icon opens is your choice — popup, tab, sidebar or detached window — in
the settings or from the dock button, which remembers it.

Wherever it opens, the **Active tab** scope means the tab you are browsing: in the sidebar
it follows you when you switch tabs; in a console opened as a tab or a detached window — which
is itself the active tab of its window — it takes the web tab you used last, and its tooltip
names it.

<div align="center"><img src="docs/images/popup.png" width="380" alt="Popup"></div>

---

## 7. The views, one by one

The sidebar groups 17 views into six families. **Simple mode** (in settings) hides the
advanced views and keeps only the essentials.

**Every view is live.** The requests, streams and the open detail follow the traffic as it
arrives; Security, the three logs, the Summary and Sites and paths read the core again
whenever its counters move — at most once a second — and keep your place, your filter and
the rankings you unfolded; a Comparison whose requests are still receiving reads them again
on its own. Nothing waits for a click on « Refresh ».

### Traffic

| View | What it shows |
|---|---|
| **Requests** | All traffic, request by request. The table is virtualised with an exact-height invariant, so `scrollHeight` never shifts while you scroll and the wheel stays smooth at any zoom level. Configurable columns, sorting on any column, quick facets (API, pages, resources, streams, errors, alerts, third-party, slow…), multiple selection, per-row context menu, free-text annotation and colour marking. The table is virtualised: only visible rows are drawn. |
| **Security** | The analyser's findings, grouped by severity, each with its evidence and a link to the request. Rendered in batches as you scroll, so nothing is capped and nothing freezes. The report can be exported as Markdown. |
| **Summary** | The overall figures: requests, domains, volumes received and sent, median duration, errors, third-party share, encrypted share, cache, frames, cookies. Then the breakdowns: statuses, resource types, domains by volume, by count and **in error**, real protocols, content types, capture layers; the slowest, heaviest and most-flagged requests, **the same addresses downloaded several times**, and — on demand — **the compression possible across the whole capture**, measured by compressing with gzip every text response that was served without it. |
| **Sites and paths** | The tree of what exists on each visited host, reconstructed from traffic. Useful to see an application's real surface. |
| **Live streams** | WebSocket and Server-Sent Events, message by message, with direction (in/out), timestamp and payload. **It keeps your place while traffic keeps arriving**, and draws a long session in batches as you scroll, so nothing is left out and nothing freezes. Frames riding a known subprotocol are also read: `42["order",{...}]` is shown as *socket.io EVENT "order"*, alongside the raw frame. Eleven families are decoded, each by its published specification: **Engine.IO / socket.io**, **STOMP**, **SignalR**, **GraphQL over WebSocket** (both `graphql-transport-ws` and Apollo's older `graphql-ws`, with the operation name), **JSON-RPC 2.0** (web3, LSP), **WAMP** (JSON, batched, MessagePack, CBOR), **SockJS** (with the STOMP it usually carries), **Phoenix Channels**, **Action Cable**, **Pusher** and binary **MQTT 3.1.1 / 5**, packet by packet. **A frame gets a label only when something proves it**: its form cannot belong to anything else (`"jsonrpc":"2.0"`), or the connection says so — the subprotocol the server negotiated, or a URL such as `/socket.io/?EIO=4`. A text like `2024` or `3` is not called an Engine.IO ping, and binary bytes are never read as MQTT without the `mqtt` subprotocol. |
| **Comparison** | Two requests side by side, line by line: headers, bodies, timings. Two JSON bodies are also compared by **structure**: the JSON Patch (RFC 6902) that leads from one to the other, whatever the formatting and the order of members, listed in plain words and ready to copy. Select two rows and press `C`. |

### Logs

| View | What it shows |
|---|---|
| **Cookies** | Every cookie set, changed or removed, with the cause and all its attributes. Like the other logs, rendered in batches: no entry is hidden behind a display cap. |
| **Navigation** | Page and frame changes: start, commit, DOM ready, completion, errors, history changes. |
| **Workers and WebRTC** | Workers, Service Workers, WebRTC connections and page performance metrics. |

### Tools

| View | What it shows |
|---|---|
| **Toolbox** | See [section 11](#11-the-toolbox-30-tools-in-7-families). |

### Acting on traffic

| View | What it shows |
|---|---|
| **Rules** | Automatic interception rules. See [section 12](#12-acting-on-traffic-rules-and-interception). |
| **Interception** | The queue of suspended requests, to edit then release one by one. |

### System

| View | What it shows |
|---|---|
| **System state** | What each layer is actually capturing, the browser capabilities detected, and the counters of the store, the correlator and the analyser. This is the view to check when something seems to be missing. |
| **Internal log** | SWIFT's own errors, and the log of its own commands. Exportable for a bug report. |
| **Settings** | See [section 15](#15-settings). |

### Learning

| View | What it shows |
|---|---|
| **Tutorial** | Twelve lessons to get to grips with the tool. A lesson is only ticked once you have actually performed the action — never on your behalf. |
| **Help** | The complete manual, offline. It opens on a quick guide — *I want to… → do this* — and a clickable table of contents. |

And over every view, the **guided tour**: thirteen steps that light up the capture button, the
search, the one-click filters, the table, the scope, the sidebar, the menus and the status bar,
two sentences each. It skips what the window is too narrow to show, takes the arrow keys and
`Esc`, and never clicks anything for you. It starts by itself after installation; Help, the
Tutorial, the Actions menu and `Ctrl+K` start it again.

---

## 8. The detail panel: twelve tabs

Click a row and the panel opens at the bottom, resizable. The ↑ ↓ arrows move to the
previous or next request **in displayed order**, filters included.

| Tab | Contents |
|---|---|
| **Summary** | **The verdict in one sentence** — with, under it, when the server asks to retry and any deprecation it announces — then identity (method, URL, status with its meaning, media type), network (IP, real protocol, cache, on-the-wire sizes, performance metrics), context (tab, window, frame, document, origin, third-party, Firefox tracking classification), **where the request comes from** as Firefox declares it (`Sec-Fetch-Site`, `-Mode`, `-Dest`, `-User`, in plain words), and the free-text annotation. |
| **Headers** | URL parameters, request headers, response headers, headers as seen by page JavaScript. Every known header is explained on hover. Then two computed analyses: **HTTP freshness** (RFC 9111: freshness lifetime, current age broken down, time remaining, validators, `Vary`, directives) and the **CSP policy** (each directive with its meaning, then a plain statement of what the policy allows). Then the **response protections** — HSTS (and whether Firefox already enforces it for the host), CSP, framing, `nosniff`, the effective Referrer-Policy, Permissions-Policy, COOP / COEP / CORP and cross-origin isolation, and what the server says about itself — as facts, never as alerts. For a page, **a CSP derived from what it actually loaded**, ready to try in Report-Only, with what the network cannot show stated plainly. An **HTTP message signature** (`Signature-Input` / `Signature`, RFC 9421) is rebuilt: the components it covers, its parameters, and **the exact signature base**, byte for byte, from what Firefox reported — then verified with a key you paste (RSA-PSS, RSA PKCS #1, ECDSA P-256 and P-384, Ed25519, HMAC). What cannot be rebuilt — a trailer, a header Firefox did not report — is named instead of producing a false "invalid". Last, **report collection**: the `Reporting-Endpoints`, `Report-To` and `NEL` headers — where reports go, which endpoints the browser will ignore (a value that is not a string, an origin that is not secure), and the NEL sampling fractions. A **`Clear-Site-Data`** header is read: what the browser will erase. Then what the server announces: an address's **deprecation and end of service** (RFC 9745, RFC 8594), **rate limits** and when to retry, the **`Link` headers** with each relation explained from the IANA registry and whether a preloaded resource was requested, **alternative services** (`Alt-Svc`), the **caches crossed** (`Cache-Status`, `CDN-Cache-Control`), the **intermediaries crossed** (`Proxy-Status`, RFC 9209: each proxy from the origin to you, and the one that generated a 502 or 504 itself, with the meaning of its error from the IANA registry, the next hop, the ALPN protocol, the status it received and the DNS aliases of RFC 9532) and the **priority** asked for (`Priority`). Last, **every JWT the request carries** — `Authorization`, a cookie, the address, a body — is read: algorithm, the key it designates (`kid`), issuer, subject, audience, and its dates against the moment of capture. Its signature is **verified on its own** when the capture holds the issuer's key set: the issuer's discovery document gives the address of its keys (`jwks_uri`), and the `kid` picks the key (RFC 7515 §4.1.4). The verdict names the key and says where it was published; a key set captured elsewhere verifies too, but the tab says nothing links it to the issuer, and only the issuer's own set can call a signature wrong. Nothing to paste. An `alg` that differs from a registered one only by case is called what it is — `hs256` is not HS256 (RFC 7515 §4.1.1) — and `EdDSA` is noted as deprecated by RFC 9864. Last, **what the browser announces**: the `User-Agent` read — browser, engine, system, mobile, automated client, and a browser built on Chromium named by its own token rather than taken for Chrome — with what the string no longer says: Windows 11 still announces `Windows NT 10.0`, so it reads *Windows 10/11* rather than guess; macOS stays frozen at 10.15, so it reads *10.15+*; since iOS 26, the string carries a frozen iOS version (18.6, then 18.7), so the version comes from Safari's, which ships with iOS; a reduced Chrome version reads `124.0.0.0`, and `Android 10; K` hides the version and the device. Safari is named only on Apple's systems, never for another WebKit browser, and the string is read on its first 2,048 characters, which a page cannot turn into a freeze. Client hints (`Sec-CH-UA`, `Sec-CH-UA-Platform-Version`…), when the browser sends them, are read too: Windows 11 is told from Windows 10 by Microsoft's documented rule, and the decoy brand the specification requires is recognised as such. On the 428 test strings of ua-parser-js 1.0.41, it names 96 browsers, systems and engines, every one correctly, and says nothing rather than guess on the others. |
| **Request** | The body sent: nature, source, declared type, encoding, compression. Automatic JSON formatting, form fields broken out, and **`multipart/form-data` bodies decoded part by part** (field name, filename, type, content). An **OAuth 2.0 / OpenID Connect** authorization or token request is read — flow, PKCE, `state`, `nonce`, redirect URI — and checked against RFC 6749, RFC 7636 and RFC 9700, without ever reproducing a secret. A **SAML** message is decoded in both bindings: issuer, subject, audience, validity at capture time, and **which element is signed** — the response, the assertion, or nothing. A **passkey registration or sign-in (WebAuthn)** is opened: the signed origin and challenge, the domain fingerprint (`rpIdHash`, recomputed to name the domain), the presence and verification flags, whether the key is synced, the signature counter, the authenticator model (AAGUID) and its public key. A sign-in signature is **verified automatically** with the public key of the registration when that registration was captured. A **DNS over HTTPS** query (`?dns=` or `application/dns-message`) is decoded. A **GraphQL** request is read in all four forms — URL parameters, JSON body, batch, file-upload multipart form: the operation that runs (chosen the way GraphQL's GetOperation chooses it), the variables, and an Apollo **persisted query whose SHA-256 is recomputed** against the text sent with it. A **browser report** (`application/reports+json`, `application/csp-report`) is opened report by report: CSP violation, network error with the meaning of its NEL type, deprecation, intervention, Permissions-Policy. **JSON-RPC 2.0** calls (method, id or notification, parameters, a batch call by call) and **SOAP 1.1 / 1.2** envelopes (operation and its namespace, `SOAPAction` or the `action` parameter, header blocks) are read too. A **JSON Patch** (`application/json-patch+json`, RFC 6902) or **JSON Merge Patch** (`application/merge-patch+json`, RFC 7396) is read operation by operation, in plain words and without losing a digit. What makes the patch invalid is named — `op` or `path` written twice, a malformed JSON Pointer, a move into one of its own children — and so is a member written twice that each JSON reader may read its own way; a `200` or `204` answered to an invalid patch is pointed out, since RFC 6902 says such a patch cannot succeed. |
| **Response** | The body received, with the same treatment, plus image preview and hex rendering for binary, and **what an image reveals**: its GPS position, author, camera serial number and software, read from its EXIF, XMP and PNG text blocks. An OAuth token response is summarised. For a script or stylesheet, the **Subresource Integrity hashes** (SHA-256, -384, -512) and a ready `integrity` tag — computed at capture time on the exact bytes the page received, and refused only when the body was truncated. **WebAuthn options** sent by a server are read (challenge length, accepted algorithms, user verification, resident key, attestation). A **DNS over HTTPS** answer is decoded record by record — A, AAAA, CNAME, MX, TXT, SOA, SRV, CAA, HTTPS / SVCB, DS, DNSKEY, RRSIG — with the EDNS options. A **GraphQL** response is judged: complete result, partial result, execution error or request error (GraphQL §7.1), each error with its path and code, an HTTP 200 that hides errors, the status rules of `application/graphql-response+json`, and the schema an introspection query handed out. **JSON-RPC** results and errors with the meaning of each standard code, a request left without a response, a notification that got one; the **SOAP fault** (code, subcode, reason, detail) and the SOAP 1.1 rule that a fault is served with HTTP 500. An **RFC 9457 problem** (`application/problem+json`): type, title, detail, extension members, and a `status` member that contradicts the status served. **Body checks**: content that contradicts its declared type, and for text served without compression, the gzip size **measured** on the bytes received. A **JWK key set** (RFC 7517) is read key by key — type, curve or modulus size, algorithm, use, RFC 7638 thumbprint — and what is wrong with it is said: a **private key published** in a public set, an RSA key under the 2048 bits RS256 and PS256 require (RFC 7518 §3.3, §3.5), a `kid` that no longer tells two keys apart (RFC 7517 §4.5). An **OAuth or OpenID Connect discovery document** (RFC 8414, OpenID Connect Discovery 1.0) is checked: its `issuer` must be the one its address designates — both placements of `.well-known` for an issuer with a path (RFC 8414 §3 and §5), a final `/` allowed — or it must not be used (RFC 8414 §3.3, Discovery §4.3); https where required, required members, RS256 among the ID token algorithms, PKCE and `S256` (RFC 8414 §2, RFC 7636 §4.2); and a button opens the captured key set. A **`security.txt`** file is checked against RFC 9116. A script or stylesheet that announces a **source map** (ECMA-426: `SourceMap` header or `sourceMappingURL` comment) shows its address. **JSON is shown as sent**: an integer beyond 2^53 keeps its digits, and the tab lists, with their JSONPath, the integers a JavaScript client will read rounded and the keys written twice in the same object (RFC 8259 §4). |
| **Cookies** | Cookies set and changed by this request, with all attributes detailed. |
| **Security** | TLS version, cipher suite, key exchange, forward secrecy, ECH, HSTS — and **every certificate of the chain read in full from its DER bytes**, like Firefox's certificate viewer: the names it covers (DNS, IP, email, URI), key algorithm and size, key usages, whether it is a certificate authority, the validation level it declares (DV, OV, IV or EV), where to check revocation (OCSP, CRL), the issuer's certificate, key identifiers, and the embedded Certificate Transparency proofs with their log and timestamp. One click copies the PEM, opens it in the toolbox, or shows **every form of its key** in the Public key tool. Firefox's own public key fingerprint is shown as what it is: the **`pin-sha256` pin** (RFC 7469). |
| **Alerts** | The analyser's findings for this request, each with its evidence. |
| **Streams** | The WebSocket frames, SSE messages, WebRTC data-channel messages or WebTransport datagrams of this connection. **A session that is still receiving grows as you watch it** — frames are appended, never redrawn, and only while you are at the bottom of the panel, so reading further up is never interrupted. **A binary frame keeps its bytes**: the format is named when protobuf, MessagePack or CBOR recognises it, the opening bytes are shown in hex, and a click sends the frame to the toolbox. |
| **Timeline** | The network phases the browser actually measured — blocked, DNS, TCP connection, TLS, waiting for the first byte, receiving — as disjoint bars, so their sum is right. **Nothing is filled in**: the browser does not expose when sending ends, so no "sending" figure is invented; and when it hides the detail of a resource from another origin (no `Timing-Allow-Origin`), the tab says so instead of showing 0 ms and 0 bytes. Then every step, timestamped, from first observation to last. |
| **JS stack** | The JavaScript call stack that triggered the request, when the page probe was able to capture it. |
| **Replay** | See [section 13](#13-replaying-a-request). |
| **Raw** | The complete object as it exists in memory. This is the safety net: **no captured data can stay invisible**. An automated test (`tests/detail-coverage.test.mjs`) verifies that each of a record's 60 fields is displayed somewhere. |

---

## 9. Search: full syntax

The search box accepts free text, regular expressions between `/`, and per-field filters.
Terms combine with **AND**. A leading `-` **excludes**.

```
method:POST status:5xx host:api. size:>100000 -image /regex/
```

### Text fields

`method:` `type:` `host:` `path:` `url:` `gql:` `rpc:` `mime:` `scheme:` `proto:` `ip:` `tag:` `risk:`
`src:` `state:` `init:` `tls:` `error:` `classe:` `note:` `color:`

### Numeric fields

Accept `>`, `<`, `>=`, `<=`, `=` and ranges.

`status:` (also accepts `2xx` through `5xx`) `size:` `duration:` `tab:` `frame:` `id:`
`findings:` `redirects:` `ws:` `sse:` `cookies:` `wire:`

### Boolean fields

`flag:` (pinned) `third:` (third-party) `cache:` (served from cache) `body:` (body captured)
`stack:` (JS stack present) `private:` (private browsing) `replayed:` (replayed)
`imported:` (came from an imported HAR)

### Firefox Network Monitor criteria

The filters you already use in Firefox's own network panel work here unchanged:

`has-response-header:` and `has-request-header:` (a header with exactly that name),
`set-cookie-name:` `set-cookie-domain:` `set-cookie-value:` (cookies set by the response),
`larger-than:` (size in bytes), `is:running` `is:cached` `is:from-cache`, `regexp:` (on the URL).
Firefox's names for criteria that already exist are accepted as synonyms: `status-code:`
`domain:` `remote-ip:` `mime-type:` `protocol:` `transferred:`.

### Examples

| Query | What it finds |
|---|---|
| `status:5xx` | Every server error |
| `host:api. method:POST` | POSTs to a host containing "api." |
| `size:>1000000` | Everything over one megabyte |
| `duration:>3000 -image` | Slow requests, images excluded |
| `risk:critical` | Requests carrying a critical finding |
| `third:true cookies:>0` | Third parties that set cookies |
| `/\/api\/v[0-9]+\//` | Versioned API paths, by regular expression |
| `tag:cleartext` | Everything travelling in the clear |
| `-has-response-header:content-security-policy type:main_frame` | Pages served without a `Content-Security-Policy` header |
| `set-cookie-domain:.example.com` | Responses that set a cookie whose domain contains `.example.com` |
| `gql:mutation` | Every GraphQL mutation, whatever URL it was sent to |
| `gql:GetUser` | The GraphQL operation named `GetUser` |
| `tag:graphql-introspection` | GraphQL servers that handed their schema to an introspection query |
| `tag:rapport-navigateur` | Reports the browser sent on its own (CSP, NEL, deprecations) |
| `rpc:eth_call` | JSON-RPC calls to `eth_call` |
| `rpc:SOAP` | Every SOAP call |
| `tag:security-txt` | `security.txt` files the browser loaded |
| `tag:source-map` | Scripts and stylesheets that announce a source map |
| `tag:deprecie` | Addresses whose server announces their deprecation or end of service (`Deprecation`, `Sunset`) |
| `tag:quota` | Responses that state a rate limit (`RateLimit`, its draft forms, `X-RateLimit-*`) |
| `tag:retry-after` | Responses that say when to retry |

The **bodies** checkbox extends the search to bodies, headers, frames and stacks.
The ★ button saves the current filter and recalls recent searches.
The `?` button next to the field offers twelve ready-made searches — what fails, server errors,
critical alerts, third parties that set cookies, pages served without a CSP… — then the full
syntax help.

---

## 10. The security analyser

One governing rule: **a finding is only reported if it is provable from what was captured,
and if it corresponds to a genuinely exploitable weakness.** Every finding carries its
evidence, in plain language.

### What is reported

| Rule | Severity | Evidence |
|---|---|---|
| Credentials written in the URL | critical | The URL contains `user:password@` — the password is in history, in logs and in the `Referer` |
| Token passed in the query string | high | An unambiguously named parameter (`access_token`, `api_key`…) carries a value long enough to be a token |
| Unsigned JWT (`alg: none`) | critical | The token's own header says so: its payload can be altered without a key |
| Data sent in the clear (HTTP) | critical | `http` scheme **and** something worth stealing: `Authorization`, a cookie, or a request body |
| Mixed content on an HTTPS page | high | The page is `https`, the resource is `http`: modifiable in transit |
| Untrusted certificate / domain mismatch | critical | Firefox rejects the certification chain |
| Expired certificate, obsolete TLS, broken cipher suite | high | Version or suite read from `securityInfo` |
| CORS: origin mirrored with credentials | critical | The server echoes the client's `Origin` **and** sets `Allow-Credentials: true` |
| CORS: `null` origin with credentials | high | Same mechanism, with the `null` origin |
| Cookie set in the clear | high | Set by an `http` response without `Secure`: it will travel back in the clear |
| `__Host-` / `__Secure-` prefix not honoured | medium | The prefix's requirements are not met: **the browser rejects the cookie** |
| `SameSite=None` without `Secure` | medium | The combination is refused by the browser |
| Secrets in bodies and headers | varies | A value matching a known provider's exact format, which cannot be confused with anything else |
| CSP nonce reused | medium | The same `nonce-…` appears in the CSP of two distinct responses: a nonce only protects if it is unpredictable, and an injected script can reuse this one. Cached responses and `304`s are not counted |

### Facts, not alerts

Some observations are exactly true without being a vulnerability by themselves. They are shown in
the Alerts tab with their evidence, tagged in the table, and **never counted as alerts**:

- **A parameter comes back in the response** — the value of a query or form parameter appears
  verbatim in the body, and whether its special characters came back unescaped (tags `reflete`
  and `reflete-brut`). It is where anyone testing an injection starts; nothing says in which
  context the value lands, so nothing more is claimed.
- **A redirect leads exactly to a parameter's value** — the shape of an open redirect (tag
  `redirection-parametree`); it does not prove the server would accept any value.
- **A GraphQL mutation ran over `GET`** — answered 2xx, which GraphQL over HTTP (§4.3)
  forbids: a plain link or image can then trigger it with the site's cookies (tag
  `graphql-mutation-get`).
- **The server answered a GraphQL introspection query** — its schema, with the number of
  types, is handed to whoever asks (tag `graphql-introspection`). Read only when the request
  asked for the schema.

### What was deliberately removed, and why

- **"Missing security headers"** — absent hardening is not a vulnerability, it is a missed
  opportunity. Nothing is exploitable purely because a header is not there.
- **"Personal data"** matched by regular expression (email, card, IBAN) — too many false
  leads, and finding an address in a page is not a vulnerability.

That is why a clean capture shows **zero findings** instead of a wall of noise.

### Related settings

Secret masking is on by default: a detected value is displayed truncated. You can add your
own secret and tracker patterns in the settings.

---

## 11. The toolbox: 52 tools in 8 families

141 transformations, 52 tools grouped into eight families by what you are trying to do — decode and convert, encryption and digests, network and HTTP, query the network, investigate a site, read and measure, search and compare, produce — **all computed locally**, except the *query the network* and *investigate a site* families, which send nothing until you click. A row's context menu, and the
"Toolbox" buttons in the detail panel, send a value straight into it. Under the working text, **This text looks like** names
what was pasted — a JWT, a cURL command, a domain, response headers, a certificate, a GraphQL query, an identifier, base64… —
and offers the tools that read it, one click away.

| Family | Contents |
|---|---|
| **Transform** | The full catalogue of 141 transformations, grouped: bases, text, web, casing, Unicode normalisation, lines… — **defang and refang**, so an address can go into a report without becoming a link (`https://evil.example/a.b` becomes `hxxps[://]evil[.]example/a[.]b`, IPv4 and IPv6 included), with exactly the results of CyberChef's own regular expressions, computed without their backtracking so that a long text stays instant — and **JSON to JSON Schema 2020-12**, from one document or several examples in JSON Lines: a property is required only when present in every example, a format is claimed only when every value matches it, and no value is copied into the schema. **YAML to JSON** reads YAML 1.2 — block and flow collections, every scalar style and escape, anchors, aliases and `<<` merges, tags, several documents — and stops an alias bomb before it expands. The JSON transformations — format, compact, sort keys, one path per line, JSON Lines, YAML, CSV, form, headers, cookies — keep every number and string as written, every duplicate key and every `__proto__` key; two `Set-Cookie` lines stay two values |
| **Keys and trials** | XOR (including single-byte key search), Vigenère, Caesar across all 26 shifts |
| **Public key** | One public key pasted in any form — PEM (SubjectPublicKeyInfo or PKCS #1), a certificate, a JWK or a whole key set, an OpenSSH line or a whole `authorized_keys` file, base64 DER — and all the others: PEM, PKCS #1, JWK, OpenSSH line, with the **`pin-sha256` pin** (RFC 7469), the **OpenSSH SHA256 and MD5 fingerprints**, the **JWK thumbprint** (RFC 7638), the **key identifier** a certificate carries (RFC 5280 §4.2.1.2) and the certificate's SHA-256 fingerprint. Several keys pasted together are compared: the same key in two forms is recognised. RSA, ECDSA P-256 / P-384 / P-521, Ed25519 and Ed448; a private key is refused |
| **Encryption** | AES-GCM / CBC / CTR, PBKDF2 derivation, RSA and ECDSA signing and verification |
| **JWT** | Header and payload decoding, labels for standard claims, signature verification — HS with the shared key (text or an `oct` JWK), RS, PS, ES and **EdDSA / Ed25519** with a public key in PEM or JWK, or the issuer's **whole key set (JWKS)**, from which the key the token designates is chosen — `alg` read to the letter (RFC 7515 §4.1.1), **JWK thumbprint (RFC 7638)**. And **a signed test token is built**: the header and payload of the pasted token, or of a template, edited by hand and signed with HS256, HS384 or HS512 using your shared key (text or `oct` JWK) — encoded exactly as written, so a large integer keeps its digits — then verified at once with the same key. Checked byte for byte against the example of RFC 7515 Appendix A.1. Only shared keys: signing with RS, PS or ES would take a private key, which the toolbox never accepts |
| **Digests** | MD5, SHA-1, SHA-2, SHA-3, Keccak, SHAKE, BLAKE2b/2s, RIPEMD-160, SM3, MD4, NTLM, CRC (20 standard variants), Adler-32, FNV-1a, MurmurHash3, xxHash32, **xxHash64**, **SipHash-2-4**, HMAC |
| **Measures** | Length, bytes, Shannon entropy, character distribution |
| **Hexadecimal** | Hex dump with ASCII column |
| **Image metadata** | A JPEG, PNG or WebP pasted in base64, in hexadecimal or as a data URI: **where the photo was taken** (EXIF GPS latitude, longitude and altitude, and the XMP position), the author, the copyright, the camera's make, model and serial number, the lens, the owner, the dates and their time zones, the software, the XMP packet and the PNG text blocks (`tEXt`, `zTXt`, `iTXt`, `eXIf`) — then one sentence on what the image reveals to anyone who downloads it. The same reading appears by itself in the Response tab of a captured image. Checked against tags written and read back by Windows GDI+, and a WebP encoded and decoded by Chrome. A truncated or hostile file never throws, never loops, and is read in milliseconds: a value is kept on 4,096 characters (the cut is marked and counted), 200 entries at most, the XMP is read on 1 MB, thousands of blocks are bounded as a whole, and a compressed text block is inflated only as far as its value needs — a 100 MB bomb is read in a few milliseconds |
| **Binary** | Protocol Buffers, MessagePack, CBOR, ASN.1/DER and X.509 certificates, character sets and mojibake repair, **WebSocket and HTTP/2 frames decoded byte by byte, including full HPACK header decompression** (RFC 7541: static table, dynamic table, Huffman). **CBOR read as RFC 8949 requires**: 64-bit integers and bignums keep all their digits, an embedded document (tag 24) is decoded, byte strings are written in its diagnostic notation (`h'0102'`), and every ill-formed sequence of its Appendix F.1 is refused; a MessagePack timestamp keeps its nanoseconds |
| **Code** | Call-code generation in 43 formats (see [section 14](#14-import-and-export)), readability and deobfuscation |
| **OTP codes** | HOTP and TOTP (RFC 4226 / 6238), neighbouring windows, `otpauth://` links |
| **Identify** | Recognising an unknown value: format, likely encoding, candidate digest. **Identifiers are decoded, not just recognised**: a UUID gives its version, variant and — for v1, v6 and v7 — the timestamp it embeds; ULID, Snowflake (Twitter, Discord, Instagram), MongoDB ObjectId and KSUID give their creation date, machine, sequence and counter |
| **Timestamps** | Fourteen origins read side by side: Unix in seconds / milliseconds / microseconds / nanoseconds, Windows FILETIME, Chrome/WebKit, HFS, Apple/Cocoa, .NET ticks, Excel serial, Julian day, **NTP** (RFC 5905), **GPS**, plus the **packed MS-DOS date** used in ZIP archives. ISO week and durations |
| **Numbers** | Conversion between bases 2 to 36, boundary values, Luhn |
| **Structures** | JSON, XML, YAML: navigable tree, JSONPath paths, CSS and XPath selectors. **PHP `serialize()`** is read as a tree — arrays, objects, enums, references, and the NUL-encoded `protected`/`private` visibility — and never executed |
| **Headers** | A pasted header block is split line by line, each value broken down, each point worth a look flagged. `Content-Disposition` filenames are decoded through **RFC 8187** extended values, **RFC 2231** continuations and **RFC 2047** encoded-words, so the real filename is shown rather than `UTF-8''%e2%82%ac%20rates`. Modern headers written as **RFC 9651 structured fields** (`Priority`, `Accept-CH`, `Cache-Status`, `Content-Digest`, `Signature-Input`) are parsed into their real types across all **eight** base types: `42` is an integer, `"42"` is a string, `:YQ==:` is a byte sequence, `@1659578233` is a date, and `%"h%c3%a9"` a display string |
| **Search** | Ready-made patterns: tokens, keys, addresses, identifiers |
| **Regular expression** | Test bench with capture groups and replacement |
| **Compare** | Line-by-line and word-by-word diff **with no size limit** — the shortest list of changes (Myers' algorithm); on huge texts with thousands of changes, beyond a search budget, it anchors on the lines that appear once on each side (the "patience" principle git also offers) and says the list may not be the shortest — and a **unified diff that `patch` and `git apply` accept**, byte-identical to GNU `diff -u` on its reference cases; Levenshtein distance, similarity |
| **JSON Patch** | Applies a **JSON Patch** (RFC 6902) to the working text — in order, entirely or not at all, naming the operation that failed — or a **merge patch** (RFC 7396); or produces either one from a second document. Lossless: an integer keeps its digits, a key written twice stays visible, and a JSON Pointer that designates it fails, as RFC 6901 requires. Checked against all 112 cases of the community `json-patch-tests` suite — including its 4 disabled ones, two of which carry an `op` member written twice that a runner built on `JSON.parse` cannot see — the examples of RFC 7396 and RFC 6901, and 3,000 produced patches applied back |
| **URL** | Every part of the URL, RFC 3986 canonical form, known service on the port, **homograph detection** (a Cyrillic "а" inside a Latin word is flagged) |
| **IP address** | IPv4 and IPv6: mask, network, broadcast, usable range, category, subnetting, summarising a prefix list, range to prefixes, enumeration, reverse names `in-addr.arpa` / `ip6.arpa` (read both ways) |
| **Reference** | The complete tables, offline, with an **All** search across all 16 reference tables at once: 63 statuses, 40 methods, **229 headers (the entire IANA permanent registry)**, 70 media types, 83 ports, 31 TLS cipher suites, WebSocket close codes, HTTP/2 errors, **HTTP/3 and QPACK errors**, **QUIC transport errors**, **TLS alerts**, **DNS record types**, **DNS response codes**, Firefox network errors, the **134 link relations of the IANA registry**, and its **33 proxy error types** (`Proxy-Status`) |
| **Generate** | UUID v3/v4/v5/v7, ULID, nanoid, **PKCE pairs** for OAuth (RFC 7636, checked against its Appendix B), passwords with strength calculation, MAC addresses, random hex and base64 |
| **Read a response** | Paste a response — the output of `curl -I`, `curl -i`, `curl -iL` and its redirects, `curl -v`, or a block copied from elsewhere — and it is read exactly like a captured response, by the same code as the detail's Headers tab: response protections, RFC 9111 freshness, CSP — one declared in a `<meta>` tag of a pasted body included — CORS, server signals (deprecation, rate limits, `Link`, `Alt-Svc`, caches, `Proxy-Status`), report collection, tokens. Of several responses — redirects, `100 Continue`, `103 Early Hints` — the last one is read, the one the browser keeps; a status line written inside a body stays body, and a line that is neither a status line nor a header is shown, never dropped in silence. Give the address and whether it is a page, since HSTS and framing depend on it. Judge a site without capturing it |
| **Check a site** | *Query the network.* A domain name, one click: three requests leave without your cookies — the home page over https, the same over http, `/.well-known/security.txt` — and everything is read in what the capture kept of them: the **TLS session** (version, suite and its strength, key exchange — post-quantum hybrids named —, ECH), the **certificate** (days left, issuer, the names it covers read in its own bytes, trusted by Firefox, Certificate Transparency), **http to https** (and an internal redirect of Firefox told apart from the server's own), the redirect chain, the page's **protections** read by the same code as the detail, the **cookies** set on a first visit and the attributes they lack, **HTTP/3** advertised by Alt-Svc, the advertised server software, and **`security.txt`** checked against RFC 9116. Facts, not a grade — and what the capture did not keep is said. Each request opens in the detail. Needs replay to be allowed |
| **Send a request** | *Query the network.* A request written from scratch — or taken from a cURL command, a raw HTTP request or an address in the working text — sent from the browser by the same path as a replay, with the `X-Swift-Replay` header: status and its meaning, duration, size, headers and body come back here, and the request shows up in the table. Every send of the session is kept. **Variables** written `{{name}}` are replaced when sending, in the address, the headers and the body — a variable left without a value stops the send and is named; **saved requests** keep a name, a method, an address, headers and a body in the browser; a collection exports to JSON and imports back, and a **Postman collection** (v2.0 and v2.1, folders included) imports too. Needs replay to be allowed **API tests**, one line each — `status == 200`, `json $.id exists`, `header content-type contains json`, `time < 800`, `body matches /…/` — and `set token = json $.access_token` to keep a value for the next request: **run the whole collection** in order, and copy the report in Markdown or **JUnit XML** for continuous integration |
| **GraphQL client** | *Query the network.* A query, its variables, the operation to run when the document has several, sent through replay — the row shows up in the table, read like any captured GraphQL call: the data, and the **errors a 200 status hides**, with their path and code. **Read the schema** sends the standard introspection query (bodies of several megabytes are passed on whole): every Query, Mutation and Subscription field with its signature, a search over types and fields, and **Prepare the query** writes a ready-to-send operation — variables for the required arguments, the simple fields of what it returns. Needs replay to be allowed |
| **HTTP stream (SSE)** | *Query the network.* A streamed response read live: **Server-Sent Events** parsed as the WHATWG HTML standard says (line endings split across chunks, comments, `id`, `retry`, an unfinished last event told), **JSON lines** (NDJSON) or plain text — with GET, or POST with headers and a body, the way streaming APIs answer word by word. `Last-Event-ID` to resume. Events newest first, JSON pretty-printed, nothing cut. The stream survives a change of tool or view, and redraws only while it is on screen. Needs replay to be allowed |
| **WebSocket client** | *Query the network.* Open a connection to the address of your choice, with subprotocols if you need them; send text, or bytes written in hexadecimal; see every message sent and received **live**, newest first, binary ones in hexadecimal, a long one with its length and « Show all ». The closing is read with the meaning of its code. The connection lives outside the view: changing tab or view does not cut it. Needs replay to be allowed |
| **DNS resolution** | *Query the network.* A host name asked of Firefox's own resolver — DNS over HTTPS when its TRR setting is on — on your click: the addresses with their category, the canonical name, whether TRR answered, the measured duration; Firefox's cache bypassed or not, IPv4 or IPv6 only. An international name goes out in punycode. Or **DNS over HTTPS** (RFC 8484) to Cloudflare, Google, Quad9 or a resolver of your own: **every record type** — MX, TXT, CAA, HTTPS/SVCB, SOA, SRV, PTR (an IP address becomes its `in-addr.arpa` / `ip6.arpa` name), DS, DNSKEY —, DNSSEC signatures on request, the question padded to 128 bytes (RFC 8467), and the answers **read in plain words**: SPF (RFC 7208: the final policy, the ten-lookup limit, `ptr`), DMARC (RFC 7489), MTA-STS, TLS-RPT, DKIM, CAA (RFC 8659), null MX (RFC 7505), HTTPS records (RFC 9460: HTTP/3, ECH, address hints). **Domain summary**: twelve questions at once — web, mail, security, zone — line by line. DNS over HTTPS sends the name to the chosen resolver, so it needs replay to be allowed |
| **Whois lookup (RDAP)** | *Query the network.* RDAP, the whois that answers in JSON (RFC 9082, 9083): a domain, an IP address or an AS number asked of the registry that IANA's bootstrap files designate (RFC 9224), or of a server you give. Registration, expiry (with the days left) and last-change dates, **statuses explained** (`client transfer prohibited`, `redemption period`, `server hold`…), the registrar and its IANA number, the **abuse contact**, name servers, DNSSEC; for an address, the range, its prefixes, its type and country. A thin registry's link to the registrar is followed on a click. Needs replay to be allowed |
| **Import a request** | Paste a `curl` command and turn it back into a replayable request |
| **Full report** | *Investigate a site.* One domain, one click: **Check a site**, the **DNS** in twelve questions, the **registration** (expiry, transfer lock, DNSSEC), the **issued certificates checked against the CAA policy** — an authority that issued without being allowed is flagged —, **robots.txt**, **CORS** probed with an arbitrary origin and with `null`, and the **security headers** against the recommendation. The report is kept per domain and **says what changed** since the last one; it copies as Markdown and saves as a standalone HTML page |
| **Site privacy** | *Investigate a site.* Read in the capture, nothing sent: the **third parties** a site's pages contact, grouped by domain, with the **category Firefox's tracking protection gives them** (advertising, analytics, social, fingerprinting, cryptomining…), the cookies they set, and **what they learn**: an email address in clear or hashed, a phone number, the address of the page you visit (in a parameter or the `Referer`), visitor identifiers (Google Analytics, Facebook, Segment…), screen measurements, high-entropy client hints, cookies sent |
| **Page performance** | *Investigate a site.* The **waterfall** of a captured page, its weight by type, the document's first byte, the share of third parties, and **what slows it down**: text without compression, static files with a short cache, render-blocking resources, images over 200 KB in JPEG or PNG, scripts over 500 KB, HTTP/1.1, redirects, errors, fonts not in WOFF2, the same address loaded twice — each with what to do |
| **OAuth sign-ins** | The OAuth 2.0 and OpenID Connect sign-ins of the capture — or of a pasted HAR — **rebuilt end to end**: authorization request, return, code exchange, tokens, discovery document, key set. What one request alone cannot show: **the returned state against the one sent**, **the code_verifier recomputed against the code_challenge** (RFC 7636), the **id_token's nonce, audience, issuer and signature verified with the captured key set**, `Cache-Control: no-store` on the token response, a `client_secret` sent from the browser, a token later sent in an address, the implicit and password flows |
| **Browser cookies** | The cookies Firefox keeps for a domain, **partitions included** (Total Cookie Protection), each judged — Secure, HttpOnly, SameSite, the `__Host-` and `__Secure-` prefixes, the 400-day cap, size —, **values hidden until you ask**, edited, deleted one by one or all at once, and exported as JSON or as the `cookies.txt` that curl and wget read |
| **Monitoring** | *Query the network.* Sites (status, TLS, certificate days left, HSTS, CSP), domains (expiry, statuses), DNS records (A, AAAA, MX, NS, TXT) and API addresses (status, time) **checked every 15 minutes to every day**; what changed and what crosses a threshold — a certificate within 14 days, a domain within 30, an error — goes into the history and, if you allow it, into a **notification**. The only requests SWIFT sends without a click: the ones you scheduled |
| **Follow redirects** | *Investigate a site.* A link read **without clicking**: Microsoft Safe Links, Proofpoint URL Defense v1, v2 and v3, Google, Google Ads and AMP, Facebook, Instagram, LinkedIn, Slack, YouTube, Reddit, Steam, DuckDuckGo, Bing, Yahoo, VK, Barracuda, Cisco Secure Email, Symantec, Trend Micro and Sophos unwrapped, wrapper after wrapper, a defanged link refanged; **tracking removed** — `utm_*`, `fbclid`, `gclid`, `msclkid` and seventy more, the ones a single site uses (YouTube's `si`, Amazon's `/ref=`) only there; an open-redirect parameter flagged. Then **followed live** without your cookies: each hop as the capture saw it — status and what it means, `Location`, IP address — and a `meta refresh` or a script redirect in the page. SWIFT follows the unwrapped destination, so the protection service records no click |
| **Issued certificates** | *Investigate a site.* The **Certificate Transparency** logs of a domain, from crt.sh or Cert Spotter: certificates valid today, expiring within thirty days, issued this week, revoked; the authorities that issue; **every name seen**, wildcards included — subdomains never published |
| **CORS check** | *Investigate a site.* What the browser would do for a page from another origin, **step by step as the Fetch standard decides it**: is a preflight needed and why (a method, a header outside the safelist, a safelisted header whose value is not — `Content-Type: application/json`, a quoted charset, more than 128 bytes), does the response allow it (2xx, origin, credentials, methods — case matters —, each header, `Authorization` never covered by `*`, Private Network Access), how long it is cached by Firefox and by Chromium, which response headers the page can read; the headers to add on the server, ready to copy; and **dangerous configurations** — an arbitrary origin reflected, `null` accepted, with cookies. The live probe sends a real `OPTIONS` with `Origin` and `Access-Control-Request-*`, which `fetch` cannot set — the capture sets them on that request only — then a `GET` |
| **robots.txt reader** | *Investigate a site.* **RFC 9309** applied: groups and merged groups, the product token matched without case or version, longest match wins and `allow` wins a tie, `*` and `$`, percent-encoding normalised, `/robots.txt` always allowed, 4xx means everything allowed and 5xx everything disallowed; for any crawler and address, the deciding line. **Which AI crawlers get in** — GPTBot, OAI-SearchBot, ClaudeBot, Google-Extended, Applebot-Extended, PerplexityBot, CCBot, Bytespider, meta-externalagent and twenty more — and the search engines and link previews; a robots.txt that shuts the AI crawlers out, ready to copy. Pasted, or read on the site |
| **Explore an API** | An **OpenAPI 3.0/3.1 or Swagger 2.0** description, JSON or YAML, pasted, fetched, or **found** at a site's usual locations (`/openapi.json`, `/swagger.json`, `/v3/api-docs`…): operations by tag, path and operation parameters merged, `$ref` resolved, cycles included, an **example body written from the schema** (formats, `allOf`, `oneOf`, `readOnly` left out), responses and authentication; **one click prepares the operation in Send a request**, the secrets as `{{variables}}`, or copies it as cURL. Then the **description check**: duplicate `operationId`, undeclared path parameters, no success response, security schemes undefined or unused, http servers, keys in the query string, OAuth implicit and password flows **Mocks** in one click: a disabled mock rule per operation, answering the example of its success response, to enable in the Rules view |
| **Email headers** | A message's pasted headers: the **route** from server to server in travel order, the delay of each hop, TLS, the originating address; **SPF, DKIM, DMARC, ARC and Microsoft compauth** read in `Authentication-Results` (RFC 8601), **DMARC alignment** strict or relaxed; Microsoft's anti-spam (SCL, SFV, CAT, BCL) and SpamAssassin in plain words; and **signs of spoofing** — another address inside the display name, Latin mixed with Cyrillic, a punycode domain, replies going elsewhere, a DKIM signature limited by `l=`, a date out of line, forged results. One click sends the originating address to Whois and the domain to DNS |
| **Compare two HARs** | Two HAR recordings side by side — before and after a deployment: requests **added or gone**, statuses changed, **slower** and **heavier** ones, **new errors**, totals by host, by type and by protocol; parameters that change on every load (`_`, `v`, `cb`, `nonce`…) ignored, or the whole query string. A single HAR gives its summary. SWIFT, Firefox, Chrome and Edge HARs alike |
| **Certificate chain** | PEM certificates pasted in any order, **put back in chain order**, and every link checked as a TLS client would: **the signature verified with the issuer's key** by WebCrypto — RSA PKCS #1 v1.5, RSA-PSS, ECDSA P-256, P-384 and P-521, Ed25519 —, the issuer's name and key identifier, `cA` and `keyCertSign`, `pathLenConstraint`, validity dates, the name covered (RFC 6125), SAN, extended usages, the 398-day limit, weak algorithms, RSA keys under 2048 bits, the SHA-256 fingerprint |
| **Webhook signature** | A received webhook and its shared secret: **the signature recomputed** and compared in constant time, the timestamp judged against the service's tolerance — GitHub, GitLab, Stripe, Slack, Shopify, **Standard Webhooks** (Svix, Clerk, Resend…), Twilio, Zoom, Paddle, Twitch, Calendly, HubSpot, Square, Typeform, Linear, Dropbox, Sentry, Coinbase, Vercel, Intercom, Bitbucket, WooCommerce, Asana, Mailgun, **Discord** (Ed25519) and **SendGrid** (ECDSA); when it fails, the usual causes. Or **a body signed** as the service would, ready to send to your own endpoint |
| **Types from JSON** | An API response, or several samples (an array, JSON Lines), becomes types ready to paste: **TypeScript, Zod, Go, Python (Pydantic), Rust (serde), Java (Jackson records), C# (System.Text.Json), Kotlin (kotlinx.serialization), Swift (Codable), Dart**, or a JSON Schema. Samples are merged — a field missing from one becomes optional, a field sometimes null nullable, an empty array takes the type of the others —, nested objects get their own named type, JSON names are kept as tags or aliases, reserved words avoided, integers beyond 2^53 flagged |
| **Security headers** | A few choices — HSTS and preload, CSP (strict with a nonce, `self`, an API, your own, report-only), frames, nosniff, Referrer-Policy, Permissions-Policy, COOP, COEP, CORP, Origin-Agent-Cluster, no-store, removing `Server` and `X-Powered-By` — then **the configuration for nginx, Apache, Caddy, IIS, HAProxy, Traefik, Express, Next.js, Netlify and Cloudflare Pages, Vercel, Firebase, PHP and ASP.NET Core**, each header explained. Pasted response headers are compared with the recommendation |
| **Key and CSR** | A key pair created **in the browser** by WebCrypto — RSA 2048 to 4096, ECDSA P-256 or P-384, Ed25519 — exported as PKCS #8, SPKI and JWK; a **PKCS #10 certificate request** with its alternative names (DNS, IP, email, URI) or a **self-signed X.509 v3 certificate** for a test server, written byte by byte in DER — OpenSSL verifies both, Node reads and verifies the certificate; an existing private key can be reused, and the same command for OpenSSL is shown. A pasted request is read and **its signature verified**. The private key never leaves the page |

---

## 12. Acting on traffic: rules and interception

> **Off by default.** Until you enable something, SWIFT observes without ever altering
> traffic.

### Rules

A rule has **conditions** and an **action**.

**Conditions**: host (contains), URL (regular expression, with capture groups), method,
resource type. They combine with AND.

**Actions**:

| Action | Effect |
|---|---|
| `block` | The request is cancelled |
| `redirect` | The request goes to another URL — `$1`…`$9` expand the capture groups |
| `upgrade` | An `http` request is reissued as `https` |
| `modifyHeaders` | Adds, replaces or removes request and response headers |
| `mock` | The page receives a simulated response — **the server's real body is still recorded**. The response is typed, or **loaded from a file** (Charles's *Map Local*), up to 5 MB and served with its exact bytes: a UTF-8 text stays editable, any other file — Latin-1, an image, an Office document — is kept in base64. Firefox applies the type you set to the page, though a script reading `headers.get('content-type')` still sees the server's |
| `delay` | The request leaves with a delay, to simulate a slow network (capped at 30 s) |
| `replaceBody` | The page receives the server's body with a pattern replaced |
| `modifyQuery` | Adds, replaces or removes URL parameters (Requestly's *Query Param* rule): the request is redirected to the same address, and the other parameters keep their exact spelling. A value already there, written another way (`a+b` for `a b`), is left alone, so the redirect never repeats — checked in a real Firefox. Several parameter rules on one request apply together, in order |
| `throttle` | The page receives the response body at the rate you choose, in kB/s (Charles's *Throttle*): the first second at once, then the rest at the rate — a server that falls silent stores up no credit — while SWIFT records what it receives. A response that arrives much faster is paused at the source rather than piled up in memory. Checked in a real Firefox: 1 MB at 100 kB/s in 9 s, intact. It does not add to a `mock` or a `replaceBody` on the same request |

Twelve ready-made templates ship with the tool: block common telemetry, block a domain's
images, redirect one domain to another, impose a User-Agent, force HTTPS on a domain,
simulate a JSON response, remove a response header — and Charles's tools, exactly as its
documentation describes them: **No Caching** (`If-Modified-Since` and `If-None-Match` removed,
`Pragma: no-cache` and `Cache-Control: no-cache` added; `Expires`, `Last-Modified` and `ETag`
removed from responses, `Expires: 0` and `Cache-Control: no-cache` added), **Block Cookies**
(`Cookie` removed from requests and `Set-Cookie` from responses: a script can still write a
cookie with `document.cookie`, but it is never sent) and **Throttle**; then adding a URL parameter, and removing tracking parameters
(`utm_*`, `fbclid`, `gclid`). They target `example.com`, the domain reserved for examples
(RFC 2606), and — apart from telemetry blocking — are created disabled, ready to point at
your own site. Every rule states in plain language what it does:
*"If host contains 'example.com' AND method is POST, then the request is blocked."*

A rule whose URL expression is unparseable is **inert** and flagged as such: a forgotten
parenthesis must never turn "this URL" into "every URL".

### Manual interception

Suspends a request before it leaves, long enough to edit it by hand and then release it. The
queue is visible in the **Interception** view. If every console is closed, everything is
released automatically: no navigation can stay blocked with nobody left to decide.

---

## 13. Replaying a request

The **Replay** tab of the detail panel takes a captured request, lets you change anything
(method, URL, headers, body) and sends it again. The response appears alongside, and the
replayed row is marked in the table (`replayed:true`).

Useful for: checking that a parameter changes the result, testing a boundary value,
reproducing an error, comparing two variants with the **Comparison** view.

---

## 14. Import and export

### Exporting the capture

| Format | File | What for |
|---|---|---|
| **HAR 1.2** | `.har` | The standard interchange format: readable by Firefox, Chrome, Charles, Fiddler, Wireshark… |
| **HAR 1.2, secrets masked** | `.har` | The same file, made shareable. `Authorization`, `Cookie`, `Set-Cookie` and the other secret-bearing headers lose their value; so do query parameters whose name announces a secret, and anything the analyser's own patterns recognise, wherever it sits — including inside a response body. The file says how many values it masked, so a sanitised export is never mistaken for traffic that had nothing to hide. The faithful export stays next to it: you need that one to replay. |
| **Full JSON** | `.json` | Every record in full, with the statistics |
| **CSV** | `.csv` | For a spreadsheet, opened with a double click: the separator is a **semicolon** where your regional format writes decimals with a comma (France, Germany, Spain, Brazil…) and a **comma** where it uses a point (United States, United Kingdom, Japan, India…); a cell that contains it is quoted, and a text starting with `=`, `+`, `-` or `@` — a `Content-Type` chosen by a server, say — is kept as text so a spreadsheet never runs it as a formula |
| **Postman collection** | `.postman_collection.json` | Replaying in Postman |
| **OpenAPI 3.1** | `.openapi.json` | The API calls described for Swagger UI, Redoc, Postman or a client generator: operations, path parameters (only segments shaped like identifiers), request and response schemas, statuses, Bearer and Basic authentication. One origin per document — the toast says which, and how many calls to other origins were left out. It holds what crossed the network and nothing else: query parameters are never marked required, and no captured value is copied into it. |
| **Findings report** | `.md` | The security summary in Markdown |
| **URL list** | `.txt` | One URL per line |
| **Settings** | `.json` | Configuration backup |
| **Diagnostics** | `.json` | The internal log, for a bug report |

Every file is written in the interface language — column names, comments, the report, the
collection — with dates in your regional format. Only the `_swift` field of a HAR, SWIFT's own
extension, keeps each record exactly as stored, so that a re-import restores it unchanged.

### Generating call code

A captured request can be reproduced in **43 formats**:

- **Command line** — cURL (bash, PowerShell, cmd.exe), wget, HTTPie,
  PowerShell `Invoke-WebRequest` and `Invoke-RestMethod`
- **JavaScript and Python** — `fetch`, Node.js, Python `requests`, Python `http.client`
- **Ruby** — `net/http`, HTTParty
- **PHP** — cURL, Guzzle
- **Go, Rust** — `net/http`, `reqwest`
- **JVM** — Java `java.net.http`, OkHttp, Kotlin
- **.NET** — C# `HttpClient`, RestSharp
- **Apple** — Swift `URLSession`, Objective-C `NSURLSession`
- **Others** — Dart, Elixir, R, Perl, Clojure…
- **Tests** — Playwright (`@playwright/test`), Cypress (`cy.request`), Hurl and REST Client
  (`.http`): the captured status becomes the assertion, and a selection becomes one test file
- **Raw and documentation** — raw HTTP request, raw HTTP response, Markdown sheet, full
  JSON record

A multiple selection exports a complete, ready-to-run script.

### Importing

- **HAR** — a HAR file produced by another tool loads into the table; imported rows are
  marked `imported:true`.
- **Session** — a SWIFT capture exported as JSON reloads in full.
- **curl** — a pasted `curl` command becomes a replayable request.
- **Settings** — an exported configuration can be re-imported.

---

## 15. Settings

Project rule: **every option present has a real effect in the code, and every option in the
interface exists in the configuration. No decorative settings.** A test enforces the first
half: each of the 75 settings must be read somewhere other than its own declaration, its
default value or its translation.

### Four ready-made profiles

A profile changes only the settings listed here; everything else keeps your value.

| Profile | What it does |
|---|---|
| **Maximum** | Every capture layer on, every body kept, no cap on bodies, frames, messages or rows. Two layers stay your decision: the proxy, which asks for a permission, and worker frames, which change what a worker reads from `self.location` |
| **Balanced** | Everything observed, memory capped: sent bodies up to 256 KiB, received bodies up to 1 MiB, no binary data, no bodies for images, media and fonts; 500 frames of up to 16 KiB per socket, 500 messages per SSE stream; 20,000 requests in memory |
| **Light** | For very long sessions: no received bodies, no JavaScript stacks, no bodies for images, media, fonts, stylesheets and scripts; 100 frames of up to 4 KiB per socket, 100 messages per SSE stream; 5,000 requests |
| **Quiet observation** | Metadata only: no sent, received or binary bodies, no WebSocket frames, SSE messages or WebRTC data, no stacks; 10,000 requests |

### The ten settings groups

- **Interface** (17) — language (Firefox's by default, or French, or English), simple mode, theme (dark, light or the system's), higher
  contrast, text size and adaptation to the window, clearing a tab on each navigation,
  table density, time format, following the stream by default, default scope, wrapping and
  JSON formatting of bodies, what the icon opens and where the detached window goes, the
  icon counter, a desktop notification on a critical alert
- **Capture layers** (17) — one switch per layer: webRequest, page-context probes,
  WebSocket frames, Server-Sent Events, PerformanceObserver, JavaScript call stacks,
  WebRTC, workers and Service Workers, WebSocket frames inside workers, cookies set from
  JavaScript, WebTransport, page perception metrics, navigation, cookie changes, TLS and
  certificates, DNS resolution, and the optional proxy layer
- **Request and response bodies** (10) — sent, received and binary bodies, a byte limit
  for each, a limit per frame or message, frames kept per socket, SSE messages kept per
  stream, resource types with no body capture. They apply to what the page probes read
  as well
- **Duplicate-free correlation** (3) — on or off, the correlation window, the sweep period
- **Storage** (3) — requests kept in memory, on-disk persistence, requests reloaded at
  startup
- **Ingestion filters** (4) — ignore the extension's own requests, ignored resource types,
  URLs to ignore, or the only URLs to capture
- **Automatic analysis** (9) — the analyser, and each family on its own: exposed secrets,
  transport, exploitable CORS, cookies, known trackers (a label, never an alert); masking
  of sensitive values; your own tracking domains and secret patterns
- **Internal log** (5) — the diagnostic log, internal errors, commands, internal events,
  entries kept
- **Active interception** (2) — the rules engine, request replay
- **Live interception** (5) — hold outgoing requests, incoming responses, or both; which
  requests to hold; the safety timeout that releases them

---

## 16. Keyboard shortcuts

| Key | Effect |
|---|---|
| `Ctrl+K` | Open the command palette — every view, tool and action by name, and every reference entry by its protocol name |
| `/` | Focus the search box |
| `↑` `↓` | Open the previous / next request |
| `Esc` | Close the detail, the palette, a menu or the shortcut list |
| `P` | Pause or resume capture |
| `F` | Follow the stream or freeze it |
| `C` | Compare the two selected rows |
| `S` | Save the current filter |
| `1` to `9` | Switch to a view |
| `?` | Show the shortcut list |
| `Ctrl+click` | Add a row to the selection |
| `Shift+click` | Select a range of rows |
| `Right click` | Row context menu |
| `Ctrl+Shift+Y` | Same as clicking the icon: the compact window, by default |
| `Alt+Shift+S` | Open the sidebar panel |
| `Alt+Shift+I` | Open the console in a tab |
| `Ctrl+Shift+U` | Pause / resume, even outside the console |

The last four work anywhere in Firefox. You can change them in `about:addons`, from the
gear menu, under extension shortcuts. The console's own list (`?`) and the Help read the
same table, `ui/console/raccourcis.js`.

---

## 17. Privacy: what leaves the machine

**Nothing.**

- The extension issues no network request of its own, except the ones **you** explicitly
  trigger: a replay, a manual probe, and in the toolbox's *query the network* family a site you
  check, a request you compose, a GraphQL query, a stream or a WebSocket you open, a DNS lookup —
  by Firefox's own resolver, or over DNS over HTTPS to the resolver you choose — and an RDAP
  question to a registry (with IANA's bootstrap files, kept for a day). All but Firefox's own DNS
  lookup need replay to be allowed; none of the site check, DNS over HTTPS and RDAP carries your
  cookies. Saved requests and their variables stay in the browser, in the extension's storage.
- **Monitoring** is the one exception to « only on your click »: the checks **you** schedule in the
  toolbox, to the targets you list, at the pace you choose — only while replay is allowed, without
  your cookies, each one visible in the table. Remove a monitored item and its requests stop.
- **Browser cookies** are read, edited or deleted only when you ask, in the toolbox; their values
  stay hidden until you show them.
- No telemetry, no account, no server.
- Every reference table is bundled: the toolbox and the help work **offline**.
- All computation (digests, encryption, decoding) happens in the browser.
- The capture lives in memory. It is only written to disk if you enable persistence, and
  then only into the extension's own local storage.
- Exports are written where you ask for them, by Firefox's download manager.

The content security policy declared in the manifest forbids any external script:
`script-src 'self'; object-src 'none'; child-src 'none'; frame-src 'none'`.

---

## 18. Code architecture

No external dependencies, no build step. These are ES modules loaded directly by Firefox.

```
manifest.json              Manifest V2, Firefox 115+

background/                The kernel — persistent background page
├── background.js          Startup, badge, menus, shortcuts
├── core/
│   ├── config.js          Configuration: defaults, persistence, broadcast
│   ├── store.js           In-memory record store (60 fields per row)
│   ├── dedup.js           Anti-duplicate correlator
│   ├── analyzer.js        Analysis orchestration
│   ├── analyzer-regles.js The security rules and their evidence
│   ├── analyzer-faits.js  Facts shown with their evidence, never counted as alerts
│   ├── webauthn-liens.js  Links a passkey sign-in to its registration and challenge
│   ├── jose-liens.js      Finds an issuer's discovery document and captured key sets
│   ├── secrets.js         Secret and tracker patterns
│   ├── persist.js         Session kept across restarts
│   ├── surveillance.js    Scheduled checks of the sites, domains, DNS and APIs you list
│   └── debug.js           Internal log
├── capture/               The eight layers
│   ├── webrequest.js      9 webRequest events
│   ├── entetes-forces.js  Headers a SWIFT probe asks for (Origin…), set on that request only
│   ├── streamfilter.js    Response bodies on the wire
│   ├── debit.js           Throttling: the bytes released to the page at the chosen rate
│   ├── bodies.js          Body decoding and decompression
│   ├── empreintes.js      Digests computed on the bytes actually received
│   ├── security.js        TLS and certificates
│   ├── dnsinfo.js         DNS resolution
│   ├── navigation.js      Page context
│   ├── cookies.js         Cookie mutations
│   ├── proxy.js           Proxy layer (optional)
│   └── probe.js           Manual probe
├── ingest/                Non-webRequest inputs
│   ├── page.js            Observations from the page probes
│   ├── promote.js         Promotion of orphan observations
│   ├── har.js             HAR import
│   └── curl.js            curl command parsing
├── rules/
│   ├── engine.js          Rule engine
│   └── intercept.js       Manual interception
├── export/                HAR, JSON, CSV, Postman, OpenAPI 3.1, report, 43 code generators and test files
├── api/                   Command service for the UI, live broadcast, replay, the toolbox's network queries
└── lib/                   Shared kernel utilities

content/
├── bridge.js              Page ↔ kernel bridge (content script)
└── hooks.js               Probes injected into the page

ui/                        The interface — one page for all four surfaces
├── console.html/.js       Shell: header, navigation, view routing
├── app.js                 Shared state, kernel access, theme, scale
├── popup.html/.js         The popup
├── theme.css, console.css Visual foundation (everything keys off --scale)
├── console/               One view per file, plus the detail panel and the guided tour
└── lib/                   Codecs, digests, network, reference tables, i18n

tests/                     5273 assertions, no browser required
tools/sockets.mjs          Real WebSockets against a real server: page, worker, WebRTC
tools/transparence.mjs     What a page can tell about the probes — it should be nothing
tools/minutage.mjs         Network timing phases in a real browser: only real measurements
tools/interaction.mjs      Types, reads and clicks through redraws, in Chrome and in Firefox
tools/defilement.mjs       Scrolls 20 000 rows in a real browser, looking for holes
tools/affichage.mjs        Opens every view at five widths, looking for overflow
tools/captures.mjs         Generates the documentation screenshots
tools/banniere.mjs         Generates the social preview card (docs/images)
tools/vitrine.mjs          Composes the showcase images at the top of this file
tools/demo.mjs             Films the demonstration (docs/demo.mp4) and its teaser (teaser.mp4, teaser.gif)
tools/scene.mjs            Real traffic through the real kernel, shared by the above
tools/chrome.mjs           Headless Chromium over the DevTools protocol
tools/firefox.mjs          Headless Firefox over WebDriver BiDi
tools/apercu-icone.mjs     Renders the icon at the sizes Firefox actually uses
tools/apercu-theme.mjs     Renders the console in a given theme, a row open, to judge it by eye
tools/verifier-openapi.mjs Builds OpenAPI documents and schemas for tools/verifier-openapi.py,
                           which checks them with openapi-spec-validator and jsonschema
build.ps1                  Verification and .xpi packaging
docs/index.html, site.css  The website, on GitHub Pages: no script, nothing loaded from anyone else
```

### Principles held throughout the code

- **Every captured field is displayed.** A test enforces it mechanically.
- **No decorative settings.** Every option has a real effect.
- **No unprovable finding.** Each one carries its evidence.
- **Nothing is ever lost.** An observation without a parent becomes its own row.
- **Short, cohesive files.** 200 to 400 lines typically.
- **Every colour pair is measured.** Both themes are verified against WCAG 2.1 contrast
  thresholds by a test; the build stops if any text falls below the reading threshold. A
  dark interface is easy to make pretty and unreadable.
- **Nothing is capped for display.** Long lists render in batches rather than being truncated;
  a long text shows its start, its exact length and a "Show all" button; a ranking says how
  many lines it has. A test fails on any new silent cut.
- **Numbers keep their digits.** JSON is read without converting its numbers, so an
  identifier beyond 2^53 is never shown rounded.
- **A name from outside is only a name.** Every table looked up with a value a server, a page
  or a search provides has no prototype: a header or a claim called `constructor` is shown
  as such, never as the JavaScript function of that name. A test renders every tab with them.
- **A click is never lost.** A view that redraws itself — live traffic, the statistics every
  second, a saved setting — waits for the click in progress to land; every field of such a
  view carries a stable name, so it keeps its focus and what was typed in it. A test refuses
  an unnamed field, and an audit clicks with a real mouse in Chrome and in Firefox.
- **Comments explain *why*,** not *what*.

---

## 19. Why the source is in French

The source comments and internal identifiers are in French, and that is deliberate rather
than an oversight.

The interface is fully bilingual, but the translation layer works by using **the French text
itself as the lookup key**:

```js
t('Requetes')   // → "Requests" in English mode, "Requetes" otherwise
```

`ui/lib/dict-en*.js` maps French source strings to English. A string missing from the
dictionary simply displays its French original — never an empty label, never a raw key. That
design has a real benefit (the UI can never show a broken placeholder) and one consequence:
**translating the source strings would break English mode entirely.**

Error messages go through `te()`, which also recognises messages that carry a value —
`caractere invalide dans le base32 : 9` becomes *invalid character in the base32: 9* —
through templates with holes (`ui/lib/dict-en-erreurs.js`). The test suite refuses a
displayed text written straight into the page, a sentence built by concatenation, and an
error message without a translation or a template.

So the source stays French. Everything a reader or user meets — this README, the repository
description, the releases — is in English, and the extension itself starts in Firefox's
language — French in a French Firefox, English everywhere else — then switches at the flip of
a setting, right-click menu and exported files included.

---

## 20. Tests

```bash
npm test
```

5273 assertions, with no browser and no dependencies. The kernel and interface modules are
written for Firefox; `tests/harnais.mjs` supplies the minimum WebExtension API and DOM they
need to import and run under Node. **The logic under test is exactly the logic that runs in
the browser, with no rewriting.**

| Suite | Assertions | What it covers |
|---|---|---|
| `core.test.mjs` | 249 | URL normalisation, correlation signatures, the store, the rule engine (both ways: what matches **and** what must not), the security analyser rule by rule, HAR export, curl import, all 43 code generators, and the settings applied to what the page probes send — a body the settings refuse is not kept |
| `avance.test.mjs` | 469 | WebSocket and HTTP/2 frames, CSP, RFC 9111 freshness, multipart, canonical URLs and homographs, protocol tables, binary structures, rare digests, generators |
| `ui-load.test.mjs` | 689 | Actual loading of the 267 interface modules, complete module graph (no dead import, no file outside the graph), consistency with the HTML pages and the manifest, **full translation coverage** — every displayed string must have a dictionary entry, including labels that reach the translator through a table (`allRows` labels, search help, CSP directive meanings), the labels of the rule editor, **no text written straight into the page or built by concatenation**, which no dictionary entry can match, and **every text of the HTML pages** — labels, tooltips, screen-reader names, placeholders — translated and set again by the script — and **measured contrast**: every colour pair in both themes is checked against the WCAG 2.1 thresholds. It also holds the documentation to the code: **both help pages and both tutorials must have the same sections, item for item**, every setting must be read by the code, the profiles must do what they say, and the README must name every settings group, profile, search criterion, analyser fact and kernel file, and state the right number of reference tables, link relations, proxy error types, tools, required files, test suites and lines of code — and the help and the tutorial, in both languages, the right number of transformations, analysed headers, rule templates, tools and families; every suite in `tests/` must run in both `npm test` and the build; and the website must state the same numbers as the code, run no script, and load nothing from anyone else |
| `detail-coverage.test.mjs` | 130 | Each of a record's 60 fields is displayed, each tab has a render function, each searchable field exists |
| `outils.test.mjs` | 108 | The toolbox, against published vectors |
| `rendu.test.mjs` | 116 | The interface **actually rendered**: nineteen views — the three logs among them — against three captures, the eleven detail tabs, the thirty-three toolbox panels against thirty-two hostile inputs, and 264 deliberately malformed HAR files — then a fragment-by-fragment comparison of both languages, so nothing can stay in French on an English screen — every view and every tab is compared, none is skipped. It also counts the commands each view sends the kernel: **a view that re-renders itself in a loop is caught in a second instead of freezing the tab**. Finally the translator itself reports every text it could not translate while everything is rendered in English: a French sentence that arrives through a variable can no longer hide. Then the table's **Follow** mode: a request opened from elsewhere is brought into view, reading suspends Follow and closing resumes it, the setting applies when it changes and only then; and what the screen shows — no bold markers left raw, punctuation that follows the language |
| `lectures.test.mjs` | 166 | What 4.4 reads, checked against its sources: the HAR timing rules (TLS inside `connect`, counted once), every WebSocket subprotocol **and every text that must receive no label**, MQTT packet by packet, the certificate reader **cross-checked against the OpenSSL X.509 parser built into Node**, and the Firefox search criteria |
| `securite.test.mjs` | 141 | The security tools against independent references — gzip and DEFLATE made by `node:zlib`, digests by `node:crypto`: the analyser's facts and the reused-nonce alert, digests judged only on what the captured bytes can prove, hostile SAML input and DEFLATE bombs, every response protection, the derived CSP, OAuth 2.0 against RFC 9700, and SAML in both bindings, down to **which element is signed** |
| `decodeurs.test.mjs` | 209 | What 4.6 reads, against independent references: every example of **RFC 9421** (Appendix B and section 2) — signature bases **identical byte for byte**, RSA-PSS, ECDSA, HMAC and Ed25519 signatures verified with the published keys, a tampered base refused — and every case where a base cannot be rebuilt; the strict **RFC 9651** serialisation; **WebAuthn** registrations and sign-ins made by Yubico's `fido2` in ES256, EdDSA and RS256, signatures verified and a tampered one refused; **DNS** messages made by `dnspython` and the RFC 8484 example, with hostile inputs (pointer loops, oversized names, truncation) |
| `protocoles.test.mjs` | 267 | What 5.0 to 5.3 read, against independent references: **GraphQL** documents — the operations, the one that runs and introspection — compared with `graphql-core`, the Python port of the reference implementation, on 27 documents chosen for their traps; the Apollo persisted-query hash against the example Apollo publishes; the four transport forms, batches and the facts about responses; **browser reports** with the field names of the W3C and WICG specifications and the 30 NEL error types; report collection and the endpoints the browser ignores; **JSON Schema** inference and the **OpenAPI 3.1** export — whose output is also checked with `openapi-spec-validator` and `jsonschema` by `tools/verifier-openapi.mjs`; **JSON-RPC 2.0** against every exchange of its specification (§7) copied as is; **SOAP 1.1 and 1.2** against the examples of the SOAP 1.1 Note and the SOAP 1.2 Primer; the **RFC 9457** example; **`security.txt`** against the RFC 9116 example; and the **measured compression**, whose gzip is decompressed back to the identical text by `node:zlib`; the **verdict** in every case and its order of precedence, **Fetch Metadata**, **Clear-Site-Data** and **source maps** against their specifications |
| `signaux.test.mjs` | 185 | What 5.4 and 5.5 read in response headers, against the texts that define them: the three HTTP date forms, and IMF-fixdate checked on five hundred instants against ECMA-262's `toUTCString`; every example of **RFC 9745** (`Deprecation`), **RFC 8594** (`Sunset`), **RFC 9110** (`Retry-After`), **RFC 8288** (`Link`), **RFC 7838** (`Alt-Svc`), **RFC 9211** (`Cache-Status`), **RFC 9213** (`CDN-Cache-Control`) and **RFC 9218** (`Priority`), **RFC 9209** (`Proxy-Status`) and **RFC 9532** (`next-hop-aliases`), and of drafts -11, -07 and -05 of the IETF **RateLimit** draft; the 134 link relations, and the 33 proxy error types with their recommended status and parameters, against snapshots of the IANA registries; the kernel tags, the summary, the verdict lines and the Headers tab in both languages; and **hostile input** — every reader takes 3,000 generated values and a 200 KB one without throwing, and 5,000 links or 10,000 exhausted quotas draw their tab in under a second |
| `comparaison.test.mjs` | 156 | What 5.5 repaired, against independent references: the comparison engine gives **the shortest list of changes** on two thousand random cases (checked against the longest common subsequence computed by dynamic programming) and handles 200,000 lines; the unified diff is **byte-identical to GNU diffutils 3.12** on eleven cases, finds the same 20,000 hunks as GNU on 200,000 lines, and re-applies to the second text on a thousand more (and on six hundred with GNU `patch`, run locally); the Comparison view — rendered with two requests in both languages — with repeated headers, CRLF and unknown measures; **lossless JSON against `JSON.parse`** on twenty thousand texts, and `JSON.stringify` on three thousand values; the toolbox transformations and the protocol readers with integers beyond 2^53, duplicate keys and `__proto__`; **CBOR and MessagePack** against vectors generated by the Python `cbor2` and `msgpack` libraries, the 81 examples of **RFC 8949 Appendix A** and its 94 ill-formed sequences (Appendix F.1); the lazy JSON tree and long texts; the eleven detail tabs and several tools rendered, in both languages, for a request whose headers, token and bodies are full of names like `constructor`, `__proto__` and `toString` — nothing inherited from JavaScript may show; and a guard that fails on any new silent cut in a view |
| `patch.test.mjs` | 76 | What 5.6 reads, against its references: all 112 cases of the community **json-patch-tests** suite (RFC 6902, Appendix A included), its 4 disabled cases too — read losslessly, an `op` written twice is seen; the 15 cases of **RFC 7396** Appendix A and its §3 example, written byte for byte, member order included; the **RFC 6901** examples of §5 and §6, its syntax, the `~01` decoding order and the key written twice that makes a reference undefined; 3,000 produced patches applied back to the second document; 3,000 generated patches that give the same result, or fail at the same operation, applied at once or operation by operation; large inputs — 10,000 operations on 100,000 elements, a merge of 100,000 members — under 1.5 s; the equality of RFC 6902 §4.6, numbers included; 3,000 hostile inputs; and the Request tab, the toolbox panel and the Comparison view in both languages |
| `jose.test.mjs` | 94 | What 5.7 reads, against vectors extracted from the texts and verified at extraction: **RFC 7515 Appendix A** — HS256 with its `oct` JWK, RS256, ES256, ES512 — and **RFC 8037 A.4** (EdDSA) verified, and refused once altered; the token 6.0 builds from the header and payload of **RFC 7515 A.1**, identical to the published one byte for byte, HS384 and HS512 built and verified, a payload encoded exactly as written, every impossible input refused with a translated message, and 400 KB signed; the unsecured example (A.5); **RFC 9864** `Ed25519`, and a key of another curve refused; `hs256`, `None` and `Rs256` refused (RFC 7515 §4.1.1); the **RFC 7517 Appendix A** sets, public and private, the private keys flagged; a symmetric key, a 1024-bit RSA key and a duplicate `kid`; the choice of a key by `kid`, type, `use`, `key_ops` and `alg`; the **RFC 8037 A.3** thumbprint; the examples of **RFC 8414 §3.2** and **OpenID Connect Discovery §4.2**, an issuer read at the wrong address, both placements for an issuer with a path, https, required members, PKCE; then the kernel finding the issuer's keys in the capture, a key of another issuer that proves nothing against a token, and the Headers tab, the Response tab and the toolbox in both languages |
| `cles.test.mjs` | 221 | What 5.8 reads, against tools that read the **same keys**: seven keys — Ed25519, Ed448, RSA 2048 and 3072, ECDSA P-256, P-384 and P-521 — each read in every form it has (PEM, PKCS #1, JWK, OpenSSH line, certificate, base64 DER), and each form giving back all the others byte for byte: the PEM and the `pin-sha256` pin of **OpenSSL 3.5**, the JWK of **Node**, the OpenSSH line and its SHA256 and MD5 fingerprints from **OpenSSH 10.3** (`ssh-keygen`), the certificate fingerprint and key identifier of OpenSSL; a whole `authorized_keys` file with options, mixed pastes, refused private keys and lying lines; the toolbox panel in both languages |
| `langue.test.mjs` | 132 | The language of whoever uses SWIFT: a new install follows **Firefox's language** (French for `fr`, `fr-CA`, `fr_BE`; English for `de`, `en-US`, `ja`, `es-ES`, and for `frr` or `fy-NL`, which are not French), a saved choice is never replaced; every exported file — findings report, CSV, HAR and sanitised HAR, Postman collection, generated code, Markdown sheet — **without a word of French** in English and unchanged in French; the CSV separator for ten regions, and no formula slipped into a CSV cell; the right-click menu, the alert notification and the four keyboard shortcuts (manifest and `_locales`) in both languages; a HAR exported in English, re-imported, keeps its truncated bodies; the thirty-three toolbox panels rendered in French and in English with thirty-one real pastes — a JWT, a certificate, a URL, a cURL command, a block of headers… — and no French word, no sentence left identical; the navigation and context logs, the timestamp readings, the generator and the stream titles in English; and a guard over the whole source: no text is assembled before being translated; every one-line message, every button tooltip and every name of the response protections has its translation; and the Rules view, with a card for every action and every template, where any text the translator does not know — a single word included — fails, and a Throttle card without a value says the 50 kB/s the engine applies |
| `saisie.test.mjs` | 820 | **No click lost, nothing typed lost**: the redraw deferred while a pointer is pressed, checked with real events — the last request per view, once, after the click; superseded by the click's own redraw; a missed release noticed at the next move; an error in one view neither blocking the others nor swallowed; a redraw asked for during a redraw of the same view run after it, not inside it. Then every field of every view that redraws itself — the toolbox and its panels under seven inputs, the Rules with every action and header operation, the Settings, the Interception queue — must carry a stable name, unique in its view and shared with no other view; and the Interception view must redraw only when its queue or its settings change |
| `parite.test.mjs` | 98 | What 5.9 takes from the best tools, against their own documentation or a reference implementation: the URL-parameter rule — added, replaced or removed without touching how the other parameters are written, and a second pass that changes nothing, so no redirect loop, even after the browser has rewritten the address by the WHATWG URL Standard (an apostrophe becomes `%27`): thirty values put through Node's `URL`, which follows the same standard; two URL-parameter rules on one request applied together — contrary ones no longer send it back and forth; Charles's **No Caching** and **Block Cookies**, header by header, against the sentences of Charles's documentation, both acting on the same request, and a header present twice removed or set entirely; a file loaded into a mock — UTF-8 text, Latin-1, a BOM, a ZIP, a PNG — served with its exact bytes; a throttle or a mock rule without a value doing what the editor shows, and a malformed rule from an imported file doing nothing rather than breaking the request; every template on `example.com` (RFC 2606), named in English on an English screen; **defang and refang**, identical to CyberChef's own expressions on its DefangIP examples and on **60,000 random texts**, and never slow — 40 KB of hostile text in under 300 ms; the **throttle** on a simulated clock — never more than the rate allows, at most one second of credit after a silence, every byte delivered in order, a page gone stops everything, an overflowing response suspends the stream and resumes it — and in the real stream filter with real timers; and, with body capture turned off, a mock or a throttle that still applies |
| `images.test.mjs` | 106 | What an image reveals, against files that others wrote or validated: a JPEG whose EXIF tags were **written by Windows GDI+**, each value compared with what GDI+ reads back — text, dates, serial number, GPS position in degrees, minutes and seconds; the same JPEG with an XMP block; a PNG with `tEXt`, UTF-8 `iTXt`, compressed `zTXt` and XMP, and `eXIf`, reloaded by GDI+; a WebP **encoded by Chrome**, EXIF and XMP chunks added, that Chrome decodes; what the image reveals, said in one sentence, and nothing for an image without metadata; a file truncated at every byte, random bytes and an IFD that points to itself — never an exception, never a loop; **files built to stall the reader** — four 65 KB comments of NUL bytes, EXIF tags of 60 KB, a `zTXt` bomb of 20 MB, 512 KB of unclosed XMP tags, thousands of blocks of every kind — read in under a second, long values cut at 4,096 characters and said so, 200 entries, 20 errors, 16 EXIF blocks, 16 XMP packets and 50 decompressions at most, and the rest counted or said; a `UserComment` read whole in any script and in the byte order of the file, and a GPS time written as text that no longer stops the reading; every error message translated; the toolbox panel and the Response tab block in both languages, every label translated |
| `navigateurs.test.mjs` | 67 | What a browser announces, against the 428 test strings of **ua-parser-js 1.0.41**: **no false claim** — not one browser, system or engine named wrongly — and at least 61 browsers, 22 systems and 11 engines named; what the string no longer says — Windows 10/11 behind `NT 10.0`, macOS 10.15+, no Android version behind `Android 10; K`, and since iOS 26 the iOS version taken from Safari's rather than the frozen 18.6 — never given as the real one; Safari named only on Apple's systems (not GNOME Web, BlackBerry or Tizen); browsers built on Chromium named by their own token, robots and command-line clients, crawlers that write no version (Yahoo! Slurp, Slackbot, TelegramBot), and a phone called CUBOT or the JavaFX browser never taken for one; strings of 100,000 hostile characters read in milliseconds; client hints with **Microsoft's thresholds** for Windows 11 and the decoy brand; the Headers tool and the detail block in both languages, every label translated |
| `reseau.test.mjs` | 169 | What 6.1 adds, through the real code path — from the click in the panel to the core's own command dispatcher, with only `fetch`, `dns.resolve` and `WebSocket` imitated so that nothing leaves: **Read a response** against RFC 9112 (§2.1, §4, §5.1, §5.2) — what `curl -I`, `curl -iL` and its redirects, `curl -v` and an interim response (RFC 9110 §15.2) write, obsolete line folding, a status line written inside a body that stays body — then read by the Headers tab's own code, body included, down to a CSP declared in a `<meta>` tag; **Send a request**: an address, a cURL command or a raw HTTP request taken from the working text, then sent by the real replay all the way to `fetch` — `X-Swift-Replay`, the site's cookies, forbidden headers refused and named, no body on a GET — and nothing sent while replay is not allowed; **DNS resolution**: the name read from the text (punycode, IP addresses set aside), the flags passed to `dns.resolve`, names that RFC 1123 refuses stopped before they leave, failures translated; the **WebSocket client** driven end to end — subprotocols, text and hexadecimal bytes sent, text and binary messages received, the close code and its meaning, a burst of messages redrawing the panel once and another tool on screen not at all; a double click that sends once; Security, the logs and the Comparison **reading the core again by themselves** when it counts something new, and only then; and every state of these panels in English — which is how the IP address categories, shown in French on an English screen by the Address tool since its first day, were found |
| `enquete.test.mjs` | 237 | What 6.2 adds, against the texts that define it, then through the real code path from the click to the core's own command dispatcher, with only `fetch` imitated: **Server-Sent Events** as the WHATWG HTML standard reads them — its own examples, CR, LF and CR LF, a BOM, comments, `id` with a NUL, `retry`, an unfinished last event — and **500 random cuttings** of one stream giving the same events; JSON lines; the **DNS question written byte for byte like RFC 8484's example**, EDNS, the DO bit, padding to 128 bytes (RFC 8467), PTR names; SPF (RFC 7208 Appendix A), DMARC (RFC 7489), CAA (RFC 8659), null MX (RFC 7505) and HTTPS records (RFC 9460) read on a **response made by dnspython**, and the domain summary; RDAP server choice from IANA-style bootstrap files (RFC 9224) and responses read per RFC 9083 and jCard (RFC 7095), a status named `constructor` included; the tool suggested for **33 kinds of pasted text**, and five megabytes read in milliseconds; the GraphQL schema read by introspection and the query it writes, parsed back; variables and collections, **Postman v2.1** included; the site summary — TLS, post-quantum exchange, the certificate's names read in its own bytes (RFC 6125 wildcards), redirects, protections, cookies, HTTP/3, `security.txt`; the three core commands, refused without replay allowed; every panel driven by its buttons, a double click sending once, a stream cut anywhere and stopped on demand; the faster reading of large bodies kept exact — an OAuth key written with an escape, a duplicate key after the sixteenth; and all of it in English |
| `outils63.test.mjs` | 276 | What 6.3 adds, each module against the text that defines it, then through the real code path from the click to the core's dispatcher, with only `fetch` imitated: the **YAML 1.2.2** examples of chapters 2 and 8 — block and flow collections, every scalar style, chomping and folding, anchors, aliases, `<<` merges, tags — the errors with their line, an alias bomb stopped, and **3,000 random round trips** through the JSON-to-YAML writer; the JSON, YAML and XML trees of Structures; links unwrapped — Safe Links, **Proofpoint v2 and v3 on Proofpoint's own examples**, Google, Facebook, Bing, nested wrappers, a defanged link — tracking removed per site, `meta refresh` read; crt.sh and Cert Spotter answers; **CORS as Fetch decides it** — safelisted values, a quoted charset, 128 bytes, `*` with credentials, method case, `Authorization`, Private Network Access, exposed headers, reflected origins; **the examples of RFC 9309**, longest match, ties, `$`, percent-encoding, the AI crawlers; OpenAPI 3 in YAML and Swagger 2 — `$ref` cycles, example bodies, the request and its cURL, the description check; HAR comparison; email headers — route, delays, TLS, SPF, DKIM, DMARC, alignment, and a phishing message's every sign; **certificate chains made by OpenSSL** — RSA, RSA-PSS, ECDSA P-256 and P-384, Ed25519 — put back in order, a changed letter caught; **keys, CSRs and self-signed certificates checked by `node:crypto`** and a CSR made by OpenSSL; **every webhook provider against `node:crypto`**, Twilio's documented example, Discord's Ed25519 and SendGrid's ECDSA, a stale timestamp; types in ten languages; security headers for thirteen servers; **PKCE against RFC 7636 Appendix B**; the SPF expanded with its lookups counted, DKIM selectors; the five new core commands, refused without replay allowed, and the `Origin` the capture sets on a probe and on nothing else; every panel driven by its buttons; the suggestions; and English |
| `outils64.test.mjs` | 92 | What 6.4 adds, through the real code path from the click to the core's dispatcher, with only `fetch` imitated: **API tests** in every form — status, time, headers, JSON paths with an exact twenty-digit integer, bodies, kept variables — and **a whole collection run** where the login's token reaches the next request, the JUnit XML report; **OAuth and OpenID Connect sign-ins** rebuilt from a discovery document, a key set and an **id_token signed by a real RSA key and verified**, PKCE recomputed, and each fault caught — returned state, verifier, nonce, audience, cache, client secret, token in an address, implicit flow —, from a capture and from a HAR, with the authorization request and its return on one redirected capture line and the form Firefox hands over already decoded; the **real body of a captured form** for replay, HAR and every generator, multipart rebuilt with its boundary, and sessions saved by earlier versions repaired; **site privacy and page performance** from a capture made of real store records, a site on its own port included; cookies judged, written in `cookies.txt`, and the three cookie commands; the **full report** — registration, CAA against the issuers, robots, CORS, headers —, its comparison, Markdown and HTML; **mocks** from OpenAPI and the rules they join; the four **test exporters**; **monitoring** — refused without replay, validation, changes, thresholds, notifications, pause and removal; every new panel driven by its buttons; and English |

Expected values come from published sources: RFC vectors (4226, 6238, 6455, 4231, 7541, 9113,
3986, 7578, 9111, 8187, 2231, 2047, 6266, 7638, 8941, 9421, 9651, 8484, 9745, 8594, 9110, 8288,
7838, 9211, 9213, 9218, 9209, 9532, 8949, 6902, 7396, 6901, 7515, 7517, 8037, 8414, and ZeroMQ RFC 32), OpenID Connect Discovery 1.0, the community `json-patch-tests` suite, OpenSSL 3.5, OpenSSH 10.3 and Node for public keys read in every form, the IANA registries of link relations and proxy error
types, ECMA-262 for HTTP dates, GNU diffutils for the unified diff, `cbor2` and `msgpack` for CBOR and MessagePack,
independent libraries (Yubico `fido2` for WebAuthn, `dnspython` for DNS, `graphql-core` for
GraphQL, `openapi-spec-validator` and `jsonschema` for the OpenAPI export, `node:crypto` and
`node:zlib`), standard check values (all 20 CRC variants are verified against their
published check value for `123456789`), FIPS 202 for SHA-3, RFC 7693 for BLAKE2, RFC 9562
for UUIDs. For 5.9: Charles's official documentation of its No Caching and Block Cookies
tools, quoted header by header; CyberChef's own regular expressions (Apache-2.0) and its
DefangIP examples; the test strings of ua-parser-js 1.0.41 (MIT); Microsoft's documented
thresholds for `Sec-CH-UA-Platform-Version`; EXIF tags written and read back by Windows GDI+,
and a WebP encoded and decoded by Chrome; the WHATWG URL Standard, through Node's `URL`, for
the address a browser hands back after a redirect.

---

## 21. Building the package

```powershell
.\build.ps1 -Verify    # verify without building
.\build.ps1            # verify, test, then write dist/swift-<version>.xpi
```

The script checks that the 298 required files are present and that every surface declared in
the manifest exists on disk, then runs the 24 test suites. **If a test fails, the build
stops.**

Works with Windows PowerShell 5.1 as well as PowerShell 7.

To regenerate the documentation screenshots:

```bash
node tools/captures.mjs
```

### Audits that need a real browser

The 24 test suites run under Node with no browser, which is what lets them run everywhere.
Two things cannot be checked that way, because they only exist once a layout engine is
involved — so they live as tools, and each prints a verdict and an exit code:

```bash
node tools/defilement.mjs            # 20 000 rows, scrolled for real
node tools/affichage.mjs             # every view at 350, 700, 1100, 1280 and 1600 px
node tools/sockets.mjs               # every kind of socket, against a real server
node tools/transparence.mjs          # what a page can tell about the probes
node tools/minutage.mjs              # network timing: only what the browser measured
node tools/interaction.mjs           # typing, reading and clicking through redraws
```

**`defilement.mjs`** fills the store with 20 000 requests, then scrolls the table down and
back up a thousand steps. At each step it checks that the drawn rows follow one another
with no gap and no repeated index, that they cover the visible area from top to bottom,
that `scrollHeight` does not move between frames — it is what makes a scrollbar jump — and
that the batch-rendered lists keep posting until nothing is left. It then opens the detail
panel, which is the heaviest surface in the console, on a 20 000-frame WebSocket session
and a 5 MB response body, and measures both.

**`affichage.mjs`** opens every view at five widths, including the 350 px of a Firefox
sidebar, and looks for a page that overflows horizontally, an element wider than its frame
with nothing able to scroll it into view, two siblings that overlap when they should stack,
and text cut off with nothing to say so.

**`transparence.mjs`** is the one that guards the promise at the top of
`content/hooks.js`: the probes are *purely passive*. A page that notices `fetch` has been
replaced is no longer being observed — it is being **changed**, and plenty of sites check
exactly that and behave differently when they find it. The tool has a page measure itself,
installs the probes, has it measure itself again, and compares 42 observations: the name,
length and prototype of every replaced function, `instanceof` and prototype chains,
`Function.prototype.toString` — the `[native code]` check — property descriptors, the type
of error thrown by malformed calls, and subclassing. Anything that differs is a finding.

**`sockets.mjs`** starts a real WebSocket server — RFC 6455 handshake and framing, fifty
lines, no dependency — then opens real connections from a page, from a `Worker`, from a
`SharedWorker`, and a WebRTC data channel between two peer connections. It checks that every
connection, every text frame, every **binary frame with its bytes**, the negotiated
sub-protocol and the close code are captured — and that the page is not disturbed: its
worker still receives its own messages, and a relative `importScripts` inside that worker
still resolves.

**`minutage.mjs`** loads, in a real browser, a same-origin resource served after a known
delay and two resources from **another origin** — one without `Timing-Allow-Origin`, one
with it — and checks what the real probe reports. The wait must reflect the server's delay,
no "sending" time may be invented, the phases must not add up to more than the request
lasted, and a resource whose detail the browser hid must be reported as hidden — not as
0 ms of DNS, 0 bytes, and a "reception" equal to the absolute clock, which is what the
previous probe reported (1219 ms for a 25-byte file).

**`interaction.mjs`** checks two gestures that only a real browser and a real keyboard can
catch. It types into every filter field of the console, **one key at a time**, and checks
that the field kept the focus and everything typed — seven of them used to keep only the
first letter, or lose the focus after a pause, because the view rebuilt the field it was
typing into. Then it scrolls 6,000 px into a 3,000-frame WebSocket session and through a
fully expanded site tree, makes the view redraw the way live traffic does, and checks the
reader is still exactly where they were — they used to be sent back to the top several
times a second.

Then it **clicks with a real mouse** — press, then release — where a redraw used to land
in between: it types into a toolbox field and clicks the next field or button, opens a
table row while the table redraws, confirms a purge while the Statistics view redraws, and
types into a field of the Settings and Interception views across a redraw. Each of these
used to cost a second click, or lose what was typed. The same gestures then run in
**Firefox**, over WebDriver BiDi: Chrome saves a focused field when it is removed from the
page and Firefox does not, so what was typed survived a redraw in Chrome only. Headless
Firefox moves the focus without firing `blur` or `change`, so the gestures that rely on a
field being saved as it loses focus are reported there as not measurable, never as passed.

---

## 22. Contributing

Bug reports and suggestions are welcome, and questions have their place in
[Discussions](https://github.com/isneoz1/interceptor/discussions).

For a useful bug report: open the **Internal log** view, export the diagnostics, and attach
the file. It contains internal errors and the command log, not your traffic. An error message
can still quote the address of a page, and issues are public: read the file before you attach it.

Before opening a pull request:

```bash
npm test              # all 5273 assertions must pass
.\build.ps1 -Verify   # the build must be green
```

Repository conventions: dependency-free ES modules, files of 200 to 400 lines, French
comments that explain the *why* (see [section 19](#19-why-the-source-is-in-french)), and one
non-negotiable rule — **no feature that claims something it cannot prove.**

[CONTRIBUTING.md](CONTRIBUTING.md) has the practical detail: what the build checks beyond the
tests, how to add a decoder, and why a string assembled at runtime can never be translated.
[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) covers the rest.

---

## 23. Licence

[MIT](LICENSE) — © 2026 D4RK

---

<div align="center">

**SWIFT** · created by D4RK

*See everything. Invent nothing.*

</div>
