// UFO Trộm Bò — máy chủ Cloudflare Worker
// Giữ số dư Ngọc, chỉ cộng hạn mức khi AdsGram xác nhận đã xem quảng cáo,
// xử lý rút TON và đếm bạn được mời.
// Cấu hình trong Cloudflare (Settings → Variables and secrets):
//   KV binding  DB
//   Secret ADSGRAM_KEY  chuỗi tự đặt, gắn vào Reward URL của AdsGram
//   Secret ADMIN_KEY    chuỗi tự đặt, để xem/duyệt lệnh rút
//   (BOT_TOKEN không bắt buộc: initData được kiểm bằng chữ ký công khai của Telegram)

const CFG = {
  ALLOWED_ORIGIN: 'https://loankoko9988-pixel.github.io',
  AD_CPM_USD: 1.0,          // phải khớp CONFIG trong game
  PAYOUT_SHARE: 0.5,
  TON_USD: 1.5,
  GEM_PER_TON: 10000,
  FREE_DAILY_GEMS: 1,
  DAILY_GEM_ADS: 60,
  MIN_WITHDRAW_GEMS: 10000,
  WITHDRAW_FEE: 0.05,
  REF_QUALIFY_ADS: 10,
  REF_REWARDS: { 1: 10, 3: 20, 10: 70, 25: 150, 50: 250 }, // mốc bạn mời → Ngọc
  INITDATA_MAX_AGE: 86400,  // initData hợp lệ trong 24 giờ
};

const gemPerAd = () => Math.floor(CFG.AD_CPM_USD / 1000 * CFG.PAYOUT_SHARE / CFG.TON_USD * CFG.GEM_PER_TON * 100) / 100;
const r2 = n => Math.round(n * 100) / 100;
const dayKey = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); // ngày theo giờ Việt Nam
const TON_RE = /^(EQ|UQ|kQ|0Q)[A-Za-z0-9_-]{46}$|^-?[01]:[0-9a-fA-F]{64}$/;

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const cors = {
      'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || CFG.ALLOWED_ORIGIN,
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };
    const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', ...cors } });
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });

    try {
      // ---------- AdsGram Reward URL (máy chủ AdsGram gọi) ----------
      if (url.pathname === '/adsgram') {
        if (!env.ADSGRAM_KEY || url.searchParams.get('key') !== env.ADSGRAM_KEY) return json({ ok: false }, 403);
        const uid = (url.searchParams.get('userid') || '').replace(/\D/g, '');
        if (!uid) return json({ ok: false, message: 'no userid' }, 400);
        const u = await getUser(env, uid);
        rollDay(u);
        u.adsTotal = (u.adsTotal || 0) + 1;
        if (u.dayAds < CFG.DAILY_GEM_ADS) u.dayAds++;
        // bạn được mời đủ điều kiện → cộng lượt mời cho người mời (1 lần)
        if (u.refBy && !u.refCounted && u.adsTotal >= CFG.REF_QUALIFY_ADS) {
          u.refCounted = true;
          const inviter = await getUser(env, u.refBy);
          inviter.invites = (inviter.invites || 0) + 1;
          await putUser(env, u.refBy, inviter);
        }
        await putUser(env, uid, u);
        return json({ ok: true });
      }

      // ---------- Quản trị: xem / đánh dấu đã trả lệnh rút ----------
      if (url.pathname.startsWith('/admin/')) {
        if (!env.ADMIN_KEY || url.searchParams.get('key') !== env.ADMIN_KEY) return json({ ok: false }, 403);
        if (url.pathname === '/admin/withdrawals') {
          const list = await env.DB.list({ prefix: 'w:' });
          const items = [];
          for (const k of list.keys) { const w = await env.DB.get(k.name, 'json'); if (w && (url.searchParams.get('all') || w.status === 'pending')) items.push({ id: k.name, ...w }); }
          return json({ ok: true, items });
        }
        if (url.pathname === '/admin/mark') {
          const id = url.searchParams.get('id'), status = url.searchParams.get('status') || 'paid';
          const w = id && await env.DB.get(id, 'json');
          if (!w) return json({ ok: false, message: 'not found' }, 404);
          if (status === 'rejected' && w.status === 'pending') { const u = await getUser(env, w.uid); u.gems = r2(u.gems + w.gems); await putUser(env, w.uid, u); }
          w.status = status; w.doneAt = Date.now(); if (url.searchParams.get('tx')) w.tx = url.searchParams.get('tx');
          await env.DB.put(id, JSON.stringify(w));
          return json({ ok: true, item: w });
        }
        return json({ ok: false }, 404);
      }

      // ---------- API cho game (bắt buộc initData hợp lệ) ----------
      if (!url.pathname.startsWith('/api/') || req.method !== 'POST') return json({ ok: false }, 404);
      const body = await req.json().catch(() => ({}));
      const tg = await verifyInitData(body.initData || '', env.BOT_TOKEN);
      if (!tg) return json({ ok: false, message: 'Phiên Telegram không hợp lệ. Hãy mở lại game.' }, 401);
      const uid = String(tg.user.id);
      const u = await getUser(env, uid);
      rollDay(u);
      const quota = () => Math.max(0, r2(CFG.FREE_DAILY_GEMS + u.dayAds * gemPerAd() - u.dayGems));
      const state = () => ({ ok: true, gems: u.gems, quota: quota(), dayAds: u.dayAds, invites: u.invites || 0, refClaimed: u.refClaimed || {}, gemPerAd: gemPerAd() });

      switch (url.pathname) {
        case '/api/state': {
          // ghi nhận người mời ở lần mở đầu tiên
          const sp = tg.start_param || '';
          if (!u.refBy && !u.seen && sp.startsWith('ref_')) {
            const ref = sp.slice(4).replace(/\D/g, '');
            if (ref && ref !== uid) u.refBy = ref;
          }
          u.seen = true;
          await putUser(env, uid, u);
          return json(state());
        }
        case '/api/harvest': {
          const want = Math.max(0, Number(body.amount) || 0);
          const credited = Math.min(r2(want), quota());
          u.gems = r2(u.gems + credited); u.dayGems = r2(u.dayGems + credited);
          await putUser(env, uid, u);
          return json({ ...state(), credited });
        }
        case '/api/swap': {
          const n = Math.floor(Number(body.amount) || 0);
          if (n < 1 || n > u.gems) return json({ ok: false, message: 'Không đủ Ngọc.' });
          u.gems = r2(u.gems - n);
          await putUser(env, uid, u);
          return json({ ...state(), swapped: n });
        }
        case '/api/claimref': {
          const n = Number(body.milestone), g = CFG.REF_REWARDS[n];
          u.refClaimed = u.refClaimed || {};
          if (!g || u.refClaimed[n] || (u.invites || 0) < n) return json({ ok: false, message: 'Chưa đủ điều kiện.' });
          u.refClaimed[n] = true; u.gems = r2(u.gems + g);
          await putUser(env, uid, u);
          return json({ ...state(), gem: g });
        }
        case '/api/withdraw': {
          const n = Math.floor(Number(body.gems) || 0), addr = String(body.address || '').trim(), memo = String(body.memo || '').slice(0, 120);
          if (!TON_RE.test(addr)) return json({ ok: false, message: 'Địa chỉ ví TON không hợp lệ.' });
          if (n < CFG.MIN_WITHDRAW_GEMS) return json({ ok: false, message: 'Rút tối thiểu ' + CFG.MIN_WITHDRAW_GEMS + ' Ngọc.' });
          if (n > u.gems) return json({ ok: false, message: 'Không đủ Ngọc.' });
          const fee = Math.ceil(n * CFG.WITHDRAW_FEE), ton = (n - fee) / CFG.GEM_PER_TON;
          u.gems = r2(u.gems - n);
          const id = 'w:' + Date.now() + ':' + uid;
          await env.DB.put(id, JSON.stringify({ uid, name: tg.user.username || tg.user.first_name || '', address: addr, memo, gems: n, fee, ton, status: 'pending', at: Date.now() }));
          await putUser(env, uid, u);
          return json({ ...state(), gems: u.gems, fee, ton, id });
        }
      }
      return json({ ok: false }, 404);
    } catch (e) {
      return json({ ok: false, message: 'Lỗi máy chủ.' }, 500);
    }
  },
};

async function getUser(env, uid) {
  return (await env.DB.get('u:' + uid, 'json')) || { gems: 0, day: '', dayAds: 0, dayGems: 0, invites: 0, adsTotal: 0, created: Date.now() };
}
async function putUser(env, uid, u) { await env.DB.put('u:' + uid, JSON.stringify(u)); }
function rollDay(u) { const d = dayKey(); if (u.day !== d) { u.day = d; u.dayAds = 0; u.dayGems = 0; } }

/** Xác thực initData theo tài liệu Telegram Mini Apps (HMAC-SHA256 với bot token). */
// Kiểm tra initData bằng chữ ký công khai của Telegram (Ed25519) — không cần BOT_TOKEN.
// Nếu có BOT_TOKEN thì kiểm tra thêm kiểu HMAC cũ làm dự phòng.
const TG_PUBKEY = 'e7bf03a2fa4602af4580703d88dda5bb59f32ed8b02a56c187fe7d34caed242d';
const BOT_ID = '9108770918';
const hex2u8 = h => new Uint8Array(h.match(/../g).map(x => parseInt(x, 16)));
const b64u2u8 = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };

async function verifyInitData(initData, botToken) {
  if (!initData) return null;
  const p = new URLSearchParams(initData);
  const hash = p.get('hash'), signature = p.get('signature');
  const enc = new TextEncoder();
  let ok = false;
  if (signature) {
    try {
      const q = new URLSearchParams(initData); q.delete('hash'); q.delete('signature');
      const check = BOT_ID + ':WebAppData\n' + [...q.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => k + '=' + v).join('\n');
      const key = await crypto.subtle.importKey('raw', hex2u8(TG_PUBKEY), { name: 'Ed25519' }, false, ['verify']);
      ok = await crypto.subtle.verify({ name: 'Ed25519' }, key, b64u2u8(signature), enc.encode(check));
    } catch (e) { ok = false; }
  }
  if (!ok && botToken && hash) {
    const q = new URLSearchParams(initData); q.delete('hash');
    const check = [...q.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => k + '=' + v).join('\n');
    const k1 = await crypto.subtle.importKey('raw', enc.encode('WebAppData'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const secret = await crypto.subtle.sign('HMAC', k1, enc.encode(botToken));
    const k2 = await crypto.subtle.importKey('raw', secret, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sig = [...new Uint8Array(await crypto.subtle.sign('HMAC', k2, enc.encode(check)))].map(b => b.toString(16).padStart(2, '0')).join('');
    ok = sig === hash;
  }
  if (!ok) return null;
  const auth = Number(p.get('auth_date')); if (!auth || Date.now() / 1000 - auth > CFG.INITDATA_MAX_AGE) return null;
  let user; try { user = JSON.parse(p.get('user') || 'null'); } catch { return null; }
  if (!user || !user.id) return null;
  return { user, start_param: p.get('start_param') || '' };
}
