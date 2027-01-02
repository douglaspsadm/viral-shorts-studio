---
name: obscura-browser
description: Fast Rust/V8 headless browser (Obscura) for web scraping, parallel crawling, JS-rendered page fetching, screenshots, PDF export, and lightweight CDP/MCP browser automation without Chromium overhead.
---
# Skill: obscura-browser

## When to Use
- Fast headless web scraping, link extraction, text/HTML/Markdown dumping, or JS evaluation on public pages.
- Parallel multi-URL scraping (`obscura scrape --concurrency N`) where launching Chrome/Chromium is too slow or heavy.
- Lightweight CDP server (`obscura serve`) for Playwright (`chromium.connectOverCDP`) or Puppeteer (`puppeteer.connect`), or MCP automation (`obscura mcp --slim`).
- Quick local dev-server inspection and screenshots (`--allow-private-network`).

## When NOT to Use
- When pixel-exact Chromium rendering, WebGL, media playback, or browser-extension/interactive login is required (use `browser-visual-qa` with `playwright-cli` / Chromium instead).
- Never use to bypass CAPTCHAs, bot checks, login walls, or site Terms of Service.

---

## 1. Ensure Binary Is Installed
`obscura` and `obscura-worker` live in `$HOME/.local/bin`:
```bash
command -v obscura || bash scripts/setup-perf-tools.sh
obscura --version
```

---

## 2. Core CLI Workflows

### Single-page fetch & extraction (JS rendered via V8)
```bash
# Clean text, HTML, links, or JS evaluation
obscura fetch https://example.com --dump text
obscura fetch https://example.com --dump links
obscura fetch https://example.com --dump html --wait-until networkidle0
obscura fetch https://example.com --eval "document.title"

# Save output or screenshot
obscura fetch https://example.com --dump text --output page.txt
obscura fetch https://example.com --screenshot page.png --timeout 15

# Raw binary/JSON/asset download (bypasses JS/DOM)
obscura fetch https://example.com/data.json --dump original
```

### Parallel scraping (`obscura-worker` must sit beside `obscura`)
```bash
obscura --obey-robots scrape https://site-a.com https://site-b.com \
  --concurrency 10 \
  --eval "document.querySelector('h1')?.textContent" \
  --quiet --format json
```

### Localhost / LAN dev servers
Obscura blocks private/loopback IPs by default (SSRF protection). Pass `--allow-private-network` explicitly when testing local servers:
```bash
obscura fetch http://127.0.0.1:4173 --allow-private-network --dump text
obscura fetch http://127.0.0.1:4173 --allow-private-network -s preview.png
```

### CDP Server for Playwright / Puppeteer
```bash
obscura serve --port 9222 --allow-private-network
```
Then connect from Playwright:
```js
import { chromium } from 'playwright';
const browser = await chromium.connectOverCDP('ws://127.0.0.1:9222');
const context = browser.contexts()[0] || await browser.newContext();
const page = await context.newPage();
```

### MCP Server Mode (stdio)
```bash
obscura mcp --slim
```
`--slim` exposes a compact tool set (`navigate`, `snapshot`, `click`, `fill`, `evaluate`, `wait`, `markdown`, `screenshot`, `close`) to save context tokens.

---

## 3. Safety & Hygiene Rules
- Pass `--obey-robots` when crawling external public sites.
- Always bound navigation time (`--timeout 15`) so hung pages never block a session.
- Never pipe secrets/tokens into CLI arguments or commit scraped outputs containing personal data.
- Keep `obscura serve` / `obscura mcp --http` bound to `127.0.0.1` unless explicitly protected with a 32+ byte `OBSCURA_CDP_TOKEN` / `OBSCURA_MCP_TOKEN`.
