// Site analytics, shared by every page: Vercel Web Analytics, Vercel Speed
// Insights (real visitors' LCP, INP and CLS) and Microsoft Clarity.
//
// Vercel Web Analytics: turn it on in the project's Analytics page in Vercel.
// Vercel Speed Insights: turn it on in the project's Speed Insights page.
// Microsoft Clarity: make a project at https://clarity.microsoft.com, copy the
// project ID from Settings > Overview (the short code in the tracking snippet,
// like "abc123xyz") and put it in CLARITY_ID below.
//
// Both load after the page has finished loading and the browser is idle, so they
// never slow down the first paint or the first click.
(function () {
  var CLARITY_ID = "zq87ompa3g";
  var VERCEL_SRC = "/_vercel/insights/script.js";
  var SPEED_SRC = "/_vercel/speed-insights/script.js";

  var local = location.protocol === "file:" || /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(location.hostname);
  if (local) return; // the local server has neither endpoint

  // Queue calls made before the scripts arrive.
  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
  window.si = window.si || function () { (window.siq = window.siq || []).push(arguments); };
  if (CLARITY_ID) window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };

  function add(src) {
    var s = document.createElement("script");
    s.async = true;
    s.src = src;
    document.head.appendChild(s);
  }

  function start() {
    add(VERCEL_SRC);
    add(SPEED_SRC);
    if (CLARITY_ID) add("https://www.clarity.ms/tag/" + encodeURIComponent(CLARITY_ID));
  }

  function later() {
    if ("requestIdleCallback" in window) requestIdleCallback(start, { timeout: 3000 });
    else setTimeout(start, 1500);
  }

  if (document.readyState === "complete") later();
  else window.addEventListener("load", later, { once: true });
})();
