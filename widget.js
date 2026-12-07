/*
 * Coder Stats Card widget for any website or portfolio.
 *
 * Put this where the card should appear:
 *
 *   <script src="https://coderstatscard.vercel.app/widget.js"
 *           data-platform="leetcode" data-username="neal_wu" data-card="stats" async></script>
 *
 * Or use the element anywhere after loading the script once:
 *
 *   <coder-stats-card platform="codeforces" username="tourist" card="rating"></coder-stats-card>
 *
 * Options (attributes, or data- attributes on the script tag):
 *   platform   codeforces (default), leetcode, atcoder, codechef, gfg, ...
 *   username   your handle (needed for profile cards)
 *   card       stats (default), rating, heatmap, streak, year, goal, lastcontest, ...
 *   theme      auto (default, follows the visitor's light or dark mode), or any theme
 *   width      a CSS width, like 100% or 495px (default: the card's own size, never wider than its box)
 *   extra      more card options as a query string, like "year=2025" or "hide=rank"
 *
 * The card switches with the visitor's light or dark mode as it happens, links
 * to the profile, loads lazily, and includes a text summary for screen readers
 * and search engines. Data refreshes every 30 minutes.
 */
(function () {
  var ORIGIN = "https://coderstatscard.vercel.app";
  try {
    var me = document.currentScript && new URL(document.currentScript.src);
    if (me && /^(localhost|127\.)/.test(me.hostname)) ORIGIN = me.origin;
  } catch (e) {}

  var PROFILE = {
    codeforces: "https://codeforces.com/profile/",
    leetcode: "https://leetcode.com/u/",
    atcoder: "https://atcoder.jp/users/",
    codechef: "https://www.codechef.com/users/",
    gfg: "https://www.geeksforgeeks.org/user/",
    hackerrank: "https://www.hackerrank.com/profile/",
    topcoder: "https://profiles.topcoder.com/",
    codewars: "https://www.codewars.com/users/",
    dmoj: "https://dmoj.ca/user/",
    spoj: "https://www.spoj.com/users/",
    kattis: "https://open.kattis.com/users/",
    uva: "https://uhunt.onlinejudge.org/u/",
    cses: "https://cses.fi/user/",
  };

  function cardUrl(o, theme) {
    var p = new URLSearchParams();
    if (o.platform && o.platform !== "codeforces") p.set("platform", o.platform);
    if (o.username) p.set("username", o.username);
    if (o.card && o.card !== "stats") p.set("type", o.card);
    if (theme && theme !== "light") p.set("theme", theme);
    if (o.extra) new URLSearchParams(o.extra).forEach(function (v, k) { p.set(k, v); });
    return ORIGIN + "/api/card?" + p.toString();
  }

  if (!window.customElements || customElements.get("coder-stats-card")) {
    // Already defined by another copy of this script; only the script tag below needs handling.
  } else {
    var media = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

    class CoderStatsCard extends HTMLElement {
      static get observedAttributes() {
        return ["platform", "username", "card", "theme", "width", "extra"];
      }
      connectedCallback() {
        if (!this.shadowRoot) this.attachShadow({ mode: "open" });
        this._onTheme = this._onTheme || this.render.bind(this);
        if (media && media.addEventListener) media.addEventListener("change", this._onTheme);
        this.render();
      }
      disconnectedCallback() {
        if (media && media.removeEventListener) media.removeEventListener("change", this._onTheme);
      }
      attributeChangedCallback() {
        if (this.shadowRoot) this.render();
      }
      render() {
        var o = {
          platform: (this.getAttribute("platform") || "codeforces").toLowerCase(),
          username: (this.getAttribute("username") || "").trim(),
          card: (this.getAttribute("card") || "stats").toLowerCase(),
          extra: this.getAttribute("extra") || "",
        };
        var want = (this.getAttribute("theme") || "auto").toLowerCase();
        var theme = want === "auto" ? (media && media.matches ? "dark" : "light") : want;
        var width = this.getAttribute("width") || "";
        var href = o.username && PROFILE[o.platform] ? PROFILE[o.platform] + encodeURIComponent(o.username) : ORIGIN;
        var alt = (o.username ? o.username + " on " : "") + o.platform + " (" + o.card + ")";
        this.shadowRoot.innerHTML =
          '<style>:host{display:inline-block;max-width:100%;line-height:0}a{display:inline-block;max-width:100%}img{display:block;max-width:100%;height:auto;' +
          (width ? "width:" + width + ";" : "") +
          'border:0}.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}</style>' +
          '<a part="link" href="' + href + '" target="_blank" rel="noopener"><img part="card" loading="lazy" decoding="async" alt="' +
          alt.replace(/"/g, "&quot;") + '" src="' + cardUrl(o, theme) + '"></a><span class="sr" id="sum"></span>';
        // A short text summary for screen readers and search engines.
        if (o.username && o.card === "stats") {
          var self = this;
          fetch(ORIGIN + "/api/profile?platform=" + encodeURIComponent(o.platform) + "&username=" + encodeURIComponent(o.username))
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (j) {
              var s = j && j.stats;
              if (!s || !self.shadowRoot) return;
              var bits = [s.handle + " on " + o.platform];
              if (typeof s.rating === "number") bits.push("rating " + s.rating + (s.rankLabel ? " (" + s.rankLabel + ")" : ""));
              if (s.solved) bits.push(s.solved + " problems solved");
              var el = self.shadowRoot.getElementById("sum");
              if (el) el.textContent = bits.join(", ");
            })
            .catch(function () {});
        }
      }
    }
    customElements.define("coder-stats-card", CoderStatsCard);
  }

  // The script tag form: put a card right where the script is.
  var s = document.currentScript;
  if (s && (s.dataset.username || s.dataset.card)) {
    var el = document.createElement("coder-stats-card");
    ["platform", "username", "card", "theme", "width", "extra"].forEach(function (k) {
      if (s.dataset[k]) el.setAttribute(k, s.dataset[k]);
    });
    s.parentNode.insertBefore(el, s);
  }
})();
