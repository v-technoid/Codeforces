// README resume: fill in a short form and get a resume in Markdown for your
// GitHub profile README, with live coding badges, your latest articles and a
// plain text line of your ratings for PDF resumes.
//
// Everything stays in this browser (saved in localStorage so a reload keeps
// your work). Nothing is sent anywhere except the coding profile lookups.
import { getPlatform } from "./lib/platforms/index.js";
import { BLOG_MARKERS, blogWorkflow, FEED_SOURCES, rssFor } from "./lib/feeds.js";
import { cardUrl } from "./lib/url.js";
import { setupChrome } from "./ui/header.js";
import { ORIGIN } from "./ui/core.js";
import { setupTheme } from "./ui/theme.js";

const $ = (id) => document.getElementById(id);
const KEY = "coder-stats-card-resume";
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const lines = (s) => String(s ?? "").split(/\r?\n/).map((l) => l.trim().replace(/^[-*•]\s*/, "")).filter(Boolean);
const list = (s) => String(s ?? "").split(",").map((x) => x.trim()).filter(Boolean);
const url = (v) => (!v ? "" : /^https?:\/\//i.test(v) ? v : `https://${v}`);

const CODING = ["codeforces", "leetcode", "atcoder", "codechef", "gfg", "hackerrank"];

/* ---------- The form's data ---------- */

const EMPTY = {
  name: "",
  headline: "",
  location: "",
  open: "",
  about: "",
  email: "",
  website: "",
  linkedin: "",
  github: "",
  x: "",
  resumePdf: "",
  languages: "",
  frameworks: "",
  tools: "",
  skillStyle: "badges",
  experience: [{ role: "", org: "", when: "", where: "", points: "" }],
  projects: [{ name: "", link: "", about: "", tech: "" }],
  education: [{ degree: "", school: "", when: "", grade: "" }],
  achievements: "",
  coding: Object.fromEntries(CODING.map((id) => [id, ""])),
  articles: { source: "devto", user: "", links: true },
  center: true,
};
const EXAMPLE = {
  ...EMPTY,
  name: "Alex Kumar",
  headline: "Software engineer and competitive programmer",
  location: "Bengaluru, India",
  open: "Open to SDE roles from 2027",
  about: "I build fast, simple web apps and love algorithm puzzles. Expert on Codeforces, Knight on LeetCode, and I write about problem solving on dev.to.",
  email: "alex@example.com",
  website: "alex.dev",
  linkedin: "alexkumar",
  github: "alex-codes",
  languages: "C++, Python, TypeScript, Java",
  frameworks: "React, Node.js, Express, Next.js",
  tools: "Git, Docker, PostgreSQL, Linux",
  experience: [
    { role: "Software Engineer Intern", org: "Acme Payments", when: "May 2026 to Aug 2026", where: "Bengaluru", points: "Cut checkout API latency by 38% with request batching and caching\nBuilt an internal dashboard used by 40 engineers every day\nWrote tests that raised coverage from 52% to 81%" },
  ],
  projects: [
    { name: "Coder Stats Card", link: "coderstatscard.vercel.app", about: "Live coding stats cards for GitHub READMEs from 13 platforms", tech: "JavaScript, SVG, Vercel" },
    { name: "Contest Reminder Bot", link: "github.com/alex-codes/contest-bot", about: "Telegram bot that reminds 2,000+ users before Codeforces rounds", tech: "Python, Redis" },
  ],
  education: [{ degree: "B.Tech in Computer Science", school: "NIT Trichy", when: "2023 to 2027", grade: "CGPA 8.9" }],
  achievements: "Global rank 412 in Codeforces Round 990 (Div. 2)\nICPC Asia Regionals 2025, Amritapuri: rank 38\n1,000+ problems solved across Codeforces and LeetCode",
  coding: { ...EMPTY.coding, codeforces: "tourist", leetcode: "neal_wu" },
  articles: { source: "devto", user: "", links: true },
};

let data = load();
let live = {}; // platform -> stats, for the plain text line

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (saved && typeof saved === "object") return { ...structuredClone(EMPTY), ...saved, coding: { ...EMPTY.coding, ...(saved.coding ?? {}) }, articles: { ...EMPTY.articles, ...(saved.articles ?? {}) } };
  } catch {}
  return structuredClone(EXAMPLE);
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {}
}

/* ---------- Form ---------- */

const GROUPS = {
  experience: { label: "Experience", add: "Add a role", fields: [["role", "Role", "Software Engineer Intern"], ["org", "Company", "Acme"], ["when", "When", "May 2026 to Aug 2026"], ["where", "Where", "Bengaluru or Remote"], ["points", "What you did, one per line", "Cut API latency by 38%…", true]] },
  projects: { label: "Projects", add: "Add a project", fields: [["name", "Name", "Contest Reminder Bot"], ["link", "Link", "github.com/you/project"], ["about", "One line about it", "Reminds 2,000+ users before rounds"], ["tech", "Built with", "Python, Redis"]] },
  education: { label: "Education", add: "Add education", fields: [["degree", "Degree", "B.Tech in Computer Science"], ["school", "School", "NIT Trichy"], ["when", "When", "2023 to 2027"], ["grade", "Grade (optional)", "CGPA 8.9"]] },
};

function groupHtml(key) {
  const g = GROUPS[key];
  return data[key]
    .map(
      (item, i) => `<div class="rs-item" data-group="${key}" data-i="${i}">
        <div class="rs-item-head"><b>${esc(g.label)} ${i + 1}</b><button type="button" class="rs-remove" data-remove="${key}" data-i="${i}" aria-label="Remove ${esc(g.label)} ${i + 1}">Remove</button></div>
        <div class="rs-grid">${g.fields
          .map(([f, label, ph, big]) =>
            big
              ? `<label class="param rs-wide"><span class="param-label">${label}</span><textarea class="input textarea" rows="3" data-g="${key}" data-i="${i}" data-f="${f}" placeholder="${esc(ph)}">${esc(item[f])}</textarea></label>`
              : `<label class="param"><span class="param-label">${label}</span><input class="input" data-g="${key}" data-i="${i}" data-f="${f}" value="${esc(item[f])}" placeholder="${esc(ph)}" /></label>`,
          )
          .join("")}</div>
      </div>`,
    )
    .join("") + `<button type="button" class="button rs-add" data-add="${key}">+ ${g.add}</button>`;
}

function renderGroups() {
  for (const key of Object.keys(GROUPS)) $(`rs-${key}`).innerHTML = groupHtml(key);
}

function fillSimple() {
  for (const el of document.querySelectorAll("[data-k]")) {
    const [a, b] = el.dataset.k.split(".");
    const v = b ? data[a][b] : data[a];
    if (el.type === "checkbox") el.checked = !!v;
    else el.value = v ?? "";
  }
  $("rs-coding").innerHTML = CODING.map((id) => `<label class="param"><span class="param-label">${esc(getPlatform(id).name)}</span><input class="input" data-k="coding.${id}" value="${esc(data.coding[id])}" placeholder="Handle" autocomplete="off" spellcheck="false" /></label>`).join("");
  $("rs-art-source").innerHTML = FEED_SOURCES.map((s) => `<option value="${s.value}"${s.value === data.articles.source ? " selected" : ""}>${s.label}</option>`).join("");
}

/* ---------- Output ---------- */

function codingBadges() {
  return CODING.filter((id) => data.coding[id].trim()).map((id) => {
    const p = getPlatform(id);
    const h = data.coding[id].trim();
    return { id, name: p.name, href: p.profileUrl(h), img: cardUrl(ORIGIN, { platform: id, handle: h, type: "badge", theme: "light", params: {} }) };
  });
}

function skillsMd() {
  const groups = [["Languages", data.languages], ["Frameworks", data.frameworks], ["Tools", data.tools]].filter(([, v]) => list(v).length);
  if (!groups.length) return "";
  if (data.skillStyle === "card") {
    const items = groups.flatMap(([, v]) => list(v)).slice(0, 24);
    return `<img src="${cardUrl(ORIGIN, { type: "stack", theme: "light", params: { items, title: "Skills" } }, "light")}" alt="Skills: ${esc(items.join(", "))}" />`;
  }
  if (data.skillStyle === "badges") {
    const badge = (s) => `![${s}](https://img.shields.io/badge/${encodeURIComponent(s.replace(/-/g, "--").replace(/_/g, "__"))}-1f2937?style=flat-square)`;
    return groups.map(([label, v]) => `**${label}:** ${list(v).map(badge).join(" ")}`).join("  \n");
  }
  return groups.map(([label, v]) => `**${label}:** ${list(v).join(", ")}`).join("  \n");
}

/** One plain line of ratings for PDF resumes, like "Codeforces Expert (1734)". */
function ratingsLine() {
  return CODING.filter((id) => data.coding[id].trim())
    .map((id) => {
      const p = getPlatform(id);
      const s = live[id];
      if (!s) return `${p.name}: ${data.coding[id].trim()}`;
      if (typeof s.rating === "number") return `${p.name} ${s.rankLabel && !/rating/i.test(s.rankLabel) ? `${s.rankLabel} ` : ""}(${s.rating}${s.maxRating && s.maxRating > s.rating ? `, max ${s.maxRating}` : ""})`;
      const v = s.primary?.value ?? s.solved;
      return v ? `${p.name}: ${Number(v).toLocaleString("en-US")} ${s.primary?.label ?? "solved"}` : `${p.name}: ${s.handle}`;
    })
    .join(" · ");
}

function contactLinks() {
  return [
    data.email && [`📧 ${data.email}`, `mailto:${data.email}`],
    data.website && [`🌐 ${data.website.replace(/^https?:\/\//, "")}`, url(data.website)],
    data.linkedin && ["LinkedIn", /^https?:/i.test(data.linkedin) ? data.linkedin : `https://www.linkedin.com/in/${data.linkedin}`],
    data.github && ["GitHub", `https://github.com/${data.github.replace(/^@/, "")}`],
    data.x && ["X", `https://x.com/${data.x.replace(/^@/, "")}`],
    data.resumePdf && ["📄 Resume (PDF)", url(data.resumePdf)],
  ].filter(Boolean);
}

export function toMarkdown() {
  const out = [];
  const c = data.center;
  const name = data.name || "Your Name";
  const sub = [data.location, data.open].filter(Boolean).join(" · ");
  if (c) {
    out.push(`<h1 align="center">${esc(name)}</h1>`);
    if (data.headline || sub) out.push(`<p align="center">${data.headline ? `<b>${esc(data.headline)}</b>` : ""}${data.headline && sub ? "<br />" : ""}${esc(sub)}</p>`);
    const links = contactLinks();
    if (links.length) out.push(`<p align="center">\n  ${links.map(([t, h]) => `<a href="${esc(h)}">${esc(t)}</a>`).join(" · ")}\n</p>`);
    const badges = codingBadges();
    if (badges.length) out.push(`<p align="center">\n${badges.map((b) => `  <a href="${b.href}"><img src="${b.img}" alt="${esc(b.name)}" /></a>`).join("\n")}\n</p>`);
  } else {
    out.push(`# ${name}`);
    if (data.headline) out.push(`**${data.headline}**${sub ? `  \n${sub}` : ""}`);
    else if (sub) out.push(sub);
    const links = contactLinks();
    if (links.length) out.push(links.map(([t, h]) => `[${t}](${h})`).join(" · "));
    const badges = codingBadges();
    if (badges.length) out.push(badges.map((b) => `[![${b.name}](${b.img})](${b.href})`).join(" "));
  }
  out.push("");
  if (data.about.trim()) out.push("## About me", "", data.about.trim(), "");
  const exp = data.experience.filter((e) => e.role || e.org);
  if (exp.length) {
    out.push("## Experience", "");
    for (const e of exp) {
      out.push(`### ${[e.role, e.org].filter(Boolean).join(" · ")}`);
      const meta = [e.when, e.where].filter(Boolean).join(" · ");
      if (meta) out.push(`*${meta}*`, "");
      for (const p of lines(e.points)) out.push(`- ${p}`);
      out.push("");
    }
  }
  const projects = data.projects.filter((p) => p.name);
  if (projects.length) {
    out.push("## Projects", "");
    for (const p of projects) out.push(`- **${p.link ? `[${p.name}](${url(p.link)})` : p.name}**${p.about ? `: ${p.about}` : ""}${p.tech ? ` *(${p.tech})*` : ""}`);
    out.push("");
  }
  const skills = skillsMd();
  if (skills) out.push("## Skills", "", skills, "");
  const edu = data.education.filter((e) => e.degree || e.school);
  if (edu.length) {
    out.push("## Education", "");
    for (const e of edu) out.push(`- **${e.degree || e.school}**${e.degree && e.school ? `, ${e.school}` : ""}${e.when ? ` · ${e.when}` : ""}${e.grade ? ` · ${e.grade}` : ""}`);
    out.push("");
  }
  const ach = lines(data.achievements);
  if (ach.length) out.push("## Achievements", "", ...ach.map((a) => `- ${a}`), "");
  const badges = codingBadges();
  if (badges.length) {
    out.push("## Competitive programming", "");
    for (const b of badges.slice(0, 2)) {
      const p = getPlatform(b.id);
      const h = data.coding[b.id].trim();
      const light = cardUrl(ORIGIN, { platform: b.id, handle: h, type: "stats", theme: "light", params: {} });
      const dark = cardUrl(ORIGIN, { platform: b.id, handle: h, type: "stats", theme: "dark", params: {} });
      out.push(`<a href="${p.profileUrl(h)}"><picture><source media="(prefers-color-scheme: dark)" srcset="${dark}" /><img src="${light}" alt="${esc(h)} on ${esc(p.name)}" width="49%" /></picture></a>`);
    }
    out.push("");
  }
  if (data.articles.user.trim()) {
    const a = data.articles;
    const img = cardUrl(ORIGIN, { type: "articles", theme: "light", params: { source: a.source, user: a.user.trim(), count: 5, title: "Latest articles" } });
    const dark = cardUrl(ORIGIN, { type: "articles", theme: "dark", params: { source: a.source, user: a.user.trim(), count: 5, title: "Latest articles" } });
    out.push("## Latest articles", "", `<picture><source media="(prefers-color-scheme: dark)" srcset="${dark}" /><img src="${img}" alt="Latest articles" /></picture>`, "");
    if (a.links) out.push(BLOG_MARKERS, "");
  }
  out.push(`<sub>Resume made with <a href="${ORIGIN}/resume">Coder Stats Card</a></sub>`, "");
  return out.join("\n");
}

/* A small Markdown to HTML renderer, only for the Markdown this page writes. */
function inline(s) {
  return esc(s)
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" />')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
    .replace(/\*([^*]+)\*/g, "<i>$1</i>");
}
function preview(md) {
  const html = [];
  let inList = false;
  for (const raw of md.split("\n")) {
    const line = raw.trimEnd();
    const isItem = line.startsWith("- ");
    if (!isItem && inList) {
      html.push("</ul>");
      inList = false;
    }
    if (!line) continue;
    if (line.startsWith("<!--")) continue;
    if (line.trimStart().startsWith("<")) html.push(line);
    else if (line.startsWith("### ")) html.push(`<h3>${inline(line.slice(4))}</h3>`);
    else if (line.startsWith("## ")) html.push(`<h2>${inline(line.slice(3))}</h2>`);
    else if (line.startsWith("# ")) html.push(`<h1>${inline(line.slice(2))}</h1>`);
    else if (isItem) {
      if (!inList) html.push("<ul>");
      inList = true;
      html.push(`<li>${inline(line.slice(2))}</li>`);
    } else html.push(`<p>${inline(line.replace(/ {2}$/, ""))}</p>`);
  }
  if (inList) html.push("</ul>");
  return html.join("\n").replace(/  \n/g, "<br />");
}

let tab = "preview";
function render() {
  const md = toMarkdown();
  $("rs-code").textContent = md;
  // The preview's top heading is a lookalike, so the page keeps one real h1.
  $("rs-preview").innerHTML = preview(md).replace(/<h1\b([^>]*)>/g, '<p role="heading" aria-level="2" class="rs-h1"$1>').replace(/<\/h1>/g, "</p>");
  $("rs-code-box").hidden = tab !== "code";
  $("rs-preview").hidden = tab !== "preview";
  $("rs-line").textContent = ratingsLine() || "Add a coding handle to get a line like: Codeforces Expert (1734) · LeetCode Knight (1890)";
  const rss = rssFor(data.articles.source, data.articles.user);
  $("rs-workflow").hidden = !(data.articles.links && rss);
  if (rss) $("rs-yaml").textContent = blogWorkflow(rss);
  save();
}
let timer = 0;
const soon = () => {
  clearTimeout(timer);
  timer = setTimeout(render, 120);
};

/* ---------- Live ratings for the plain text line ---------- */

let lookup = 0;
async function loadRatings() {
  const run = ++lookup;
  const want = CODING.filter((id) => data.coding[id].trim());
  const res = await Promise.all(
    want.map((id) =>
      fetch(`/api/profile?platform=${id}&username=${encodeURIComponent(data.coding[id].trim())}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => [id, j?.stats ?? null])
        .catch(() => [id, null]),
    ),
  );
  if (run !== lookup) return;
  live = Object.fromEntries(res.filter(([, s]) => s));
  render();
}
let ratingTimer = 0;

/* ---------- Events ---------- */

const form = $("rs-form");
form.addEventListener("input", (e) => {
  const el = e.target;
  if (el.dataset.k) {
    const [a, b] = el.dataset.k.split(".");
    const v = el.type === "checkbox" ? el.checked : el.value;
    if (b) data[a][b] = v;
    else data[a] = v;
    if (a === "coding") {
      clearTimeout(ratingTimer);
      ratingTimer = setTimeout(loadRatings, 800);
    }
  } else if (el.dataset.g) data[el.dataset.g][Number(el.dataset.i)][el.dataset.f] = el.value;
  else return;
  soon();
});
form.addEventListener("click", (e) => {
  const add = e.target.closest("[data-add]");
  const rm = e.target.closest("[data-remove]");
  if (add) {
    const g = GROUPS[add.dataset.add];
    data[add.dataset.add].push(Object.fromEntries(g.fields.map(([f]) => [f, ""])));
  } else if (rm) {
    data[rm.dataset.remove].splice(Number(rm.dataset.i), 1);
  } else return;
  renderGroups();
  render();
});
for (const b of document.querySelectorAll("[data-rs-tab]")) {
  b.addEventListener("click", () => {
    tab = b.dataset.rsTab;
    for (const x of document.querySelectorAll("[data-rs-tab]")) x.setAttribute("aria-selected", String(x === b));
    render();
  });
}
async function copy(btn, text, label) {
  try {
    await navigator.clipboard.writeText(text);
    btn.textContent = "Copied";
  } catch {
    btn.textContent = "Select and copy";
  }
  setTimeout(() => (btn.textContent = label), 1600);
}
$("rs-copy").addEventListener("click", (e) => copy(e.currentTarget, toMarkdown(), "Copy Markdown"));
$("rs-copy-line").addEventListener("click", (e) => copy(e.currentTarget, ratingsLine(), "Copy"));
$("rs-copy-yaml").addEventListener("click", (e) => copy(e.currentTarget, $("rs-yaml").textContent, "Copy the workflow"));
$("rs-download").addEventListener("click", () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([toMarkdown()], { type: "text/markdown" }));
  a.download = "README.md";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
});
$("rs-example").addEventListener("click", () => {
  data = structuredClone(EXAMPLE);
  fillSimple();
  renderGroups();
  loadRatings();
  render();
});
$("rs-clear").addEventListener("click", () => {
  data = structuredClone(EMPTY);
  fillSimple();
  renderGroups();
  live = {};
  render();
});

setupTheme();
setupChrome();
fillSimple();
renderGroups();
render();
loadRatings();
