# akarjwt

A local-first JWT debugger built for `jwt.akarkode.com`. Everything happens inside the browser tab using the Web Crypto API, so tokens, secrets, and private keys never touch a network wire.

## Why build another JWT debugger

Most online JWT tools work fine until you have to inspect a real production token or test a signing key you are not comfortable pasting into someone else's server. `akarjwt` removes that doubt. There is no backend, no analytics script, and no external CDN call. Even the fonts are served from the same origin, and the response headers ship with `connect-src 'none'` so the browser itself blocks outbound requests.

## What it does

- **Live bidirectional encode & decode.** Paste a token on the left to decode its header and payload, check claim timestamps (`iat`, `nbf`, `exp`), and verify the signature. Edit the header, payload, or signing key on the right to re-encode a fresh token immediately.
- **Color-coded token view.** Header, payload, and signature segments stay visually separated while remaining editable in place.
- **Web Crypto signing & verification.** Supports HMAC (`HS256`, `HS384`, `HS512`), RSASSA-PKCS1-v1_5 (`RS256`, `RS384`, `RS512`), RSA-PSS (`PS256`, `PS384`, `PS512`), and ECDSA (`ES256`, `ES384`, `ES512`).
- **Local keypair generator.** When testing RSA or ECDSA algorithms, you can generate an ephemeral SPKI/PKCS#8 keypair right in the browser instead of switching to a terminal.
- **Light & dark themes.** Defaults to a warm paper-and-blue grid palette with a corner toggle to switch into a softer slate dark theme.
- **First-visit privacy notice.** Shows a small floating notice on first load confirming that `jwt.akarkode.com` processes everything locally.

## Project layout

```text
public/
  fonts/         Self-hosted Bricolage and Plex Mono webfonts
  _headers       Strict CSP (connect-src 'none') and security headers
  app.css        Grid background, blue palette, light and dark theme tokens
  app.js         Web Crypto JWT encode, decode, verify, and UI bindings
  bg.js          Lightweight interactive canvas node background
  index.html     Centered desktop debugger layout, SEO intro, and privacy dialog
  logo.svg       akarkode vector mark
  robots.txt     Search crawler policy referencing sitemap.xml
  sitemap.xml    Sitemap for https://jwt.akarkode.com/
  theme.js       Pre-paint theme initialization
wrangler.json    Cloudflare Workers static assets & custom domain config
```

## Running locally

Any static file server works:

```sh
npx serve public
```

Or preview with the Cloudflare CLI:

```sh
cf dev
```

## Deploying

Static assets are deployed to Cloudflare Workers on `jwt.akarkode.com`:

```sh
cf deploy
```
