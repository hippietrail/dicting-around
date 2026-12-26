let dicts = [];
let currentWord = "";
let primaryDictId = "american-heritage";
let secondaryDictId = "oed";
let splitMode = localStorage.getItem("dicting-split") || "none"; // "none" | "audit" | "compare"
let devOpen = localStorage.getItem("dicting-dev") === "true";
const modes = {};
const lastData = {};

const readerCss = [
  "<style>",
  "body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Lucida Grande', 'Noto Sans', 'DejaVu Sans', sans-serif; line-height: 1.55; padding: 20px 28px; color: #1f2328; max-width: 820px; margin: 0 auto; }",
  ".pron, .ipa, [class*='pron'], [class*='phon'] { font-family: 'Gentium Plus', 'Charis SIL', 'Doulos SIL', 'Lucida Grande', 'Segoe UI', 'Noto Sans', 'DejaVu Sans', sans-serif; }",
  "img { max-width: 100%; height: auto; }",
  "a { color: #0969da; text-decoration: none; }",
  ".entry-divider { border: 0; border-top: 1px solid #d0d7de; margin: 24px 0; }",
  ".not-found { padding: 24px; background: #f6f8fa; border: 1px solid #d0d7de; border-radius: 6px; color: #57606a; }",
  "</style>",
].join("");

function updateModeBtn(btnId, mode) {
  const btn = document.getElementById(btnId);
  btn.textContent = mode === "full" ? "Full Page" : "Parsed";
  btn.classList.toggle("mode-full", mode === "full");
  btn.classList.toggle("mode-parsed", mode !== "full");
}

function renderFrame(pane, dictId, mode) {
  const data = lastData[dictId];
  if (!data || data.error) return;
  const frameEl = document.getElementById(`${pane}-frame`);
  frameEl.srcdoc = mode === "full" ? data.fullHtml : readerCss + data.parsedHtml;
}

function renderDevDrawer(dictId) {
  const drawer = document.getElementById("dev-drawer");
  const d = dicts.find((x) => x.id === dictId);
  if (!d) return;
  const data = lastData[dictId];
  const hops = (data?.redirects || [])
    .map((h, i) => `<div class="dev-hop">${i + 1}. [${h.status}] ${h.url}</div>`)
    .join("");
  const known = (d.quirks?.known || []).map((k) => `<div class="dev-quirk">• ${k}</div>`).join("");
  const hyps = (d.quirks?.hypotheses || []).map((h) => `<div class="dev-quirk">? ${h}</div>`).join("");
  const statusLine = data?.status ? `<div class="dev-quirk">Status: <strong>${data.status}</strong> (${data.statusReason || ""})</div>` : "";
  drawer.innerHTML = `<strong>${d.name}</strong> (space: <code>${d.quirks?.spaceEncoding || "raw"}</code>)${statusLine}${hops}${known}${hyps}`;
}

function applySplitLayout() {
  document.getElementById("split-audit-btn").classList.toggle("active-toggle", splitMode === "audit");
  document.getElementById("split-compare-btn").classList.toggle("active-toggle", splitMode === "compare");
  document.getElementById("pane-secondary").classList.toggle("hidden", splitMode === "none");
  document.getElementById("secondary-select").classList.toggle("hidden", splitMode === "audit");

  const d = dicts.find((x) => x.id === primaryDictId);
  const secTitleEl = document.getElementById("secondary-title");
  if (d) {
    secTitleEl.textContent = d.name;
    secTitleEl.className = `pane-title font-${d.id}${splitMode === "audit" ? "" : " hidden"}`;
  }
  if (splitMode === "audit") {
    updateModeBtn("primary-mode-btn", "parsed");
    updateModeBtn("secondary-mode-btn", "full");
  }
}

async function init() {
  document.getElementById("dev-drawer").classList.toggle("hidden", !devOpen);
  document.getElementById("dev-btn").classList.toggle("active-toggle", devOpen);
  document.body.classList.toggle("dev-active", devOpen);

  const res = await fetch(["", "api", "dictionaries"].join("/"));
  dicts = await res.json();

  const tabsEl = document.getElementById("tabs");
  const secSelect = document.getElementById("secondary-select");

  for (const d of dicts) {
    modes[d.id] = d.defaultMode || "parsed";
    const iconExt = d.id === "chambers" ? "png" : "ico";
    const iconSrc = ["", "favicons", `${d.id}.${iconExt}`].join("/");

    const btn = document.createElement("button");
    btn.className = "tab";
    btn.dataset.id = d.id;
    btn.style.setProperty("--tab-accent", d.accent);
    btn.innerHTML = `<img src="${iconSrc}" onerror="this.style.display='none'"><span class="tab-label font-${d.id}">${d.shortName || d.name}</span>`;
    btn.onclick = () => selectPrimary(d.id);
    tabsEl.appendChild(btn);

    const opt = document.createElement("option");
    opt.value = d.id;
    opt.textContent = d.name;
    secSelect.appendChild(opt);
  }

  secSelect.value = secondaryDictId;
  secSelect.onchange = () => {
    secondaryDictId = secSelect.value;
    updateModeBtn("secondary-mode-btn", modes[secondaryDictId]);
    if (currentWord) loadPane("secondary", secondaryDictId, currentWord);
  };

  updateModeBtn("secondary-mode-btn", modes[secondaryDictId]);
  applySplitLayout();
  selectPrimary(primaryDictId, false);
}

function selectPrimary(dictId, shouldLoad = true) {
  primaryDictId = dictId;
  for (const t of document.querySelectorAll(".tab")) {
    t.classList.toggle("active", t.dataset.id === dictId);
  }
  const d = dicts.find((x) => x.id === dictId);
  if (!d) return;
  const titleEl = document.getElementById("primary-title");
  titleEl.textContent = d.name;
  titleEl.className = `pane-title font-${d.id}`;

  applySplitLayout();
  updateModeBtn("primary-mode-btn", splitMode === "audit" ? "parsed" : modes[dictId]);
  renderDevDrawer(dictId);
  if (shouldLoad && currentWord) {
    loadPane("primary", dictId, currentWord, false, splitMode === "audit" ? "parsed" : null);
    if (splitMode === "audit") loadPane("secondary", dictId, currentWord, false, "full");
  }
}

async function loadPane(pane, dictId, word, refresh = false, forcedMode = null) {
  const mode = forcedMode || modes[dictId] || "parsed";
  const statusEl = document.getElementById(`${pane}-status`);
  const urlEl = document.getElementById(`${pane}-url`);
  const linkEl = document.getElementById(`${pane}-open-link`);
  const frameEl = document.getElementById(`${pane}-frame`);

  statusEl.textContent = "Loading...";
  statusEl.className = "status-pill";
  frameEl.srcdoc = `<body style="font-family:sans-serif;color:#666;padding:24px;">Looking up <strong>${word}</strong>...</body>`;

  const params = new URLSearchParams({ dict: dictId, word });
  if (refresh) params.set("refresh", "1");

  const endpoint = ["", "api", "lookup"].join("/");
  const res = await fetch(`${endpoint}?${params}`);
  const data = await res.json();
  lastData[dictId] = data;
  if (pane === "primary") renderDevDrawer(dictId);

  urlEl.textContent = data.url || "";
  linkEl.href = data.url || "#";

  if (data.error) {
    statusEl.textContent = "Error";
    statusEl.className = "status-pill err";
    frameEl.srcdoc = `<body style="font-family:sans-serif;color:#cf222e;padding:24px;">${data.error}</body>`;
    return;
  }

  const labels = { found: "Found", "not-found": "Not found", complicated: "Complicated" };
  const classes = { found: "ok", "not-found": "", complicated: "warn" };
  statusEl.textContent = `${labels[data.status] || "Loaded"}${data.cached ? " · cached" : ""}`;
  statusEl.className = `status-pill ${classes[data.status] || ""}`;
  renderFrame(pane, dictId, mode);
}

function runSearch() {
  const val = document.getElementById("word-input").value.trim();
  if (!val) return;
  currentWord = val;
  if (splitMode === "audit") {
    loadPane("primary", primaryDictId, currentWord, false, "parsed");
    loadPane("secondary", primaryDictId, currentWord, false, "full");
  } else {
    loadPane("primary", primaryDictId, currentWord);
    if (splitMode === "compare") loadPane("secondary", secondaryDictId, currentWord);
  }
}

function setSplitMode(next) {
  splitMode = splitMode === next ? "none" : next;
  localStorage.setItem("dicting-split", splitMode);
  applySplitLayout();
  if (splitMode === "audit" && currentWord) runSearch();
  else if (splitMode === "compare" && currentWord) loadPane("secondary", secondaryDictId, currentWord);
}

document.getElementById("search-btn").onclick = runSearch;
document.getElementById("word-input").addEventListener("keydown", (e) => { if (e.key === "Enter") runSearch(); });
document.getElementById("dev-btn").onclick = () => {
  devOpen = !devOpen;
  localStorage.setItem("dicting-dev", String(devOpen));
  document.getElementById("dev-drawer").classList.toggle("hidden", !devOpen);
  document.getElementById("dev-btn").classList.toggle("active-toggle", devOpen);
  document.body.classList.toggle("dev-active", devOpen);
};
document.getElementById("split-audit-btn").onclick = () => setSplitMode("audit");
document.getElementById("split-compare-btn").onclick = () => setSplitMode("compare");
document.getElementById("primary-mode-btn").onclick = () => {
  modes[primaryDictId] = modes[primaryDictId] === "parsed" ? "full" : "parsed";
  updateModeBtn("primary-mode-btn", modes[primaryDictId]);
  renderFrame("primary", primaryDictId, modes[primaryDictId]);
};
document.getElementById("secondary-mode-btn").onclick = () => {
  modes[secondaryDictId] = modes[secondaryDictId] === "parsed" ? "full" : "parsed";
  updateModeBtn("secondary-mode-btn", modes[secondaryDictId]);
  renderFrame("secondary", secondaryDictId, modes[secondaryDictId]);
};
document.getElementById("primary-refresh-btn").onclick = () => {
  if (currentWord) loadPane("primary", primaryDictId, currentWord, true);
};

window.addEventListener("keydown", (e) => {
  if (e.altKey && e.key >= "1" && e.key <= "9") {
    const idx = Number(e.key) - 1;
    if (dicts[idx]) { e.preventDefault(); selectPrimary(dicts[idx].id); }
  }
});

init();
