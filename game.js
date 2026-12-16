'use strict';
/* BUNNY DASH! — 토끼 vs 카피바라 대마왕
   레트로 8비트 100m 달리기. 스페이스 연타로 달리고 ↑로 점프. */
(() => {
// ================= 상수 =================
const W = 384, H = 216;          // 내부 해상도 (도트 단위)
const PPM = 24;                  // 1m = 24px
const FINISH = 100;              // 100m
const VMAX = 12.5, IMPULSE = 1.85, DECAY = 1.45;
const JUMP_DUR = 0.55, JUMP_H = 26;
const FOOT_C = 171, FOOT_R = 206; // 카피 레인 / 토끼 레인 발 위치
const RSX = 120;                 // 토끼의 화면 x

const PAL = {
  k: '#1b1030', w: '#fff6f2', g: '#d8c6ea', p: '#ff7eb6', r: '#ff3b5c',
  b: '#b0713f', d: '#7a4524', o: '#ffa21f', y: '#ffe14d', l: '#47c94a',
  s: '#ffffff', n: '#3a2416', c: '#ff8a1f', e: '#e0284a'
};

const ROUNDS = [
  { short: 'R1', title: 'ROUND 1', place: '동네 운동장 100m',
    taunt: ['후후... 당근은 이미', '내 거라구~ 느긋하게 이겨주지.'],
    tip: 'SPACE를 마구마구 연타해서 달려라!',
    top: 7.1, accel: 1.6, yawn: true, throwMin: 0, hurdles: [], hat: 'yuzu' },
  { short: 'R2', title: 'ROUND 2', place: '유자 폭탄 주의보!',
    taunt: ['유자 맛 좀 볼래?', '퉤퉤~ 받아라 유자 폭탄!'],
    tip: '바닥 그림자가 보이면 ↑ 키로 점프!',
    top: 8.3, accel: 1.8, yawn: false, throwMin: 2.2, throwMax: 3.6, hurdles: [], hat: 'yuzu' },
  { short: 'FN', title: 'FINAL ROUND', place: '킹 카피바라의 역습',
    taunt: ['온천 가기 전에', '끝내주마! 덤벼라 토끼!'],
    tip: '허들과 유자를 ↑ 점프로 넘어라!',
    top: 9.1, accel: 2.0, yawn: false, throwMin: 2.8, throwMax: 4.2, hurdles: [22, 44, 66, 86], hat: 'crown' },
];
const LOSE_LINES = [
  ['느긋하게 가~', '느긋하게~'], ['당근은 맛있게', '먹어줄게~ 냠냠'],
  ['유자차나 한 잔', '하고 가라구~'], ['온천이나', '가야겠다~ 첨벙']
];
const ADS = [
  ['당근콜라', '#ff5fa2', '#fff'], ['GO! BUNNY', '#ffe14d', '#1b1030'], ['유자차', '#ff9f1c', '#fff'],
  ['CAPY TV', '#7a4524', '#ffe14d'], ['RUN RUN', '#5fd7ff', '#1b1030'], ['온천랜드', '#47c94a', '#fff']
];

// ================= 캔버스 =================
const view = document.getElementById('game');
const vctx = view.getContext('2d');
const buf = document.createElement('canvas'); buf.width = W; buf.height = H;
const g = buf.getContext('2d');
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
if (isTouch) document.body.classList.add('touch');

function resize() {
  const reserveH = isTouch ? 170 : 80;
  const s0 = Math.min((innerWidth - 24) / W, (innerHeight - reserveH) / H);
  const s = s0 >= 1 ? Math.floor(s0) : Math.max(0.6, s0);
  const dpr = window.devicePixelRatio || 1;
  view.style.width = Math.round(W * s) + 'px';
  view.style.height = Math.round(H * s) + 'px';
  view.width = Math.round(W * s * dpr);
  view.height = Math.round(H * s * dpr);
}
addEventListener('resize', resize);
resize();

// ================= 유틸 =================
const rand = (a, b) => a + Math.random() * (b - a);
const lerp = (a, b, t) => a + (b - a) * t;
const pick = a => a[Math.floor(Math.random() * a.length)];
const fmt = t => (t == null ? '--.--' : t.toFixed(2).padStart(5, '0'));
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function hex(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function mulberry(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function sprite(rows) {
  const w = Math.max(...rows.map(r => r.length)), h = rows.length;
  const c = mk(w, h), x = c.getContext('2d');
  rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) {
    const col = PAL[r[i]]; if (col) { x.fillStyle = col; x.fillRect(i, j, 1, 1); } } });
  return c;
}

// ================= 도트 스프라이트 =================
const RABBIT_TOP = [
  '........kk.kk.....',
  '.......kwpkkwk....',
  '.......kwpkwpk....',
  '.......kwpkwpk....',
  '.......kwpkwpk....',
  '.......kwwkwwk....',
  '......krrrrrrrk...',
  '......kwwwwwwwwk..',
  '.....kwwwwwwkwwwk.',
  '.....kwwwwwwwwwwwk',
  '..kk.kwwwwwwwpwwpk',
  '.kwwkkwwwwwwwwwwk.',
  '.kwwwwwwwwwwwwkk..',
  '..kwwwwwwwwwwgk...',
  '..kgwwwwwwwwggk...',
  '...kggggggggkk....',
];
const RABBIT_LEGS = [
  ['..kwk.......kwk...', '.kkk.........kkk..'],  // 0 쭉 뻗기
  ['....kwk...kwk.....', '...kkk.....kkk....'],  // 1 중간
  ['.....kwk.kwk......', '.....kkk.kkk......'],  // 2 모으기
  ['kwwk........kwwk..', 'kk...........kk...'],  // 3 점프
];
const rabbitFrames = RABBIT_LEGS.map(l => sprite(RABBIT_TOP.concat(l)));
const RUN_SEQ = [0, 1, 2, 1];

const CAPY_BODY = [
  '...............kk..kk.....',
  '....kkkkkkkkkkkkkkkkkkk...',
  '...kbbbbbbbbbbbbbbbbbbbk..',
  '..kbbbbbbbbbbbbbbbbbbbbbk.',
  '.kbbbbbbbbbbbbbbkkkkkkkkkk',
  '.kbbbbbbbbbbbbbbkskkkkskkk',
  '.kbbbbbbbbbbbbbbbkkkbkkkkk',
  '.kbbbbbbbbbbbbbbbbbbbbbbnk',
  '.kbbbbbbbbbbbbbbbbbbbbbkbk',
  '.kdbbbbbbbbbbbbbbbbbbbbbbk',
  '.kddbbbbbbbbbbbbbbybbybbk.',
  '..kdddbbbbbbbbbbbbbyybbk..',
  '...kkddddddddddddddddkk...',
];
const CAPY_LEGS = [
  ['...kdk..kdk.....kdk..kdk..', '...kkk..kkk.....kkk..kkk..'],
  ['....kdk..kdk...kdk..kdk...', '....kkk..kkk...kkk..kkk...'],
];
const capyFrames = CAPY_LEGS.map(l => sprite(CAPY_BODY.concat(l)));
const yuzuSpr = sprite(['...ll..', '.kkkkk.', 'kyooook', 'koooook', 'koooook', '.kkkkk.']);
const crownSpr = sprite(['y...y...y', 'yy.yyy.yy', 'yyyyyyyyy', 'yeyyeyyey', 'yyyyyyyyy']);
const carrotSpr = sprite(['.l.l.', '..l..', '.ccc.', '.ccc.', '.cc..', '..c..', '..c..']);

// ================= 배경 프리렌더 =================
function buildSky() {
  const h = 112, c = mk(W, h), x = c.getContext('2d'), img = x.createImageData(W, h), d = img.data;
  const bands = ['#1a0b3d', '#2a0d55', '#4a1673', '#7a1f86', '#b5307f', '#e44d7b', '#ff7b6b', '#ffa86b'].map(hex);
  const bh = h / bands.length, bayer = [0.125, 0.625, 0.875, 0.375];
  const sx = 292, sy = 74, sr = 30, st = hex('#fff27a'), sb = hex('#ff4f9a');
  for (let yy = 0; yy < h; yy++) {
    const f = yy / bh, i = Math.min(bands.length - 1, Math.floor(f)), fr = f - i;
    for (let xx = 0; xx < W; xx++) {
      let col = bands[i];
      if (i < bands.length - 1 && (fr - 0.55) / 0.45 > bayer[(yy % 2) * 2 + (xx % 2)]) col = bands[i + 1];
      const dx = xx - sx, dy = yy - sy;
      if (dx * dx + dy * dy <= sr * sr) {
        const gap = dy > 2 && (dy % 7) < 1 + dy / 9;
        if (!gap) { const q = Math.floor(((dy + sr) / (2 * sr)) * 6) / 6;
          col = [0, 1, 2].map(k => Math.round(st[k] + (sb[k] - st[k]) * q)); }
      }
      const o = (yy * W + xx) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
    }
  }
  x.putImageData(img, 0, 0);
  return c;
}
function buildMount(h, amp, seed, col, hi) {
  const c = mk(W, h), x = c.getContext('2d');
  for (let xx = 0; xx < W; xx++) {
    const t = xx / W * Math.PI * 2;
    const m = amp * (0.55 + 0.25 * Math.sin(t * 2 + seed) + 0.13 * Math.sin(t * 5 + seed * 2) + 0.07 * Math.sin(t * 13 + seed * 3));
    const top = Math.round(h - m);
    x.fillStyle = col; x.fillRect(xx, top, 1, h - top);
    x.fillStyle = hi; x.fillRect(xx, top, 1, 1);
  }
  return c;
}
function buildStands(frame) {
  const w = 192, h = 30, c = mk(w, h), x = c.getContext('2d'), rnd = mulberry(7);
  x.fillStyle = '#2a1a4a'; x.fillRect(0, 0, w, h);
  for (let r = 0; r < 4; r++) { x.fillStyle = '#3d2766'; x.fillRect(0, r * 7 + 5, w, 2); }
  const skins = ['#ffd1a8', '#e0a272', '#a8704a', '#ffe6c9'];
  const shirts = ['#ff5fa2', '#5fd7ff', '#ffe14d', '#7dff7a', '#ff8a3d', '#b48cff', '#ffffff'];
  for (let r = 0; r < 4; r++) for (let cx = 1; cx < w; cx += 4) {
    const sk = skins[Math.floor(rnd() * 4)], sh = shirts[Math.floor(rnd() * 7)], up = rnd(), empty = rnd() < 0.08;
    if (empty) continue;
    const y0 = r * 7 + 1 + (frame === 1 && up < 0.45 ? -1 : 0);
    x.fillStyle = sh; x.fillRect(cx, y0 + 3, 3, 3);
    x.fillStyle = sk; x.fillRect(cx, y0, 3, 3);
    if (frame === 1 && up < 0.2) { x.fillRect(cx - 1, y0 - 2, 1, 3); x.fillRect(cx + 3, y0 - 2, 1, 3); }
  }
  return c;
}
function buildTrackTex() {
  const c = mk(48, 70), x = c.getContext('2d'), rnd = mulberry(3);
  for (let i = 0; i < 90; i++) {
    x.fillStyle = rnd() < 0.5 ? '#b8432f' : '#e06a50';
    x.fillRect(Math.floor(rnd() * 48), Math.floor(rnd() * 70), rnd() < 0.3 ? 2 : 1, 1);
  }
  return c;
}
const SKY = buildSky();
const M_FAR = buildMount(44, 40, 1, '#5b2b8a', '#8a4fb5');
const M_NEAR = buildMount(30, 28, 4, '#2d1052', '#4f2380');
const STANDS = [buildStands(0), buildStands(1)];
const TRACK = buildTrackTex();
const STARS = Array.from({ length: 26 }, () => [Math.floor(rand(0, W)), Math.floor(rand(0, 40)), rand(0, 6)]);

// ================= 사운드 (WebAudio 칩튠) =================
const Sound = (() => {
  let ac = null, master, mus, sfx, noiseBuf, p25, p12, muted = false;
  let song = null, pending = null, step = 0, nextT = 0;
  const mtof = n => 440 * Math.pow(2, (n - 69) / 12);
  try { muted = localStorage.getItem('bunnydash.mute') === '1'; } catch (e) {}

  const TITLE_LEAD = [
    72,0,76,0,79,0,76,0, 77,0,74,0,71,0,74,0,
    72,0,76,0,79,0,84,0, 83,0,79,0,0,0,0,0,
    81,0,77,0,72,0,77,0, 79,0,76,0,72,0,76,0,
    74,0,77,0,71,0,74,0, 72,0,0,0,0,0,0,0];
  const RACE_LEAD = [
    69,0,72,0,76,0,81,0, 79,0,76,0,72,0,74,0,
    76,0,76,74,72,0,69,0, 71,0,72,0,74,0,0,0,
    77,0,77,0,81,0,77,0, 76,0,76,0,79,0,76,0,
    74,0,72,0,71,0,72,0, 69,0,0,0,69,71,72,74];
  function bass(roots, pat) {
    const out = [];
    roots.forEach(r => pat.forEach(p => out.push(p == null ? 0 : r + p)));
    return out;
  }
  const SONGS = {
    title: { bpm: 132, lead: TITLE_LEAD, drum: 'k...h...s...h.h.'.repeat(4),
      bass: bass([48, 43, 48, 43, 41, 48, 43, 48], [0, null, null, null, 7, null, null, null]) },
    race: { bpm: 172, lead: RACE_LEAD, drum: 'k.h.s.hkk.h.s.hh'.repeat(4),
      bass: bass([45, 45, 45, 43, 41, 41, 43, 40], [0, null, 12, null, 0, null, 12, null]) },
    ending: { bpm: 150, lead: TITLE_LEAD.map(n => n && n + 5), drum: 'k.h.s.h.k.hhs.h.'.repeat(4),
      bass: bass([53, 48, 53, 48, 46, 53, 48, 53], [0, null, 12, null, 7, null, 12, null]) },
  };

  function makePulse(duty) {
    const n = 48, re = new Float32Array(n), im = new Float32Array(n);
    for (let i = 1; i < n; i++) {
      re[i] = Math.sin(2 * Math.PI * i * duty) / (i * Math.PI);
      im[i] = (1 - Math.cos(2 * Math.PI * i * duty)) / (i * Math.PI);
    }
    return ac.createPeriodicWave(re, im);
  }
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.gain.value = muted ? 0 : 0.55; master.connect(ac.destination);
    mus = ac.createGain(); mus.gain.value = 0.22; mus.connect(master);
    sfx = ac.createGain(); sfx.gain.value = 0.6; sfx.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    p25 = makePulse(0.25); p12 = makePulse(0.125);
    setInterval(sched, 25);
    if (pending) { const p = pending; pending = null; play(p); }
  }
  function tone(f, t, d, type, v, out, f2, hold = 0.3) {
    const o = ac.createOscillator(), gn = ac.createGain();
    if (type === 'p25') o.setPeriodicWave(p25); else if (type === 'p12') o.setPeriodicWave(p12); else o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    gn.gain.setValueAtTime(0, t);
    gn.gain.linearRampToValueAtTime(v, t + 0.005);
    gn.gain.setValueAtTime(v, t + d * hold);
    gn.gain.linearRampToValueAtTime(0, t + d);
    o.connect(gn); gn.connect(out || sfx);
    o.start(t); o.stop(t + d + 0.03);
  }
  function noise(t, d, v, ftype, freq, out) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), gn = ac.createGain();
    s.buffer = noiseBuf; f.type = ftype; f.frequency.value = freq;
    gn.gain.setValueAtTime(v, t); gn.gain.linearRampToValueAtTime(0, t + d);
    s.connect(f); f.connect(gn); gn.connect(out || sfx);
    s.start(t, Math.random() * 0.5); s.stop(t + d + 0.02);
  }
  function sched() {
    if (!ac || !song) return;
    const s = SONGS[song], spb = 60 / s.bpm / 4;
    while (nextT < ac.currentTime + 0.12) {
      const i = step % 64;
      if (s.lead[i]) tone(mtof(s.lead[i]), nextT, spb * 0.95, 'p25', 0.28, mus, null, 0.75);
      if (s.bass[i]) tone(mtof(s.bass[i]), nextT, spb * 1.9, 'triangle', 0.6, mus, null, 0.8);
      const D = s.drum[i];
      if (D === 'k') tone(150, nextT, 0.12, 'sine', 0.8, mus, 40, 0.2);
      else if (D === 's') noise(nextT, 0.1, 0.4, 'highpass', 1500, mus);
      else if (D === 'h') noise(nextT, 0.03, 0.2, 'highpass', 7000, mus);
      nextT += spb; step++;
    }
  }
  function play(name) {
    if (!ac) { pending = name; return; }
    if (song === name) return;
    song = name; step = 0; nextT = ac.currentTime + 0.06;
  }
  function stop() { song = null; pending = null; }
  const now = () => ac.currentTime;
  const seq = (notes, type = 'p25', v = 0.3) => { const t = now();
    notes.forEach(([n, o, d, f2]) => tone(mtof(n), t + o, d, type, v, sfx, f2 && mtof(f2), 0.6)); };

  return {
    init, play, stop,
    get muted() { return muted; },
    toggle() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.55;
      try { localStorage.setItem('bunnydash.mute', muted ? '1' : '0'); } catch (e) {}
      return muted;
    },
    suspend(on) { if (ac) on ? ac.suspend() : ac.resume(); },
    step(r) { if (!ac) return; const t = now();
      tone(160 + r * 260, t, 0.04, 'p12', 0.16); noise(t, 0.02, 0.1, 'highpass', 3000); },
    beep(hi) { if (!ac) return; tone(hi ? 880 : 440, now(), hi ? 0.5 : 0.2, 'square', 0.25, sfx, null, 0.7); },
    buzzer() { if (!ac) return; const t = now();
      tone(110, t, 0.45, 'square', 0.25, sfx, null, 0.8); tone(117, t, 0.45, 'sawtooth', 0.15, sfx, null, 0.8); },
    jump() { if (!ac) return; tone(300, now(), 0.16, 'p25', 0.2, sfx, 820); },
    hit() { if (!ac) return; const t = now();
      noise(t, 0.25, 0.45, 'lowpass', 1400); tone(420, t, 0.32, 'square', 0.22, sfx, 70); },
    clank() { if (!ac) return; const t = now();
      tone(900, t, 0.15, 'square', 0.15, sfx, 300); noise(t, 0.12, 0.25, 'bandpass', 2500); },
    throw() { if (!ac) return; tone(1400, now(), 0.55, 'triangle', 0.18, sfx, 380, 0.6); },
    plop() { if (!ac) return; tone(220, now(), 0.09, 'square', 0.18, sfx, 110); },
    nice() { if (!ac) return; seq([[84, 0, 0.06], [91, 0.06, 0.1]], 'p12', 0.15); },
    select() { if (!ac) return; seq([[76, 0, 0.06], [83, 0.06, 0.1]], 'p25', 0.2); },
    cheer() { if (!ac) return; const t = now();
      noise(t, 1.4, 0.22, 'bandpass', 1100); noise(t + 0.1, 1.2, 0.12, 'bandpass', 2400); },
    win() { if (!ac) return;
      seq([[72, 0, 0.12], [76, 0.12, 0.12], [79, 0.24, 0.12], [84, 0.36, 0.2], [79, 0.6, 0.12], [84, 0.72, 0.6]]);
      seq([[48, 0, 0.36], [55, 0.36, 0.36], [60, 0.72, 0.6]], 'triangle', 0.5); },
    lose() { if (!ac) return;
      seq([[67, 0, 0.24], [66, 0.28, 0.24], [65, 0.56, 0.24], [64, 0.84, 0.9, 58]], 'p25', 0.25); },
  };
})();

// ================= 게임 상태 =================
const SAVE_KEY = 'bunnydash.v1';
function loadBest() {
  try { const b = JSON.parse(localStorage.getItem(SAVE_KEY)); if (b && b.r) return b; } catch (e) {}
  return { r: [null, null, null], total: null };
}
function saveBest() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(best)); } catch (e) {} }

let best = loadBest();
let state = 'title', stateT = 0, animT = 0, round = 0;
let rabbit, capy, yuzus = [], hurdles = [], parts = [], pops = [];
let raceT = 0, winner = null, camX = -RSX, shake = 0;
let countPhase = -1, goDelay = 1, finishT = 0, capyWait = 0;
let photo = false, newRecord = false, newTotal = false, loseLine = LOSE_LINES[0];
let results = [null, null, null], titleCam = 0;

function resetRace() {
  rabbit = { x: 0, v: 0, jumpT: -1, stun: 0, finished: false, time: null, anim: 0, falseStart: false };
  capy = { x: 0, v: 0, anim: 0, finished: false, time: null, hop: -1, yawn: 0, didYawn: false, throwT: 2.5, throwAnim: 0 };
  yuzus = []; parts = []; pops = [];
  hurdles = ROUNDS[round].hurdles.map(x => ({ x, down: false, capyHop: false, passed: false }));
  raceT = 0; winner = null; camX = -RSX; finishT = 0; capyWait = 0; photo = false; newRecord = false;
}
function setState(s) { state = s; stateT = 0; }
function goTitle() { setState('title'); Sound.play('title'); }
function goIntro(r) { round = r; resetRace(); setState('intro'); Sound.play('title'); }
function goCountdown() { resetRace(); setState('countdown'); countPhase = -1; goDelay = rand(0.7, 1.5); Sound.stop(); }

function toResult() {
  const R = rabbit, C = capy;
  if (C.time == null) C.time = raceT + (FINISH - C.x) / Math.max(C.v, 2);
  setState('result');
  Sound.stop();
  if (winner === 'rabbit') {
    results[round] = R.time;
    if (best.r[round] == null || R.time < best.r[round]) { best.r[round] = R.time; newRecord = true; saveBest(); }
    Sound.win();
    confetti(60);
  } else {
    loseLine = pick(LOSE_LINES);
    Sound.lose();
  }
}
function goEnding() {
  const total = results.reduce((a, b) => a + b, 0);
  newTotal = best.total == null || total < best.total;
  if (newTotal) { best.total = total; saveBest(); }
  setState('ending'); Sound.play('ending');
  confetti(80);
}

// ================= 입력 =================
function pressRun() {
  Sound.init();
  switch (state) {
    case 'title': Sound.select(); results = [null, null, null]; goIntro(0); break;
    case 'intro': if (stateT > 0.4) { Sound.select(); goCountdown(); } break;
    case 'countdown':
      if (countPhase >= 0 && !rabbit.falseStart) {
        rabbit.falseStart = true; Sound.buzzer(); shake = 3;
        pop('부정출발!', rabbit.x * PPM, FOOT_R - 36, '#ff5f5f');
      }
      break;
    case 'race': tap(); break;
    case 'result':
      if (stateT > 1.0) {
        Sound.select();
        if (winner === 'rabbit') { round < ROUNDS.length - 1 ? goIntro(round + 1) : goEnding(); }
        else goCountdown();
      }
      break;
    case 'ending': if (stateT > 2.0) { Sound.select(); goTitle(); } break;
  }
}
function pressJump() {
  Sound.init();
  const R = rabbit;
  if (state === 'race' && R.jumpT < 0 && R.stun <= 0 && !R.finished) { R.jumpT = 0; Sound.jump(); }
}
function tap() {
  const R = rabbit;
  if (R.finished || R.stun > 0) return;
  R.v = Math.min(VMAX, R.v + IMPULSE);
  Sound.step(R.v / VMAX);
  if (R.jumpT < 0) dust(R.x * PPM - 6, FOOT_R, 2);
}

addEventListener('keydown', e => {
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) pressRun(); }
  else if (e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); if (!e.repeat) pressJump(); }
  else if (e.code === 'Enter') { if (!e.repeat && state !== 'race' && state !== 'countdown') pressRun(); }
  else if (e.code === 'KeyM') { Sound.init(); updateMuteBtn(Sound.toggle()); }
  else if (e.code === 'Escape') { if (state !== 'title') goTitle(); }
});
view.addEventListener('pointerdown', e => {
  e.preventDefault();
  if (isTouch && state === 'race') {
    const r = view.getBoundingClientRect();
    if ((e.clientX - r.left) / r.width > 0.6) pressJump(); else pressRun();
  } else pressRun();
});
const bindBtn = (id, fn) => document.getElementById(id).addEventListener('pointerdown', e => { e.preventDefault(); fn(); });
bindBtn('btnRun', pressRun);
bindBtn('btnJump', () => (state === 'race' ? pressJump() : pressRun()));
const muteBtn = document.getElementById('mute');
function updateMuteBtn(m) { muteBtn.textContent = m ? '♪ SOUND OFF' : '♪ SOUND ON'; }
updateMuteBtn(Sound.muted);
muteBtn.addEventListener('click', () => { Sound.init(); updateMuteBtn(Sound.toggle()); muteBtn.blur(); });
document.addEventListener('visibilitychange', () => Sound.suspend(document.hidden));

// ================= 파티클 / 팝업 =================
function dust(x, y, n) {
  for (let i = 0; i < n; i++) parts.push({ x, y: y - 1, vx: -rand(20, 70), vy: -rand(5, 30), g: 60,
    life: 0.35, max: 0.35, col: pick(['#f3c7a8', '#e8a888', '#ffffff']), sz: 2 });
}
function splat(x, y, col) {
  for (let i = 0; i < 14; i++) parts.push({ x, y, vx: rand(-80, 80), vy: rand(-110, -20), g: 300,
    life: 0.7, max: 0.7, col: pick([col, PAL.y, PAL.l]), sz: 2 });
}
function confetti(n) {
  for (let i = 0; i < n; i++) parts.push({ scr: true, x: rand(0, W), y: rand(-60, -4), vx: rand(-20, 20), vy: rand(30, 80),
    g: 10, life: rand(2, 3.5), max: 3.5, col: pick(['#ff5fa2', '#ffe14d', '#5fd7ff', '#7dff7a', '#ffffff', '#ff8a3d']), sz: 2, wob: rand(0, 6) });
}
function pop(s, x, y, col, size = 12) { pops.push({ s, x, y, col, t: 1.2, size }); }
function updateParts(dt) {
  for (const p of parts) {
    p.x += p.vx * dt + (p.wob ? Math.sin(animT * 4 + p.wob) * 0.4 : 0);
    p.y += p.vy * dt; p.vy += p.g * dt; p.life -= dt;
  }
  parts = parts.filter(p => p.life > 0 && p.y < H + 10);
  for (const p of pops) { p.y -= 22 * dt; p.t -= dt; }
  pops = pops.filter(p => p.t > 0);
}

// ================= 레이스 로직 =================
const jumpH = R => (R.jumpT < 0 ? 0 : Math.sin(Math.PI * R.jumpT / JUMP_DUR) * JUMP_H);

function hitRabbit(msg) {
  const R = rabbit;
  R.stun = 0.7; R.v *= 0.25; R.jumpT = -1;
  shake = 4; Sound.hit();
  pop(msg, R.x * PPM, FOOT_R - 36, '#ff5f5f');
}
function spawnYuzu() {
  const R = rabbit, C = capy;
  let land = R.x + R.v * 0.9 + rand(4, 7);
  for (const h of hurdles) if (Math.abs(land - h.x) < 2.5) land = h.x + 2.6;
  if (land > FINISH - 3) return;
  yuzus.push({ fly: true, t: 0, dur: 0.9, x0: C.x + 0.3, x1: land, x: C.x, passed: false, dead: false });
  C.throwAnim = 0.35;
  Sound.throw();
  pop('에잇!', C.x * PPM, FOOT_C - 34, '#ffa21f', 10);
}

function updateRace(dt) {
  const cfg = ROUNDS[round], R = rabbit, C = capy;
  const live = state === 'race';
  raceT += dt;

  // --- 토끼 ---
  if (R.stun > 0) R.stun -= dt;
  R.v -= R.v * DECAY * dt;
  if (R.finished) R.v = Math.max(0, R.v - 5 * dt);
  if (R.v < 0.02) R.v = 0;
  R.x += R.v * dt;
  R.anim += R.v * dt * 1.4;
  if (R.jumpT >= 0) { R.jumpT += dt; if (R.jumpT >= JUMP_DUR) { R.jumpT = -1; dust(R.x * PPM, FOOT_R, 4); } }

  // --- 카피바라 ---
  let target = cfg.top * (1 + 0.04 * Math.sin(raceT * 1.3 + 1));
  const gap = C.x - R.x;
  if (!R.finished && !C.finished) { if (gap > 7) target *= 0.9; else if (gap < -7) target *= 1.08; }
  if (cfg.yawn && !C.didYawn && C.x >= 50) {
    C.didYawn = true; C.yawn = 0.9;
    pop('하암~ zZ', C.x * PPM, FOOT_C - 34, '#bfe3ff', 10);
  }
  if (C.yawn > 0) { C.yawn -= dt; target = 0; }
  if (C.finished) target = 0;
  C.v += (target - C.v) * Math.min(1, cfg.accel * dt);
  C.x += C.v * dt;
  C.anim += C.v * dt * 1.1;
  if (C.hop >= 0) { C.hop += dt; if (C.hop > 0.5) C.hop = -1; }
  else for (const h of hurdles) {
    const dx = h.x - C.x;
    if (!h.capyHop && dx > 0 && dx < C.v * 0.25) { h.capyHop = true; C.hop = 0; break; }
  }
  if (C.throwAnim > 0) C.throwAnim -= dt;
  if (live && cfg.throwMin && !R.finished && !C.finished) {
    C.throwT -= dt;
    if (C.throwT <= 0) {
      C.throwT = rand(cfg.throwMin, cfg.throwMax);
      if (Math.abs(gap) < 16 && R.x < FINISH - 14) spawnYuzu();
    }
  }

  // --- 유자 폭탄 ---
  for (const y of yuzus) {
    if (y.fly) {
      y.t += dt; y.x = lerp(y.x0, y.x1, Math.min(1, y.t / y.dur));
      if (y.t >= y.dur) { y.fly = false; y.x = y.x1; Sound.plop(); }
    } else y.x -= 0.5 * dt;
  }

  // --- 충돌 ---
  const jh = jumpH(R);
  if (R.stun <= 0 && !R.finished) {
    for (const y of yuzus) {
      if (y.fly || y.dead) continue;
      if (Math.abs(y.x - R.x) < 0.45 && jh < 8) { y.dead = true; hitRabbit('유자 쾅!'); splat(y.x * PPM, FOOT_R - 3, PAL.o); }
      else if (!y.passed && R.x > y.x + 0.5) { y.passed = true; Sound.nice(); pop('NICE!', R.x * PPM, FOOT_R - 36, '#7dff7a', 10); }
    }
    for (const h of hurdles) {
      if (h.down) continue;
      if (Math.abs(h.x - R.x) < 0.35 && jh < 11) { h.down = true; hitRabbit('허들 쿵!'); Sound.clank(); }
      else if (!h.passed && R.x > h.x + 0.4) { h.passed = true; Sound.nice(); pop('NICE!', R.x * PPM, FOOT_R - 36, '#7dff7a', 10); }
    }
  }
  yuzus = yuzus.filter(y => !y.dead && (y.fly || y.x > R.x - 6));

  // --- 결승 ---
  if (!R.finished && R.x >= FINISH) { R.finished = true; R.time = raceT - (R.x - FINISH) / Math.max(R.v, 0.1); }
  if (!C.finished && C.x >= FINISH) { C.finished = true; C.time = raceT - (C.x - FINISH) / Math.max(C.v, 0.1); }
  if (!winner && (R.finished || C.finished)) {
    winner = R.finished && C.finished ? (R.time <= C.time ? 'rabbit' : 'capy') : (R.finished ? 'rabbit' : 'capy');
    Sound.cheer();
    if (winner === 'capy') pop('카피 1등~ 후훗', C.x * PPM, FOOT_C - 34, '#ffe14d', 10);
    else { pop('1등!!', R.x * PPM, FOOT_R - 36, '#ffe14d'); confetti(30); }
  }
  if (R.finished && C.finished && !photo && Math.abs(R.time - C.time) < 0.1) photo = true;

  if (live) {
    if (R.finished) {
      if (finishT === 0) Sound.stop();
      finishT += dt;
      if (finishT > 2.0) toResult();
    } else if (C.finished) {
      capyWait += dt;
      if (capyWait > 3.5) toResult();
    }
  }
  camX = R.x * PPM - RSX;
}

function update(dt) {
  stateT += dt; animT += dt;
  if (shake > 0) shake = Math.max(0, shake - dt * 18);
  updateParts(dt);
  switch (state) {
    case 'title':
      titleCam += dt * 70;
      if (Math.random() < dt * 8) dust(titleCam + 250 - 6, FOOT_R, 1);
      break;
    case 'countdown':
      if (countPhase < 0 && stateT > 0.5) { countPhase = 0; Sound.beep(false); }
      else if (countPhase === 0 && stateT > 1.5) { countPhase = 1; Sound.beep(false); }
      else if (countPhase === 1 && stateT > 1.5 + goDelay) {
        countPhase = 2; Sound.beep(true); setState('race'); Sound.play('race');
        if (rabbit.falseStart) { rabbit.stun = 1.0; pop('페널티 1초!', rabbit.x * PPM, FOOT_R - 36, '#ff5f5f', 10); }
      }
      break;
    case 'race': case 'result':
      updateRace(dt);
      break;
    case 'ending':
      titleCam += dt * 40;
      if (Math.random() < dt * 10) parts.push({ scr: true, img: carrotSpr, x: rand(0, W), y: -8, vx: rand(-10, 10), vy: rand(30, 60),
        g: 20, life: 6, max: 6, col: '', sz: 0 });
      break;
  }
}

// ================= 그리기 헬퍼 =================
function txt(s, x, y, o = {}) {
  const size = o.size || 12;
  const fam = size % 10 === 0 ? 'Galmuri9' : 'Galmuri11';
  g.font = `${size}px "${fam}", "Galmuri11", monospace`;
  g.textAlign = o.align || 'left';
  g.textBaseline = 'top';
  x = Math.round(x); y = Math.round(y);
  if (o.outline !== false) {
    const ow = o.ow || (size >= 20 ? 2 : 1), drop = o.drop || 0;
    g.fillStyle = o.oc || PAL.k;
    for (let dx = -ow; dx <= ow; dx++) for (let dy = -ow; dy <= ow + drop; dy++) if (dx || dy) g.fillText(s, x + dx, y + dy);
  }
  g.fillStyle = o.color || '#fff';
  g.fillText(s, x, y);
}
function panel(x, y, w, h, alpha = 0.9) {
  g.fillStyle = `rgba(27,16,48,${alpha})`; g.fillRect(x, y, w, h);
  g.fillStyle = '#ff5fa2';
  g.fillRect(x, y, w, 2); g.fillRect(x, y + h - 2, w, 2); g.fillRect(x, y, 2, h); g.fillRect(x + w - 2, y, 2, h);
  g.fillStyle = '#ffe14d';
  g.fillRect(x + 3, y + 3, w - 6, 1); g.fillRect(x + 3, y + h - 4, w - 6, 1);
  g.fillRect(x + 3, y + 3, 1, h - 6); g.fillRect(x + w - 4, y + 3, 1, h - 6);
}
function tile(img, off, y) {
  const w = img.width; let x = ((off % w) + w) % w - w;
  for (; x < W; x += w) g.drawImage(img, Math.round(x), y);
}
const blink = (rate = 2) => Math.floor(animT * rate * 2) % 2 === 0;

function drawWorld(cx, cheer) {
  g.drawImage(SKY, 0, 0);
  for (const [sx, sy, ph] of STARS) if (Math.sin(animT * 2 + ph) > -0.3) { g.fillStyle = '#fff'; g.fillRect(sx, sy, 1, 1); }
  tile(M_FAR, -cx * 0.04, 54);
  tile(M_NEAR, -cx * 0.1, 68);
  tile(STANDS[Math.abs(Math.floor(animT * (cheer ? 8 : 3))) % 2], -cx * 0.5, 98);

  // 광고판 펜스
  g.fillStyle = PAL.k; g.fillRect(0, 127, W, 14);
  const sp = 96, i0 = Math.floor(cx / sp) - 1;
  for (let i = i0; i < i0 + 7; i++) {
    const x = i * sp - cx, ad = ADS[((i % 6) + 6) % 6];
    g.fillStyle = ad[1]; g.fillRect(Math.round(x + 2), 128, sp - 4, 12);
    txt(ad[0], x + sp / 2, 129, { size: 10, color: ad[2], align: 'center', outline: false });
  }

  // 트랙
  g.fillStyle = '#c94f3a'; g.fillRect(0, 141, W, 75);
  tile(TRACK, -cx, 142);
  g.fillStyle = '#f4ecff';
  g.fillRect(0, 141, W, 1); g.fillRect(0, 176, W, 1); g.fillRect(0, 211, W, 1);
  g.fillStyle = '#2f8f47'; g.fillRect(0, 212, W, 4);
  g.fillStyle = '#3fb35a'; for (let x = (-Math.round(cx) % 6 + 6) % 6; x < W; x += 6) g.fillRect(x, 212, 2, 1);

  // 거리 표시
  for (let m = 10; m < FINISH; m += 10) {
    const x = Math.round(m * PPM - cx);
    if (x < -30 || x > W + 4) continue;
    g.fillStyle = '#f4ecff'; g.fillRect(x, 142, 1, 5); g.fillRect(x, 177, 1, 5);
    txt(m + 'm', x + 3, 143, { size: 10, color: '#ffd9c9', outline: false });
  }
  // 출발선
  let x = Math.round(-cx);
  if (x > -10 && x < W + 10) { g.fillStyle = '#ffffff'; g.fillRect(x - 1, 142, 2, 69); }
  // 결승선
  x = Math.round(FINISH * PPM - cx);
  if (x > -50 && x < W + 10) {
    for (let y = 142; y < 211; y += 2) for (let c = 0; c < 3; c++) {
      g.fillStyle = ((y / 2 + c) % 2) ? '#ffffff' : PAL.k; g.fillRect(x + c * 2, y, 2, 2);
    }
    g.fillStyle = '#f4ecff'; g.fillRect(x + 2, 92, 2, 50);
    g.fillStyle = PAL.y; g.fillRect(x + 4, 92, 40, 14);
    for (let c = 0; c < 20; c++) { g.fillStyle = c % 2 ? '#fff' : PAL.k; g.fillRect(x + 4 + c * 2, 92, 2, 2); }
    txt('GOAL', x + 24, 95, { size: 10, color: PAL.e, align: 'center', outline: false });
  }
}
function shadow(sx, foot, w, h) {
  const ww = Math.max(4, Math.round(w * (1 - h / 60)));
  g.fillStyle = 'rgba(30,5,30,0.35)';
  g.fillRect(Math.round(sx - ww / 2), foot - 1, ww, 2);
  g.fillRect(Math.round(sx - ww / 2) + 2, foot - 2, ww - 4, 1);
}
function drawRabbit(sx, foot, frame, jh, rot) {
  shadow(sx, foot, 14, jh);
  const img = rabbitFrames[frame];
  if (rot) {
    g.save(); g.translate(Math.round(sx), Math.round(foot - 9 - jh)); g.rotate(rot);
    g.drawImage(img, -9, -9); g.restore();
  } else g.drawImage(img, Math.round(sx - 9), Math.round(foot - 18 - jh));
}
function drawCapy(sx, foot, frame, hop, hat, showHat = true, scale = 1) {
  if (scale === 1) shadow(sx, foot, 24, hop);
  const x0 = Math.round(sx - 13 * scale), y0 = Math.round(foot - (15 + hop) * scale);
  g.drawImage(capyFrames[frame], x0, y0, 26 * scale, 15 * scale);
  if (showHat) {
    const img = hat === 'crown' ? crownSpr : yuzuSpr, hx = hat === 'crown' ? 15 : 16;
    g.drawImage(img, x0 + hx * scale, y0 - 5 * scale, img.width * scale, img.height * scale);
  }
}
function drawHurdle(sx, foot, down) {
  sx = Math.round(sx); if (sx < -20 || sx > W + 20) return;
  if (!down) {
    g.fillStyle = '#e8e0f0'; g.fillRect(sx - 5, foot - 13, 1, 13); g.fillRect(sx + 4, foot - 13, 1, 13);
    g.fillStyle = '#ffffff'; g.fillRect(sx - 6, foot - 15, 12, 3);
    g.fillStyle = PAL.r; g.fillRect(sx - 6, foot - 15, 3, 3); g.fillRect(sx, foot - 15, 3, 3);
    g.fillStyle = PAL.k; g.fillRect(sx - 6, foot - 12, 12, 1); g.fillRect(sx - 7, foot - 1, 4, 1); g.fillRect(sx + 3, foot - 1, 4, 1);
  } else {
    g.fillStyle = '#ffffff'; g.fillRect(sx - 2, foot - 3, 14, 3);
    g.fillStyle = PAL.r; g.fillRect(sx + 1, foot - 3, 3, 3); g.fillRect(sx + 7, foot - 3, 3, 3);
  }
}
function drawParts(cx) {
  for (const p of parts) {
    const x = p.scr ? p.x : p.x - cx;
    if (p.img) { g.drawImage(p.img, Math.round(x), Math.round(p.y)); continue; }
    g.globalAlpha = Math.min(1, p.life / p.max * 2);
    g.fillStyle = p.col; g.fillRect(Math.round(x), Math.round(p.y), p.sz, p.sz);
  }
  g.globalAlpha = 1;
  for (const p of pops) txt(p.s, p.x - cx, p.y, { size: p.size, color: p.col, align: 'center' });
}
function bubble(x, y, w, lines) {
  const h = 8 + lines.length * 13;
  g.fillStyle = PAL.k; g.fillRect(x - 1, y - 1, w + 2, h + 2);
  g.fillStyle = '#fff'; g.fillRect(x, y, w, h);
  g.fillStyle = PAL.k; g.fillRect(x - 6, y + 10, 6, 1); g.fillRect(x - 6, y + 10, 1, 4);
  g.fillStyle = '#fff'; g.fillRect(x - 5, y + 11, 5, 2);
  lines.forEach((l, i) => txt(l, x + 6, y + 5 + i * 13, { size: 10, color: PAL.k, outline: false }));
}

// ================= 장면 그리기 =================
function drawRaceScene(cx) {
  const R = rabbit, C = capy, cfg = ROUNDS[round];
  drawWorld(cx, !!winner);
  for (const h of hurdles) drawHurdle(h.x * PPM - cx, FOOT_C, false);

  // 카피바라
  const csx = C.x * PPM - cx;
  const chop = C.hop >= 0 ? Math.sin(Math.PI * C.hop / 0.5) * 18 : 0;
  const cf = C.v < 0.2 ? 0 : Math.floor(C.anim) % 2;
  drawCapy(csx, FOOT_C, cf, chop, cfg.hat, C.throwAnim <= 0);
  if (C.yawn > 0 && blink(3)) txt('Z', csx + 14, FOOT_C - 30, { size: 10, color: '#bfe3ff' });

  for (const h of hurdles) drawHurdle(h.x * PPM - cx, FOOT_R, h.down);

  // 땅에 떨어진 유자 & 착지 그림자
  for (const y of yuzus) {
    if (y.fly) {
      const p = y.t / y.dur, sx = y.x1 * PPM - cx, w = Math.round(3 + p * 7);
      g.fillStyle = 'rgba(30,5,30,0.45)'; g.fillRect(Math.round(sx - w / 2), FOOT_R - 1, w, 2);
    } else {
      const sx = y.x * PPM - cx;
      g.drawImage(yuzuSpr, Math.round(sx - 3), FOOT_R - 6);
      if (!y.passed && y.x - R.x > 0 && y.x - R.x < 7 && blink(4)) txt('!', sx, FOOT_R - 20, { size: 12, color: PAL.y, align: 'center' });
    }
  }

  // 토끼
  const rsx = R.x * PPM - cx;
  let jh = jumpH(R), frame, rot = 0;
  if (R.stun > 0 && state !== 'countdown') { frame = 1; rot = -0.45 + Math.sin(animT * 30) * 0.15; }
  else if (R.jumpT >= 0) frame = 3;
  else if (R.finished && R.v < 1.5 && winner === 'rabbit') { frame = 3; jh = Math.abs(Math.sin(animT * 8)) * 8; }
  else if (state === 'countdown') frame = 2;
  else frame = R.v < 0.1 ? 1 : RUN_SEQ[Math.floor(R.anim) % 4];
  drawRabbit(rsx, FOOT_R, frame, jh, rot);
  if (R.stun > 0 && state !== 'countdown') for (let i = 0; i < 3; i++) {
    const a = animT * 8 + i * 2.1;
    g.fillStyle = PAL.y; g.fillRect(Math.round(rsx + Math.cos(a) * 9), Math.round(FOOT_R - 22 + Math.sin(a) * 3), 2, 2);
  }

  // 날아가는 유자
  for (const y of yuzus) if (y.fly) {
    const p = Math.min(1, y.t / y.dur);
    const sx = y.x * PPM - cx, sy = lerp(FOOT_C - 20, FOOT_R - 6, p) - Math.sin(Math.PI * p) * 50;
    g.drawImage(yuzuSpr, Math.round(sx - 3), Math.round(sy));
  }

  // 스피드 라인
  if (R.v > 9 && !R.finished) {
    g.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 5; i++) g.fillRect(Math.floor(rand(0, W)), Math.floor(rand(142, 210)), Math.floor(rand(16, 40)), 1);
  }

  // 화면 밖 카피 표시
  if (csx > W + 6) txt('카피 ▶ +' + (C.x - R.x).toFixed(1) + 'm', W - 4, 150, { size: 10, align: 'right', color: PAL.y });
  else if (csx < -16) txt('◀ 카피 -' + (R.x - C.x).toFixed(1) + 'm', 4, 150, { size: 10, color: '#bfe3ff' });

  drawParts(cx);
}

function drawHUD() {
  const R = rabbit, C = capy;
  g.fillStyle = 'rgba(13,6,32,0.8)'; g.fillRect(0, 0, W, 20);
  g.fillStyle = '#ff5fa2'; g.fillRect(0, 20, W, 1);
  txt(ROUNDS[round].short, 4, 4, { color: '#ff9fd0' });
  const t = R.finished ? R.time : (state === 'countdown' ? 0 : raceT);
  txt('TIME ' + fmt(t), 26, 4, { color: PAL.y });

  // 진행 바
  const x0 = 126, x1 = 262;
  g.fillStyle = '#4a2f7a'; g.fillRect(x0, 9, x1 - x0, 3);
  g.fillStyle = '#7d5ab8'; for (let m = 0; m <= 100; m += 10) g.fillRect(Math.round(lerp(x0, x1, m / 100)), 8, 1, 5);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) { g.fillStyle = (c + r) % 2 ? '#fff' : PAL.k; g.fillRect(x1 + 1 + c * 2, 5 + r * 2, 2, 2); }
  const cpx = Math.round(lerp(x0, x1, Math.min(1, C.x / FINISH)));
  g.fillStyle = PAL.k; g.fillRect(cpx - 3, 2, 7, 5); g.fillStyle = PAL.b; g.fillRect(cpx - 2, 3, 5, 3);
  const rpx = Math.round(lerp(x0, x1, Math.min(1, R.x / FINISH)));
  g.fillStyle = PAL.k; g.fillRect(rpx - 3, 13, 7, 6); g.fillStyle = '#fff'; g.fillRect(rpx - 2, 14, 5, 4);
  g.fillStyle = PAL.p; g.fillRect(rpx - 1, 11, 1, 3); g.fillRect(rpx + 1, 11, 1, 3);

  // 스피드 미터
  txt('SPD', 276, 4, { color: '#5fd7ff' });
  const lit = Math.round(R.v / VMAX * 10);
  const cols = ['#47c94a', '#47c94a', '#7dff7a', '#7dff7a', '#ffe14d', '#ffe14d', '#ffa21f', '#ffa21f', '#ff3b5c', '#ff3b5c'];
  for (let i = 0; i < 10; i++) { g.fillStyle = i < lit ? cols[i] : '#3a2a5a'; g.fillRect(301 + i * 8, 5, 6, 11); }
}

function drawTitle() {
  drawWorld(titleCam, false);
  const rf = RUN_SEQ[Math.floor(animT * 13) % 4];
  drawCapy(70 + Math.sin(animT * 1.3) * 12, FOOT_C, Math.floor(animT * 9) % 2, 0, 'yuzu');
  drawRabbit(250, FOOT_R, rf, 0, 0);
  drawParts(titleCam);

  // 로고
  const wob = Math.round(Math.sin(animT * 3) * 2);
  txt('BUNNY DASH!', W / 2, 14 + wob, { size: 36, color: '#ffe14d', align: 'center', ow: 3, oc: '#ff3b8a', drop: 2 });
  txt('BUNNY DASH!', W / 2, 14 + wob, { size: 36, color: blink(1) ? '#ffe14d' : '#fff27a', align: 'center', outline: false });
  txt('토끼  vs  카피바라 대마왕', W / 2, 56, { size: 12, color: '#fff', align: 'center', oc: '#5a1a86', ow: 1, drop: 1 });

  panel(56, 74, 272, 50, 0.82);
  txt('카피바라 대마왕이 마을 당근을 몽땅 훔쳐갔다!', W / 2, 80, { size: 10, color: '#fff', align: 'center', outline: false });
  txt('100m 달리기 3판 승부로 되찾아라!', W / 2, 93, { size: 10, color: '#fff', align: 'center', outline: false });
  txt(isTouch ? 'RUN 연타: 달리기   JUMP: 점프' : 'SPACE 연타: 달리기   ↑: 점프   M: 소리', W / 2, 108, { size: 10, color: '#5fd7ff', align: 'center', outline: false });

  if (blink(1.5)) txt(isTouch ? '- TAP TO START -' : '- PRESS SPACE -', W / 2, 152, { size: 12, color: PAL.y, align: 'center' });
  if (best.total != null) txt('BEST TOTAL ' + fmt(best.total) + 's', W - 4, 4, { size: 10, color: '#ffd1f0', align: 'right' });
  txt('© 2026 RETRO BUNNY CLUB', 4, 200, { size: 10, color: '#ffd9c9', outline: false });
}

function drawIntro() {
  const cfg = ROUNDS[round];
  drawRaceScene(-RSX);
  g.fillStyle = 'rgba(10,4,24,0.55)'; g.fillRect(0, 0, W, H);
  panel(36, 24, 312, 160);
  txt(cfg.title, W / 2, 32, { size: 24, color: '#ff7eb6', align: 'center', drop: 1 });
  txt(cfg.place, W / 2, 62, { size: 12, color: PAL.y, align: 'center' });
  // 카피 초상화 (3배)
  const bob = Math.round(Math.sin(animT * 3) * 1.5);
  drawCapy(100, 136 + bob, Math.floor(animT * 2) % 2, 0, cfg.hat, true, 3);
  bubble(160, 90, 172, cfg.taunt);
  txt(cfg.tip, W / 2, 144, { size: 10, color: '#5fd7ff', align: 'center' });
  if (best.r[round] != null) txt('BEST ' + fmt(best.r[round]) + 's', 334, 34, { size: 10, color: '#ffd1f0', align: 'right', outline: false });
  if (blink(1.5) && stateT > 0.4) txt(isTouch ? 'TAP ▶ 준비!' : 'SPACE ▶ 준비!', W / 2, 162, { size: 12, color: '#fff', align: 'center' });
}

function drawCountdown() {
  drawRaceScene(camX);
  drawHUD();
  panel(132, 34, 120, 62, 0.88);
  const lamp = (i, col, on) => {
    const x = 156 + i * 30, y = 44;
    g.fillStyle = PAL.k; g.fillRect(x - 1, y - 1, 16, 16);
    g.fillStyle = on ? col : '#3a2a5a'; g.fillRect(x, y + 2, 14, 10); g.fillRect(x + 2, y, 10, 14);
    if (on) { g.fillStyle = '#fff'; g.fillRect(x + 3, y + 3, 3, 2); }
  };
  lamp(0, '#ff3b5c', countPhase >= 0); lamp(1, '#ffe14d', countPhase >= 1); lamp(2, '#7dff7a', false);
  const word = countPhase === 0 ? 'READY' : countPhase === 1 ? 'SET...' : '';
  if (word) txt(word, W / 2, 64, { size: 24, color: '#fff', align: 'center' });
  if (round === 0) txt('GO! 신호 전에 누르면 부정출발!', W / 2, 104, { size: 10, color: '#ffd1f0', align: 'center' });
}

function drawRace() {
  drawRaceScene(camX);
  drawHUD();
  if (stateT < 0.9) txt('GO!!', W / 2 + Math.round(rand(-1, 1)), 46, { size: 36, color: '#7dff7a', align: 'center', ow: 3, drop: 2 });
  else if (raceT < 4 && rabbit.v < 4 && blink(3)) txt(isTouch ? 'RUN 연타!!' : 'SPACE 연타!!', W / 2, 52, { size: 24, color: '#ff7eb6', align: 'center' });
  if (rabbit.finished) {
    txt('FINISH!', W / 2, 46, { size: 36, color: PAL.y, align: 'center', ow: 3, drop: 2 });
    if (photo) txt('PHOTO FINISH!', W / 2, 86, { size: 12, color: '#5fd7ff', align: 'center' });
  }
}

function drawResult() {
  drawRaceScene(camX);
  drawHUD();
  g.fillStyle = 'rgba(10,4,24,0.45)'; g.fillRect(0, 21, W, H);
  const win = winner === 'rabbit', R = rabbit, C = capy;
  panel(56, 32, 272, 150);
  if (win) {
    txt('YOU WIN!', W / 2, 40, { size: 36, color: blink(2) ? PAL.y : '#fff', align: 'center', ow: 3, oc: '#ff3b8a', drop: 2 });
    drawRabbit(96, 120, 3, Math.abs(Math.sin(animT * 8)) * 6, 0);
  } else {
    txt('YOU LOSE...', W / 2, 40, { size: 36, color: '#8ab4ff', align: 'center', ow: 3, drop: 2 });
    drawCapy(100, 122, 0, 0, ROUNDS[round].hat, true, 2);
    bubble(150, 84, 162, loseLine);
  }
  const ty = win ? 86 : 122;
  if (win) {
    txt('토끼   ' + fmt(R.time) + '초', 132, ty, { size: 12, color: '#fff' });
    txt('카피   ' + fmt(C.time) + '초', 132, ty + 15, { size: 12, color: '#e0b48a' });
    txt('차이  -' + (C.time - R.time).toFixed(2) + '초', 132, ty + 30, { size: 10, color: '#7dff7a' });
    if (newRecord && blink(3)) txt('NEW RECORD!', 290, ty + 30, { size: 10, color: '#ff7eb6', align: 'center' });
  } else {
    txt('토끼 ' + fmt(R.time) + '초   카피 ' + fmt(C.time) + '초', W / 2, ty, { size: 10, color: '#fff', align: 'center' });
    txt('딱 ' + Math.max(0.01, (R.time ?? (C.time + 1)) - C.time).toFixed(2) + '초 차이! 더 빨리 연타!', W / 2, ty + 14, { size: 10, color: '#ffd1f0', align: 'center' });
  }
  if (photo) txt('PHOTO FINISH!', W / 2, 140, { size: 10, color: '#5fd7ff', align: 'center' });
  const next = win ? (round < ROUNDS.length - 1 ? '다음 라운드' : '엔딩 보기') : '재도전';
  if (stateT > 1.0 && blink(1.5)) txt((isTouch ? 'TAP ▶ ' : 'SPACE ▶ ') + next, W / 2, 158, { size: 12, color: PAL.y, align: 'center' });
}

function drawEnding() {
  drawWorld(titleCam, true);
  drawCapy(84, FOOT_C, 0, 0, 'crown');
  txt('다음엔 안 봐준다~', 84, FOOT_C - 34, { size: 10, color: '#e0b48a', align: 'center' });
  // 당근 더미
  for (let i = 0; i < 9; i++) g.drawImage(carrotSpr, 248 + (i % 5) * 7 + (i > 4 ? 4 : 0), FOOT_R - 8 - (i > 4 ? 6 : 0));
  drawRabbit(226, FOOT_R, 3, Math.abs(Math.sin(animT * 7)) * 10, 0);
  drawParts(titleCam);

  panel(48, 22, 288, 102, 0.86);
  txt('CONGRATULATIONS!', W / 2, 30, { size: 24, color: blink(2) ? PAL.y : '#ff7eb6', align: 'center', drop: 1 });
  txt('당근을 모두 되찾았다! 토끼 만세!', W / 2, 58, { size: 12, color: '#fff', align: 'center' });
  const total = results.reduce((a, b) => a + b, 0);
  txt('TOTAL ' + fmt(total) + '초', W / 2, 76, { size: 12, color: PAL.y, align: 'center' });
  txt(newTotal ? '★ 최고 기록 갱신! ★' : 'BEST ' + fmt(best.total) + '초', W / 2, 92, { size: 10, color: newTotal ? '#ff7eb6' : '#ffd1f0', align: 'center' });
  if (stateT > 2.0 && blink(1.5)) txt(isTouch ? 'TAP ▶ 타이틀로' : 'SPACE ▶ 타이틀로', W / 2, 106, { size: 10, color: '#5fd7ff', align: 'center' });
}

function render() {
  g.save();
  if (shake > 0) g.translate(Math.round(rand(-shake, shake)), Math.round(rand(-shake, shake)));
  switch (state) {
    case 'title': drawTitle(); break;
    case 'intro': drawIntro(); break;
    case 'countdown': drawCountdown(); break;
    case 'race': drawRace(); break;
    case 'result': drawResult(); break;
    case 'ending': drawEnding(); break;
  }
  g.restore();
  vctx.imageSmoothingEnabled = false;
  vctx.drawImage(buf, 0, 0, view.width, view.height);
}

// ================= 루프 =================
resetRace();
Sound.play('title');
if (document.fonts && document.fonts.load) {
  document.fonts.load('12px "Galmuri11"', '가A');
  document.fonts.load('10px "Galmuri9"', '가A');
}
let last = performance.now();
function loop(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  update(dt);
  render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// 디버그/테스트용 훅
window.__bunny = { get state() { return state; }, get rabbit() { return rabbit; }, get capy() { return capy; },
  get round() { return round; }, get winner() { return winner; } };
})();
