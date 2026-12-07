// Latest articles: your newest posts from dev.to, Medium, Hashnode, Substack or
// any RSS feed, so your README always shows what you wrote last.
//   /api/card?type=articles&source=devto&user=ben
//   /api/card?type=articles&source=rss&user=https://you.com/rss.xml&count=3
//
// GitHub shows cards as images, so the titles can't be clicked one by one: the
// card links to your blog. For clickable titles the site also offers a small
// GitHub Action that writes the list into your README as links.
import { FEED_SOURCES } from "../feeds.js";
import { escapeXml, frame, truncate, FONT } from "./shared.js";

export const ARTICLES_PARAMS = [
  { name: "source", label: "Where you write", kind: "choice", default: "devto", options: FEED_SOURCES.map(({ value, label }) => ({ value, label })) },
  { name: "user", label: "Username, blog or feed address", kind: "text", maxLength: 200, default: "", hint: FEED_SOURCES.map((s) => `${s.label}: ${s.hint.toLowerCase()}`).join(". ") + "." },
  { name: "count", label: "How many", kind: "number", min: 1, max: 5, default: 5 },
  { name: "title", label: "Title", kind: "text", maxLength: 40, default: "Latest articles" },
];
export const ARTICLES_FIELDS = [
  { id: "date", label: "Dates" },
  { id: "meta", label: "Reading time and reactions" },
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const SAMPLE = [
  { title: "How I reached Expert on Codeforces in six months", date: "2026-11-28", meta: "7 min read · 214 reactions" },
  { title: "Dynamic programming patterns I wish I knew earlier", date: "2026-11-12", meta: "9 min read · 168 reactions" },
  { title: "Segment trees, explained with pictures", date: "2026-10-30", meta: "6 min read · 97 reactions" },
  { title: "My LeetCode routine before interviews", date: "2026-10-14", meta: "5 min read · 143 reactions" },
  { title: "What 100 contests taught me about pressure", date: "2026-09-27", meta: "4 min read · 88 reactions" },
];

export const articlesHeight = (n) => 92 + Math.max(1, n) * 44 + 8;

export function renderArticlesCard(data, options) {
  const { theme: t } = options;
  const hide = options.hide ?? new Set();
  const p = options.params ?? {};
  const count = p.count ?? 5;
  const items = (data?.items ?? SAMPLE).slice(0, count);
  const source = data?.name ?? FEED_SOURCES.find((s) => s.value === p.source)?.label ?? "Blog";
  const W = 495;
  const H = articlesHeight(items.length);
  const accent = t.title;

  const rows = items
    .map((a, i) => {
      const y = 96 + i * 44;
      const d = a.date ? new Date(a.date) : null;
      const day = d && !Number.isNaN(d.getTime()) && !hide.has("date");
      const tx = day ? 82 : 25;
      return `<g class="fade" style="animation-delay:${0.1 + i * 0.08}s">
    ${day ? `<rect x="25" y="${y - 14}" width="44" height="36" rx="8" fill="${accent}" fill-opacity=".12"/>
    <text class="dd" x="47" y="${y + 3}" text-anchor="middle" fill="${accent}">${d.getUTCDate()}</text>
    <text class="mm" x="47" y="${y + 15}" text-anchor="middle">${MONTHS[d.getUTCMonth()].toUpperCase()} ${String(d.getUTCFullYear()).slice(2)}</text>` : ""}
    <text class="atitle" x="${tx}" y="${y + (a.meta && !hide.has("meta") ? 1 : 7)}">${escapeXml(truncate(a.title, day ? 52 : 60))}</text>
    ${a.meta && !hide.has("meta") ? `<text class="small" x="${tx}" y="${y + 16}">${escapeXml(a.meta)}</text>` : ""}
  </g>`;
    })
    .join("");

  return frame({
    options,
    width: W,
    height: H,
    accent,
    title: `${p.title || "Latest articles"} on ${source}`,
    desc: items.map((a) => a.title).join(". ") || "No articles yet",
    css: `
    .ttl { font: 700 17px ${FONT}; fill: ${t.title}; }
    .atitle { font: 600 13px ${FONT}; fill: ${t.text}; }
    .dd { font: 800 14px ${FONT}; }
    .mm { font: 700 7.5px ${FONT}; letter-spacing: .5px; fill: ${t.muted}; }`,
    body: `<g transform="translate(25, 32)">
    <text class="eyebrow">${escapeXml(source.toUpperCase())}</text>
    <text class="ttl" y="23">${escapeXml(truncate(p.title || "Latest articles", 40))}</text>
  </g>
  ${rows || `<text class="text" x="25" y="110">No articles yet. New posts show up here on their own.</text>`}`,
  });
}
