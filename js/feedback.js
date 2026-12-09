// The feedback page. Messages go to your inbox through Web3Forms
// (https://web3forms.com), a free form service, so the site needs no server.
//
// To turn it on: sign up at web3forms.com with the email that should get the
// messages, copy the access key it sends you, and paste it below. The key is
// made to sit in public web pages: it can only send a message to that inbox.
const WEB3FORMS_KEY = "6cad7821-2e5d-4fc7-9422-efde4882a918";

import { setupChrome } from "./ui/header.js";
import { setupTheme } from "./ui/theme.js";

const $ = (id) => document.getElementById(id);
const form = $("fb-form");
const status = $("fb-status");
const send = $("fb-send");

const TOPICS = {
  bug: "Something is broken",
  platform: "A platform stopped loading",
  idea: "An idea or a new card",
  other: "Something else",
};

// A link like /feedback?topic=platform opens with that topic picked.
const asked = new URLSearchParams(location.search).get("topic");
if (asked && TOPICS[asked]) $("fb-topic").value = asked;

function say(text, kind = "") {
  status.textContent = text;
  status.className = `small${kind ? ` fb-${kind}` : ""}`;
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = new FormData(form);
  const message = String(data.get("message") ?? "").trim();
  if (message.length < 5) {
    say("Please write a few words about it first.", "error");
    $("fb-message").focus();
    return;
  }
  // Bots tick the hidden box; people never see it.
  if (data.get("botcheck")) return;
  if (!WEB3FORMS_KEY) {
    say("The feedback form isn't connected yet. Please try again later.", "error");
    return;
  }

  const topic = TOPICS[data.get("topic")] ?? "Feedback";
  const body = {
    access_key: WEB3FORMS_KEY,
    subject: `Coder Stats Card: ${topic}`,
    from_name: "Coder Stats Card",
    topic,
    message,
    handle: String(data.get("handle") ?? "").trim(),
    name: String(data.get("name") ?? "").trim(),
    email: String(data.get("email") ?? "").trim(),
    page: document.referrer || "",
    browser: navigator.userAgent,
    botcheck: false,
  };

  send.disabled = true;
  say("Sending…");
  try {
    const res = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) throw new Error(json.message || "Couldn't send");
    form.reset();
    say(body.email ? "Thanks! Your message is on its way, and we'll reply by email." : "Thanks! Your message is on its way.", "ok");
  } catch {
    say("Couldn't send it right now. Please try again in a minute.", "error");
  } finally {
    send.disabled = false;
  }
});

for (const el of document.querySelectorAll("[data-year]")) el.textContent = String(new Date().getFullYear());
setupTheme();
setupChrome();
