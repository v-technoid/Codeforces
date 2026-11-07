// Skyline: your year of submissions as a small 3D city. Each day is a column on
// a tilted grid, taller the more you submitted, and the columns rise in a wave
// when the card loads. The busiest day gets a soft glow and a label.
import { emptyBody, escapeXml, fmt, frame, header, rankColor, FONT } from "./shared.js";

export const SKYLINE_WIDTH = 880;
export const SKYLINE_HEIGHT = 500;

export const SKYLINE_FIELDS = [
  { id: "summary", label: "Totals in the corner" },
  { id: "best", label: "Busiest day label" },
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Mixes a #rrggbb color toward black (amount above 0) or white (below 0). */
function shade(hex, amount) {
  const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})/i.exec(hex);
  if (!m) return hex;
  const to = amount > 0 ? 0 : 255;
  const k = Math.abs(amount);
  return `#${m
    .slice(1, 4)
    .map((h) => Math.round(parseInt(h, 16) * (1 - k) + to * k).toString(16).padStart(2, "0"))
    .join("")}`;
}

export function renderSkylineCard(stats, options) {
  const { theme: t, animate = true } = options;
  const hide = options.hide ?? new Set();
  const color = options.color ?? rankColor(stats.user.rating, t);
  const a = stats.activity;
  const W = SKYLINE_WIDTH;

  let body = emptyBody("Submission activity couldn't be loaded right now.", 140);
  if (a) {
    const weeks = Math.ceil(a.counts.length / 7);
    // A tilted (dimetric) grid: weeks run toward the right, days toward the front.
    const ax = 11.0; // screen x per grid step
    const ay = 5.4; // screen y per grid step
    const maxH = 66;
    const ox = Math.round((W - (weeks + 7) * ax) / 2 + 7 * ax);
    const oy = 96 + maxH;
    const P = (u, v, h = 0) => [ox + (u - v) * ax, oy + (u + v) * ay - h];
    const pts = (list) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

    const max = Math.max(1, ...a.counts);
    // Square root keeps light days visible next to very busy ones.
    const heightOf = (c) => (c > 0 ? 3 + Math.pow(c / max, 0.85) * (maxH - 3) : 0);
    // Quiet days are pale, busy days full color, so the city has depth.
    const tint = (c) => Math.pow(c / max, 0.6);
    const startMs = Date.parse(`${a.start}T00:00:00Z`);
    let best = { c: 0, i: -1 };
    a.counts.forEach((c, i) => {
      if (c > best.c) best = { c, i };
    });

    const g = 0.14; // gap around each column

    // Back to front, so nearer columns cover farther ones.
    const cells = [];
    for (let w = 0; w < weeks; w++) {
      for (let d = 0; d < 7; d++) {
        const i = w * 7 + d;
        if (i < a.counts.length) cells.push({ w, d, i, c: a.counts[i] });
      }
    }
    cells.sort((p, q) => p.w + p.d - (q.w + q.d) || p.w - q.w);

    const bars = cells
      .map(({ w, d, i, c }) => {
        const u0 = w + g;
        const u1 = w + 1 - g;
        const v0 = d + g;
        const v1 = d + 1 - g;
        if (c === 0) return `<polygon points="${pts([P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)])}" fill="${t.track}"/>`;
        const h = heightOf(c);
        const cls = i === best.i ? "bar peak" : "bar";
        const base = shade(color, -0.62 * (1 - tint(c))); // pale toward white for quiet days
        const top = t.dark ? shade(base, 0.08 * (1 - tint(c))) : base;
        const left = shade(base, 0.22);
        const right = shade(base, 0.42);
        const delay = Math.round((w + d) * 22);
        return `<g class="${cls}" style="animation-delay:${delay}ms">
      <polygon points="${pts([P(u0, v1), P(u1, v1), P(u1, v1, h), P(u0, v1, h)])}" fill="${left}"/>
      <polygon points="${pts([P(u1, v0), P(u1, v1), P(u1, v1, h), P(u1, v0, h)])}" fill="${right}"/>
      <polygon points="${pts([P(u0, v0, h), P(u1, v0, h), P(u1, v1, h), P(u0, v1, h)])}" fill="${top}"/>
    </g>`;
      })
      .join("");

    // Month names along the back edge.
    const months = [];
    let last = -1;
    for (let w = 0; w < weeks - 2; w++) {
      const m = new Date(startMs + w * 7 * 86400000).getUTCMonth();
      if (m !== last) {
        const [x, y] = P(w + 0.5, -0.6);
        months.push(`<text class="axis" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle">${MONTHS[m]}</text>`);
        last = m;
      }
    }

    let bestLabel = "";
    if (!hide.has("best") && best.i >= 0) {
      const day = new Date(startMs + best.i * 86400000);
      const text = `Busiest day: ${best.c} submissions on ${MONTHS[day.getUTCMonth()]} ${day.getUTCDate()} (the glowing column)`;
      bestLabel = `<text class="best bestlabel" x="25" y="${SKYLINE_HEIGHT - 18}">${escapeXml(text)}</text>`;
    }

    const summary = hide.has("summary")
      ? ""
      : `<g transform="translate(${W - 25}, 40)" text-anchor="end">
    <text class="now" fill="${color}">${fmt(a.total)}</text>
    <text class="small" y="18">submissions in the last year, ${fmt(a.activeDays)} active days</text>
  </g>`;

    body = `${summary}
  ${months.join("")}
  ${bars}
  ${bestLabel}`;
  }

  return frame({
    options,
    width: W,
    height: SKYLINE_HEIGHT,
    accent: color,
    title: `${stats.user.handle} year of submissions as a 3D skyline`,
    desc: a ? `${a.total} submissions on ${a.activeDays} days in the last year, drawn as 3D columns` : "Activity unavailable",
    css: `
    .now { font: 800 22px ${FONT}; }
    .axis { font: 500 10px ${FONT}; fill: ${t.muted}; }
    .best { font: 700 11px ${FONT}; fill: ${t.text}; }
    ${
      animate
        ? `.bar { transform-box: fill-box; transform-origin: 50% 100%; animation: rise .9s cubic-bezier(.2,.9,.3,1.15) both; }
    @keyframes rise { from { transform: scaleY(0.04); opacity: .2; } to { transform: none; opacity: 1; } }
    .peak { filter: drop-shadow(0 0 6px ${color}); }
    .bestlabel { opacity: 0; animation: show .5s ease 2.2s forwards; }
    @keyframes show { to { opacity: 1; } }
    @media (prefers-reduced-motion: reduce) { .bar, .bestlabel { animation: none; opacity: 1; } }`
        : ""
    }`,
    body: `${header(options.eyebrow ?? "YEAR IN 3D", stats, t, options.color, !!options.color)}
  ${body}`,
  });
}
