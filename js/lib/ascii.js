// ASCII portrait: turns a photo into text characters, and draws the
// "neofetch" style profile SVG (portrait on the left, facts on the right)
// that became a popular way to open a GitHub profile.
//
// The photo is converted in the browser and never uploaded. The finished SVG
// is downloaded and committed to the profile repo, like any other image.

const MONO = `'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, 'DejaVu Sans Mono', monospace`;

/** Character sets, from empty to full. */
export const RAMPS = {
  classic: " .:-=+*#%@",
  detailed: " .'`^\",:;Il!i><~+_-?][}{1)(|tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
  blocks: " ░▒▓█",
  binary: " 01",
};

// A character is about 0.6 of its font size wide; rows are spaced at 1.2.
// Rows per column therefore shrink by this much to keep the face in proportion.
const CELL_ASPECT = 0.6 / 1.2;

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** How many rows a picture needs at `cols` characters wide. */
export const rowsFor = (width, height, cols) => Math.max(4, Math.round((cols * (height / width)) * CELL_ASPECT));

/**
 * Brightness grid from RGBA pixels already scaled to cols x rows (for example
 * with a canvas). Values run 0 (black) to 1 (white); null where the pixel is
 * transparent or matches the removed background.
 */
export function brightnessGrid({ data, width, height }, opts = {}) {
  const { contrast = 1, brightness = 0, removeBg = false, bgTolerance = 0.12 } = opts;
  const at = (x, y) => {
    const i = (y * width + x) * 4;
    return [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255, data[i + 3] / 255];
  };
  // The background color is guessed from the four corners.
  let bg = null;
  if (removeBg) {
    const corners = [at(0, 0), at(width - 1, 0), at(0, height - 1), at(width - 1, height - 1)];
    bg = [0, 1, 2].map((k) => corners.reduce((s, c) => s + c[k], 0) / 4);
  }
  const grid = [];
  for (let y = 0; y < height; y++) {
    const row = [];
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = at(x, y);
      if (a < 0.5) {
        row.push(null);
        continue;
      }
      if (bg && Math.hypot(r - bg[0], g - bg[1], b - bg[2]) < bgTolerance * 1.732) {
        row.push(null);
        continue;
      }
      let l = 0.299 * r + 0.587 * g + 0.114 * b;
      l = clamp((l - 0.5) * contrast + 0.5 + brightness, 0, 1);
      row.push(l);
    }
    grid.push(row);
  }
  return grid;
}

/**
 * Text lines from a brightness grid. On a dark terminal, bright parts of the
 * photo get the densest characters; on a light page, dark parts do.
 */
export function gridToLines(grid, { ramp = RAMPS.classic, dark = true, invert = false } = {}) {
  const chars = [...ramp];
  const last = chars.length - 1;
  return grid.map((row) =>
    row
      .map((l) => {
        if (l === null) return " ";
        let v = dark ? l : 1 - l; // how much ink this spot should get
        if (invert) v = 1 - v;
        return chars[clamp(Math.round(v * last), 0, last)];
      })
      .join("")
      .replace(/\s+$/, ""),
  );
}

/** Built in pictures for people who don't want to use a photo. Drawn for this site. */
export const PRESETS = {
  terminal: [
    "  ______________________________  ",
    " |  ___  ___  ___               | ",
    " | |___||___||___|              | ",
    " |______________________________| ",
    " |                              | ",
    " |   >_                         | ",
    " |                              | ",
    " |   $ make it work             | ",
    " |   $ make it right            | ",
    " |   $ make it fast             | ",
    " |                              | ",
    " |   [ AC ]  all tests passed   | ",
    " |                              | ",
    " |______________________________| ",
    "        |                |        ",
    "     ___|________________|___     ",
    "    |________________________|    ",
  ],
  rocket: [
    "              /\\              ",
    "             /  \\             ",
    "            /    \\            ",
    "           /  ()  \\           ",
    "          |        |          ",
    "          |  {  }  |          ",
    "          |        |          ",
    "          |  O(n)  |          ",
    "          |        |          ",
    "         /|        |\\         ",
    "        / |        | \\        ",
    "       /__|________|__\\       ",
    "          /  /||\\  \\          ",
    "            / || \\            ",
    "              ||              ",
    "             .''.             ",
    "            : ** :            ",
    "             '..'             ",
  ],
  trophy: [
    "        ___________        ",
    "       '._==_==_=_.'       ",
    "       .-\\:      /-.       ",
    "      | (|:.     |) |      ",
    "       '-|:.     |-'       ",
    "         \\::.    /         ",
    "          '::. .'          ",
    "            ) (            ",
    "          _.' '._          ",
    "         `\"\"\"\"\"\"\"`         ",
    "                           ",
    "        ACCEPTED  x 1      ",
  ],
};

/**
 * Turns the "Key: value" text from the editor into panel rows.
 * Lines starting with # become section titles; blank lines become gaps.
 */
export function parseInfo(text) {
  return String(text)
    .split(/\r?\n/)
    .map((line) => {
      const s = line.trim();
      if (!s) return { gap: true };
      if (s.startsWith("#")) return { section: s.replace(/^#+\s*/, "") };
      const i = s.indexOf(":");
      if (i < 1) return { value: s };
      return { key: s.slice(0, i).trim(), value: s.slice(i + 1).trim() };
    });
}

const PALETTES = {
  dark: { bg: "#0d1117", border: "#30363d", art: "#c9d1d9", key: "#b9adff", value: "#7ee0f0", text: "#c9d1d9", muted: "#6e7681", title: "#d685ff", dots: "#484f58" },
  light: { bg: "#f6f8fa", border: "#d0d7de", art: "#24292f", key: "#5a45f0", value: "#0b7285", text: "#24292f", muted: "#6e7781", title: "#9333ea", dots: "#afb8c1" },
};

/**
 * The neofetch style SVG.
 *   lines: the ASCII art
 *   title: shown as user@host at the top of the panel
 *   info:  rows from parseInfo
 *   scheme: "dark" or "light"
 */
export function renderPortraitSvg({ lines, title = "you@coder", info = [], scheme = "dark", animate = true }) {
  const c = PALETTES[scheme] ?? PALETTES.dark;
  const artCols = Math.max(1, ...lines.map((l) => l.length));
  // The art is drawn small enough to fit about 330px wide and at most about 420px tall.
  const artSize = clamp(Math.min(330 / (artCols * 0.6), 420 / (lines.length * 1.2)), 4, 14);
  const artW = artCols * artSize * 0.6;
  const artLine = artSize * 1.2;
  const pad = 26;

  const size = 14;
  const cw = size * 0.6;
  const lh = size * 1.55;
  const panelX = Math.round(pad + artW + 34);
  const panelCols = 46;
  const W = Math.max(860, Math.round(panelX + panelCols * cw + pad));

  const rows = [{ heading: title }, { rule: true }, ...info];
  const artH = lines.length * artLine;
  const panelH = rows.length * lh;
  const H = Math.round(Math.max(artH, panelH) + pad * 2 + 8);
  const artY = (H - artH) / 2;

  // Art lines: each one is pinned to the same width so columns stay aligned.
  const art = lines
    .map((line, i) => {
      const padded = line.padEnd(artCols, " ");
      if (!padded.trim()) return "";
      const delay = animate ? ` style="animation-delay:${(i * 0.045).toFixed(2)}s"` : "";
      return `<text class="a${animate ? " in" : ""}"${delay} x="${pad}" y="${(artY + (i + 0.85) * artLine).toFixed(1)}" textLength="${artW.toFixed(1)}" lengthAdjust="spacing">${esc(padded)}</text>`;
    })
    .join("\n  ");

  // Panel rows, with dotted leaders between key and value like the original trend.
  let y = pad + lh * 0.9;
  const startDelay = animate ? lines.length * 0.045 * 0.5 : 0;
  const panel = rows
    .map((r, i) => {
      const at = y;
      y += lh;
      const delay = animate ? ` style="animation-delay:${(startDelay + i * 0.09).toFixed(2)}s"` : "";
      const cls = animate ? " in" : "";
      if (r.gap) return "";
      if (r.heading) return `<text class="h${cls}"${delay} x="${panelX}" y="${at.toFixed(1)}">${esc(r.heading)}</text>`;
      if (r.rule) return `<text class="m${cls}"${delay} x="${panelX}" y="${at.toFixed(1)}">${"─".repeat(Math.min(panelCols, Math.max(8, title.length + 6)))}</text>`;
      if (r.section) {
        const label = `- ${r.section} `;
        return `<text class="s${cls}"${delay} x="${panelX}" y="${at.toFixed(1)}">${esc(label)}<tspan class="m">${"─".repeat(Math.max(2, panelCols - label.length))}</tspan></text>`;
      }
      // Long text ends with … instead of being cut mid word.
      const fit = (text, room) => (text.length > room ? `${text.slice(0, Math.max(1, room - 1))}…` : text);
      if (!r.key) return `<text class="v${cls}"${delay} x="${panelX}" y="${at.toFixed(1)}">${esc(fit(r.value, panelCols))}</text>`;
      const key = fit(r.key, 18);
      const value = fit(r.value, panelCols - key.length - 4);
      const dots = Math.max(2, panelCols - key.length - value.length - 3);
      return `<text class="t${cls}"${delay} x="${panelX}" y="${at.toFixed(1)}"><tspan class="k">${esc(key)}</tspan>:<tspan class="d"> ${".".repeat(dots)} </tspan><tspan class="v">${esc(value)}</tspan></text>`;
    })
    .join("\n  ");

  const cursorAt = Math.min(H - pad, pad + lh * 0.9 + rows.length * lh);
  const cursor = `<rect class="cursor" x="${panelX}" y="${(cursorAt - size + 2).toFixed(1)}" width="${(cw * 0.9).toFixed(1)}" height="${size + 2}" fill="${c.value}"/>`;
  const sweep = animate
    ? `<rect class="sweep" x="${pad - 6}" y="${(artY - 10).toFixed(1)}" width="${(artW + 12).toFixed(1)}" height="40" fill="url(#sweep)"/>`
    : "";

  const motion = animate
    ? `.in { opacity: 0; animation: show .35s ease forwards; }
    @keyframes show { from { opacity: 0; transform: translateX(-6px); } to { opacity: 1; transform: none; } }
    .cursor { animation: blink 1.05s steps(1) infinite; }
    @keyframes blink { 50% { opacity: 0; } }
    .sweep { opacity: 0; animation: sweep 6s ease-in-out 2.2s infinite; }
    @keyframes sweep { 0% { opacity: 0; transform: translateY(0); } 10% { opacity: 1; } 55% { opacity: 1; transform: translateY(${(artH - 20).toFixed(0)}px); } 65%, 100% { opacity: 0; transform: translateY(${(artH - 20).toFixed(0)}px); } }
    @media (prefers-reduced-motion: reduce) { .in, .sweep, .cursor { animation: none; opacity: 1; } .sweep { opacity: 0; } }`
    : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="title desc">
  <title id="title">${esc(title)}</title>
  <desc id="desc">${esc(rows.filter((r) => r.key).map((r) => `${r.key}: ${r.value}`).join(". "))}</desc>
  <style>
    .a { font: 400 ${artSize.toFixed(2)}px ${MONO}; fill: ${c.art}; white-space: pre; }
    .t, .h, .s, .m, .v { font: 400 ${size}px ${MONO}; white-space: pre; }
    .h { font-weight: 700; fill: ${c.title}; }
    .k { fill: ${c.key}; font-weight: 700; }
    .d, .m { fill: ${c.dots}; }
    .v { fill: ${c.value}; }
    .t { fill: ${c.text}; }
    .s { fill: ${c.muted}; font-weight: 700; }
    ${motion}
  </style>
  <defs>
    <linearGradient id="sweep" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${c.title}" stop-opacity="0"/>
      <stop offset=".5" stop-color="${c.title}" stop-opacity=".16"/>
      <stop offset="1" stop-color="${c.title}" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="14" fill="${c.bg}" stroke="${c.border}"/>
  ${art}
  ${sweep}
  ${panel}
  ${cursor}
</svg>`;
}
