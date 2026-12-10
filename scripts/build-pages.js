// Builds one landing page per coding platform, like /leetcode-stats-card.
//
//   node scripts/build-pages.js
//
// Run it again after changing the platform words (scripts/platform-copy.js),
// the cards, or the shared header and footer in studio.html. It writes:
//   <slug>.html                    one page per platform
//   <platform>-wrapped.html, <platform>-<card>.html   the focused pages (scripts/focus-copy.js)
//   platforms.html                 the list of all platforms
//   img/samples/<id>-<card>-<light|dark>.svg   the sample cards on those pages
//   the platform list in sitemap.xml and the platform links on the home page
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { getCard } from "../js/lib/cards/index.js";
import { renderPlatformCard } from "../js/lib/cards/platform.js";
import { getPlatform, PLATFORMS, supportedCards } from "../js/lib/platforms/index.js";
import { samplePlatformStats } from "../js/lib/sample.js";
import { themes } from "../js/lib/themes.js";
import { COPY, PALETTE } from "./platform-copy.js";
import { CARD_PAGES, WRAPPED } from "./focus-copy.js";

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

/** The page's colors, in the platform's own palette, for light and dark. */
function paletteStyle(id) {
  const vars = (c) => `--accent: ${c.a1}; --accent-2: ${c.a2}; --accent-3: ${c.a3}; --accent-soft: color-mix(in srgb, ${c.a1} 14%, transparent); --btn-grad: linear-gradient(115deg, ${c.btn[0]} 0%, ${c.btn[1]} 100%); --btn-glow: color-mix(in srgb, ${c.btn[0]} 55%, transparent); --header-line: linear-gradient(90deg, transparent, ${c.a1} 30%, ${c.a2} 70%, transparent);`;
  const p = PALETTE[id];
  return `<style>
      /* ${id} colors */
      :root { ${vars(p.light)} }
      :root[data-theme="dark"] { ${vars(p.dark)} }
    </style>`;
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
    ["Is it free? Do I need an account?", "It's free, with no sign up. You only need your public profile name. Nothing is stored about you."],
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
    ${paletteStyle(platform.id)}
  </head>
  <body class="pp-themed">
    <!-- Made by scripts/build-pages.js. Edit that script or scripts/platform-copy.js, not this file. -->
    <div class="page">
      ${HEADER}

      <main class="pp" id="pp" data-platform="${platform.id}" data-name="${esc(platform.name)}" data-cards="${cards.join(",")}">
        <nav class="pp-crumbs" aria-label="Breadcrumb"><a href="/">Coder Stats Card</a><span aria-hidden="true">/</span><span>${esc(platform.name)}</span></nav>
        <section class="pp-hero" style="--plat: ${platform.accent.light}; --plat-dark: ${platform.accent.dark}">
          <div class="pp-copy">
            <p class="hero-kicker"><span class="live-dot" aria-hidden="true"></span><b>Live</b> ${esc(platform.name)} stats, free with no sign up</p>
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
            <div class="pp-share">
              <span class="pp-share-text"><b>Share it on LinkedIn or X.</b> They don't show SVG, so download a PNG.</span>
              <select class="input select" id="pp-size" aria-label="Image size">
                <option value="square">Square post</option>
                <option value="wide">Wide post</option>
                <option value="story">Story</option>
                <option value="card">Just the card</option>
              </select>
              <button class="copy-button" type="button" id="pp-png">Download PNG</button>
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
          <p class="pp-more">Want more than one card? The <a href="/github-profile-readme-generator?platform=${platform.id}">README generator</a> writes your whole profile, and the <a href="/studio">Profile Studio</a> adds an ASCII portrait, a snake and a 3D skyline.</p>
        </section>

        <section class="pp-section">
          <h2 class="h2">Use it on your website, portfolio or Notion</h2>
          <p class="pp-more">Every card is a normal image link, so it works anywhere an image does, not only on GitHub. It stays live there too.</p>
          <div class="pp-anywhere">
            <div><b>Portfolio or website</b><span>Pick "Website" above and paste the HTML. It follows the visitor's light or dark mode, and works in plain HTML, React, Next.js, Astro, WordPress and Webflow.</span></div>
            <div><b>Notion, blogs and docs</b><span>Pick "Image link" and paste it as an image or embed. Notion, Hashnode, Obsidian and most Markdown sites show it.</span></div>
            <div><b>One line widget</b><span>Paste <code>&lt;script src="https://coderstatscard.vercel.app/widget.js" data-platform="${platform.id}" data-username="you" async&gt;&lt;/script&gt;</code> where the card should go. It follows light and dark mode as it changes.</span></div>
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

${
          focusLinks(platform.id, null).length
            ? `
        <section class="pp-section">
          <h2 class="h2">Popular ${esc(platform.name)} pages</h2>
          <div class="tool-grid">
            ${focusLinks(platform.id, null).join("\n            ")}
          </div>
        </section>
`
            : ""
        }
        <section class="pp-section">
          <h2 class="h2">Stats cards for other platforms</h2>
          <p class="pp-more">Practice on more than one site? Show them all together in the <a href="/github-readme-card-builder?card=combined">All platforms card</a>, or pick another platform:</p>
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
            <div class="pp-share">
              <span class="pp-share-text"><b>Share it on LinkedIn or X.</b> They don't show SVG, so download a PNG.</span>
              <select class="input select" id="pp-size" aria-label="Image size">
                <option value="square">Square post</option>
                <option value="wide">Wide post</option>
                <option value="story">Story</option>
                <option value="card">Just the card</option>
              </select>
              <button class="copy-button" type="button" id="pp-png">Download PNG</button>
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
          <p class="pp-more">Want more? The <a href="/studio">Profile Studio</a> puts the year card next to an ASCII portrait, a snake and a 3D skyline, and the <a href="/github-profile-readme-generator">README generator</a> writes your whole profile.</p>
        </section>

        <section class="pp-section">
          <h2 class="h2">Use it on your website, portfolio or Notion</h2>
          <p class="pp-more">Every card is a normal image link, so it works anywhere an image does, not only on GitHub. It stays live there too.</p>
          <div class="pp-anywhere">
            <div><b>Portfolio or website</b><span>Pick "Website" above and paste the HTML. It follows the visitor's light or dark mode, and works in plain HTML, React, Next.js, Astro, WordPress and Webflow.</span></div>
            <div><b>Notion, blogs and docs</b><span>Pick "Image link" and paste it as an image or embed. Notion, Hashnode, Obsidian and most Markdown sites show it.</span></div>
            <div><b>One line widget</b><span>Paste <code>&lt;script src="https://coderstatscard.vercel.app/widget.js" data-platform="codeforces" data-username="you" async&gt;&lt;/script&gt;</code> where the card should go. It follows light and dark mode as it changes.</span></div>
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
          <h2 class="h2">Wrapped ${WRAP_YEAR} for your platform</h2>
          <div class="tool-grid">
            ${FOCUS.filter((f) => f.wrapped).map((f) => `<a class="tool-tile" href="/${f.slug}"><b>${esc(f.platform.name)} Wrapped ${WRAP_YEAR}</b><span>${esc(f.platform.id === "codeforces" ? "Problems solved, streak and rating change" : "Submissions, streak and rating change")}</span></a>`).join("\n            ")}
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

/* ---------- Focused pages: one card on one platform ---------- */
// The Wrapped pages (/codeforces-wrapped, ...) and the card pages
// (/leetcode-heatmap, ...). Words live in scripts/focus-copy.js.

// The Wrapped pages are about the year that's ending: in January they still
// talk about last year, from February on about this one.
const NOW = new Date();
const WRAP_YEAR = NOW.getUTCMonth() === 0 ? NOW.getUTCFullYear() - 1 : NOW.getUTCFullYear();
const withYear = (s) => s.replaceAll("{year}", String(WRAP_YEAR));

/** Every focused page, ready to build: Wrapped pages first, then card pages. */
const FOCUS = [
  ...Object.entries(WRAPPED).map(([id, w]) => {
    const platform = getPlatform(id);
    return {
      kind: "wrapped",
      slug: w.slug,
      platform,
      card: "year",
      name: `Wrapped ${WRAP_YEAR}`,
      title: withYear(w.title),
      description: withYear(w.description),
      h1: [`${platform.name} Wrapped`, String(WRAP_YEAR)],
      kicker: `<b>New</b> your ${WRAP_YEAR} on ${esc(platform.name)}`,
      lede: w.lede,
      shows: [
        id === "codeforces" ? "New problems solved this year, each counted once" : "Your submissions this year, as one big number",
        "Active days out of the days so far, so showing up counts, not only volume",
        "Your longest streak of the year, with its dates",
        "Your busiest month, and a bar for every month",
        `Your ${platform.name} rating at the start and end of the year`,
      ],
      why: w.counts,
      faq: [
        ["How do I share my Wrapped on LinkedIn or X?", "Pick a size under the card and press Download PNG. Square works best for LinkedIn and X posts, Story for Instagram. LinkedIn and X don't show live SVG cards, so the PNG is a snapshot of today."],
        ...w.faq.map(([q, a]) => [withYear(q), withYear(a)]),
        ["Can I keep it on my GitHub profile?", `Yes. Copy the code and paste it into your profile README. Keep &year=${WRAP_YEAR} in the link and the card stays on ${WRAP_YEAR}; take it out and it starts fresh every January.`],
      ],
      wrapped: true,
    };
  }),
  ...CARD_PAGES.map((c) => ({
    kind: "card",
    ...c,
    platform: getPlatform(c.platform),
    kicker: `<b>Live</b> ${esc(getPlatform(c.platform).name)} ${esc(c.name.toLowerCase())}, updated every 30 minutes`,
  })),
];

/** Links to the other focused pages for the same platform, and its main page. */
function focusLinks(platformId, self) {
  const list = FOCUS.filter((f) => f.platform.id === platformId && f.slug !== self);
  return list.map((f) => `<a class="tool-tile" href="/${f.slug}"><b>${esc(f.platform.name)} ${esc(f.kind === "wrapped" ? `Wrapped ${WRAP_YEAR}` : f.name.toLowerCase())}</b><span>${esc(f.kind === "wrapped" ? "Your year in review, to share or keep" : f.short)}</span></a>`);
}

function focusPage(f, sizes) {
  const { platform } = f;
  const url = `${SITE}/${f.slug}`;
  const c = COPY[platform.id];
  const handleLabel = platform.id === "atcoder" ? "user name" : platform.id === "codeforces" ? "handle" : "username";
  const size = sizes[f.card];
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebPage", "@id": url, url, name: f.title, description: f.description, inLanguage: "en", isPartOf: { "@type": "WebSite", name: "Coder Stats Card", url: `${SITE}/` }, about: { "@type": "Thing", name: platform.name } },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Coder Stats Card", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: `${platform.name} stats card`, item: `${SITE}/${c.slug}` },
          { "@type": "ListItem", position: 3, name: f.name, item: url },
        ],
      },
    ],
  };
  const faq = [
    ["How often is the data updated?", `Every 30 minutes, so up to 48 times a day. Nobody ever sees ${platform.name} numbers older than about an hour, and if ${platform.name} is down for a while, the card keeps your last good numbers.`],
    ...f.faq,
    ["Is it free? Do I need an account?", "It's free, with no sign up. You only need your public profile name. Nothing is stored about you."],
  ];
  const years = [WRAP_YEAR, WRAP_YEAR - 1];
  const related = focusLinks(platform.id, f.slug);
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${esc(f.title)}</title>
    <meta name="description" content="${esc(f.description)}" />
    <link rel="canonical" href="${url}" />
    <link rel="alternate" hreflang="en" href="${url}" />
    <link rel="alternate" hreflang="x-default" href="${url}" />
    <meta name="robots" content="index, follow" />
    <meta name="color-scheme" content="light dark" />
    <meta name="theme-color" content="#f6f5fc" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Coder Stats Card" />
    <meta property="og:locale" content="en_US" />
    <meta property="og:title" content="${esc(f.h1.join(" "))}" />
    <meta property="og:description" content="${esc(f.description)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${SITE}/og.png" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(f.h1.join(" "))}" />
    <meta name="twitter:description" content="${esc(f.description)}" />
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
    ${paletteStyle(platform.id)}
  </head>
  <body class="pp-themed">
    <!-- Made by scripts/build-pages.js. Edit that script or scripts/focus-copy.js, not this file. -->
    <div class="page">
      ${HEADER}

      <main class="pp${f.wrapped ? " pp-year-page" : ""}" id="pp" data-platform="${platform.id}" data-name="${esc(platform.name)}">
        <nav class="pp-crumbs" aria-label="Breadcrumb"><a href="/">Coder Stats Card</a><span aria-hidden="true">/</span><a href="/${c.slug}">${esc(platform.name)}</a><span aria-hidden="true">/</span><span>${esc(f.name)}</span></nav>
        <section class="pp-hero${size.w > 600 ? " pp-hero-wide" : ""}" style="--plat: ${platform.accent.light}; --plat-dark: ${platform.accent.dark}">
          <div class="pp-copy">
            <p class="hero-kicker"><span class="live-dot" aria-hidden="true"></span>${f.kicker}</p>
            <h1 class="pp-title">${esc(f.h1[0])} <span class="grad-text">${esc(f.h1[1])}</span></h1>
            <p class="pp-lede">${esc(f.lede)}</p>

            <form class="pp-form" id="pp-form" novalidate>
              <input type="hidden" id="pp-card" value="${f.card}" />${
                f.wrapped
                  ? `
              <label class="param"><span class="param-label">Year</span>
                <select class="input select" id="pp-year">${years.map((y) => `<option value="${y}">${y}</option>`).join("")}</select>
              </label>`
                  : ""
              }
              <label class="param pp-handle"><span class="param-label">Your ${esc(platform.name)} ${handleLabel}</span>
                <input class="input" id="pp-handle" placeholder="Your ${esc(platform.name)} ${handleLabel}" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="40" />
              </label>
              <label class="param"><span class="param-label">Theme</span>
                <select class="input select" id="pp-theme"><option value="auto">Auto light and dark</option>${Object.values(themes).map((t) => `<option value="${t.id}">${esc(t.label)}</option>`).join("")}</select>
              </label>
              <button class="button button-primary" type="submit" id="pp-go">${f.wrapped ? "Show my Wrapped" : "Show my card"}</button>
            </form>
            <p class="small pp-hint" id="pp-hint">${esc(platform.hint)}. Showing a sample until you add yours.</p>
          </div>

          <div class="pp-preview">
            <div class="pp-stage" id="pp-stage">
              ${sampleImg(platform, f.card, size, { eager: true, id: "pp-sample" })}
              <img class="pp-live" id="pp-live" alt="" hidden />
            </div>
            <div class="pp-code">
              <div class="pp-code-top"><div class="pp-tabs" role="tablist" aria-label="Where you'll use it"><button type="button" role="tab" class="is-on" aria-selected="true" data-out="readme">GitHub README</button><button type="button" role="tab" aria-selected="false" data-out="html">Website</button><button type="button" role="tab" aria-selected="false" data-out="link">Image link</button></div><button class="copy-button" type="button" id="pp-copy">Copy</button></div>
              <pre><code id="pp-snippet"></code></pre>
            </div>
            <div class="pp-share">
              <span class="pp-share-text"><b>Share it on LinkedIn or X.</b> They don't show SVG, so download a PNG.</span>
              <select class="input select" id="pp-size" aria-label="Image size">
                <option value="square">Square post</option>
                <option value="wide">Wide post</option>
                <option value="story">Story</option>
                <option value="card">Just the card</option>
              </select>
              <button class="copy-button" type="button" id="pp-png">Download PNG</button>
            </div>
          </div>
        </section>

        <section class="pp-section">
          <h2 class="h2">What ${f.wrapped ? `your ${esc(platform.name)} Wrapped` : "the card"} shows</h2>
          <ul class="pp-shows">${f.shows.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
          <p class="pp-source">${esc(f.why)}</p>
        </section>

        <section class="pp-section">
          <h2 class="h2">How to add it to your GitHub profile</h2>
          <ol class="pp-steps">
            <li><b>Type your ${handleLabel}.</b> Use the name from your ${esc(platform.name)} profile address${f.wrapped ? ", and pick the year" : ""}.</li>
            <li><b>Copy the code.</b> On Auto, it switches between a light and a dark card with GitHub's theme.</li>
            <li><b>Paste it in your profile README.</b> That's the README.md in the repository named after your GitHub username. It updates on its own every 30 minutes.</li>
          </ol>
          <p class="pp-more">It also works on a website, portfolio or Notion page: pick "Website" or "Image link" above the code. Want more cards? See every <a href="/${c.slug}">${esc(platform.name)} card</a>, or let the <a href="/github-profile-readme-generator?platform=${platform.id}">README generator</a> write your whole profile.</p>
        </section>

        <section class="pp-section">
          <h2 class="h2">Questions</h2>
          <div class="faq">
            ${faq.map(([q, a], i) => `<details class="faq-item"${i === 0 ? " open" : ""}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("\n            ")}
          </div>
        </section>

        <section class="pp-section">
          <h2 class="h2">More for ${esc(platform.name)}</h2>
          <div class="tool-grid">
            <a class="tool-tile" href="/${c.slug}"><b>All ${esc(platform.name)} cards</b><span>Every card, with examples and a quick maker</span></a>
            ${related.join("\n            ")}
            <a class="tool-tile" href="/platforms"><b>Other platforms</b><span>Cards for all 13 coding sites</span></a>
          </div>
        </section>
      </main>

      ${FOOTER}
    </div>
  </body>
</html>
`;
}

/* ---------- Tool pages: /resume and /me ---------- */

/** A page with the shared header and footer around its own content. */
function toolPage({ slug, title, description, ogTitle, body, script, css = [], index = true }) {
  const url = `${SITE}/${slug}`;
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
    <meta name="robots" content="${index ? "index, follow" : "noindex, follow"}" />
    <meta name="color-scheme" content="light dark" />
    <meta name="theme-color" content="#f6f5fc" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Coder Stats Card" />
    <meta property="og:locale" content="en_US" />
    <meta property="og:title" content="${esc(ogTitle ?? title)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${SITE}/og.png" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(ogTitle ?? title)}" />
    <meta name="twitter:description" content="${esc(description)}" />
    <meta name="twitter:image" content="${SITE}/og.png" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <link rel="manifest" href="/site.webmanifest" />
    <script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "WebApplication", name: ogTitle ?? title, url, description, applicationCategory: "DeveloperApplication", operatingSystem: "Any", offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } })}</script>

    ${HEAD_THEME}

    <script defer src="/js/analytics.js"></script>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap" />
    <link rel="stylesheet" href="/css/style.css" />
    <link rel="stylesheet" href="/css/platform.css" />
${css.map((c) => `    <link rel="stylesheet" href="${c}" />`).join("\n")}
    <script type="module" src="${script}"></script>
  </head>
  <body>
    <!-- Made by scripts/build-pages.js. Edit that script, not this file. -->
    <div class="page">
      ${HEADER}
${body}
      ${FOOTER}
    </div>
  </body>
</html>
`;
}

const RESUME_BODY = `
      <main class="pp rs" id="rs">
        <nav class="pp-crumbs" aria-label="Breadcrumb"><a href="/">Coder Stats Card</a><span aria-hidden="true">/</span><span>README resume</span></nav>
        <section class="rs-intro">
          <p class="hero-kicker"><span class="live-dot" aria-hidden="true"></span><b>New</b> resume for your GitHub profile</p>
          <h1 class="pp-title">GitHub README resume <span class="grad-text">generator</span></h1>
          <p class="pp-lede">Fill in the form and get a clean resume in Markdown for your GitHub profile README: experience, projects, skills, education, live coding badges and your latest articles. It also gives you one plain line of your ratings for a PDF resume. Free, no sign up, and your details stay in this browser.</p>
          <div class="rs-actions"><button type="button" class="button" id="rs-example">Fill with an example</button><button type="button" class="button" id="rs-clear">Start empty</button></div>
        </section>

        <div class="rs-layout">
          <form class="rs-form" id="rs-form" autocomplete="off" onsubmit="return false">
            <fieldset class="rs-box"><legend>About you</legend>
              <div class="rs-grid">
                <label class="param"><span class="param-label">Name</span><input class="input" data-k="name" placeholder="Alex Kumar" /></label>
                <label class="param"><span class="param-label">Headline</span><input class="input" data-k="headline" placeholder="Software engineer and competitive programmer" /></label>
                <label class="param"><span class="param-label">Location</span><input class="input" data-k="location" placeholder="Bengaluru, India" /></label>
                <label class="param"><span class="param-label">Looking for (optional)</span><input class="input" data-k="open" placeholder="Open to SDE roles from 2027" /></label>
                <label class="param rs-wide"><span class="param-label">About me</span><textarea class="input textarea" rows="3" data-k="about" placeholder="Two or three lines about what you build and enjoy."></textarea></label>
              </div>
              <label class="check"><input type="checkbox" data-k="center" /><span>Center the top of the resume</span></label>
            </fieldset>

            <fieldset class="rs-box"><legend>Contact</legend>
              <div class="rs-grid">
                <label class="param"><span class="param-label">Email</span><input class="input" data-k="email" placeholder="you@example.com" /></label>
                <label class="param"><span class="param-label">Website</span><input class="input" data-k="website" placeholder="you.dev" /></label>
                <label class="param"><span class="param-label">LinkedIn</span><input class="input" data-k="linkedin" placeholder="Username or profile link" /></label>
                <label class="param"><span class="param-label">GitHub</span><input class="input" data-k="github" placeholder="Your GitHub username" /></label>
                <label class="param"><span class="param-label">X</span><input class="input" data-k="x" placeholder="Username" /></label>
                <label class="param"><span class="param-label">PDF resume link (optional)</span><input class="input" data-k="resumePdf" placeholder="Link to your PDF" /></label>
              </div>
            </fieldset>

            <fieldset class="rs-box"><legend>Experience</legend><div id="rs-experience"></div></fieldset>
            <fieldset class="rs-box"><legend>Projects</legend><div id="rs-projects"></div></fieldset>

            <fieldset class="rs-box"><legend>Skills</legend>
              <div class="rs-grid">
                <label class="param"><span class="param-label">Languages</span><input class="input" data-k="languages" placeholder="C++, Python, TypeScript" /></label>
                <label class="param"><span class="param-label">Frameworks</span><input class="input" data-k="frameworks" placeholder="React, Node.js" /></label>
                <label class="param"><span class="param-label">Tools</span><input class="input" data-k="tools" placeholder="Git, Docker, PostgreSQL" /></label>
                <label class="param"><span class="param-label">Show skills as</span><select class="input select" data-k="skillStyle"><option value="badges">Small badges</option><option value="card">One tech stack card</option><option value="text">Plain text</option></select></label>
              </div>
            </fieldset>

            <fieldset class="rs-box"><legend>Education</legend><div id="rs-education"></div></fieldset>

            <fieldset class="rs-box"><legend>Achievements</legend>
              <label class="param rs-wide"><span class="param-label">One per line</span><textarea class="input textarea" rows="3" data-k="achievements" placeholder="ICPC Asia Regionals 2025: rank 38"></textarea></label>
            </fieldset>

            <fieldset class="rs-box"><legend>Coding profiles</legend>
              <p class="small">Live badges that update every 30 minutes, plus your two main profile cards.</p>
              <div class="rs-grid" id="rs-coding"></div>
            </fieldset>

            <fieldset class="rs-box"><legend>Latest articles</legend>
              <div class="rs-grid">
                <label class="param"><span class="param-label">Where you write</span><select class="input select" data-k="articles.source" id="rs-art-source"></select></label>
                <label class="param"><span class="param-label">Username, blog or feed</span><input class="input" data-k="articles.user" placeholder="Leave empty to skip" /></label>
              </div>
              <label class="check"><input type="checkbox" data-k="articles.links" /><span>Also list them as clickable links (GitHub Action)</span></label>
              <div id="rs-workflow" hidden>
                <p class="small">Save this as <code>.github/workflows/blog-posts.yml</code> in your profile repository. It writes your latest posts into the README as links every 6 hours.</p>
                <pre class="rs-yaml" id="rs-yaml"></pre>
                <button type="button" class="copy-button" id="rs-copy-yaml">Copy the workflow</button>
              </div>
            </fieldset>
          </form>

          <div class="rs-out">
            <div class="rs-out-top">
              <div class="embed-tabs" role="tablist" aria-label="View">
                <button type="button" role="tab" class="embed-tab" data-rs-tab="preview" aria-selected="true">Preview</button>
                <button type="button" role="tab" class="embed-tab" data-rs-tab="code" aria-selected="false">Markdown</button>
              </div>
              <div class="rs-buttons"><button type="button" class="copy-button" id="rs-copy">Copy Markdown</button><button type="button" class="copy-button" id="rs-download">Download README.md</button></div>
            </div>
            <div class="rs-preview gh-body" id="rs-preview"></div>
            <div id="rs-code-box" hidden><pre class="rs-code"><code id="rs-code"></code></pre></div>
            <div class="rs-line-box">
              <div><b>For your PDF resume</b><span class="small">One plain line of your ratings, read live.</span></div>
              <p id="rs-line"></p>
              <button type="button" class="copy-button" id="rs-copy-line">Copy</button>
            </div>
          </div>
        </div>

        <section class="pp-section">
          <h2 class="h2">Questions about the README resume</h2>
          <div class="faq">
            <details class="faq-item" open><summary>Where do I paste it?</summary><p>In the README.md of the repository named after your GitHub username. GitHub shows that README at the top of your profile. You can also paste it into any Markdown page, like a portfolio built with Astro or a Notion page.</p></details>
            <details class="faq-item"><summary>How often is the data updated?</summary><p>The coding badges and profile cards refresh every 30 minutes, and the latest articles card every hour. The rest of the resume is plain text that changes only when you edit it.</p></details>
            <details class="faq-item"><summary>Is my information saved or sent anywhere?</summary><p>No. Everything stays in this browser, saved so a reload doesn't lose your work. The only requests are the ones that read your public coding profiles for the ratings line.</p></details>
            <details class="faq-item"><summary>Can my latest articles show up automatically?</summary><p>Yes, two ways. The articles card shows your five newest posts from dev.to, Medium, Hashnode, Substack or any RSS feed and updates every hour. For clickable titles, add the small GitHub Action shown under "Latest articles": it writes the links into your README every 6 hours.</p></details>
          </div>
        </section>
      </main>`;

const ME_BODY = `
      <main class="pp me" id="me">
        <section id="me-form-box">
          <nav class="pp-crumbs" aria-label="Breadcrumb"><a href="/">Coder Stats Card</a><span aria-hidden="true">/</span><span>Coder page</span></nav>
          <div class="rs-intro">
            <p class="hero-kicker"><span class="live-dot" aria-hidden="true"></span><b>New</b> one link for every coding profile</p>
            <h1 class="pp-title">All your coding profiles <span class="grad-text">in one link</span></h1>
            <p class="pp-lede">Make a public page with your Codeforces, LeetCode, AtCoder, CodeChef and other profiles, live and in one place. Put the link in your resume, LinkedIn bio or email signature. No account: the whole page lives in the link.</p>
          </div>
          <form class="rs-form me-form" id="me-form" autocomplete="off" onsubmit="return false">
            <fieldset class="rs-box"><legend>You</legend>
              <div class="rs-grid">
                <label class="param"><span class="param-label">Name</span><input class="input" id="me-name" placeholder="Alex Kumar" maxlength="60" /></label>
                <label class="param"><span class="param-label">One line about you</span><input class="input" id="me-bio" placeholder="Competitive programmer, final year at NIT Trichy" maxlength="200" /></label>
              </div>
            </fieldset>
            <fieldset class="rs-box"><legend>Coding profiles</legend><div class="rs-grid me-grid" id="me-handles"></div></fieldset>
            <fieldset class="rs-box"><legend>Links</legend><div class="rs-grid" id="me-links"></div></fieldset>
          </form>
          <div class="me-result">
            <div><b>Your link</b><code id="me-link"></code></div>
            <div class="me-result-buttons"><button type="button" class="copy-button" id="me-copy">Copy link</button><a class="button button-primary" id="me-open" href="/me">Open my page</a></div>
          </div>
        </section>

        <section id="me-profile" hidden>
          <div class="me-head">
            <img class="me-avatar" id="me-avatar" alt="" width="96" height="96" hidden />
            <div>
              <p class="me-name" id="me-name-out" role="heading" aria-level="1"></p>
              <p class="me-bio" id="me-bio-out"></p>
              <div class="me-chips" id="me-chips"></div>
            </div>
          </div>
          <p class="me-line" id="me-line" hidden></p>
          <div class="me-cards" id="me-cards"></div>
          <div class="me-tools">
            <div class="pp-code">
              <div class="pp-code-top"><span>These profiles on your GitHub README</span><button class="copy-button" type="button" id="me-copy-readme">Copy</button></div>
              <pre><code id="me-readme"></code></pre>
            </div>
            <div class="pp-share"><span class="pp-share-text"><b>Share on LinkedIn or X.</b> A square image of all your profiles.</span><button class="copy-button" type="button" id="me-share">Download PNG</button></div>
            <p class="small">Stats refresh every 30 minutes. <a href="/me">Make your own page</a>.</p>
          </div>
        </section>
      </main>`;

/* ---------- The tools from the home page, one page each ---------- */
// Their markup lives in scripts/sections/*.html; js/app.js runs whichever
// sections a page has.

const section = (name) => readFileSync(`${ROOT}/scripts/sections/${name}.html`, "utf8");

/** The questions at the bottom of a tool page. The first one starts open. */
const faqHtml = (heading, items) => `
        <section class="pp-section">
          <h2 class="h2">${heading}</h2>
          <div class="faq">
            ${items.map(([q, a], i) => `<details class="faq-item"${i === 0 ? " open" : ""}><summary>${esc(q)}</summary><p>${a}</p></details>`).join("\n            ")}
          </div>
        </section>`;

// Every tool, for the "More tools" links at the bottom of each tool page.
const TOOLS = [
  ["github-readme-card-builder", "Card builder", "One card at a time, with themes and colors"],
  ["github-profile-readme-generator", "README generator", "A whole profile README in one go"],
  ["studio", "Profile Studio", "ASCII portrait, terminal intro, snake and skyline"],
  [YEAR_SLUG, "Year in review", "Your coding year on one card"],
  ["resume", "README resume", "A Markdown resume for your profile"],
  ["me", "Coder page", "All your coding profiles in one link"],
  ["compare-coding-profiles", "Compare profiles", "You and a friend, side by side"],
  ["card-url-options", "Card URL options", "Every option, and the JSON API"],
  ["platforms", "All platforms", "Cards for all 13 coding sites"],
];
const moreTools = (self) => `
        <section class="pp-section">
          <h2 class="h2">More free tools for your profile</h2>
          <div class="tool-grid">
            ${TOOLS.filter(([slug]) => slug !== self)
              .map(([slug, name, line]) => `<a class="tool-tile" href="/${slug}"><b>${name}</b><span>${line}</span></a>`)
              .join("\n            ")}
          </div>
        </section>`;

const crumbs = (name) =>
  `<nav class="pp-crumbs" aria-label="Breadcrumb"><a href="/">Coder Stats Card</a><span aria-hidden="true">/</span><span>${name}</span></nav>`;

// The handle box: the platform picker, a handle and a button. Same ids as on
// the home page, so js/app.js treats it the same way.
const HANDLE_BOX = `
          <form class="hero-form" id="hero-form" novalidate>
            <label for="platform" class="sr-only">Platform</label>
            <select id="platform" class="input input-lg select platform-select"></select>
            <label for="handle" class="sr-only">Your handle</label>
            <input id="handle" class="input input-lg" placeholder="Your handle" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="24" aria-describedby="handle-error" />
            <button class="button button-primary button-lg" type="submit" id="handle-submit">Load my stats</button>
          </form>
          <p id="handle-error" class="form-error" role="alert"></p>
          <div class="platform-strip">
            <p class="platform-strip-label">Works with</p>
            <div class="platform-chips" id="platform-chips"></div>
          </div>`;

const intro = ({ name, kicker, h1, lede, box = true }) => `
        ${crumbs(name)}
        <section class="tool-intro">
          <p class="hero-kicker"><span class="live-dot" aria-hidden="true"></span>${kicker}</p>
          <h1 class="pp-title">${h1}</h1>
          <p class="pp-lede">${lede}</p>${box ? HANDLE_BOX : ""}
        </section>`;

const BUILDER_BODY = `
      <main class="pp tool-page" id="tool">${intro({
        name: "Card builder",
        kicker: "<b>Live</b> cards from 13 coding platforms",
        h1: 'GitHub README stats <span class="grad-text">card builder</span>',
        lede: "Make a live stats card for your GitHub profile README from LeetCode, Codeforces, AtCoder, CodeChef, GeeksforGeeks and 8 more coding platforms. Load your handle, pick a card, choose a theme and copy the code. The card updates itself every 30 minutes.",
      })}
${section("builder")}
${section("standing")}
${faqHtml("Questions about the cards", [
  ["How do I add the card to my GitHub profile?", "Copy the code under the card and paste it into the README.md of your profile repository, the one named exactly like your GitHub username. GitHub shows that README at the top of your profile, and the card stays live there."],
  ["How often is the data updated?", "Your stats refresh every <b>30 minutes</b>, so up to 48 times a day. Upcoming contests refresh every 10 minutes. If a coding site is down, the card keeps your last good numbers instead of showing an error."],
  ["Will the card match GitHub dark mode?", 'Yes. Tick "Match GitHub light and dark mode" and pick a theme for each. Visitors then see the card that matches their GitHub theme.'],
  ["Can I show all my platforms on one card?", 'Yes. Pick the <b>All platforms</b> card and type a handle for each site you use. It shows every platform in one card, with your rating or problems solved for each.'],
  ["Can I use the card outside GitHub?", 'Yes. Every card is a normal image link, so it works on a portfolio, a blog, Notion or docs. Choose the HTML tab for website code, or see the <a href="/card-url-options">card URL options</a> for the JSON API and the website widget.'],
])}
${moreTools("github-readme-card-builder")}
      </main>`;

const GENERATOR_BODY = `
      <main class="pp tool-page" id="tool">${intro({
        name: "README generator",
        kicker: "<b>Free</b> and no sign up",
        h1: 'GitHub profile <span class="grad-text">README generator</span>',
        lede: "Build your whole GitHub profile README in one go: a header banner, a typing intro, live coding stats from 13 platforms, a tech stack, social links and upcoming contests. Load your handle, tick the sections you want, then copy or download the README.md.",
      })}
${section("generator")}
${faqHtml("Questions about the README generator", [
  ["Where do I put the README?", "Create a public repository named exactly like your GitHub username, then add the README.md there. GitHub shows it at the top of your profile page. If the repository already has a README, replace its text with the new one."],
  ["Do the stats in the README stay up to date?", "Yes. Every card is a live image that refreshes every 30 minutes, so new contests and solved problems show up on their own. You never need to edit the README again for that."],
  ["Can I add more than one coding platform?", 'Yes. Turn on "All my platforms" under More sections and type a handle for each site. Handles you type here are remembered for the card builder too.'],
  ["How do I add an ASCII portrait, a snake or a 3D skyline?", 'Those live in the <a href="/studio">Profile Studio</a>. It makes the files and the README code for them.'],
  ["Is it free?", "Yes. There is no account, no sign up and no limit. Your choices stay in this browser."],
])}
${moreTools("github-profile-readme-generator")}
      </main>`;

const COMPARE_BODY = `
      <main class="pp tool-page" id="tool">${intro({
        name: "Compare profiles",
        kicker: "<b>Live</b> head to head",
        h1: 'Compare two <span class="grad-text">coding profiles</span>',
        lede: "Put your Codeforces, LeetCode, AtCoder or CodeChef profile next to a friend's and see who leads on rating, best rating, problems solved, contests and more. Pick a platform, type two handles and press Compare.",
        box: false,
      })}
${section("compare")}
${faqHtml("Questions about comparing profiles", [
  ["Which platforms can I compare?", "All 13: Codeforces, LeetCode, AtCoder, CodeChef, GeeksforGeeks, HackerRank, TopCoder, Codewars, DMOJ, SPOJ, Kattis, UVa and CSES. Both handles must be on the same platform."],
  ["How fresh are the numbers?", "They are read live from each platform, at most about 30 minutes old."],
  ["Can I put a comparison or a leaderboard on GitHub?", 'Yes. The leaderboard card ranks up to 10 handles on one platform, with medals for the top three. Make one in the <a href="/github-readme-card-builder?card=leaderboard">card builder</a>.'],
])}
${moreTools("compare-coding-profiles")}
      </main>`;

const OPTIONS_BODY = `
      <main class="pp tool-page" id="tool">${intro({
        name: "Card URL options",
        kicker: "<b>Docs</b> for every card",
        h1: 'Card URL options and <span class="grad-text">JSON API</span>',
        lede: "Every card is a plain image link, so you can write or change one by hand. This page lists every option you can add to a card link, how to read your stats as JSON for your own site, and how to put a live card on any website.",
        box: false,
      })}
${section("options")}
        <section class="pp-section" id="api" aria-labelledby="api-heading">
          <h2 id="api-heading" class="h2">Your stats as JSON</h2>
          <p class="note">Want to draw the numbers in your own design? These return JSON, and any website can read them (CORS is open).</p>
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th scope="col">Address</th><th scope="col">What it returns</th></tr></thead>
              <tbody>
                <tr><td><code>/api/profile?platform=leetcode&amp;username=you</code></td><td>Your stats on one platform: rating, rank, problems solved, contests and daily activity.</td></tr>
                <tr><td><code>/api/profile?codeforces=you&amp;leetcode=you</code></td><td>Several platforms in one request, one result per platform.</td></tr>
                <tr><td><code>/api/stats?username=you</code></td><td>Codeforces only, with the full rating history. Add <code>&amp;full=1</code> for solved problems too.</td></tr>
                <tr><td><code>/api/contests</code></td><td>Upcoming contests on Codeforces, LeetCode, AtCoder and CodeChef.</td></tr>
              </tbody>
            </table>
          </div>
        </section>
        <section class="pp-section" id="widget" aria-labelledby="widget-heading">
          <h2 id="widget-heading" class="h2">A live card on any website</h2>
          <p class="note">Put this line where the card should appear. It follows the visitor's light or dark mode and links to your profile.</p>
          <div class="pp-code">
            <div class="pp-code-top"><span>HTML</span></div>
            <pre><code>&lt;script src="${SITE}/widget.js" data-platform="leetcode" data-username="you" data-card="stats" async&gt;&lt;/script&gt;</code></pre>
          </div>
          <p class="note">Options: <code>data-platform</code>, <code>data-username</code>, <code>data-card</code>, <code>data-theme</code> (auto by default), <code>data-width</code> and <code>data-extra</code> for any option from the table above, like <code>year=2025</code>.</p>
        </section>
${faqHtml("Questions about card links", [
  ["How often does a card refresh?", "Platform cards every 30 minutes, upcoming contests every 10, and cards that don't use your stats once a day. Add <code>&amp;cache=</code> with a number of seconds, from 600 to 86400, to change it."],
  ["Do older links still work?", "Yes. Links made with earlier versions, including <code>/api/codeforces</code>, keep working."],
  ["Is there a rate limit?", "Cards are cached, so normal use on a profile or a site is fine. Please don't call the JSON API in a tight loop."],
])}
${moreTools("card-url-options")}
      </main>`;

const FEEDBACK_BODY = `
      <main class="pp tool-page fb" id="tool">${intro({
        name: "Feedback",
        kicker: "<b>We read</b> every message",
        h1: 'Send <span class="grad-text">feedback</span>',
        lede: "Found a bug, a platform that stopped loading, or have an idea for a new card? Tell us here. Add your email if you'd like a reply.",
        box: false,
      })}
        <form class="rs-form fb-form" id="fb-form" novalidate>
          <fieldset class="rs-box"><legend>Your message</legend>
            <div class="rs-grid">
              <label class="param"><span class="param-label">What is it about?</span>
                <select class="input select" name="topic" id="fb-topic">
                  <option value="bug">Something is broken</option>
                  <option value="platform">A platform stopped loading</option>
                  <option value="idea">An idea or a new card</option>
                  <option value="other">Something else</option>
                </select>
              </label>
              <label class="param"><span class="param-label">Platform and handle (optional)</span><input class="input" name="handle" maxlength="80" placeholder="LeetCode, neal_wu" autocomplete="off" /></label>
              <label class="param rs-wide"><span class="param-label">Message</span><textarea class="input textarea" name="message" id="fb-message" rows="6" maxlength="4000" required placeholder="What happened, and what did you expect?"></textarea></label>
              <label class="param"><span class="param-label">Name (optional)</span><input class="input" name="name" maxlength="80" autocomplete="name" /></label>
              <label class="param"><span class="param-label">Email for a reply (optional)</span><input class="input" type="email" name="email" maxlength="120" autocomplete="email" /></label>
            </div>
            <!-- Spam trap: people never see or tick this. -->
            <input type="checkbox" name="botcheck" class="fb-trap" tabindex="-1" autocomplete="off" aria-hidden="true" />
          </fieldset>
          <div class="fb-actions">
            <button class="button button-primary" type="submit" id="fb-send">Send feedback</button>
            <p class="small" id="fb-status" role="status" aria-live="polite"></p>
          </div>
        </form>
      </main>`;

const allSizes = {};
for (const platform of PLATFORMS) {
  allSizes[platform.id] = samples(platform);
  writeFileSync(`${ROOT}/${COPY[platform.id].slug}.html`, page(platform, allSizes[platform.id]));
}
writeFileSync(`${ROOT}/${YEAR_SLUG}.html`, yearPage(allSizes));
writeFileSync(
  `${ROOT}/resume.html`,
  toolPage({
    slug: "resume",
    title: "GitHub README Resume Generator: Markdown Resume for Your Profile",
    ogTitle: "GitHub README resume generator",
    description: "Make a Markdown resume for your GitHub profile README: experience, projects, skills, education, live coding badges and your latest articles. Free, no sign up, private.",
    body: RESUME_BODY,
    script: "/js/resume.js",
    css: ["/css/resume.css"],
  }),
);
writeFileSync(
  `${ROOT}/me.html`,
  toolPage({
    slug: "me",
    title: "All Your Coding Profiles in One Link | Coder Stats Card",
    ogTitle: "All your coding profiles in one link",
    description: "One free public page with your Codeforces, LeetCode, AtCoder, CodeChef and other coding profiles, live. Put the link in your resume or LinkedIn bio. No sign up.",
    body: ME_BODY,
    script: "/js/me.js",
    css: ["/css/resume.css", "/css/me.css"],
  }),
);

const TOOL_PAGES = [
  {
    slug: "github-readme-card-builder",
    title: "GitHub README Stats Card Builder: LeetCode, Codeforces & 11 More",
    ogTitle: "GitHub README stats card builder",
    description: "Make a live GitHub README stats card for LeetCode, Codeforces, AtCoder, CodeChef and 9 more platforms. Pick a card and a theme, then copy the code. Free, no sign up.",
    body: BUILDER_BODY,
    script: "/js/app.js",
  },
  {
    slug: "github-profile-readme-generator",
    title: "GitHub Profile README Generator for Coders | Coder Stats Card",
    ogTitle: "GitHub profile README generator",
    description: "Free GitHub profile README generator with live coding stats from LeetCode, Codeforces and 11 more platforms, plus a banner, typing intro, tech stack and social links.",
    body: GENERATOR_BODY,
    script: "/js/app.js",
  },
  {
    slug: "compare-coding-profiles",
    title: "Compare Codeforces, LeetCode & AtCoder Profiles Side by Side",
    ogTitle: "Compare two coding profiles",
    description: "Compare two Codeforces, LeetCode, AtCoder or CodeChef profiles side by side: rating, best rating, problems solved and contests, live. Free, no sign up.",
    body: COMPARE_BODY,
    script: "/js/app.js",
  },
  {
    slug: "card-url-options",
    title: "Card URL Options, JSON API and Website Widget | Coder Stats Card",
    ogTitle: "Card URL options and JSON API",
    description: "Every option for Coder Stats Card links: themes, colors, hiding parts, cache time and more. Plus the JSON API for your own site and a one line website widget.",
    body: OPTIONS_BODY,
    script: "/js/docs.js",
  },
  {
    slug: "feedback",
    title: "Send Feedback | Coder Stats Card",
    ogTitle: "Send feedback",
    description: "Report a bug, a platform that stopped loading, or suggest a new card for Coder Stats Card.",
    body: FEEDBACK_BODY,
    script: "/js/feedback.js",
    css: ["/css/resume.css"],
    index: false,
  },
];

// One line per platform for the platform tiles on /platforms and the home page.
const SHORT = {
  codeforces: "Rating in your rank color, rating graph, solved problems and heatmap",
  leetcode: "Easy, Medium and Hard solved, contest rating, streak and heatmap",
  atcoder: "Rating in AtCoder colors, ABC, ARC and AGC history and heatmap",
  codechef: "Stars, rating graph through the Starters and activity heatmap",
  gfg: "Problems solved by difficulty, coding score and institute rank",
  hackerrank: "Badges, stars and certificates from your HackerRank profile",
  topcoder: "Algorithm rating, rank color and challenge history",
  codewars: "Kyu rank, honor and katas completed by language",
  dmoj: "Rating, points and problems solved on DMOJ",
  spoj: "World rank, points and problems solved on SPOJ",
  kattis: "Score, rank and problems solved on Open Kattis",
  uva: "Problems solved, submissions and activity from uHunt",
  cses: "Problems solved in the CSES problem set, by section",
};
const platformTiles = () =>
  PLATFORMS.map(
    (p) => `<a class="plat-tile" href="/${COPY[p.id].slug}" style="--c: ${p.accent.light}; --c-dark: ${p.accent.dark}">
              <span class="plat-tile-name"><span class="pp-dot" aria-hidden="true"></span>${esc(p.name)}</span>
              <span class="plat-tile-line">${esc(SHORT[p.id])}</span>
              <span class="plat-tile-meta">${supportedCards(p).length} cards${FOCUS.some((f) => f.platform.id === p.id && f.wrapped) ? ` · Wrapped ${WRAP_YEAR}` : ""}</span>
            </a>`,
  ).join("\n            ");

const PLATFORMS_BODY = `
      <main class="pp tool-page" id="tool">${intro({
        name: "Platforms",
        kicker: "<b>13</b> coding platforms",
        h1: 'Coding stats cards for <span class="grad-text">every platform</span>',
        lede: "Pick your coding site to see every card it has, with examples, a quick card maker and answers for that site. Practice on more than one? The All platforms card puts them together.",
        box: false,
      })}
        <section class="pp-section">
          <div class="plat-grid">
            ${platformTiles()}
          </div>
        </section>
        <section class="pp-section">
          <h2 class="h2">Popular pages</h2>
          <div class="tool-grid">
            ${FOCUS.map((f) => `<a class="tool-tile" href="/${f.slug}"><b>${esc(f.platform.name)} ${esc(f.wrapped ? `Wrapped ${WRAP_YEAR}` : f.name.toLowerCase())}</b><span>${esc(f.wrapped ? "Your year in review, to share or keep" : f.short)}</span></a>`).join("\n            ")}
          </div>
        </section>
${faqHtml("Questions about platforms", [
  ["Can I show more than one platform?", 'Yes. The <a href="/github-readme-card-builder?card=combined">All platforms card</a> shows every site you use in one card, with your rating or solved count for each.'],
  ["Why isn't HackerEarth or Coding Ninjas here?", "Their profiles only show data after you log in, or build the page with JavaScript, so a server can't read them. Platforms are added when they share public data."],
  ["A platform stopped loading. What now?", 'Some sites have no public API, so their cards read the public profile page, and a redesign can break that. <a href="/feedback?topic=platform">Tell us which one</a> and it gets fixed.'],
])}
${moreTools("platforms")}
      </main>`;

TOOL_PAGES.push({
  slug: "platforms",
  title: "Coding Stats Cards for 13 Platforms | LeetCode, Codeforces & More",
  ogTitle: "Coding stats cards for every platform",
  description: "Live GitHub README stats cards for Codeforces, LeetCode, AtCoder, CodeChef, GeeksforGeeks, HackerRank, TopCoder, Codewars, DMOJ, SPOJ, Kattis, UVa and CSES.",
  body: PLATFORMS_BODY,
  script: "/js/docs.js",
});
for (const t of TOOL_PAGES) writeFileSync(`${ROOT}/${t.slug}.html`, toolPage(t));
for (const f of FOCUS) writeFileSync(`${ROOT}/${f.slug}.html`, focusPage(f, allSizes[f.platform.id]));

// Sitemap: the home page, the tools and every platform page.
const urls = [
  ["", "1.0"],
  ["github-readme-card-builder", "0.9"],
  ["github-profile-readme-generator", "0.9"],
  ["studio", "0.9"],
  [YEAR_SLUG, "0.9"],
  ["resume", "0.9"],
  ["me", "0.8"],
  ["compare-coding-profiles", "0.8"],
  ["card-url-options", "0.7"],
  ["platforms", "0.8"],
  ...PLATFORMS.map((p) => [COPY[p.id].slug, "0.8"]),
  ...FOCUS.map((f) => [f.slug, f.wrapped ? "0.9" : "0.7"]),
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
  const links = platformTiles();
  writeFileSync(indexPath, index.slice(0, index.indexOf(A) + A.length) + "\n            " + links + "\n            " + index.slice(index.indexOf(B)));
}
console.log(`Built ${PLATFORMS.length} platform pages, ${FOCUS.length} focused pages and ${urls.length} sitemap entries.`);
