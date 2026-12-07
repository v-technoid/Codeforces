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
import { COPY, PALETTE } from "./platform-copy.js";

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
          <p class="pp-more">Want more than one card? The <a href="/?platform=${platform.id}#generator">README generator</a> writes your whole profile, and the <a href="/studio">Profile Studio</a> adds an ASCII portrait, a snake and a 3D skyline.</p>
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
          <p class="pp-more">Want more? The <a href="/studio">Profile Studio</a> puts the year card next to an ASCII portrait, a snake and a 3D skyline, and the <a href="/#generator">README generator</a> writes your whole profile.</p>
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
              <h1 class="me-name" id="me-name-out"></h1>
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

// Sitemap: the home page, the Studio and every platform page.
const urls = [
  ["", "1.0"],
  ["studio", "0.9"],
  [YEAR_SLUG, "0.9"],
  ["resume", "0.9"],
  ["me", "0.8"],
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
