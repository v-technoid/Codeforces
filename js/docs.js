// The card URL options page: fills in the live lists of platforms, cards and themes.
import { CARDS } from "./lib/cards/index.js";
import { PLATFORMS } from "./lib/platforms/index.js";
import { themeList } from "./lib/themes.js";
import { setupChrome } from "./ui/header.js";
import { setupTheme } from "./ui/theme.js";

const fill = (id, list) => {
  const el = document.getElementById(id);
  if (el) el.textContent = list.join(", ");
};
fill("opt-platforms", PLATFORMS.map((p) => p.id));
fill("opt-types", CARDS.filter((c) => c.group !== "hidden").map((c) => c.type));
fill("opt-themes", themeList.map((t) => t.id));
for (const el of document.querySelectorAll("[data-year]")) el.textContent = String(new Date().getFullYear());

setupTheme();
setupChrome();
