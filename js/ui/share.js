// Turns a card into a PNG you can post on LinkedIn, X or Instagram, where SVG
// images don't show. Everything happens in the browser: the card is drawn onto
// a canvas with a soft background, a title and the site address.

export const SHARE_SIZES = {
  square: { w: 1080, h: 1080, label: "Square post (1080 × 1080)" },
  wide: { w: 1200, h: 627, label: "Wide post (1200 × 627)" },
  story: { w: 1080, h: 1920, label: "Story (1080 × 1920)" },
  card: { w: 0, h: 0, label: "Just the card" },
};

function loadSvg(text) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Couldn't draw the card"));
    // A data address keeps the canvas exportable in every browser.
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`;
  });
}

function wrap(ctx, text, maxWidth) {
  const words = text.split(" ");
  const lines = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Draws the card at `svgUrl` (fetched with animations off) and downloads a PNG.
 * colors: [start, end] for the background; dark: dark or light background.
 */
export async function downloadSharePng({ svgUrl, size = "square", title = "", subtitle = "", colors = ["#5a45f0", "#b847f2"], dark = true, fileName = "coder-stats-card.png" }) {
  const url = new URL(svgUrl, location.href);
  if (url.pathname.startsWith("/api/")) url.searchParams.set("animate", "false");
  const res = await fetch(url.href);
  if (!res.ok && res.status !== 503) throw new Error("Couldn't load the card");
  const text = await res.text();
  const img = await loadSvg(text);
  const cw = img.naturalWidth || 495;
  const ch = img.naturalHeight || 200;
  const spec = SHARE_SIZES[size] ?? SHARE_SIZES.square;
  await document.fonts?.ready;

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (size === "card") {
    const k = 3;
    canvas.width = cw * k;
    canvas.height = ch * k;
    ctx.drawImage(img, 0, 0, cw * k, ch * k);
  } else {
    const { w, h } = spec;
    canvas.width = w;
    canvas.height = h;
    // Background: deep base with two soft color glows.
    ctx.fillStyle = dark ? "#0b0a1a" : "#f6f5fc";
    ctx.fillRect(0, 0, w, h);
    const glow = (x, y, r, color, a) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color + Math.round(a * 255).toString(16).padStart(2, "0"));
      g.addColorStop(1, color + "00");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    };
    glow(w * 0.85, h * 0.1, Math.max(w, h) * 0.7, colors[0], dark ? 0.55 : 0.28);
    glow(w * 0.1, h * 0.95, Math.max(w, h) * 0.6, colors[1], dark ? 0.4 : 0.2);

    const pad = Math.round(w * 0.07);
    const ink = dark ? "#f3f2ff" : "#17152e";
    const muted = dark ? "#b4b0d6" : "#5d5a7a";
    const titleSize = Math.round(Math.min(w, h * 1.4) * 0.062);
    ctx.textBaseline = "top";
    ctx.fillStyle = ink;
    ctx.font = `700 ${titleSize}px "IBM Plex Sans", system-ui, sans-serif`;
    const lines = wrap(ctx, title, w - pad * 2).slice(0, 2);
    let y = size === "wide" ? pad * 0.8 : size === "story" ? h * 0.16 : pad * 1.1;
    for (const l of lines) {
      ctx.fillText(l, pad, y);
      y += titleSize * 1.15;
    }
    if (subtitle) {
      ctx.fillStyle = muted;
      ctx.font = `500 ${Math.round(titleSize * 0.46)}px "IBM Plex Sans", system-ui, sans-serif`;
      ctx.fillText(subtitle, pad, y + titleSize * 0.15);
      y += titleSize * 0.8;
    }
    // The card, as large as fits.
    const footer = Math.round(titleSize * 1.4);
    const top = y + titleSize * 0.5;
    const room = { w: w - pad * 2, h: h - top - footer - pad * 0.6 };
    const k = Math.min(room.w / cw, room.h / ch);
    const dw = cw * k;
    const dh = ch * k;
    const dx = (w - dw) / 2;
    const dy = top + (room.h - dh) / 2;
    ctx.save();
    ctx.shadowColor = dark ? "rgba(0,0,0,.55)" : "rgba(40,30,120,.22)";
    ctx.shadowBlur = 50;
    ctx.shadowOffsetY = 18;
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();
    // Footer: the site address.
    ctx.fillStyle = muted;
    ctx.font = `600 ${Math.round(titleSize * 0.42)}px "IBM Plex Mono", ui-monospace, monospace`;
    ctx.textAlign = "center";
    ctx.fillText("coderstatscard.vercel.app", w / 2, h - pad * 0.5 - titleSize * 0.5);
  }

  const blob = await new Promise((r) => canvas.toBlob(r, "image/png"));
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
