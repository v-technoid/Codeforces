// Builds one landing page per coding platform, like /leetcode-stats-card.
//
//   node scripts/build-pages.js
//
// Run it again after changing the platform words (scripts/platform-copy.js),
// the cards, or the shared header and footer in studio.html. It writes:
//   <slug>.html                    one page per platform
//   img/samples/<id>-<card>-<light|dark>.svg   the sample cards on those pages
//   the platform list in sitemap.xml and the platform links on the home page
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { getCard } from "../js/lib/cards/index.js";
import { renderPlatformCard } from "../js/lib/cards/platform.js";
import { PLATFORMS, supportedCards } from "../js/lib/platforms/index.js";
import { samplePlatformStats } from "../js/lib/sample.js";
import { themes } from "../js/lib/themes.js";
import { COPY } from "./platform-copy.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SITE = "https://coderstatscard.vercel.app";
const TODAY = new Date().toISOString().slice(0, 10);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const studio = readFileSync(`${ROOT}/studio.html`, "utf8");
const cut = (from, to) => studio.slice(studio.indexOf(from), studio.indexOf(to) + to.length);
// The same header and footer as the Studio, so every page matches.
const HEADER = cut('<header class="site-header"', "</header>").replace(' aria-current="page"', "");
const FOOTER = cut('<footer class="site-footer">', "</footer>");
const HEAD_THEME = cut("<!-- Apply the saved light or dark choice", "</script>");

mkdirSync(`${ROOT}/img/samples`, { recursive: true });

/** Renders the sample cards for one platform, light and dark. Returns their sizes. */
function samples(platform) {
  const stats = { ...samplePlatformStats(platform), handle: "alex_codes" };
  const out = {};
  for (const type of supportedCards(platform)) {
    for (const scheme of ["light", "dark"]) {
      const svg = renderPlatformCard(type, platform.id, stats, { theme: themes[scheme], animate: false, params: {} });
      writeFileSync(`${ROOT}/img/samples/${platform.id}-${type}-${scheme}.svg`, svg);
      const m = /width="([\d.]+)" height="([\d.]+)"/.exec(svg);
      out[type] = { w: Math.round(Number(m[1])), h: Math.round(Number(m[2])) };
    }
  }
  return out;
}

/** A sample card that swaps with the page's light and dark theme. */
function sampleImg(platform, type, size, { eager = false, id = "" } = {}) {
  const alt = `${platform.name} ${getCard(type).label.toLowerCase()} card example`;
  const load = eager ? 'fetchpriority="high"' : 'loading="lazy"';
  const base = `/img/samples/${platform.id}-${type}`;
  return `<span class="pp-sample"${id ? ` id="${id}"` : ""}>
              <img class="pp-light" src="${base}-light.svg" alt="${esc(alt)}" width="${size.w}" height="${size.h}" ${load} decoding="async" />
              <img class="pp-dark" src="${base}-dark.svg" alt="" aria-hidden="true" width="${size.w}" height="${size.h}" ${load} decoding="async" />
            </span>`;
}

function page(platform, sizes) {
  const c = COPY[platform.id];
  const url = `${SITE}/${c.slug}`;
  const cards = supportedCards(platform);
  const first = cards[0];
  const others = PLATFORMS.filter((p) => p.id !== platform.id);
  const handleLabel = platform.id === "cses" ? "user number" : platform.id === "atcoder" ? "user name" : ["codeforces", "topcoder"].includes(platform.id) ? "handle" : "username";
  const placeholder = platform.id === "cses" ? "12345" : `Your ${platform.name} ${handleLabel}`;
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: c.title,
        description: c.description,
        inLanguage: "en",
        isPartOf: { "@type": "WebSite", name: "Coder Stats Card", url: `${SITE}/` },
        about: { "@type": "Thing", name: platform.name },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Coder Stats Card", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: `${platform.name} stats card`, item: url },
        ],
      },
    ],
  };
  const faq = [
    ["How often is the data updated?", `Every 30 minutes, so up to 48 times a day. After a contest or a good day of practice, your ${platform.name} card catches up within about half an hour, and nobody ever sees numbers older than about an hour. If ${platform.name} is down for a while, the card keeps showing your last good numbers.`],
    ...c.faq,
    ...(cards.includes("year") ? [["Can I show how many problems I solved this year?", `Yes. Pick the "Year in code" card. It sums up your ${platform.name} year: ${platform.id === "codeforces" ? "problems solved" : "submissions"}, active days, longest streak, busiest month${platform.tiers ? " and rating change" : ""}, with a bar for every month. Add &year=2025 to the link for last year.`]] : []),
    ["Can I use it on my website or portfolio?", `Yes. The card is a normal image link, so it works on any website, portfolio, Notion page or blog, not only GitHub. Pick "Website" above the code for HTML that follows light and dark mode. For your own design, /api/profile?platform=${platform.id}&username=you gives the numbers as JSON.`],
    ["Is there a small badge too?", `Yes. The Badge card is a one line ${platform.name} badge${platform.tiers ? " in your rating color" : ""}, the same size as the other badges at the top of a README.`],
    ["Is it free? Do I need an account?", "It's free and open source, with no sign up. You only need your public profile name. Nothing is stored about you."],
    ["Does it follow GitHub dark mode?", "Yes. Leave the theme on \"Auto\" and the code uses a light card for light mode and a dark card for dark mode, so it always fits."],
  ];

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${esc(c.title)}</title>
    <meta name="description" content="${esc(c.description)}" />
    <link rel="canonical" href="${url}" />
    <link rel="alternate" hreflang="en" href="${url}" />
    <link rel="alternate" hreflang="x-default" href="${url}" />
    <meta name="robots" content="index, follow" />
    <meta name="color-scheme" content="light dark" />
    <meta name="theme-color" content="#f6f5fc" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Coder Stats Card" />
    <meta property="og:locale" content="en_US" />
    <meta property="og:title" content="${esc(c.h1)}" />
    <meta property="og:description" content="${esc(c.description)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${SITE}/og.png" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(c.h1)}" />
    <meta name="twitter:description" content="${esc(c.description)}" />
    <meta name="twitter:image" content="${SITE}/og.png" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <link rel="manifest" href="/site.webmanifest" />
    <script type="application/ld+json">${JSON.stringify(ld)}</script>

    ${HEAD_THEME}

    <script defer src="/js/analytics.js"></script>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap" />
    <link rel="stylesheet" href="/css/style.css" />
    <link rel="stylesheet" href="/css/platform.css" />
    <script type="module" src="/js/platform-page.js"></script>
  </head>
  <body>
    <!-- Made by scripts/build-pages.js. Edit that script or scripts/platform-copy.js, not this file. -->
    <div class="page">
      ${HEADER}

      <main class="pp" id="pp" data-platform="${platform.id}" data-name="${esc(platform.name)}" data-cards="${cards.join(",")}">
        <nav class="pp-crumbs" aria-label="Breadcrumb"><a href="/">Coder Stats Card</a><span aria-hidden="true">/</span><span>${esc(platform.name)}</span></nav>
        <section class="pp-hero" style="--plat: ${platform.accent.light}; --plat-dark: ${platform.accent.dark}">
          <div class="pp-copy">
            <p class="hero-kicker"><span class="live-dot" aria-hidden="true"></span><b>Live</b> ${esc(platform.name)} stats, free and open source</p>
            <h1 class="pp-title">${esc(c.h1.replace(" for your GitHub README", ""))} <span class="grad-text">for your GitHub README</span></h1>
            <p class="pp-lede">${esc(c.lede)}</p>

            <form class="pp-form" id="pp-form" novalidate>
              <label class="param pp-handle"><span class="param-label">Your ${esc(platform.name)} ${handleLabel}</span>
                <input class="input" id="pp-handle" placeholder="${esc(placeholder)}" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="40" />
              </label>
              <label class="param"><span class="param-label">Card</span>
                <select class="input select" id="pp-card">${cards.map((t) => `<option value="${t}">${esc(getCard(t).label)}</option>`).join("")}</select>
              </label>
              <label class="param"><span class="param-label">Theme</span>
                <select class="input select" id="pp-theme"><option value="auto">Auto light and dark</option>${Object.values(themes).map((t) => `<option value="${t.id}">${esc(t.label)}</option>`).join("")}</select>
              </label>
              <button class="button button-primary" type="submit" id="pp-go">Show my card</button>
            </form>
            <p class="small pp-hint" id="pp-hint">${esc(platform.hint)}. Showing a sample until you add yours.</p>
          </div>

          <div class="pp-preview">
            <div class="pp-stage" id="pp-stage">
              ${sampleImg(platform, first, sizes[first], { eager: true, id: "pp-sample" })}
              <img class="pp-live" id="pp-live" alt="" hidden />
            </div>
            <div class="pp-code">
              <div class="pp-code-top"><div class="pp-tabs" role="tablist" aria-label="Where you'll use it"><button type="button" role="tab" class="is-on" aria-selected="true" data-out="readme">GitHub README</button><button type="button" role="tab" aria-selected="false" data-out="html">Website</button><button type="button" role="tab" aria-selected="false" data-out="link">Image link</button></div><button class="copy-button" type="button" id="pp-copy">Copy</button></div>
              <pre><code id="pp-snippet"></code></pre>
            </div>
          </div>
        </section>

        <section class="pp-section">
          <h2 class="h2">What your ${esc(platform.name)} card shows</h2>
          <ul class="pp-shows">${c.shows.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
          <p class="pp-source">${esc(c.source)}</p>
        </section>

        <section class="pp-section">
          <h2 class="h2">${cards.length} ${esc(platform.name)} cards to choose from</h2>
          <div class="pp-gallery">
            ${cards
              .map(
                (t) => `<figure class="pp-card${sizes[t].w > 600 ? " wide" : ""}${t === "badge" ? " tiny" : ""}" data-pick="${t}">
            ${sampleImg(platform, t, sizes[t])}
            <figcaption><b>${esc(getCard(t).label)}</b> ${esc(getCard(t).description)}</figcaption>
          </figure>`,
              )
              .join("\n            ")}
          </div>
        </section>

        <section class="pp-section">
          <h2 class="h2">How to add ${esc(platform.name)} stats to your GitHub profile</h2>
          <ol class="pp-steps">
            <li><b>Type your ${handleLabel}.</b> Use the name from your ${esc(platform.name)} profile address, then pick a card and a theme.</li>
            <li><b>Copy the code.</b> It's one line of Markdown, or a small HTML block when the theme is on Auto.</li>
            <li><b>Paste it in your profile README.</b> That's the README.md in the repository named after your GitHub username. Commit, and the card shows up right away.</li>
          </ol>
          ${cards.includes("year") ? `<p class="pp-more">New: sum up your ${esc(platform.name)} year on one card with the <a href="/${YEAR_SLUG}">year in review card</a>.</p>` : ""}
          <p class="pp-more">Want more than one card? The <a href="/?platform=${platform.id}#generator">README generator</a> writes your whole profile, and the <a href="/studio">Profile Studio</a> adds an ASCII portrait, a snake and a 3D skyline.</p>
        </section>

        <section class="pp-section">
          <h2 class="h2">Use it on your website, portfolio or Notion</h2>
          <p class="pp-more">Every card is a normal image link, so it works anywhere an image does, not only on GitHub. It stays live there too.</p>
          <div class="pp-anywhere">
            <div><b>Portfolio or website</b><span>Pick "Website" above and paste the HTML. It follows the visitor's light or dark mode, and works in plain HTML, React, Next.js, Astro, WordPress and Webflow.</span></div>
            <div><b>Notion, blogs and docs</b><span>Pick "Image link" and paste it as an image or embed. Notion, Hashnode, Obsidian and most Markdown sites show it.</span></div>
            <div><b>Your own design</b><span>Want the numbers, not the card? <code>/api/profile?platform=${platform.id}&amp;username=you</code> returns them as JSON, and any website can read it.</span></div>
          </div>
          <p class="pp-source">LinkedIn, X and Medium don't show SVG images, so link to your GitHub profile from there instead.</p>
        </section>

        <section class="pp-section">
          <h2 class="h2">Questions about the ${esc(platform.name)} card</h2>
          <div class="faq">
            ${faq.map(([q, a], i) => `<details class="faq-item"${i === 0 ? " open" : ""}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("\n            ")}
          </div>
        </section>

        <section class="pp-section">
          <h2 class="h2">Stats cards for other platforms</h2>
          <p class="pp-more">Practice on more than one site? Show them all together in the <a href="/#build">All platforms card</a>, or pick another platform:</p>
          <div class="pp-others">
            ${others.map((p) => `<a href="/${COPY[p.id].slug}" style="--c: ${p.accent.light}; --c-dark: ${p.accent.dark}"><span class="pp-dot" aria-hidden="true"></span>${esc(p.name)}</a>`).join("\n            ")}
          </div>
        </section>
      </main>

      ${FOOTER}
    </div>
  </body>
</html>
`;
}


/* ---------- The year in review page: /coding-year-in-review ---------- */

const YEAR_SLUG = "coding-year-in-review";
function yearPage(sizesById) {
  const url = `${SITE}/${YEAR_SLUG}`;
  const list = PLATFORMS.filter((p) => supportedCards(p).includes("year"));
  const now = new Date();
  const years = [now.getUTCFullYear(), now.getUTCFullYear() - 1];
  const title = "Coding Year in Review Card for GitHub | Codeforces & LeetCode Wrapped";
  const description = `Make a ${years[0]} year in review card for your GitHub README from Codeforces, LeetCode, AtCoder, CodeChef or UVa: problems solved this year, active days, longest streak, best month and rating change. Free.`;
  const first = list[0];
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebPage", "@id": url, url, name: title, description, inLanguage: "en", isPartOf: { "@type": "WebSite", name: "Coder Stats Card", url: `${SITE}/` } },
      { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Coder Stats Card", item: `${SITE}/` }, { "@type": "ListItem", position: 2, name: "Year in review", item: url }] },
    ],
  };
  const faq = [
    ["How often is the data updated?", "Every 30 minutes, so up to 48 times a day. Solve a problem today and it shows up in your year card within about half an hour, and nobody ever sees numbers older than about an hour."],
    ["Is it problems solved or submissions?", "On Codeforces the big number is new problems solved that year, counting each problem once, on the day you first got it accepted. LeetCode, AtCoder, CodeChef and UVa share daily submissions, so for them the card counts submissions."],
    ["Can I make a card for last year?", `Yes, pick ${years[1]} in the Year box, or add &year=${years[1]} to the link. The cards keep the last 12 months of activity, so in December almost all of last year is still there, and the card says from which day it counts.`],
    ["Which platforms work?", `${list.map((p) => p.name).join(", ")}. These are the platforms that share daily activity. For the others, the profile and achievement cards show your totals.`],
    ["Will it change on January 1?", `Leave the year out of the link and the card always shows the current year, so it starts fresh in January. Keep &year=${years[0]} in the link if you want this year's card to stay as it is.`],
  ];
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}" />
    <link rel="canonical" href="${url}" />
    <link rel="alternate" hreflang="en" href="${url}" />
    <link rel="alternate" hreflang="x-default" href="${url}" />
    <meta name="robots" content="index, follow" />
    <meta name="color-scheme" content="light dark" />
    <meta name="theme-color" content="#f6f5fc" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Coder Stats Card" />
    <meta property="og:locale" content="en_US" />
    <meta property="og:title" content="Your coding year in review, on your GitHub profile" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${SITE}/og.png" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="Your coding year in review, on your GitHub profile" />
    <meta name="twitter:description" content="${esc(description)}" />
    <meta name="twitter:image" content="${SITE}/og.png" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <link rel="manifest" href="/site.webmanifest" />
    <script type="application/ld+json">${JSON.stringify(ld)}</script>

    ${HEAD_THEME}

    <script defer src="/js/analytics.js"></script>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap" />
    <link rel="stylesheet" href="/css/style.css" />
    <link rel="stylesheet" href="/css/platform.css" />
    <script type="module" src="/js/platform-page.js"></script>
  </head>
  <body>
    <!-- Made by scripts/build-pages.js. Edit that script, not this file. -->
    <div class="page">
      ${HEADER}

      <main class="pp pp-year-page" id="pp" data-platform="${first.id}">
        <nav class="pp-crumbs" aria-label="Breadcrumb"><a href="/">Coder Stats Card</a><span aria-hidden="true">/</span><span>Year in review</span></nav>
        <section class="pp-hero pp-hero-wide" style="--plat: #5a45f0; --plat-dark: #8f80ff">
          <div class="pp-copy">
            <p class="hero-kicker"><span class="live-dot" aria-hidden="true"></span><b>New</b> your ${years[0]} in code</p>
            <h1 class="pp-title">Your coding year in review, <span class="grad-text">on your GitHub profile</span></h1>
            <p class="pp-lede">Like a wrapped for competitive programming. One card with how many problems you solved this year, your active days, longest streak, busiest month and rating change, and a bar for every month. It keeps itself up to date all year.</p>

            <form class="pp-form" id="pp-form" novalidate>
              <input type="hidden" id="pp-card" value="year" />
              <label class="param"><span class="param-label">Platform</span>
                <select class="input select" id="pp-platform">${list.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join("")}</select>
              </label>
              <label class="param"><span class="param-label">Year</span>
                <select class="input select" id="pp-year">${years.map((y) => `<option value="${y}">${y}</option>`).join("")}</select>
              </label>
              <label class="param pp-handle"><span class="param-label">Your handle</span>
                <input class="input" id="pp-handle" placeholder="Your ${esc(first.name)} handle" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="40" />
              </label>
              <label class="param pp-handle"><span class="param-label">Theme</span>
                <select class="input select" id="pp-theme"><option value="auto">Auto light and dark</option>${Object.values(themes).map((t) => `<option value="${t.id}">${esc(t.label)}</option>`).join("")}</select>
              </label>
              <button class="button button-primary" type="submit" id="pp-go">Show my year</button>
            </form>
            <p class="small pp-hint" id="pp-hint">Showing a sample until you add yours.</p>
          </div>

          <div class="pp-preview">
            <div class="pp-stage" id="pp-stage">
              ${sampleImg(first, "year", sizesById[first.id].year, { eager: true, id: "pp-sample" })}
              <img class="pp-live" id="pp-live" alt="" hidden />
            </div>
            <div class="pp-code">
              <div class="pp-code-top"><div class="pp-tabs" role="tablist" aria-label="Where you'll use it"><button type="button" role="tab" class="is-on" aria-selected="true" data-out="readme">GitHub README</button><button type="button" role="tab" aria-selected="false" data-out="html">Website</button><button type="button" role="tab" aria-selected="false" data-out="link">Image link</button></div><button class="copy-button" type="button" id="pp-copy">Copy</button></div>
              <pre><code id="pp-snippet"></code></pre>
            </div>
          </div>
        </section>

        <section class="pp-section">
          <h2 class="h2">What your year in review card shows</h2>
          <ul class="pp-shows">
            <li>Problems solved this year on Codeforces, or submissions on the other platforms, as one big number</li>
            <li>Active days out of the days so far, so consistency shows, not only volume</li>
            <li>Your longest streak of the year, with its dates</li>
            <li>Your busiest month, and a bar for every month of the year</li>
            <li>Your rating at the start and end of the year, and the contests in between</li>
          </ul>
        </section>

        <section class="pp-section">
          <h2 class="h2">How to add your year in review to GitHub</h2>
          <ol class="pp-steps">
            <li><b>Pick your platform and year.</b> Codeforces counts problems solved. The others count submissions.</li>
            <li><b>Type your handle and copy the code.</b> On Auto, it switches between a light and a dark card with GitHub.</li>
            <li><b>Paste it in your profile README.</b> The repository named after your GitHub username. It updates on its own every 30 minutes.</li>
          </ol>
          <p class="pp-more">Want more? The <a href="/studio">Profile Studio</a> puts the year card next to an ASCII portrait, a snake and a 3D skyline, and the <a href="/#generator">README generator</a> writes your whole profile.</p>
        </section>

        <section class="pp-section">
          <h2 class="h2">Use it on your website, portfolio or Notion</h2>
          <p class="pp-more">Every card is a normal image link, so it works anywhere an image does, not only on GitHub. It stays live there too.</p>
          <div class="pp-anywhere">
            <div><b>Portfolio or website</b><span>Pick "Website" above and paste the HTML. It follows the visitor's light or dark mode, and works in plain HTML, React, Next.js, Astro, WordPress and Webflow.</span></div>
            <div><b>Notion, blogs and docs</b><span>Pick "Image link" and paste it as an image or embed. Notion, Hashnode, Obsidian and most Markdown sites show it.</span></div>
            <div><b>Your own design</b><span>Want the numbers, not the card? <code>/api/profile?platform=codeforces&amp;username=you</code> returns them as JSON, and any website can read it.</span></div>
          </div>
          <p class="pp-source">LinkedIn, X and Medium don't show SVG images, so link to your GitHub profile from there instead.</p>
        </section>

        <section class="pp-section">
          <h2 class="h2">Questions about the year in review card</h2>
          <div class="faq">
            ${faq.map(([q, a], i) => `<details class="faq-item"${i === 0 ? " open" : ""}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("\n            ")}
          </div>
        </section>

        <section class="pp-section">
          <h2 class="h2">Stats cards for each platform</h2>
          <div class="pp-others">
            ${PLATFORMS.map((p) => `<a href="/${COPY[p.id].slug}" style="--c: ${p.accent.light}; --c-dark: ${p.accent.dark}"><span class="pp-dot" aria-hidden="true"></span>${esc(p.name)}</a>`).join("\n            ")}
          </div>
        </section>
      </main>

      ${FOOTER}
    </div>
  </body>
</html>
`;
}

const allSizes = {};
for (const platform of PLATFORMS) {
  allSizes[platform.id] = samples(platform);
  writeFileSync(`${ROOT}/${COPY[platform.id].slug}.html`, page(platform, allSizes[platform.id]));
}
writeFileSync(`${ROOT}/${YEAR_SLUG}.html`, yearPage(allSizes));

// Sitemap: the home page, the Studio and every platform page.
const urls = [
  ["", "1.0"],
  ["studio", "0.9"],
  [YEAR_SLUG, "0.9"],
  ...PLATFORMS.map((p) => [COPY[p.id].slug, "0.8"]),
];
writeFileSync(
  `${ROOT}/sitemap.xml`,
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([path, pr]) => `  <url>
    <loc>${SITE}/${path}</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${pr}</priority>
  </url>`).join("\n")}
</urlset>
`,
);

// Platform links on the home page, between the markers.
const indexPath = `${ROOT}/index.html`;
const index = readFileSync(indexPath, "utf8");
const A = "<!-- platform-links:start -->";
const B = "<!-- platform-links:end -->";
if (index.includes(A)) {
  const links = PLATFORMS.map((p) => `<a href="/${COPY[p.id].slug}" style="--c: ${p.accent.light}; --c-dark: ${p.accent.dark}"><span class="pp-dot" aria-hidden="true"></span>${esc(p.name)}</a>`).join("\n            ");
  writeFileSync(indexPath, index.slice(0, index.indexOf(A) + A.length) + "\n            " + links + "\n            " + index.slice(index.indexOf(B)));
}
console.log(`Built ${PLATFORMS.length} platform pages.`);
