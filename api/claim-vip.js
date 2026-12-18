/**
 * api/claim-vip.js — Music Universe · Vercel Serverless
 *
 * Hədiyyə linki ilə müvəqqəti VIP:  https://cahsmusic.vercel.app/?gift=KOD
 *
 * POST /api/claim-vip
 *   { idToken, code }                  → VIP-i aktiv edir (hər hesab ömründə 1 dəfə)
 *   { idToken, action: "expire" }      → vaxtı bitmiş hədiyyə VIP-ni söndürür
 *
 * Kodlar yalnız serverdə (Firebase Realtime Database → giftCodes/{KOD}) saxlanır; müştəri oxuya/yaza bilmir:
 *   giftCodes/BRAWL7 = { days: 7, maxUses: 500, expiresAt: 1798761600000, uses: 0, enabled: true }
 *   (expiresAt və maxUses könüllüdür; enabled:false kodu dayandırır)
 * Hesabın hədiyyəni artıq aldığı vipGifts/{uid} altında qeyd olunur.
 *
 * Env vars: FIREBASE_SERVICE_ACCOUNT (admin-vip.js ilə eyni)
 */
const admin = require("firebase-admin");

const DAY = 86400000;
const CODE_RE = /^[A-Za-z0-9_-]{3,40}$/;

function getFirebaseAdmin(){
  if(admin.apps.length) return admin.app();
  const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
  admin.initializeApp({
    credential:  admin.credential.cert(sa),
    databaseURL: "https://lifecanvas12-default-rtdb.firebaseio.com",
  });
  return admin.app();
}

module.exports = async function handler(req, res){
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const origin = req.headers.origin;
  if(origin){
    try{
      if(new URL(origin).host === req.headers.host){
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Vary", "Origin");
      }
    }catch(_){/* etibarsız Origin başlığına CORS icazəsi verilmir */}
  }
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if(req.method === "OPTIONS") return res.status(200).end();
  if(req.method !== "POST")   return res.status(405).json({ error: "POST only", code: "method_not_allowed" });

  const { idToken, code, action } = req.body || {};
  const isExpire = action === "expire";
  if(typeof idToken !== "string" || !idToken || idToken.length > 4096 ||
     (action !== undefined && !isExpire) ||
     (!isExpire && (typeof code !== "string" || !CODE_RE.test(code)))){
    return res.status(400).json({ error: "Yanlış və ya çatışmayan parametrlər", code: "bad_params" });
  }

  try{
    getFirebaseAdmin();
    const decoded = await admin.auth().verifyIdToken(idToken);
    const uid = decoded.uid;
    const db = admin.database();
    const now = Date.now();
    const userRef = db.ref(`users/${uid}`);
    const user = (await userRef.get()).val() || {};

    /* ── Vaxtı bitmiş hədiyyə VIP-ni söndür ── */
    if(isExpire){
      const gift = typeof user.vipMethod === "string" && user.vipMethod.startsWith("gift:");
      if(user.vip === true && gift && typeof user.vipUntil === "number" && user.vipUntil <= now){
        await userRef.update({ vip: false, vipMethod: null, vipUpdatedAt: now });
        return res.status(200).json({ ok: true, expired: true });
      }
      return res.status(200).json({ ok: true, expired: false });
    }

    /* ── Hədiyyəni al ── */
    const KOD = code.toUpperCase();

    // Daimi VIP-i (admin verib) qısa müddətlə əvəzləmə
    if(user.vip === true && !user.vipUntil){
      return res.status(200).json({ ok: false, code: "already_vip" });
    }

    const codeRef = db.ref(`giftCodes/${KOD}`);
    const c = (await codeRef.get()).val();
    if(!c || c.enabled === false) return res.status(404).json({ ok: false, code: "invalid_code" });
    if(typeof c.expiresAt === "number" && c.expiresAt <= now) return res.status(410).json({ ok: false, code: "code_expired" });
    const days = Math.min(Math.max(parseInt(c.days, 10) || 7, 1), 365);
    const maxUses = typeof c.maxUses === "number" ? c.maxUses : Infinity;
    if((c.uses || 0) >= maxUses) return res.status(410).json({ ok: false, code: "code_exhausted" });

    // Hər hesab ömründə yalnız 1 hədiyyə: atomik qeyd
    const giftRef = db.ref(`vipGifts/${uid}`);
    const mark = await giftRef.transaction(cur => cur === null ? { code: KOD, ts: now } : undefined);
    if(!mark.committed) return res.status(200).json({ ok: false, code: "already_used" });

    // Kodun istifadə sayğacı: atomik (limiti aşmır)
    const use = await codeRef.child("uses").transaction(n => ((n || 0) < maxUses) ? (n || 0) + 1 : undefined);
    if(!use.committed){
      await giftRef.remove().catch(()=>{});
      return res.status(410).json({ ok: false, code: "code_exhausted" });
    }

    const until = now + days * DAY;
    await userRef.update({
      vip:          true,
      vipUntil:     until,
      vipMethod:    `gift:${KOD}`,
      vipUpdatedAt: now,
    });
    await db.ref(`notifications/${uid}`).push({
      type: "vip", fromName: "Music Universe",
      text: `🎁 ${days} günlük VIP aktiv edildi! Bütün limitlər açıldı.`,
      ts: now, read: false,
    });
    await db.ref("admin_log").push({
      action: "vip_gift", targetUid: uid, userName: user.name || "Unknown", userEmail: user.email || "",
      giftCode: KOD, days, ts: now,
    });

    return res.status(200).json({ ok: true, days, until });

  }catch(e){
    console.error("[claim-vip]", e);
    if(typeof e.code === "string" && e.code.startsWith("auth/")){
      return res.status(401).json({ error: "Sessiya etibarsızdır. Yenidən giriş edin.", code: "session_invalid" });
    }
    return res.status(500).json({ error: "Əməliyyat alınmadı. Yenidən cəhd edin.", code: "failed" });
  }
};
