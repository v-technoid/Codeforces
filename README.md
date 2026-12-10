# Coder Stats Card

Free, live stats cards for your **GitHub profile README** from **LeetCode, Codeforces, AtCoder, CodeChef, GeeksforGeeks, HackerRank** and 7 more coding platforms: ratings, rating graphs, problems solved, streaks, achievements and submission heatmaps. Plus README extras like a header banner, an animated typing intro, a terminal intro, a snake, a 3D skyline, a year in review card, your tech stack and upcoming contests. The cards update on their own, the **GitHub profile README generator** can write your whole page, and the **Profile Studio** adds an animated ASCII art portrait made from your photo.

**Site:** https://coderstatscard.vercel.app · **Profile Studio:** https://coderstatscard.vercel.app/studio

![Codeforces card](https://coderstatscard.vercel.app/api/card?username=tourist&theme=dark)

## Pages

The home page is a short hub. Each tool has its own page, so each can rank for its own search:

| Page | What it is |
| ---- | ---------- |
| `/github-readme-card-builder` | The card builder and the Codeforces rank colors |
| `/github-profile-readme-generator` | The README generator, with its own handle boxes for the All platforms card |
| `/compare-coding-profiles` | Two profiles side by side |
| `/card-url-options` | Every card option, the JSON API and the website widget |
| `/feedback` | Feedback form (Web3Forms), not indexed |
| `/platforms` | All 13 platforms as tiles, plus every focused page |
| `/<platform>-wrapped` | Wrapped pages for Codeforces, LeetCode, AtCoder and CodeChef (the year card, with a year picker) |
| `/codeforces-rating-graph`, `/leetcode-heatmap`, ... | 12 pages for one popular card each, words in `scripts/focus-copy.js` |
| `/studio`, `/resume`, `/me`, `/coding-year-in-review`, `/<platform>-stats-card` | As before |

The tool pages are made by `node scripts/build-pages.js` from the fragments in `scripts/sections/`. Old links such as `/#generator` or `/?handle=you` are sent to the new pages by a small script at the top of `index.html`. Handles typed on one page are remembered in the browser (`js/ui/store.js`) and fill in on the others.

### Turning on the feedback form

1. Sign up at [web3forms.com](https://web3forms.com) with the email that should get the messages.
2. Copy the access key it sends you into `WEB3FORMS_KEY` at the top of `js/feedback.js`. The key is meant to be public: it can only send mail to that inbox.
3. Push. Until then the form tells visitors it isn't connected yet.

## Supported platforms

| Platform | `platform=` | Cards | How it reads your data |
| -------- | ----------- | ----- | ---------------------- |
| Codeforces | `codeforces` (default) | profile, rating, solved, heatmap, streak, year in code, snake, 3D skyline, achievements, contests, badge | Official API |
| LeetCode | `leetcode` | profile, rating, solved, heatmap, streak, year in code, snake, 3D skyline, achievements, contests, badge | LeetCode's public GraphQL endpoint |
| AtCoder | `atcoder` | profile, rating, heatmap, streak, year in code, snake, 3D skyline, achievements, contests, badge | AtCoder's rating history JSON, plus AtCoder Problems for solved counts and daily submissions |
| CodeChef | `codechef` | profile, rating, heatmap, streak, year in code, snake, 3D skyline, achievements, contests, badge | Public profile page |
| GeeksforGeeks | `gfg` | profile, solved, achievements, badge | Public profile page and practice API |
| HackerRank | `hackerrank` | profile, solved, achievements, badge | HackerRank's website JSON |
| TopCoder | `topcoder` | profile, achievements, badge | Official members API |
| Codewars | `codewars` | profile, solved, achievements, badge | Official API |
| DMOJ | `dmoj` | profile, rating, achievements, badge | Official API |
| SPOJ | `spoj` | profile, achievements, badge | Public profile page |
| Kattis | `kattis` | profile, achievements, badge | Public profile page |
| UVa Online Judge | `uva` | profile, heatmap, streak, year in code, snake, 3D skyline, achievements, badge | uHunt API |
| CSES | `cses` | profile, achievements, badge | Public problem set page (use your user number) |

Platforms marked "public profile page" have no API, so their reader can break when the site redesigns its pages. If one stops working, run the check script below and look at its output.

Not included: HackerEarth, Coding Ninjas and InterviewBit only show profile data after login or through JavaScript, so a server can't read it. LeetCode China uses a separate site with different data and could be added later.

## Use it

Open the site, pick your platform, type your handle, choose a card and a theme, and copy the snippet. Or use **Write your whole README** to pick sections, preview them the way GitHub shows them, and copy or download a finished `README.md`.

The generator starts from a template (Minimal, Competitive programmer or Everything) and can add a header banner, a "Connect with me" row of link badges, a profile views counter and your GitHub contribution streak, plus a footer wave. The views counter and GitHub streak come from two free outside services, [komarev.com](https://komarev.com/ghpvc/) and [streak-stats.demolab.com](https://github.com/DenverCoder1/github-readme-streak-stats); everything else is drawn by this site.

You can also write a link yourself:

```md
[![My LeetCode stats](https://coderstatscard.vercel.app/api/card?platform=leetcode&username=YOUR_HANDLE)](https://leetcode.com/u/YOUR_HANDLE/)
```

### Profile Studio

Open **/studio** on the site to build an animated profile README in one place:

* **ASCII portrait**: your photo redrawn in text characters, in a terminal style window with your coding facts beside it (the "neofetch" profile trend). The photo is converted in your browser and never uploaded. Download `portrait-light.svg` and `portrait-dark.svg` and put them next to `README.md` in your profile repo. No photo? Pick a built in picture or paste your own text art.
* **Terminal intro**, **header banner**, **typing intro** and **link badges**.
* **Coding stats cards**, the **submission snake** and the **3D skyline**, all live.
* Turn sections on, reorder them with the arrows, preview in GitHub light or dark mode, then copy or download the README.

### Cards

Pick one with `type`:

| `type`     | What it shows                                                                  |
| ---------- | ------------------------------------------------------------------------------ |
| `stats`    | Rank, rating ring with progress to the next tier, key numbers. The default.    |
| `rating`   | Every rated contest drawn over the colored rank bands.                         |
| `solved`   | Problems solved, broken down by difficulty, badge or language.                 |
| `heatmap`  | Submissions per day over the last year.                                        |
| `trophies` | Achievements: trophies from bronze to diamond for peak rating, problems solved, contests, best rank, longest streak and active days, with progress to the next level. Every platform. |
| `snake`    | A snake winds through your year of submissions and eats each active day. Wide (880px). Codeforces, LeetCode, AtCoder, CodeChef and UVa. |
| `year`     | Your coding year on one card, like a year in review: problems solved (Codeforces) or submissions, active days, longest streak, busiest month, rating change and a bar per month. `&year=2025` for another year. Wide (880px). |
| `skyline`  | Your year of submissions as a 3D city, one column per day, rising in a wave. Wide (880px). Same platforms as the snake. |
| `streak`   | Current and longest run of days with a submission, with a flame that flickers. Codeforces, LeetCode and UVa. |
| `contests` | Your last five rated contests with rank and rating change.                     |
| `badge`    | A small one line badge showing your rank and rating.                           |

README extras, which don't need `platform` or `username`:

| `type`     | What it shows                                                                  | Its own options |
| ---------- | ------------------------------------------------------------------------------ | --------------- |
| `terminal` | A terminal window that types commands about you and prints an answer under each. | `user` (name in the prompt), `cmds` (each `command\|answer`, separated by `;`), `width`, `speed` |
| `banner`   | A wide gradient header with your name and moving waves. Use `width="100%"`.    | `title`, `subtitle`, `shape` (`wave`, `slice`, `rounded`), `from`, `to`, `text_color`, `height`, `footer=true` for the bottom |
| `social`   | One link badge for a "Connect with me" row.                                    | `site` (`github`, `linkedin`, `x`, `email`, `website`, `youtube`, `instagram`, `discord`), `label` |
| `combined` | Your profile on every platform you use, as tiles in one card.                  | One handle per platform by its name, like `codeforces=you&leetcode=you`, plus `title` |
| `typing`   | Your lines typed out one after another with a blinking cursor.                 | `lines` (separated by `;`), `color`, `size`, `width`, `speed`, `pause`, `center`, `background` |
| `stack`    | Your languages and tools as colored chips.                                     | `items` (separated by `,`), `title` |
| `upcoming` | The next contests on Codeforces, LeetCode, AtCoder and CodeChef, with start time, length and a countdown. | `sites` (like `atcoder,codechef`, all four by default), `count` (1 to 6), `tz` (like `Asia/Kolkata`) |

```md
![All my platforms](https://coderstatscard.vercel.app/api/card?type=combined&codeforces=YOU&leetcode=YOU&atcoder=YOU)
![Intro](https://coderstatscard.vercel.app/api/card?type=typing&lines=Hi,+I'm+Alex;Competitive+programmer;I+love+DP)
```

GitHub shows README images without running any scripts, so every animation here is built into the SVG image itself with CSS and SVG animation tags. That's why they play on GitHub.

### Options

| Option          | What it does                                                                                   | Example              |
| --------------- | ---------------------------------------------------------------------------------------------- | -------------------- |
| `platform`      | Which site, see the table above. Defaults to `codeforces`.                                     | `platform=atcoder`   |
| `username`      | Your handle on that platform. `handle` also works.                                             | `username=tourist`   |
| `type`          | Which card, see above. Defaults to `stats`.                                                    | `type=heatmap`       |
| `theme`         | `light`, `dark`, `abyss`, `ember`, `frost`, `dusk`, `aurora`, `twilight`, `paper`, `transparent`. | `theme=dark`         |
| `hide`          | Comma separated parts to leave out. The builder on the site lists them for each card.          | `hide=country,trend` |
| `bg_color`, `title_color`, `text_color`, `muted_color`, `border_color` | Your own colors, hex without `#`.  | `bg_color=102a43`    |
| `hide_border`   | Removes the outline.                                                                           | `hide_border=true`   |
| `animate`       | `false` for a still card.                                                                      | `animate=false`      |
| `radius`        | Corner roundness, 0 (square) to 24. Defaults to 10. `border_radius` also works.               | `radius=0`           |
| `cache`         | How long GitHub may keep a live card, in seconds, 600 to 86400. Defaults to 1800.              | `cache=3600`         |

### Match GitHub light and dark mode

GitHub READMEs accept a `<picture>` tag, so visitors see the card that matches their theme:

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://coderstatscard.vercel.app/api/card?username=YOUR_HANDLE&theme=dark" />
  <img src="https://coderstatscard.vercel.app/api/card?username=YOUR_HANDLE" alt="My Codeforces stats" />
</picture>
```

The builder on the site writes this for you when you tick "Match GitHub light and dark mode".

Links made with earlier versions of this project, including every `/api/codeforces` link, keep working. Platform cards refresh every 30 minutes (up to 48 times a day), upcoming contests every 10, and typing and stack cards once a day. A card is never more than about an hour old, and if a coding site is down the last good card keeps showing.

## How it's built

Plain HTML, CSS and JavaScript. No framework, no build step, no packages to install.

* `index.html`, `css/style.css` and the files in `js/` are the website.
* `js/lib/` holds the card drawing and the platform readers. The website and the API share it, so previews look exactly like the real cards.
* The files in `api/` are the only server code. Vercel runs each one automatically. They're needed because GitHub has to fetch a fresh image from a server each time someone views your README.

```
index.html              The page
css/style.css           All styles
js/app.js               Starts the page, the platform picker and loading a handle
studio.html, js/studio.js, css/studio.css
                        The Profile Studio page
js/lib/ascii.js         Photo to ASCII art, and the neofetch style portrait SVG
js/ui/                  One file per page section: hero, ladder, builder,
                        README generator, compare, GitHub stars, background,
                        theme switch, header (hide on scroll, star shine,
                        sections rising into view)
js/lib/platforms/       One reader per platform, all returning the same shape
js/lib/codeforces.js    Codeforces API calls, solved problems, streaks, activity,
                        upcoming contests
js/lib/cards/           One file per card, plus shared frame, helpers and params
js/lib/options.js       Link options and custom colors
js/lib/themes.js        Card themes
js/lib/site.js          The site's name and address (change both here if you move it)
js/lib/sample.js        Sample data shown before anyone searches
js/lib/url.js           Builds card links
api/card.js             The card image endpoint for every platform
api/codeforces.js       The original endpoint name, kept for old links
api/profile.js          JSON platform stats for previews
api/stats.js            JSON Codeforces stats for previews
api/contests.js         JSON upcoming contests for previews
scripts/check.js        Checks every platform reader against the real sites
icons/github.svg        Repository icon used on the site (see below)
server.js               Tiny local server for trying it on your computer
404.html                The page shown for unknown links
robots.txt, sitemap.xml For search engines
site.webmanifest        Name and icons when someone adds the site to a home screen
og.png                  The preview image shown when the link is shared
favicon.svg, icon-*.png, apple-touch-icon.png   Site icons
```

### Light and dark mode

The button next to "Feedback" switches the site between Auto (follows your device), Light and Dark. The new colors spread out in a circle from the button in browsers that support view transitions, and fade in everywhere else. If your device asks for less motion, it switches instantly. The choice is saved in your browser.

## Use it outside GitHub

The cards are plain SVG image links, so they work on any website, portfolio, Notion page, blog or docs site, with their animations.

```html
<!-- Follows the visitor's light or dark mode -->
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://coderstatscard.vercel.app/api/card?platform=leetcode&username=you&theme=dark" />
  <img src="https://coderstatscard.vercel.app/api/card?platform=leetcode&username=you" alt="My LeetCode stats" loading="lazy" style="max-width:100%;height:auto" />
</picture>
```

Want the numbers for your own design? These return JSON and allow requests from any website (CORS):

```js
const res = await fetch("https://coderstatscard.vercel.app/api/profile?platform=leetcode&username=you");
const { stats } = await res.json(); // stats.rating, stats.solved, stats.activity, ...
```

`/api/profile?platform=<id>&username=<name>` works for every platform (add `&full=1` for daily activity), and `/api/profile?codeforces=a&leetcode=b` reads several at once. Like the cards, the data refreshes every 30 minutes.

LinkedIn, X and Medium don't display SVG images, so link to your GitHub profile from those.

## More tools

* **README resume** (`/resume`): fill in a form and get a Markdown resume for your profile README, with live coding badges, your latest articles and a plain text line of your ratings for PDF resumes. Saved only in your browser.
* **Coder page** (`/me`): one public link with all your coding profiles, like `/me?name=Alex&codeforces=tourist&leetcode=neal_wu`. No account, the page lives in the link.
* **Year in review** (`/coding-year-in-review`): the Year in code card for any supported platform.
* **Share images**: every platform page can download a card as a PNG in post, wide or story size for LinkedIn, X and Instagram, which don't show SVG.
* **Widget**: `<script src="https://coderstatscard.vercel.app/widget.js" data-platform="leetcode" data-username="you" async></script>` puts a card on any website, switching with light and dark mode.

New cards: `goal` (road to your next rank, `&target=2100`), `lastcontest` (your latest round), `leaderboard` (`&platform=codeforces&users=a,b,c&title=Our+club`) and `articles` (`&source=devto|medium|hashnode|substack|rss&user=you`). GitHub images can't be clicked title by title, so for clickable article links the Studio and the resume page give you a ready GitHub Action ([blog-post-workflow](https://github.com/gautamkrishnar/blog-post-workflow)) that writes them into your README every 6 hours.

## Platform pages

Every platform has its own page, like `/leetcode-stats-card` and `/codeforces-stats-card`, with sample cards, a small card maker and answers for that site. They are plain HTML files made by a script, so they load fast and search engines can read them:

```bash
node scripts/build-pages.js
```

The words for each page live in `scripts/platform-copy.js`. Run the script again after changing those words, the cards, or the header and footer in `studio.html`. It also rewrites `sitemap.xml` and the platform links on the home page.

## Run it locally

You only need Node.js 18 or newer (Vercel uses 22). There's nothing to install.

```bash
node server.js
```

Then open http://localhost:3000. A card lives at http://localhost:3000/api/card?username=tourist. Use `PORT=4000 node server.js` for another port.

Platforms other than Codeforces need the server, because their sites don't let a web page read them directly.

### Compare two coders

The Compare section works on every platform: pick one, enter two handles, and see both on the rank ladder (for rated platforms) and stat by stat, with the better value highlighted on each row.

### Check the platform readers

```bash
node scripts/check.js codechef=YOUR_HANDLE gfg=YOUR_HANDLE spoj=YOUR_HANDLE
```

With no arguments it checks a few well known public profiles. For each platform it prints what it read, or the error. It also checks the upcoming contest list from each of the four contest sites.

## Deploy on Vercel

Push to GitHub and import the repo on Vercel. There's nothing to configure: `vercel.json` tells Vercel this is a plain site with no framework and nothing to install or build, which also takes care of projects that used to be set up for Next.js.

### Vercel Web Analytics

The page already contains the analytics script, so there's nothing to install. To start collecting visits:

1. Open the project on Vercel and go to the **Analytics** tab.
2. Click **Enable**.
3. Redeploy (Deployments, the three dots on the latest one, Redeploy).

Visits show up in the Analytics tab within a minute or so. The script is skipped on localhost so your own testing isn't counted. If Vercel shows a different script address for your project than `/_vercel/insights/script.js`, change `ANALYTICS_SRC` near the top of `index.html` to match.

### Using another address

The site's address appears in `js/lib/site.js`, `index.html` (canonical link, social preview tags and structured data), `robots.txt`, `sitemap.xml`, `package.json` and this README. Change it in all of them if you move the site.

## The GitHub icon

The site shows a simple repository icon from `icons/github.svg`. If you'd like GitHub's own mark there instead, download it from [github.com/logos](https://github.com/logos) and save it over that file as a single color SVG. The site colors it automatically.

## Contributing

Issues and pull requests are welcome.

* **Add a platform:** write a reader in `js/lib/platforms/` that returns the shared shape described in `js/lib/platforms/index.js`, add it to `PLATFORMS` and list its cards in `SUPPORT`. It appears in the picker, the builder and the combined card automatically.
* **Add a theme:** add an entry to `js/lib/themes.js`.
* **Add a card:** add a file in `js/lib/cards/` and register it in `js/lib/cards/index.js`. It appears in the builder automatically, including inputs for any `params` it declares.

Coder Stats Card is not affiliated with GitHub or any of the coding platforms listed.
