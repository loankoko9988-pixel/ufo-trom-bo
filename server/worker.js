// UFO Trộm Bò — máy chủ Cloudflare Worker
// Giữ số dư Ngọc, chỉ cộng hạn mức khi AdsGram xác nhận đã xem quảng cáo,
// xử lý rút TON, đếm bạn được mời, và trang quản trị /admin?key=ADMIN_KEY.
// Cấu hình trong Cloudflare (Settings → Variables and secrets):
//   KV binding  DB
//   Secret ADSGRAM_KEY  chuỗi tự đặt, gắn vào Reward URL của AdsGram
//   Secret ADMIN_KEY    chuỗi tự đặt, để vào trang quản trị
//   Secret BOT_TOKEN    token của @UfoTromBoBot — cần cho chatbot (chào mừng /start + nhắc nhở mỗi ngày)
//   Cron Trigger "*/5 12 * * *" — gửi nhắc nhở lúc 19:00–19:55 giờ VN (chia 12 đợt để không quá giới hạn Telegram)

const CFG = {
  ALLOWED_ORIGIN: 'https://loankoko9988-pixel.github.io',
  AD_CPM_USD: 1.0,
  PAYOUT_SHARE: 0.5,
  TON_USD: 1.5,
  GEM_PER_TON: 10000,
  FREE_DAILY_GEMS: 1,
  DAILY_GEM_ADS: 60,
  MIN_WITHDRAW_GEMS: 10000,
  WITHDRAW_FEE: 0.05,
  REF_QUALIFY_ADS: 10,
  REF_REWARDS: { 1: 10, 3: 20, 10: 70, 25: 150, 50: 250 },
  INITDATA_MAX_AGE: 86400,
  KV_INCLUDED_BYTES: 1e9,
  GAME_LINK: 'https://t.me/UfoTromBoBot/play',
  BANNER: 'https://loankoko9988-pixel.github.io/ufo-trom-bo/app-cover.png',
  REMIND_SHARDS: 12,
  CF_METRICS: 'https://dash.cloudflare.com/53405735fa34634f1995ddcbb5f27a56/workers/services/view/ufo-trom-bo/production/metrics',
};

const gemPerAd = () => Math.floor(CFG.AD_CPM_USD / 1000 * CFG.PAYOUT_SHARE / CFG.TON_USD * CFG.GEM_PER_TON * 100) / 100;
const r2 = n => Math.round(n * 100) / 100;
const dayKey = (t) => new Date((t || Date.now()) + 7 * 3600e3).toISOString().slice(0, 10);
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
      if (url.pathname === '/adsgram') {
        if (!env.ADSGRAM_KEY || url.searchParams.get('key') !== env.ADSGRAM_KEY) return json({ ok: false }, 403);
        const uid = (url.searchParams.get('userid') || '').replace(/\D/g, '');
        if (!uid) return json({ ok: false, message: 'no userid' }, 400);
        const u = await getUser(env, uid);
        rollDay(u);
        u.adsTotal = (u.adsTotal || 0) + 1;
        if (u.dayAds < CFG.DAILY_GEM_ADS) u.dayAds++;
        if (u.refBy && !u.refCounted && u.adsTotal >= CFG.REF_QUALIFY_ADS) {
          u.refCounted = true;
          const inviter = await getUser(env, u.refBy);
          inviter.invites = (inviter.invites || 0) + 1;
          await putUser(env, u.refBy, inviter);
        }
        await putUser(env, uid, u);
        return json({ ok: true });
      }

      if (url.pathname === '/tg' && req.method === 'POST') {
        if (!env.BOT_TOKEN || req.headers.get('X-Telegram-Bot-Api-Secret-Token') !== await hookSecret(env.BOT_TOKEN)) return new Response('no', { status: 403 });
        const up = await req.json().catch(() => ({}));
        await onUpdate(env, up).catch(() => {});
        return new Response('ok');
      }

      if (url.pathname === '/admin' || url.pathname.startsWith('/admin/')) {
        if (!env.ADMIN_KEY || url.searchParams.get('key') !== env.ADMIN_KEY) return new Response('Sai khoá quản trị.', { status: 403, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
        if (url.pathname === '/admin' || url.pathname === '/admin/') {
          return new Response(adminPage(await collectStats(env)), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
        }
        if (url.pathname === '/admin/stats') return json(await collectStats(env));
        if (url.pathname === '/admin/setup-bot') {
          if (!env.BOT_TOKEN) return json({ ok: false, message: 'Chưa có BOT_TOKEN trong Cloudflare.' });
          const hook = await tgApi(env, 'setWebhook', { url: url.origin + '/tg', secret_token: await hookSecret(env.BOT_TOKEN), allowed_updates: ['message', 'my_chat_member'], drop_pending_updates: true });
          const cmds = await tgApi(env, 'setMyCommands', { commands: [{ command: 'start', description: 'Mở UFO Trộm Bò' }, { command: 'stop', description: 'Tắt nhắc nhở hằng ngày' }] });
          return json({ ok: hook.ok && cmds.ok, webhook: hook, commands: cmds });
        }
        if (url.pathname === '/admin/test-remind') {
          const uid = (url.searchParams.get('uid') || '').replace(/\D/g, '');
          if (!uid) return json({ ok: false, message: 'Thiếu uid' }, 400);
          return json(await sendReminder(env, uid, (await env.DB.getWithMetadata('c:' + uid)).metadata || {}));
        }
        if (url.pathname === '/admin/withdrawals') {
          const list = await listAll(env, 'w:');
          const items = [];
          for (const k of list) { const w = await env.DB.get(k.name, 'json'); if (w && (url.searchParams.get('all') || w.status === 'pending')) items.push({ id: k.name, ...w }); }
          return json({ ok: true, items });
        }
        if (url.pathname === '/admin/mark') {
          const id = url.searchParams.get('id'), status = url.searchParams.get('status') || 'paid';
          if (status !== 'paid' && status !== 'rejected') return json({ ok: false, message: 'status?' }, 400);
          const w = id && id.startsWith('w:') && await env.DB.get(id, 'json');
          if (!w) return json({ ok: false, message: 'Không tìm thấy lệnh.' }, 404);
          if (w.status !== 'pending') return json({ ok: false, message: 'Lệnh này đã xử lý rồi.' });
          if (status === 'rejected') { const u = await getUser(env, w.uid); u.gems = r2(u.gems + w.gems); u.wd = r2((u.wd || 0) - w.gems); await putUser(env, w.uid, u); }
          w.status = status; w.doneAt = Date.now(); if (url.searchParams.get('tx')) w.tx = url.searchParams.get('tx').slice(0, 200);
          await putW(env, id, w);
          return json({ ok: true, item: w });
        }
        return json({ ok: false }, 404);
      }

      if (!url.pathname.startsWith('/api/') || req.method !== 'POST') return json({ ok: false }, 404);
      const body = await req.json().catch(() => ({}));
      const tg = await verifyInitData(body.initData || '', env.BOT_TOKEN);
      if (!tg) return json({ ok: false, message: 'Phiên Telegram không hợp lệ. Hãy mở lại game.' }, 401);
      const uid = String(tg.user.id);
      const u = await getUser(env, uid);
      let dirty = rollDay(u);
      const quota = () => Math.max(0, r2(CFG.FREE_DAILY_GEMS + u.dayAds * gemPerAd() - u.dayGems));
      const state = () => ({ ok: true, gems: u.gems, quota: quota(), dayAds: u.dayAds, invites: u.invites || 0, refClaimed: u.refClaimed || {}, gemPerAd: gemPerAd() });

      switch (url.pathname) {
        case '/api/state': {
          if (!u.seen) {
            const sp = tg.start_param || '';
            if (!u.refBy && sp.startsWith('ref_')) {
              const ref = sp.slice(4).replace(/\D/g, '');
              if (ref && ref !== uid) u.refBy = ref;
            }
            u.seen = true; dirty = true;
          }
          const nm = tg.user.username || tg.user.first_name || '';
          if (u.name !== nm) { u.name = nm; dirty = true; }
          if (tg.user.allows_write_to_pm && !u.pm) { u.pm = 1; dirty = true; await saveChat(env, uid, tg.user.first_name || nm, true); }
          if (dirty) await putUser(env, uid, u);
          return json(state());
        }
        case '/api/subscribe': {
          if (!u.pm) { u.pm = 1; await putUser(env, uid, u); }
          await saveChat(env, uid, tg.user.first_name || tg.user.username || '', true);
          return json({ ok: true });
        }
        case '/api/harvest': {
          const want = Math.max(0, Number(body.amount) || 0);
          const credited = Math.min(r2(want), quota());
          if (credited > 0 || dirty) {
            u.gems = r2(u.gems + credited); u.dayGems = r2(u.dayGems + credited); u.earned = r2((u.earned || 0) + credited);
            await putUser(env, uid, u);
          }
          return json({ ...state(), credited });
        }
        case '/api/swap': {
          const n = Math.floor(Number(body.amount) || 0);
          if (n < 1 || n > u.gems) return json({ ok: false, message: 'Không đủ Ngọc.' });
          u.gems = r2(u.gems - n); u.swapped = r2((u.swapped || 0) + n);
          await putUser(env, uid, u);
          return json({ ...state(), swapped: n });
        }
        case '/api/claimref': {
          const n = Number(body.milestone), g = CFG.REF_REWARDS[n];
          u.refClaimed = u.refClaimed || {};
          if (!g || u.refClaimed[n] || (u.invites || 0) < n) return json({ ok: false, message: 'Chưa đủ điều kiện.' });
          u.refClaimed[n] = true; u.gems = r2(u.gems + g); u.earned = r2((u.earned || 0) + g); u.refGems = r2((u.refGems || 0) + g);
          await putUser(env, uid, u);
          return json({ ...state(), gem: g });
        }
        case '/api/withdraw': {
          const n = Math.floor(Number(body.gems) || 0), addr = String(body.address || '').trim(), memo = String(body.memo || '').slice(0, 120);
          if (!TON_RE.test(addr)) return json({ ok: false, message: 'Địa chỉ ví TON không hợp lệ.' });
          if (n < CFG.MIN_WITHDRAW_GEMS) return json({ ok: false, message: 'Rút tối thiểu ' + CFG.MIN_WITHDRAW_GEMS + ' Ngọc.' });
          if (n > u.gems) return json({ ok: false, message: 'Không đủ Ngọc.' });
          const fee = Math.ceil(n * CFG.WITHDRAW_FEE), ton = (n - fee) / CFG.GEM_PER_TON;
          u.gems = r2(u.gems - n); u.wd = r2((u.wd || 0) + n);
          const id = 'w:' + Date.now() + ':' + uid;
          await putW(env, id, { uid, name: tg.user.username || tg.user.first_name || '', address: addr, memo, gems: n, fee, ton, status: 'pending', at: Date.now() });
          await putUser(env, uid, u);
          return json({ ...state(), gems: u.gems, fee, ton, id });
        }
      }
      return json({ ok: false }, 404);
    } catch (e) {
      return json({ ok: false, message: 'Lỗi máy chủ.' }, 500);
    }
  },
  async scheduled(event, env, ctx) {
    const shard = Math.floor(new Date(event.scheduledTime).getUTCMinutes() / 5) % CFG.REMIND_SHARDS;
    ctx.waitUntil(runReminders(env, shard));
  },
};

// ===== CHATBOT TELEGRAM =====
async function hookSecret(token) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ufo-hook:' + token));
  return [...new Uint8Array(h)].slice(0, 24).map(b => b.toString(16).padStart(2, '0')).join('');
}
async function tgApi(env, method, body) {
  const r = await fetch('https://api.telegram.org/bot' + env.BOT_TOKEN + '/' + method, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return r.json().catch(() => ({ ok: false, description: 'HTTP ' + r.status }));
}
async function saveChat(env, id, name, on) {
  const old = await env.DB.getWithMetadata('c:' + id);
  const m = old.metadata || {};
  if (old.value && m.on === (on ? 1 : 0) && m.n === name) return;
  await env.DB.put('c:' + id, '1', { metadata: { n: String(name || '').slice(0, 40), on: on ? 1 : 0, s: m.s || Date.now() } });
}
const playKb = (uid) => ({ inline_keyboard: [
  [{ text: '🛸 Chơi ngay', url: CFG.GAME_LINK }],
  [{ text: '👥 Mời bạn bè nhận Ngọc', url: 'https://t.me/share/url?url=' + encodeURIComponent(CFG.GAME_LINK + '?startapp=ref_' + uid) + '&text=' + encodeURIComponent('Lái UFO trộm bò, hút thú nhận Ngọc đổi TON. Vào chơi cùng mình nhé! 🛸🐄') }],
] });
async function onUpdate(env, up) {
  if (up.my_chat_member) {
    const c = up.my_chat_member, st = c.new_chat_member && c.new_chat_member.status;
    if (c.chat && c.chat.type === 'private') await saveChat(env, c.chat.id, c.from && c.from.first_name, st === 'member');
    return;
  }
  const m = up.message; if (!m || !m.chat || m.chat.type !== 'private') return;
  const id = m.chat.id, name = (m.from && m.from.first_name) || '', text = (m.text || '').trim();
  if (text.startsWith('/stop')) {
    await saveChat(env, id, name, false);
    await tgApi(env, 'sendMessage', { chat_id: id, text: 'Đã tắt nhắc nhở hằng ngày. Gõ /start để bật lại bất cứ lúc nào. 👋' });
    return;
  }
  await saveChat(env, id, name, true);
  const cap = '🛸 <b>Chào ' + esc(name || 'bạn') + '! Chào mừng tới UFO Trộm Bò</b>\n\n' +
    'Lái UFO bay khắp nông trại, tự động hút gà, heo, bò… mang về tàu mẹ để kiếm <b>coin</b> và <b>💎 Ngọc</b>.\n\n' +
    '✨ <b>Cách chơi</b>\n' +
    '• UFO tự trộm thú, không cần điều khiển\n' +
    '• Vào tàu mẹ bấm <b>Thu hoạch</b> để chuyển Ngọc vào ví\n' +
    '• Nâng cấp UFO, mở 11 bản đồ với thú giá trị hơn\n' +
    '• UFO vẫn đào khi bạn offline\n' +
    '• Mời bạn bè nhận thêm tới 250 Ngọc\n\n' +
    '💎 <b>10.000 Ngọc = 1 TON</b>, rút về ví TON ngay trong game.\n\n' +
    '🔔 Mỗi tối mình sẽ nhắn nhắc bạn vào thu hoạch. Gõ /stop nếu muốn tắt.';
  const r = await tgApi(env, 'sendPhoto', { chat_id: id, photo: CFG.BANNER, caption: cap, parse_mode: 'HTML', reply_markup: playKb(id) });
  if (!r.ok) await tgApi(env, 'sendMessage', { chat_id: id, text: cap, parse_mode: 'HTML', reply_markup: playKb(id) });
}
const REMINDERS = [
  n => '🛸 ' + n + ' ơi, tàu mẹ đang chất đầy Ngọc! Vào <b>Thu hoạch</b> ngay kẻo kho đầy, UFO phải nghỉ trộm thú đó.',
  n => '🎯 Nhiệm vụ hôm nay đã làm mới, ' + n + '! Trộm thú, nâng cấp, xem quảng cáo để nhận thêm thưởng.',
  n => '🌙 Trong lúc bạn vắng mặt, UFO vẫn đào coin. Vào nhận coin AFK và xem quảng cáo để <b>nhân x3</b> nhé ' + n + '!',
  n => '👥 ' + n + ' ơi, mời bạn bè cùng chơi để nhận tới <b>250 💎 Ngọc</b> theo các mốc mời bạn!',
  n => '💎 10.000 Ngọc = 1 TON. Mỗi lần thu hoạch là gần thêm một bước tới lần rút đầu tiên, ' + n + '!',
  n => '🚀 Bản đồ mới đang chờ ' + n + ': thú giá trị cao hơn, Ngọc nhiều hơn. Vào Shop xem ngay!',
  n => '⚡ Nâng cấp Động cơ và Tia hút để UFO hút nhanh hơn. Hôm nay bạn đã nâng cấp chưa, ' + n + '?',
];
async function sendReminder(env, id, meta) {
  const day = Math.floor((Date.now() + 7 * 3600e3) / 86400e3);
  const n = esc((meta && meta.n) || 'bạn');
  return tgApi(env, 'sendMessage', { chat_id: id, text: REMINDERS[day % REMINDERS.length](n), parse_mode: 'HTML', reply_markup: playKb(id) });
}
async function runReminders(env, shard) {
  if (!env.BOT_TOKEN) return;
  const ids = (await listAll(env, 'c:')).filter(k => k.metadata && k.metadata.on === 1 && Number(k.name.slice(2)) % CFG.REMIND_SHARDS === shard);
  for (let i = 0; i < ids.length; i += 25) {
    const batch = ids.slice(i, i + 25);
    await Promise.all(batch.map(async k => {
      const id = k.name.slice(2);
      let r = await sendReminder(env, id, k.metadata);
      if (!r.ok && r.parameters && r.parameters.retry_after) { await new Promise(z => setTimeout(z, (r.parameters.retry_after + 1) * 1000)); r = await sendReminder(env, id, k.metadata); }
      if (!r.ok && r.error_code === 403) await saveChat(env, id, k.metadata.n, false);
    }));
    await new Promise(z => setTimeout(z, 1100));
  }
}

async function getUser(env, uid) {
  return (await env.DB.get('u:' + uid, 'json')) || { gems: 0, day: '', dayAds: 0, dayGems: 0, invites: 0, adsTotal: 0, created: Date.now() };
}
// Mỗi lần ghi kèm "metadata" tóm tắt để trang quản trị đếm nhanh mà không phải đọc từng người.
async function putUser(env, uid, u) {
  const s = JSON.stringify(u);
  const metadata = { g: u.gems || 0, e: u.earned || 0, w: u.wd || 0, s: u.swapped || 0, r: u.refGems || 0, a: u.adsTotal || 0, d: u.day || '', da: u.dayAds || 0, dg: u.dayGems || 0, c: u.created || 0, z: s.length };
  await env.DB.put('u:' + uid, s, { metadata });
}
async function putW(env, id, w) {
  const s = JSON.stringify(w);
  await env.DB.put(id, s, { metadata: { st: w.status, g: w.gems, t: w.ton, z: s.length } });
}
function rollDay(u) { const d = dayKey(); if (u.day !== d) { u.day = d; u.dayAds = 0; u.dayGems = 0; return true; } return false; }

async function listAll(env, prefix) {
  const out = []; let cursor;
  do {
    const r = await env.DB.list({ prefix, cursor });
    out.push(...r.keys); cursor = r.list_complete ? null : r.cursor;
  } while (cursor);
  return out;
}

async function collectStats(env) {
  const today = dayKey();
  const S = { today, users: 0, newToday: 0, activeToday: 0, adsToday: 0, adsTotal: 0, gemsHeld: 0, gemsEarned: 0, gemsToday: 0, gemsSwapped: 0, gemsRef: 0, bytes: 0, keys: 0,
    wPending: 0, wPendingGems: 0, wPendingTon: 0, wPaid: 0, wPaidTon: 0, wRejected: 0, pending: [], recent: [],
    cfg: { cpm: CFG.AD_CPM_USD, share: CFG.PAYOUT_SHARE, tonUsd: CFG.TON_USD, gemPerTon: CFG.GEM_PER_TON, kvBytes: CFG.KV_INCLUDED_BYTES, metrics: CFG.CF_METRICS } };
  for (const k of await listAll(env, 'u:')) {
    let m = k.metadata;
    if (!m) { const u = await env.DB.get(k.name, 'json'); if (!u) continue; m = { g: u.gems || 0, e: u.earned || u.gems || 0, w: u.wd || 0, s: u.swapped || 0, r: u.refGems || 0, a: u.adsTotal || 0, d: u.day, da: u.dayAds || 0, dg: u.dayGems || 0, c: u.created || 0, z: JSON.stringify(u).length }; }
    S.users++; S.keys++; S.bytes += (m.z || 300) + k.name.length;
    if (m.c && dayKey(m.c) === today) S.newToday++;
    if (m.d === today) { S.activeToday++; S.adsToday += m.da || 0; S.gemsToday += m.dg || 0; }
    S.adsTotal += m.a || 0; S.gemsHeld += m.g || 0; S.gemsEarned += m.e || 0; S.gemsSwapped += m.s || 0; S.gemsRef += m.r || 0;
  }
  S.subs = 0; S.subsOff = 0;
  for (const k of await listAll(env, 'c:')) { S.keys++; S.bytes += 60 + k.name.length; if (k.metadata && k.metadata.on === 1) S.subs++; else S.subsOff++; }
  const ws = await listAll(env, 'w:');
  for (const k of ws) {
    S.keys++; S.bytes += ((k.metadata && k.metadata.z) || 300) + k.name.length;
    const st = k.metadata && k.metadata.st;
    if (st === 'paid') { S.wPaid++; S.wPaidTon += k.metadata.t || 0; }
    else if (st === 'rejected') S.wRejected++;
  }
  // Lệnh đang chờ và 20 lệnh gần nhất cần đầy đủ chi tiết
  const pendKeys = ws.filter(k => !k.metadata || k.metadata.st === 'pending');
  for (const k of pendKeys) {
    const w = await env.DB.get(k.name, 'json'); if (!w) continue;
    if (w.status === 'pending') { S.wPending++; S.wPendingGems += w.gems; S.wPendingTon += w.ton; S.pending.push({ id: k.name, ...w }); }
    else if (w.status === 'paid') { S.wPaid++; S.wPaidTon += w.ton; }
  }
  const doneKeys = ws.filter(k => k.metadata && k.metadata.st !== 'pending').slice(-20).reverse();
  for (const k of doneKeys) { const w = await env.DB.get(k.name, 'json'); if (w) S.recent.push({ id: k.name, ...w }); }
  S.gemsHeld = r2(S.gemsHeld); S.gemsEarned = r2(S.gemsEarned); S.gemsToday = r2(S.gemsToday); S.wPaidTon = r2(S.wPaidTon * 1e4) / 1e4; S.wPendingTon = r2(S.wPendingTon * 1e4) / 1e4;
  return S;
}

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

function adminPage(S) {
  const vn = t => t ? new Date(t + 7 * 3600e3).toISOString().replace('T', ' ').slice(0, 16) : '';
  const rowsP = S.pending.map(w => '<tr><td>' + vn(w.at) + '</td><td>' + esc(w.name) + '<br><small>' + esc(w.uid) + '</small></td><td class="addr"><code>' + esc(w.address) + '</code><button class="mini" data-copy="' + esc(w.address) + '">Chép</button>' + (w.memo ? '<br><small>Memo: <code>' + esc(w.memo) + '</code></small>' : '') + '</td><td>' + w.gems.toLocaleString('vi-VN') + '</td><td><b>' + w.ton + ' TON</b></td><td><button class="ok" data-id="' + esc(w.id) + '" data-st="paid">Đã trả</button> <button class="no" data-id="' + esc(w.id) + '" data-st="rejected">Từ chối</button></td></tr>').join('') || '<tr><td colspan="6" class="empty">Không có lệnh nào đang chờ.</td></tr>';
  const rowsR = S.recent.map(w => '<tr><td>' + vn(w.doneAt || w.at) + '</td><td>' + esc(w.name) + '</td><td>' + w.ton + ' TON</td><td>' + (w.status === 'paid' ? '✅ Đã trả' : '↩️ Từ chối') + '</td><td><small>' + esc(w.tx || '') + '</small></td></tr>').join('') || '<tr><td colspan="5" class="empty">Chưa có.</td></tr>';
  const data = JSON.stringify({ adsTotal: S.adsTotal, adsToday: S.adsToday, gemsHeld: S.gemsHeld, gemsToday: S.gemsToday, wPaidTon: S.wPaidTon, wPendingTon: S.wPendingTon, gemPerTon: S.cfg.gemPerTon }).replace(/</g, '\\x3c');
  const pct = (S.bytes / S.cfg.kvBytes * 100);
  return '<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Quản trị UFO Trộm Bò</title><style>' +
    'body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;margin:0;background:#0f1522;color:#e8edf5}main{max-width:1100px;margin:0 auto;padding:20px}h1{font-size:22px;margin:0 0 4px}h2{font-size:17px;margin:28px 0 10px;color:#9fc3ff}.sub{color:#8a96ab;font-size:13px}' +
    '.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px}.card{background:#18213a;border:1px solid #253154;border-radius:10px;padding:12px}.card .k{font-size:12px;color:#8a96ab}.card .v{font-size:22px;font-weight:700;margin-top:4px}.card .n{font-size:12px;color:#8a96ab;margin-top:2px}' +
    '.good{color:#5ee08a}.bad{color:#ff7a7a}.warn{color:#ffd166}table{width:100%;border-collapse:collapse;font-size:13px;background:#18213a;border-radius:10px;overflow:hidden}th,td{padding:8px;border-bottom:1px solid #253154;text-align:left;vertical-align:top}th{background:#1f2a48;color:#b8c4da;font-weight:600}.empty{text-align:center;color:#8a96ab}' +
    'code{font-size:12px;word-break:break-all}.addr{max-width:300px}button{cursor:pointer;border:0;border-radius:6px;padding:6px 10px;font-weight:600}.ok{background:#2fb36a;color:#fff}.no{background:#4a2a35;color:#ffb3b3}.mini{background:#2a3658;color:#cfe0ff;padding:2px 6px;font-size:11px;margin-left:4px}' +
    '.bar{height:8px;background:#253154;border-radius:4px;overflow:hidden;margin-top:6px}.bar i{display:block;height:100%;background:#5ea0ff}label{font-size:13px;color:#b8c4da;margin-right:14px}input{background:#0f1522;color:#e8edf5;border:1px solid #33416a;border-radius:6px;padding:5px 8px;width:80px}a{color:#9fc3ff}' +
    '</style></head><body><main>' +
    '<h1>🛸 Quản trị UFO Trộm Bò</h1><div class="sub">Số liệu lúc ' + vn(Date.now()) + ' (giờ VN). Ngày tính từ 0h giờ VN. Dữ liệu có thể trễ khoảng 1 phút. <a href="">Tải lại</a></div>' +
    '<h2>👥 Người chơi</h2><div class="grid">' +
    card('Tổng người chơi', S.users.toLocaleString('vi-VN')) + card('Mới hôm nay', S.newToday.toLocaleString('vi-VN')) + card('Hoạt động hôm nay', S.activeToday.toLocaleString('vi-VN')) +
    card('Quảng cáo hôm nay', S.adsToday.toLocaleString('vi-VN'), 'AdsGram đã xác nhận') + card('Tổng quảng cáo', S.adsTotal.toLocaleString('vi-VN')) + card('Nhận thông báo bot', S.subs.toLocaleString('vi-VN'), S.subsOff + ' người đã tắt/chặn bot') + '</div>' +
    '<h2>💰 Lãi / lỗ (ước tính)</h2><div class="sub" style="margin-bottom:8px">Nhập số thật để tính chính xác: <label>eCPM AdsGram (USD/1000 lượt) <input id="cpm" type="number" step="0.01" value="' + S.cfg.cpm + '"></label><label>Giá TON (USD) <input id="ton" type="number" step="0.01" value="' + S.cfg.tonUsd + '"></label></div>' +
    '<div class="grid"><div class="card"><div class="k">Doanh thu quảng cáo (tổng)</div><div class="v" id="rev">–</div><div class="n" id="revT">–</div></div>' +
    '<div class="card"><div class="k">Đã trả người chơi</div><div class="v" id="paid">–</div><div class="n">' + S.wPaid + ' lệnh · ' + S.wPaidTon + ' TON</div></div>' +
    '<div class="card"><div class="k">Đang chờ rút</div><div class="v" id="pend">–</div><div class="n">' + S.wPending + ' lệnh · ' + S.wPendingTon + ' TON</div></div>' +
    '<div class="card"><div class="k">Ngọc người chơi đang giữ</div><div class="v" id="held">–</div><div class="n">' + S.gemsHeld.toLocaleString('vi-VN') + ' Ngọc (có thể rút sau)</div></div>' +
    '<div class="card"><div class="k">Lãi nếu trả hết</div><div class="v" id="profit">–</div><div class="n" id="ratio">–</div></div></div>' +
    '<div class="sub" style="margin-top:8px">Ngọc đã phát: ' + S.gemsEarned.toLocaleString('vi-VN') + ' (hôm nay ' + S.gemsToday.toLocaleString('vi-VN') + ', thưởng mời bạn ' + S.gemsRef.toLocaleString('vi-VN') + ') · Đã đổi sang coin (không phải trả): ' + S.gemsSwapped.toLocaleString('vi-VN') + '. Tỉ lệ trả cho người chơi nên ≤ 50% doanh thu. Đối chiếu doanh thu thật ở AdsGram → Platforms.</div>' +
    '<h2>💸 Lệnh rút đang chờ (' + S.wPending + ')</h2><div class="sub" style="margin-bottom:8px">Chuyển đúng số TON tới địa chỉ (ghi memo nếu có) bằng ví của bạn, rồi bấm "Đã trả" và dán mã giao dịch. "Từ chối" sẽ hoàn Ngọc cho người chơi.</div>' +
    '<table><tr><th>Thời gian</th><th>Người chơi</th><th>Địa chỉ ví</th><th>Ngọc</th><th>Chuyển</th><th></th></tr>' + rowsP + '</table>' +
    '<h2>🧾 Đã xử lý gần đây</h2><table><tr><th>Thời gian</th><th>Người chơi</th><th>Số TON</th><th>Kết quả</th><th>Mã giao dịch</th></tr>' + rowsR + '</table>' +
    '<h2>🗄️ Máy chủ & bộ nhớ</h2><div class="grid">' +
    card('Bộ nhớ dữ liệu đã dùng', fmtBytes(S.bytes), pct.toFixed(3) + '% của 1 GB kèm gói', '<div class="bar"><i style="width:' + Math.min(100, Math.max(pct, 0.5)).toFixed(2) + '%"></i></div>') +
    card('Số bản ghi', S.keys.toLocaleString('vi-VN'), S.users + ' người chơi · ' + (S.subs + S.subsOff) + ' chat bot · ' + (S.keys - S.users - S.subs - S.subsOff) + ' lệnh rút') +
    card('Gói Cloudflare', 'Workers Paid', '10 triệu lượt gọi, 1 triệu lượt ghi / tháng') + '</div>' +
    '<div class="sub" style="margin-top:8px">Số lượt gọi, lỗi và CPU xem tại <a href="' + S.cfg.metrics + '" target="_blank">Cloudflare → Metrics</a>; chi phí vượt mức xem tại Cloudflare → Billing.</div>' +
    '</main><script>' +
    'const D=' + data + ';const f=(n,d)=>n.toLocaleString("vi-VN",{maximumFractionDigits:d==null?2:d});const u=n=>f(n,2)+" USD";' +
    'function calc(){const cpm=+document.getElementById("cpm").value||0,ton=+document.getElementById("ton").value||0;const rev=D.adsTotal*cpm/1000,revT=D.adsToday*cpm/1000;const paid=D.wPaidTon*ton,pend=D.wPendingTon*ton,held=D.gemsHeld/D.gemPerTon*ton;const cost=paid+pend+held,profit=rev-cost,ratio=rev>0?cost/rev*100:0;' +
    'document.getElementById("rev").textContent=u(rev);document.getElementById("revT").textContent="Hôm nay: "+u(revT);document.getElementById("paid").textContent=u(paid);document.getElementById("pend").textContent=u(pend);document.getElementById("held").textContent=u(held);' +
    'const p=document.getElementById("profit");p.textContent=(profit>=0?"+":"-")+u(Math.abs(profit));p.className="v "+(profit>=0?"good":"bad");const r=document.getElementById("ratio");r.textContent="Trả người chơi: "+f(ratio,1)+"% doanh thu";r.className="n "+(ratio<=55?"good":ratio<=80?"warn":"bad")}' +
    'document.getElementById("cpm").oninput=calc;document.getElementById("ton").oninput=calc;calc();' +
    'document.querySelectorAll("[data-copy]").forEach(b=>b.onclick=()=>{navigator.clipboard.writeText(b.dataset.copy);b.textContent="Đã chép"});' +
    'document.querySelectorAll("[data-st]").forEach(b=>b.onclick=async()=>{const st=b.dataset.st;let tx="";if(st==="paid"){tx=prompt("Dán mã giao dịch TON (có thể bỏ trống):");if(tx===null)return}else if(!confirm("Từ chối lệnh này và hoàn Ngọc cho người chơi?"))return;' +
    'const q=new URLSearchParams(location.search);q.set("id",b.dataset.id);q.set("status",st);if(tx)q.set("tx",tx);b.disabled=true;const r=await fetch("/admin/mark?"+q).then(r=>r.json()).catch(()=>({ok:false}));if(r.ok)location.reload();else{alert(r.message||"Lỗi, thử lại.");b.disabled=false}});' +
    '</script></body></html>';
}
function card(k, v, n, extra) { return '<div class="card"><div class="k">' + k + '</div><div class="v">' + v + '</div>' + (n ? '<div class="n">' + n + '</div>' : '') + (extra || '') + '</div>'; }
function fmtBytes(b) { return b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(1) + ' KB' : (b / 1048576).toFixed(2) + ' MB'; }

// Kiểm tra initData bằng chữ ký công khai của Telegram (Ed25519) — không cần BOT_TOKEN.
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
