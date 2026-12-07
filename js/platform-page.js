// The small card maker on each platform page (/leetcode-stats-card and so on).
// Type a handle, pick a card and a theme, and copy the code for your README.
import { getCard } from "./lib/cards/index.js";
import { getPlatform } from "./lib/platforms/index.js";
import { setupChrome } from "./ui/header.js";
import { loadRepoStats } from "./ui/github.js";
import { cardAlt, cardLink, cardUrls, imageHtml } from "./ui/snippets.js";
import { setupTheme } from "./ui/theme.js";
import { downloadSharePng } from "./ui/share.js";

const $ = (id) => document.getElementById(id);
const main = $("pp");
// The year in review page has a platform picker; platform pages have one platform.
const pickPlatform = $("pp-platform");
let platform = getPlatform(pickPlatform?.value ?? main.dataset.platform);
const sampleBox = $("pp-sample");
const live = $("pp-live");
let shownHandle = "";
let out = "readme"; // readme, html or link

function config(handle) {
  const theme = $("pp-theme").value;
  const params = $("pp-year") ? { year: Number($("pp-year").value) } : {};
  return { platform: platform.id, handle, type: $("pp-card").value, theme: theme === "auto" ? "light" : theme, params };
}

function snippet(handle) {
  const c = config(handle || "your_handle");
  const auto = $("pp-theme").value === "auto";
  const { light, dark } = cardUrls(c, auto ? "dark" : null);
  const alt = cardAlt(c.type, c.handle, c.params, platform.id);
  const href = cardLink(c.type, c.handle, platform.id);
  if (out === "link") return light;
  if (out === "html") {
    // For websites: sized, lazy, and opens the profile in a new tab.
    const img = imageHtml({ light, dark, alt, href: null }).replace("<img ", '<img loading="lazy" style="max-width:100%;height:auto" ');
    return href ? `<a href="${href}" target="_blank" rel="noopener">${img}</a>` : img;
  }
  if (!dark) return href ? `[![${alt}](${light})](${href})` : `![${alt}](${light})`;
  return imageHtml({ light, dark, alt, href });
}

/** Shows the sample of the chosen card until a handle is added, then the real card. */
function showSample() {
  const type = $("pp-card").value;
  for (const img of sampleBox.querySelectorAll("img")) {
    const scheme = img.classList.contains("pp-dark") ? "dark" : "light";
    img.src = `/img/samples/${platform.id}-${type}-${scheme}.svg`;
    img.removeAttribute("width");
    img.removeAttribute("height");
  }
  sampleBox.hidden = false;
  live.hidden = true;
}

function update() {
  $("pp-snippet").textContent = snippet(shownHandle);
  if (!shownHandle) return showSample();
  const c = config(shownHandle);
  const siteDark = document.documentElement.getAttribute("data-theme") === "dark";
  const pick = $("pp-theme").value === "auto" ? (siteDark ? "dark" : "light") : c.theme;
  const { light } = cardUrls({ ...c, theme: pick });
  if (live.getAttribute("src") !== light) {
    live.classList.add("is-loading");
    live.src = light;
  }
  live.alt = cardAlt(c.type, shownHandle, {}, platform.id);
  live.hidden = false;
  sampleBox.hidden = true;
}

live.addEventListener("load", () => live.classList.remove("is-loading"));
live.addEventListener("error", () => live.classList.remove("is-loading"));

$("pp-form").addEventListener("submit", (e) => {
  e.preventDefault();
  shownHandle = $("pp-handle").value.trim().replace(/^@/, "");
  $("pp-hint").textContent = shownHandle
    ? `Showing ${shownHandle}'s ${getCard($("pp-card").value).label.toLowerCase()} card. It can take a few seconds the first time.`
    : `${platform.hint}. Showing a sample until you add yours.`;
  update();
});
$("pp-card").addEventListener("change", update);
$("pp-year")?.addEventListener("change", update);
pickPlatform?.addEventListener("change", () => {
  platform = getPlatform(pickPlatform.value);
  $("pp-handle").placeholder = `Your ${platform.name} ${platform.id === "codeforces" ? "handle" : "username"}`;
  update();
});
$("pp-theme").addEventListener("change", update);
for (const tab of document.querySelectorAll(".pp-tabs [data-out]")) {
  tab.addEventListener("click", () => {
    out = tab.dataset.out;
    for (const t of document.querySelectorAll(".pp-tabs [data-out]")) {
      t.classList.toggle("is-on", t === tab);
      t.setAttribute("aria-selected", String(t === tab));
    }
    update();
  });
}
window.addEventListener("themechange", update);

// Clicking a card in the gallery picks it and scrolls back up to the maker.
document.querySelector(".pp-gallery")?.addEventListener("click", (e) => {
  const fig = e.target.closest("[data-pick]");
  if (!fig) return;
  $("pp-card").value = fig.dataset.pick;
  update();
  $("pp-form").scrollIntoView({ behavior: "smooth", block: "center" });
});

// A PNG for social media, from the card shown right now.
$("pp-png")?.addEventListener("click", async () => {
  const btn = $("pp-png");
  const dark = document.documentElement.getAttribute("data-theme") === "dark";
  const c = config(shownHandle || "your_handle");
  const theme = $("pp-theme").value === "auto" ? (dark ? "dark" : "light") : c.theme;
  const svgUrl = shownHandle
    ? cardUrls({ ...c, theme }).light.replace(/^https?:\/\/[^/]+/, "")
    : `/img/samples/${platform.id}-${c.type}-${dark ? "dark" : "light"}.svg`;
  const css = getComputedStyle(document.documentElement);
  const year = c.params.year;
  const card = getCard(c.type);
  const title = c.type === "year" ? `My ${year} in code` : c.type === "goal" ? `My road to the next rank on ${platform.name}` : c.type === "lastcontest" ? `My last ${platform.name} contest` : `My ${platform.name} ${card.type === "stats" ? "stats" : card.label.toLowerCase()}`;
  btn.disabled = true;
  btn.textContent = "Making the image…";
  try {
    await downloadSharePng({
      svgUrl,
      size: $("pp-size").value,
      title,
      subtitle: shownHandle ? `@${shownHandle} on ${platform.name}` : "",
      colors: [css.getPropertyValue("--accent").trim() || "#5a45f0", css.getPropertyValue("--accent-2").trim() || "#b847f2"].map((x) => (/^#[\da-f]{6}$/i.test(x) ? x : "#5a45f0")),
      dark,
      fileName: `${platform.id}-${c.type}${year ? `-${year}` : ""}.png`,
    });
    btn.textContent = "Downloaded";
  } catch {
    btn.textContent = "Couldn't make it, try again";
  }
  btn.disabled = false;
  setTimeout(() => (btn.textContent = "Download PNG"), 1800);
});

$("pp-copy").addEventListener("click", async () => {
  const btn = $("pp-copy");
  try {
    await navigator.clipboard.writeText($("pp-snippet").textContent);
    btn.textContent = "Copied";
  } catch {
    btn.textContent = "Select and copy";
  }
  setTimeout(() => (btn.textContent = "Copy"), 1600);
});

for (const el of document.querySelectorAll("[data-year]")) el.textContent = String(new Date().getFullYear());
setupTheme();
setupChrome();
loadRepoStats();
update();
