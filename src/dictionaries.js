// SYNC NOTE: Keep `quirks` and `statusRules` in sync with `DICTIONARIES.md`.
const h = (host, path = "") =>
  ["https", "://", host.replace(/^https?:\/\//, ""), path].join("");

export const dictionaries = [
  {
    id: "american-heritage",
    name: "American Heritage",
    shortName: "AHD",
    baseUrl: h("ahdictionary.com", "/word/search.html"),
    queryParam: "q",
    accent: "#1b4965",
    entrySelector: "#results",
    removeSelectors: [".copyright", "hr", ".share", ".social", "[class*='share']"],
    quirks: {
      spaceEncoding: "-", // Canonical multi-word queries use hyphens (e.g., q=mix-up); q=mix+up misses
      apostropheEncoding: "'",
      known: ["Requires ASCII apostrophe (curly ’ fails)", "Uses PUA U+E01F for primary stress"],
      hypotheses: ["Verify open compounds like 'ice cream' -> q=ice-cream"],
    },
    statusRules: {
      notFoundText: "No word definition found",
    },
  },
  {
    id: "britannica",
    name: "Britannica",
    baseUrl: h("britannica.com", "/dictionary/"),
    noQuery: true,
    accent: "#005a87",
    entrySelector: ".entry_v2, #ld_entries_v2_all, .o_ld_entry, #ld_entries_v2_main",
    removeSelectors: [".ad-slot", ".share-buttons"],
    quirks: {
      spaceEncoding: "-",
      apostropheEncoding: "'",
      known: ["Normalizes curly ’ to '", "Misses 302-redirect to /dictionary/eb/spelling/WORD (404)"],
      hypotheses: ["Verify if hyphenated compounds always redirect to en-dash (%E2%80%93)"],
    },
    statusRules: {
      notFoundUrlIncludes: "/eb/spelling/",
    },
  },
  {
    id: "cambridge",
    name: "Cambridge",
    baseUrl: h("dictionary.cambridge.org", "/dictionary/english/"),
    noQuery: true,
    accent: "#1d3557",
    entrySelector: ".pr.entry-body__el, .di-body",
    removeSelectors: [".ad_contentslot", ".daccord", ".smartt"],
    quirks: {
      spaceEncoding: "-",
      apostropheEncoding: "'",
      known: ["Normalizes curly ’ to ' and redirects to hyphenated slug (o-clock)", "Misses 302-redirect silently to /dictionary/english/"],
      hypotheses: ["Check if /search/english/direct/?q= resolves closed compounds like 'mixup'"],
    },
    statusRules: {
      notFoundExactPath: "/dictionary/english/",
    },
  },
  {
    id: "chambers",
    name: "Chambers",
    baseUrl: h("chambers.co.uk", "/search/"),
    queryParams: { query: "", title: "21st" },
    accent: "#b5171e",
    entrySelector: "#fullsearchresults",
    removeSelectors: [".message"],
    quirks: {
      spaceEncoding: "+",
      apostropheEncoding: "'",
      rawPlus: true,
      known: ["Requires ASCII apostrophe (curly ’ fails)", "Encoding + as %2B breaks lookup"],
      hypotheses: ["Verify closed compound 'mixup' vs open 'mix up'"],
    },
    statusRules: {
      notFoundText: "no results",
    },
  },
  {
    id: "collins",
    name: "Collins",
    baseUrl: h("collinsdictionary.com", "/dictionary/english/"),
    noQuery: true,
    accent: "#c1121f",
    waitForSelector: ".res_cell_center_content",
    entrySelector: ".res_cell_center_content .he, .res_cell_center_content .cB",
    removeSelectors: [".mpuslot_b-container", ".social-share", ".video-container"],
    quirks: {
      spaceEncoding: "-",
      apostropheEncoding: "'",
      known: ["JS-rendered entry DOM; Cloudflare-protected in headless mode", "Case-folds HeLa -> hel"],
      hypotheses: ["Check apostrophe slug encoding (o'clock vs o-clock)"],
    },
    statusRules: {
      notFoundText: "Sorry, no results",
    },
  },
  {
    id: "longman",
    name: "Longman",
    baseUrl: h("ldoceonline.com", "/dictionary/"),
    noQuery: true,
    accent: "#003049",
    entrySelector: ".dictentry",
    removeSelectors: [".am-ad", ".responsive_hide_on_smartphone", ".topics_container", ".dictname"],
    quirks: {
      spaceEncoding: "-",
      apostropheEncoding: "-",
      known: ["Apostrophes in canonical slugs must be hyphens (o-clock, not o'clock)", "Plural /dictionary/coffees does not auto-lemmatize"],
      hypotheses: ["Check if /search/direct/?q= lemmatizes plurals and apostrophes automatically"],
    },
    statusRules: {
      notFoundUrlIncludes: "/spellcheck/",
    },
  },
  {
    id: "merriam-webster",
    name: "Merriam-Webster",
    shortName: "M-W",
    baseUrl: h("merriam-webster.com", "/dictionary/"),
    noQuery: true,
    accent: "#2b2d42",
    entrySelector: "#left-content .entry-word-section-container, #dictionary-entry-1",
    removeSelectors: [".abl", ".widget", ".learn-more-banner"],
    quirks: {
      spaceEncoding: "%20",
      apostropheEncoding: "'",
      known: ["301-redirects curly ’ to %27", "Specialist/fuzzy hits (e.g. HeLa medical) omit .redesign-container"],
      hypotheses: ["Check whether open compounds like 'mix up' stay %20 or redirect"],
    },
    statusRules: {
      complicatedMissingSelector: ".redesign-container",
    },
  },
  {
    id: "oed",
    name: "OED",
    baseUrl: h("oed.com", "/search/dictionary/"),
    queryParams: { scope: "Entries", q: "" },
    accent: "#002147",
    defaultMode: "full",
    entrySelector: "#maincontainer .simpleResultsLeft, .entry",
    removeSelectors: ["header", "footer", ".cookie-banner"],
    quirks: {
      spaceEncoding: "+",
      apostropheEncoding: "'",
      rawPlus: true,
      known: ["Normalizes curly ’ to '", "Unauthenticated lookups land on search preview (?tl=true)"],
      hypotheses: ["Inspect direct entry redirect when logged in"],
    },
    statusRules: {
      complicatedSelector: ".simpleResultsLeft",
    },
  },
  {
    id: "oxford-learners",
    name: "Oxford Learner's",
    baseUrl: h("oxfordlearnersdictionaries.com", "/search/english/"),
    queryParams: { q: "" },
    accent: "#004b87",
    entrySelector: "#entryContent",
    removeSelectors: [".responsive_display_on_smartphone", "#ox-header", "#ox-footer", ".see-more", ".dictlink"],
    quirks: {
      spaceEncoding: "+",
      apostropheEncoding: "'",
      known: ["Normalizes curly ’ to hyphenated canonical slug (o-clock)", "Appends _1/_2 homograph suffixes"],
      hypotheses: ["Check whether open compounds redirect cleanly to primary homograph"],
    },
    statusRules: {
      notFoundUrlIncludes: "/spellcheck/",
    },
  },
];

export function buildUrl(dict, rawWord) {
  let word = rawWord
    .trim()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\u2013/g, "-");
  const apos = dict.quirks?.apostropheEncoding;
  if (apos && apos !== "'") word = word.replace(/'/g, apos);

  const space = dict.quirks?.spaceEncoding;
  if (space && space !== "%20") word = word.replace(/\s+/g, space);

  const urlObj = new URL(dict.baseUrl);
  if (dict.noQuery) {
    urlObj.pathname = urlObj.pathname.endsWith("/")
      ? urlObj.pathname + encodeURIComponent(word)
      : `${urlObj.pathname}/${encodeURIComponent(word)}`;
  } else if (dict.queryParams) {
    const params = new URLSearchParams(dict.queryParams);
    for (const [k, v] of params.entries()) {
      if (v === "") params.set(k, word);
    }
    let search = params.toString();
    if (dict.quirks?.rawPlus) search = search.replace(/%2B/g, "+");
    urlObj.search = search;
  } else if (dict.queryParam) {
    urlObj.searchParams.set(dict.queryParam, word);
    if (dict.quirks?.rawPlus) urlObj.search = urlObj.search.replace(/%2B/g, "+");
  }
  return urlObj.toString();
}
