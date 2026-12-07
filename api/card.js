// The card image endpoint for every platform, for example:
//   /api/card?username=tourist&type=rating&theme=dark            (Codeforces)
//   /api/card?platform=leetcode&username=neal_wu&type=solved
//   /api/card?type=combined&codeforces=tourist&leetcode=neal_wu
//   /api/card?type=typing&lines=Hello;I+solve+problems
// /api/codeforces is the same endpoint under its original name.
// Vercel runs this file as a serverless function. It has no dependencies.
import { CodeforcesError, getCardStats } from "../js/lib/codeforces.js";
import { getAllUpcoming } from "../js/lib/contests.js";
import { getArticles } from "../js/lib/feeds.js";
import { getCard, renderErrorCard } from "../js/lib/cards/index.js";
import { renderPlatformCard } from "../js/lib/cards/platform.js";
import { parseOptions } from "../js/lib/options.js";
import { fetchMany, getPlatform, PlatformError, PLATFORMS, supportedCards } from "../js/lib/platforms/index.js";

const first = (v) => (Array.isArray(v) ? v[0] : v);

// How long GitHub's image proxy and Vercel's edge may keep each kind of card.
// A card is fresh for 30 minutes. For 30 more minutes the edge may still hand
// out the old copy while it fetches a new one in the background, so nobody sees
// numbers older than about an hour. If a coding site is down (we answer 503),
// the edge keeps showing the last good card for up to a day instead of an error.
const live = (s) => `public, max-age=${s}, s-maxage=${s}, stale-while-revalidate=${Math.min(s, 1800)}, stale-if-error=86400`;
const LIVE = live(1800);
const CACHE = {
  handle: LIVE,
  submissions: LIVE,
  multi: LIVE,
  upcoming: "public, max-age=600, s-maxage=600, stale-while-revalidate=600, stale-if-error=86400",
  group: LIVE,
  feed: live(3600), // new posts show up within the hour
  none: "public, max-age=86400, s-maxage=86400",
};

export default async function handler(req, res) {
  const query = req.query ?? {};
  // `handle` is accepted as an alias for `username`.
  const username = (first(query.username) ?? first(query.handle) ?? "").trim();
  const opts = parseOptions(query);
  const platform = getPlatform(first(query.platform));

  res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Access-Control-Allow-Origin", "*");

  const send = (body, cacheControl, status = 200) => {
    // `cache=` lets people choose how fresh live cards are (10 minutes to a day).
    if (opts.cacheSeconds && cacheControl === LIVE) cacheControl = live(opts.cacheSeconds);
    res.setHeader("Cache-Control", cacheControl);
    res.statusCode = status;
    res.end(body);
  };
  const fail = (message, seconds) =>
    send(renderErrorCard(message, opts.theme), `public, max-age=${seconds}, s-maxage=${seconds}`);

  if (!opts.ok) return fail(opts.message, 3600);
  if (!platform) return fail(`Unknown platform. Try ${PLATFORMS.map((p) => p.id).join(", ")}`, 3600);

  const card = getCard(opts.type);
  const renderOptions = {
    theme: opts.theme,
    hide: opts.hide,
    hideBorder: opts.hideBorder,
    animate: opts.animate,
    radius: opts.radius,
    params: opts.params,
    now: new Date(),
  };

  try {
    // Cards for platforms other than Codeforces.
    if (card.anyPlatform && platform.id !== "codeforces") {
      if (!supportedCards(platform).includes(card.type)) {
        return fail(`${platform.name} doesn't share the data for the ${card.label.toLowerCase()} card`, 3600);
      }
      if (!username) return fail(`Add your ${platform.name} handle to the link, like &username=you`, 3600);
      const stats = await platform.fetch(username, { submissions: card.needsSubmissions });
      return send(renderPlatformCard(card.type, platform.id, stats, renderOptions), LIVE);
    }

    if (card.needsHandle && !username) return fail("Add your handle to the link, like ?username=tourist", 3600);

    let data = null;
    if (card.needsHandle) data = await getCardStats(username, { submissions: card.needsSubmissions });
    if (card.needs === "upcoming") data = await getAllUpcoming();
    if (card.needs === "multi") {
      const handles = Object.fromEntries(PLATFORMS.map((p) => [p.id, opts.params[p.id]]).filter(([, h]) => h));
      if (Object.keys(handles).length === 0) return fail("Add at least one handle, like &codeforces=tourist&leetcode=you", 3600);
      data = await fetchMany(handles);
    }

    if (card.needs === "group") {
      // Several people on one platform, read a few at a time to be gentle on the site.
      const site = getPlatform(opts.params.platform) ?? getPlatform("codeforces");
      const users = [...new Set(opts.params.users)].slice(0, 10);
      const rows = [];
      for (let i = 0; i < users.length; i += 3) {
        const part = await Promise.all(
          users.slice(i, i + 3).map((handle) =>
            site.fetch(handle).then((stats) => ({ handle, stats }), (err) => ({ handle, error: err.message })),
          ),
        );
        rows.push(...part);
      }
      if (rows.length && rows.every((r) => r.error)) throw new PlatformError(`${site.name} is unavailable right now`, "unavailable");
      data = { platform: site.id, rows };
    }
    if (card.needs === "feed") {
      if (!opts.params.user) return fail("Add your blog with &source=devto&user=you", 3600);
      data = await getArticles(opts.params.source, opts.params.user);
    }

    return send(card.render(data, renderOptions), CACHE[card.needs]);
  } catch (err) {
    if (err instanceof CodeforcesError || err instanceof PlatformError) {
      // The site is down or changed: answer 503 so the edge serves the last good
      // card (stale-if-error). Browsers still draw the error card from the body.
      if (err.kind === "unavailable" || err.kind === "changed") {
        return send(renderErrorCard(err.message, opts.theme), "public, max-age=60", 503);
      }
      return fail(err.message, 600);
    }
    console.error("card error", err);
    return send(renderErrorCard("Something went wrong on our side", opts.theme), "public, max-age=60", 503);
  }
}
