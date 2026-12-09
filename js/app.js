// Starts the home page and the tool pages (card builder, README generator,
// compare). Each section lives in its own file in js/ui/, and a page runs only
// the sections it has. No framework and no build step.
import { getPlatform, PLATFORMS } from "./lib/platforms/index.js";
import { startBackground } from "./ui/background.js";
import { BUILDER_PATH, renderBuilder, setCombinedHandle, setupBuilder, showCardInBuilder } from "./ui/builder.js";
import { renderCompare, setupCompare } from "./ui/compare.js";
import { $, cleanHandle, currentPlatform, esc, fetchProfile, fetchStats, loadUpcoming, state, subscribe } from "./ui/core.js";
import { renderGenerator, setupGenerator } from "./ui/generator.js";
import { renderHero } from "./ui/hero.js";
import { renderStanding } from "./ui/ladder.js";
import { setupChrome } from "./ui/header.js";
import { readLast, saveLast } from "./ui/store.js";
import { setupTheme } from "./ui/theme.js";

const has = (id) => !!$(id);
// The home page sends a handle on to the card builder page.
const IS_HOME = has("hero-stack");
// Where to scroll after a handle loads: the first section this page has.
const firstSection = () => $("build") ?? $("generator");

/* ---------- Loading a handle ---------- */

async function load(name, { scroll = true } = {}) {
  const handle = cleanHandle(name);
  const platform = currentPlatform();
  const error = $("handle-error");
  const input = $("handle");
  const button = $("handle-submit");

  if (!handle) {
    error.textContent = `Type your ${platform.name} handle first.`;
    input.setAttribute("aria-invalid", "true");
    return;
  }
  error.textContent = "";
  input.removeAttribute("aria-invalid");
  button.disabled = true;
  button.innerHTML = `<span class="spinner" aria-hidden="true"></span> Loading`;

  const resetButton = () => {
    button.disabled = false;
    button.textContent = "Make my cards";
  };

  if (IS_HOME) {
    location.href = `${BUILDER_PATH}?platform=${platform.id}&handle=${encodeURIComponent(handle)}`;
    return;
  }

  if (platform.id !== "codeforces") {
    try {
      state.pstats = await fetchProfile(platform.id, handle);
      setCombinedHandle(platform.id, handle);
      history.replaceState(null, "", `?platform=${platform.id}&handle=${encodeURIComponent(state.pstats.handle)}`);
      saveLast(platform.id, state.pstats.handle);
      renderAll();
      if (scroll) firstSection()?.scrollIntoView({ behavior: "smooth", block: "start" });
      // Some platforms need extra requests for daily activity; it fills in after.
      if (platform.slowActivity) {
        resetButton();
        const quick = state.pstats;
        const full = await fetchProfile(platform.id, handle, true).catch(() => null);
        if (full && state.pstats === quick) {
          state.pstats = full;
          renderAll();
        }
      }
    } catch (err) {
      error.textContent = err instanceof Error ? err.message : "Couldn't load that handle.";
      input.setAttribute("aria-invalid", "true");
    } finally {
      resetButton();
    }
    return;
  }

  try {
    // Basic data is quick; submissions can take a few seconds, so they load after.
    state.stats = await fetchStats(handle);
    setCombinedHandle("codeforces", state.stats.user.handle);
    state.full = null;
    state.loadingFull = true;
    history.replaceState(null, "", `?handle=${encodeURIComponent(state.stats.user.handle)}`);
    saveLast("codeforces", state.stats.user.handle);
    renderAll();
    if (scroll) firstSection()?.scrollIntoView({ behavior: "smooth", block: "start" });
    resetButton();

    try {
      state.full = await fetchStats(handle, true);
    } catch {
      state.full = null;
    }
  } catch (err) {
    error.textContent = err instanceof Error ? err.message : "Couldn't load that handle.";
    input.setAttribute("aria-invalid", "true");
  } finally {
    state.loadingFull = false;
    resetButton();
    renderAll();
  }
}

// Hands the main thread back to the browser so it can paint between steps.
const yieldToMain = () => (globalThis.scheduler?.yield ? globalThis.scheduler.yield() : new Promise((r) => setTimeout(r, 0)));
let renderRun = 0;
const STEPS = [
  has("standing-ladder") && renderStanding,
  has("build") && renderBuilder,
  has("generator") && renderGenerator,
  has("compare") && renderCompare,
].filter(Boolean);

// The hero updates right away. The sections further down follow one at a time,
// with a pause for the browser between each, so a click shows its result at
// once instead of waiting for the whole page (this keeps INP low on phones).
// A newer call cancels the rest of an older one.
async function renderAll() {
  const run = ++renderRun;
  if (IS_HOME) renderHero();
  for (const step of STEPS) {
    await yieldToMain();
    if (run !== renderRun) return;
    step();
  }
}

/* ---------- Housekeeping ---------- */

// This site never installs a service worker. If one is registered for this
// address, it was left by another project that ran here before (common on
// localhost:3000) and would show that old site instead of this one. Remove it
// and its saved files, then reload once so the real page shows.
async function removeStrayServiceWorkers() {
  if (!("serviceWorker" in navigator)) return;
  try {
    const registrations = await navigator.serviceWorker.getRegistrations();
    if (registrations.length === 0) return;
    await Promise.all(registrations.map((r) => r.unregister()));
    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
    if (navigator.serviceWorker.controller) location.reload();
  } catch {
    // Not fatal: the page works either way.
  }
}

/* ---------- Start ---------- */

removeStrayServiceWorkers();

// On the home page the logo takes you back to the top without reloading.
if (IS_HOME) {
  $("brand")?.addEventListener("click", (e) => {
    e.preventDefault();
    history.replaceState(null, "", location.pathname);
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

for (const el of document.querySelectorAll("[data-year]")) el.textContent = String(new Date().getFullYear());

/* ---------- Platform picker and handle box ---------- */

function pickPlatform(id) {
  const platform = getPlatform(id) ?? getPlatform("codeforces");
  state.platform = platform.id;
  state.pstats = null;
  if (has("hero-form")) {
    $("platform").value = platform.id;
    $("handle").placeholder = platform.id === "cses" ? "User number" : "Your handle";
    $("handle").title = platform.hint;
    $("handle-error").textContent = "";
    $("handle").removeAttribute("aria-invalid");
    for (const chip of $("platform-chips").querySelectorAll("[data-platform]")) {
      chip.setAttribute("aria-pressed", String(chip.dataset.platform === platform.id));
    }
  }
  renderAll();
}

if (has("hero-form")) {
  $("platform").innerHTML = PLATFORMS.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join("");
  $("platform-chips").innerHTML = PLATFORMS.map(
    (p) => `<button type="button" class="platform-chip" data-platform="${p.id}" aria-pressed="${p.id === "codeforces"}"
        style="--chip:${p.accent.light};--chip-dark:${p.accent.dark}">${esc(p.name)}${p.reads === "page" ? `<span class="sr-only"> (reads the profile page)</span>` : ""}</button>`,
  ).join("");
  $("platform").addEventListener("change", (e) => pickPlatform(e.target.value));
  $("platform-chips").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-platform]");
    if (!chip) return;
    pickPlatform(chip.dataset.platform);
    $("handle").focus();
  });
  $("hero-form").addEventListener("submit", (e) => {
    e.preventDefault();
    load($("handle").value);
  });
}

setupTheme();
setupChrome();
// The rank ladder picks its colors for the current theme, so redraw on a switch.
if (has("standing-ladder")) window.addEventListener("themechange", () => yieldToMain().then(renderStanding));
if (has("build")) setupBuilder();
if (has("generator")) setupGenerator();
if (has("compare")) setupCompare();
subscribe(renderAll);
renderAll();

if (has("hero-bg")) startBackground($("hero-bg"));
if (has("build") || has("generator")) loadUpcoming();

// A link like ?platform=leetcode&handle=you opens the page with that handle
// loaded, and ?card=year opens the builder on that card. Without a handle in
// the link, the last one typed on this site fills in on its own.
const query = new URLSearchParams(location.search);
if (query.get("card") && has("build")) showCardInBuilder(query.get("card"), { scroll: false });
const last = readLast();
const fromUrl = query.get("handle");
if (query.get("platform")) pickPlatform(query.get("platform"));
else if (!fromUrl && last && has("hero-form")) pickPlatform(last.platform);
if (has("hero-form")) {
  if (fromUrl) {
    $("handle").value = fromUrl;
    load(fromUrl, { scroll: !IS_HOME });
  } else if (last && last.platform === state.platform) {
    $("handle").value = last.handle;
    if (!IS_HOME) load(last.handle, { scroll: false });
  }
}
