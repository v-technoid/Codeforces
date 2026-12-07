// Year in code: your coding year on one card, like a year in review.
// The headline is how many problems you solved that year (Codeforces) or how
// many submissions you made (other platforms), with active days, your longest
// streak, the busiest month and day, rating change, and a bar for each month.
//
// It reads the same daily activity as the heatmap, which covers the last 12
// months. A year that started before that window says so in a footnote.
import { emptyBody, escapeXml, fmt, frame, header, rankColor, FONT } from "./shared.js";

export const YEAR_WIDTH = 880;
export const YEAR_HEIGHT = 330;

export const YEAR_FIELDS = [
  { id: "rating", label: "Rating change" },
  { id: "best", label: "Busiest day" },
];

const THIS_YEAR = new Date().getUTCFullYear();

export const YEAR_PARAMS = [
  { name: "year", label: "Year", kind: "number", min: 2010, max: 2100, default: THIS_YEAR, hint: "The cards keep the last 12 months, so the current year (or last year in January) works best." },
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_MS = 86400000;
const dayName = (ms) => {
  const d = new Date(ms);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
};

/** Everything the card shows, worked out from the activity grid and rating history. */
export function yearSummary(stats, year) {
  const a = stats.activity;
  if (!a) return null;
  const startMs = Date.parse(`${a.start}T00:00:00Z`);
  // The last day of the activity grid is "today" for this data.
  const now = new Date(startMs + (a.counts.length - 1) * DAY_MS);
  const solvedMode = Array.isArray(a.solved);
  const series = solvedMode ? a.solved : a.counts;
  const months = new Array(12).fill(0);
  const yearStart = Date.UTC(year, 0, 1);
  const yearEnd = Date.UTC(year + 1, 0, 1);
  let total = 0;
  let submissions = 0;
  let active = 0;
  let run = 0;
  let longest = { length: 0, end: 0 };
  let best = { count: 0, ms: 0 };
  let firstMs = null;
  let lastMs = null;
  let counted = 0; // days of this year inside the activity window
  for (let i = 0; i < a.counts.length; i++) {
    const ms = startMs + i * DAY_MS;
    if (ms < yearStart || ms >= yearEnd) continue;
    firstMs ??= ms;
    lastMs = ms;
    counted++;
    const n = series[i] ?? 0;
    const subs = a.counts[i] ?? 0;
    total += n;
    submissions += subs;
    months[new Date(ms).getUTCMonth()] += n;
    if (subs > 0) {
      active++;
      run++;
      if (run > longest.length) longest = { length: run, end: ms };
    } else run = 0;
    if (n > best.count) best = { count: n, ms };
  }
  if (firstMs === null) return { empty: true, year };

  // Rating change: from the rating before the first rated contest of the year
  // to the rating after the last one.
  const rated = (stats.ratings ?? []).filter((r) => {
    const t = (r.ratingUpdateTimeSeconds ?? 0) * 1000;
    return t >= yearStart && t < yearEnd;
  });
  const rating = rated.length ? { from: rated[0].oldRating, to: rated.at(-1).newRating, contests: rated.length } : null;

  const busiest = months.reduce((b, v, i) => (v > months[b] ? i : b), 0);
  const daysSoFar = counted;
  return {
    year,
    solvedMode,
    total,
    submissions,
    active,
    daysSoFar,
    longest: longest.length ? { length: longest.length, from: longest.end - (longest.length - 1) * DAY_MS, to: longest.end } : null,
    best: best.count ? best : null,
    months,
    busiest: months[busiest] ? busiest : -1,
    rating,
    partialFrom: firstMs > yearStart ? firstMs : null,
    lastMs,
    currentMonth: year === now.getUTCFullYear() ? now.getUTCMonth() : year < now.getUTCFullYear() ? 11 : -1,
  };
}

export function renderYearCard(stats, options) {
  const { theme: t, animate = true } = options;
  const hide = options.hide ?? new Set();
  const color = options.color ?? rankColor(stats.user.rating, t);
  const year = options.params?.year ?? THIS_YEAR;
  const s = yearSummary(stats, year);
  const W = YEAR_WIDTH;
  const H = YEAR_HEIGHT;

  let body;
  if (!s) body = emptyBody("Submission activity couldn't be loaded right now.", 120);
  else if (s.empty) body = emptyBody(`No activity for ${year} yet. Cards keep the last 12 months, so try ${THIS_YEAR}.`, 120);
  else {
    const what = s.solvedMode ? "problems solved" : "submissions";
    // Left: the headline number and four facts.
    const facts = [
      ["ACTIVE DAYS", `${fmt(s.active)}`, `of ${s.daysSoFar} days`],
      ["LONGEST STREAK", s.longest ? `${s.longest.length} day${s.longest.length === 1 ? "" : "s"}` : "None", s.longest && s.longest.length > 1 ? `${dayName(s.longest.from)} to ${dayName(s.longest.to)}` : s.longest ? dayName(s.longest.from) : ""],
      ["BUSIEST MONTH", s.busiest >= 0 ? MONTHS[s.busiest] : "None", s.busiest >= 0 ? `${fmt(s.months[s.busiest])} ${what}` : ""],
    ];
    if (!hide.has("rating") && s.rating) {
      const d = s.rating.to - s.rating.from;
      facts.push(["RATING", `${fmt(s.rating.from)} → ${fmt(s.rating.to)}`, `${d >= 0 ? "+" : ""}${d} in ${s.rating.contests} contest${s.rating.contests === 1 ? "" : "s"}`]);
    } else if (!hide.has("best") && s.best) {
      facts.push(["BUSIEST DAY", dayName(s.best.ms), `${fmt(s.best.count)} ${what}`]);
    } else if (s.solvedMode) {
      facts.push(["SUBMISSIONS", fmt(s.submissions), "including retries"]);
    }
    const factSvg = facts
      .map(([label, value, sub], i) => {
        const x = 25 + (i % 2) * 165;
        const y = 168 + Math.floor(i / 2) * 64;
        return `<g transform="translate(${x}, ${y})" class="fade" style="animation-delay:${0.35 + i * 0.12}s">
      <text class="label">${label}</text>
      <text class="value" y="21">${escapeXml(value)}</text>
      <text class="small" y="37">${escapeXml(sub)}</text>
    </g>`;
      })
      .join("");

    // Right: a bar per month. Months still to come are shown as empty slots.
    const gx = 400;
    const gw = W - gx - 30;
    const gTop = 92;
    const gBottom = 262;
    const slot = gw / 12;
    const bw = Math.min(30, slot * 0.62);
    const max = Math.max(1, ...s.months);
    const bars = s.months
      .map((v, i) => {
        const x = gx + i * slot + (slot - bw) / 2;
        const future = s.currentMonth >= 0 && i > s.currentMonth;
        const h = v > 0 ? Math.max(4, (v / max) * (gBottom - gTop - 18)) : 0;
        const peak = i === s.busiest;
        const bar = future
          ? `<rect x="${x.toFixed(1)}" y="${gBottom - 4}" width="${bw.toFixed(1)}" height="4" rx="2" fill="${t.track}" opacity=".6"/>`
          : `<rect class="bar" style="animation-delay:${0.2 + i * 0.05}s" x="${x.toFixed(1)}" y="${(gBottom - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="4" fill="${color}" fill-opacity="${peak ? 1 : 0.38 + 0.5 * (v / max)}"/>${h ? "" : `<rect x="${x.toFixed(1)}" y="${gBottom - 3}" width="${bw.toFixed(1)}" height="3" rx="1.5" fill="${t.track}"/>`}`;
        const num = v > 0 && !future ? `<text class="bnum${peak ? " peak" : ""} fade" style="animation-delay:${0.7 + i * 0.05}s" x="${(x + bw / 2).toFixed(1)}" y="${(gBottom - h - 6).toFixed(1)}" text-anchor="middle">${fmt(v)}</text>` : "";
        const month = `<text class="axis${peak ? " peak" : ""}" x="${(x + bw / 2).toFixed(1)}" y="${gBottom + 16}" text-anchor="middle">${MONTHS[i]}</text>`;
        return bar + num + month;
      })
      .join("");

    // The exact days counted, shown under the year, and when the card was made.
    const from = s.partialFrom ?? Date.UTC(year, 0, 1);
    const range = `${dayName(from)} to ${dayName(s.lastMs)}, ${year}`;
    const clock = new Date();
    const time = `${String(clock.getUTCHours()).padStart(2, "0")}:${String(clock.getUTCMinutes()).padStart(2, "0")} UTC`;
    const lastYear = new Date(s.lastMs).getUTCFullYear();
    const note = s.partialFrom
      ? `Counted from ${dayName(s.partialFrom)}: cards keep the last 12 months`
      : year < lastYear
        ? `Full year · made ${dayName(s.lastMs)}, ${lastYear}`
        : `Updated ${dayName(s.lastMs)}, ${year} · ${time} · refreshes every 30 min`;

    body = `<g transform="translate(${W - 25}, 40)" text-anchor="end">
    <text class="year" fill="${color}">${year}</text>
    <text class="small" y="20">${escapeXml(range)}</text>
  </g>
  <g transform="translate(25, 104)" class="fade" style="animation-delay:.15s">
    <text class="big" fill="${color}">${fmt(s.total)}</text>
    <text class="text" y="24">${what} in ${year}</text>
  </g>
  ${factSvg}
  <line x1="${gx - 20}" y1="${gTop - 6}" x2="${gx - 20}" y2="${gBottom + 18}" stroke="${t.border}"/>
  ${bars}
  <text class="small" x="${W - 25}" y="${H - 16}" text-anchor="end">${escapeXml(note)}</text>`;
  }

  return frame({
    options,
    width: W,
    height: H,
    accent: color,
    title: `${stats.user.handle}, ${year} in code`,
    desc: s && !s.empty ? `${s.total} ${s.solvedMode ? "problems solved" : "submissions"} in ${year} on ${s.active} active days` : `No activity for ${year}`,
    css: `
    .big { font: 800 44px ${FONT}; letter-spacing: -1px; }
    .year { font: 800 26px ${FONT}; opacity: .9; }
    .axis { font: 600 10.5px ${FONT}; fill: ${t.muted}; }
    .bnum { font: 700 10px ${FONT}; fill: ${t.muted}; }
    .peak { fill: ${t.text}; font-weight: 800; }
    ${animate ? `.bar { transform-box: fill-box; transform-origin: 50% 100%; animation: rise .9s cubic-bezier(.2,.9,.3,1.1) both; }
    @keyframes rise { from { transform: scaleY(0); } to { transform: scaleY(1); } }
    @media (prefers-reduced-motion: reduce) { .bar { animation: none; } }` : ""}`,
    body: `${header(options.eyebrow ?? "YEAR IN CODE", stats, t, options.color, !!options.color)}
  ${body}`,
  });
}
