/* ============================================================
   PinkyM3U — M3U Link Extractor & Playlist Builder
   by MikePinku (pinkythegawd) · github.com/pinkythegawd
   100% client-side. No data ever leaves your browser.
   ============================================================ */
"use strict";

/* ---------- Elements ---------- */
const $ = (id) => document.getElementById(id);
const urlFields = $("urlFields"), pasteFields = $("pasteFields");
const statusBox = $("status"), statusMsg = $("statusMsg");
const results = $("results");

/* ---------- Mode tabs ---------- */
function setMode(mode) {
  document.querySelectorAll(".mode-tabs button").forEach(b => b.classList.remove("active"));
  $(`tab-${mode}`).classList.add("active");
  urlFields.style.display = mode === "url" ? "grid" : "none";
  pasteFields.style.display = mode === "paste" ? "block" : "none";
}
$("tab-url").addEventListener("click", () => setMode("url"));
$("tab-paste").addEventListener("click", () => setMode("paste"));
$("addUrl").addEventListener("click", () => {
  const rows = urlFields.querySelectorAll(".url-row");
  if (rows.length >= 5) return toast("Max 5 URLs per extraction");
  urlFields.appendChild(rows[0].cloneNode(true));
  const last = urlFields.lastElementChild;
  last.querySelector("input").value = "";
});

/* ---------- Status helpers ---------- */
function showStatus(type, msg, loading = false) {
  statusBox.className = `status show ${type}`;
  statusMsg.textContent = msg;
  $("statusSpinner").style.display = loading ? "block" : "none";
}
function hideStatus() { statusBox.className = "status"; }

/* ---------- Toast ---------- */
let toastTimer;
function toast(msg) {
  const t = $("toast");
  $("toastMsg").textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
}

/* ---------- CORS proxies (tried in order) ---------- */
const PROXIES = [
  (u) => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}`,
  (u) => `https://corsproxy.io/?url=${encodeURIComponent(u)}`,
  (u) => `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(u)}`,
];

async function fetchText(url) {
  for (const wrap of PROXIES) {
    try {
      const ctrl = new AbortController();
      const kill = setTimeout(() => ctrl.abort(), 25000);
      const res = await fetch(wrap(url), { signal: ctrl.signal });
      clearTimeout(kill);
      if (!res.ok) continue;
      const text = await res.text();
      if (text && text.trim().length > 0) return text;
    } catch (_) { /* try next proxy */ }
  }
  throw new Error("All fetch methods failed — the host may be blocking proxies or is offline.");
}

/* ============================================================
   M3U PARSER
   ============================================================ */
function parseM3U(raw) {
  const lines = raw.split(/\r?\n/);
  const entries = [];
  let cur = null;

  for (let line of lines) {
    line = line.trim();
    if (!line) continue;

    if (line.toUpperCase().startsWith("#EXTINF")) {
      const attrStr = line.slice(line.indexOf(":") + 1);
      const commaIdx = lastAttrSafeComma(attrStr);
      const attrPart = commaIdx > -1 ? attrStr.slice(0, commaIdx) : attrStr;
      const name = commaIdx > -1 ? attrStr.slice(commaIdx + 1).trim() : "";

      const attrs = {};
      const re = /([A-Za-z0-9_-]+)="([^"]*)"/g;
      let m;
      while ((m = re.exec(attrPart)) !== null) attrs[m[1].toLowerCase()] = m[2];

      cur = {
        name: name || attrs["tvg-name"] || "Unknown",
        logo: attrs["tvg-logo"] || attrs["logo"] || "",
        group: attrs["group-title"] || attrs["group"] || "",
        attrs,
        extras: [],   // #EXTVLCOPT etc.
        url: "",
      };
    } else if (line.startsWith("#")) {
      if (line.toUpperCase().startsWith("#EXTM3U")) continue;
      if (cur) cur.extras.push(line);
    } else if (!line.startsWith("#")) {
      if (cur) {
        cur.url = line;
        cur.cat = classify(cur);
        entries.push(cur);
        cur = null;
      }
    }
  }
  return entries;
}

/* find the comma that separates attrs from display name (outside quotes) */
function lastAttrSafeComma(s) {
  let inQ = false;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '"') inQ = !inQ;
    else if (s[i] === "," && !inQ) return i;
  }
  return -1;
}

/* ============================================================
   CATEGORY CLASSIFIER — Live TV / Movies / TV Shows
   ============================================================ */
const RX = {
  movieGroup: /(movie|movies|film|films|cinema|vod[-_ ]?movie|4k[-_ ]?movie)/i,
  seriesGroup: /(series|serie|tv[-_ ]?show|shows|season|anime|tv[-_ ]?pack|box[-_ ]?set)/i,
  liveGroup: /(live|channel|tv$|24\/7|news|sports|sport|usa|uk|canada|international|music|kids|entertainment|documentary|religious|adult|radio)/i,
  movieName: /[\.\s\(](19\d{2}|20\d{2})[\.\s\)]/,      // "Movie Name (2021)" or "Movie.2021."
  seriesName: /\b(s\d{1,2}[\s._-]?e\d{1,2})\b|\bS\d{1,2}\b|\bE\d{1,3}\b|\bEP\.?\d+\b/i,
  movieUrl: /\/movie[s]?\//i,
  seriesUrl: /\/series\//i,
};

function classify(entry) {
  const g = (entry.group || "");
  const n = entry.name || "";
  const u = (entry.url || "").toLowerCase();

  if (RX.movieUrl.test(u)) return "movie";
  if (RX.seriesUrl.test(u)) return "series";

  if (RX.movieGroup.test(g)) return "movie";
  if (RX.seriesGroup.test(g)) return "series";

  if (RX.seriesName.test(n)) return "series";
  if (RX.movieName.test(n) && !RX.liveGroup.test(g)) return "movie";

  if (RX.liveGroup.test(g) || g === "") return "live";
  // fallback: short names are usually live channels
  return n.length <= 45 ? "live" : "movie";
}

/* ============================================================
   M3U BUILDER
   ============================================================ */
function buildM3U(entries) {
  const out = ["#EXTM3U"];
  for (const e of entries) {
    const attrs = [];
    if (e.logo) attrs.push(`tvg-logo="${e.logo}"`);
    if (e.group) attrs.push(`group-title="${e.group}"`);
    const a = e.attrs || {};
    if (a["tvg-id"]) attrs.push(`tvg-id="${a["tvg-id"]}"`);
    if (a["tvg-name"]) attrs.push(`tvg-name="${a["tvg-name"]}"`);
    if (a["tvg-shift"]) attrs.push(`tvg-shift="${a["tvg-shift"]}"`);
    if (a["catchup"] && a["catchup"] !== "default") attrs.push(`catchup="${a["catchup"]}"`);
    if (a["catchup-source"]) attrs.push(`catchup-source="${a["catchup-source"]}"`);
    out.push(`#EXTINF:-1${attrs.length ? " " + attrs.join(" ") : ""},${e.name}`);
    for (const ex of e.extras) out.push(ex);
    out.push(e.url);
  }
  return out.join("\n") + "\n";
}

/* ============================================================
   EXTRACT
   ============================================================ */
let ALL = [];

$("extractBtn").addEventListener("click", async () => {
  const isUrl = $("tab-url").classList.contains("active");
  let raw = "";

  if (isUrl) {
    const urls = [...urlFields.querySelectorAll("input")]
      .map(i => i.value.trim()).filter(Boolean);
    if (!urls.length) return showStatus("err", "⚠ Paste at least one M3U link first.");
    showStatus("load", `Fetching playlist${urls.length > 1 ? `s (${urls.length})` : ""}…`, true);
    try {
      const parts = await Promise.all(urls.map(u => fetchText(u)));
      raw = parts.join("\n");
    } catch (e) {
      return showStatus("err", `❌ ${e.message} Tip: open the link in a browser and paste the text in the “Paste M3U” tab instead.`);
    }
  } else {
    raw = $("pasteArea").value.trim();
    if (!raw) return showStatus("err", "⚠ Paste your M3U playlist text first.");
  }

  showStatus("load", "Parsing entries…", true);
  try {
    ALL = parseM3U(raw);
  } catch (e) {
    return showStatus("err", `❌ Could not parse this playlist: ${e.message}`);
  }

  if (!ALL.length) return showStatus("err", "❌ No playable entries found. Make sure the content starts with #EXTM3U and contains #EXTINF lines.");

  hideStatus();
  renderResults();
  $("extractor").scrollIntoView({ behavior: "smooth", block: "start" });
  toast(`Extracted ${ALL.length} entries successfully!`);
});

$("demoBtn").addEventListener("click", () => {
  setMode("paste");
  $("pasteArea").value = DEMO_M3U.trim();
  showStatus("ok", "Demo playlist loaded — press “Extract Now” to test the extractor.");
});

/* ============================================================
   RENDER RESULTS
   ============================================================ */
let filter = "all", query = "";

function renderResults() {
  results.classList.add("show");
  $("resTotal").textContent = fmt(ALL.length);
  $("resLive").textContent = fmt(ALL.filter(e => e.cat === "live").length);
  $("resMovie").textContent = fmt(ALL.filter(e => e.cat === "movie").length);
  $("resSeries").textContent = fmt(ALL.filter(e => e.cat === "series").length);
  $("resGroups").textContent = fmt(new Set(ALL.map(e => e.group).filter(Boolean)).size);
  renderList();
}

const fmt = (n) => n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, "") + "k" : String(n);

function renderList() {
  const list = $("entryList");
  let items = ALL;
  if (filter !== "all") items = items.filter(e => e.cat === filter);
  if (query) {
    const q = query.toLowerCase();
    items = items.filter(e => e.name.toLowerCase().includes(q) || (e.group || "").toLowerCase().includes(q));
  }
  const shown = items.slice(0, 400);
  const CATCOLOR = { live: "#34d399", movie: "#ff4fd8", series: "#22d3ee" };

  list.innerHTML = shown.map(e => {
    const initials = esc(e.name.slice(0, 2).toUpperCase());
    const logo = e.logo
      ? `<img class="logo" loading="lazy" src="${esc(e.logo)}" alt="" onerror="this.outerHTML='<div class=&quot;logo-fallback&quot; style=&quot;background:${CATCOLOR[e.cat]}33&quot;>${initials}</div>'">`
      : `<div class="logo-fallback" style="background:${CATCOLOR[e.cat]}33">${initials}</div>`;
    return `<div class="entry">
      ${logo}
      <div class="meta"><b>${esc(e.name)}</b><span>${esc(e.url)}</span></div>
      <span class="cat ${e.cat}">${e.cat === "live" ? "Live TV" : e.cat}</span>
      <button class="copy-btn" title="Copy stream URL" onclick="copyUrl('${esc(e.url)}')">${ICON_COPY}</button>
    </div>`;
  }).join("") + (items.length > 400
    ? `<div class="list-note">Showing first 400 of ${fmt(items.length)} filtered entries — the full list is included in the download.</div>`
    : "");
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const ICON_COPY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>';

window.copyUrl = (u) => {
  navigator.clipboard.writeText(u).then(() => toast("Stream URL copied!"));
};

$("filterInput").addEventListener("input", (e) => { query = e.target.value; renderList(); });
document.querySelectorAll(".chip[data-cat]").forEach(c =>
  c.addEventListener("click", () => {
    document.querySelectorAll(".chip[data-cat]").forEach(x => x.classList.remove("active"));
    c.classList.add("active");
    filter = c.dataset.cat;
    renderList();
  }));

$("dedupe").addEventListener("change", renderList);
$("sort").addEventListener("change", renderList);

function processed() {
  let items = [...ALL];
  if ($("dedupe").checked) {
    const seen = new Set();
    items = items.filter(e => {
      const k = e.url;
      if (seen.has(k)) return false;
      seen.add(k); return true;
    });
  }
  if ($("sort").checked) {
    items.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  }
  return items;
}

/* ============================================================
   DOWNLOADS
   ============================================================ */
function download(text, filename) {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

$("dlAll").addEventListener("click", () => {
  download(buildM3U(processed()), "pinkym3u-full-playlist.m3u");
  toast("Full playlist downloaded!");
});
$("dlLive").addEventListener("click", () => {
  download(buildM3U(processed().filter(e => e.cat === "live")), "pinkym3u-live-tv.m3u");
});
$("dlMovie").addEventListener("click", () => {
  download(buildM3U(processed().filter(e => e.cat === "movie")), "pinkym3u-movies.m3u");
});
$("dlSeries").addEventListener("click", () => {
  download(buildM3U(processed().filter(e => e.cat === "series")), "pinkym3u-tv-shows.m3u");
});
$("copyAll").addEventListener("click", () => {
  navigator.clipboard.writeText(buildM3U(processed())).then(() => toast("Playlist copied to clipboard!"));
});

/* ============================================================
   GITHUB PROFILE CARD (live from GitHub API)
   ============================================================ */
(async () => {
  try {
    const res = await fetch("https://api.github.com/users/pinkythegawd");
    if (!res.ok) throw 0;
    const u = await res.json();
    $("ghAvatarImg").src = u.avatar_url;
    $("ghName").textContent = u.name || "MikePinku";
    $("ghLogin").textContent = "@" + u.login;
    $("ghBio").textContent = u.bio || "Builder of cool things — PinkyM3U, tools & experiments.";
    $("ghRepos").textContent = u.public_repos ?? "—";
    $("ghFollowers").textContent = u.followers ?? "—";
    $("ghFollowing").textContent = u.following ?? "—";
    $("ghCard").classList.remove("gh-loading");
  } catch (_) {
    $("ghName").textContent = "MikePinku";
    $("ghLogin").textContent = "@pinkythegawd";
    $("ghBio").textContent = "Creator of PinkyM3U — extracting playlists, one link at a time.";
  }
})();

/* ============================================================
   MOBILE MENU (hamburger)
   ============================================================ */
(function mobileMenu() {
  const btn = $("menuBtn"), menu = $("mobileMenu");
  if (!btn || !menu) return;
  const setOpen = (open) => {
    menu.classList.toggle("open", open);
    btn.classList.toggle("open", open);
    btn.setAttribute("aria-expanded", String(open));
    btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  };
  btn.addEventListener("click", (e) => { e.stopPropagation(); setOpen(!menu.classList.contains("open")); });
  menu.querySelectorAll("a").forEach(a => a.addEventListener("click", () => setOpen(false)));
  document.addEventListener("click", (e) => {
    if (menu.classList.contains("open") && !menu.contains(e.target) && e.target !== btn) setOpen(false);
  });
  window.addEventListener("resize", () => { if (window.innerWidth > 820) setOpen(false); });
})();

/* ============================================================
   HERO TYPEWRITER — types the headline as soon as the page loads
   ============================================================ */
(function typeHero() {
  const target = $("typeTarget"), caret = $("caret");
  if (!target || !caret) return;
  const text = target.textContent;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { caret.classList.add("done"); return; }
  target.textContent = "";
  caret.style.visibility = "visible";
  let i = 0;
  const step = () => {
    // Computer-typing feel: variable speed, slight pause on spaces
    const ch = text[i] || "";
    target.textContent += ch;
    i++;
    if (i < text.length) {
      const pause = ch === " " ? 220 : 0;
      setTimeout(step, pause + 95 + Math.random() * 105);
    } else {
      // Let the caret blink for a moment, then fade it out
      setTimeout(() => caret.classList.add("done"), 1600);
    }
  };
  setTimeout(step, 550);
})();

/* ============================================================
   HERO MOCKUP — clicking a download icon demos the download popup
   ============================================================ */
const MOCK_FILES = ["pinkym3u-live-tv.m3u", "pinkym3u-movies.m3u", "pinkym3u-tv-shows.m3u", "pinkym3u-full-playlist.m3u"];
let popupTimer;
function showDownloadPopup(file) {
  const p = $("dlPopup");
  if (file) $("dlpFile").textContent = file;
  p.classList.add("show");
  clearTimeout(popupTimer);
  popupTimer = setTimeout(() => p.classList.remove("show"), 3400);
}
document.querySelectorAll(".mock-row .dl").forEach((el, i) => {
  el.setAttribute("role", "button");
  el.setAttribute("tabindex", "0");
  el.setAttribute("aria-label", "Demo: download " + MOCK_FILES[i]);
  el.addEventListener("click", () => showDownloadPopup(MOCK_FILES[i]));
  el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); showDownloadPopup(MOCK_FILES[i]); } });
});

/* ============================================================
   GITHUB CARD — animated starry sky (blue & black night sky)
   ============================================================ */
(function starrySky() {
  const holder = $("ghStars");
  if (!holder) return;
  const n = 75;
  for (let i = 0; i < n; i++) {
    const s = document.createElement("i");
    s.className = "star";
    const big = Math.random() < 0.1;
    const size = big ? 3 : (Math.random() * 1.6 + 0.8).toFixed(2);
    s.style.cssText =
      `left:${(Math.random() * 100).toFixed(2)}%;top:${(Math.random() * 100).toFixed(2)}%;` +
      `width:${size}px;height:${size}px;` +
      `animation-duration:${(1.5 + Math.random() * 3.5).toFixed(2)}s;` +
      `animation-delay:${(Math.random() * 4).toFixed(2)}s;`;
    holder.appendChild(s);
  }
})();

/* ============================================================
   Demo playlist (sample data for trying the tool)
   ============================================================ */
const DEMO_M3U = `#EXTM3U
#EXTINF:-1 tvg-id="ESPN.USA" tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/5/50/ESPN_logo.svg/240px-ESPN_logo.svg.png" group-title="Sports|USA",ESPN USA
http://demo.pinkym3u.local/live/espn.m3u8
#EXTINF:-1 tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/b/b5/CNN.ico/240px-CNN.ico.png" group-title="News|USA",CNN News Live
http://demo.pinkym3u.local/live/cnn.m3u8
#EXTINF:-1 tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/f/f6/BBC_World_News_2011.svg/240px-BBC_World_News_2011.svg.png" group-title="News|UK",BBC World News
http://demo.pinkym3u.local/live/bbcworld.m3u8
#EXTINF:-1 tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/e/e1/Disney_Channel_logo.svg/240px-Disney_Channel_logo.svg.png" group-title="Kids|International",Disney Channel HD
http://demo.pinkym3u.local/live/disney.m3u8
#EXTINF:-1 tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/Nat_Geo_HD.png/240px-Nat_Geo_HD.png" group-title="Documentary|USA",National Geographic HD
http://demo.pinkym3u.local/live/natgeo.m3u8
#EXTINF:-1 tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/1/1b/MTV_2021_logo.svg/240px-MTV_2021_logo.svg.png" group-title="Music|International",MTV Hits
http://demo.pinkym3u.local/live/mtv.m3u8
#EXTINF:-1 group-title="Movies|Hollywood",The Big Leap (2021)
http://demo.pinkym3u.local/movie/the-big-leap-2021.mp4
#EXTINF:-1 group-title="Movies|Hollywood",Midnight Runner (2019)
http://demo.pinkym3u.local/movie/midnight-runner-2019.mp4
#EXTINF:-1 group-title="Movies|Sci-Fi",Star Voyager 4 (2023)
http://demo.pinkym3u.local/movie/star-voyager-4-2023.mp4
#EXTINF:-1 group-title="Movies|Action",Steel Fury (2020)
http://demo.pinkym3u.local/movie/steel-fury-2020.mp4
#EXTINF:-1 group-title="TV Shows|Drama",North Shore S01E01 - Pilot
http://demo.pinkym3u.local/series/north-shore/s01e01.mp4
#EXTINF:-1 group-title="TV Shows|Drama",North Shore S01E02 - The Tide
http://demo.pinkym3u.local/series/north-shore/s01e02.mp4
#EXTINF:-1 group-title="TV Shows|Comedy",Grumpy Olds S02E05
http://demo.pinkym3u.local/series/grumpy-olds/s02e05.mp4
#EXTINF:-1 group-title="Anime|Subbed",Sakura Blade S01E12
http://demo.pinkym3u.local/series/sakura-blade/s01e12.mp4
`;
