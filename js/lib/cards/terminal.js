// Terminal intro: a terminal window that types commands about you, one after
// another, and prints an answer under each. Then it holds and starts over.
//
// Commands are typed with the same method as the typing card: each command sits
// on an invisible path that grows one letter at a time (Safari safe, see
// typing.js). Answers and prompts appear with discrete opacity animations.
import { escapeXml, FONT } from "./shared.js";

const MONO = `'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, 'DejaVu Sans Mono', monospace`;
const CHAR = 0.6;

export const TERMINAL_PARAMS = [
  { name: "user", label: "Your name in the prompt", kind: "text", maxLength: 16, default: "alex" },
  {
    name: "cmds",
    label: "Commands and answers",
    kind: "list",
    separator: ";",
    maxItems: 6,
    maxLength: 110,
    default: [
      "whoami|Alex, competitive programmer and student",
      "cat skills.txt|C++, Python, dynamic programming, graphs",
      "./ratings --all|Codeforces 1734 · LeetCode 1785 · AtCoder 1042",
      "echo $GOAL|Reach Candidate Master in 2026",
    ],
    hint: "Write each as command|answer, separated by ;. The answer is whatever comes after the last |.",
  },
  { name: "width", label: "Width", kind: "number", min: 420, max: 900, default: 720 },
  { name: "speed", label: "Typing speed (ms per letter)", kind: "number", min: 25, max: 200, default: 55 },
];

const sec = (ms) => `${(ms / 1000).toFixed(3)}s`;

export function renderTerminalCard(_data, options) {
  const p = options.params;
  const t = options.theme;
  const animate = options.animate !== false;
  const W = p.width;
  const size = 15;
  const cw = size * CHAR;
  const lineH = 25;
  const padX = 22;
  const top = 58;
  const maxChars = Math.floor((W - padX * 2) / cw);
  const fit = (s, room) => (s.length > room ? `${s.slice(0, room - 1)}…` : s);

  const prompt = `${(p.user || "you").replace(/[^\w.-]/g, "").slice(0, 16) || "you"}@coder:~$ `;
  // The prompt is pinned to an exact width (without its trailing space), so the
  // command always starts one letter after the $ whatever monospace font is used.
  const items = p.cmds
    .map((raw) => {
      // The answer comes after the last |, so commands can use pipes themselves.
      const cut = raw.lastIndexOf("|");
      const cmd = cut < 0 ? raw : raw.slice(0, cut);
      const out = cut < 0 ? "" : raw.slice(cut + 1);
      return { cmd: fit(cmd.trim(), maxChars - prompt.length), out: fit(out.trim(), maxChars) };
    })
    .filter((x) => x.cmd);

  const promptW = ((prompt.length - 1) * cw).toFixed(1);

  // Timeline: prompt shows, command types, short pause, answer appears, pause, next.
  const plan = [];
  let now = 400;
  for (const it of items) {
    const start = now;
    const typed = start + it.cmd.length * p.speed;
    const answer = typed + 280;
    plan.push({ ...it, start, typed, answer });
    now = answer + 650;
  }
  // Final prompt with a blinking cursor, then a hold before it starts over.
  const finalPrompt = now;
  const total = finalPrompt + 3200;
  const k = (ms) => (ms / total).toFixed(5);

  const rows = items.length * 2 + 1;
  const H = top + rows * lineH + 14;
  const y = (row) => top + row * lineH;

  const appear = (at) =>
    animate
      ? `<animate attributeName="opacity" values="0;0;1;1" keyTimes="0;${k(at)};${k(at)};1" dur="${sec(total)}" repeatCount="indefinite"/>`
      : "";

  const parts = [];
  plan.forEach((it, i) => {
    const py = y(i * 2);
    const px = padX + prompt.length * cw;
    // The prompt.
    parts.push(`<text class="pr" x="${padX}" y="${py}" textLength="${promptW}" lengthAdjust="spacingAndGlyphs" opacity="${animate ? 0 : 1}">${escapeXml(prompt.trimEnd())}${appear(it.start)}</text>`);
    // The command, typed letter by letter along a growing path.
    if (animate) {
      const widths = [];
      const times = [];
      for (let c = 0; c <= it.cmd.length; c++) {
        widths.push(c * cw);
        times.push(it.start + c * p.speed);
      }
      const d = (w) => `M${px.toFixed(1)} ${py} H${(px + w + (w > 0 ? cw * 0.45 : 0)).toFixed(1)}`;
      const values = ["M0 0 H0", d(0), ...widths.slice(1).map(d), d(widths[widths.length - 1])];
      const keyTimes = ["0", k(it.start), ...times.slice(1).map(k), "1"];
      parts.push(`<path id="tp${i}" d="M0 0 H0" fill="none"><animate attributeName="d" values="${values.join(";")}" keyTimes="${keyTimes.join(";")}" dur="${sec(total)}" calcMode="discrete" repeatCount="indefinite"/></path>
  <text class="cm"><textPath href="#tp${i}" xlink:href="#tp${i}" textLength="${(it.cmd.length * cw).toFixed(1)}" lengthAdjust="spacing">${escapeXml(it.cmd)}</textPath></text>`);
    } else {
      parts.push(`<text class="cm" x="${px}" y="${py}" textLength="${(it.cmd.length * cw).toFixed(1)}" lengthAdjust="spacing">${escapeXml(it.cmd)}</text>`);
    }
    // The answer.
    if (it.out) parts.push(`<text class="out" x="${padX}" y="${y(i * 2 + 1)}" opacity="${animate ? 0 : 1}">${escapeXml(it.out)}${appear(it.answer)}</text>`);
  });

  // Final prompt and the cursor.
  const fy = y(items.length * 2);
  parts.push(`<text class="pr" x="${padX}" y="${fy}" textLength="${promptW}" lengthAdjust="spacingAndGlyphs" opacity="${animate ? 0 : 1}">${escapeXml(prompt.trimEnd())}${appear(finalPrompt)}</text>`);
  if (animate) {
    // The cursor follows the typing, then waits on the last prompt.
    const xs = [];
    const ys = [];
    const ts = [];
    const add = (time, x, yy) => {
      ts.push(time);
      xs.push(x.toFixed(1));
      ys.push(yy - size + 2);
    };
    add(0, padX + prompt.length * cw, y(0));
    plan.forEach((it, i) => {
      const py = y(i * 2);
      for (let c = 0; c <= it.cmd.length; c++) add(it.start + c * p.speed, padX + (prompt.length + c) * cw, py);
    });
    add(finalPrompt, padX + prompt.length * cw, fy);
    const kts = ts.map((x) => k(x));
    kts[0] = "0";
    parts.push(`<rect class="cursor" width="${(cw * 0.95).toFixed(1)}" height="${size + 3}" fill="${t.title}" opacity=".85">
    <animate attributeName="x" values="${xs.join(";")}" keyTimes="${kts.join(";")}" dur="${sec(total)}" calcMode="discrete" repeatCount="indefinite"/>
    <animate attributeName="y" values="${ys.join(";")}" keyTimes="${kts.join(";")}" dur="${sec(total)}" calcMode="discrete" repeatCount="indefinite"/>
  </rect>`);
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none" role="img" aria-labelledby="title desc">
  <title id="title">Terminal intro</title>
  <desc id="desc">${escapeXml(items.map((it) => `${it.cmd}: ${it.out}`).join(". "))}</desc>
  <style>
    .pr { font: 700 ${size}px ${MONO}; fill: ${t.title}; white-space: pre; }
    .cm { font: 600 ${size}px ${MONO}; fill: ${t.text}; white-space: pre; }
    .out { font: 400 ${size}px ${MONO}; fill: ${t.muted}; white-space: pre; }
    .bar { font: 600 12px ${FONT}; fill: ${t.muted}; }
    ${animate ? `.cursor { animation: blink 1s steps(1) infinite; } @keyframes blink { 50% { opacity: 0; } }` : ""}
  </style>
  <rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="${options.radius ?? 12}" fill="${t.background}"${options.hideBorder ? "" : ` stroke="${t.border}"`}/>
  <rect x=".5" y=".5" width="${W - 1}" height="34" rx="${options.radius ?? 12}" fill="${t.track}" fill-opacity=".7"/>
  <rect x=".5" y="20" width="${W - 1}" height="15" fill="${t.background}"/>
  <rect x=".5" y="20" width="${W - 1}" height="15" fill="${t.track}" fill-opacity=".7"/>
  <circle cx="22" cy="18" r="6" fill="#ff5f57"/><circle cx="42" cy="18" r="6" fill="#febc2e"/><circle cx="62" cy="18" r="6" fill="#28c840"/>
  <text class="bar" x="${W / 2}" y="22" text-anchor="middle">${escapeXml(prompt.trim().replace(/\$$/, "").trim())}</text>
  ${parts.join("\n  ")}
</svg>`;
}
