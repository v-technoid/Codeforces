// Coder page: one public link with all your coding profiles, no sign up.
// The whole page lives in the link itself:
//   /me?name=Alex&bio=...&github=alex-codes&codeforces=tourist&leetcode=neal_wu
// Without a name or handles in the link, the page shows a form to make one.
import { renderPlatformCard } from "./lib/cards/platform.js";
import { getPlatform, PLATFORMS } from "./lib/platforms/index.js";
import { themes } from "./lib/themes.js";
import { setupChrome } from "./ui/header.js";
import { loadRepoStats } from "./ui/github.js";
import { ORIGIN } from "./ui/core.js";
import { downloadSharePng } from "./ui/share.js";
import { setupTheme } from "./ui/theme.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const q = new URLSearchParams(location.search);
const LINKS = [
  ["github", "GitHub", (v) => `https://github.com/${v}`],
  ["linkedin", "LinkedIn", (v) => (/^https?:/.test(v) ? v : `https://www.linkedin.com/in/${v}`)],
  ["x", "X", (v) => `https://x.com/${v.replace(/^@/, "")}`],
  ["site", "Website", (v) => (/^https?:/.test(v) ? v : `https://${v}`)],
  ["blog", "Blog", (v) => (/^https?:/.test(v) ? v : `https://${v}`)],
];

const handles = Object.fromEntries(PLATFORMS.map((p) => [p.id, (q.get(p.id) ?? "").trim().slice(0, 40)]).filter(([, h]) => h));
const name = (q.get("name") ?? "").trim().slice(0, 60);
const bio = (q.get("bio") ?? "").trim().slice(0, 200);

/* ---------- The form (no profile in the link yet) ---------- */

function showForm() {
  $("me-form-box").hidden = false;
  $("me-profile").hidden = true;
  $("me-handles").innerHTML = PLATFORMS.map((p) => `<label class="param"><span class="param-label">${esc(p.name)}</span><input class="input" data-h="${p.id}" placeholder="${p.id === "cses" ? "User number" : "Handle"}" autocomplete="off" spellcheck="false" maxlength="40" /></label>`).join("");
  $("me-links").innerHTML = LINKS.map(([k, label]) => `<label class="param"><span class="param-label">${label}</span><input class="input" data-l="${k}" placeholder="${k === "github" ? "Username" : "Link or username"}" autocomplete="off" spellcheck="false" maxlength="120" /></label>`).join("");
  const build = () => {
    const p = new URLSearchParams();
    const n = $("me-name").value.trim();
    const b = $("me-bio").value.trim();
    if (n) p.set("name", n);
    if (b) p.set("bio", b);
    for (const el of document.querySelectorAll("[data-l]")) if (el.value.trim()) p.set(el.dataset.l, el.value.trim());
    for (const el of document.querySelectorAll("[data-h]")) if (el.value.trim()) p.set(el.dataset.h, el.value.trim().replace(/^@/, ""));
    const link = `${ORIGIN}/me?${p.toString()}`;
    $("me-link").textContent = link;
    $("me-open").href = `/me?${p.toString()}`;
    $("me-open").toggleAttribute("aria-disabled", ![...document.querySelectorAll("[data-h]")].some((el) => el.value.trim()));
  };
  $("me-form").addEventListener("input", build);
  $("me-copy").addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    try {
      await navigator.clipboard.writeText($("me-link").textContent);
      btn.textContent = "Copied";
    } catch {
      btn.textContent = "Select and copy";
    }
    setTimeout(() => (btn.textContent = "Copy link"), 1600);
  });
  build();
}

/* ---------- The profile ---------- */

let results = {};
function cardsHtml() {
  const dark = document.documentElement.getAttribute("data-theme") === "dark";
  const theme = themes[dark ? "dark" : "light"];
  return Object.keys(handles)
    .map((id) => {
      const p = getPlatform(id);
      const r = results[id];
      if (!r) return `<div class="me-card is-loading"><span>Loading ${esc(p.name)}…</span></div>`;
      if (r.error) return `<div class="me-card is-error"><b>${esc(p.name)}</b><span>${esc(r.error)}</span></div>`;
      const svg = renderPlatformCard("stats", id, r.stats, { theme, animate: true, params: {} });
      return `<a class="me-card" href="${esc(p.profileUrl(handles[id]))}" target="_blank" rel="noopener" data-png="${id}"><img src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}" alt="${esc(handles[id])} on ${esc(p.name)}" /></a>`;
    })
    .join("");
}

function ratingsLine() {
  return Object.keys(handles)
    .map((id) => {
      const p = getPlatform(id);
      const s = results[id]?.stats;
      if (!s) return null;
      const rank = s.rankLabel && !/rating/i.test(s.rankLabel) ? `${s.rankLabel} ` : "";
      if (typeof s.rating === "number") return `${p.name} ${rank}${s.rating}`;
      const v = s.primary?.value ?? s.solved;
      return v ? `${p.name} ${Number(v).toLocaleString("en-US")} ${s.primary?.label ?? "solved"}` : null;
    })
    .filter(Boolean)
    .join(" · ");
}

function renderProfile() {
  $("me-cards").innerHTML = cardsHtml();
  const line = ratingsLine();
  $("me-line").textContent = line;
  $("me-line").hidden = !line;
}

async function showProfile() {
  $("me-form-box").hidden = true;
  $("me-profile").hidden = false;
  const gh = (q.get("github") ?? "").trim();
  const title = name || gh || Object.values(handles)[0] || "Coder";
  document.title = `${title} · coding profiles · Coder Stats Card`;
  $("me-name-out").textContent = title;
  $("me-bio-out").textContent = bio;
  $("me-bio-out").hidden = !bio;
  if (/^[A-Za-z0-9-]{1,39}$/.test(gh)) {
    $("me-avatar").src = `https://github.com/${gh}.png?size=160`;
    $("me-avatar").hidden = false;
  }
  $("me-chips").innerHTML = LINKS.filter(([k]) => q.get(k))
    .map(([k, label, to]) => `<a class="me-chip" href="${esc(to(q.get(k).trim()))}" target="_blank" rel="noopener me">${label}</a>`)
    .join("");
  // The GitHub README code for these same profiles.
  const params = new URLSearchParams(handles);
  $("me-readme").textContent = `[![Coding profiles](${ORIGIN}/api/card?type=combined&${params.toString()})](${ORIGIN}${location.pathname}${location.search})`;
  renderProfile();
  try {
    const res = await fetch(`/api/profile?${params.toString()}`);
    const json = await res.json();
    results = json.results ?? {};
  } catch {
    results = Object.fromEntries(Object.keys(handles).map((id) => [id, { error: "Couldn't load right now" }]));
  }
  renderProfile();
}

$("me-copy-readme")?.addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  try {
    await navigator.clipboard.writeText($("me-readme").textContent);
    btn.textContent = "Copied";
  } catch {
    btn.textContent = "Select and copy";
  }
  setTimeout(() => (btn.textContent = "Copy"), 1600);
});
$("me-share")?.addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  const first = Object.keys(handles).find((id) => results[id]?.stats);
  if (!first) return;
  btn.textContent = "Making the image…";
  try {
    await downloadSharePng({
      svgUrl: `/api/card?type=combined&${new URLSearchParams(handles).toString()}&theme=${document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light"}`,
      size: "square",
      title: `${$("me-name-out").textContent}: coding profiles`,
      subtitle: ratingsLine().slice(0, 90),
      dark: document.documentElement.getAttribute("data-theme") === "dark",
      fileName: "coding-profiles.png",
    });
    btn.textContent = "Downloaded";
  } catch {
    btn.textContent = "Couldn't make it";
  }
  setTimeout(() => (btn.textContent = "Download PNG"), 1800);
});
window.addEventListener("themechange", () => Object.keys(handles).length && renderProfile());

setupTheme();
setupChrome();
loadRepoStats();
if (Object.keys(handles).length) showProfile();
else showForm();
