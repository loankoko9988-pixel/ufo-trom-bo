// Giao diện game, kết nối server/Telegram, quảng cáo AdsGram, luồng đua.
import { ECON, newUser, runAction, publicState, upgradeCost, buffedStats, skinById, weekInfo, prizeShare } from './economy.js';
import { createGame } from './game.js';

const CFG = window.GAME_CONFIG || {};
const tg = window.Telegram && window.Telegram.WebApp;
const IN_TG = !!(tg && tg.initData);
const $ = (id) => document.getElementById(id);
const fmt = (n) => Math.floor(n).toLocaleString('vi-VN');
const short = (n) => {
  const f = (v, d) => (+v.toFixed(d)).toString().replace('.', ',');
  if (n >= 1e9) return f(n / 1e9, n >= 1e11 ? 0 : 1) + 'B';
  if (n >= 1e6) return f(n / 1e6, n >= 1e8 ? 0 : n >= 1e7 ? 1 : 2) + 'M';
  if (n >= 1e5) return f(n / 1e3, 0) + 'K';
  return fmt(n);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const mmss = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const hms = (ms) => { const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600); return h ? `${h}g${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}` : mmss(ms); };
const timeStr = (t) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${(t % 60).toFixed(2).padStart(5, '0')}`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const haptic = (k = 'light') => { try { tg && tg.HapticFeedback.impactOccurred(k); } catch (e) { /* ignore */ } };

// ---------------- Bộ icon SVG ----------------
const SV = (body) => `<svg class="ic" viewBox="0 0 32 32" aria-hidden="true">${body}</svg>`;
const ICONS = {
  coin: SV('<circle cx="16" cy="17" r="13" fill="#d88a00"/><circle cx="16" cy="15" r="13" fill="#ffd23f"/><circle cx="16" cy="15" r="9" fill="#ffbf1f" stroke="#e59a00" stroke-width="2"/><path d="M16 9.5l1.7 3.4 3.7.5-2.7 2.6.7 3.7-3.4-1.8-3.4 1.8.7-3.7-2.7-2.6 3.7-.5z" fill="#fff6c4"/>'),
  fuel: SV('<rect x="5" y="8" width="21" height="22" rx="4" fill="#a3121f"/><rect x="5" y="6" width="21" height="22" rx="4" fill="#ff4757"/><path d="M9 6V3h8l3 3" fill="none" stroke="#a3121f" stroke-width="3" stroke-linejoin="round"/><path d="M10.5 12.5l10 10M20.5 12.5l-10 10" stroke="#ffd0d5" stroke-width="3" stroke-linecap="round"/><rect x="24" y="10" width="4" height="7" rx="1.5" fill="#666"/>'),
  flag: SV('<rect x="5" y="3" width="3" height="27" rx="1.5" fill="#8a94a6"/><path d="M8 4h19v15H8z" fill="#fff"/><path d="M8 4h4.75v3.75H8zM17.5 4h4.75v3.75H17.5zM12.75 7.75h4.75v3.75h-4.75zM22.25 7.75H27v3.75h-4.75zM8 11.5h4.75v3.75H8zM17.5 11.5h4.75v3.75H17.5zM12.75 15.25h4.75V19h-4.75zM22.25 15.25H27V19h-4.75z" fill="#1d2438"/>'),
  wrench: SV('<path d="M25.5 4.5a7 7 0 0 0-8.7 9L5.3 25a2.8 2.8 0 0 0 4 4l11.5-11.5a7 7 0 0 0 9-8.7l-4.3 4.3-3.8-1-1-3.8z" fill="#c9d3e3" stroke="#56627a" stroke-width="1.5" stroke-linejoin="round"/>'),
  gift: SV('<rect x="4" y="12" width="24" height="17" rx="3" fill="#e0158a"/><rect x="3" y="9" width="26" height="6" rx="2" fill="#ff3fa6"/><rect x="14" y="9" width="4" height="20" fill="#ffd23f"/><path d="M16 9c-2-5-8-6-8-2 0 2 4 2 8 2zM16 9c2-5 8-6 8-2 0 2-4 2-8 2z" fill="#ffd23f" stroke="#e59a00" stroke-width="1.2"/>'),
  users: SV('<circle cx="11" cy="11" r="5" fill="#ffd23f"/><path d="M2 27c0-6 4-9 9-9s9 3 9 9z" fill="#3fb6ff"/><circle cx="22" cy="10" r="4.2" fill="#ffbf9a"/><path d="M15 25.5c.5-5 3.5-7.5 7-7.5 4 0 8 2.5 8 8z" fill="#ff3fa6"/>'),
  gem: SV('<path d="M9 5h14l6 8-13 15L3 13z" fill="#3fd6ff"/><path d="M3 13h26L16 28z" fill="#1aa3d6"/><path d="M9 5l3 8h8l3-8M12 13l4 15 4-15" fill="none" stroke="#bff3ff" stroke-width="1.4" stroke-linejoin="round"/>'),
  tv: SV('<path d="M11 3l5 4 5-4" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/><rect x="3" y="7" width="26" height="20" rx="5" fill="#fff"/><rect x="5.5" y="9.5" width="21" height="15" rx="3" fill="#6c3cf0"/><path d="M13.5 13v8l7-4z" fill="#fff"/>'),
  bolt: SV('<path d="M19 2L6 18h8.5L12 30l14-17h-8.5z" fill="#ffd23f" stroke="#b86e00" stroke-width="1.6" stroke-linejoin="round"/>'),
  star: SV('<path d="M16 2.5l4.1 8.3 9.2 1.3-6.7 6.5 1.6 9.2L16 23.5l-8.2 4.3 1.6-9.2-6.7-6.5 9.2-1.3z" fill="#ffd23f" stroke="#b86e00" stroke-width="1.6" stroke-linejoin="round"/>'),
  starOff: SV('<path d="M16 2.5l4.1 8.3 9.2 1.3-6.7 6.5 1.6 9.2L16 23.5l-8.2 4.3 1.6-9.2-6.7-6.5 9.2-1.3z" fill="#1c2f55" stroke="#0e1a33" stroke-width="1.6" stroke-linejoin="round"/>'),
  trophy: SV('<path d="M9 4h14v7a7 7 0 0 1-14 0z" fill="#ffd23f" stroke="#b86e00" stroke-width="1.5"/><path d="M9 7H4c0 5 3 7 5.5 7M23 7h5c0 5-3 7-5.5 7" fill="none" stroke="#b86e00" stroke-width="2.2"/><rect x="14" y="17" width="4" height="6" fill="#e59a00"/><rect x="9" y="23" width="14" height="5" rx="1.5" fill="#8a5a00"/>'),
  clock: SV('<circle cx="16" cy="17" r="12" fill="#2a6fe0"/><circle cx="16" cy="16" r="12" fill="#3fb6ff"/><circle cx="16" cy="16" r="9" fill="#fff"/><path d="M16 10v6l4 3" stroke="#2a3a5a" stroke-width="2.6" stroke-linecap="round" fill="none"/><path d="M26 4l3 3M6 4L3 7" stroke="#2a6fe0" stroke-width="3" stroke-linecap="round"/>'),
  lock: SV('<path d="M10 14v-4a6 6 0 0 1 12 0v4" fill="none" stroke="#c9d3e3" stroke-width="3"/><rect x="6" y="13" width="20" height="16" rx="4" fill="#ffd23f" stroke="#b86e00" stroke-width="1.5"/><circle cx="16" cy="20" r="2.4" fill="#8a5a00"/>'),
  wheel: SV('<circle cx="16" cy="16" r="14" fill="#ff3fa6"/><path d="M16 16L16 2A14 14 0 0 1 28.1 9zM16 16L28.1 23A14 14 0 0 1 16 30zM16 16L3.9 23A14 14 0 0 1 3.9 9z" fill="#ffd23f"/><circle cx="16" cy="16" r="4" fill="#fff" stroke="#b86e00" stroke-width="1.5"/>'),
  chest: SV('<rect x="3" y="14" width="26" height="15" rx="3" fill="#a8641c"/><path d="M3 15a13 9 0 0 1 26 0z" fill="#d9892c"/><rect x="3" y="14" width="26" height="3" fill="#ffd23f"/><rect x="13" y="12" width="6" height="8" rx="1.5" fill="#ffd23f" stroke="#b86e00"/><path d="M7 14v15M25 14v15" stroke="#ffd23f" stroke-width="2"/>'),
  car: SV('<path d="M4 20l3-7c.6-1.4 1.5-2 3-2h12c1.5 0 2.4.6 3 2l3 7v5H4z" fill="#ff3fa6"/><path d="M9 13h14l2 6H7z" fill="#323b48"/><rect x="5" y="22" width="5" height="6" rx="1.5" fill="#15161a"/><rect x="22" y="22" width="5" height="6" rx="1.5" fill="#15161a"/><rect x="5" y="19" width="4" height="2" fill="#fff3b0"/><rect x="23" y="19" width="4" height="2" fill="#fff3b0"/>'),
  engine: SV('<rect x="6" y="10" width="20" height="14" rx="3" fill="#8a94a6"/><rect x="9" y="6" width="5" height="5" fill="#56627a"/><rect x="18" y="6" width="5" height="5" fill="#56627a"/><rect x="2" y="14" width="4" height="6" fill="#56627a"/><rect x="26" y="13" width="4" height="8" fill="#e23b2e"/><path d="M10 15h12M10 19h12" stroke="#c9d3e3" stroke-width="2"/>'),
  tire: SV('<circle cx="16" cy="16" r="14" fill="#1d2230"/><circle cx="16" cy="16" r="8" fill="#ffd23f" stroke="#b86e00" stroke-width="1.5"/><circle cx="16" cy="16" r="3" fill="#8a5a00"/><path d="M16 2v4M16 26v4M2 16h4M26 16h4M6 6l3 3M23 23l3 3M26 6l-3 3M6 26l3-3" stroke="#3a4254" stroke-width="2.4"/>'),
  robot: SV('<rect x="6" y="9" width="20" height="16" rx="5" fill="#3fb6ff"/><rect x="9" y="13" width="14" height="7" rx="3.5" fill="#142443"/><circle cx="13" cy="16.5" r="2" fill="#5fe07f"/><circle cx="19" cy="16.5" r="2" fill="#5fe07f"/><path d="M16 9V4" stroke="#8a94a6" stroke-width="2.4"/><circle cx="16" cy="4" r="2.4" fill="#ff3b3b"/><rect x="3" y="14" width="3" height="6" rx="1.5" fill="#2a6fe0"/><rect x="26" y="14" width="3" height="6" rx="1.5" fill="#2a6fe0"/>'),
  channel: SV('<circle cx="16" cy="16" r="14" fill="#2aa3e0"/><path d="M7 15.5l16-6.5-2.8 14.5-4.7-3.6-2.6 2.6.4-4.4 6.7-6.2-8.4 5.2z" fill="#fff"/>'),
  copy: SV('<rect x="10" y="9" width="15" height="19" rx="3" fill="#c9d3e3"/><rect x="6" y="4" width="15" height="19" rx="3" fill="#fff" stroke="#8a94a6" stroke-width="1.5"/>'),
  share: SV('<circle cx="24" cy="7" r="4" fill="#fff"/><circle cx="8" cy="16" r="4" fill="#fff"/><circle cx="24" cy="25" r="4" fill="#fff"/><path d="M11 14.5l10-6M11 17.5l10 6" stroke="#fff" stroke-width="2.6"/>'),
  check: SV('<circle cx="16" cy="16" r="14" fill="#1fae4b"/><path d="M9 16.5l4.5 4.5L23 11" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>'),
  play: SV('<circle cx="16" cy="16" r="14" fill="#1fae4b"/><path d="M13 10v12l10-6z" fill="#fff"/>'),
  home: SV('<path d="M4 15L16 4l12 11v13H4z" fill="#3fb6ff"/><rect x="13" y="19" width="6" height="9" fill="#142443"/>'),
  gauge: SV('<path d="M4 22a12 12 0 1 1 24 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M4 22a12 12 0 0 1 6-10.4" fill="none" stroke="#5fe07f" stroke-width="4" stroke-linecap="round"/><path d="M22 9.6A12 12 0 0 1 28 22" fill="none" stroke="#ff3b3b" stroke-width="4" stroke-linecap="round"/><path d="M16 22l7-9" stroke="#ffd23f" stroke-width="3.5" stroke-linecap="round"/><circle cx="16" cy="22" r="3" fill="#ffd23f"/>'),
  coin2: SV('<circle cx="12" cy="17" r="10" fill="#d88a00"/><circle cx="12" cy="15" r="10" fill="#ffd23f"/><circle cx="20" cy="14" r="10" fill="#d88a00"/><circle cx="20" cy="12" r="10" fill="#ffd23f" stroke="#e59a00" stroke-width="1.5"/><text x="20" y="17" text-anchor="middle" font-family="Baloo 2,sans-serif" font-weight="800" font-size="13" fill="#8a5a00">x2</text>'),
  flame: SV('<path d="M16 2c1 6 9 8 9 17a9 9 0 0 1-18 0c0-4 2-6 4-8 0 3 1 5 3 5-1-6 1-10 2-14z" fill="#ff7a00"/><path d="M16 14c3 3 5 5 5 8a5 5 0 0 1-10 0c0-3 3-4 5-8z" fill="#ffd23f"/>'),
  gemchest: SV('<rect x="3" y="13" width="26" height="16" rx="3" fill="#1a6fb0"/><path d="M3 14a13 9 0 0 1 26 0z" fill="#3fb6ff"/><rect x="3" y="13" width="26" height="3" fill="#ffd23f"/><path d="M8 13v16M24 13v16" stroke="#ffd23f" stroke-width="2.4"/><path d="M12 4h8l3 4-7 7-7-7z" fill="#9ff3ff" stroke="#fff" stroke-width="1"/>'),
  retry: SV('<path d="M25 16a9 9 0 1 1-3-6.7" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/><path d="M24 4v7h-7" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>'),
};
const ic = (n) => ICONS[n] || '';
const AD = '<span class="adtag">AD</span>';
const UP_ICON = { engine: 'engine', tires: 'tire', nitro: 'bolt', driver: 'robot' };
$('icCoin').outerHTML = ic('coin'); $('icGem').outerHTML = ic('gem');

// ---------------- Backend ----------------
function localBackend() {
  let u;
  try { u = JSON.parse(localStorage.getItem('vr_user') || 'null'); } catch (e) { u = null; }
  if (!u) u = newUser('demo' + Math.floor(Math.random() * 1e6), 'Tay đua Demo', Date.now());
  const save = () => { try { localStorage.setItem('vr_user', JSON.stringify(u)); } catch (e) { /* ignore */ } };
  return {
    mode: 'demo',
    async call(name, payload = {}) {
      const now = Date.now(), result = name === 'leaderboard' ? { ok: true } : runAction(u, name, payload, now);
      save();
      return { state: publicState(u, now), result };
    },
  };
}
function serverBackend() {
  return {
    mode: 'server',
    async call(name, payload = {}) {
      const r = await fetch(`${CFG.API_BASE || ''}/api/action/${name}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Init-Data': tg.initData }, body: JSON.stringify(payload),
      });
      const j = await r.json().catch(() => ({ result: { ok: false, error: 'Lỗi máy chủ' } }));
      if (!r.ok && !j.result) return { state: null, result: { ok: false, error: j.error || 'Lỗi máy chủ' } };
      return j;
    },
  };
}
const backend = IN_TG ? serverBackend() : localBackend();

let S = null, fetchedAt = 0;
function setState(st) { if (st) { S = st; fetchedAt = Date.now(); render(); } }
async function call(name, payload, quiet) {
  try {
    const { state, result } = await backend.call(name, payload);
    setState(state);
    if (result && !result.ok && result.error && !quiet) toast(result.error);
    return result || { ok: false };
  } catch (e) { toast('Mất kết nối, thử lại sau'); return { ok: false, error: 'network' }; }
}

// ---------------- Quảng cáo ----------------
function loadScript(src) {
  return new Promise((res, rej) => { if (document.querySelector(`script[src="${src}"]`)) return res(); const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
}
const adCtrls = {};
async function adsgram(blockId) {
  await loadScript('https://sad.adsgram.ai/js/sad.min.js');
  adCtrls[blockId] = adCtrls[blockId] || window.Adsgram.init({ blockId });
  return adCtrls[blockId].show();
}
async function demoAd(seconds, label) {
  $('adBox').textContent = label; $('adOverlay').classList.remove('hidden');
  for (let i = seconds; i > 0; i--) { $('adTxt').textContent = `Còn ${i} giây`; await sleep(1000); }
  $('adOverlay').classList.add('hidden');
}
async function showRewardedAd() {
  game.setPaused(true);
  try { return await showRewardedAdInner(); } finally { game.setPaused(false); }
}
async function showRewardedAdInner() {
  if (IN_TG && CFG.ADSGRAM_BLOCK_ID) {
    try { const r = await adsgram(CFG.ADSGRAM_BLOCK_ID); return !!(r && r.done); }
    catch (e) { toast(e && e.description ? e.description : 'Chưa có quảng cáo, thử lại sau'); return false; }
  }
  if (IN_TG) { toast('Quảng cáo chưa được cấu hình'); return false; } // trong Telegram không có QC thử
  await demoAd(5, 'QUẢNG CÁO THƯỞNG (DEMO)');
  return true;
}
async function showInterstitial() {
  if (IN_TG && CFG.ADSGRAM_INTER_BLOCK_ID) { try { await adsgram(CFG.ADSGRAM_INTER_BLOCK_ID); } catch (e) { /* bỏ qua */ } return; }
  if (!IN_TG) await demoAd(3, 'QUẢNG CÁO XEN KẼ (DEMO)');
}
async function adReward(type, payload = {}, quiet = false) {
  const ok = await showRewardedAd();
  if (!ok) { toast('Xem hết quảng cáo để nhận thưởng nhé!'); return null; }
  for (let i = 0; i < 4; i++) { // server có thể chờ callback của AdsGram
    let res;
    try { res = await backend.call('ad', { type, ...payload }); } catch (e) { res = { result: { ok: false, error: 'network' } }; }
    setState(res.state);
    const r = res.result;
    if (r.ok) { haptic('medium'); if (r.gems && typeof floatText === 'function') setTimeout(() => floatText(`+${r.gems} ${ic('gem')}`, 'gem'), 300); if (!quiet && r.earned) rewardPop(r.earned); return r; }
    if (r.error !== 'no_ad_credit') { toast(r.error === 'network' ? 'Mất kết nối, thử lại sau' : r.error); return null; }
    await sleep(1500);
  }
  toast('Chưa xác nhận được quảng cáo, thử lại sau');
  return null;
}

// ---------------- Popup & hiệu ứng ----------------
let toastT;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200); }
let modalHandlers = {};
function popup({ title, ribbon = '', icon, rays = true, html = '', buttons = [], close = true, confetti = false }) {
  modalHandlers = {};
  const btns = buttons.map((b, i) => { modalHandlers['b' + i] = b.fn; return `<button class="btn full ${b.cls || ''} ${b.shine ? 'shine' : ''}" data-m="b${i}">${b.label}</button>`; }).join('');
  if (close) modalHandlers.x = closeModal;
  $('modalBox').innerHTML = `<div class="ribbon ${ribbon}">${title}</div>${close ? '<button class="xbtn" data-m="x" aria-label="Đóng">✕</button>' : ''}
    ${icon ? `<div class="prize">${rays ? '<div class="rays"></div>' : ''}${ic(icon)}</div>` : ''}${html}<div class="btns">${btns}</div>`;
  $('modal').classList.remove('hidden');
  if (confetti) burstConfetti();
}
function closeModal() { $('modal').classList.add('hidden'); }
$('modalBox').addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (b && !b.disabled && modalHandlers[b.dataset.m]) modalHandlers[b.dataset.m](b); });
function burstConfetti() {
  const box = document.createElement('div'); box.className = 'confetti';
  const cols = ['#ffd23f', '#ff3fa6', '#3fb6ff', '#5fe07f', '#fff', '#8b5cff'];
  box.innerHTML = Array.from({ length: 70 }, () => `<i style="left:${Math.random() * 100}%;background:${cols[(Math.random() * cols.length) | 0]};animation-duration:${1.6 + Math.random() * 1.6}s;animation-delay:${Math.random() * 0.5}s"></i>`).join('');
  $('fx').appendChild(box); setTimeout(() => box.remove(), 4000);
}
const amount = (n, pre = '+') => `<div class="amount">${ic('coin')}${pre}${fmt(n)}</div>`;
function rewardPop(n, title = 'PHẦN THƯỞNG') {
  popup({ title, ribbon: 'gold', icon: 'coin', html: amount(n), buttons: [{ label: 'TUYỆT VỜI!', cls: 'green', fn: closeModal }], confetti: true });
}
function lvUp(text) {
  const d = document.createElement('div'); d.className = 'lvup'; d.textContent = text; $('fx').appendChild(d); setTimeout(() => d.remove(), 1400);
}


// ---------------- Game (đua vô tận) ----------------
const game = createGame($('gl'), $('minimap'), {
  update(h) {
    $('hSpeed').textContent = h.speed;
    $('hLap').textContent = `VÒNG ${h.lap}`;
    $('hProg').style.width = (h.progress * 100).toFixed(1) + '%';
    const cb = document.querySelector('#bigChest .bc-bar i');
    if (cb && S) cb.style.width = (((S.lapsToChest + h.progress) / ECON.GEM_CHEST_EVERY_LAPS) * 100).toFixed(1) + '%';
    $('hTime').textContent = `${h.lapTime.toFixed(1)}s${h.best ? ` · Kỷ lục ${h.best.toFixed(1)}s` : ''} · Vượt ${h.overtakes}`;
    $('hGhost').textContent = h.drops ? `💎 x${h.drops} · chạm trái/phải để nhặt` : h.ghost;
    $('hNitro').textContent = h.infinite ? '∞' : `${h.nitroLeft}/${h.nitroMax}`;
    $('btnNitro').classList.toggle('on', h.nitroOn);
    $('btnNitro').classList.toggle('empty', !h.infinite && h.nitroLeft === 0 && !h.nitroOn);
  },
});

$('btnNitro').onclick = () => { if (game.nitro()) haptic('heavy'); };

function floatText(html, cls = '') {
  const d = document.createElement('div'); d.className = 'float ' + cls; d.innerHTML = html;
  d.style.marginLeft = (Math.random() * 60 - 30) + 'px';
  $('floats').appendChild(d); setTimeout(() => d.remove(), 1400);
}
let lapCount = 0;
game.onGem(() => { floatText(`+1 ${ic('gem')}`, 'gem'); haptic('light'); });
game.onChest(() => { floatText(`${ic('gemchest')}+1 RƯƠNG`, 'gem'); haptic('heavy'); });
game.onOvertake(() => { floatText(`VƯỢT! +${ECON.OVERTAKE_COIN}`, 'sm'); haptic('light'); });
game.onLap(async ({ overtakes, picked }) => {
  lapCount += 1;
  const r = await call('lap', { overtakes, picked }, true);
  if (r.ok) { floatText(`${ic('coin')}+${fmt(r.earned)}${r.mult > 1 ? ' x2' : ''}`); haptic('medium'); if (r.chest) game.spawnChest(); if (r.drops) game.spawnDrops(r.drops); if (r.offline) { setTimeout(() => floatText(`${ic('coin')}+${fmt(r.offline.earned)} OFFLINE`), 600); if (r.offline.chests) setTimeout(() => floatText(`${ic('gemchest')}+${r.offline.chests} RƯƠNG`, 'gem'), 1200); } }
  if (ECON.INTERSTITIAL_EVERY_LAPS && lapCount % ECON.INTERSTITIAL_EVERY_LAPS === 0 && $('modal').classList.contains('hidden')) {
    game.setPaused(true); await showInterstitial(); game.setPaused(false);
  }
});
// Xe luôn chạy kể cả khi mở popup; chỉ tạm dừng trong lúc phát quảng cáo.

// ---------------- Trạng thái ----------------
const elapsed = () => Date.now() - fetchedAt;
const left = (ms) => Math.max(0, ms - elapsed());
const tmr = (k, f) => `<span class="tmr" data-k="${k}" data-f="${f}">${(f === 'hms' ? hms : mmss)(left(S[k]))}</span>`;
const refLink = () => (CFG.APP_SHORT_NAME ? `https://t.me/${CFG.BOT_USERNAME}/${CFG.APP_SHORT_NAME}?startapp=ref_${S.id}` : `https://t.me/${CFG.BOT_USERNAME}?start=ref_${S.id}`);
const lvTotal = () => Object.values(S.levels).reduce((a, b) => a + b, 0);
const buffLeft = (k) => left(S.buffsLeft[k]);

const BUFF_ICON = { speed: 'gauge', coin: 'coin2', grip: 'tire', nitro: 'flame' };
let lastStatsKey = '';
function applyStats() {
  const bl = Object.fromEntries(Object.keys(ECON.BUFFS).map((k) => [k, buffLeft(k)]));
  const st = buffedStats(S.levels, bl);
  const key = JSON.stringify(st);
  if (key !== lastStatsKey) { lastStatsKey = key; game.setStats(st); }
}

function renderTop() {
  $('ava').firstChild.textContent = (S.name || '?')[0].toUpperCase(); $('ava').style.background = S.color;
  $('uLv').textContent = ECON.LEAGUES[S.league];
  $('uCoins').textContent = short(S.coins);
  $('uGems').textContent = gemFmt(S.gems);
  const mult = buffLeft('coin') > 0 ? 2 : 1;
  $('uRate').innerHTML = `<b>+${fmt(Math.round(S.lapBase * (1 + S.skinBonus) * S.leagueMult * mult))}</b>/vòng${mult > 1 ? ' (x2)' : ''} · +${ECON.OVERTAKE_COIN}/vượt`;
}
const fab = (act, icon, label, cls = '', badge = '') => `<button class="fab ${cls}" data-act="${act}">${badge ? `<span class="badge">${badge}</span>` : ''}<div class="ring">${ic(icon)}</div><span>${label}</span></button>`;
function renderCols() {
  const chest = left(S.chestInMs);
  $('colL').innerHTML = [
    fab('wheel', 'wheel', 'Vòng quay', 'gold', S.spin.freeLeft > 0 ? '1' : ''),
    fab('daily', 'gift', 'Điểm danh', '', S.daily.claimedToday ? '' : '!'),
    fab('tasks', 'tv', 'Kiếm xu', 'adv', chest ? '' : '!'),
    fab('skins', 'car', 'Skin xe', '', S.skins.length < ECON.SKINS.length && ECON.SKINS.some((s) => !S.skins.includes(s.id) && S.coins >= s.price) ? '!' : ''),
    fab('friends', 'users', 'Bạn bè'),
    fab('board', 'trophy', 'BXH tuần', 'gold'),
    fab('league', 'star', S.totalLv >= S.leagueReq && S.league < ECON.LEAGUES.length - 1 ? 'LÊN GIẢI!' : `${Math.min(100, Math.floor((S.totalLv / S.leagueReq) * 100))}%`, S.totalLv >= S.leagueReq ? 'gold' : '', S.totalLv >= S.leagueReq && S.league < ECON.LEAGUES.length - 1 ? '!' : ''),
  ].join('');
  $('colR').innerHTML = Object.entries(ECON.BUFFS).map(([k, b]) => {
    const ms = buffLeft(k), on = ms > 0;
    return `<button class="buff ${on ? 'on' : ''}" data-act="buff" data-v="${k}"><span class="adtag">AD</span>
      <div class="ring" style="--p:${on ? Math.min(100, (ms / (ECON.BUFF_MAX_MIN * 60e3)) * 100) : 0}%">${ic(BUFF_ICON[k])}</div>
      <span class="${on ? 'tmr' : ''}" ${on ? `data-k="buff:${k}" data-f="mmss"` : ''}>${on ? mmss(ms) : b.name}</span></button>`;
  }).join('');
  renderChest();
}
function renderChest() {
  const n = S.gemChests, prog = (S.lapsToChest / ECON.GEM_CHEST_EVERY_LAPS) * 100;
  const el = $('bigChest');
  el.className = 'bigchest' + (n ? ' has' : '');
  el.innerHTML = `<div class="bc-ic">${ic('gemchest')}${n ? `<span class="bc-n">x${n}</span>` : ''}</div>
    <div class="bc-t"><b>${n ? 'MỞ RƯƠNG' : 'RƯƠNG KC'}</b><span>${n ? `+${fmt(S.gemsPerAd)} 💎 / rương` : (ECON.GEM_CHEST_EVERY_LAPS - S.lapsToChest > 1 ? `còn ${ECON.GEM_CHEST_EVERY_LAPS - S.lapsToChest} vòng` : 'hết vòng này')}</span></div>
    <div class="bc-bar"><i style="width:${prog}%"></i></div>`;
}
const tierOf = (lv) => {
  const T = ECON.TIER_SIZE, C = ECON.TIER_COLORS, t = Math.floor(lv / T);
  return { t, pct: ((lv % T) / T) * 100, col: C[t % C.length], prev: t ? C[(t - 1) % C.length] : '#142443' };
};
function renderUps() {
  $('ups').innerHTML = Object.entries(ECON.UPGRADES).map(([k, u]) => {
    const lv = S.levels[k], cost = upgradeCost(k, lv), can = S.coins >= cost, tr = tierOf(lv), free = S.freeUpLeft[k] > 0;
    return `<div class="up">${tr.t ? `<span class="badge" style="background:${tr.col};color:#14203a">★${tr.t}</span>` : ''}<div class="tile">${ic(UP_ICON[k])}</div>
      <div class="nm">${u.name} <span class="sub">Lv ${lv}</span></div>
      <div class="bar mini" style="background:${tr.prev}"><i style="width:${tr.pct}%;background:${tr.col}"></i></div>
      <button class="btn ${can ? 'gold shine' : free ? 'ad' : ''}" data-act="up" data-v="${k}">${can ? `${ic('coin')}${short(cost)}` : free ? `${AD}+1 CẤP` : `${ic('coin')}${short(cost)}`}</button></div>`;
  }).join('');
  $('afkLine').innerHTML = `Tắt game xe vẫn chạy: <b>${fmt(S.afkRate)} xu/giờ</b> · Sức mạnh <b>${S.power}</b>`;
}
function render() {
  if (!S) return;
  renderTop(); renderCols(); renderUps(); applyStats();
  if (!skinPreview) game.setSkin(skinById(S.skin)); game.setPlayerLevels(S.levels);
}

// ---------------- Popup tính năng ----------------
function buffPopup(k) {
  const b = ECON.BUFFS[k], ms = buffLeft(k);
  popup({ title: b.name.toUpperCase(), ribbon: '', icon: BUFF_ICON[k],
    html: `<p class="sub">${b.short} trong ${b.minutes} phút. Xem thêm quảng cáo để cộng dồn (tối đa ${ECON.BUFF_MAX_MIN} phút).</p>
      ${ms ? `<div class="stat"><span>Còn lại</span><b>${mmss(ms)}</b></div>` : ''}`,
    buttons: [{ label: `${AD} ${ms ? 'CỘNG THÊM' : 'KÍCH HOẠT'} ${b.minutes} PHÚT`, cls: 'ad', shine: true, fn: async () => {
      if (await adReward('buff', { key: k }, true)) { closeModal(); game.celebrate(); lvUp(`${b.name.toUpperCase()}!`); }
    } }] });
}
function afkPopup(n) {
  popup({ title: 'CHÀO MỪNG TRỞ LẠI!', ribbon: 'gold', icon: 'car',
    html: `<p class="sub">Xe của bạn vẫn chạy <b>${fmt(S.offlineLaps)} vòng</b> khi bạn vắng mặt</p>${amount(n)}${S.offlineChests ? `<p class="sub">+ <b>${S.offlineChests}</b> rương kim cương</p>` : ''}`,
    buttons: [
      { label: `${AD} NHẬN x2 (+${fmt(n)})`, cls: 'ad', shine: true, fn: async () => {
        const r = await call('afkClaim'); if (!r.ok) return closeModal();
        if (await adReward('afk2', {}, true)) { closeModal(); burstConfetti(); floatText(`${ic('coin')}+${fmt(n * 2)}`); } else closeModal();
      } },
      { label: 'NHẬN', cls: 'green', fn: async () => { const r = await call('afkClaim'); closeModal(); if (r.ok) { floatText(`${ic('coin')}+${fmt(r.earned)}`); if (r.chests) setTimeout(() => floatText(`${ic('gemchest')}+${r.chests} RƯƠNG`, 'gem'), 500); } } },
    ] });
}
let wheelRot = 0;
function wheelSvg() {
  const P = ECON.SPIN_PRIZES, cols = ['#ff3fa6', '#3fb6ff', '#ffd23f', '#8b5cff', '#5fe07f', '#ff7a00', '#22d3ee', '#e23b2e'];
  const seg = (i) => { const a0 = ((i * 45 - 90) * Math.PI) / 180, a1 = (((i + 1) * 45 - 90) * Math.PI) / 180;
    return `M130 130L${130 + 122 * Math.cos(a0)} ${130 + 122 * Math.sin(a0)}A122 122 0 0 1 ${130 + 122 * Math.cos(a1)} ${130 + 122 * Math.sin(a1)}z`; };
  const lbl = (p) => (p.t === 'coins' ? [fmt(p.v), 'XU'] : [ECON.BUFFS[p.k].name.replace('Xu ', ''), `${p.v} PHÚT`]);
  return `<svg class="wheel" id="wheel" viewBox="0 0 260 260" style="transform:rotate(${wheelRot}deg)"><circle cx="130" cy="130" r="128" fill="#142443"/>
    ${P.map((p, i) => { const [a, b] = lbl(p); return `<path d="${seg(i)}" fill="${cols[i]}" stroke="#fff" stroke-width="3"/>
      <g transform="rotate(${i * 45 + 22.5} 130 130)"><text x="130" y="44" text-anchor="middle" font-family="Baloo 2" font-weight="800" font-size="${a.length > 4 ? 17 : 22}" fill="#fff" stroke="#142443" stroke-width="4" paint-order="stroke">${a}</text>
      <text x="130" y="63" text-anchor="middle" font-family="Baloo 2" font-weight="800" font-size="12" fill="#fff" stroke="#142443" stroke-width="3" paint-order="stroke">${b}</text></g>`; }).join('')}
    ${Array.from({ length: 16 }, (_, i) => `<circle cx="${130 + 126 * Math.cos((i * Math.PI) / 8)}" cy="${130 + 126 * Math.sin((i * Math.PI) / 8)}" r="3.5" fill="#fff"/>`).join('')}</svg>`;
}
function wheelPopup() {
  const free = S.spin.freeLeft > 0, adLeft = S.spin.adLeft;
  popup({ title: 'VÒNG QUAY', ribbon: '', rays: false,
    html: `<div class="wheelwrap"><div class="pointer"></div>${wheelSvg()}<div class="hub"></div></div>
      <p class="sub">${free ? '1 lượt miễn phí hôm nay' : `Còn ${adLeft} lượt quay bằng quảng cáo`}</p>`,
    buttons: [free ? { label: 'QUAY MIỄN PHÍ', cls: 'gold', shine: true, fn: (b) => spinNow(b, false) }
      : { label: adLeft > 0 ? `${AD} QUAY THÊM` : 'HẾT LƯỢT HÔM NAY', cls: 'ad', shine: adLeft > 0, fn: (b) => adLeft > 0 && spinNow(b, true) }] });
}
async function spinNow(btn, viaAd) {
  btn.disabled = true;
  const r = viaAd ? await adReward('spin', {}, true) : await call('spin');
  if (!r || !r.ok) { btn.disabled = false; return; }
  const target = 360 - (r.prize * 45 + 22.5);
  wheelRot += 360 * 6 + ((target - (wheelRot % 360)) + 360) % 360;
  $('wheel').style.transform = `rotate(${wheelRot}deg)`;
  haptic('medium');
  await sleep(4400);
  const p = ECON.SPIN_PRIZES[r.prize];
  popup({ title: 'BẠN TRÚNG!', ribbon: 'gold', icon: p.t === 'coins' ? 'coin' : BUFF_ICON[p.k], confetti: true,
    html: p.t === 'coins' ? amount(p.v) : `<div class="amount" style="color:#fff">${ECON.BUFFS[p.k].name} ${p.v} phút</div>`,
    buttons: [S.spin.adLeft > 0 ? { label: `${AD} QUAY TIẾP`, cls: 'ad', fn: wheelPopup } : { label: 'TUYỆT!', cls: 'green', fn: closeModal },
      ...(S.spin.adLeft > 0 ? [{ label: 'ĐÓNG', fn: closeModal }] : [])] });
}
function dailyPopup() {
  const nextDay = S.daily.claimedToday ? -1 : S.daily.streak % 7;
  const done = (i) => i < S.daily.streak && (S.daily.claimedToday || i < nextDay);
  popup({ title: 'ĐIỂM DANH', ribbon: 'gold', rays: false,
    html: `<div class="days">${ECON.DAILY_REWARDS.map((r, i) => `<div class="${done(i) ? 'done' : ''} ${i === nextDay ? 'next' : ''}">N${i + 1}${ic(done(i) ? 'check' : 'coin')}${r}</div>`).join('')}</div>`,
    buttons: S.daily.claimedToday
      ? (S.lastDaily ? [{ label: `${AD} NHÂN ĐÔI +${fmt(S.lastDaily)}`, cls: 'ad', shine: true, fn: async () => { if (await adReward('daily2')) {} } }] : [{ label: 'MAI QUAY LẠI NHÉ', fn: closeModal }])
      : [{ label: 'ĐIỂM DANH', cls: 'green', shine: true, fn: async () => {
        const r = await call('daily'); if (!r.ok) return;
        popup({ title: `NGÀY ${r.streak}`, ribbon: 'gold', icon: 'gift', confetti: true, html: amount(r.earned),
          buttons: [{ label: `${AD} NHÂN ĐÔI`, cls: 'ad', shine: true, fn: async () => { if (await adReward('daily2', {}, true)) { closeModal(); burstConfetti(); floatText(`${ic('coin')}+${fmt(r.earned)}`); } } },
            { label: 'NHẬN', cls: 'green', fn: closeModal }] });
      } }] });
}
function tasksPopup() {
  const coinAd = left(S.coinAdInMs), chest = left(S.chestInMs), skip = left(S.afkSkipInMs);
  const row = (icon, t, sub, btn) => `<div class="card"><div class="row"><div class="tile">${ic(icon)}</div><div class="grow"><h3>${t}</h3><div class="sub">${sub}</div></div>${btn}</div></div>`;
  popup({ title: 'KIẾM THÊM XU', ribbon: '', rays: false,
    html: `<div class="list">
      ${row('tv', `+${ECON.AD_COIN_REWARD} xu`, 'Xem bao nhiêu cũng được', `<button class="btn ad sm" data-m="coins" ${coinAd ? 'disabled' : ''}>${coinAd ? mmss(coinAd) : AD + ' XEM'}</button>`)}
      ${row('chest', 'Rương quảng cáo', `${ECON.CHEST_REWARD[0]}–${ECON.CHEST_REWARD[1]} xu · mỗi giờ`, `<button class="btn ad sm" data-m="chest" ${chest ? 'disabled' : ''}>${chest ? hms(chest) : AD + ' MỞ'}</button>`)}
      ${row('clock', 'Tua nhanh AFK', `Nhận ngay ${fmt(S.afkRate * ECON.AFK_SKIP_HOURS)} xu`, `<button class="btn ad sm" data-m="skip" ${skip ? 'disabled' : ''}>${skip ? mmss(skip) : AD + ' TUA'}</button>`)}
      ${row('channel', 'Tham gia kênh', 'Tin tức & sự kiện', '<button class="btn sm" data-m="channel">MỞ</button>')}
      <div class="card"><div class="stat"><span>Tổng số vòng</span><b>${fmt(S.laps)}</b></div><div class="stat"><span>Số lần vượt xe</span><b>${fmt(S.overtakes)}</b></div><div class="stat"><span>Tổng xu đã kiếm</span><b>${fmt(S.totalEarned)}</b></div></div>
    </div>` });
  Object.assign(modalHandlers, {
    coins: async () => { if (await adReward('coins')) {} },
    chest: async () => { if (await adReward('chest')) {} },
    skip: async () => { if (await adReward('afkSkip')) {} },
    channel: () => (tg ? tg.openTelegramLink(CFG.CHANNEL_URL) : window.open(CFG.CHANNEL_URL, '_blank')),
  });
}
let skinPreview = null;
function skinSvg(s) {
  const pat = {
    stripes: `<rect x="10" y="27" width="100" height="3" fill="${s.accent}"/><rect x="10" y="32" width="100" height="3" fill="${s.accent}"/>`,
    taxi: `<rect x="48" y="4" width="22" height="7" rx="2" fill="#fff3b0" stroke="#15161a"/>${Array.from({ length: 10 }, (_, i) => `<rect x="${12 + i * 9.5}" y="30" width="9.5" height="5" fill="${i % 2 ? '#15161a' : '#fff'}"/>`).join('')}`,
    police: `<rect x="44" y="5" width="12" height="6" fill="#ff2d2d"/><rect x="56" y="5" width="12" height="6" fill="#2d6bff"/><rect x="10" y="29" width="100" height="7" fill="${s.accent2}"/>`,
    camo: `<rect x="18" y="26" width="16" height="7" fill="${s.accent}"/><rect x="44" y="31" width="14" height="6" fill="${s.accent2}"/><rect x="70" y="25" width="18" height="7" fill="${s.accent}"/><rect x="92" y="30" width="12" height="6" fill="${s.accent2}"/>`,
    flames: `<path d="M110 24h-20l-6 4 8 2-14 2 10 3h22z" fill="#ffd23f"/><path d="M110 28h-14l-8 3 10 2h12z" fill="#ff7a00"/>`,
    neon: `<rect x="10" y="38" width="100" height="3" fill="${s.accent}"/>`,
    galaxy: [[20, 27], [34, 33], [52, 26], [66, 34], [80, 28], [96, 33], [44, 16], [72, 15]].map(([x, y], i) => `<rect x="${x}" y="${y}" width="3" height="3" fill="${['#fff', '#ff8ff0', '#9fd8ff', '#ffe066'][i % 4]}"/>`).join(''),
    lava: `<path d="M14 30l12-4 8 6 14-5 10 6 16-5 10 5 14-4" fill="none" stroke="#ff6a00" stroke-width="3"/><path d="M30 35l10-3 12 3" stroke="#ffd23f" stroke-width="2" fill="none"/>`,
    dragon: Array.from({ length: 12 }, (_, i) => `<path d="M${14 + i * 8} 34l4-7 4 7z" fill="${i % 2 ? '#f2c230' : '#ffe68a'}"/>`).join('') + '<path d="M50 10l-4-8 6 6zM70 10l4-8-6 6z" fill="#f2c230"/>',
    diamond: Array.from({ length: 8 }, (_, i) => `<path d="M${16 + i * 12} 30l5-5 5 5-5 5z" fill="${i % 2 ? '#fff' : '#c9fbff'}"/>`).join('') + '<path d="M60 0l6 6-6 6-6-6z" fill="#c9fbff"/>',
    rainbow: ['#ff3b3b', '#ff9a1f', '#ffd23f', '#3fd66b', '#3fb6ff', '#8b5cff'].map((c, i) => `<rect x="8" y="${26 + i * 2.2}" width="104" height="2.2" fill="${c}"/>`).join(''),
    king: `<rect x="10" y="27" width="100" height="3" fill="#15161a"/><path d="M48 10V3l5 4 7-6 7 6 5-4v7z" fill="#ffd23f" stroke="#b86e00"/>`,
  }[s.pattern] || '';
  const glow = s.glow ? `<ellipse cx="60" cy="50" rx="54" ry="3.5" fill="${s.glow}" opacity=".75"/>` : '';
  return `<svg viewBox="0 0 120 54" style="width:100%;height:auto"><path d="M32 22l10-12h34l12 12z" fill="${s.top}"/><path d="M44 12h14v10H38zM62 12h12l8 10H62z" fill="#323b48"/>
    <rect x="8" y="22" width="104" height="18" rx="4" fill="${s.body}"/><rect x="8" y="16" width="14" height="4" fill="${s.top}"/><rect x="12" y="20" width="3" height="3" fill="#2a2d35"/>
    ${glow}${pat}<rect x="18" y="36" width="16" height="14" rx="3" fill="#15161a"/><rect x="84" y="36" width="16" height="14" rx="3" fill="#15161a"/><rect x="106" y="25" width="6" height="4" fill="#fff3b0"/><rect x="8" y="25" width="4" height="4" fill="#ff3d7a"/></svg>`;
}
function gemChestPopup() {
  const n = S.gemChests, per = S.gemsPerAd, left = ECON.GEM_CHEST_EVERY_LAPS - S.lapsToChest;
  popup({ title: 'RƯƠNG KIM CƯƠNG', ribbon: '', icon: 'gemchest',
    html: `<div class="amount" style="color:#9ff3ff;-webkit-text-stroke-color:#0d4a6b">x${n}</div>
      <p class="sub">Rương cộng dồn không giới hạn, mở lúc nào cũng được.</p>
      <div class="stat"><span>Rương tiếp theo</span><b>${left > 1 ? `sau ${left} vòng nữa` : 'khi hết vòng này'}</b></div>
      <div class="bar" style="margin:6px 0"><i style="width:${(S.lapsToChest / ECON.GEM_CHEST_EVERY_LAPS) * 100}%;background:linear-gradient(#bff8ff,#3fd6ff)"></i></div>
      <div class="stat"><span>Kim cương mỗi rương</span><b>${fmt(per)} 💎</b></div>
      <div class="stat"><span>Tắt game</span><b>xe vẫn chạy và rơi rương</b></div>
      <div class="stat"><span>Quảng cáo đã xem hôm nay</span><b>${S.adsToday}</b></div>`,
    buttons: n ? [{ label: `${AD} MỞ 1 RƯƠNG · +${fmt(per)} 💎`, cls: 'ad', shine: true, fn: async (b) => {
      b.disabled = true;
      const r = await adReward('gemChest', {}, true);
      if (r) { burstConfetti(); lvUp(`+${fmt(r.gems)} KIM CƯƠNG!`); }
      gemChestPopup();
    } }, { label: 'ĐỂ SAU', fn: closeModal }] : [{ label: 'ĐUA THÊM ĐỂ NHẬN RƯƠNG', cls: 'green', fn: closeModal }] });
}
function demoBoard() {
  const now = Date.now(), wk = weekInfo(now), frac = (now - wk.start) / (wk.end - wk.start);
  const seed = [...wk.key].reduce((a, c) => a * 31 + c.charCodeAt(0), 7);
  let x = seed; const rnd = () => ((x = (x * 1103515245 + 12345) % 2147483648) / 2147483648);
  const names = ['Minh', 'Lan', 'Tuấn', 'Hà', 'Phong', 'Linh', 'Khoa', 'Vy', 'Long', 'Trang', 'Đạt', 'My'];
  const list = Array.from({ length: 60 }, (_, i) => ({ name: `${names[i % names.length]}${Math.floor(rnd() * 900 + 100)}`, laps: Math.floor(1500 * frac * Math.pow(0.93, i) * (0.9 + rnd() * 0.2)) + 1 }));
  list.push({ name: S.name, laps: S.weekLaps, me: true });
  list.sort((a, b) => b.laps - a.laps).forEach((r, i) => { r.rank = i + 1; });
  const me = list.find((r) => r.me);
  return { ok: true, week: wk.key, endsMs: wk.end - now, pool: ECON.WEEKLY_POOL_GEMS, top: list.slice(0, 100), me: { rank: S.weekLaps ? me.rank : 0, laps: S.weekLaps }, sample: true };
}
async function boardPopup() {
  const r = backend.mode === 'demo' ? demoBoard() : await call('leaderboard', {}, true);
  if (!r || !r.ok) return toast('Không tải được bảng xếp hạng');
  const prize = (rank) => Math.floor(r.pool * prizeShare(rank));
  const ton = (g) => (g / rateNow()).toFixed(2);
  popup({ title: 'BXH TUẦN', ribbon: 'gold', rays: false,
    html: `<div class="stat"><span>Quỹ thưởng tuần</span><b>${fmt(r.pool)} 💎 (${ton(r.pool)} TON)</b></div>
      <div class="stat"><span>Kết thúc sau</span><b>${hms(r.endsMs)}</b></div>
      <div class="stat"><span>Bạn</span><b>${r.me.rank ? `Hạng ${r.me.rank} · ${fmt(r.me.laps)} vòng${prize(r.me.rank) ? ` · ${fmt(prize(r.me.rank))} 💎` : ''}` : 'Chưa có vòng nào tuần này'}</b></div>
      ${r.poolNote ? `<p class="sub">${esc(r.poolNote)}</p>` : ''}
      <p class="sub">Top 100 theo số vòng chia quỹ: hạng 1 nhận 20%, hạng 2 nhận 12%, hạng 3 nhận 8%, hạng 4–10 mỗi người 3%… Thưởng tự cộng vào ví lúc 0h thứ Hai.</p>
      <div class="list board">${r.top.map((x) => `<div class="brow ${x.me ? 'me' : ''}"><b>${x.rank <= 3 ? ['🥇', '🥈', '🥉'][x.rank - 1] : x.rank}</b><span>${esc(x.name)}</span><em>${fmt(x.laps)} vòng</em><i>${prize(x.rank) ? fmt(prize(x.rank)) + ' 💎' : ''}</i></div>`).join('')}</div>
      ${r.sample ? '<p class="sub">Bản demo: đối thủ là dữ liệu mẫu.</p>' : ''}`,
    buttons: [{ label: 'TIẾP TỤC ĐUA', cls: 'green', fn: closeModal }] });
}
function leaguePopup() {
  const L = S.league, last = L >= ECON.LEAGUES.length - 1, ready = S.totalLv >= S.leagueReq && !last;
  popup({ title: `GIẢI ${ECON.LEAGUES[L].toUpperCase()}`, ribbon: 'gold', icon: 'trophy', rays: ready,
    html: `<div class="stat"><span>Thưởng giải hiện tại</span><b>x${S.leagueMult.toFixed(1)} xu</b></div>
      ${last ? '<p class="sub">Bạn đã ở giải cao nhất!</p>' : `<div class="stat"><span>Giải tiếp theo</span><b>${ECON.LEAGUES[L + 1]} · x${(1 + ECON.LEAGUE_BONUS * (L + 1)).toFixed(1)} xu</b></div>
      <div class="stat"><span>Tổng cấp nâng cấp</span><b>${S.totalLv}/${S.leagueReq}</b></div>
      <div class="bar" style="margin:8px 0"><i style="width:${Math.min(100, (S.totalLv / S.leagueReq) * 100)}%"></i></div>
      <p class="sub">Khi lên giải: <b>nâng cấp và xu đặt lại về 0</b>, giữ nguyên skin. Đổi lại bạn nhận thêm +${ECON.LEAGUE_BONUS * 100}% xu <b>vĩnh viễn</b> (cả xu vòng đua lẫn AFK).</p>`}`,
    buttons: last ? [{ label: 'ĐÓNG', fn: closeModal }] : [{ label: ready ? 'LÊN GIẢI NGAY' : `CẦN THÊM ${S.leagueReq - S.totalLv} CẤP`, cls: ready ? 'gold' : '', shine: ready, fn: async (b) => {
      if (!ready) return closeModal();
      b.disabled = true;
      const r = await call('promote');
      if (r.ok) { closeModal(); burstConfetti(); game.celebrate(); lvUp(`GIẢI ${ECON.LEAGUES[r.league].toUpperCase()}!`); }
    } }, { label: 'ĐÓNG', fn: closeModal }] });
}
function closeSkins() { skinPreview = null; game.setSkin(skinById(S.skin)); game.setShowcase(false); $('ui').classList.remove('show'); $('modal').classList.remove('sheet'); closeModal(); }
function skinPopup(sel) {
  sel = sel || skinPreview || S.skin;
  const cur = skinById(sel), own = S.skins.includes(sel), using = S.skin === sel;
  skinPreview = sel; game.setSkin(cur);
  const cards = ECON.SKINS.map((s) => {
    const o = S.skins.includes(s.id);
    const [rn, rc] = ECON.RARITY[s.r];
    return `<button class="skin r${s.r} ${s.id === sel ? 'sel' : ''}" style="--rc:${rc}" data-m="s:${s.id}"><span class="rar">${rn}</span>${skinSvg(s)}<b>${s.name}</b>
      <span class="sub">${s.bonus ? `+${Math.round(s.bonus * 100)}% xu/vòng` : 'Mặc định'}</span>
      ${s.bonus ? `<span class="sub gemb">+${Math.round(s.bonus * ECON.GEM_SKIN_FACTOR * 100)}% 💎/rương</span>` : ''}
      <span class="tag ${o ? 'own' : ''}">${S.skin === s.id ? 'ĐANG DÙNG' : o ? 'ĐÃ CÓ' : `${ic('coin')}${short(s.price)}`}</span></button>`;
  }).join('');
  const action = using ? { label: 'ĐANG DÙNG', cls: 'green', fn: () => {} }
    : own ? { label: 'DÙNG SKIN NÀY', cls: 'green', shine: true, fn: async () => { const r = await call('setSkin', { id: sel }); if (r.ok) { game.celebrate(); skinPopup(sel); } } }
      : S.coins >= cur.price ? { label: `MUA ${ic('coin')}${short(cur.price)}`, cls: 'gold', shine: true, fn: async () => { const r = await call('buySkin', { id: sel }); if (r.ok) { haptic('heavy'); game.celebrate(); lvUp(`${cur.name.toUpperCase()}!`); skinPopup(sel); } } }
        : { label: `${AD} THIẾU ${short(cur.price - S.coins)} XU · QC +${ECON.AD_COIN_REWARD}`, cls: 'ad', fn: async () => { if (await adReward('coins', {}, true)) skinPopup(sel); } };
  game.setShowcase(true); $('ui').classList.add('show');
  popup({ title: 'SKIN XE', ribbon: '', rays: false,
    html: `<p class="sub">Bấm skin để xem trước trên xe. Skin xịn hơn cho thêm % xu mỗi vòng và % kim cương mỗi rương.</p><div class="skins list">${cards}</div>`,
    buttons: [action, { label: 'ĐÓNG', fn: closeSkins }] });
  modalHandlers.x = closeSkins;
  $('modal').classList.add('sheet');
  ECON.SKINS.forEach((s) => { modalHandlers['s:' + s.id] = () => skinPopup(s.id); });
}
function friendsPopup() {
  popup({ title: 'MỜI BẠN BÈ', ribbon: '', icon: 'users',
    html: `<p class="sub">Nhận ${fmt(ECON.REF_JOIN_BONUS)} xu mỗi bạn + ${ECON.REF_PERCENT * 100}% xu bạn bè kiếm được. Bạn của bạn nhận ${ECON.NEW_USER_REF_BONUS} xu.</p>
      <div class="stat"><span>Đã mời</span><b>${S.refCount}</b></div><div class="stat"><span>Hoa hồng</span><b>${fmt(S.refEarn)} xu</b></div>
      <input class="tx" readonly value="${esc(refLink())}">`,
    buttons: [{ label: `${ic('share')} MỜI BẠN`, cls: 'gold', fn: () => {
      const url = `https://t.me/share/url?url=${encodeURIComponent(refLink())}&text=${encodeURIComponent('Xe tự đua không ngừng, nhận xu miễn phí cùng mình!')}`;
      tg ? tg.openTelegramLink(url) : window.open(url, '_blank');
    } }, { label: `${ic('copy')} SAO CHÉP LINK`, fn: async () => { try { await navigator.clipboard.writeText(refLink()); toast('Đã sao chép'); } catch (e) { toast(refLink()); } } }] });
}
const rateNow = () => (S && S.gemsPerTon) || ECON.GEMS_PER_TON;
const gemFmt = (g) => Math.floor(g).toLocaleString('vi-VN');
function walletPopup() {
  const need = ECON.MIN_WITHDRAW_GEMS, rate = rateNow(), g = S.gems;
  popup({ title: 'VÍ KIM CƯƠNG', ribbon: '', rays: false,
    html: `<div class="amount" style="color:#9ff3ff;-webkit-text-stroke-color:#0d4a6b">${ic('gem')}${gemFmt(g)}</div>
      <p class="sub">≈ ${(g / rate).toFixed(3)} TON · tỉ giá hôm nay: ${fmt(rate)} 💎 = 1 TON</p>
      <div class="bar"><i style="width:${Math.min(100, (g / need) * 100)}%;background:linear-gradient(#bff8ff,#3fd6ff)"></i></div>
      <p class="sub">${g >= need ? 'Đủ điều kiện rút!' : `Còn ${gemFmt(need - g)} kim cương nữa để rút (tối thiểu ${gemFmt(need)})`}</p>
      <div class="stat"><span>Mỗi rương kim cương</span><b>+${fmt(S.gemsPerAd)} ${ic('gem')}</b></div>
      <div class="stat"><span>Rương đang có</span><b>${S.gemChests}</b></div>
      <div class="stat"><span>Hoa hồng bạn bè</span><b>${ECON.REF_GEM_PERCENT * 100}% kim cương của họ</b></div>
      <p class="sub">Kim cương đến từ rương (mở bằng quảng cáo), BXH tuần và bạn bè. Xu dùng để nâng cấp và mua skin.</p>
      <input class="tx" id="wAddr" placeholder="Địa chỉ ví TON (UQ… / EQ…)"><input class="tx" id="wAmt" type="number" inputmode="numeric" placeholder="Số kim cương muốn rút">
      <div class="list" style="max-height:16vh">${S.withdrawals.map((w) => `<div class="stat"><span>${new Date(w.ts).toLocaleDateString('vi-VN')} · ${gemFmt(w.amount)} ${ic('gem')}${w.ton ? ` → ${w.ton} TON` : ''}</span><b>${{ pending: 'Chờ duyệt', paid: 'Đã trả', rejected: 'Từ chối' }[w.status] || esc(w.status)}</b></div>`).join('')}</div>
      ${backend.mode === 'demo' ? '<p class="sub">Bản demo: dữ liệu lưu trên máy, không rút thật.</p>' : ''}`,
    buttons: [{ label: 'GỬI YÊU CẦU RÚT', cls: 'gold', fn: async () => {
      const r = await call('withdraw', { address: $('wAddr').value, amount: $('wAmt').value });
      if (r.ok) { closeModal(); toast('Đã gửi yêu cầu rút, admin sẽ duyệt sớm'); }
    } }, ...(S.gemChests ? [{ label: `${AD} MỞ RƯƠNG +${fmt(S.gemsPerAd)} 💎 (còn ${S.gemChests})`, cls: 'ad', fn: async () => { if (await adReward('gemChest', {}, true)) burstConfetti(); walletPopup(); } }] : [])] });
}
function upgradePopup(k) {
  const u = ECON.UPGRADES[k], lv = S.levels[k], cost = upgradeCost(k, lv), tr = tierOf(lv), free = S.freeUpLeft[k];
  const next = u.perks.find(([l]) => l > lv);
  popup({ title: u.name.toUpperCase(), ribbon: '', icon: UP_ICON[k],
    html: `<p class="sub">${u.desc} · Lv ${lv} → ${lv + 1} · mỗi cấp +${String(ECON.LAP_PER_LEVEL).replace('.', ',')} xu/vòng</p>
      <div class="bar" style="background:${tr.prev};margin:6px 0"><i style="width:${tr.pct}%;background:${tr.col}"></i></div>
      <p class="sub">Bậc ★${tr.t} · còn ${ECON.TIER_SIZE - (lv % ECON.TIER_SIZE)} cấp nữa để thanh đổi màu</p>
      ${next ? `<p class="sub">Lv ${next[0]}: xe có thêm <b>${next[1]}</b></p>` : ''}
      ${amount(cost, '')}<p class="sub">Bạn có ${fmt(S.coins)} xu</p>`,
    buttons: [
      ...(free > 0 ? [{ label: `${AD} +1 CẤP MIỄN PHÍ (còn ${free} hôm nay)`, cls: 'ad', shine: true, fn: async () => {
        const r = await adReward('freeUp', { key: k }, true); if (r) { closeModal(); upCelebrate(k, r.level); }
      } }] : []),
      { label: `${AD} XEM QC +${ECON.AD_COIN_REWARD} XU`, cls: 'pink', fn: async () => { if (await adReward('coins', {}, true)) upgradePopup(k); } },
      { label: 'ĐÓNG', fn: closeModal },
    ] });
}
function upCelebrate(k, level) {
  haptic('heavy'); game.celebrate();
  const perk = ECON.UPGRADES[k].perks.find(([l]) => l === level);
  const tierUp = level % ECON.TIER_SIZE === 0;
  lvUp(perk ? perk[1].toUpperCase() + '!' : tierUp ? `★${level / ECON.TIER_SIZE} ${ECON.UPGRADES[k].name.toUpperCase()}!` : `${ECON.UPGRADES[k].name.toUpperCase()} LV ${level}!`);
  if (tierUp) burstConfetti();
}
async function doUpgrade(k) {
  const r = await call('upgrade', { key: k });
  if (r.ok) upCelebrate(k, r.level);
}

$('ui').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  const v = b.dataset.v; haptic();
  switch (b.dataset.act) {
    case 'buff': return buffPopup(v);
    case 'wheel': return wheelPopup();
    case 'chest': return left(S.chestInMs) ? toast('Rương chưa sẵn sàng') : adReward('chest');
    case 'daily': return dailyPopup();
    case 'tasks': return tasksPopup();
    case 'skins': return skinPopup();
    case 'league': return leaguePopup();
    case 'gemchest': return gemChestPopup();
    case 'board': return boardPopup();
    case 'friends': return friendsPopup();
    case 'wallet': return walletPopup();
    case 'stats': return tasksPopup();
    case 'up': {
      return S.coins >= upgradeCost(v, S.levels[v]) ? doUpgrade(v) : upgradePopup(v);
    }
  }
});

setInterval(() => {
  if (!S) return;
  document.querySelectorAll('.tmr').forEach((el) => {
    const k = el.dataset.k, ms = k.startsWith('buff:') ? buffLeft(k.slice(5)) : left(S[k]);
    el.textContent = (el.dataset.f === 'hms' ? hms : mmss)(ms);
  });
  const timers = [S.chestInMs, S.coinAdInMs, S.afkSkipInMs, ...Object.values(S.buffsLeft)].map(left);
  if (timers.some((t) => t > 0 && t <= 1000)) setTimeout(render, 1100);
  applyStats();
}, 1000);

(async function init() {
  if (tg) { try { tg.ready(); tg.expand(); tg.disableVerticalSwipes && tg.disableVerticalSwipes(); tg.setHeaderColor && tg.setHeaderColor('#9fd3ef'); } catch (e) { /* ignore */ } }
  // nạp cấu hình (AdsGram blockId, tên bot…) từ máy chủ
  if (IN_TG) await loadScript((CFG.API_BASE || '.') + '/config.js').catch(() => {});
  await call('me', {}, true);
  if (!S) return;
  if (S.offlineLaps >= 3) afkPopup(S.afkPending);
  else if (backend.mode === 'demo') toast('Bản demo — mở trong Telegram để chơi thật');
})();
