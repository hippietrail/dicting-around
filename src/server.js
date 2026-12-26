import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { buildUrl, dictionaries } from "./dictionaries.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = 3000;
const isVisible = process.argv.includes("--login") || process.argv.includes("--visible");

const cache = new Map();

const context = await chromium.launchPersistentContext(
  path.join(__dirname, "../.pw-session"),
  {
    headless: !isVisible,
    viewport: { width: 1280, height: 900 },
    args: ["--disable-blink-features=AutomationControlled"],
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  }
);

if (!isVisible) {
  await context.route("**/*", (route) => {
    const type = route.request().resourceType();
    const url = route.request().url();
    if (
      type === "media" ||
      /doubleclick|googlesyndication|googletagmanager|amazon-adsystem|adnxs/i.test(url)
    ) {
      return route.abort();
    }
    route.continue();
  });
}

app.use(express.static(path.join(__dirname, "../public")));

app.get("/api/dictionaries", (_req, res) => {
  res.json(
    dictionaries.map(({ id, name, shortName, accent, defaultMode, quirks }) => ({
      id,
      name,
      shortName: shortName || name,
      accent,
      defaultMode: defaultMode || "parsed",
      quirks: quirks || {},
    }))
  );
});

app.get("/api/lookup", async (req, res) => {
  const { dict: dictId, word, refresh } = req.query;
  const dict = dictionaries.find((d) => d.id === dictId);

  if (!dict || !word?.trim()) {
    return res.status(400).json({ error: "Missing dict or word" });
  }

  const cacheKey = `${dict.id}:${word.trim().toLowerCase()}`;
  if (!refresh && cache.has(cacheKey)) {
    return res.json({ ...cache.get(cacheKey), cached: true });
  }

  const targetUrl = buildUrl(dict, word);
  const page = await context.newPage();

  try {
    const response = await page.goto(targetUrl, { waitUntil: "domcontentloaded", timeout: 15000 });

    const redirects = [];
    let reqNode = response?.request();
    while (reqNode) {
      const resp = await reqNode.response().catch(() => null);
      redirects.unshift({ status: resp?.status() || 0, url: reqNode.url() });
      reqNode = reqNode.redirectedFrom();
    }

    if (dict.waitForSelector) {
      await page.waitForSelector(dict.waitForSelector, { timeout: 6000 }).catch(() => {});
    }

    const extracted = await page.evaluate(
      ({ dict, targetUrl }) => {
        const base = document.createElement("base");
        base.href = document.baseURI || targetUrl;
        document.head.prepend(base);

        for (const el of document.querySelectorAll("script, iframe, ins, .adsbygoogle")) {
          el.remove();
        }
        for (const sel of dict.removeSelectors || []) {
          for (const el of document.querySelectorAll(sel)) el.remove();
        }
        for (const el of document.querySelectorAll("div, span, td, p, section")) {
          if (el.children.length <= 2 && /^Share:(\s*Tweet)?$/i.test(el.textContent.trim())) {
            el.remove();
          }
        }
        const appHosts = ["apple.com", "https://google.com"];
        for (const a of document.querySelectorAll("a[href]")) {
          if (appHosts.some((host) => a.href.includes(host))) {
            a.closest("div, section, p")?.remove();
          }
        }

        document.documentElement.style.visibility = "visible";
        document.documentElement.style.opacity = "1";
        document.body.style.visibility = "visible";
        document.body.style.opacity = "1";

        const fullHtml = document.documentElement.outerHTML;
        const nodes = Array.from(document.querySelectorAll(dict.entrySelector)).filter(
          (n) => n.innerText.trim().length > 0
        );
        const rules = dict.statusRules || {};
        const href = location.href;
        const bodyText = document.body?.innerText || "";

        let status = nodes.length > 0 ? "found" : "not-found";
        let statusReason = nodes.length > 0 ? "Entry matched" : "No entry selector matched";

        if (rules.notFoundUrlIncludes && href.includes(rules.notFoundUrlIncludes)) {
          status = "not-found";
          statusReason = `Redirected to ${rules.notFoundUrlIncludes}`;
        } else if (rules.notFoundExactPath && location.pathname === rules.notFoundExactPath) {
          status = "not-found";
          statusReason = `Redirected to root ${rules.notFoundExactPath}`;
        } else if (rules.notFoundText && bodyText.toLowerCase().includes(rules.notFoundText.toLowerCase())) {
          status = "not-found";
          statusReason = `Matched "${rules.notFoundText}"`;
        } else if (rules.complicatedUrlIncludes && href.includes(rules.complicatedUrlIncludes)) {
          status = "complicated";
          statusReason = `URL contains ${rules.complicatedUrlIncludes}`;
        } else if (rules.complicatedMissingSelector && !document.querySelector(rules.complicatedMissingSelector)) {
          status = "complicated";
          statusReason = `Missing ${rules.complicatedMissingSelector}`;
        } else if (rules.complicatedSelector && document.querySelector(rules.complicatedSelector)) {
          status = "complicated";
          statusReason = `Matched ${rules.complicatedSelector}`;
        }

        // Normalize AHD Private Use Area (PUA) stress glyphs to standard Unicode
        const puaMap = { "\uE01F": "\u2032", "\uE01E": "\u02B9" };
        for (const el of nodes) {
          el.innerHTML = el.innerHTML.replace(/[\uE01E\uE01F]/g, (ch) => puaMap[ch] || ch);
          for (const img of el.querySelectorAll("img[src*='speaker'], img[src*='audio']")) {
            img.replaceWith("🔊");
          }
        }

        const parsedHtml =
          nodes.length === 0
            ? `<div class="not-found">No parsed entry found (${statusReason}). Switch to <strong>Full Page</strong> mode to inspect.</div>`
            : nodes.map((n) => n.outerHTML).join("<hr class='entry-divider'>");

        return { status, statusReason, finalUrl: href, parsedHtml, fullHtml };
      },
      { dict, targetUrl }
    );

    const payload = {
      dictId: dict.id,
      word: word.trim(),
      url: extracted.finalUrl || targetUrl,
      redirects,
      status: extracted.status,
      statusReason: extracted.statusReason,
      parsedHtml: extracted.parsedHtml,
      fullHtml: extracted.fullHtml,
    };

    cache.set(cacheKey, payload);
    res.json({ ...payload, cached: false });
  } catch (err) {
    res.status(502).json({ dictId: dict.id, url: targetUrl, status: "error", error: err.message });
  } finally {
    await page.close();
  }
});

app.listen(PORT, () => {
  console.log(`dicting-around running at http://localhost:${PORT}`);
});
