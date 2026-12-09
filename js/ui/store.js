// Remembers the handles someone typed, so moving from the card builder to the
// README generator (or back) doesn't mean typing them again. Kept only in this
// browser; nothing is sent anywhere.
const LAST = "coder-stats-card-last"; // { platform, handle } from the handle box
const ALL = "coder-stats-card-handles"; // { codeforces: "you", leetcode: "you", ... } for the All platforms card

function read(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "null");
    return value && typeof value === "object" ? value : null;
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be blocked (private windows); the page still works.
  }
}

export const readLast = () => {
  const v = read(LAST);
  return v && typeof v.platform === "string" && typeof v.handle === "string" && v.handle ? v : null;
};
export const saveLast = (platform, handle) => write(LAST, { platform, handle });

export const readHandles = () => {
  const v = read(ALL) ?? {};
  return Object.fromEntries(Object.entries(v).filter(([k, h]) => typeof h === "string" && /^[a-z]+$/.test(k)).map(([k, h]) => [k, h.slice(0, 40)]));
};
export const saveHandles = (handles) => write(ALL, Object.fromEntries(Object.entries(handles).filter(([, h]) => typeof h === "string" && h.trim())));
