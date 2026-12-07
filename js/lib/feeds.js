// Reads someone's latest blog posts for the articles card.
//
// Sources: dev.to (JSON API), Medium, Hashnode, Substack and any RSS or Atom
// feed. Feeds are read with a short timeout and a size limit, and only from
// public https addresses.
import { cached, PlatformError, request } from "./platforms/http.js";

export const FEED_SOURCES = [
  { value: "devto", label: "dev.to", hint: "Your dev.to username" },
  { value: "medium", label: "Medium", hint: "Your Medium username, without the @" },
  { value: "hashnode", label: "Hashnode", hint: "Your blog address, like you.hashnode.dev" },
  { value: "substack", label: "Substack", hint: "Your Substack name, like you for you.substack.com" },
  { value: "rss", label: "Any RSS feed", hint: "The full feed address, like https://you.com/rss.xml" },
];

const MAX_BYTES = 2_000_000;

/** A plain RSS address for a source, for tools like a GitHub Action that read feeds. */
export function rssFor(source, user) {
  const f = feedFor(source, user);
  if (!f) return null;
  return source === "devto" ? `https://dev.to/feed/${String(user).trim().replace(/^@/, "")}` : f.url;
}

/** A GitHub Action that writes your latest posts into your README as links, every 6 hours. */
export function blogWorkflow(feedUrl, count = 5) {
  return `name: Latest blog posts
on:
  schedule:
    - cron: "0 */6 * * *"
  workflow_dispatch:
permissions:
  contents: write
jobs:
  update-readme:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: gautamkrishnar/blog-post-workflow@v1
        with:
          feed_list: "${feedUrl}"
          max_post_count: ${count}
`;
}

export const BLOG_MARKERS = "<!-- BLOG-POST-LIST:START -->\n<!-- BLOG-POST-LIST:END -->";

/** The feed address and a link to the blog itself for a source and user. */
export function feedFor(source, user) {
  const u = String(user ?? "").trim().replace(/^@/, "");
  if (!u) return null;
  const clean = (s) => s.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  switch (source) {
    case "devto":
      return /^[\w.-]{1,40}$/.test(u) ? { url: `https://dev.to/api/articles?username=${encodeURIComponent(u)}&per_page=8`, home: `https://dev.to/${u}`, json: true, name: "dev.to" } : null;
    case "medium":
      return /^[\w.-]{1,60}$/.test(u) ? { url: `https://medium.com/feed/@${encodeURIComponent(u)}`, home: `https://medium.com/@${u}`, name: "Medium" } : null;
    case "hashnode": {
      const host = clean(u);
      return /^[\w.-]+\.[a-z]{2,}$/i.test(host) ? { url: `https://${host}/rss.xml`, home: `https://${host}`, name: "Hashnode" } : null;
    }
    case "substack":
      return /^[\w-]{1,60}$/.test(u) ? { url: `https://${u}.substack.com/feed`, home: `https://${u}.substack.com`, name: "Substack" } : null;
    case "rss": {
      let url;
      try {
        url = new URL(u);
      } catch {
        return null;
      }
      // Public https feeds only: no plain IP addresses or local names.
      const h = url.hostname.toLowerCase();
      if (url.protocol !== "https:" || !h.includes(".") || /^[\d.]+$/.test(h) || h.includes(":") || /(^|\.)(localhost|local|internal|lan)$/.test(h)) return null;
      return { url: url.href, home: `${url.protocol}//${url.host}`, name: url.hostname.replace(/^www\./, "") };
    }
    default:
      return null;
  }
}

const decode = (s) =>
  String(s ?? "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

const tag = (block, name) => {
  const m = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i").exec(block);
  return m ? decode(m[1]) : "";
};

/** Reads RSS <item>s or Atom <entry>s into { title, link, date }. */
export function parseFeed(xml) {
  const items = [];
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) ?? [];
  for (const b of blocks) {
    const title = tag(b, "title");
    let link = tag(b, "link");
    if (!link) link = /<link[^>]*href="([^"]+)"/i.exec(b)?.[1] ?? "";
    const when = tag(b, "pubDate") || tag(b, "published") || tag(b, "updated") || tag(b, "dc:date");
    const date = when ? new Date(when) : null;
    if (title) items.push({ title, link: decode(link), date: date && !Number.isNaN(date.getTime()) ? date.toISOString() : null });
  }
  return items;
}

/** Latest posts, newest first: { name, home, items: [{ title, link, date, meta? }] }. */
export async function getArticles(source, user) {
  const feed = feedFor(source, user);
  if (!feed) throw new PlatformError("Check the blog name or feed address", "invalid");
  return cached(`feed:${feed.url}`, async () => {
    const { status, text } = await request(feed.url, feed.name, { headers: { Accept: feed.json ? "application/json" : "application/rss+xml, application/atom+xml, application/xml, text/xml" } });
    if (status === 404) throw new PlatformError(`No ${feed.name} blog found there`, "not_found");
    if (status >= 400) throw new PlatformError(`${feed.name} is unavailable right now`, "unavailable");
    if (text.length > MAX_BYTES) throw new PlatformError("That feed is too large to read", "invalid");
    let items;
    if (feed.json) {
      let list;
      try {
        list = JSON.parse(text);
      } catch {
        throw new PlatformError(`${feed.name} sent an unexpected response`, "changed");
      }
      items = (Array.isArray(list) ? list : []).map((a) => ({
        title: a.title,
        link: a.url,
        date: a.published_at ?? a.published_timestamp ?? null,
        meta: [a.reading_time_minutes ? `${a.reading_time_minutes} min read` : "", a.positive_reactions_count ? `${a.positive_reactions_count} reactions` : ""].filter(Boolean).join(" · "),
      }));
    } else {
      items = parseFeed(text);
      if (!items.length && !/<(rss|feed|rdf)/i.test(text)) throw new PlatformError("That address isn't an RSS or Atom feed", "invalid");
    }
    items.sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
    return { name: feed.name, home: feed.home, items };
  });
}
