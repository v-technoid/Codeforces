// Leaderboard: up to ten people on one platform, ranked. Made for coding clubs,
// college groups and friends who practice together.
//   /api/card?type=leaderboard&platform=codeforces&users=tourist,jiangly,Benq&title=Our+club
//
// data: { platform, rows: [{ handle, stats } | { handle, error }] }
import { getPlatform, PLATFORMS, tierFor } from "../platforms/index.js";
import { rankForRating } from "../ranks.js";
import { escapeXml, fmt, frame, truncate, FONT } from "./shared.js";

export const LEADERBOARD_PARAMS = [
  { name: "users", label: "Handles (up to 10)", kind: "list", separator: ",", maxItems: 10, maxLength: 40, default: ["tourist", "jiangly", "Benq"], hint: "Separate handles with commas." },
  { name: "title", label: "Title", kind: "text", maxLength: 40, default: "Leaderboard" },
  {
    name: "platform",
    label: "Platform",
    kind: "choice",
    default: "codeforces",
    options: PLATFORMS.map((p) => ({ value: p.id, label: p.name })),
  },
];
export const LEADERBOARD_FIELDS = [{ id: "solved", label: "Problems solved" }];

export const leaderboardHeight = (n) => 92 + Math.max(1, n) * 32 + 14;

/** The number people are ranked by: rating if the platform has one, otherwise its main number. */
export function scoreOf(stats) {
  if (!stats) return -Infinity;
  if (typeof stats.rating === "number") return stats.rating;
  const v = Number(stats.primary?.value ?? stats.solved);
  return Number.isFinite(v) ? v : -Infinity;
}

function sampleRows(platform, users) {
  return users.map((handle, i) => {
    const rating = platform.tiers ? 2100 - i * 170 + ((handle.length * 37) % 90) : undefined;
    const tier = rating !== undefined ? tierFor(platform, rating) : null;
    return { handle, stats: { handle, rating, rankLabel: tier?.name, solved: 900 - i * 110, primary: { label: "solved", value: 900 - i * 110 } } };
  });
}

export function renderLeaderboardCard(data, options) {
  const { theme: t } = options;
  const hide = options.hide ?? new Set();
  const platform = getPlatform(data?.platform ?? options.params?.platform) ?? getPlatform("codeforces");
  // Without data (the page preview), draw made up numbers for the handles given.
  const rowsIn = data?.rows ?? sampleRows(platform, options.params?.users ?? []);
  const rows = [...rowsIn].sort((a, b) => scoreOf(b.stats) - scoreOf(a.stats));
  const W = 495;
  const H = leaderboardHeight(rows.length);
  const rated = rows.some((r) => typeof r.stats?.rating === "number");
  const label = rated ? "RATING" : (rows.find((r) => r.stats?.primary)?.stats.primary.label ?? "SOLVED").toUpperCase();
  const best = Math.max(1, ...rows.map((r) => scoreOf(r.stats)).filter(Number.isFinite));
  const colorOf = (s) => {
    if (!s) return t.muted;
    const tier = tierFor(platform, s.rating) ?? (platform.id === "codeforces" && s.rating !== undefined ? rankForRating(s.rating) : null);
    const c = tier ?? s.rankColor ?? platform.accent;
    return t.dark ? c.dark : c.light;
  };
  const medal = ["#e0a400", "#9aa4b2", "#c27a3a"];

  const list = rows
    .map((r, i) => {
      const y = 100 + i * 32;
      const s = r.stats;
      const score = scoreOf(s);
      const color = colorOf(s);
      const barW = s && Number.isFinite(score) ? Math.max(4, (score / best) * 150) : 0;
      const place = i < 3 && s ? `<circle cx="34" cy="${y - 4}" r="10" fill="${medal[i]}" fill-opacity=".2"/><text class="place" x="34" y="${y}" text-anchor="middle" fill="${medal[i]}">${i + 1}</text>` : `<text class="place" x="34" y="${y}" text-anchor="middle" fill="${t.muted}">${i + 1}</text>`;
      if (!s) {
        return `${place}<text class="name" x="56" y="${y}" fill="${t.muted}">${escapeXml(truncate(r.handle, 18))}</text><text class="small" x="${W - 25}" y="${y}" text-anchor="end">couldn't load</text>`;
      }
      const sub = [s.rankLabel, !hide.has("solved") && rated && s.solved ? `${fmt(s.solved)} solved` : ""].filter(Boolean).join(" · ");
      return `<g class="fade" style="animation-delay:${0.1 + i * 0.07}s">
    ${place}
    <text class="name" x="56" y="${y - 2}" fill="${color}">${escapeXml(truncate(s.handle ?? r.handle, 18))}</text>
    <text class="small" x="56" y="${y + 11}">${escapeXml(truncate(sub, 30))}</text>
    <rect x="${W - 25 - 60 - 150}" y="${y - 9}" width="150" height="7" rx="3.5" fill="${t.track}"/>
    <rect class="grow" style="animation-delay:${0.2 + i * 0.07}s" x="${W - 25 - 60 - 150}" y="${y - 9}" width="${barW.toFixed(1)}" height="7" rx="3.5" fill="${color}"/>
    <text class="score" x="${W - 25}" y="${y - 2}" text-anchor="end" fill="${color}">${fmt(score)}</text>
  </g>`;
    })
    .join("");

  const title = options.params?.title || "Leaderboard";
  return frame({
    options,
    width: W,
    height: H,
    accent: t.dark ? platform.accent.dark : platform.accent.light,
    title: `${title}: ${platform.name} leaderboard`,
    desc: rows.map((r, i) => `${i + 1}. ${r.handle}${r.stats ? ` ${scoreOf(r.stats)}` : ""}`).join(", "),
    css: `
    .ttl { font: 700 17px ${FONT}; fill: ${t.title}; }
    .place { font: 800 12px ${FONT}; }
    .name { font: 700 13.5px ${FONT}; }
    .score { font: 800 14px ${FONT}; }`,
    body: `<g transform="translate(25, 32)">
    <text class="eyebrow">${escapeXml(platform.name.toUpperCase())} LEADERBOARD</text>
    <text class="ttl" y="23">${escapeXml(truncate(title, 40))}</text>
  </g>
  <text class="label" x="${W - 25}" y="76" text-anchor="end">${escapeXml(label)}</text>
  ${list || `<text class="text" x="25" y="110">Add handles with &amp;users=a,b,c</text>`}`,
  });
}
