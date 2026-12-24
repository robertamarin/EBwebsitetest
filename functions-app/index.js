// Phone alerts for the Ethereal Balance app.
//   registerDevice    a phone turns alerts on or off (no name or email is stored)
//   sendAnnouncement  the admin page posts an update and alerts the phones that asked
//   removeAnnouncement  the admin page takes an update down
// Setup: put ADMIN_EMAILS=someone@example.com in functions-app/.env (never commit it), then
//   firebase deploy --only functions:app
const { onRequest } = require("firebase-functions/v2/https");
const { defineString } = require("firebase-functions/params");
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { FieldValue, getFirestore } = require("firebase-admin/firestore");
const { deviceId, isAdmin, messagesFor, push, readAlert, readDevice } = require("./alerts");

initializeApp();
const db = getFirestore();
const ADMIN_EMAILS = defineString("ADMIN_EMAILS");
const SITES = ["https://ethereal-balance.com", "https://www.ethereal-balance.com", "https://ethereal-balance.web.app"];

const admins = (work) => onRequest({ cors: SITES, maxInstances: 2, timeoutSeconds: 120 }, async (req, res) => {
  if (req.method !== "POST") { res.status(405).json({ error: "Method not allowed" }); return; }
  let user;
  try { user = await getAuth().verifyIdToken((req.headers.authorization || "").replace(/^Bearer /, "")); } catch { res.status(401).json({ error: "Please sign in again" }); return; }
  if (!isAdmin(user.email, ADMIN_EMAILS.value())) { res.status(403).json({ error: "This login cannot send alerts" }); return; }
  try { await work(req, res); } catch (e) { console.error(e); res.status(500).json({ error: "Something went wrong" }); }
});

exports.registerDevice = onRequest({ maxInstances: 3 }, async (req, res) => {
  const d = req.method === "POST" ? readDevice(req.body) : null;
  if (!d) { res.status(400).json({ error: "Not valid" }); return; }
  const ref = db.collection("devices").doc(deviceId(d.token));
  if (d.events || d.news) await ref.set({ ...d, updatedAt: FieldValue.serverTimestamp() }); else await ref.delete();
  res.json({ ok: true });
});

exports.sendAnnouncement = admins(async (req, res) => {
  const { alert, error } = readAlert(req.body);
  if (error) { res.status(400).json({ error }); return; }
  // The page makes one id per message, so a double click or a retry can never alert people twice.
  const id = String(req.body.id || "");
  if (!/^[\w-]{8,60}$/.test(id)) { res.status(400).json({ error: "Please reload the page and try again" }); return; }
  const ref = db.collection("announcements").doc(id);
  try { await ref.create({ ...alert, createdAt: FieldValue.serverTimestamp() }); } catch (e) {
    if (e.code !== 6) throw e;
    res.status(409).json({ error: "This was already sent" }); return;
  }
  const phones = await db.collection("devices").where(alert.kind === "event" ? "events" : "news", "==", true).get();
  const r = await push(messagesFor(alert, phones.docs.map((d) => d.get("token"))));
  await Promise.all(r.gone.map((t) => db.collection("devices").doc(deviceId(t)).delete()));
  res.json({ sent: r.sent, failed: r.failed, total: phones.size });
});

exports.removeAnnouncement = admins(async (req, res) => {
  const id = String(req.body?.id || "");
  if (!/^[\w-]{8,60}$/.test(id)) { res.status(400).json({ error: "Not valid" }); return; }
  await db.collection("announcements").doc(id).delete();
  res.json({ ok: true });
});
