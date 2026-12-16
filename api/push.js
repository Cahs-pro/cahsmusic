/**
 * api/push.js — Music Universe · Vercel Serverless (standart Web Push, VAPID)
 *
 * GET  /api/push?key=1
 *      → { ok: true, publicKey }                       (VAPID açıq açarı; qurulmayıbsa 404 code "no_key")
 *
 * POST /api/push   Content-Type: application/json
 *      { action: "subscribe",   idToken, subscription: { endpoint, keys: { p256dh, auth } }, lang }
 *      { action: "unsubscribe", idToken, endpoint }
 *      { action: "purge",       idToken }                              (hesab silinəndə)
 *      { action: "notify",      idToken, to: uid, kind: "dm" | "friend", text }
 *      { action: "test",        idToken }                              (bildirişi öz cihazlarına göndərir; yoxlama üçün)
 *
 * Təhlükəsizlik:
 *   • hər əməliyyat Firebase ID token ilə təsdiqlənir (admin.auth().verifyIdToken)
 *   • "notify" yalnız qarşılıqlı DOST olanlara (kind=dm) və ya yeni göndərilmiş dostluq istəyinə (kind=friend) icazə verir
 *   • göndərənin adı serverdə users/{uid}/name-dən oxunur (müştəriyə inanılmır), mətn 120 simvola kəsilir
 *   • eyni göndərən → eyni alıcı cütü üçün 4 saniyədən tez push göndərilmir (pushRate/…)
 *   • abunələr yalnız admin SDK ilə pushSubs/{uid}/{hash} altında saxlanır; Firebase qaydalarında bu yol yoxdur,
 *     yəni brauzerlər onu oxuya/yaza bilmir.
 *
 * Env vars:
 *   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY   (yaratmaq üçün: npx web-push generate-vapid-keys)
 *   VAPID_SUBJECT                         (mailto:… və ya https://…; verilməyibsə mailto:alahsukur120@gmail.com)
 *   FIREBASE_SERVICE_ACCOUNT              (admin-vip.js ilə eyni)
 */
const crypto = require("crypto");
// Paketlər yüklənməsə (məsələn package.json / package-lock.json deploy olunmayıb və "web-push" quraşdırılmayıb)
// funksiya çökmür (500 FUNCTION_INVOCATION_FAILED): push "qurulmayıb" sayılır (404 no_key), səbəb Vercel loglarında yazılır.
let admin = null, webpush = null, loadError = null;
try { admin = require("firebase-admin"); webpush = require("web-push"); }
catch (e) { loadError = e; console.warn("[push] dependency failed to load — run npm install and redeploy with package.json + package-lock.json:", e && e.message); }

const DB_URL = "https://lifecanvas12-default-rtdb.firebaseio.com";
const UID_RE = /^[A-Za-z0-9_-]{1,128}$/;
const MAX_SUBS = 8;
const RATE_MS = 4000;

const TEXTS = {
  az: { friend: "sənə dostluq istəyi göndərdi", dm: "Yeni mesaj", test: "Push bildirişləri işləyir ✓" },
  en: { friend: "sent you a friend request", dm: "New message", test: "Push notifications are working ✓" },
  ru: { friend: "отправил(а) вам запрос в друзья", dm: "Новое сообщение", test: "Push-уведомления работают ✓" }
};

// FIREBASE_SERVICE_ACCOUNT bir neçə şəkildə yapışdırıla bilər; hamısı qəbul olunur:
//   • faylın məzmunu olduğu kimi ({ "type": "service_account", ... })
//   • dırnaq içində / "\\"" ilə qaçırılmış JSON
//   • base64 kodlanmış JSON
//   • private_key içində real sətir keçidi əvəzinə yazılmış "\\n"
// Xəta olarsa səbəbin YALNIZ növü qaytarılır (mətn yox: o, gizli məlumatın parçasını ehtiva edə bilər).
function readServiceAccount() {
  let v = String(process.env.FIREBASE_SERVICE_ACCOUNT || "").trim();
  try {
    if (v && !/^["'{]/.test(v)) v = Buffer.from(v, "base64").toString("utf8").trim();
    if (/^'.*'$/s.test(v)) v = v.slice(1, -1);
    try { for (let i = 0; i < 2 && typeof v === "string"; i++) v = JSON.parse(v); }
    catch (e) {
      // Son çarə: JSON-un içindəki sətir keçidləri real simvol kimi yapışıbsa (parse bunu rədd edir) üç lazımi sahəni özümüz çıxarırıq
      const pick = k => { const m = String(v).match(new RegExp('"' + k + '"\\s*:\\s*"([\\s\\S]*?)"\\s*(?:,|})')); return m ? m[1] : ""; };
      v = { project_id: pick("project_id"), client_email: pick("client_email"), private_key: pick("private_key") };
    }
    if (!v || typeof v !== "object" || !v.private_key || !v.client_email) throw new Error("incomplete");
  } catch (e) { const err = new Error("service account JSON unreadable"); err.reason = "service_account_json"; throw err; }
  v.private_key = String(v.private_key).replace(/\\n/g, "\n");
  return v;
}

function getAdmin() {
  if (admin.apps.length) return admin.app();
  const sa = readServiceAccount();
  try { admin.initializeApp({ credential: admin.credential.cert(sa), databaseURL: DB_URL }); }
  catch (e) { const err = new Error("service account rejected: " + (e && e.message)); err.reason = "service_account_cert"; throw err; }
  return admin.app();
}

const subId = endpoint => crypto.createHash("sha256").update(String(endpoint)).digest("hex").slice(0, 40);
const clean = (s, n) => String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);

function validSubscription(sub) {
  return !!(sub && typeof sub === "object" && typeof sub.endpoint === "string" &&
    /^https:\/\//.test(sub.endpoint) && sub.endpoint.length <= 700 &&
    sub.keys && typeof sub.keys.p256dh === "string" && typeof sub.keys.auth === "string" &&
    sub.keys.p256dh.length <= 200 && sub.keys.auth.length <= 100);
}

function setCors(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const origin = req.headers.origin;
  if (origin) {
    try {
      if (new URL(origin).host === req.headers.host) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Vary", "Origin");
      }
    } catch (_) { /* etibarsız Origin başlığına CORS icazəsi verilmir */ }
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

async function handle(req, res) {
  setCors(req, res);
  if (req.method === "OPTIONS") return res.status(200).end();

  const pub = process.env.VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
  // Çatışmayanların YALNIZ adları cavaba yazılır (dəyərlər heç vaxt) ki, qurulmamış hissəni tez tapmaq olsun.
  const missing = [];
  if (loadError) missing.push("module:" + String(loadError.message || "load error").slice(0, 80));
  if (!pub) missing.push("VAPID_PUBLIC_KEY");
  if (!priv) missing.push("VAPID_PRIVATE_KEY");
  if (!process.env.FIREBASE_SERVICE_ACCOUNT) missing.push("FIREBASE_SERVICE_ACCOUNT");
  const configured = missing.length === 0;
  const noKey = () => { console.warn("[push] not configured:", missing.join(", ")); return res.status(404).json({ error: "Server konfiqurasiyası tamamlanmayıb", code: "no_key", missing }); };

  if (req.method === "GET") {
    if (!configured) return noKey();
    return res.status(200).json({ ok: true, publicKey: pub });
  }
  if (req.method !== "POST") return res.status(405).json({ error: "GET or POST only", code: "method_not_allowed" });
  if (!configured) return noKey();

  const b = req.body || {};
  const action = b.action;
  if (!["subscribe", "unsubscribe", "purge", "notify", "test"].includes(action) ||
      typeof b.idToken !== "string" || !b.idToken || b.idToken.length > 4096) {
    return res.status(400).json({ error: "Yanlış və ya çatışmayan parametrlər", code: "bad_params" });
  }

  try { getAdmin(); }
  catch (e) {                                           // FIREBASE_SERVICE_ACCOUNT etibarsız JSON-dur və s.
    console.warn("[push] firebase-admin init failed:", e && e.reason, e && e.message);
    return res.status(503).json({ error: "Server konfiqurasiyası tamamlanmayıb", code: "no_key", reason: (e && e.reason) || "init" });
  }
  let uid;
  try {
    uid = (await admin.auth().verifyIdToken(b.idToken)).uid;
  } catch (_) {
    return res.status(401).json({ error: "Sessiya etibarsızdır. Yenidən giriş edin.", code: "session_invalid" });
  }
  const db = admin.database();

  try {
    if (action === "subscribe") {
      if (!validSubscription(b.subscription)) return res.status(400).json({ error: "Yanlış və ya çatışmayan parametrlər", code: "bad_params" });
      const lang = ["az", "en", "ru"].includes(b.lang) ? b.lang : "az";
      const id = subId(b.subscription.endpoint);
      const root = db.ref(`pushSubs/${uid}`);
      await root.child(id).set({ endpoint: b.subscription.endpoint, keys: { p256dh: b.subscription.keys.p256dh, auth: b.subscription.keys.auth }, lang, ts: Date.now() });
      const snap = await root.get();
      const all = snap.exists() ? Object.entries(snap.val()) : [];
      if (all.length > MAX_SUBS) {                       // ən köhnələri sil
        all.sort((a, c) => (a[1].ts || 0) - (c[1].ts || 0));
        for (const [k] of all.slice(0, all.length - MAX_SUBS)) await root.child(k).remove();
      }
      return res.status(200).json({ ok: true });
    }

    if (action === "unsubscribe") {
      if (typeof b.endpoint !== "string" || !/^https:\/\//.test(b.endpoint) || b.endpoint.length > 700) return res.status(400).json({ error: "Yanlış və ya çatışmayan parametrlər", code: "bad_params" });
      await db.ref(`pushSubs/${uid}/${subId(b.endpoint)}`).remove();
      return res.status(200).json({ ok: true });
    }

    if (action === "purge") {
      await db.ref(`pushSubs/${uid}`).remove();
      return res.status(200).json({ ok: true });
    }

    // ── test: bildiriş zəncirini (server → brauzerin push xidməti → service worker) öz cihazlarına göndərməklə yoxla ──
    if (action === "test") {
      const rt = await db.ref(`pushRate/${uid}_self_test`).transaction(cur => (cur && Date.now() - cur < 8000 ? undefined : Date.now()));
      if (!rt.committed) return res.status(429).json({ error: "Çox tez-tez sorğu", code: "rate_limited" });
      const mine = await db.ref(`pushSubs/${uid}`).get();
      if (!mine.exists()) return res.status(200).json({ ok: true, sent: 0, failed: [], reason: "no_subscription" });
      webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:alahsukur120@gmail.com", pub, priv);
      let sentT = 0; const failedT = [];
      for (const [id, sub] of Object.entries(mine.val())) {
        const t = TEXTS[sub.lang] || TEXTS.az;
        try { await webpush.sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, JSON.stringify({ kind: "test", uid, title: "Music Universe", body: t.test, tag: "mu-test", url: "/", force: true }), { TTL: 600, urgency: "high" }); sentT++; }
        catch (e) {
          failedT.push((e && e.statusCode) || "error");
          console.warn("[push] test send failed:", e && e.statusCode, String((e && e.body) || (e && e.message) || "").slice(0, 200));
          if (e && (e.statusCode === 404 || e.statusCode === 410)) await db.ref(`pushSubs/${uid}/${id}`).remove().catch(() => {});
        }
      }
      return res.status(200).json({ ok: true, sent: sentT, failed: failedT });
    }

    // ── notify ──
    const to = b.to, kind = b.kind;
    if (typeof to !== "string" || !UID_RE.test(to) || to === uid || !["dm", "friend"].includes(kind)) {
      return res.status(400).json({ error: "Yanlış və ya çatışmayan parametrlər", code: "bad_params" });
    }
    if (kind === "dm") {
      const [a, c] = await Promise.all([db.ref(`friends/${uid}/${to}`).get(), db.ref(`friends/${to}/${uid}`).get()]);
      if (!a.exists() || !c.exists()) return res.status(403).json({ error: "Yalnız dostlara göndərilə bilər", code: "not_friends" });
    } else {
      const r = await db.ref(`friendRequests/${to}/${uid}`).get();
      if (!r.exists()) return res.status(403).json({ error: "Yalnız dostlara göndərilə bilər", code: "not_friends" });
    }

    const rate = await db.ref(`pushRate/${uid}_${to}_${kind}`).transaction(cur => (cur && Date.now() - cur < RATE_MS ? undefined : Date.now()));
    if (!rate.committed) return res.status(429).json({ error: "Çox tez-tez sorğu", code: "rate_limited" });

    const subsSnap = await db.ref(`pushSubs/${to}`).get();
    if (!subsSnap.exists()) return res.status(200).json({ ok: true, sent: 0, failed: [], reason: "no_subscription" });
    const nameSnap = await db.ref(`users/${uid}/name`).get();
    const from = clean(nameSnap.exists() ? nameSnap.val() : "", 60) || "Music Universe";
    const text = clean(b.text, 120);

    webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:alahsukur120@gmail.com", pub, priv);
    let sent = 0; const failed = [];
    for (const [id, sub] of Object.entries(subsSnap.val())) {
      const t = TEXTS[sub.lang] || TEXTS.az;
      const payload = JSON.stringify({
        kind, uid, title: from,
        body: kind === "friend" ? t.friend : (text || t.dm),
        tag: (kind === "dm" ? "dm-" : "fr-") + uid,
        url: kind === "dm" ? `/?pg=social&dm=${uid}` : "/?pg=social"
      });
      try {
        await webpush.sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, payload, { TTL: 3600, urgency: "high" });
        sent++;
      } catch (e) {
        failed.push((e && e.statusCode) || "error");
        console.warn("[push] send failed:", e && e.statusCode, String((e && e.body) || (e && e.message) || "").slice(0, 200));
        if (e && (e.statusCode === 404 || e.statusCode === 410)) await db.ref(`pushSubs/${to}/${id}`).remove().catch(() => {});
      }
    }
    return res.status(200).json({ ok: true, sent, failed });
  } catch (e) {
    console.warn("[push]", e && e.message);
    return res.status(500).json({ error: "Əməliyyat alınmadı. Yenidən cəhd edin.", code: "failed" });
  }
}

// Gözlənilməyən istənilən xəta JSON cavabına çevrilir (Vercel-in 500 səhifəsi əvəzinə)
module.exports = async function handler(req, res) {
  try { return await handle(req, res); }
  catch (e) {
    console.warn("[push] unexpected:", e && e.message);
    try { return res.status(500).json({ error: "Əməliyyat alınmadı. Yenidən cəhd edin.", code: "failed" }); } catch (_) { return undefined; }
  }
};
