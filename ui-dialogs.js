/* ═══════════════════════════════════════════════════════════
   Music Universe — ui-dialogs.js
   Brauzerin köhnə alert / confirm / prompt pəncərələrinin əvəzinə
   tətbiqin yaşıl-qara dizaynında müasir dialoqlar:

     MU_UI.confirm({ title, message, confirmText, cancelText, danger, icon }) → Promise<boolean>
     MU_UI.alert({ title, message, okText, icon })                           → Promise<void>
     MU_UI.copy({ title, text, message })                                    → Promise<void>
        (köhnə prompt("linki kopyala") ehtiyatının əvəzi: sahəni seçir və "Kopyala" düyməsi var)

   - Klaviatura: Esc = ləğv, Enter = təsdiq (təhlükəli əməliyyatda fokus "Ləğv et"-dədir), Tab dialoqdan çıxmır.
   - Dialoq açıq olanda qlobal qısayollar (N, P, Space…) işləmir.
   - Ekran oxuyucular üçün role="alertdialog", aria-labelledby / aria-describedby.
   - Eyni anda yalnız bir dialoq göstərilir, qalanları növbəyə düşür.
   - Mətn sahələri (title, message, confirmText, cancelText) sətir və ya () => sətir ola bilər; funksiya verilərsə açıq dialoq dil dəyişəndə yenilənir.
   - Bu fayl yüklənməyibsə çağıran yerlər köhnə native pəncərəyə qayıdır (heç nə sınmır).
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  if (window.MU_UI) return;

  const lang = () => (typeof LANG === "string" && /^(az|en|ru)$/.test(LANG)) ? LANG : "az";
  const TXT = {
    az: { cancel: "Ləğv et", ok: "Oldu", confirm: "Təsdiq et", del: "Sil", copy: "Kopyala", copied: "Kopyalandı ✓", close: "Bağla", sure: "Əminsən?", link: "Linki paylaş", hint: "Linki seçib kopyalaya bilərsən" },
    en: { cancel: "Cancel", ok: "OK", confirm: "Confirm", del: "Delete", copy: "Copy", copied: "Copied ✓", close: "Close", sure: "Are you sure?", link: "Share link", hint: "Select the link and copy it" },
    ru: { cancel: "Отмена", ok: "Ок", confirm: "Подтвердить", del: "Удалить", copy: "Копировать", copied: "Скопировано ✓", close: "Закрыть", sure: "Вы уверены?", link: "Поделиться ссылкой", hint: "Выделите ссылку и скопируйте её" }
  };
  const tx = k => (TXT[lang()] || TXT.az)[k] || TXT.az[k] || k;
  // Mətn sahələri (title, message, confirmText, cancelText) sətir VƏ YA () => sətir ola bilər.
  // Funksiya verilərsə dialoq açıq ikən dil dəyişəndə (mu:languagechange) yeni dildə yenidən hesablanır.
  const val = v => (typeof v === "function" ? v() : v);
  const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  const ICONS = {
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>',
    help: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4.5"/><circle cx="12" cy="17.8" r=".6" fill="currentColor"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><circle cx="12" cy="8.2" r=".6" fill="currentColor"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.7-1.7"/></svg>'
  };

  const css = document.createElement("style");
  css.textContent = `
.mu-dlg-ov{position:fixed;inset:0;z-index:10050;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,.6);-webkit-backdrop-filter:blur(7px);backdrop-filter:blur(7px);opacity:0;transition:opacity .18s ease}
.mu-dlg-ov.in{opacity:1}
.mu-dlg{width:100%;max-width:380px;border-radius:22px;padding:26px 22px 20px;text-align:center;background:var(--c1,#111);border:1.5px solid var(--bd2,rgba(255,255,255,.12));box-shadow:0 24px 70px rgba(0,0,0,.55),0 0 0 1px rgba(30,215,96,.06);color:var(--tx,#fff);transform:translateY(14px) scale(.96);transition:transform .22s cubic-bezier(.2,.9,.3,1.2)}
.mu-dlg-ov.in .mu-dlg{transform:none}
.mu-dlg-ico{width:58px;height:58px;margin:0 auto 14px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--gd,rgba(30,215,96,.14));color:var(--g,#1ed760)}
.mu-dlg-ico svg{width:27px;height:27px}
.mu-dlg.danger .mu-dlg-ico{background:rgba(255,95,95,.14);color:#ff6b6b}
.mu-dlg h3{font-family:var(--fh,inherit);font-size:1.08rem;font-weight:800;line-height:1.3;margin:0 0 7px;letter-spacing:-.01em;word-break:break-word}
.mu-dlg p{margin:0 0 4px;font-size:.84rem;line-height:1.5;color:var(--t2,#a7b0aa);word-break:break-word}
.mu-dlg-copy{display:flex;gap:8px;margin:14px 0 2px}
.mu-dlg-copy input{flex:1;min-width:0;padding:11px 12px;border-radius:12px;border:1.5px solid var(--bd2,rgba(255,255,255,.14));background:var(--c2,#181818);color:var(--tx,#fff);font:600 .8rem var(--fb,inherit);outline:none}
.mu-dlg-copy input:focus{border-color:var(--g,#1ed760)}
.mu-dlg-acts{display:flex;gap:10px;margin-top:20px}
.mu-dlg-btn{flex:1;min-height:46px;padding:0 14px;border-radius:14px;font:800 .86rem var(--fb,inherit);cursor:pointer;border:1.5px solid transparent;transition:transform .12s ease,filter .15s ease,background .15s ease}
.mu-dlg-btn:active{transform:scale(.97)}
.mu-dlg-btn:focus-visible{outline:2px solid var(--g,#1ed760);outline-offset:2px}
.mu-dlg-btn.ghost{background:var(--c3,#222);color:var(--t2,#cfd6d1);border-color:var(--bd2,rgba(255,255,255,.1))}
.mu-dlg-btn.ghost:hover{filter:brightness(1.15)}
.mu-dlg-btn.primary{background:var(--g,#1ed760);color:#03140a}
.mu-dlg-btn.primary:hover{filter:brightness(1.08)}
.mu-dlg-btn.danger{background:#ff5f5f;color:#1a0505}
.mu-dlg-btn.danger:hover{filter:brightness(1.08)}
.mu-dlg-copy .mu-dlg-btn{flex:none;min-height:0;padding:0 16px}
@media (max-width:420px){.mu-dlg{padding:22px 16px 16px}.mu-dlg-acts{flex-direction:column-reverse}}
@media (prefers-reduced-motion:reduce){.mu-dlg-ov,.mu-dlg{transition:none}}
`;
  document.head.appendChild(css);

  const queue = [];
  let active = false, uid = 0;

  function present(spec) {
    return new Promise(resolve => { queue.push({ spec, resolve }); pump(); });
  }
  function pump() {
    if (active || !queue.length) return;
    active = true;
    const { spec, resolve } = queue.shift();
    show(spec, v => { active = false; resolve(v); setTimeout(pump, 30); });
  }

  function show(spec, done) {
    const id = "mu-dlg-" + (++uid);
    const prevFocus = document.activeElement;
    const ov = document.createElement("div");
    ov.className = "mu-dlg-ov"; ov.setAttribute("role", "presentation");
    const acts = [];
    if (spec.cancelText !== false && spec.kind !== "alert" && spec.kind !== "copy") acts.push(`<button type="button" class="mu-dlg-btn ghost" data-r="0">${esc(val(spec.cancelText) || tx("cancel"))}</button>`);
    if (spec.kind === "copy") acts.push(`<button type="button" class="mu-dlg-btn ghost" data-r="0">${esc(tx("close"))}</button>`);
    if (spec.kind !== "copy") acts.push(`<button type="button" class="mu-dlg-btn ${spec.danger ? "danger" : "primary"}" data-r="1">${esc(val(spec.confirmText) || (spec.kind === "alert" ? tx("ok") : tx("confirm")))}</button>`);
    ov.innerHTML = `<div class="mu-dlg${spec.danger ? " danger" : ""}" role="${spec.kind === "alert" || spec.kind === "confirm" ? "alertdialog" : "dialog"}" aria-modal="true" aria-labelledby="${id}-t"${spec.message || spec.kind === "copy" ? ` aria-describedby="${id}-m"` : ""}>
      <div class="mu-dlg-ico" aria-hidden="true">${ICONS[spec.icon] || ICONS.info}</div>
      <h3 id="${id}-t">${esc(val(spec.title) || (spec.kind === "copy" ? tx("link") : tx("sure")))}</h3>
      ${spec.message || spec.kind === "copy" ? `<p id="${id}-m">${esc(val(spec.message) || tx("hint"))}</p>` : ""}
      ${spec.kind === "copy" ? `<div class="mu-dlg-copy"><input type="text" readonly value="${esc(spec.text)}" aria-label="${esc(val(spec.title) || tx("link"))}"/><button type="button" class="mu-dlg-btn primary" data-copy="1">${esc(tx("copy"))}</button></div>` : ""}
      <div class="mu-dlg-acts">${acts.join("")}</div>
    </div>`;
    document.body.appendChild(ov);
    requestAnimationFrame(() => ov.classList.add("in"));

    const dlg = ov.querySelector(".mu-dlg");
    let closed = false;
    // Açıq dialoq dil dəyişəndə yenilənir (kitabxananın öz mətnləri həmişə; çağıranın title / message / düymə mətnləri funksiya verilibsə)
    const relabel = () => {
      const t = ov.querySelector("h3"); if (t) t.textContent = val(spec.title) || (spec.kind === "copy" ? tx("link") : tx("sure"));
      const m = ov.querySelector("p"); if (m) m.textContent = val(spec.message) || tx("hint");
      const inp = ov.querySelector(".mu-dlg-copy input"); if (inp) inp.setAttribute("aria-label", val(spec.title) || tx("link"));
      const cb = ov.querySelector("[data-copy]"); if (cb) cb.textContent = tx("copy");
      ov.querySelectorAll('[data-r="0"]').forEach(b => { b.textContent = spec.kind === "copy" ? tx("close") : (val(spec.cancelText) || tx("cancel")); });
      ov.querySelectorAll('[data-r="1"]').forEach(b => { b.textContent = val(spec.confirmText) || (spec.kind === "alert" ? tx("ok") : tx("confirm")); });
    };
    window.addEventListener("mu:languagechange", relabel);
    const close = v => {
      if (closed) return; closed = true;
      window.removeEventListener("mu:languagechange", relabel);
      document.removeEventListener("keydown", onKey, true);
      ov.classList.remove("in");
      setTimeout(() => { ov.remove(); try { if (prevFocus && prevFocus.focus && document.contains(prevFocus)) prevFocus.focus(); } catch (_) {} }, 160);
      done(v);
    };

    const copyBtn = ov.querySelector("[data-copy]"), input = ov.querySelector(".mu-dlg-copy input");
    async function doCopy() {
      let ok = false;
      try { await navigator.clipboard.writeText(spec.text); ok = true; } catch (_) {}
      if (!ok) { try { input.focus(); input.select(); ok = document.execCommand("copy"); } catch (_) {} }
      if (ok) { copyBtn.textContent = tx("copied"); copyBtn.setAttribute("aria-live", "polite"); setTimeout(() => { if (!closed) copyBtn.textContent = tx("copy"); }, 1600); }
      else { input.focus(); input.select(); }
    }
    if (copyBtn) copyBtn.addEventListener("click", doCopy);
    if (input) input.addEventListener("focus", () => input.select());

    ov.addEventListener("click", e => {
      if (e.target === ov) { close(spec.kind === "alert" ? undefined : false); return; }
      const b = e.target.closest("[data-r]");
      if (b) close(spec.kind === "alert" ? undefined : b.dataset.r === "1");
    });

    function onKey(e) {
      // dialoq açıq olanda qlobal qısayollar (N, P, Space…) işləməsin
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(spec.kind === "alert" || spec.kind === "copy" ? undefined : false); return; }
      if (e.key === "Tab") {
        const f = [...dlg.querySelectorAll("button,input")].filter(x => !x.disabled);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        else if (!dlg.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
        e.stopPropagation(); return;
      }
      const act = document.activeElement;
      if ((e.key === "Enter" || e.key === " ") && act && act.tagName === "BUTTON" && dlg.contains(act)) {
        e.preventDefault(); e.stopPropagation(); act.click(); return;                   // fokusdakı düyməni özümüz klikləyirik (Space plus.js-də oynat/dayandır olmasın)
      }
      if (e.key === "Enter") {
        if (spec.kind === "copy") { e.preventDefault(); doCopy(); e.stopPropagation(); return; }
        if (spec.danger) { e.preventDefault(); e.stopPropagation(); return; }           // təhlükəli əməliyyat təsadüfən təsdiqlənməsin
        e.preventDefault(); e.stopPropagation(); close(spec.kind === "alert" ? undefined : true); return;
      }
      if (!dlg.contains(e.target)) { e.stopPropagation(); return; }
      if (e.target.tagName === "INPUT") return;                                        // sahədə Ctrl+C / Ctrl+A işləsin
      e.stopPropagation();
    }
    document.addEventListener("keydown", onKey, true);

    // fokus: təhlükəli əməliyyatda "Ləğv et", digərlərində əsas düymə / kopyalanan sahə
    setTimeout(() => {
      const target = spec.kind === "copy" ? input : (spec.danger ? ov.querySelector('[data-r="0"]') : ov.querySelector('[data-r="1"]')) || ov.querySelector("button");
      if (target) { target.focus(); if (target.select) target.select(); }
    }, 30);
  }

  window.MU_UI = {
    confirm: o => present({ kind: "confirm", icon: (o && o.icon) || (o && o.danger ? "trash" : "help"), ...(o || {}) }),
    alert: o => present({ kind: "alert", icon: "info", ...(o || {}) }),
    copy: o => present({ kind: "copy", icon: "link", ...(o || {}) })
  };
})();
