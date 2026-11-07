// Snake: a snake winds through your submission heatmap, column by column, and
// eats each day you were active at the moment its head reaches it. When it
// leaves the grid, the squares come back and it starts again.
//
// Everything moves with SVG animation tags (animateMotion and animate), which
// GitHub, Chrome, Firefox and Safari all play inside an <img>.
import { emptyBody, fmt, frame, header, rankColor, FONT } from "./shared.js";

export const SNAKE_WIDTH = 880;
export const SNAKE_HEIGHT = 222;

export const SNAKE_FIELDS = [{ id: "summary", label: "Totals in the corner" }];

const STEP = 15; // distance between cell centers
const SIZE = 11.5;
const SEGMENTS = 7; // head plus body pieces
const CELL_TIME = 0.034; // seconds the head spends crossing one cell
const PAUSE = 1.6; // empty grid after the snake leaves, before the squares come back

export function renderSnakeCard(stats, options) {
  const { theme: t, animate = true } = options;
  const hide = options.hide ?? new Set();
  const color = options.color ?? rankColor(stats.user.rating, t);
  const a = stats.activity;
  const W = SNAKE_WIDTH;

  let body = emptyBody("Submission activity couldn't be loaded right now.", 120);
  if (a) {
    const weeks = Math.ceil(a.counts.length / 7);
    const gx = Math.round((W - weeks * STEP) / 2);
    const gy = 84;
    const center = (w, d) => [gx + w * STEP + SIZE / 2, gy + d * STEP + SIZE / 2];

    // Same relative levels as the heatmap card.
    const sorted = a.counts.filter((c) => c > 0).sort((x, y) => x - y);
    const q = (p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] ?? 1;
    const cuts = [q(0.25), q(0.5), q(0.75)];
    const level = (c) => (c === 0 ? 0 : c <= cuts[0] ? 1 : c <= cuts[1] ? 2 : c <= cuts[2] ? 3 : 4);
    const opacity = [0, 0.32, 0.52, 0.76, 1];

    // The route: in from the left, down the first column, up the next, and so on,
    // then out to the right. Each cell is one STEP along the route.
    const order = [];
    for (let w = 0; w < weeks; w++) {
      const days = [0, 1, 2, 3, 4, 5, 6].filter((d) => w * 7 + d < a.counts.length);
      for (const d of w % 2 === 0 ? days : days.reverse()) order.push([w, d]);
    }
    const lead = (SEGMENTS + 2) * STEP; // room off to the left for the body to wait in
    const [fx, fy] = center(...order[0]);
    const [lx, ly] = center(...order[order.length - 1]);
    const exitY = ly;
    const points = [[fx - lead, fy], ...order.map(([w, d]) => center(w, d)), [lx + lead, exitY]];
    const path = `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`;

    // Timing: distance along the route, at a steady speed.
    const total = lead * 2 + (order.length - 1) * STEP;
    const travel = (total / STEP) * CELL_TIME;
    const lag = CELL_TIME * 1.15; // each body piece trails the one ahead by about a cell
    const D = travel + lag * SEGMENTS + PAUSE;
    const kt = (x) => Math.min(1, Math.max(0, x / D)).toFixed(4);
    // When the head (which starts moving at time 0) reaches cell i of the route.
    const reach = (i) => ((lead + i * STEP) / total) * travel;

    const cells = [];
    order.forEach(([w, d], i) => {
      const c = a.counts[w * 7 + d];
      const lv = level(c);
      const x = gx + w * STEP;
      const y = gy + d * STEP;
      cells.push(`<rect x="${x}" y="${y}" width="${SIZE}" height="${SIZE}" rx="2.5" fill="${t.track}"/>`);
      if (lv === 0) return;
      const at = reach(i);
      const eat = animate
        ? `<animate attributeName="opacity" values="1;1;0;0" keyTimes="0;${kt(at)};${kt(at + 0.06)};1" dur="${D.toFixed(2)}s" repeatCount="indefinite"/>`
        : "";
      cells.push(`<rect x="${x}" y="${y}" width="${SIZE}" height="${SIZE}" rx="2.5" fill="${color}" fill-opacity="${opacity[lv]}">${eat}</rect>`);
    });

    // The snake: round pieces that get smaller toward the tail. Each one waits at
    // the start of the route, then travels it a little after the piece ahead.
    const pieces = [];
    for (let k = SEGMENTS - 1; k >= 0; k--) {
      const r = 6.6 - k * 0.55;
      const start = k * lag;
      const motion = animate
        ? `<animateMotion keyPoints="0;0;1;1" keyTimes="0;${kt(start)};${kt(start + travel)};1" calcMode="linear" dur="${D.toFixed(2)}s" repeatCount="indefinite"><mpath href="#route" xlink:href="#route"/></animateMotion>`
        : "";
      // Without animation, park the snake halfway along the grid.
      const still = animate ? "" : (() => { const [x, y] = center(...order[Math.max(0, Math.floor(order.length / 2) - k)]); return ` cx="${x}" cy="${y}"`; })();
      pieces.push(`<circle r="${r.toFixed(1)}"${still} fill="url(#snakeGrad)"${k === 0 ? ` stroke="${t.background}" stroke-width="1.5"` : ""}>${motion}</circle>`);
    }
    // Eyes ride along with the head.
    const eyes = animate
      ? `<g><animateMotion keyPoints="0;1;1" keyTimes="0;${kt(travel)};1" calcMode="linear" rotate="auto" dur="${D.toFixed(2)}s" repeatCount="indefinite"><mpath href="#route" xlink:href="#route"/></animateMotion>
      <circle cx="2.4" cy="-2.4" r="1.5" fill="${t.background}"/><circle cx="2.4" cy="2.4" r="1.5" fill="${t.background}"/></g>`
      : "";

    const summary = hide.has("summary")
      ? ""
      : `<g transform="translate(${W - 25}, 40)" text-anchor="end">
    <text class="now" fill="${color}">${fmt(a.total)}</text>
    <text class="small" y="18">submissions in the last year, ${fmt(a.activeDays)} active days</text>
  </g>`;

    body = `<defs>
    <linearGradient id="snakeGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${color}"/>
      <stop offset="1" stop-color="${t.title}"/>
    </linearGradient>
    <path id="route" d="${path}" fill="none"/>
    <clipPath id="snakeArea"><rect x="${gx - 4}" y="${gy - 6}" width="${weeks * STEP + 4}" height="${7 * STEP + 8}"/></clipPath>
  </defs>
  ${summary}
  ${cells.join("")}
  <g clip-path="url(#snakeArea)">${pieces.join("")}${eyes}</g>
  <text class="axis" x="${gx}" y="${gy + 7 * STEP + 18}">A year of submissions, one square a day</text>
  <text class="axis" x="${gx + weeks * STEP}" y="${gy + 7 * STEP + 18}" text-anchor="end">Every square is a day you coded</text>`;
  }

  return frame({
    options,
    width: W,
    height: SNAKE_HEIGHT,
    accent: color,
    title: `${stats.user.handle} submission snake`,
    desc: a ? `A snake eats ${a.activeDays} active days from ${a.total} submissions in the last year` : "Activity unavailable",
    css: `
    .now { font: 800 22px ${FONT}; }
    .axis { font: 500 10px ${FONT}; fill: ${t.muted}; }`,
    body: `${header(options.eyebrow ?? "SUBMISSION SNAKE", stats, t, options.color, !!options.color)}
  ${body}`,
  });
}
