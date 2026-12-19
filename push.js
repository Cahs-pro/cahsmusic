/* push.js — Music Universe · Web Push (brauzer bağlı olsa da yeni mesaj və dostluq istəyi bildirişi)
 *
 * Standart Web Push (VAPID). Server: /api/push. Abunə yalnız istifadəçi ayarlardan "Push bildirişləri"ni
 * açanda yaradılır; söndürəndə və ya hesab silinəndə serverdən də silinir.
 *
 *   window.MU_PUSH = { supported, status, enable, disable, notify, purge, bindRow, openChat }
 *   status() → "unsupported" | "unconfigured" | "denied" | "off" | "on"
 *
 * Quraşdırılmayıbsa (serverdə VAPID açarları yoxdursa) ayar sətri gizlənir və notify() heç nə etmir.
 * Söhbətə heç vaxt mane olmur: bütün şəbəkə xətaları səssiz udulur.
 */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (_) {} } };
  const lang = () => { try { const l = (typeof LANG !== "undefined" && LANG) || ls.get("mu_lang"); return ["az", "en", "ru"].includes(l) ? l : "az"; } catch (_) { return "az"; } };
  const hasUser = () => { try { return !!(typeof FB !== "undefined" && FB && typeof fbA !== "undefined" && fbA && fbA.currentUser); } catch (_) { return false; } };
  const t = (k) => { try { return T(k); } catch (_) { return k; } };

  const supported = () => !!(("serviceWorker" in navigator) && ("PushManager" in window) && ("Notification" in window));

  let keyCache; // undefined = bilinmir, null = qurulmayıb, string = açıq açar
  async function publicKey() {
    if (keyCache !== undefined) return keyCache;
    try {
      const r = await fetch("/api/push?key=1", { headers: { Accept: "application/json" } });
      if (!r.ok) { keyCache = null; return null; }
      const j = await r.json();
      keyCache = j && j.publicKey ? j.publicKey : null;
    } catch (_) { return undefined; }       // şəbəkə xətası: sonra yenidən yoxlanılsın
    return keyCache;
  }

  const b64ToU8 = s => {
    const pad = "=".repeat((4 - (s.length % 4)) % 4), raw = atob((s + pad).replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(raw, c => c.charCodeAt(0));
  };

  async function call(body) {
    const idToken = await fbA.currentUser.getIdToken();
    const r = await fetch("/api/push", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.assign({ idToken }, body)) });
    let j = {}; try { j = await r.json(); } catch (_) {}
    if (!r.ok) { if (j && j.code === "no_key") { keyCache = null; try { console.warn("[push] server is not ready:", r.status, j.reason || (j.missing || []).join(", ") || "no_key"); } catch (_) {} } const e = new Error((j && j.error) || "HTTP " + r.status); e.code = j && j.code; throw e; }   // server qurulmayıb: bu sessiyada təkrar cəhd etmə (konsolu doldurmasın)
    return j;
  }

  async function registration() { return navigator.serviceWorker.ready; }

  async function status() {
    if (!supported()) return "unsupported";
    const k = await publicKey();
    if (k === null) return "unconfigured";
    if (Notification.permission === "denied") return "denied";
    if (Notification.permission === "granted" && ls.get("mu_push") === "1") {
      try { const sub = await (await registration()).pushManager.getSubscription(); if (sub) return "on"; } catch (_) {}
    }
    return "off";
  }

  async function enable() {
    if (!supported()) return "unsupported";
    if (!hasUser()) return "login";
    const key = await publicKey();
    if (!key) return "unconfigured";
    const perm = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
    if (perm !== "granted") return "denied";
    const reg = await registration();
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(key) });
    await call({ action: "subscribe", subscription: JSON.parse(JSON.stringify(sub)), lang: lang(), listen: ls.get("mu_push_listen") === "1" });
    ls.set("mu_push", "1");
    return "on";
  }

  async function disable() {
    ls.set("mu_push", "0");
    if (!supported()) return "off";
    try {
      const sub = await (await registration()).pushManager.getSubscription();
      if (sub) {
        const endpoint = sub.endpoint;
        await sub.unsubscribe();
        if (hasUser()) await call({ action: "unsubscribe", endpoint }).catch(() => {});
      }
    } catch (_) {}
    return "off";
  }

  // Giriş edəndə / dil dəyişəndə mövcud abunəni serverdə yenilə (dil bildiriş mətnini təyin edir)
  async function resync() {
    try {
      if (ls.get("mu_push") !== "1" || !supported() || !hasUser() || Notification.permission !== "granted") return;
      if (!(await publicKey())) return;
      const sub = await (await registration()).pushManager.getSubscription();
      if (sub) await call({ action: "subscribe", subscription: JSON.parse(JSON.stringify(sub)), lang: lang(), listen: ls.get("mu_push_listen") === "1" });
    } catch (_) {}
  }

  // Fire-and-forget: yeni mesaj / dostluq istəyi barədə alıcıya push göndərilməsini serverdən xahiş et
  async function notify(o) {
    try {
      if (!o || !o.to || !hasUser() || !supported()) return;
      if ((await publicKey()) == null) return;
      const j = await call(Object.assign({ action: "notify", to: o.to, kind: o.kind, text: o.text || "" }, o.kind === "chess" ? { gid: o.gid, ev: o.ev } : {}));
      // Diaqnostika (səssiz uğursuzluq olmasın): konsolda səbəb görünür
      if (j && j.sent === 0) console.info("[push] nobody was notified:", j.reason === "no_subscription" ? "the friend has not turned on Push notifications on any device" : "push service rejected it " + JSON.stringify(j.failed || []));
      else if (j && j.failed && j.failed.length) console.warn("[push] some devices were not reachable:", j.failed);
    } catch (e) { try { console.info("[push] notify not sent:", e && (e.code || e.message)); } catch (_) {} }
  }

  // Dostun dinləməsi: mahnı ≥ 25 san. çalınıbsa serverə xəbər ver (server özü nowPlaying-i yoxlayır, 30 dəq-də bir dəfə,
  // yalnız "dostlar dinləyəndə bildir"i yandırmış dostlara). Gizlilikdə "İndi çalınır" söndürülübsə heç nə göndərilmir.
  let listenTimer = null;
  function listen(videoId) {
    try {
      clearTimeout(listenTimer);
      if (!videoId || !/^[A-Za-z0-9_-]{11}$/.test(videoId) || !hasUser() || !supported()) return;
      if (typeof window.MU_PRIV_ON === "function" && !window.MU_PRIV_ON("nowPlaying")) return;
      const last = +ls.get("mu_listen_ts") || 0; if (Date.now() - last < 30 * 60 * 1000) return;
      listenTimer = setTimeout(async () => {
        try {
          if (!hasUser() || !(await publicKey())) return;
          ls.set("mu_listen_ts", String(Date.now()));
          await call({ action: "listen", v: videoId });
        } catch (_) {}
      }, 25000);
    } catch (_) {}
  }

  // Zəncirin hamısını yoxla: serverdən öz cihazlarına test bildirişi (dost / mesaj lazım deyil). → "sent" | "none" | "failed" | "login"
  async function test() {
    if (!hasUser()) return "login";
    try {
      const j = await call({ action: "test" });
      if (j.sent > 0) return "sent";
      console.info("[push] test:", j.reason === "no_subscription" ? "this account has no subscription on the server" : "push service rejected it " + JSON.stringify(j.failed || []));
      return j.reason === "no_subscription" ? "none" : "failed";
    } catch (e) { console.info("[push] test failed:", e && (e.code || e.message)); return "failed"; }
  }

  async function purge() {
    try { if (hasUser() && (await publicKey())) await call({ action: "purge" }); } catch (_) {}
    try { const sub = await (await registration()).pushManager.getSubscription(); if (sub) await sub.unsubscribe(); } catch (_) {}
    ls.set("mu_push", "0");
  }

  /* ── Ayarlar pəncərəsindəki sətir (index.html openSettings → #push-row) ── */
  async function bindRow() {
    const row = $("push-row"); if (!row) return;
    const inp = $("push-toggle"), sub = $("push-sub"), tbtn = $("push-test"), lrow = $("push-listen-row"), linp = $("push-listen");
    const st = await status();
    if (!$("push-row")) return;                              // arada pəncərə yenilənib
    if (st === "unconfigured") { row.style.display = "none"; if (lrow) lrow.style.display = "none"; return; }
    row.style.display = "";
    const paint = s => {
      inp.checked = s === "on";
      inp.disabled = s === "unsupported" || s === "denied";
      sub.textContent = s === "unsupported" ? t("pushUnsupported") : s === "denied" ? t("pushDenied") : s === "on" ? t("pushOn") : t("pushSub");
      if (tbtn) tbtn.style.display = s === "on" ? "" : "none";
      if (lrow) lrow.style.display = s === "on" ? "" : "none";
    };
    if (linp) {
      linp.checked = ls.get("mu_push_listen") === "1";
      linp.addEventListener("change", () => { ls.set("mu_push_listen", linp.checked ? "1" : "0"); resync(); });
    }
    if (tbtn) tbtn.addEventListener("click", async () => {
      tbtn.disabled = true; sub.textContent = "⏳ " + t("pushTesting");
      const r = await test();
      tbtn.disabled = false;
      sub.textContent = r === "sent" ? t("pushTestOk") : r === "none" ? t("pushTestNone") : r === "login" ? t("pushNeedLogin") : t("pushTestFail");
    });
    paint(st);
    inp.addEventListener("change", async () => {
      inp.disabled = true;
      let r;
      try { r = inp.checked ? await enable() : await disable(); } catch (_) { r = "failed"; }
      inp.disabled = false;
      if (r === "login") { paint("off"); sub.textContent = t("pushNeedLogin"); return; }
      if (r === "failed") { paint("off"); sub.textContent = t("pushFailed"); return; }
      paint(r);
    });
  }

  /* ── Bildirişə klikləyəndə dostun söhbəti açılır ── */
  async function openChat(uid) {
    try {
      if (S._frLoad) await S._frLoad;
      if (typeof switchPage === "function") switchPage("social");
      const f = S.friends && S.friends[uid];
      if (f && typeof openDM === "function") openDM(f);
    } catch (_) {}
  }
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.addEventListener("message", e => {
      const d = e && e.data; if (d && d.type === "mu-open" && d.uid && d.kind === "dm") openChat(d.uid);
    });
  }
  try {
    const dm = new URLSearchParams(location.search).get("dm");
    if (dm && /^[A-Za-z0-9_-]{1,128}$/.test(dm)) {
      let tries = 0;
      const iv = setInterval(() => { if ((typeof S !== "undefined" && S.friends && S.friends[dm]) || ++tries > 40) { clearInterval(iv); if (S.friends && S.friends[dm]) openChat(dm); } }, 500);
    }
  } catch (_) {}

  window.addEventListener("mu:languagechange", () => { resync(); });
  setTimeout(resync, 4000);

  window.MU_PUSH = { supported, status, enable, disable, notify, listen, test, purge, bindRow, openChat, _resync: resync };
})();
