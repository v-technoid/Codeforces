// Profile Studio: one place to build an animated GitHub profile README.
// Sections can be turned on, edited and reordered; the preview is drawn with the
// same code as the live cards, and the README is built from the same links.
import { getCard } from "./lib/cards/index.js";
import { defaultParams } from "./lib/cards/params.js";
import { renderPlatformCard } from "./lib/cards/platform.js";
import { streaksOf } from "./lib/cards/streak.js";
import { DEFAULT_SITES, siteInfo } from "./lib/contests.js";
import { fromCodeforces } from "./lib/platforms/codeforces.js";
import { getPlatform, PLATFORMS, supportedCards, tierFor } from "./lib/platforms/index.js";
import { SITE_NAME } from "./lib/site.js";
import { themes, themeList } from "./lib/themes.js";
import { BLOG_MARKERS, blogWorkflow, FEED_SOURCES, rssFor } from "./lib/feeds.js";
import { brightnessGrid, gridToLines, parseInfo, PRESETS, RAMPS, renderPortraitSvg, rowsFor } from "./lib/ascii.js";
import {
  $,
  BROWSER_TZ,
  cleanHandle,
  copyText,
  dataFor,
  esc,
  fetchProfile,
  fetchStats,
  handleOrPlaceholder,
  isCodeforces,
  loadMulti,
  loadUpcoming,
  ORIGIN,
  platformStats,
  shown,
  state,
  subscribe,
  toDataUri,
} from "./ui/core.js";
import { cardAlt, cardLink, cardUrls, imageHtml } from "./ui/snippets.js";
import { setupChrome } from "./ui/header.js";
import { setupTheme } from "./ui/theme.js";

/* ---------- What can be on the page ---------- */

const SECTIONS = [
  { id: "banner", label: "Header banner", on: true },
  { id: "terminal", label: "Terminal intro", on: true },
  { id: "portrait", label: "ASCII portrait", on: true },
  { id: "typing", label: "Typing intro", on: false },
  { id: "socials", label: "Connect with me", on: false },
  { id: "cards", label: "Coding stats cards", on: true },
  { id: "snake", label: "Submission snake", on: true },
  { id: "year", label: "Year in code", on: true },
  { id: "skyline", label: "3D skyline", on: false },
  { id: "combined", label: "All my platforms", on: false },
  { id: "stack", label: "Tech stack", on: false },
  { id: "articles", label: "Latest articles", on: false },
  { id: "upcoming", label: "Upcoming contests", on: false },
  { id: "footer", label: "Footer wave", on: true },
];

const STAT_CARDS = [
  { type: "stats", label: "Profile", on: true },
  { type: "rating", label: "Rating graph", on: true },
  { type: "streak", label: "Streak", on: true },
  { type: "trophies", label: "Achievements", on: true },
  { type: "solved", label: "Problems solved", on: false },
  { type: "heatmap", label: "Heatmap", on: false },
  { type: "contests", label: "Recent contests", on: false },
];

const LINKS = [
  { site: "linkedin", label: "LinkedIn", placeholder: "Profile link or username", url: (v) => (isUrl(v) ? v : `https://www.linkedin.com/in/${v}`) },
  { site: "x", label: "X", placeholder: "Username", url: (v) => (isUrl(v) ? v : `https://x.com/${v.replace(/^@/, "")}`) },
  { site: "email", label: "Email", placeholder: "you@example.com", url: (v) => `mailto:${v}` },
  { site: "website", label: "Website", placeholder: "yoursite.com", url: (v) => (isUrl(v) ? v : `https://${v}`) },
  { site: "youtube", label: "YouTube", placeholder: "Channel link or @handle", url: (v) => (isUrl(v) ? v : `https://www.youtube.com/@${v.replace(/^@/, "")}`) },
];
const isUrl = (v) => /^https?:\/\//i.test(v);
const GITHUB_USER = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;

/* ---------- Studio state ---------- */

const st = {
  order: SECTIONS.map((s) => s.id),
  on: Object.fromEntries(SECTIONS.map((s) => [s.id, s.on])),
  open: "portrait",
  theme: "light",
  darkTheme: "dark",
  auto: true,
  scheme: document.documentElement.dataset.theme === "dark" ? "dark" : "light",
  tab: "preview",
  github: "",
  banner: { title: null, subtitle: null, shape: "wave", from: "5a45f0", to: "c04cf5" },
  terminal: { user: null, cmds: null },
  typing: null,
  links: Object.fromEntries(LINKS.map((l) => [l.site, ""])),
  cards: Object.fromEntries(STAT_CARDS.map((c) => [c.type, c.on])),
  pairs: true,
  combined: { codeforces: "", leetcode: "", atcoder: "", codechef: "" },
  stack: defaultParams(getCard("stack")).items,
  articles: { source: "devto", user: "", links: true },
  sites: [...DEFAULT_SITES],
  footer: "Thanks for stopping by",
  portrait: {
    source: "preset", // "photo", "preset" or "text"
    preset: "terminal",
    text: "",
    image: null,
    fileName: "",
    cols: 58,
    contrast: 1.25,
    brightness: 0,
    invert: false,
    removeBg: true,
    ramp: "classic",
    grid: null,
    title: null,
    info: null,
  },
};

const githubUser = () => (GITHUB_USER.test(st.github) ? st.github : "");
const loaded = () => (isCodeforces() ? !!state.stats : !!state.pstats);

/** The current profile in the shared shape, whichever platform it's from. */
function profile() {
  if (isCodeforces()) {
    const s = shown();
    return { ...fromCodeforces(s), platform: "codeforces", activity: s.activity };
  }
  return { platform: state.platform, ...platformStats() };
}

const displayName = () => githubUser() || profile().handle || "you";

/* ---------- Defaults that follow your stats until you edit them ---------- */

function defaultBanner() {
  const p = profile();
  return { title: `Hi, I'm ${loaded() ? p.handle : "YOUR NAME"}`, subtitle: "Competitive programmer and problem solver" };
}

function ratingText(p) {
  const platform = getPlatform(p.platform);
  if (p.rating === undefined) return null;
  const tier = tierFor(platform, p.rating)?.name;
  return `${p.rating}${tier ? ` (${tier})` : ""}${p.maxRating && p.maxRating !== p.rating ? `, max ${p.maxRating}` : ""}`;
}

function defaultCmds() {
  const p = profile();
  const platform = getPlatform(p.platform);
  const out = [`whoami|${displayName()}, competitive programmer`];
  const r = ratingText(p);
  if (r) out.push(`./rating --${platform.id}|${platform.name} ${r}`);
  if (p.solved !== undefined) out.push(`ls solved/ | wc -l|${p.solved}`);
  out.push("cat goals.txt|Solve a problem every day, climb one rank this year");
  return out;
}

const terminalUser = () => st.terminal.user ?? (displayName().toLowerCase().replace(/[^\w.-]/g, "").slice(0, 16) || "you");
const terminalCmds = () => st.terminal.cmds ?? defaultCmds();
const typingLines = () => st.typing ?? [`Hi, I'm ${loaded() ? profile().handle : "a competitive programmer"}`, "Turning coffee into accepted solutions", "Always learning something new"];

function defaultInfo() {
  const p = profile();
  const platform = getPlatform(p.platform);
  const lines = ["OS: Competitive Programmer", `Main platform: ${platform.name}`];
  if (p.rating !== undefined) {
    const tier = tierFor(platform, p.rating)?.name;
    lines.push(`Rating: ${p.rating}${p.maxRating && p.maxRating !== p.rating ? ` (max ${p.maxRating})` : ""}`);
    if (tier) lines.push(`Rank: ${tier}`);
  }
  if (p.solved !== undefined) lines.push(`Solved: ${p.solved} problems`);
  if (p.contests) lines.push(`Contests: ${p.contests}`);
  if (p.activity) {
    const s = streaksOf(p.activity);
    lines.push(`Longest streak: ${s.longest.length} days`);
    lines.push(`Active days: ${s.activeDays} this year`);
  }
  lines.push("Languages: C++, Python");
  const gh = githubUser();
  const contact = [];
  if (gh) contact.push(`GitHub: ${gh}`);
  if (st.links.email.trim()) contact.push(`Email: ${st.links.email.trim()}`);
  if (st.links.linkedin.trim()) contact.push(`LinkedIn: ${st.links.linkedin.trim().replace(/^https?:\/\/(www\.)?linkedin\.com\/in\//, "")}`);
  if (contact.length) lines.push("", "# Contact", ...contact);
  return lines.join("\n");
}
const portraitTitle = () => st.portrait.title ?? `${displayName()}@coder`;
const portraitInfo = () => st.portrait.info ?? defaultInfo();

/* ---------- Portrait ---------- */

function portraitLines(scheme) {
  const P = st.portrait;
  if (P.source === "photo" && P.grid) return gridToLines(P.grid, { ramp: RAMPS[P.ramp], dark: scheme === "dark", invert: P.invert });
  if (P.source === "text" && P.text.trim()) return P.text.replace(/\t/g, "  ").split(/\r?\n/).slice(0, 80).map((l) => l.slice(0, 120));
  return PRESETS[P.preset] ?? PRESETS.terminal;
}

const portraitSvg = (scheme) =>
  renderPortraitSvg({ lines: portraitLines(scheme), title: portraitTitle(), info: parseInfo(portraitInfo()), scheme, animate: true });

/** Rebuilds the brightness grid from the photo at the chosen size and settings. */
function updateGrid() {
  const P = st.portrait;
  if (!P.image) return;
  const w = P.image.naturalWidth || P.image.width;
  const h = P.image.naturalHeight || P.image.height;
  const rows = rowsFor(w, h, P.cols);
  const canvas = document.createElement("canvas");
  canvas.width = P.cols;
  canvas.height = rows;
  const g = canvas.getContext("2d", { willReadFrequently: true });
  g.imageSmoothingQuality = "high";
  g.drawImage(P.image, 0, 0, P.cols, rows);
  P.grid = brightnessGrid(g.getImageData(0, 0, P.cols, rows), { contrast: P.contrast, brightness: P.brightness, removeBg: P.removeBg });
}

function loadPhoto(file) {
  if (!file || !file.type.startsWith("image/")) return;
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    st.portrait.image = img;
    st.portrait.fileName = file.name;
    st.portrait.source = "photo";
    updateGrid();
    syncPortraitControls();
    render();
  };
  img.src = url;
}

function download(name, text, type = "image/svg+xml") {
  const blob = new Blob([text], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 500);
}

/* ---------- Building the page: blocks shared by the preview and the README ---------- */

function cardItem(type, extra = {}) {
  const params = { ...defaultParams(getCard(type)), ...extra };
  if (type === "upcoming") params.tz = BROWSER_TZ;
  return { type, params };
}

function buildBlocks() {
  const blocks = [];
  const platform = getPlatform(state.platform);
  const allowed = new Set(supportedCards(platform));
  for (const id of st.order) {
    if (!st.on[id]) continue;
    switch (id) {
      case "banner": {
        const d = defaultBanner();
        blocks.push({ kind: "wide", item: cardItem("banner", { title: st.banner.title ?? d.title, subtitle: st.banner.subtitle ?? d.subtitle, shape: st.banner.shape, from: st.banner.from, to: st.banner.to }) });
        break;
      }
      case "terminal":
        blocks.push({ kind: "center", items: [cardItem("terminal", { user: terminalUser(), cmds: terminalCmds() })] });
        break;
      case "portrait":
        blocks.push({ kind: "portrait" });
        break;
      case "typing":
        blocks.push({ kind: "center", items: [cardItem("typing", { lines: typingLines() })] });
        break;
      case "socials": {
        const gh = githubUser();
        const items = LINKS.filter((l) => st.links[l.site].trim()).map((l) => ({ ...cardItem("social", { site: l.site, label: "" }), href: l.url(st.links[l.site].trim()) }));
        if (gh) items.unshift({ ...cardItem("social", { site: "github", label: "" }), href: `https://github.com/${gh}` });
        if (items.length) blocks.push({ kind: "h2", text: "Connect with me" }, { kind: "links", items });
        break;
      }
      case "cards": {
        const items = STAT_CARDS.filter((c) => st.cards[c.type] && allowed.has(c.type)).map((c) => cardItem(c.type));
        if (!items.length) break;
        blocks.push({ kind: "h2", text: `${platform.name} stats` });
        const per = st.pairs ? 2 : 1;
        for (let i = 0; i < items.length; i += per) blocks.push({ kind: "row", items: items.slice(i, i + per) });
        break;
      }
      case "snake":
        if (allowed.has("snake")) blocks.push({ kind: "wide", item: cardItem("snake") });
        break;
      case "skyline":
        if (allowed.has("skyline")) blocks.push({ kind: "wide", item: cardItem("skyline") });
        break;
      case "year":
        if (allowed.has("year")) blocks.push({ kind: "wide", item: cardItem("year") });
        break;
      case "combined": {
        const handles = Object.fromEntries(Object.entries(st.combined).filter(([, h]) => h.trim()));
        if (Object.keys(handles).length) blocks.push({ kind: "h2", text: "All my platforms" }, { kind: "row", items: [cardItem("combined", { ...handles, title: "" })] });
        break;
      }
      case "stack":
        blocks.push({ kind: "h2", text: "Tech stack" }, { kind: "row", items: [cardItem("stack", { items: st.stack })] });
        break;
      case "articles": {
        const user = st.articles.user.trim();
        blocks.push({ kind: "h2", text: "Latest articles" }, { kind: "row", items: [cardItem("articles", { source: st.articles.source, user: user || "you", count: 5, title: "Latest articles" })] });
        if (st.articles.links && user) blocks.push({ kind: "raw", text: BLOG_MARKERS, note: "Your latest posts appear here as links once the GitHub Action runs." });
        break;
      }
      case "upcoming":
        blocks.push({ kind: "h2", text: "Upcoming contests" }, { kind: "row", items: [cardItem("upcoming", { sites: st.sites.length ? st.sites : DEFAULT_SITES })] });
        break;
      case "footer":
        blocks.push({ kind: "wide", item: cardItem("banner", { title: "", subtitle: st.footer, shape: "wave", footer: true, height: 130, from: st.banner.from, to: st.banner.to }) });
        break;
    }
  }
  return blocks;
}

/* ---------- README ---------- */

function itemHtml(item, width) {
  const handle = handleOrPlaceholder();
  const card = getCard(item.type);
  const hide = item.type === "stack" ? ["title"] : [];
  const config = { platform: state.platform, handle, type: item.type, theme: st.theme, hide, colors: {}, animate: true, params: item.params };
  const { light, dark } = cardUrls(config, st.auto && card.themed ? st.darkTheme : null);
  return imageHtml({
    light,
    dark,
    alt: cardAlt(item.type, handle, item.params, state.platform),
    href: item.href ?? cardLink(item.type, handle, state.platform, item.params),
    width,
  });
}

function portraitHtml() {
  const alt = `${portraitTitle()}: ${parseInfo(portraitInfo()).filter((r) => r.key).map((r) => `${r.key} ${r.value}`).slice(0, 4).join(", ")}`.replace(/"/g, "'");
  return st.auto
    ? `<picture>\n  <source media="(prefers-color-scheme: dark)" srcset="./portrait-dark.svg" />\n  <img src="./portrait-light.svg" alt="${alt}" width="100%" />\n</picture>`
    : `<img src="./portrait-dark.svg" alt="${alt}" width="100%" />`;
}

function toMarkdown(blocks) {
  const out = [];
  for (const b of blocks) {
    if (b.kind === "wide") out.push(itemHtml(b.item, "100%"));
    else if (b.kind === "portrait") out.push(portraitHtml());
    else if (b.kind === "center") out.push(`<div align="center">\n\n${b.items.map((i) => itemHtml(i, null)).join("\n\n")}\n\n</div>`);
    else if (b.kind === "h2") out.push(`## ${b.text}`);
    else if (b.kind === "raw") out.push(b.text);
    else if (b.kind === "links") out.push(`<p align="center">\n${b.items.map((i) => `  ${itemHtml(i, null)}`).join("\n")}\n</p>`);
    else if (b.kind === "row") {
      const width = b.items.length > 1 ? "49%" : null;
      out.push(`<p align="center">\n${b.items.map((i) => `  ${itemHtml(i, width).replace(/\n/g, "\n  ")}`).join("\n")}\n</p>`);
    }
    out.push("");
  }
  out.push(`<p align="center"><sub>Made with <a href="${ORIGIN}/studio">${SITE_NAME} Profile Studio</a></sub></p>`, "");
  return out.join("\n");
}

/* ---------- Preview ---------- */

function sized(svg) {
  const m = /^<svg[^>]*?\swidth="([\d.]+)"[^>]*?\sheight="([\d.]+)"/.exec(svg);
  return m ? ` width="${Math.round(m[1])}" height="${Math.round(m[2])}"` : "";
}

function previewImg(item, width) {
  const style = width ? ` style="width:${width}"` : "";
  const card = getCard(item.type);
  const data = dataFor(card);
  const other = card.anyPlatform && !isCodeforces();
  if (card.needsSubmissions && !other && !data?.solved) return `<div class="gh-wait" style="width:${width ?? "495px"}">Loading submissions</div>`;
  const themeId = st.auto && st.scheme === "dark" && card.themed ? st.darkTheme : st.theme;
  const options = { theme: themes[themeId], hide: new Set(item.type === "stack" ? ["title"] : []), animate: true, params: item.params, now: new Date() };
  const svg = other ? renderPlatformCard(item.type, state.platform, data, options) : card.render(data, options);
  return `<img src="${toDataUri(svg)}"${sized(svg)} alt="${esc(cardAlt(item.type, handleOrPlaceholder(), item.params, state.platform))}"${style} />`;
}

function previewHtml(blocks) {
  if (!blocks.length) return `<p class="st-empty">Turn on a section on the left to start.</p>`;
  return blocks
    .map((b) => {
      if (b.kind === "wide") return `<p class="gh-wide">${previewImg(b.item, "100%")}</p>`;
      if (b.kind === "portrait") {
        const svg = portraitSvg(st.auto ? st.scheme : "dark");
        return `<p class="gh-wide"><img src="${toDataUri(svg)}"${sized(svg)} alt="ASCII portrait" style="width:100%" /></p>`;
      }
      if (b.kind === "center") return `<div class="gh-center">${b.items.map((i) => previewImg(i)).join("")}</div>`;
      if (b.kind === "h2") return `<div class="gh-h2">${esc(b.text)}</div>`;
      if (b.kind === "raw") return `<p class="gh-note">${esc(b.note ?? "")}</p>`;
      if (b.kind === "links") return `<p class="gh-links">${b.items.map((i) => previewImg(i)).join("")}</p>`;
      if (b.kind === "row") return `<div class="gh-row">${b.items.map((i) => previewImg(i, b.items.length > 1 ? "49%" : null)).join("")}</div>`;
      return "";
    })
    .join("");
}

/* ---------- Section editors ---------- */

const field = (label, html, hint = "") => `<label class="param"><span class="param-label">${label}</span>${html}${hint ? `<span class="hint">${hint}</span>` : ""}</label>`;
const input = (key, value, extra = "") => `<input class="input" data-k="${key}" value="${esc(value)}" ${extra} />`;
const area = (key, value, rows = 4, extra = "") => `<textarea class="input textarea" data-k="${key}" rows="${rows}" ${extra}>${esc(value)}</textarea>`;

function editorHtml(id) {
  const P = st.portrait;
  switch (id) {
    case "banner":
      return `${field("Big text", input("banner.title", st.banner.title ?? defaultBanner().title, 'maxlength="40"'))}
        ${field("Line under it", input("banner.subtitle", st.banner.subtitle ?? defaultBanner().subtitle, 'maxlength="80"'))}
        <div class="st-row">
          ${field("Shape", `<select class="input select" data-k="banner.shape">${["wave", "slice", "rounded"].map((s) => `<option value="${s}"${s === st.banner.shape ? " selected" : ""}>${{ wave: "Waves", slice: "Slice", rounded: "Rounded box" }[s]}</option>`).join("")}</select>`)}
          ${field("From", `<input class="input st-color" type="color" data-k="banner.from" value="#${st.banner.from}" />`)}
          ${field("To", `<input class="input st-color" type="color" data-k="banner.to" value="#${st.banner.to}" />`)}
        </div>`;
    case "terminal":
      return `${field("Name in the prompt", input("terminal.user", terminalUser(), 'maxlength="16"'))}
        ${field("Commands", area("terminal.cmds", terminalCmds().join("\n"), 5, 'spellcheck="false"'), "One per line, as command|answer. Filled from your stats until you edit it.")}
        <button type="button" class="link-button" data-act="refill-terminal">Refill from my stats</button>`;
    case "portrait":
      return `<div class="segmented st-source" role="group" aria-label="Portrait source">
          ${[["photo", "My photo"], ["preset", "Built in"], ["text", "Paste text art"]].map(([v, l]) => `<button type="button" data-source="${v}" aria-pressed="${P.source === v}">${l}</button>`).join("")}
        </div>
        <div class="st-pane" data-pane="photo">
          <label class="st-drop" id="st-drop">
            <input type="file" accept="image/*" id="st-photo" />
            <span class="st-drop-text" id="st-drop-text">${P.fileName ? `Using <b>${esc(P.fileName)}</b>. Choose another photo` : "Choose a photo or drop it here"}</span>
            <span class="hint">It's converted right here in your browser and never uploaded. Photos with a plain background work best.</span>
          </label>
          <div class="st-row">
            ${field(`Detail <output data-out="cols">${P.cols}</output>`, `<input type="range" min="30" max="96" step="2" data-k="portrait.cols" value="${P.cols}" />`)}
            ${field(`Contrast <output data-out="contrast">${P.contrast.toFixed(2)}</output>`, `<input type="range" min="0.6" max="2.4" step="0.05" data-k="portrait.contrast" value="${P.contrast}" />`)}
            ${field(`Brightness <output data-out="brightness">${P.brightness.toFixed(2)}</output>`, `<input type="range" min="-0.4" max="0.4" step="0.02" data-k="portrait.brightness" value="${P.brightness}" />`)}
          </div>
          <div class="st-row">
            ${field("Characters", `<select class="input select" data-k="portrait.ramp">${Object.keys(RAMPS).map((r) => `<option value="${r}"${r === P.ramp ? " selected" : ""}>${{ classic: "Classic  .:-=+*#%@", detailed: "Detailed", blocks: "Blocks ░▒▓█", binary: "Binary 01" }[r]}</option>`).join("")}</select>`)}
          </div>
          <label class="check"><input type="checkbox" data-k="portrait.removeBg"${P.removeBg ? " checked" : ""} /><span>Remove the background</span></label>
          <label class="check"><input type="checkbox" data-k="portrait.invert"${P.invert ? " checked" : ""} /><span>Invert</span></label>
        </div>
        <div class="st-pane" data-pane="preset">
          ${field("Picture", `<select class="input select" data-k="portrait.preset">${Object.keys(PRESETS).map((p) => `<option value="${p}"${p === P.preset ? " selected" : ""}>${{ terminal: "Terminal", rocket: "Rocket", trophy: "Trophy" }[p] ?? p}</option>`).join("")}</select>`)}
        </div>
        <div class="st-pane" data-pane="text">
          ${field("Your text art", area("portrait.text", P.text, 8, 'spellcheck="false" wrap="off" placeholder="Paste ASCII art here"'))}
        </div>
        ${field("Title", input("portrait.title", portraitTitle(), 'maxlength="40"'))}
        ${field("Facts beside it", area("portrait.info", portraitInfo(), 9, 'spellcheck="false"'), "One per line as Key: value. A line starting with # is a heading. Filled from your stats until you edit it.")}
        <button type="button" class="link-button" data-act="refill-info">Refill from my stats</button>`;
    case "typing":
      return field("Lines", area("typing", typingLines().join("\n"), 3), "One line per row.");
    case "socials":
      return `${LINKS.map((l) => `<label class="gen-link"><span>${l.label}</span><input class="input" data-link="${l.site}" placeholder="${l.placeholder}" value="${esc(st.links[l.site])}" maxlength="120" /></label>`).join("")}
        <span class="hint">Your GitHub username adds a GitHub link too.</span>`;
    case "cards": {
      const allowed = new Set(supportedCards(getPlatform(state.platform)));
      return `<div class="st-checks">${STAT_CARDS.map(
        (c) => `<label class="check${allowed.has(c.type) ? "" : " is-off"}"><input type="checkbox" data-card="${c.type}"${st.cards[c.type] ? " checked" : ""}${allowed.has(c.type) ? "" : " disabled"} /><span>${c.label}</span></label>`,
      ).join("")}</div>
        <label class="check"><input type="checkbox" data-k="pairs"${st.pairs ? " checked" : ""} /><span>Two cards per row</span></label>`;
    }
    case "snake":
    case "year":
    case "skyline": {
      const ok = supportedCards(getPlatform(state.platform)).includes(id);
      return `<p class="hint">${ok ? "Drawn from your last year of submissions. It's wide, so it gets a row of its own." : `${getPlatform(state.platform).name} doesn't share daily submissions, so this needs Codeforces, LeetCode, AtCoder, CodeChef or UVa.`}</p>`;
    }
    case "combined":
      return `${["codeforces", "leetcode", "atcoder", "codechef"].map((p) => `<label class="gen-link"><span>${getPlatform(p).name}</span><input class="input" data-combined="${p}" value="${esc(st.combined[p])}" placeholder="Handle" autocomplete="off" spellcheck="false" maxlength="40" /></label>`).join("")}`;
    case "stack":
      return field("Languages and tools", input("stack", st.stack.join(", ")), "Separate them with commas.");
    case "articles": {
      const A = st.articles;
      const src = FEED_SOURCES.find((s) => s.value === A.source) ?? FEED_SOURCES[0];
      const rss = rssFor(A.source, A.user);
      return `${field("Where you write", `<select class="input select" data-k="articles.source">${FEED_SOURCES.map((s) => `<option value="${s.value}"${s.value === A.source ? " selected" : ""}>${s.label}</option>`).join("")}</select>`)}
        ${field(src.label === "Any RSS feed" ? "Feed address" : "Your name there", input("articles.user", A.user, `placeholder="${esc(src.hint)}" autocomplete="off" spellcheck="false" maxlength="200"`), "The card shows your five newest posts and updates every hour.")}
        <label class="check"><input type="checkbox" data-k="articles.links"${A.links ? " checked" : ""} /><span>Also list them as clickable links</span></label>
        ${A.links && rss ? `<p class="hint">GitHub images can't be clicked title by title, so a small GitHub Action writes the links into your README every 6 hours. Save this as <code>.github/workflows/blog-posts.yml</code> in your profile repository:</p><pre class="st-yaml">${esc(blogWorkflow(rss))}</pre><button class="copy-button" type="button" data-copy-yaml>Copy the workflow</button>` : A.links ? `<p class="hint">Add your name above to get the GitHub Action for clickable links.</p>` : ""}`;
    }
    case "upcoming":
      return `<div class="st-checks">${DEFAULT_SITES.map((s) => `<label class="check"><input type="checkbox" data-site="${s}"${st.sites.includes(s) ? " checked" : ""} /><span>${siteInfo(s).name}</span></label>`).join("")}</div>`;
    case "footer":
      return field("Text", input("footer", st.footer, 'maxlength="80"'));
    default:
      return "";
  }
}

function renderSections() {
  $("st-sections").innerHTML = st.order
    .map((id, i) => {
      const s = SECTIONS.find((x) => x.id === id);
      const open = st.open === id;
      return `<li class="st-section${st.on[id] ? " is-on" : ""}${open ? " is-open" : ""}" data-id="${id}">
        <div class="st-section-head">
          <label class="st-toggle"><input type="checkbox" data-on="${id}"${st.on[id] ? " checked" : ""} /><span class="sr-only">Show ${s.label}</span></label>
          <button type="button" class="st-section-name" data-open="${id}" aria-expanded="${open}">${s.label}</button>
          <span class="st-move">
            <button type="button" class="st-arrow" data-move="-1" data-id="${id}" aria-label="Move ${s.label} up"${i === 0 ? " disabled" : ""}>↑</button>
            <button type="button" class="st-arrow" data-move="1" data-id="${id}" aria-label="Move ${s.label} down"${i === st.order.length - 1 ? " disabled" : ""}>↓</button>
          </span>
        </div>
        ${open ? `<div class="st-editor" data-editor="${id}">${editorHtml(id)}</div>` : ""}
      </li>`;
    })
    .join("");
  syncPortraitControls();
}

/** Redraws the articles editor (its workflow depends on the source and name). */
function renderArticlesEditor() {
  const box = document.querySelector('[data-editor="articles"]');
  if (box) box.innerHTML = editorHtml("articles");
}

function syncPortraitControls() {
  const box = document.querySelector('[data-editor="portrait"]');
  if (!box) return;
  for (const b of box.querySelectorAll("[data-source]")) b.setAttribute("aria-pressed", String(b.dataset.source === st.portrait.source));
  for (const pane of box.querySelectorAll("[data-pane]")) pane.hidden = pane.dataset.pane !== st.portrait.source;
  const text = $("st-drop-text");
  if (text) text.innerHTML = st.portrait.fileName ? `Using <b>${esc(st.portrait.fileName)}</b>. Choose another photo` : "Choose a photo or drop it here";
}

/* ---------- Rendering ---------- */

let pending = 0;
let lastPreview = "";
function render() {
  cancelAnimationFrame(pending);
  pending = requestAnimationFrame(() => {
    const blocks = buildBlocks();
    // Only replace the preview when it actually changed, so animations aren't
    // restarted every time background data (like the contest list) arrives.
    const html = previewHtml(blocks);
    if (html !== lastPreview) {
      $("st-preview-body").innerHTML = html;
      lastPreview = html;
    }
    $("st-preview").className = `gh-frame gh-${st.scheme}`;
    $("st-code").textContent = toMarkdown(blocks);
    $("st-files").hidden = !st.on.portrait;
    for (const b of document.querySelectorAll("#st-scheme [data-scheme]")) b.setAttribute("aria-pressed", String(b.dataset.scheme === st.scheme));
    for (const b of document.querySelectorAll("#st-tabs [data-tab]")) b.setAttribute("aria-selected", String(b.dataset.tab === st.tab));
    $("st-preview").hidden = st.tab !== "preview";
    $("st-code-wrap").hidden = st.tab !== "markdown";
    const handles = Object.fromEntries(Object.entries(st.combined).filter(([, h]) => h.trim()));
    if (st.on.combined) loadMulti(handles);
  });
}

let typingTimer = 0;
const soon = () => {
  clearTimeout(typingTimer);
  typingTimer = setTimeout(render, 160);
};

/* ---------- Events ---------- */

function setByKey(key, el) {
  const value = el.type === "checkbox" ? el.checked : el.type === "range" ? Number(el.value) : el.value;
  const P = st.portrait;
  switch (key) {
    case "banner.title":
      st.banner.title = value.trim() ? value : null;
      break;
    case "banner.subtitle":
      st.banner.subtitle = value.trim() ? value : null;
      break;
    case "banner.shape":
      st.banner.shape = value;
      break;
    case "banner.from":
    case "banner.to":
      st.banner[key.split(".")[1]] = value.replace("#", "");
      break;
    case "terminal.user":
      st.terminal.user = value.trim() ? value : null;
      break;
    case "terminal.cmds":
      st.terminal.cmds = value.trim() ? value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 6) : null;
      break;
    case "typing":
      st.typing = value.trim() ? value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 8) : null;
      break;
    case "pairs":
      st.pairs = value;
      break;
    case "stack":
      st.stack = value.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 24);
      break;
    case "footer":
      st.footer = value;
      break;
    case "articles.source":
    case "articles.user":
    case "articles.links":
      st.articles[key.split(".")[1]] = value;
      if (key !== "articles.user") renderArticlesEditor();
      break;
    case "portrait.cols":
    case "portrait.contrast":
    case "portrait.brightness":
    case "portrait.invert":
    case "portrait.removeBg":
    case "portrait.ramp": {
      const k = key.split(".")[1];
      P[k] = value;
      const out = document.querySelector(`[data-out="${k}"]`);
      if (out) out.textContent = typeof value === "number" && k !== "cols" ? value.toFixed(2) : value;
      if (k !== "ramp" && k !== "invert") updateGrid();
      break;
    }
    case "portrait.preset":
      P.preset = value;
      break;
    case "portrait.text":
      P.text = value;
      break;
    case "portrait.title":
      P.title = value.trim() ? value : null;
      break;
    case "portrait.info":
      P.info = value.trim() ? value : null;
      break;
  }
}

function setupEvents() {
  const list = $("st-sections");
  list.addEventListener("input", (e) => {
    const el = e.target;
    if (el.dataset.k) setByKey(el.dataset.k, el);
    else if (el.dataset.link) st.links[el.dataset.link] = el.value.slice(0, 120);
    else if (el.dataset.combined) st.combined[el.dataset.combined] = el.value.trim().replace(/^@/, "");
    else return;
    soon();
  });
  list.addEventListener("change", (e) => {
    const el = e.target;
    if (el.dataset.on) {
      st.on[el.dataset.on] = el.checked;
      el.closest(".st-section").classList.toggle("is-on", el.checked);
      if (el.checked && st.open !== el.dataset.on) {
        st.open = el.dataset.on;
        renderSections();
      }
    } else if (el.dataset.card) st.cards[el.dataset.card] = el.checked;
    else if (el.dataset.site) st.sites = DEFAULT_SITES.filter((s) => (s === el.dataset.site ? el.checked : st.sites.includes(s)));
    else if (el.id === "st-photo") loadPhoto(el.files[0]);
    else if (el.dataset.k && (el.tagName === "SELECT" || el.type === "checkbox" || el.type === "color")) setByKey(el.dataset.k, el);
    else if (el.dataset.k === "articles.user") renderArticlesEditor();
    else return;
    render();
  });
  list.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-copy-yaml]");
    if (!btn) return;
    try {
      await navigator.clipboard.writeText(blogWorkflow(rssFor(st.articles.source, st.articles.user)));
      btn.textContent = "Copied";
    } catch {
      btn.textContent = "Select the text and copy it";
    }
    setTimeout(() => (btn.textContent = "Copy the workflow"), 1600);
  });
  list.addEventListener("click", (e) => {
    const open = e.target.closest("[data-open]");
    const move = e.target.closest("[data-move]");
    const source = e.target.closest("[data-source]");
    const act = e.target.closest("[data-act]");
    if (open) {
      st.open = st.open === open.dataset.open ? null : open.dataset.open;
      renderSections();
    } else if (move) {
      const i = st.order.indexOf(move.dataset.id);
      const j = i + Number(move.dataset.move);
      if (j < 0 || j >= st.order.length) return;
      [st.order[i], st.order[j]] = [st.order[j], st.order[i]];
      renderSections();
      // Keep focus on the same arrow after the list redraws.
      document.querySelector(`[data-move="${move.dataset.move}"][data-id="${move.dataset.id}"]`)?.focus();
      render();
    } else if (source) {
      st.portrait.source = source.dataset.source;
      syncPortraitControls();
      render();
    } else if (act?.dataset.act === "refill-terminal") {
      st.terminal.cmds = null;
      st.terminal.user = null;
      renderSections();
      render();
    } else if (act?.dataset.act === "refill-info") {
      st.portrait.info = null;
      st.portrait.title = null;
      renderSections();
      render();
    }
  });
  // Drag and drop a photo onto the drop area.
  list.addEventListener("dragover", (e) => {
    const drop = e.target.closest(".st-drop");
    if (!drop) return;
    e.preventDefault();
    drop.classList.add("is-over");
  });
  list.addEventListener("dragleave", (e) => e.target.closest(".st-drop")?.classList.remove("is-over"));
  list.addEventListener("drop", (e) => {
    const drop = e.target.closest(".st-drop");
    if (!drop) return;
    e.preventDefault();
    drop.classList.remove("is-over");
    loadPhoto(e.dataTransfer.files[0]);
  });

  $("st-theme").innerHTML = themeList.map((t) => `<option value="${t.id}">${esc(t.label)}</option>`).join("");
  $("st-dark").innerHTML = $("st-theme").innerHTML;
  $("st-theme").value = st.theme;
  $("st-dark").value = st.darkTheme;
  $("st-theme").addEventListener("change", (e) => {
    st.theme = e.target.value;
    render();
  });
  $("st-dark").addEventListener("change", (e) => {
    st.darkTheme = e.target.value;
    render();
  });
  $("st-auto").addEventListener("change", (e) => {
    st.auto = e.target.checked;
    $("st-dark").disabled = !st.auto;
    render();
  });
  $("st-github").addEventListener("input", (e) => {
    st.github = e.target.value.trim().replace(/^@/, "").replace(/^https?:\/\/github\.com\//i, "").replace(/\/.*$/, "");
    e.target.setAttribute("aria-invalid", String(Boolean(st.github) && !githubUser()));
    soon();
  });
  $("st-scheme").addEventListener("click", (e) => {
    const b = e.target.closest("[data-scheme]");
    if (!b) return;
    st.scheme = b.dataset.scheme;
    render();
  });
  $("st-tabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab]");
    if (!b) return;
    st.tab = b.dataset.tab;
    render();
  });
  $("st-copy").addEventListener("click", async () => {
    await copyText($("st-code").textContent, $("st-code"));
    const label = $("st-copy").querySelector("span");
    label.textContent = "Copied";
    setTimeout(() => (label.textContent = "Copy README"), 1600);
  });
  $("st-download").addEventListener("click", () => download("README.md", $("st-code").textContent, "text/markdown"));
  $("st-files").addEventListener("click", (e) => {
    const b = e.target.closest("[data-download]");
    if (!b) return;
    download(`portrait-${b.dataset.download}.svg`, portraitSvg(b.dataset.download));
  });

  // Loading a handle.
  $("st-platform").innerHTML = PLATFORMS.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join("");
  $("st-platform").value = state.platform;
  $("st-platform").addEventListener("change", (e) => {
    state.platform = e.target.value;
    state.stats = state.full = state.pstats = null;
    $("st-status").textContent = `Showing sample ${getPlatform(state.platform).name} data until you load a handle.`;
    renderSections();
    render();
  });
  $("st-load").addEventListener("submit", async (e) => {
    e.preventDefault();
    const handle = cleanHandle($("st-handle").value);
    const platform = getPlatform(state.platform);
    const error = $("st-error");
    error.textContent = "";
    if (!handle) {
      error.textContent = `Type your ${platform.name} handle first.`;
      return;
    }
    const btn = $("st-load-btn");
    btn.disabled = true;
    btn.textContent = "Loading";
    try {
      if (platform.id === "codeforces") {
        state.stats = await fetchStats(handle);
        state.full = null;
        $("st-status").textContent = `Loaded ${state.stats.user.handle}. Reading submissions for the streak, snake and skyline…`;
        render();
        state.full = await fetchStats(handle, true).catch(() => null);
        if (st.combined.codeforces === "") st.combined.codeforces = state.stats.user.handle;
      } else {
        state.pstats = await fetchProfile(platform.id, handle);
        render();
        if (platform.slowActivity) {
          const full = await fetchProfile(platform.id, handle, true).catch(() => null);
          if (full) state.pstats = full;
        }
        if (platform.id in st.combined && st.combined[platform.id] === "") st.combined[platform.id] = state.pstats.handle;
      }
      $("st-status").textContent = `Loaded ${handleOrPlaceholder()} from ${platform.name}. Everything below now uses your real stats.`;
      renderSections();
      render();
    } catch (err) {
      error.textContent = err instanceof Error ? err.message : "Couldn't load that handle.";
    } finally {
      btn.disabled = false;
      btn.textContent = "Load";
    }
  });
}

/* ---------- Start ---------- */

setupTheme();
setupChrome();
for (const el of document.querySelectorAll("[data-year]")) el.textContent = String(new Date().getFullYear());
// Follow the site theme for the preview when it changes, unless picked by hand.
window.addEventListener("themechange", (e) => {
  st.scheme = e.detail.theme;
  render();
});
subscribe(render);
setupEvents();
renderSections();
render();
loadUpcoming();
