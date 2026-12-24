// The rules for phone alerts, kept free of Firebase so they can be tested on their own.
const crypto = require("node:crypto");

const EXPO = "https://exp.host/--/api/v2/push/send";
const TOKEN = /^Expo(nent)?PushToken\[[A-Za-z0-9_-]{10,64}\]$/;
const isToken = (t) => typeof t === "string" && TOKEN.test(t);
const deviceId = (token) => crypto.createHash("sha256").update(token).digest("hex").slice(0, 40);

/** What a phone may tell us. Returns null when it is not valid. */
function readDevice(body) {
  const { token, events, news } = body || {};
  if (!isToken(token) || typeof events !== "boolean" || typeof news !== "boolean") return null;
  return { token, events, news };
}

/** What the admin page may send. Returns { error } or { alert }. */
function readAlert(body) {
  const text = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const alert = { title: text(body?.title, 80), body: text(body?.body, 400), link: text(body?.link, 500), kind: body?.kind === "event" ? "event" : "news", eventId: text(body?.eventId, 60) };
  if (!alert.title || !alert.body) return { error: "Please add a title and a message" };
  if (alert.link && !/^https:\/\/[^\s]+$/i.test(alert.link)) return { error: "The link must start with https://" };
  if (alert.eventId && !/^[\w-]+$/.test(alert.eventId)) return { error: "Unknown event" };
  return { alert };
}

const messagesFor = (alert, tokens) => tokens.map((to) => ({
  to, title: alert.title, body: alert.body, sound: "default",
  data: { to: alert.eventId ? `/event/${alert.eventId}` : "/updates" },
}));

/** Sends in groups of 100. Tells the caller which phones no longer have the app. */
async function push(messages, post = fetch) {
  const gone = [];
  let sent = 0, failed = 0;
  for (let i = 0; i < messages.length; i += 100) {
    const group = messages.slice(i, i + 100);
    try {
      const r = await post(EXPO, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(group) });
      const { data } = await r.json();
      if (!r.ok || !Array.isArray(data)) throw new Error(`push service answered ${r.status}`);
      data.forEach((t, n) => {
        if (t.status === "ok") { sent++; return; }
        failed++;
        if (t.details?.error === "DeviceNotRegistered") gone.push(group[n].to);
        else console.error("Alert refused:", t.message);
      });
    } catch (e) { failed += group.length; console.error("Alert group failed:", e.message); }
  }
  return { sent, failed, gone };
}

const isAdmin = (email, verifiedList) => !!email && verifiedList.split(",").map((x) => x.trim().toLowerCase()).filter(Boolean).includes(email.toLowerCase());
module.exports = { deviceId, isAdmin, isToken, messagesFor, push, readAlert, readDevice };
