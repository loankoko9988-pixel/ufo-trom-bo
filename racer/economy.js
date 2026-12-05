// Logic kinh tế dùng chung cho trình duyệt (chế độ demo) và server (chế độ Telegram).
// Kiểu idle: xe đua vô tận, mỗi vòng nhận xu; xem quảng cáo để buff thông số xe.

export const ECON = {
  START_COINS: 300,
  LAP_BASE: 10,                     // xu mỗi vòng
  LAP_PER_LEVEL: 0.8,               // + xu mỗi vòng cho mỗi cấp nâng cấp
  OVERTAKE_COIN: 2,                 // + xu mỗi lần vượt xe
  OVERTAKE_CAP: 15,                 // tối đa số lần vượt được tính / vòng
  MIN_LAP_MS: 12 * 1000,            // vòng 1341 m; kể cả xe max chạy thẳng cũng cần >11 giây
  BUFFS: {
    speed: { name: 'Tốc độ', short: 'x1.25 tốc độ', minutes: 10 },
    coin:  { name: 'Xu x2', short: 'x2 xu mỗi vòng', minutes: 10 },
    grip:  { name: 'Bám đường', short: '+30% vào cua', minutes: 10 },
    nitro: { name: 'Nitro vô hạn', short: 'NITRO không giới hạn', minutes: 5 },
  },
  BUFF_MAX_MIN: 60,                 // cộng dồn tối đa 60 phút mỗi buff
  AD_COIN_REWARD: 80,
  AD_COOLDOWN_MS: 30 * 1000,
  AD_MIN_GAP_MS: 8 * 1000,
  AD_DAILY_CAP: 0,                  // 0 = không giới hạn số QC thưởng mỗi ngày
  CHEST_COOLDOWN_MS: 60 * 60 * 1000,
  CHEST_REWARD: [150, 400],
  AFK_SKIP_HOURS: 1,
  AFK_SKIP_COOLDOWN_MS: 10 * 60 * 1000,
  DISCOUNT: 0.3,
  DAILY_REWARDS: [100, 150, 200, 300, 400, 600, 1000],
  // Offline: xe vẫn chạy như bình thường (ước tính số vòng theo tốc độ xe), không giới hạn giờ
  OFFLINE_SPEED_FACTOR: 0.6,        // tốc độ trung bình ≈ 60% tốc độ tối đa (có cua)
  TRACK_LENGTH: 1341,
  REF_PERCENT: 0.10,
  REF_JOIN_BONUS: 500,
  NEW_USER_REF_BONUS: 200,
  // ----- TIỀN RÚT (kim cương) -----
  // Xu chỉ dùng trong game. Kim cương là thứ duy nhất rút được và CHỈ kiếm được bằng xem quảng cáo thưởng
  // (+ hoa hồng từ bạn bè), nên tổng tiền trả ra luôn tỉ lệ với số quảng cáo đã xem.
  // Số kim cương hiển thị đã nhân 10 (GEMS_PER_TON cũng nhân 10 → tỉ lệ rút thật không đổi).
  GEM_PER_AD: 10,                   // mỗi rương (= 1 quảng cáo) ở giải Tân binh, skin mặc định
  GEM_LEAGUE_BONUS: 0.1,            // +10% kim cương mỗi giải
  GEM_SKIN_FACTOR: 0.5,             // + một nửa % thưởng của skin (Hoàng Kim +50%)
  REF_GEM_PERCENT: 0.10,
  GEMS_PER_TON: 20000,              // tỉ giá mặc định khi chưa đủ dữ liệu; khi chạy thật server tự tính lại mỗi ngày
  // Ăn chia doanh thu quảng cáo: người chơi 65% (55% qua rương + 10% quỹ BXH tuần), chủ game 35%
  // Kim cương rơi trên đường: trích từ phần lời của các QC không cho kim cương (buff, nâng cấp, +xu…).
  // Mỗi QC loại này nạp một "quỹ rơi" nhỏ; mỗi vòng rơi ngẫu nhiên 1–2 viên (mỗi viên 1 💎) cho tới khi hết quỹ.
  DROP_SHARE_OF_PROFIT_AD: 0.25,    // 25% doanh thu của QC đó quy ra kim cương rơi (server tính theo tỉ giá)
  DROP_PER_PROFIT_AD: 3,            // giá trị mặc định khi không có server (bản demo)
  MIN_WITHDRAW_GEMS: 10000,         // rút tối thiểu (kim cương)
  USER_SHARE_CHEST: 0.55,
  USER_SHARE_POOL: 0.10,
  // Rương kim cương: rơi khi đua, cộng dồn, mỗi rương mở bằng 1 quảng cáo
  GEM_CHEST_EVERY_LAPS: 1,          // mỗi vòng rơi 1 rương
  // Rương không giới hạn số lượng — cộng dồn bao nhiêu cũng được
  START_GEM_CHESTS: 3,
  // Bảng xếp hạng tuần (theo số vòng): quỹ kim cương cố định chia cho top 100
  WEEKLY_POOL_GEMS: 200000,         // = 10 TON với tỉ lệ mặc định — server có thể ghi đè bằng .env
  // Skin xe: mua bằng xu, mỗi skin cộng thêm % xu mỗi vòng. Các siêu xe cuối là mục tiêu dài hạn.
  RARITY: { 1: ['Thường', '#9aa7bd'], 2: ['Hiếm', '#3fb6ff'], 3: ['Sử thi', '#b26bff'], 4: ['Huyền thoại', '#ff9a1f'], 5: ['Thần thoại', '#ff3f8e'], 6: ['Tối thượng', '#ffd23f'] },
  SKINS: [
    { id: 'pink',    name: 'Hồng Neon', r: 1, price: 0,         bonus: 0,    body: '#e0158a', top: '#e0158a', pattern: 'none' },
    { id: 'bolt',    name: 'Sấm Sét',   r: 1, price: 1500,      bonus: 0.03, body: '#e0a400', top: '#e0a400', pattern: 'stripes', accent: '#15161a' },
    { id: 'taxi',    name: 'Taxi',      r: 1, price: 5000,      bonus: 0.05, body: '#ffc21a', top: '#ffc21a', pattern: 'taxi', accent: '#15161a' },
    { id: 'police',  name: 'Cảnh Sát',  r: 2, price: 15000,     bonus: 0.08, body: '#1d2b5c', top: '#f0f0f0', pattern: 'police', accent2: '#f0f0f0' },
    { id: 'camo',    name: 'Rằn Ri',    r: 2, price: 40000,     bonus: 0.11, body: '#4f6b2f', top: '#4f6b2f', pattern: 'camo', accent: '#2f4019', accent2: '#8a8a52' },
    { id: 'flame',   name: 'Lửa Đỏ',    r: 2, price: 100000,    bonus: 0.15, body: '#c41a1a', top: '#15161a', pattern: 'flames' },
    { id: 'night',   name: 'Bóng Đêm',  r: 3, price: 250000,    bonus: 0.20, body: '#15161a', top: '#22252e', pattern: 'neon', accent: '#22e8ff', glow: '#22e8ff' },
    { id: 'chrome',  name: 'Gương Bạc', r: 3, price: 600000,    bonus: 0.26, body: '#d5dae2', top: '#8f99a8', pattern: 'stripes', accent: '#2a6fe0' },
    { id: 'galaxy',  name: 'Thiên Hà',  r: 3, price: 1500000,   bonus: 0.33, body: '#2a1458', top: '#120a2e', pattern: 'galaxy', glow: '#b26bff' },
    { id: 'lava',    name: 'Dung Nham', r: 4, price: 4000000,   bonus: 0.42, body: '#1a1414', top: '#2a1a14', pattern: 'lava', glow: '#ff6a00' },
    { id: 'dragon',  name: 'Rồng Vàng', r: 4, price: 10000000,  bonus: 0.55, body: '#b0121b', top: '#f2c230', pattern: 'dragon', glow: '#ffd23f' },
    { id: 'diamond', name: 'Kim Cương', r: 5, price: 30000000,  bonus: 0.70, body: '#9ff3ff', top: '#ffffff', pattern: 'diamond', glow: '#7ff6ff' },
    { id: 'rainbow', name: 'Cầu Vồng',  r: 5, price: 80000000,  bonus: 0.85, body: '#ffffff', top: '#f4f4f4', pattern: 'rainbow', glow: '#ff3fa6' },
    { id: 'king',    name: 'Hoàng Kim', r: 6, price: 200000000, bonus: 1.00, body: '#f2c230', top: '#15161a', pattern: 'king', accent: '#15161a', glow: '#ffd23f' },
  ],
  // Lên giải (prestige): đặt lại nâng cấp & xu, giữ skin, nhận +40% xu vĩnh viễn mỗi giải
  LEAGUES: ['Tân binh', 'Đồng', 'Bạc', 'Vàng', 'Bạch kim', 'Kim cương', 'Cao thủ', 'Đại cao thủ', 'Thách đấu', 'Huyền thoại', 'Thần tốc'],
  LEAGUE_BONUS: 0.4,
  SPIN_FREE: 1,
  SPIN_AD_MAX: 5,
  SPIN_PRIZES: [
    { t: 'coins', v: 50, w: 30 }, { t: 'buff', k: 'coin', v: 10, w: 10 }, { t: 'coins', v: 100, w: 24 }, { t: 'coins', v: 500, w: 5 },
    { t: 'coins', v: 75, w: 14 }, { t: 'buff', k: 'speed', v: 15, w: 6 }, { t: 'coins', v: 200, w: 10 }, { t: 'coins', v: 1000, w: 1 },
  ],
  INTERSTITIAL_EVERY_LAPS: 10,      // QC xen kẽ sau mỗi N vòng (0 = tắt)
  // Nâng cấp VÔ HẠN: mỗi cấp tăng chỉ số một chút (giảm dần), giá tăng 16%/cấp.
  // Thanh tiến độ chia thành bậc 10 cấp, mỗi bậc một màu (xem TIER_COLORS).
  TIER_SIZE: 10,
  TIER_COLORS: ['#ffd23f', '#5fe07f', '#3fb6ff', '#ff4d4d', '#b26bff', '#ff6fc0', '#22e8ff', '#ff9a1f', '#ffffff', '#c9f24a'],
  FREE_UP_PER_DAY: 5,               // mỗi mục: số lần +1 cấp miễn phí bằng QC / ngày
  UPGRADES: {
    engine: { name: 'Động cơ', desc: 'Tốc độ tối đa', perks: [[10, 'Hốc gió'], [25, 'Ống xả đôi'], [50, 'Động cơ V12']], base: 300, mult: 1.16 },
    tires:  { name: 'Lốp xe', desc: 'Bám đường', perks: [[10, 'Mâm vàng'], [25, 'Lốp lớn']], base: 250, mult: 1.16 },
    nitro:  { name: 'Nitro', desc: 'Thời gian NITRO', perks: [[10, 'Bình nitro'], [30, 'Lửa xanh']], base: 200, mult: 1.16 },
    driver: { name: 'Tài xế', desc: 'Lái giỏi + AFK', perks: [[10, 'Sọc đua'], [25, 'Cánh gió lớn']], base: 400, mult: 1.16 },
  },
};

export const dayKey = (now) => new Date(now + 7 * 3600e3).toISOString().slice(0, 10); // ngày theo giờ VN
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const fail = (error) => ({ ok: false, error });

export function newUser(id, name, now) {
  return normalize({
    id: String(id), name: name || 'Tay đua', coins: ECON.START_COINS,
    levels: { engine: 0, tires: 0, nitro: 0, driver: 0 },
    afkTs: now, lastAfk: 0,
    daily: { last: '', streak: 0 },
    ads: { day: '', n: 0, last: 0, coinTs: 0 },
    gems: 0, chestTs: 0, laps: 0, overtakes: 0, totalEarned: 0,
    referrer: null, refCount: 0, refEarn: 0, adCredits: 0,
    withdrawals: [], createdAt: now,
  });
}

export function normalize(u) {
  u.skins ||= ['pink'];
  u.skin ||= 'pink';
  u.discount ||= {};
  u.spin ||= { day: '', free: 0, ad: 0 };
  u.buffs ||= {};
  u.afkSkipTs ||= 0;
  u.lastDaily ||= 0;
  u.lastLap ||= 0;
  u.league ||= 0;
  u.freeUp ||= { day: '', n: {} };
  u.gems ||= 0;
  if (u.gemChests === undefined) u.gemChests = ECON.START_GEM_CHESTS;
  u.lapsToChest ||= 0;
  u.week ||= ''; u.weekLaps ||= 0;
  u.dropBank ||= 0; u.dropsPending ||= 0;
  u.laps ||= 0;
  u.overtakes ||= 0;
  return u;
}

const dim = (l, k) => 1 - Math.exp(-l / k); // lợi ích giảm dần, không bao giờ chạm trần
export function carStats(lv) {
  return {
    maxSpeed: 48.5 + 25 * dim(lv.engine, 60),   // m/s, tăng chậm dần
    accel: 8.5 + 4 * dim(lv.engine, 60),
    mu: 1.24 + 0.6 * dim(lv.tires, 60),
    nitroDur: 2 + 4 * dim(lv.nitro, 80),
    nitroCount: 3,
    corner: 0.9 + 0.09 * dim(lv.driver, 60),
  };
}
// thông số xe sau khi áp buff (client dùng để chạy xe)
export function buffedStats(lv, buffsLeft) {
  const s = carStats(lv);
  if (buffsLeft.speed > 0) { s.maxSpeed *= 1.25; s.accel *= 1.2; }
  if (buffsLeft.grip > 0) s.mu *= 1.3;
  s.infiniteNitro = buffsLeft.nitro > 0;
  return s;
}
export const power = (lv) => 100 + Math.round(lv.engine * 2.8 + lv.tires * 2.4 + lv.nitro * 1.6 + lv.driver * 2);
const sumLv = (lv) => lv.engine + lv.tires + lv.nitro + lv.driver;
export const lapBase = (lv) => ECON.LAP_BASE + Math.round(ECON.LAP_PER_LEVEL * sumLv(lv));
export const leagueMult = (league) => 1 + ECON.LEAGUE_BONUS * (league || 0);
export const leagueReq = (league) => 110 + 15 * (league || 0); // tổng cấp nâng cấp cần đạt

export const upgradeCost = (key, lvl, disc = false) => {
  const u = ECON.UPGRADES[key];
  const c = Math.round((u.base * Math.pow(u.mult, lvl)) / 10) * 10;
  return disc ? Math.round((c * (1 - ECON.DISCOUNT)) / 10) * 10 : c;
};
// ----- Offline = đua như bình thường -----
export const offlineLapSec = (lv) => Math.max(ECON.MIN_LAP_MS / 1000, ECON.TRACK_LENGTH / (ECON.OFFLINE_SPEED_FACTOR * carStats(lv).maxSpeed));
const offlineLapReward = (u) => Math.round(lapBase(u.levels) * (1 + skinById(u.skin).bonus) * leagueMult(u.league));
export const afkRate = (u) => Math.round((3600 / offlineLapSec(u.levels)) * offlineLapReward(u)); // xu/giờ
export function offlineLaps(u, now) { return Math.floor(Math.max(0, now - u.afkTs) / 1000 / offlineLapSec(u.levels)); }
export const afkPending = (u, now) => offlineLaps(u, now) * offlineLapReward(u);
// cộng các vòng chạy offline: xu, vòng tuần, rương
function settleOffline(u, now) {
  const laps = offlineLaps(u, now);
  if (laps <= 0) return { laps: 0, earned: 0, chests: 0 };
  const earned = laps * offlineLapReward(u);
  earn(u, earned);
  u.laps += laps;
  const wk = weekInfo(now);
  if (u.week !== wk.key) { u.week = wk.key; u.weekLaps = 0; }
  u.weekLaps += Math.min(laps, Math.floor(Math.max(0, now - Math.max(u.afkTs, wk.start)) / 1000 / offlineLapSec(u.levels)));
  const total = u.lapsToChest + laps, chests = Math.floor(total / ECON.GEM_CHEST_EVERY_LAPS);
  u.lapsToChest = total % ECON.GEM_CHEST_EVERY_LAPS; u.gemChests += chests;
  u.afkTs = now; u.lastAfk = earned;
  return { laps, earned, chests };
}
const buffOn = (u, k, now) => (u.buffs[k] || 0) > now;
export const gemsPerAd = (u) => Math.round(ECON.GEM_PER_AD * (1 + ECON.GEM_LEAGUE_BONUS * (u.league || 0) + ECON.GEM_SKIN_FACTOR * skinById(u.skin).bonus));
// tuần bắt đầu thứ Hai 00:00 giờ VN
export function weekInfo(now) {
  const v = new Date(now + 7 * 3600e3), dow = (v.getUTCDay() + 6) % 7;
  const start = Date.UTC(v.getUTCFullYear(), v.getUTCMonth(), v.getUTCDate() - dow) - 7 * 3600e3;
  return { key: new Date(start + 7 * 3600e3).toISOString().slice(0, 10), start, end: start + 7 * 86400e3 };
}
// phần trăm quỹ tuần cho từng hạng (tổng = 100%)
export function prizeShare(rank) {
  if (rank === 1) return 0.20; if (rank === 2) return 0.12; if (rank === 3) return 0.08;
  if (rank <= 10) return 0.03; if (rank <= 50) return 0.007; if (rank <= 100) return 0.0022;
  return 0;
}
export const skinById = (id) => ECON.SKINS.find((s) => s.id === id) || ECON.SKINS[0];

function earn(u, n) { u.coins += n; u.totalEarned += n; return n; }
function addBuff(u, k, minutes, now) {
  u.buffs[k] = Math.min(now + ECON.BUFF_MAX_MIN * 60e3, Math.max(now, u.buffs[k] || 0) + minutes * 60e3);
}
function spinDay(u, now) { const d = dayKey(now); if (u.spin.day !== d) u.spin = { day: d, free: 0, ad: 0 }; }
function doSpin(u, now) {
  const P = ECON.SPIN_PRIZES, total = P.reduce((s, p) => s + p.w, 0);
  let r = Math.random() * total, i = 0;
  while (r >= P[i].w) { r -= P[i].w; i++; }
  const p = P[i];
  if (p.t === 'coins') earn(u, p.v); else addBuff(u, p.k, p.v, now);
  return { prize: i, earned: p.t === 'coins' ? p.v : 0 };
}

export const ACTIONS = {
  me() { return { ok: true }; },

  // client gọi mỗi khi xe hoàn thành 1 vòng
  lap(u, { overtakes, picked } = {}, now) {
    if (now - u.lastLap < ECON.MIN_LAP_MS) return fail('too_fast');
    // nếu app bị ẩn/tạm dừng lâu (> 2 phút) thì cộng phần chạy offline trước
    const off = now - u.afkTs > 120000 ? settleOffline(u, now) : null;
    u.lastLap = now; u.afkTs = now;
    const ov = clamp(Math.floor(Number(overtakes) || 0), 0, ECON.OVERTAKE_CAP);
    const mult = buffOn(u, 'coin', now) ? 2 : 1;
    const reward = Math.round((lapBase(u.levels) + ov * ECON.OVERTAKE_COIN) * (1 + skinById(u.skin).bonus) * leagueMult(u.league) * mult);
    earn(u, reward); u.laps += 1; u.overtakes += ov;
    const wk = weekInfo(now).key;
    if (u.week !== wk) { u.week = wk; u.weekLaps = 0; }
    u.weekLaps += 1;
    let chest = 0;
    u.lapsToChest += 1;
    if (u.lapsToChest >= ECON.GEM_CHEST_EVERY_LAPS) { u.lapsToChest = 0; u.gemChests += 1; chest = 1; }
    // kim cương nhặt trên đường ở vòng vừa rồi (không quá số viên đã rơi)
    const got = Math.max(0, Math.min(u.dropsPending, Math.floor(Number(picked) || 0)));
    if (got) u.gems = Math.round(u.gems + got);
    const drops = Math.min(u.dropBank, 1 + Math.floor(Math.random() * 2));
    u.dropBank -= drops; u.dropsPending = drops;
    return { ok: true, earned: reward, mult, chest, offline: off && off.laps ? off : null, picked: got, drops };
  },

  upgrade(u, { key } = {}) {
    const def = ECON.UPGRADES[key];
    if (!def) return fail('Nâng cấp không tồn tại');
    const lvl = u.levels[key];
    const cost = upgradeCost(key, lvl, !!u.discount[key]);
    if (u.coins < cost) return fail('Không đủ xu');
    u.coins -= cost; u.levels[key] = lvl + 1; delete u.discount[key];
    return { ok: true, key, level: lvl + 1 };
  },

  promote(u) {
    if (u.league >= ECON.LEAGUES.length - 1) return fail('Bạn đã ở giải cao nhất');
    if (sumLv(u.levels) < leagueReq(u.league)) return fail(`Cần tổng ${leagueReq(u.league)} cấp nâng cấp`);
    u.league += 1; u.levels = { engine: 0, tires: 0, nitro: 0, driver: 0 }; u.coins = 0; u.discount = {};
    return { ok: true, league: u.league };
  },

  buySkin(u, { id } = {}) {
    const s = ECON.SKINS.find((x) => x.id === id);
    if (!s) return fail('Skin không tồn tại');
    if (u.skins.includes(id)) return fail('Bạn đã có skin này');
    if (u.coins < s.price) return fail('Không đủ xu');
    u.coins -= s.price; u.skins.push(id); u.skin = id;
    return { ok: true, id };
  },

  setSkin(u, { id } = {}) {
    if (!u.skins.includes(id)) return fail('Bạn chưa sở hữu skin này');
    u.skin = id; return { ok: true };
  },

  afkClaim(u, p, now) {
    const r = settleOffline(u, now);
    if (r.laps <= 0) return fail('Chưa có gì để nhận');
    return { ok: true, ...r };
  },

  daily(u, p, now) {
    const today = dayKey(now);
    if (u.daily.last === today) return fail('Hôm nay bạn đã điểm danh rồi');
    u.daily.streak = u.daily.last === dayKey(now - 86400e3) ? (u.daily.streak % 7) + 1 : 1;
    u.daily.last = today;
    const reward = ECON.DAILY_REWARDS[u.daily.streak - 1];
    earn(u, reward); u.lastDaily = reward;
    return { ok: true, earned: reward, streak: u.daily.streak };
  },

  spin(u, p, now) {
    spinDay(u, now);
    if (u.spin.free >= ECON.SPIN_FREE) return fail('Đã dùng lượt quay miễn phí hôm nay');
    u.spin.free += 1;
    return { ok: true, ...doSpin(u, now) };
  },

  // Gọi SAU khi người chơi xem xong quảng cáo thưởng
  ad(u, { type, key, __dropBudget } = {}, now) {
    const today = dayKey(now);
    if (u.ads.day !== today) { u.ads.day = today; u.ads.n = 0; }
    if (ECON.AD_DAILY_CAP && u.ads.n >= ECON.AD_DAILY_CAP) return fail('Đã hết lượt quảng cáo hôm nay');
    if (now - u.ads.last < ECON.AD_MIN_GAP_MS) return fail('Chờ vài giây rồi thử lại');
    let earned = 0; const extra = {};
    switch (type) {
      case 'buff': {
        const b = ECON.BUFFS[key];
        if (!b) return fail('Buff không hợp lệ');
        if ((u.buffs[key] || 0) - now > (ECON.BUFF_MAX_MIN - b.minutes) * 60e3) return fail('Buff đã đầy, quay lại sau');
        addBuff(u, key, b.minutes, now); break;
      }
      case 'coins':
        if (now - (u.ads.coinTs || 0) < ECON.AD_COOLDOWN_MS) return fail('Chưa hết thời gian chờ');
        earned = ECON.AD_COIN_REWARD; u.ads.coinTs = now; break;
      case 'chest':
        if (now - u.chestTs < ECON.CHEST_COOLDOWN_MS) return fail('Rương chưa sẵn sàng');
        earned = ECON.CHEST_REWARD[0] + Math.floor(Math.random() * (ECON.CHEST_REWARD[1] - ECON.CHEST_REWARD[0] + 1));
        u.chestTs = now; break;
      case 'afk2':
        if (!u.lastAfk) return fail('Không có phần thưởng AFK để nhân đôi');
        earned = u.lastAfk; u.lastAfk = 0; break;
      case 'daily2':
        if (!u.lastDaily) return fail('Không có thưởng điểm danh để nhân đôi');
        earned = u.lastDaily; u.lastDaily = 0; break;
      case 'afkSkip':
        if (now - u.afkSkipTs < ECON.AFK_SKIP_COOLDOWN_MS) return fail('Chưa hết thời gian chờ');
        earned = afkRate(u) * ECON.AFK_SKIP_HOURS; u.afkSkipTs = now; break;
      case 'freeUp': {
        if (!ECON.UPGRADES[key]) return fail('Nâng cấp không tồn tại');
        if (u.freeUp.day !== today) u.freeUp = { day: today, n: {} };
        if ((u.freeUp.n[key] || 0) >= ECON.FREE_UP_PER_DAY) return fail('Hết lượt nâng cấp miễn phí hôm nay');
        u.freeUp.n[key] = (u.freeUp.n[key] || 0) + 1; u.levels[key] += 1; extra.level = u.levels[key]; break;
      }
      case 'gemChest': {
        if (u.gemChests <= 0) return fail('Bạn chưa có rương kim cương — đua thêm để nhận');
        u.gemChests -= 1;
        const g = gemsPerAd(u);
        u.gems = Math.round(u.gems + g);
        extra.gems = g; break;
      }
      case 'spin':
        spinDay(u, now);
        if (u.spin.ad >= ECON.SPIN_AD_MAX) return fail('Hết lượt quay hôm nay');
        u.spin.ad += 1; Object.assign(extra, doSpin(u, now)); break;
      default: return fail('Loại quảng cáo không hợp lệ');
    }
    u.ads.n += 1; u.ads.last = now;
    // QC không cho kim cương = phần lời → trích một ít thành kim cương rơi trên đường
    if (type !== 'gemChest') { const b = Number(__dropBudget) >= 0 && __dropBudget !== undefined ? Number(__dropBudget) : ECON.DROP_PER_PROFIT_AD; u.dropBank += b; extra.dropAdded = b; }
    if (earned) earn(u, earned);
    return { ok: true, type, earned: earned || extra.earned || 0, ...extra };
  },

  // rate = số kim cương cho 1 TON (server truyền tỉ giá tự động vào __rate; client không ghi đè được)
  withdraw(u, { address, amount, __rate } = {}, now) {
    const rate = Number(__rate) || ECON.GEMS_PER_TON;
    amount = Math.floor(Number(amount) || 0);
    address = String(address || '').trim();
    if (!/^[A-Za-z0-9_\-:]{40,70}$/.test(address)) return fail('Địa chỉ ví TON không hợp lệ');
    if (amount < ECON.MIN_WITHDRAW_GEMS) return fail(`Tối thiểu ${ECON.MIN_WITHDRAW_GEMS.toLocaleString('vi-VN')} kim cương`);
    if (amount > u.gems) return fail('Không đủ kim cương');
    if (u.withdrawals.some((w) => w.status === 'pending')) return fail('Bạn đang có một yêu cầu chờ duyệt');
    u.gems = Math.round(u.gems - amount);
    const w = { id: rid(), amount, ton: +(amount / rate).toFixed(4), rate, address, ts: now, status: 'pending' };
    u.withdrawals.unshift(w); u.withdrawals = u.withdrawals.slice(0, 20);
    return { ok: true, withdrawal: w };
  },
};

export function runAction(u, name, payload, now) {
  normalize(u);
  return ACTIONS[name](u, payload || {}, now);
}

export function publicState(u, now) {
  normalize(u); spinDay(u, now);
  const today = dayKey(now);
  const streakAlive = u.daily.last === today || u.daily.last === dayKey(now - 86400e3);
  const buffsLeft = Object.fromEntries(Object.keys(ECON.BUFFS).map((k) => [k, Math.max(0, (u.buffs[k] || 0) - now)]));
  return {
    id: u.id, name: u.name, coins: u.coins, gems: u.gems,
    gemChests: u.gemChests, gemsPerAd: gemsPerAd(u), lapsToChest: u.lapsToChest, dropBank: u.dropBank,
    weekLaps: u.week === weekInfo(now).key ? u.weekLaps : 0, weekEndsMs: weekInfo(now).end - now,
    levels: { ...u.levels }, color: skinById(u.skin).body, power: power(u.levels), lapBase: lapBase(u.levels),
    skins: u.skins.slice(), skin: u.skin, skinBonus: skinById(u.skin).bonus, discount: { ...u.discount }, buffsLeft,
    afkPending: afkPending(u, now), afkRate: afkRate(u), offlineLaps: offlineLaps(u, now), offlineChests: Math.floor((u.lapsToChest + offlineLaps(u, now)) / ECON.GEM_CHEST_EVERY_LAPS),
    freeUpLeft: Object.fromEntries(Object.keys(ECON.UPGRADES).map((k) => [k, ECON.FREE_UP_PER_DAY - (u.freeUp.day === today ? u.freeUp.n[k] || 0 : 0)])),
    league: u.league, leagueMult: leagueMult(u.league), leagueReq: leagueReq(u.league), totalLv: sumLv(u.levels),
    lastAfk: u.lastAfk || 0, lastDaily: u.lastDaily || 0,
    afkSkipInMs: Math.max(0, u.afkSkipTs + ECON.AFK_SKIP_COOLDOWN_MS - now),
    daily: { claimedToday: u.daily.last === today, streak: streakAlive ? u.daily.streak : 0 },
    spin: { freeLeft: ECON.SPIN_FREE - u.spin.free, adLeft: ECON.SPIN_AD_MAX - u.spin.ad },
    adsToday: u.ads.day === today ? u.ads.n : 0,
    coinAdInMs: Math.max(0, (u.ads.coinTs || 0) + ECON.AD_COOLDOWN_MS - now),
    chestInMs: Math.max(0, u.chestTs + ECON.CHEST_COOLDOWN_MS - now),
    laps: u.laps, overtakes: u.overtakes, totalEarned: u.totalEarned,
    refCount: u.refCount, refEarn: u.refEarn,
    withdrawals: u.withdrawals.slice(0, 10),
  };
}
