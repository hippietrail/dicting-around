![dicting-around banner](assets/banner.png)

# dicting-around

A local single-page web app powered by **Bun** and **Playwright** to look up words and phrases across 9 professionally-edited English dictionaries in one place—bypassing `X-Frame-Options` and CORS restrictions.

## Covered Dictionaries
* **American Heritage (AHD)**
* **Britannica Dictionary**
* **Cambridge Dictionary**
* **Chambers (21st Century)**
* **Collins English Dictionary**
* **Longman (LDOCE)**
* **Merriam-Webster (M-W)**
* **Oxford English Dictionary (OED)**
* **Oxford Learner's Dictionaries**

## Features
* **Parsed & Full Page Views:** Extracts clean entry HTML (with cross-platform phonetic font fallbacks and AHD PUA stress normalization) or renders the full authenticated page in a sandboxed frame, switching instantaneously from cache.
* **Two Split-Pane Modes:**
  * **Parsed | Full:** Audits extracted entry HTML side-by-side against the live dictionary page.
  * **Compare Dicts:** Compares two dictionaries side-by-side for the same query.
* **Developer Redirect Inspector (`Dev`):** Displays the full HTTP redirect chain, canonicalized URLs, entry status (`Found` / `Not found` / `Complicated`), and per-dictionary quirks.
* **Persistent Browser Session:** Stores cookies in `.pw-session/` so subscription logins (such as OED) and bot-challenge clearances persist across runs.

## Quick Start

```bash
bun install
bunx playwright install chromium
bun --watch src/server.js
```

Open 🚨 localhost port 3000 🚨 in your browser.

### Optional Flags & Tools
* **Visible browser (for OED login or Cloudflare challenges):** `bun --watch src/server.js --visible`
* **Run URL & normalization tests:** `bun test`
* **Audit macOS font metrics & IPA coverage:** `swift tools/audit-fonts.swift`
