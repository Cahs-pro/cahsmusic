/* ═══════════════════════════════════════════════════════════
   Music Universe — mini-wrapped.js  📅  Həftəlik / aylıq xülasə kartı
   • Ayarlar → "Həftəlik / aylıq xülasə kartı": son 7 və ya 30 gün (dəqiqə, dinləmə sayı, ən çox dinlənən ifaçı, Top 5)
   • Yeni həftə / ay başlayanda və əvvəlki dövrdə kifayət qədər dinləmə varsa, bir dəfə yumşaq bir xatırlatma çıxır
   • Kart features.js-dəki mövcud kart görünüşü və önizləmə/paylaşma pəncərəsi ilə çəkilir (window.MU_CARD)
   Hesablama yalnız bu cihazdakı dinləmə qeydlərindən aparılır; heç nə serverə göndərilmir.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  if (typeof S === "undefined") return;
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const lang = () => (typeof LANG === "string" && /^(az|en|ru)$/.test(LANG)) ? LANG : "az";
  const locale = () => (lang() === "az" ? "az-AZ" : lang() === "ru" ? "ru-RU" : "en-GB");
  const DAY = 86400000;
  const KEY = "mu_mini_seen";
  const ls = { get: k => { try { return localStorage.getItem(k); } catch (_) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} } };
  const TXT = {
    az: { setT: "Həftəlik / aylıq xülasə kartı", setS: "Son 7 və ya 30 gün: dəqiqələrin, ən çox dinlədiklərin və sevimli ifaçın", d7: "7 gün", d30: "30 gün",
      week: "Həftəlik xülasə", month: "Aylıq xülasə", plays: "dinləmə", mins: "dəqiqə", topArtist: "Ən çox dinlədiyin ifaçı", top5: "Ən çox dinlədiklərin", times: "dəfə",
      noData: "Bu dövr üçün kifayət qədər dinləmə yoxdur", making: "Kart hazırlanır…", fail: "Kart hazırlanmadı", ready: "📅 Keçən həftənin xülasəsi hazırdır", readyM: "📅 Keçən ayın xülasəsi hazırdır", view: "Bax", close: "Bağla", share: "xülasəm" },
    en: { setT: "Weekly / monthly recap card", setS: "Last 7 or 30 days: your minutes, top songs and favourite artist", d7: "7 days", d30: "30 days",
      week: "Weekly recap", month: "Monthly recap", plays: "plays", mins: "minutes", topArtist: "Your top artist", top5: "Your most played", times: "plays",
      noData: "Not enough listening in this period", making: "Making the card…", fail: "Could not make the card", ready: "📅 Your recap for last week is ready", readyM: "📅 Your recap for last month is ready", view: "View", close: "Close", share: "my recap" },
    ru: { setT: "Карточка итогов недели / месяца", setS: "Последние 7 или 30 дней: минуты, самые частые песни и любимый исполнитель", d7: "7 дней", d30: "30 дней",
      week: "Итоги недели", month: "Итоги месяца", plays: "прослушиваний", mins: "минут", topArtist: "Любимый исполнитель", top5: "Чаще всего слушали", times: "раз",
      noData: "За этот период недостаточно прослушиваний", making: "Готовлю карточку…", fail: "Не удалось создать карточку", ready: "📅 Итоги прошлой недели готовы", readyM: "📅 Итоги прошлого месяца готовы", view: "Открыть", close: "Закрыть", share: "мои итоги" }
  };
  const tx = k => (TXT[lang()] && TXT[lang()][k]) || TXT.az[k] || k;
  const say = (m, d) => { try { toast(m, d); } catch (_) {} };

  /* ── dövrlər ── */
  const startOfWeek = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };   // bazar ertəsi 00:00
  function isoWeekKey(d) { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return t.getUTCFullYear() + "-W" + String(Math.ceil(((t - y0) / DAY + 1) / 7)).padStart(2, "0"); }
  function rolling(days) { const to = Date.now(); return { kind: days === 7 ? "week" : "month", from: to - days * DAY, to, key: "r" + days }; }
  function previous(kind, now) {
    now = now || new Date();
    if (kind === "week") { const cur = startOfWeek(now), from = new Date(cur); from.setDate(from.getDate() - 7); return { kind, from: +from, to: +cur, key: "w:" + isoWeekKey(from) }; }
    const from = new Date(now.getFullYear(), now.getMonth() - 1, 1), to = new Date(now.getFullYear(), now.getMonth(), 1);
    return { kind, from: +from, to: +to, key: "m:" + from.getFullYear() + "-" + String(from.getMonth() + 1).padStart(2, "0") };
  }

  /* ── hesablama (saf funksiya) ── */
  const skipArtist = a => !a || /^(youtube|unknown|youtube music)$/i.test(a.trim());
  function compute(events, from, to) {
    const songs = new Map(), artists = new Map(); let ms = 0, plays = 0;
    for (const e of events) {
      if (!e || !(e.ts >= from && e.ts < to)) continue;
      plays++; ms += Math.max(0, Number(e.ms) || 0);
      const s = songs.get(e.videoId) || { videoId: e.videoId, title: e.title || "", artist: e.artist || "", count: 0, ms: 0 };
      s.count++; s.ms += Number(e.ms) || 0; if (e.title) s.title = e.title; if (e.artist) s.artist = e.artist; songs.set(e.videoId, s);
      const a = String(e.artist || "").trim();
      if (!skipArtist(a)) { const x = artists.get(a) || { name: a, count: 0 }; x.count++; artists.set(a, x); }
    }
    const top = [...songs.values()].sort((a, b) => b.count - a.count || b.ms - a.ms).slice(0, 5);
    const topArtist = [...artists.values()].sort((a, b) => b.count - a.count)[0] || null;
    return { plays, minutes: Math.round(ms / 60000), unique: songs.size, top, topArtist };
  }

  /* ── kart ── */
  async function makeCard(st, title, rangeLabel) {
    const K = window.MU_CARD, W = 1080, H = 1920;
    await K.ensureFonts();
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const g = cv.getContext("2d"), F = K.FONT;
    const covers = await Promise.all(st.top.map(t => K.loadCover(t.videoId, true)));
    const accent = covers[0] ? K.avgColor(covers[0]) : [30, 215, 96];
    K.drawBackground(g, W, H, covers[0], accent); K.drawBrand(g, W, H);
    g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillStyle = "#fff"; g.font = "800 80px " + F;
    let y = 290; K.wrap(g, title, 900, 2).forEach(l => { g.fillText(l, 90, y); y += 92; });
    g.fillStyle = "rgba(255,255,255,.6)"; g.font = "600 36px " + F; g.fillText(rangeLabel, 90, y - 12);
    const fmt = n => (window.MU_MINUTES ? MU_MINUTES.fmt(n) : String(n));
    const yy = y + 60;
    [[st.plays, tx("plays"), 90], [st.minutes, tx("mins"), 560]].forEach(([n, lb, x]) => {
      g.fillStyle = "#1ed760"; g.font = "800 120px " + F; g.fillText(fmt(n), x, yy + 100);
      g.fillStyle = "rgba(255,255,255,.6)"; g.font = "700 32px " + F; g.fillText(lb, x + 4, yy + 152);
    });
    let ry = yy + 215;
    if (st.topArtist) {
      g.fillStyle = "rgba(255,255,255,.06)"; K.rr(g, 60, ry - 10, W - 120, 150, 34); g.fill();
      g.fillStyle = "rgba(255,255,255,.55)"; g.font = "700 28px " + F; g.fillText(tx("topArtist").toUpperCase(), 100, ry + 42);
      g.fillStyle = "#fff"; g.font = "800 52px " + F; g.fillText(K.oneLine(g, st.topArtist.name, W - 300), 100, ry + 108);
      g.textAlign = "right"; g.fillStyle = "#1ed760"; g.font = "800 44px " + F; g.fillText("×" + st.topArtist.count, W - 100, ry + 100); g.textAlign = "left";
      ry += 190;
    }
    g.fillStyle = "rgba(255,255,255,.55)"; g.font = "700 28px " + F; g.fillText(tx("top5").toUpperCase(), 90, ry + 6); ry += 36;
    st.top.forEach((t, i) => {
      const rowH = 180, sz = 130, cx = 90;
      g.fillStyle = i === 0 ? "rgba(30,215,96,.16)" : "rgba(255,255,255,.06)"; K.rr(g, 60, ry - 10, W - 120, rowH - 14, 30); g.fill();
      g.fillStyle = i === 0 ? "#1ed760" : "rgba(255,255,255,.55)"; g.font = "800 54px " + F; g.fillText(String(i + 1), cx, ry + 82);
      const ix = cx + 70;
      g.save(); K.rr(g, ix, ry, sz, sz, 24); g.clip();
      const c = covers[i]; if (c) { const q = K.squareRect(c); g.drawImage(c, q.sx, q.sy, q.s, q.s, ix, ry, sz, sz); } else { g.fillStyle = "#141e2e"; g.fillRect(ix, ry, sz, sz); }
      g.restore();
      const tx0 = ix + sz + 30, mw = W - tx0 - 170;
      g.fillStyle = "#fff"; g.font = "800 38px " + F; g.fillText(K.oneLine(g, K.cleanTitle(t.title) || t.title, mw), tx0, ry + 56);
      g.fillStyle = "rgba(255,255,255,.6)"; g.font = "600 28px " + F; g.fillText(K.oneLine(g, t.artist || "", mw), tx0, ry + 102);
      g.textAlign = "right"; g.fillStyle = "#1ed760"; g.font = "800 40px " + F; g.fillText("×" + t.count, W - 100, ry + 82); g.textAlign = "left";
      ry += rowH;
    });
    return K.toPng(cv);
  }

  async function open(period) {
    if (!window.MU_CARD || !window.MU_MINUTES || !MU_MINUTES.events) { say(tx("fail")); return; }
    say(tx("making"), 2500);
    try {
      const st = compute(await MU_MINUTES.events({ fresh: true }), period.from, period.to);
      if (!st.plays) { say(tx("noData")); return; }
      const d = x => new Date(x).toLocaleDateString(locale(), { day: "numeric", month: "short" });
      const title = tx(period.kind), range = d(period.from) + " – " + d(period.to - 1);
      const blob = await makeCard(st, title, range);
      MU_CARD.showCard(blob, "music-universe-" + period.kind + ".png", title, title + " 🎧\n" + location.origin);
    } catch (e) { console.warn("[mini-wrapped]", e); say(tx("fail")); }
  }

  /* ── Ayarlar sətri ── */
  function row() {
    return '<div class="settings-row" id="mu-set-mini" style="flex-direction:column;align-items:flex-start;gap:8px">' +
      '<div><div class="settings-lbl">📅 ' + esc(tx("setT")) + '</div><div class="settings-sub">' + esc(tx("setS")) + '</div></div>' +
      '<div style="display:flex;gap:8px"><button class="mu-btn" type="button" data-mw="7">' + esc(tx("d7")) + '</button><button class="mu-btn" type="button" data-mw="30">' + esc(tx("d30")) + '</button></div></div>';
  }
  function bindRow(el) { el.querySelectorAll("[data-mw]").forEach(b => b.addEventListener("click", () => { try { closeM("m-settings"); } catch (_) {} open(rolling(+b.dataset.mw)); })); }
  if (typeof window.openSettings === "function") {
    const _open = window.openSettings;
    window.openSettings = function () {
      const r = _open.apply(this, arguments);
      try { const b = $("m-settings-b"); if (b && !$("mu-set-mini")) { b.insertAdjacentHTML("beforeend", row()); bindRow($("mu-set-mini")); } } catch (e) { console.warn("[mini-wrapped] settings:", e); }
      return r;
    };
  }
  window.addEventListener("mu:languagechange", () => { const el = $("mu-set-mini"); if (el) { el.insertAdjacentHTML("afterend", row()); el.remove(); bindRow($("mu-set-mini")); } });

  /* ── yumşaq xatırlatma: yeni həftə/ay başlayanda bir dəfə ── */
  function banner(period, text) {
    if ($("mu-mini-banner")) return;
    const b = document.createElement("div"); b.id = "mu-mini-banner"; b.setAttribute("role", "status");
    b.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 64px);z-index:1200;display:flex;align-items:center;gap:10px;max-width:min(92vw,440px);padding:10px 12px 10px 16px;border-radius:14px;background:var(--c2);border:1.5px solid var(--g);box-shadow:0 10px 30px rgba(0,0,0,.35);font-size:.84rem;font-weight:600;color:var(--tx)";
    b.innerHTML = '<span style="flex:1">' + esc(text) + '</span><button type="button" class="mu-btn" data-go="1">' + esc(tx("view")) + '</button><button type="button" aria-label="' + esc(tx("close")) + '" data-x="1" style="background:none;border:none;color:var(--t3);font-size:1.1rem;cursor:pointer;padding:2px 6px">✕</button>';
    document.body.appendChild(b);
    const done = () => { b.remove(); clearTimeout(t); };
    const t = setTimeout(done, 14000);
    b.querySelector("[data-go]").addEventListener("click", () => { done(); open(period); });
    b.querySelector("[data-x]").addEventListener("click", done);
  }
  async function maybePrompt() {
    try {
      if (!window.MU_MINUTES || !MU_MINUTES.events) return;
      const seen = ls.get(KEY) || "";
      const ev = await MU_MINUTES.events();
      const m = previous("month"), w = previous("week");
      const cand = [[m, 20, tx("readyM")], [w, 10, tx("ready")]];
      for (const [p, min, text] of cand) {
        if (seen.split(",").includes(p.key)) continue;
        if (compute(ev, p.from, p.to).plays < min) continue;
        const mark = p === m ? [m.key, w.key] : [p.key];                                          // aylıq çıxanda həftəlik də "görülmüş" sayılır (iki ardıcıl xatırlatma olmasın)
        ls.set(KEY, (seen ? seen.split(",").slice(-5) : []).concat(mark).join(","));
        banner(p, text); break;
      }
    } catch (_) {}
  }
  setTimeout(maybePrompt, 9000);

  window.MU_MINI = { compute, previous, rolling, isoWeekKey, open };
})();
