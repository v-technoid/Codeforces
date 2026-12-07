// Two small cards about where you're heading and what just happened:
//
// Goal: "Road to Expert". A progress bar from the start of your current rank to
// your target rating, with the rank bands on the way, how many points are
// left, and how many contests that is at your recent pace.
//
// Last contest: your most recent rated contest, big and clear: rating change,
// rank, old and new rating, and a note when you reached a new rank. Made for
// sharing after a round.
import { RANKS } from "../ranks.js";
import { emptyBody, escapeXml, fmt, frame, header, rankColor, truncate, FONT } from "./shared.js";

export const GOAL_HEIGHT = 210;
export const LAST_HEIGHT = 210;

export const GOAL_PARAMS = [
  { name: "target", label: "Target rating (0 for the next rank)", kind: "number", min: 0, max: 5000, default: 0 },
  { name: "label", label: "Your own goal line (optional)", kind: "text", maxLength: 40, default: "" },
];
export const GOAL_FIELDS = [{ id: "pace", label: "Contests to go at your pace" }];
export const LAST_FIELDS = [{ id: "trend", label: "Recent rating line" }];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const title = (s) => String(s).replace(/\b\w/g, (c) => c.toUpperCase());

function tierList(options) {
  return (options.tiers ?? RANKS).map((r) => ({ ...r, min: Number.isFinite(r.min) ? r.min : 0, name: title(r.name) }));
}
const tierAt = (tiers, v) => tiers.filter((t) => v >= t.min).pop() ?? tiers[0];

export function renderGoalCard(stats, options) {
  const { theme: t } = options;
  const hide = options.hide ?? new Set();
  const tiers = tierList(options);
  const colorAt = options.colorAt ?? ((v) => rankColor(v, t));
  const rating = stats.user.rating;
  const p = options.params ?? {};
  const W = 495;
  const H = GOAL_HEIGHT;
  const hasTiers = !!(options.tiers || !options.platformName);

  let body;
  let eyebrow = "GOAL";
  if (rating === undefined || rating === null) {
    body = emptyBody("Take part in a rated contest to set a rating goal.", 110);
  } else {
    const next = tiers.find((x) => x.min > rating);
    const target = p.target > 0 ? p.target : next?.min ?? Math.ceil((rating + 100) / 100) * 100;
    const targetTier = hasTiers ? tierAt(tiers, target) : null;
    eyebrow = p.label ? p.label.toUpperCase() : targetTier && targetTier.min === target ? `ROAD TO ${targetTier.name.toUpperCase()}` : `ROAD TO ${target}`;
    // Start the bar at your current rank's floor. On platforms whose first band
    // starts at 0 (like LeetCode), start from your lowest rating instead.
    let from = Math.min(tierAt(tiers, rating).min, rating);
    if (from <= 0) {
      const low = Math.min(rating, ...(stats.ratings ?? []).map((r) => r.newRating));
      from = Math.max(0, Math.floor(low / 100) * 100);
    }
    const reached = rating >= target;
    const left = Math.max(0, target - rating);
    const share = reached ? 1 : Math.max(0, Math.min(1, (rating - from) / Math.max(1, target - from)));

    // Pace: average change over the last five contests.
    const recent = (stats.ratings ?? []).slice(-5);
    const avg = recent.length ? recent.reduce((a, r) => a + (r.newRating - r.oldRating), 0) / recent.length : 0;
    const pace = reached
      ? "Goal reached. Time to set a new one."
      : avg > 1
        ? `About ${Math.ceil(left / avg)} contest${Math.ceil(left / avg) === 1 ? "" : "s"} at your recent pace (${avg >= 0 ? "+" : ""}${Math.round(avg)} a contest)`
        : "Keep going: your next good round moves this bar.";

    // The bar, colored by the rank bands it crosses.
    const bx = 25;
    const bw = W - 50;
    const by = 128;
    const x = (v) => bx + ((v - from) / Math.max(1, target - from)) * bw;
    const bands = tiers
      .filter((r, i) => (tiers[i + 1]?.min ?? Infinity) > from && r.min < target)
      .map((r) => {
        const i = tiers.indexOf(r);
        const a = Math.max(from, r.min);
        const b = Math.min(target, tiers[i + 1]?.min ?? target);
        return `<rect x="${x(a).toFixed(1)}" y="${by}" width="${Math.max(0, x(b) - x(a)).toFixed(1)}" height="12" fill="${t.dark ? r.dark : r.light}" opacity=".22"/>`;
      })
      .join("");
    const ticks = tiers
      .filter((r) => r.min > from && r.min < target)
      .map((r) => `<line x1="${x(r.min).toFixed(1)}" y1="${by - 4}" x2="${x(r.min).toFixed(1)}" y2="${by + 16}" stroke="${t.muted}" stroke-opacity=".45"/><text class="tick" x="${x(r.min).toFixed(1)}" y="${by + 30}" text-anchor="middle">${r.min}</text>`)
      .join("");
    const fillW = Math.max(6, share * bw);
    body = `<g transform="translate(${W - 25}, 40)" text-anchor="end">
    <text class="big" fill="${colorAt(target)}">${fmt(target)}</text>
    <text class="small" y="18">${targetTier && targetTier.min <= target && hasTiers ? escapeXml(targetTier.name) : "target"}</text>
  </g>
  <g transform="translate(25, 104)">
    <text class="now" fill="${colorAt(rating)}">${fmt(rating)}</text>
    <text class="text" x="${String(fmt(rating)).length * 13 + 8}" y="-1">${reached ? "reached" : `now · ${fmt(left)} to go`}</text>
  </g>
  <clipPath id="barclip"><rect x="${bx}" y="${by}" width="${bw}" height="12" rx="6"/></clipPath>
  <g clip-path="url(#barclip)">
    <rect x="${bx}" y="${by}" width="${bw}" height="12" fill="${t.track}"/>
    ${bands}
    <rect class="grow" x="${bx}" y="${by}" width="${fillW.toFixed(1)}" height="12" fill="${colorAt(rating)}"/>
  </g>
  ${ticks}
  <text class="tick" x="${bx}" y="${by + 30}">${from}</text>
  <text class="tick" x="${bx + bw}" y="${by + 30}" text-anchor="end">${target}</text>
  ${hide.has("pace") ? "" : `<text class="small" x="25" y="${H - 18}">${escapeXml(pace)}</text>`}`;
  }

  return frame({
    options,
    width: W,
    height: H,
    accent: options.color ?? colorAt(rating),
    title: `${stats.user.handle}, rating goal`,
    desc: rating === undefined ? "No rating yet" : `Rating ${rating}, goal ${p.target || "next rank"}`,
    css: `
    .big { font: 800 24px ${FONT}; }
    .now { font: 800 26px ${FONT}; }
    .tick { font: 600 9.5px ${FONT}; fill: ${t.muted}; }`,
    body: `${header(eyebrow, stats, t, options.color, !!options.platformName)}
  ${body}`,
  });
}

export function renderLastContestCard(stats, options) {
  const { theme: t } = options;
  const hide = options.hide ?? new Set();
  const tiers = tierList(options);
  const colorAt = options.colorAt ?? ((v) => rankColor(v, t));
  const list = stats.ratings ?? [];
  const last = list.at(-1);
  const W = 495;
  const H = LAST_HEIGHT;
  const hasTiers = !!(options.tiers || !options.platformName);

  let body = emptyBody("No rated contests yet. Your next one will show up here.", 110);
  if (last) {
    const delta = last.newRating - last.oldRating;
    const up = t.dark ? "#4ade80" : "#15803d";
    const down = t.dark ? "#f87171" : "#c42b2b";
    const before = tierAt(tiers, last.oldRating);
    const after = tierAt(tiers, last.newRating);
    const promoted = hasTiers && after.min > before.min;
    const date = last.ratingUpdateTimeSeconds
      ? (() => {
          const d = new Date(last.ratingUpdateTimeSeconds * 1000);
          return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
        })()
      : "";
    // The last ten ratings as a small line.
    const tail = list.slice(-10).map((r) => r.newRating);
    let trend = "";
    if (!hide.has("trend") && tail.length > 1) {
      const lo = Math.min(...tail);
      const hi = Math.max(...tail);
      const pts = tail.map((v, i) => `${(330 + (i / (tail.length - 1)) * 140).toFixed(1)},${(170 - ((v - lo) / Math.max(1, hi - lo)) * 34).toFixed(1)}`);
      trend = `<polyline class="draw" pathLength="1" points="${pts.join(" ")}" fill="none" stroke="${colorAt(last.newRating)}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
  <circle cx="470" cy="${pts.at(-1).split(",")[1]}" r="3.2" fill="${colorAt(last.newRating)}"/>`;
    }
    body = `<text class="contest" x="25" y="88">${escapeXml(truncate(last.contestName ?? "Rated contest", 52))}</text>
  <text class="small" x="25" y="104">${escapeXml([date, last.rank ? `rank ${fmt(last.rank)}` : ""].filter(Boolean).join(" · "))}</text>
  <text class="delta" x="25" y="152" fill="${delta >= 0 ? up : down}">${delta >= 0 ? "+" : ""}${delta}</text>
  <g transform="translate(${25 + String(Math.abs(delta)).length * 26 + 40}, 132)">
    <text class="label">RATING</text>
    <text class="value" y="20"><tspan fill="${colorAt(last.oldRating)}">${fmt(last.oldRating)}</tspan><tspan fill="${t.muted}"> → </tspan><tspan fill="${colorAt(last.newRating)}">${fmt(last.newRating)}</tspan></text>
  </g>
  ${promoted && after.min > 0 ? `<g transform="translate(25, ${H - 34})"><rect width="${after.name.length * 7 + 112}" height="22" rx="11" fill="${colorAt(last.newRating)}" fill-opacity=".16"/><text class="chip" x="11" y="15" fill="${colorAt(last.newRating)}">New rank: ${escapeXml(after.name)}</text></g>` : hasTiers && after.min > 0 ? `<text class="small" x="25" y="${H - 18}">${escapeXml(after.name)}${delta >= 0 ? "" : ", next round is a new chance"}</text>` : ""}
  ${trend}`;
  }

  return frame({
    options,
    width: W,
    height: H,
    accent: options.color ?? (last ? colorAt(last.newRating) : undefined),
    title: `${stats.user.handle}, last contest`,
    desc: last ? `${last.contestName}: ${last.newRating - last.oldRating >= 0 ? "+" : ""}${last.newRating - last.oldRating}, rating ${last.newRating}` : "No rated contests",
    css: `
    .contest { font: 700 14px ${FONT}; fill: ${t.text}; }
    .delta { font: 800 44px ${FONT}; letter-spacing: -1px; }
    .chip { font: 700 11px ${FONT}; }`,
    body: `${header("LAST CONTEST", stats, t, options.color, !!options.platformName)}
  ${body}`,
  });
}
