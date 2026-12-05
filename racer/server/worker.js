// FILE TỰ SINH từ src/worker.js + web/economy.js (node build-worker). Dán nguyên file này vào Cloudflare Worker.
// ../web/economy.js
var ECON = {
  START_COINS: 300,
  LAP_BASE: 10,
  // xu mỗi vòng
  LAP_PER_LEVEL: 0.8,
  // + xu mỗi vòng cho mỗi cấp nâng cấp
  OVERTAKE_COIN: 2,
  // + xu mỗi lần vượt xe
  OVERTAKE_CAP: 15,
  // tối đa số lần vượt được tính / vòng
  MIN_LAP_MS: 12 * 1e3,
  // vòng 1341 m; kể cả xe max chạy thẳng cũng cần >11 giây
  BUFFS: {
    speed: { name: "T\u1ED1c \u0111\u1ED9", short: "x1.25 t\u1ED1c \u0111\u1ED9", minutes: 10 },
    coin: { name: "Xu x2", short: "x2 xu m\u1ED7i v\xF2ng", minutes: 10 },
    grip: { name: "B\xE1m \u0111\u01B0\u1EDDng", short: "+30% v\xE0o cua", minutes: 10 },
    nitro: { name: "Nitro v\xF4 h\u1EA1n", short: "NITRO kh\xF4ng gi\u1EDBi h\u1EA1n", minutes: 5 }
  },
  BUFF_MAX_MIN: 60,
  // cộng dồn tối đa 60 phút mỗi buff
  AD_COIN_REWARD: 80,
  AD_COOLDOWN_MS: 30 * 1e3,
  AD_MIN_GAP_MS: 8 * 1e3,
  AD_DAILY_CAP: 0,
  // 0 = không giới hạn số QC thưởng mỗi ngày
  CHEST_COOLDOWN_MS: 60 * 60 * 1e3,
  CHEST_REWARD: [150, 400],
  AFK_SKIP_HOURS: 1,
  AFK_SKIP_COOLDOWN_MS: 10 * 60 * 1e3,
  DISCOUNT: 0.3,
  DAILY_REWARDS: [100, 150, 200, 300, 400, 600, 1e3],
  // Offline: xe vẫn chạy như bình thường (ước tính số vòng theo tốc độ xe), không giới hạn giờ
  OFFLINE_SPEED_FACTOR: 0.6,
  // tốc độ trung bình ≈ 60% tốc độ tối đa (có cua)
  TRACK_LENGTH: 1341,
  REF_PERCENT: 0.1,
  REF_JOIN_BONUS: 500,
  NEW_USER_REF_BONUS: 200,
  // ----- TIỀN RÚT (kim cương) -----
  // Xu chỉ dùng trong game. Kim cương là thứ duy nhất rút được và CHỈ kiếm được bằng xem quảng cáo thưởng
  // (+ hoa hồng từ bạn bè), nên tổng tiền trả ra luôn tỉ lệ với số quảng cáo đã xem.
  // Số kim cương hiển thị đã nhân 10 (GEMS_PER_TON cũng nhân 10 → tỉ lệ rút thật không đổi).
  GEM_PER_AD: 10,
  // mỗi rương (= 1 quảng cáo) ở giải Tân binh, skin mặc định
  GEM_LEAGUE_BONUS: 0.1,
  // +10% kim cương mỗi giải
  GEM_SKIN_FACTOR: 0.5,
  // + một nửa % thưởng của skin (Hoàng Kim +50%)
  REF_GEM_PERCENT: 0.1,
  GEMS_PER_TON: 2e4,
  // tỉ giá mặc định khi chưa đủ dữ liệu; khi chạy thật server tự tính lại mỗi ngày
  // Ăn chia doanh thu quảng cáo: người chơi 65% (55% qua rương + 10% quỹ BXH tuần), chủ game 35%
  // Kim cương rơi trên đường: trích từ phần lời của các QC không cho kim cương (buff, nâng cấp, +xu…).
  // Mỗi QC loại này nạp một "quỹ rơi" nhỏ; mỗi vòng rơi ngẫu nhiên 1–2 viên (mỗi viên 1 💎) cho tới khi hết quỹ.
  DROP_SHARE_OF_PROFIT_AD: 0.25,
  // 25% doanh thu của QC đó quy ra kim cương rơi (server tính theo tỉ giá)
  DROP_PER_PROFIT_AD: 3,
  // giá trị mặc định khi không có server (bản demo)
  MIN_WITHDRAW_GEMS: 1e4,
  // rút tối thiểu (kim cương)
  USER_SHARE_CHEST: 0.55,
  USER_SHARE_POOL: 0.1,
  // Rương kim cương: rơi khi đua, cộng dồn, mỗi rương mở bằng 1 quảng cáo
  GEM_CHEST_EVERY_LAPS: 1,
  // mỗi vòng rơi 1 rương
  // Rương không giới hạn số lượng — cộng dồn bao nhiêu cũng được
  START_GEM_CHESTS: 3,
  // Bảng xếp hạng tuần (theo số vòng): quỹ kim cương cố định chia cho top 100
  WEEKLY_POOL_GEMS: 2e5,
  // = 10 TON với tỉ lệ mặc định — server có thể ghi đè bằng .env
  // Skin xe: mua bằng xu, mỗi skin cộng thêm % xu mỗi vòng. Các siêu xe cuối là mục tiêu dài hạn.
  RARITY: { 1: ["Th\u01B0\u1EDDng", "#9aa7bd"], 2: ["Hi\u1EBFm", "#3fb6ff"], 3: ["S\u1EED thi", "#b26bff"], 4: ["Huy\u1EC1n tho\u1EA1i", "#ff9a1f"], 5: ["Th\u1EA7n tho\u1EA1i", "#ff3f8e"], 6: ["T\u1ED1i th\u01B0\u1EE3ng", "#ffd23f"] },
  SKINS: [
    { id: "pink", name: "H\u1ED3ng Neon", r: 1, price: 0, bonus: 0, body: "#e0158a", top: "#e0158a", pattern: "none" },
    { id: "bolt", name: "S\u1EA5m S\xE9t", r: 1, price: 1500, bonus: 0.03, body: "#e0a400", top: "#e0a400", pattern: "stripes", accent: "#15161a" },
    { id: "taxi", name: "Taxi", r: 1, price: 5e3, bonus: 0.05, body: "#ffc21a", top: "#ffc21a", pattern: "taxi", accent: "#15161a" },
    { id: "police", name: "C\u1EA3nh S\xE1t", r: 2, price: 15e3, bonus: 0.08, body: "#1d2b5c", top: "#f0f0f0", pattern: "police", accent2: "#f0f0f0" },
    { id: "camo", name: "R\u1EB1n Ri", r: 2, price: 4e4, bonus: 0.11, body: "#4f6b2f", top: "#4f6b2f", pattern: "camo", accent: "#2f4019", accent2: "#8a8a52" },
    { id: "flame", name: "L\u1EEDa \u0110\u1ECF", r: 2, price: 1e5, bonus: 0.15, body: "#c41a1a", top: "#15161a", pattern: "flames" },
    { id: "night", name: "B\xF3ng \u0110\xEAm", r: 3, price: 25e4, bonus: 0.2, body: "#15161a", top: "#22252e", pattern: "neon", accent: "#22e8ff", glow: "#22e8ff" },
    { id: "chrome", name: "G\u01B0\u01A1ng B\u1EA1c", r: 3, price: 6e5, bonus: 0.26, body: "#d5dae2", top: "#8f99a8", pattern: "stripes", accent: "#2a6fe0" },
    { id: "galaxy", name: "Thi\xEAn H\xE0", r: 3, price: 15e5, bonus: 0.33, body: "#2a1458", top: "#120a2e", pattern: "galaxy", glow: "#b26bff" },
    { id: "lava", name: "Dung Nham", r: 4, price: 4e6, bonus: 0.42, body: "#1a1414", top: "#2a1a14", pattern: "lava", glow: "#ff6a00" },
    { id: "dragon", name: "R\u1ED3ng V\xE0ng", r: 4, price: 1e7, bonus: 0.55, body: "#b0121b", top: "#f2c230", pattern: "dragon", glow: "#ffd23f" },
    { id: "diamond", name: "Kim C\u01B0\u01A1ng", r: 5, price: 3e7, bonus: 0.7, body: "#9ff3ff", top: "#ffffff", pattern: "diamond", glow: "#7ff6ff" },
    { id: "rainbow", name: "C\u1EA7u V\u1ED3ng", r: 5, price: 8e7, bonus: 0.85, body: "#ffffff", top: "#f4f4f4", pattern: "rainbow", glow: "#ff3fa6" },
    { id: "king", name: "Ho\xE0ng Kim", r: 6, price: 2e8, bonus: 1, body: "#f2c230", top: "#15161a", pattern: "king", accent: "#15161a", glow: "#ffd23f" }
  ],
  // Lên giải (prestige): đặt lại nâng cấp & xu, giữ skin, nhận +40% xu vĩnh viễn mỗi giải
  LEAGUES: ["T\xE2n binh", "\u0110\u1ED3ng", "B\u1EA1c", "V\xE0ng", "B\u1EA1ch kim", "Kim c\u01B0\u01A1ng", "Cao th\u1EE7", "\u0110\u1EA1i cao th\u1EE7", "Th\xE1ch \u0111\u1EA5u", "Huy\u1EC1n tho\u1EA1i", "Th\u1EA7n t\u1ED1c"],
  LEAGUE_BONUS: 0.4,
  SPIN_FREE: 1,
  SPIN_AD_MAX: 5,
  SPIN_PRIZES: [
    { t: "coins", v: 50, w: 30 },
    { t: "buff", k: "coin", v: 10, w: 10 },
    { t: "coins", v: 100, w: 24 },
    { t: "coins", v: 500, w: 5 },
    { t: "coins", v: 75, w: 14 },
    { t: "buff", k: "speed", v: 15, w: 6 },
    { t: "coins", v: 200, w: 10 },
    { t: "coins", v: 1e3, w: 1 }
  ],
  INTERSTITIAL_EVERY_LAPS: 10,
  // QC xen kẽ sau mỗi N vòng (0 = tắt)
  // Nâng cấp VÔ HẠN: mỗi cấp tăng chỉ số một chút (giảm dần), giá tăng 16%/cấp.
  // Thanh tiến độ chia thành bậc 10 cấp, mỗi bậc một màu (xem TIER_COLORS).
  TIER_SIZE: 10,
  TIER_COLORS: ["#ffd23f", "#5fe07f", "#3fb6ff", "#ff4d4d", "#b26bff", "#ff6fc0", "#22e8ff", "#ff9a1f", "#ffffff", "#c9f24a"],
  FREE_UP_PER_DAY: 5,
  // mỗi mục: số lần +1 cấp miễn phí bằng QC / ngày
  UPGRADES: {
    engine: { name: "\u0110\u1ED9ng c\u01A1", desc: "T\u1ED1c \u0111\u1ED9 t\u1ED1i \u0111a", perks: [[10, "H\u1ED1c gi\xF3"], [25, "\u1ED0ng x\u1EA3 \u0111\xF4i"], [50, "\u0110\u1ED9ng c\u01A1 V12"]], base: 300, mult: 1.16 },
    tires: { name: "L\u1ED1p xe", desc: "B\xE1m \u0111\u01B0\u1EDDng", perks: [[10, "M\xE2m v\xE0ng"], [25, "L\u1ED1p l\u1EDBn"]], base: 250, mult: 1.16 },
    nitro: { name: "Nitro", desc: "Th\u1EDDi gian NITRO", perks: [[10, "B\xECnh nitro"], [30, "L\u1EEDa xanh"]], base: 200, mult: 1.16 },
    driver: { name: "T\xE0i x\u1EBF", desc: "L\xE1i gi\u1ECFi + AFK", perks: [[10, "S\u1ECDc \u0111ua"], [25, "C\xE1nh gi\xF3 l\u1EDBn"]], base: 400, mult: 1.16 }
  }
};
var dayKey = (now) => new Date(now + 7 * 36e5).toISOString().slice(0, 10);
var clamp = (v, a, b) => Math.max(a, Math.min(b, v));
var rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
var fail = (error) => ({ ok: false, error });
function newUser(id, name, now) {
  return normalize({
    id: String(id),
    name: name || "Tay \u0111ua",
    coins: ECON.START_COINS,
    levels: { engine: 0, tires: 0, nitro: 0, driver: 0 },
    afkTs: now,
    lastAfk: 0,
    daily: { last: "", streak: 0 },
    ads: { day: "", n: 0, last: 0, coinTs: 0 },
    gems: 0,
    chestTs: 0,
    laps: 0,
    overtakes: 0,
    totalEarned: 0,
    referrer: null,
    refCount: 0,
    refEarn: 0,
    adCredits: 0,
    withdrawals: [],
    createdAt: now
  });
}
function normalize(u) {
  u.skins ||= ["pink"];
  u.skin ||= "pink";
  u.discount ||= {};
  u.spin ||= { day: "", free: 0, ad: 0 };
  u.buffs ||= {};
  u.afkSkipTs ||= 0;
  u.lastDaily ||= 0;
  u.lastLap ||= 0;
  u.league ||= 0;
  u.freeUp ||= { day: "", n: {} };
  u.gems ||= 0;
  if (u.gemChests === void 0) u.gemChests = ECON.START_GEM_CHESTS;
  u.lapsToChest ||= 0;
  u.week ||= "";
  u.weekLaps ||= 0;
  u.dropBank ||= 0;
  u.dropsPending ||= 0;
  u.laps ||= 0;
  u.overtakes ||= 0;
  return u;
}
var dim = (l, k) => 1 - Math.exp(-l / k);
function carStats(lv) {
  return {
    maxSpeed: 48.5 + 25 * dim(lv.engine, 60),
    // m/s, tăng chậm dần
    accel: 8.5 + 4 * dim(lv.engine, 60),
    mu: 1.24 + 0.6 * dim(lv.tires, 60),
    nitroDur: 2 + 4 * dim(lv.nitro, 80),
    nitroCount: 3,
    corner: 0.9 + 0.09 * dim(lv.driver, 60)
  };
}
var power = (lv) => 100 + Math.round(lv.engine * 2.8 + lv.tires * 2.4 + lv.nitro * 1.6 + lv.driver * 2);
var sumLv = (lv) => lv.engine + lv.tires + lv.nitro + lv.driver;
var lapBase = (lv) => ECON.LAP_BASE + Math.round(ECON.LAP_PER_LEVEL * sumLv(lv));
var leagueMult = (league) => 1 + ECON.LEAGUE_BONUS * (league || 0);
var leagueReq = (league) => 110 + 15 * (league || 0);
var upgradeCost = (key, lvl, disc = false) => {
  const u = ECON.UPGRADES[key];
  const c = Math.round(u.base * Math.pow(u.mult, lvl) / 10) * 10;
  return disc ? Math.round(c * (1 - ECON.DISCOUNT) / 10) * 10 : c;
};
var offlineLapSec = (lv) => Math.max(ECON.MIN_LAP_MS / 1e3, ECON.TRACK_LENGTH / (ECON.OFFLINE_SPEED_FACTOR * carStats(lv).maxSpeed));
var offlineLapReward = (u) => Math.round(lapBase(u.levels) * (1 + skinById(u.skin).bonus) * leagueMult(u.league));
var afkRate = (u) => Math.round(3600 / offlineLapSec(u.levels) * offlineLapReward(u));
function offlineLaps(u, now) {
  return Math.floor(Math.max(0, now - u.afkTs) / 1e3 / offlineLapSec(u.levels));
}
var afkPending = (u, now) => offlineLaps(u, now) * offlineLapReward(u);
function settleOffline(u, now) {
  const laps = offlineLaps(u, now);
  if (laps <= 0) return { laps: 0, earned: 0, chests: 0 };
  const earned = laps * offlineLapReward(u);
  earn(u, earned);
  u.laps += laps;
  const wk = weekInfo(now);
  if (u.week !== wk.key) {
    u.week = wk.key;
    u.weekLaps = 0;
  }
  u.weekLaps += Math.min(laps, Math.floor(Math.max(0, now - Math.max(u.afkTs, wk.start)) / 1e3 / offlineLapSec(u.levels)));
  const total = u.lapsToChest + laps, chests = Math.floor(total / ECON.GEM_CHEST_EVERY_LAPS);
  u.lapsToChest = total % ECON.GEM_CHEST_EVERY_LAPS;
  u.gemChests += chests;
  u.afkTs = now;
  u.lastAfk = earned;
  return { laps, earned, chests };
}
var buffOn = (u, k, now) => (u.buffs[k] || 0) > now;
var gemsPerAd = (u) => Math.round(ECON.GEM_PER_AD * (1 + ECON.GEM_LEAGUE_BONUS * (u.league || 0) + ECON.GEM_SKIN_FACTOR * skinById(u.skin).bonus));
function weekInfo(now) {
  const v = new Date(now + 7 * 36e5), dow = (v.getUTCDay() + 6) % 7;
  const start = Date.UTC(v.getUTCFullYear(), v.getUTCMonth(), v.getUTCDate() - dow) - 7 * 36e5;
  return { key: new Date(start + 7 * 36e5).toISOString().slice(0, 10), start, end: start + 7 * 864e5 };
}
function prizeShare(rank) {
  if (rank === 1) return 0.2;
  if (rank === 2) return 0.12;
  if (rank === 3) return 0.08;
  if (rank <= 10) return 0.03;
  if (rank <= 50) return 7e-3;
  if (rank <= 100) return 22e-4;
  return 0;
}
var skinById = (id) => ECON.SKINS.find((s) => s.id === id) || ECON.SKINS[0];
function earn(u, n) {
  u.coins += n;
  u.totalEarned += n;
  return n;
}
function addBuff(u, k, minutes, now) {
  u.buffs[k] = Math.min(now + ECON.BUFF_MAX_MIN * 6e4, Math.max(now, u.buffs[k] || 0) + minutes * 6e4);
}
function spinDay(u, now) {
  const d = dayKey(now);
  if (u.spin.day !== d) u.spin = { day: d, free: 0, ad: 0 };
}
function doSpin(u, now) {
  const P = ECON.SPIN_PRIZES, total = P.reduce((s, p2) => s + p2.w, 0);
  let r = Math.random() * total, i = 0;
  while (r >= P[i].w) {
    r -= P[i].w;
    i++;
  }
  const p = P[i];
  if (p.t === "coins") earn(u, p.v);
  else addBuff(u, p.k, p.v, now);
  return { prize: i, earned: p.t === "coins" ? p.v : 0 };
}
var ACTIONS = {
  me() {
    return { ok: true };
  },
  // client gọi mỗi khi xe hoàn thành 1 vòng
  lap(u, { overtakes, picked } = {}, now) {
    if (now - u.lastLap < ECON.MIN_LAP_MS) return fail("too_fast");
    const off = now - u.afkTs > 12e4 ? settleOffline(u, now) : null;
    u.lastLap = now;
    u.afkTs = now;
    const ov = clamp(Math.floor(Number(overtakes) || 0), 0, ECON.OVERTAKE_CAP);
    const mult = buffOn(u, "coin", now) ? 2 : 1;
    const reward = Math.round((lapBase(u.levels) + ov * ECON.OVERTAKE_COIN) * (1 + skinById(u.skin).bonus) * leagueMult(u.league) * mult);
    earn(u, reward);
    u.laps += 1;
    u.overtakes += ov;
    const wk = weekInfo(now).key;
    if (u.week !== wk) {
      u.week = wk;
      u.weekLaps = 0;
    }
    u.weekLaps += 1;
    let chest = 0;
    u.lapsToChest += 1;
    if (u.lapsToChest >= ECON.GEM_CHEST_EVERY_LAPS) {
      u.lapsToChest = 0;
      u.gemChests += 1;
      chest = 1;
    }
    const got = Math.max(0, Math.min(u.dropsPending, Math.floor(Number(picked) || 0)));
    if (got) u.gems = Math.round(u.gems + got);
    const drops = Math.min(u.dropBank, 1 + Math.floor(Math.random() * 2));
    u.dropBank -= drops;
    u.dropsPending = drops;
    return { ok: true, earned: reward, mult, chest, offline: off && off.laps ? off : null, picked: got, drops };
  },
  upgrade(u, { key } = {}) {
    const def = ECON.UPGRADES[key];
    if (!def) return fail("N\xE2ng c\u1EA5p kh\xF4ng t\u1ED3n t\u1EA1i");
    const lvl = u.levels[key];
    const cost = upgradeCost(key, lvl, !!u.discount[key]);
    if (u.coins < cost) return fail("Kh\xF4ng \u0111\u1EE7 xu");
    u.coins -= cost;
    u.levels[key] = lvl + 1;
    delete u.discount[key];
    return { ok: true, key, level: lvl + 1 };
  },
  promote(u) {
    if (u.league >= ECON.LEAGUES.length - 1) return fail("B\u1EA1n \u0111\xE3 \u1EDF gi\u1EA3i cao nh\u1EA5t");
    if (sumLv(u.levels) < leagueReq(u.league)) return fail(`C\u1EA7n t\u1ED5ng ${leagueReq(u.league)} c\u1EA5p n\xE2ng c\u1EA5p`);
    u.league += 1;
    u.levels = { engine: 0, tires: 0, nitro: 0, driver: 0 };
    u.coins = 0;
    u.discount = {};
    return { ok: true, league: u.league };
  },
  buySkin(u, { id } = {}) {
    const s = ECON.SKINS.find((x) => x.id === id);
    if (!s) return fail("Skin kh\xF4ng t\u1ED3n t\u1EA1i");
    if (u.skins.includes(id)) return fail("B\u1EA1n \u0111\xE3 c\xF3 skin n\xE0y");
    if (u.coins < s.price) return fail("Kh\xF4ng \u0111\u1EE7 xu");
    u.coins -= s.price;
    u.skins.push(id);
    u.skin = id;
    return { ok: true, id };
  },
  setSkin(u, { id } = {}) {
    if (!u.skins.includes(id)) return fail("B\u1EA1n ch\u01B0a s\u1EDF h\u1EEFu skin n\xE0y");
    u.skin = id;
    return { ok: true };
  },
  afkClaim(u, p, now) {
    const r = settleOffline(u, now);
    if (r.laps <= 0) return fail("Ch\u01B0a c\xF3 g\xEC \u0111\u1EC3 nh\u1EADn");
    return { ok: true, ...r };
  },
  daily(u, p, now) {
    const today2 = dayKey(now);
    if (u.daily.last === today2) return fail("H\xF4m nay b\u1EA1n \u0111\xE3 \u0111i\u1EC3m danh r\u1ED3i");
    u.daily.streak = u.daily.last === dayKey(now - 864e5) ? u.daily.streak % 7 + 1 : 1;
    u.daily.last = today2;
    const reward = ECON.DAILY_REWARDS[u.daily.streak - 1];
    earn(u, reward);
    u.lastDaily = reward;
    return { ok: true, earned: reward, streak: u.daily.streak };
  },
  spin(u, p, now) {
    spinDay(u, now);
    if (u.spin.free >= ECON.SPIN_FREE) return fail("\u0110\xE3 d\xF9ng l\u01B0\u1EE3t quay mi\u1EC5n ph\xED h\xF4m nay");
    u.spin.free += 1;
    return { ok: true, ...doSpin(u, now) };
  },
  // Gọi SAU khi người chơi xem xong quảng cáo thưởng
  ad(u, { type, key, __dropBudget } = {}, now) {
    const today2 = dayKey(now);
    if (u.ads.day !== today2) {
      u.ads.day = today2;
      u.ads.n = 0;
    }
    if (ECON.AD_DAILY_CAP && u.ads.n >= ECON.AD_DAILY_CAP) return fail("\u0110\xE3 h\u1EBFt l\u01B0\u1EE3t qu\u1EA3ng c\xE1o h\xF4m nay");
    if (now - u.ads.last < ECON.AD_MIN_GAP_MS) return fail("Ch\u1EDD v\xE0i gi\xE2y r\u1ED3i th\u1EED l\u1EA1i");
    let earned = 0;
    const extra = {};
    switch (type) {
      case "buff": {
        const b = ECON.BUFFS[key];
        if (!b) return fail("Buff kh\xF4ng h\u1EE3p l\u1EC7");
        if ((u.buffs[key] || 0) - now > (ECON.BUFF_MAX_MIN - b.minutes) * 6e4) return fail("Buff \u0111\xE3 \u0111\u1EA7y, quay l\u1EA1i sau");
        addBuff(u, key, b.minutes, now);
        break;
      }
      case "coins":
        if (now - (u.ads.coinTs || 0) < ECON.AD_COOLDOWN_MS) return fail("Ch\u01B0a h\u1EBFt th\u1EDDi gian ch\u1EDD");
        earned = ECON.AD_COIN_REWARD;
        u.ads.coinTs = now;
        break;
      case "chest":
        if (now - u.chestTs < ECON.CHEST_COOLDOWN_MS) return fail("R\u01B0\u01A1ng ch\u01B0a s\u1EB5n s\xE0ng");
        earned = ECON.CHEST_REWARD[0] + Math.floor(Math.random() * (ECON.CHEST_REWARD[1] - ECON.CHEST_REWARD[0] + 1));
        u.chestTs = now;
        break;
      case "afk2":
        if (!u.lastAfk) return fail("Kh\xF4ng c\xF3 ph\u1EA7n th\u01B0\u1EDFng AFK \u0111\u1EC3 nh\xE2n \u0111\xF4i");
        earned = u.lastAfk;
        u.lastAfk = 0;
        break;
      case "daily2":
        if (!u.lastDaily) return fail("Kh\xF4ng c\xF3 th\u01B0\u1EDFng \u0111i\u1EC3m danh \u0111\u1EC3 nh\xE2n \u0111\xF4i");
        earned = u.lastDaily;
        u.lastDaily = 0;
        break;
      case "afkSkip":
        if (now - u.afkSkipTs < ECON.AFK_SKIP_COOLDOWN_MS) return fail("Ch\u01B0a h\u1EBFt th\u1EDDi gian ch\u1EDD");
        earned = afkRate(u) * ECON.AFK_SKIP_HOURS;
        u.afkSkipTs = now;
        break;
      case "freeUp": {
        if (!ECON.UPGRADES[key]) return fail("N\xE2ng c\u1EA5p kh\xF4ng t\u1ED3n t\u1EA1i");
        if (u.freeUp.day !== today2) u.freeUp = { day: today2, n: {} };
        if ((u.freeUp.n[key] || 0) >= ECON.FREE_UP_PER_DAY) return fail("H\u1EBFt l\u01B0\u1EE3t n\xE2ng c\u1EA5p mi\u1EC5n ph\xED h\xF4m nay");
        u.freeUp.n[key] = (u.freeUp.n[key] || 0) + 1;
        u.levels[key] += 1;
        extra.level = u.levels[key];
        break;
      }
      case "gemChest": {
        if (u.gemChests <= 0) return fail("B\u1EA1n ch\u01B0a c\xF3 r\u01B0\u01A1ng kim c\u01B0\u01A1ng \u2014 \u0111ua th\xEAm \u0111\u1EC3 nh\u1EADn");
        u.gemChests -= 1;
        const g = gemsPerAd(u);
        u.gems = Math.round(u.gems + g);
        extra.gems = g;
        break;
      }
      case "spin":
        spinDay(u, now);
        if (u.spin.ad >= ECON.SPIN_AD_MAX) return fail("H\u1EBFt l\u01B0\u1EE3t quay h\xF4m nay");
        u.spin.ad += 1;
        Object.assign(extra, doSpin(u, now));
        break;
      default:
        return fail("Lo\u1EA1i qu\u1EA3ng c\xE1o kh\xF4ng h\u1EE3p l\u1EC7");
    }
    u.ads.n += 1;
    u.ads.last = now;
    if (type !== "gemChest") {
      const b = Number(__dropBudget) >= 0 && __dropBudget !== void 0 ? Number(__dropBudget) : ECON.DROP_PER_PROFIT_AD;
      u.dropBank += b;
      extra.dropAdded = b;
    }
    if (earned) earn(u, earned);
    return { ok: true, type, earned: earned || extra.earned || 0, ...extra };
  },
  // rate = số kim cương cho 1 TON (server truyền tỉ giá tự động vào __rate; client không ghi đè được)
  withdraw(u, { address, amount, __rate } = {}, now) {
    const rate = Number(__rate) || ECON.GEMS_PER_TON;
    amount = Math.floor(Number(amount) || 0);
    address = String(address || "").trim();
    if (!/^[A-Za-z0-9_\-:]{40,70}$/.test(address)) return fail("\u0110\u1ECBa ch\u1EC9 v\xED TON kh\xF4ng h\u1EE3p l\u1EC7");
    if (amount < ECON.MIN_WITHDRAW_GEMS) return fail(`T\u1ED1i thi\u1EC3u ${ECON.MIN_WITHDRAW_GEMS.toLocaleString("vi-VN")} kim c\u01B0\u01A1ng`);
    if (amount > u.gems) return fail("Kh\xF4ng \u0111\u1EE7 kim c\u01B0\u01A1ng");
    if (u.withdrawals.some((w2) => w2.status === "pending")) return fail("B\u1EA1n \u0111ang c\xF3 m\u1ED9t y\xEAu c\u1EA7u ch\u1EDD duy\u1EC7t");
    u.gems = Math.round(u.gems - amount);
    const w = { id: rid(), amount, ton: +(amount / rate).toFixed(4), rate, address, ts: now, status: "pending" };
    u.withdrawals.unshift(w);
    u.withdrawals = u.withdrawals.slice(0, 20);
    return { ok: true, withdrawal: w };
  }
};
function runAction(u, name, payload, now) {
  normalize(u);
  return ACTIONS[name](u, payload || {}, now);
}
function publicState(u, now) {
  normalize(u);
  spinDay(u, now);
  const today2 = dayKey(now);
  const streakAlive = u.daily.last === today2 || u.daily.last === dayKey(now - 864e5);
  const buffsLeft = Object.fromEntries(Object.keys(ECON.BUFFS).map((k) => [k, Math.max(0, (u.buffs[k] || 0) - now)]));
  return {
    id: u.id,
    name: u.name,
    coins: u.coins,
    gems: u.gems,
    gemChests: u.gemChests,
    gemsPerAd: gemsPerAd(u),
    lapsToChest: u.lapsToChest,
    dropBank: u.dropBank,
    weekLaps: u.week === weekInfo(now).key ? u.weekLaps : 0,
    weekEndsMs: weekInfo(now).end - now,
    levels: { ...u.levels },
    color: skinById(u.skin).body,
    power: power(u.levels),
    lapBase: lapBase(u.levels),
    skins: u.skins.slice(),
    skin: u.skin,
    skinBonus: skinById(u.skin).bonus,
    discount: { ...u.discount },
    buffsLeft,
    afkPending: afkPending(u, now),
    afkRate: afkRate(u),
    offlineLaps: offlineLaps(u, now),
    offlineChests: Math.floor((u.lapsToChest + offlineLaps(u, now)) / ECON.GEM_CHEST_EVERY_LAPS),
    freeUpLeft: Object.fromEntries(Object.keys(ECON.UPGRADES).map((k) => [k, ECON.FREE_UP_PER_DAY - (u.freeUp.day === today2 ? u.freeUp.n[k] || 0 : 0)])),
    league: u.league,
    leagueMult: leagueMult(u.league),
    leagueReq: leagueReq(u.league),
    totalLv: sumLv(u.levels),
    lastAfk: u.lastAfk || 0,
    lastDaily: u.lastDaily || 0,
    afkSkipInMs: Math.max(0, u.afkSkipTs + ECON.AFK_SKIP_COOLDOWN_MS - now),
    daily: { claimedToday: u.daily.last === today2, streak: streakAlive ? u.daily.streak : 0 },
    spin: { freeLeft: ECON.SPIN_FREE - u.spin.free, adLeft: ECON.SPIN_AD_MAX - u.spin.ad },
    adsToday: u.ads.day === today2 ? u.ads.n : 0,
    coinAdInMs: Math.max(0, (u.ads.coinTs || 0) + ECON.AD_COOLDOWN_MS - now),
    chestInMs: Math.max(0, u.chestTs + ECON.CHEST_COOLDOWN_MS - now),
    laps: u.laps,
    overtakes: u.overtakes,
    totalEarned: u.totalEarned,
    refCount: u.refCount,
    refEarn: u.refEarn,
    withdrawals: u.withdrawals.slice(0, 10)
  };
}

// src/worker.js
var today = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
var dayOf = (i) => new Date(Date.now() + 7 * 36e5 - i * 864e5).toISOString().slice(0, 10);
var ALLOWED = /* @__PURE__ */ new Set(["me", "leaderboard", "lap", "upgrade", "buySkin", "setSkin", "promote", "afkClaim", "daily", "ad", "spin", "withdraw"]);
var worker_default = {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const cors = {
      "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*",
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, X-Init-Data"
    };
    const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json", ...cors } });
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    try {
      if (url.pathname === "/health") return json({ ok: true });
      if (url.pathname === "/config.js") {
        const c = { ADSGRAM_BLOCK_ID: env.ADSGRAM_BLOCK_ID || "", ADSGRAM_INTER_BLOCK_ID: env.ADSGRAM_INTER_BLOCK_ID || "", BOT_USERNAME: env.BOT_USERNAME || "", APP_SHORT_NAME: env.APP_SHORT_NAME || "", CHANNEL_URL: env.CHANNEL_URL || "" };
        return new Response(`window.GAME_CONFIG = Object.assign(window.GAME_CONFIG || {}, ${JSON.stringify(c)});`, { headers: { "Content-Type": "application/javascript", "Cache-Control": "no-cache", ...cors } });
      }
      if (url.pathname === "/adsgram") {
        if (!env.ADSGRAM_KEY || url.searchParams.get("key") !== env.ADSGRAM_KEY) return json({ ok: false }, 403);
        const uid = (url.searchParams.get("userid") || "").replace(/\D/g, "");
        if (!uid) return json({ ok: false }, 400);
        const u2 = await env.DB.get("u:" + uid, "json");
        if (u2) {
          u2.adCredits = Math.min((u2.adCredits || 0) + 1, 3);
          await putUser(env, u2);
        }
        return json({ ok: true });
      }
      if (url.pathname === "/tg" && req.method === "POST") {
        if (!env.BOT_TOKEN || req.headers.get("X-Telegram-Bot-Api-Secret-Token") !== await hookSecret(env.BOT_TOKEN)) return new Response("no", { status: 403 });
        const up = await req.json().catch(() => ({}));
        await onUpdate(env, up).catch(() => {
        });
        return new Response("ok");
      }
      if (url.pathname.startsWith("/admin")) {
        if (!env.ADMIN_KEY || url.searchParams.get("key") !== env.ADMIN_KEY) return new Response("Sai kho\xE1 qu\u1EA3n tr\u1ECB.", { status: 403, headers: { "Content-Type": "text/plain; charset=utf-8" } });
        if (url.pathname === "/admin/setup-bot") {
          if (!env.BOT_TOKEN) return json({ ok: false, message: "Ch\u01B0a c\xF3 BOT_TOKEN." });
          const hook = await tgApi(env, "setWebhook", { url: url.origin + "/tg", secret_token: await hookSecret(env.BOT_TOKEN), allowed_updates: ["message"], drop_pending_updates: true });
          const cmds = await tgApi(env, "setMyCommands", { commands: [{ command: "start", description: "M\u1EDF Voxel Racer" }] });
          return json({ ok: hook.ok && cmds.ok, webhook: hook, commands: cmds });
        }
        if (url.pathname === "/admin/rate") return json(await rateReport(env));
        if (url.pathname === "/admin/withdrawals") {
          const items = [];
          for (const k of await listAll(env, "w:")) if (url.searchParams.get("all") || k.metadata && k.metadata.st === "pending") items.push({ id: k.name, ...await env.DB.get(k.name, "json") });
          return json({ ok: true, items });
        }
        if (url.pathname === "/admin/mark") {
          const r = await markWithdrawal(env, url.searchParams.get("id"), url.searchParams.get("status") || "paid", url.searchParams.get("tx"));
          return json(r);
        }
        if (url.pathname === "/admin/settle") {
          await settleWeeks(env);
          return json({ ok: true });
        }
        return json({ ok: false }, 404);
      }
      const m = url.pathname.match(/^\/api\/action\/(\w+)$/);
      if (!m || req.method !== "POST") return json({ ok: false }, 404);
      const name = m[1];
      if (!ALLOWED.has(name)) return json({ error: "not found" }, 404);
      const tg = await verifyInitData(req.headers.get("X-Init-Data") || "", env.BOT_TOKEN);
      if (!tg) return json({ error: "Phi\xEAn Telegram kh\xF4ng h\u1EE3p l\u1EC7, h\xE3y m\u1EDF l\u1EA1i game" }, 401);
      const u = await getOrCreateUser(env, tg);
      const now = Date.now();
      const rate = await gemsPerTon(env);
      const stateOf = () => ({ ...publicState(u, now), gemsPerTon: rate });
      if (name === "ad" && (env.REQUIRE_AD_CALLBACK || "1") === "1" && !(u.adCredits > 0)) {
        return json({ state: stateOf(), result: { ok: false, error: "no_ad_credit" } });
      }
      const body = { ...await req.json().catch(() => ({})) };
      delete body.__rate;
      delete body.__dropBudget;
      if (name === "withdraw") body.__rate = rate;
      if (name === "ad") {
        const c = await cfg(env);
        body.__dropBudget = Math.max(0, Math.round(ECON.DROP_SHARE_OF_PROFIT_AD * c.ecpm / 1e3 / c.ton * rate));
      }
      const result = name === "leaderboard" ? await leaderboard(env, u, now) : runAction(u, name, body, now);
      const tasks = [];
      if (result.ok && name === "ad" && (env.REQUIRE_AD_CALLBACK || "1") === "1") u.adCredits -= 1;
      let refGem = 0;
      if (result.ok && u.referrer && ((result.earned || 0) > 0 || (result.gems || 0) > 0)) {
        const r = await env.DB.get("u:" + u.referrer, "json");
        if (r) {
          const c = Math.floor((result.earned || 0) * ECON.REF_PERCENT);
          if (c > 0) {
            r.coins += c;
            r.refEarn = (r.refEarn || 0) + c;
          }
          refGem = result.gems > 0 ? Math.round(result.gems * ECON.REF_GEM_PERCENT) : 0;
          if (refGem > 0) {
            r.gems = (r.gems || 0) + refGem;
            r.refGems = (r.refGems || 0) + refGem;
          }
          if (c > 0 || refGem > 0) tasks.push(putUser(env, r));
        }
      }
      if (result.ok && name === "ad") tasks.push(addStats(env, { ads: 1, gems: (result.gems || 0) + refGem }));
      if (result.ok && name === "lap" && result.picked) tasks.push(addStats(env, { drops: result.picked }));
      if (result.ok && name === "withdraw") {
        const w = result.withdrawal, id = "w:" + w.id;
        tasks.push(putW(env, id, { ...w, uid: u.id, name: u.name, laps: u.laps }));
        const c = await cfg(env);
        if (env.ADMIN_ID) tasks.push(tgApi(env, "sendMessage", { chat_id: env.ADMIN_ID, text: `\u{1F4B8} Y\xEAu c\u1EA7u r\xFAt m\u1EDBi
User: ${u.name} (${u.id})
Kim c\u01B0\u01A1ng: ${w.amount} \u2192 ${w.ton} TON (\u2248 $${(w.ton * c.ton).toFixed(2)})
V\xED: ${w.address}
T\u1ED5ng s\u1ED1 v\xF2ng: ${u.laps}

/paid ${w.id}
/reject ${w.id}` }));
      }
      if (name !== "leaderboard" && (name !== "me" || u._dirty)) tasks.push(putUser(env, u));
      if (tasks.length) ctx.waitUntil(Promise.all(tasks));
      return json({ state: stateOf(), result });
    } catch (e) {
      return json({ error: "L\u1ED7i m\xE1y ch\u1EE7" }, 500);
    }
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(settleWeeks(env));
  }
};
async function getOrCreateUser(env, tg) {
  const id = String(tg.user.id);
  const name = [tg.user.first_name, tg.user.last_name].filter(Boolean).join(" ") || tg.user.username || "Tay \u0111ua";
  let u = await env.DB.get("u:" + id, "json");
  if (!u) {
    u = newUser(id, name, Date.now());
    u._dirty = true;
    const sp = tg.start_param || await env.DB.get("pr:" + id) || "";
    const mm = /^ref_(\d+)$/.exec(sp);
    if (mm && mm[1] !== id) {
      const r = await env.DB.get("u:" + mm[1], "json");
      if (r) {
        u.referrer = mm[1];
        u.coins += ECON.NEW_USER_REF_BONUS;
        r.refCount = (r.refCount || 0) + 1;
        r.coins += ECON.REF_JOIN_BONUS;
        r.refEarn = (r.refEarn || 0) + ECON.REF_JOIN_BONUS;
        await putUser(env, r);
        if (env.BOT_TOKEN) await tgApi(env, "sendMessage", { chat_id: r.id, text: `\u{1F389} ${name} \u0111\xE3 tham gia qua link c\u1EE7a b\u1EA1n! +${ECON.REF_JOIN_BONUS} xu` });
      }
    }
  } else if (u.name !== name) {
    u.name = name;
    u._dirty = true;
  }
  return u;
}
async function putUser(env, u) {
  delete u._dirty;
  const s = JSON.stringify(u);
  await env.DB.put("u:" + u.id, s, { metadata: { n: String(u.name || "").slice(0, 30), wk: u.week || "", wl: u.weekLaps || 0, g: u.gems || 0, l: u.laps || 0 } });
}
async function putW(env, id, w) {
  await env.DB.put(id, JSON.stringify(w), { metadata: { st: w.status, g: w.amount, t: w.ton } });
}
async function listAll(env, prefix) {
  const out = [];
  let cursor;
  do {
    const r = await env.DB.list({ prefix, cursor });
    out.push(...r.keys);
    cursor = r.list_complete ? null : r.cursor;
  } while (cursor);
  return out;
}
async function cfg(env) {
  const c = await env.DB.get("cfg", "json") || {};
  return { ecpm: Number(c.ecpm ?? env.ECPM_USD) || 2, ton: Number(c.ton ?? env.TON_USD) || 3 };
}
async function addStats(env, d) {
  const k = "s:" + today(), s = await env.DB.get(k, "json") || { ads: 0, gems: 0, drops: 0 };
  s.ads += d.ads || 0;
  s.gems += d.gems || 0;
  s.drops = (s.drops || 0) + (d.drops || 0);
  await env.DB.put(k, JSON.stringify(s), { expirationTtl: 90 * 86400 });
}
async function last7(env) {
  let ads = 0, gems = 0, drops = 0;
  const days = await Promise.all([0, 1, 2, 3, 4, 5, 6].map((i) => env.DB.get("s:" + dayOf(i), "json")));
  for (const s of days) if (s) {
    ads += s.ads;
    gems += s.gems;
    drops += s.drops || 0;
  }
  return { ads, gems, drops };
}
async function gemsPerTon(env) {
  const cached = await env.DB.get("rate", "json");
  if (cached && Date.now() - cached.at < 10 * 6e4) return cached.v;
  const { ads, gems } = await last7(env), { ecpm, ton } = await cfg(env);
  const g = ads >= 200 ? gems / ads : 12;
  const v = Math.max(1e3, Math.round(g * ton / (ECON.USER_SHARE_CHEST * (ecpm / 1e3)) / 100) * 100);
  await env.DB.put("rate", JSON.stringify({ at: Date.now(), v }));
  return v;
}
async function adsInWeek(env, weekKey) {
  const start = Date.parse(weekKey + "T00:00:00+07:00");
  const days = await Promise.all([0, 1, 2, 3, 4, 5, 6].map((i) => env.DB.get("s:" + new Date(start + 7 * 36e5 + i * 864e5).toISOString().slice(0, 10), "json")));
  return days.reduce((n, s) => n + (s ? s.ads : 0), 0);
}
async function weeklyPool(env, weekKey) {
  if (env.WEEKLY_POOL_GEMS) return Number(env.WEEKLY_POOL_GEMS) || 0;
  const { ecpm, ton } = await cfg(env);
  return Math.floor(await adsInWeek(env, weekKey) * ecpm / 1e3 * ECON.USER_SHARE_POOL / ton * await gemsPerTon(env));
}
async function rateReport(env) {
  const { ads, gems, drops } = await last7(env), { ecpm, ton } = await cfg(env), rate = await gemsPerTon(env);
  const rev = ads * ecpm / 1e3, paid = gems / rate * ton;
  return { ads7: ads, gems7: gems, avgGemsPerAd: ads ? +(gems / ads).toFixed(2) : 0, ecpm, ton, gemsPerTon: rate, revenueUsd: +rev.toFixed(2), chestPaidUsd: +paid.toFixed(2), chestSharePct: rev ? +(paid / rev * 100).toFixed(1) : 0, dropsGems7: drops, dropsUsd: +(drops / rate * ton).toFixed(2), weeklyPoolGems: await weeklyPool(env, weekInfo(Date.now()).key) };
}
async function ranking(env, weekKey) {
  return (await listAll(env, "u:")).filter((k) => k.metadata && k.metadata.wk === weekKey && k.metadata.wl > 0).map((k) => ({ id: k.name.slice(2), name: k.metadata.n, laps: k.metadata.wl })).sort((a, b) => b.laps - a.laps);
}
async function leaderboard(env, u, now) {
  const w = weekInfo(now);
  let lb = await env.DB.get("lb:" + w.key, "json");
  if (!lb || now - lb.at > 6e4) {
    lb = { at: now, list: (await ranking(env, w.key)).slice(0, 100) };
    await env.DB.put("lb:" + w.key, JSON.stringify(lb), { expirationTtl: 14 * 86400 });
  }
  const myLaps = u.week === w.key ? u.weekLaps : 0;
  const idx = lb.list.findIndex((x) => x.id === u.id);
  return {
    ok: true,
    week: w.key,
    endsMs: w.end - now,
    pool: await weeklyPool(env, w.key),
    poolNote: env.WEEKLY_POOL_GEMS ? "" : "Qu\u1EF9 t\u0103ng theo s\u1ED1 qu\u1EA3ng c\xE1o m\u1ECDi ng\u01B0\u1EDDi xem trong tu\u1EA7n",
    top: lb.list.map((x, i) => ({ rank: i + 1, name: x.name, laps: x.id === u.id ? myLaps : x.laps, me: x.id === u.id })),
    me: { rank: idx >= 0 ? idx + 1 : 0, laps: myLaps }
  };
}
async function settleWeeks(env) {
  const prevKey = weekInfo(weekInfo(Date.now()).start - 1e3).key;
  if (await env.DB.get("wp:" + prevKey)) return;
  await env.DB.put("wp:" + prevKey, "running");
  const pool = await weeklyPool(env, prevKey), list = (await ranking(env, prevKey)).slice(0, 100);
  let total = 0;
  for (let i = 0; i < list.length; i++) {
    const prize = Math.floor(pool * prizeShare(i + 1));
    if (!prize) continue;
    const u = await env.DB.get("u:" + list[i].id, "json");
    if (!u) continue;
    u.gems = Math.round((u.gems || 0) + prize);
    total += prize;
    await putUser(env, u);
    if (env.BOT_TOKEN) await tgApi(env, "sendMessage", { chat_id: u.id, text: `\u{1F3C6} BXH tu\u1EA7n ${prevKey}: b\u1EA1n h\u1EA1ng ${i + 1} v\u1EDBi ${list[i].laps} v\xF2ng, nh\u1EADn ${prize.toLocaleString("vi-VN")} \u{1F48E}!` });
  }
  await env.DB.put("wp:" + prevKey, JSON.stringify({ at: Date.now(), pool, winners: list.length, total }));
  if (env.ADMIN_ID && list.length) await tgApi(env, "sendMessage", { chat_id: env.ADMIN_ID, text: `\u{1F3C6} \u0110\xE3 tr\u1EA3 th\u01B0\u1EDFng tu\u1EA7n ${prevKey}: ${list.length} ng\u01B0\u1EDDi, t\u1ED5ng ${total.toLocaleString("vi-VN")} \u{1F48E}` });
}
async function markWithdrawal(env, wid, status, tx) {
  if (status !== "paid" && status !== "rejected") return { ok: false, message: "status?" };
  const id = String(wid || "").startsWith("w:") ? wid : "w:" + wid;
  const w = await env.DB.get(id, "json");
  if (!w) return { ok: false, message: "Kh\xF4ng t\xECm th\u1EA5y l\u1EC7nh." };
  if (w.status !== "pending") return { ok: false, message: "L\u1EC7nh n\xE0y \u0111\xE3 x\u1EED l\xFD r\u1ED3i." };
  const u = await env.DB.get("u:" + w.uid, "json");
  if (u) {
    if (status === "rejected") u.gems = (u.gems || 0) + w.amount;
    const x = (u.withdrawals || []).find((y) => y.id === w.id);
    if (x) x.status = status;
    await putUser(env, u);
  }
  w.status = status;
  w.doneAt = Date.now();
  if (tx) w.tx = String(tx).slice(0, 200);
  await putW(env, id, w);
  if (env.BOT_TOKEN) await tgApi(env, "sendMessage", { chat_id: w.uid, text: status === "paid" ? `\u2705 \u0110\xE3 thanh to\xE1n ${w.ton} TON (${w.amount} kim c\u01B0\u01A1ng).` : `\u274C Y\xEAu c\u1EA7u r\xFAt ${w.amount} kim c\u01B0\u01A1ng b\u1ECB t\u1EEB ch\u1ED1i, kim c\u01B0\u01A1ng \u0111\xE3 \u0111\u01B0\u1EE3c ho\xE0n l\u1EA1i.` });
  return { ok: true, item: w };
}
async function hookSecret(token) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("racer-hook:" + token));
  return [...new Uint8Array(h)].slice(0, 24).map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function tgApi(env, method, body) {
  const r = await fetch("https://api.telegram.org/bot" + env.BOT_TOKEN + "/" + method, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return r.json().catch(() => ({ ok: false }));
}
var esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
function playKb(env, uid) {
  const link = env.GAME_LINK || (env.BOT_USERNAME ? `https://t.me/${env.BOT_USERNAME}${env.APP_SHORT_NAME ? "/" + env.APP_SHORT_NAME : ""}` : "");
  const join = link.includes("?") ? "&" : "?";
  return { inline_keyboard: [
    [{ text: "\u{1F3C1} Ch\u01A1i ngay", url: link }],
    [{ text: "\u{1F465} M\u1EDDi b\u1EA1n b\xE8", url: "https://t.me/share/url?url=" + encodeURIComponent(link + join + "startapp=ref_" + uid) + "&text=" + encodeURIComponent("\u{1F3CE}\uFE0F Xe t\u1EF1 \u0111ua kh\xF4ng ng\u1EEBng, nh\u1EB7t kim c\u01B0\u01A1ng \u0111\u1ED5i TON. V\xE0o ch\u01A1i c\xF9ng m\xECnh!") }]
  ] };
}
async function onUpdate(env, up) {
  const m = up.message;
  if (!m || !m.chat || m.chat.type !== "private") return;
  const id = String(m.chat.id), name = m.from && m.from.first_name || "", text = (m.text || "").trim();
  const isAdmin = env.ADMIN_ID && id === String(env.ADMIN_ID);
  const reply = (t) => tgApi(env, "sendMessage", { chat_id: id, text: t });
  const [cmd, arg] = text.split(/\s+/);
  if (isAdmin && cmd === "/rate") {
    const r = await rateReport(env);
    return reply(`\u{1F4CA} 7 ng\xE0y: ${r.ads7} QC th\u01B0\u1EDFng, ph\xE1t ${r.gems7} \u{1F48E} (TB ${r.avgGemsPerAd}/QC)
eCPM $${r.ecpm} \xB7 TON $${r.ton}
T\u1EC9 gi\xE1: ${r.gemsPerTon} \u{1F48E} = 1 TON
Doanh thu \u01B0\u1EDBc t\xEDnh: $${r.revenueUsd}
Tr\u1EA3 qua r\u01B0\u01A1ng: $${r.chestPaidUsd} (${r.chestSharePct}%) + qu\u1EF9 BXH 10%
Kim c\u01B0\u01A1ng r\u01A1i \u0111\xE3 nh\u1EB7t: ${r.dropsGems7} \u{1F48E} \u2248 $${r.dropsUsd}
Qu\u1EF9 BXH tu\u1EA7n n\xE0y: ${r.weeklyPoolGems} \u{1F48E}`);
  }
  if (isAdmin && (cmd === "/setecpm" || cmd === "/setton")) {
    const v = Number(arg);
    if (!(v > 0)) return reply(cmd === "/setecpm" ? "D\xF9ng: /setecpm 2.5 (USD / 1000 QC th\u01B0\u1EDFng, xem trong AdsGram)" : "D\xF9ng: /setton 3.2 (gi\xE1 1 TON b\u1EB1ng USD)");
    const c = await env.DB.get("cfg", "json") || {};
    c[cmd === "/setecpm" ? "ecpm" : "ton"] = v;
    await env.DB.put("cfg", JSON.stringify(c));
    await env.DB.delete("rate");
    return reply(`\u0110\xE3 l\u01B0u. T\u1EC9 gi\xE1 m\u1EDBi: ${await gemsPerTon(env)} \u{1F48E} = 1 TON`);
  }
  if (isAdmin && (cmd === "/paid" || cmd === "/reject")) {
    const r = await markWithdrawal(env, arg, cmd === "/paid" ? "paid" : "rejected");
    return reply(r.ok ? "\u0110\xE3 c\u1EADp nh\u1EADt: " + r.item.status : r.message);
  }
  if (isAdmin && cmd === "/pending") {
    const items = [];
    for (const k of await listAll(env, "w:")) if (k.metadata && k.metadata.st === "pending") items.push(await env.DB.get(k.name, "json"));
    return reply(items.length ? items.map((w) => `${w.id}: ${w.name} \xB7 ${w.amount}\u{1F48E} \u2192 ${w.ton} TON \xB7 ${w.address}`).join("\n\n") : "Kh\xF4ng c\xF3 l\u1EC7nh r\xFAt \u0111ang ch\u1EDD.");
  }
  if (/^ref_\d+$/.test(arg || "") && !await env.DB.get("u:" + id)) await env.DB.put("pr:" + id, arg, { expirationTtl: 30 * 86400 });
  const cap = `\u{1F3CE}\uFE0F <b>Ch\xE0o ${esc(name || "b\u1EA1n")}! Ch\xE0o m\u1EEBng t\u1EDBi Voxel Racer</b>

Xe c\u1EE7a b\u1EA1n <b>t\u1EF1 \u0111ua kh\xF4ng ng\u1EEBng</b>, m\u1ED7i v\xF2ng ki\u1EBFm <b>xu</b> v\xE0 r\u01A1i <b>r\u01B0\u01A1ng kim c\u01B0\u01A1ng \u{1F48E}</b>.

\u2728 <b>C\xE1ch ch\u01A1i</b>
\u2022 Kh\xF4ng c\u1EA7n \u0111i\u1EC1u khi\u1EC3n, t\u1EAFt game xe v\u1EABn ch\u1EA1y
\u2022 M\u1EDF r\u01B0\u01A1ng \u0111\u1EC3 nh\u1EADn kim c\u01B0\u01A1ng
\u2022 Ch\u1EA1m tr\xE1i/ph\u1EA3i \u0111\u1EC3 l\xE1i nh\u1EB7t kim c\u01B0\u01A1ng tr\xEAn \u0111\u01B0\u1EDDng
\u2022 N\xE2ng c\u1EA5p xe, mua si\xEAu xe, leo BXH tu\u1EA7n chia qu\u1EF9 kim c\u01B0\u01A1ng
\u2022 M\u1EDDi b\u1EA1n b\xE8 nh\u1EADn 10% hoa h\u1ED3ng

\u{1F48E} Kim c\u01B0\u01A1ng r\xFAt v\u1EC1 v\xED TON ngay trong game.`;
  await tgApi(env, "sendMessage", { chat_id: id, text: cap, parse_mode: "HTML", reply_markup: playKb(env, id) });
}
var TG_PUBKEY = "e7bf03a2fa4602af4580703d88dda5bb59f32ed8b02a56c187fe7d34caed242d";
var hex2u8 = (h) => new Uint8Array(h.match(/../g).map((x) => parseInt(x, 16)));
var b64u2u8 = (s) => {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
};
async function verifyInitData(initData, botToken) {
  if (!initData) return null;
  const p = new URLSearchParams(initData);
  const hash = p.get("hash"), signature = p.get("signature"), enc = new TextEncoder();
  let ok = false;
  if (signature && botToken) {
    try {
      const q = new URLSearchParams(initData);
      q.delete("hash");
      q.delete("signature");
      const check = botToken.split(":")[0] + ":WebAppData\n" + [...q.entries()].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([k, v]) => k + "=" + v).join("\n");
      const key = await crypto.subtle.importKey("raw", hex2u8(TG_PUBKEY), { name: "Ed25519" }, false, ["verify"]);
      ok = await crypto.subtle.verify({ name: "Ed25519" }, key, b64u2u8(signature), enc.encode(check));
    } catch (e) {
      ok = false;
    }
  }
  if (!ok && botToken && hash) {
    const q = new URLSearchParams(initData);
    q.delete("hash");
    const check = [...q.entries()].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([k, v]) => k + "=" + v).join("\n");
    const k1 = await crypto.subtle.importKey("raw", enc.encode("WebAppData"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const secret = await crypto.subtle.sign("HMAC", k1, enc.encode(botToken));
    const k2 = await crypto.subtle.importKey("raw", secret, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const sig = [...new Uint8Array(await crypto.subtle.sign("HMAC", k2, enc.encode(check)))].map((b) => b.toString(16).padStart(2, "0")).join("");
    ok = sig === hash;
  }
  if (!ok) return null;
  const auth = Number(p.get("auth_date"));
  if (!auth || Date.now() / 1e3 - auth > 86400) return null;
  let user;
  try {
    user = JSON.parse(p.get("user") || "null");
  } catch {
    return null;
  }
  if (!user || !user.id) return null;
  return { user, start_param: p.get("start_param") || "" };
}
export {
  worker_default as default
};
