// Oyun motoru: giriş, güncelleme, çizim döngüsü

const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const WORLD_W = 2400, WORLD_H = 1600;
let SW = 0, SH = 0, DPR = 1, SCALE = 1, UI = 1;
let SAFE = { t: 0, r: 0, b: 0, l: 0 };
let G = null;
let autoAim = Store.get('autoAim', false);

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  SW = window.innerWidth; SH = window.innerHeight;
  canvas.width = Math.round(SW * DPR); canvas.height = Math.round(SH * DPR);
  canvas.style.width = SW + 'px'; canvas.style.height = SH + 'px';
  SCALE = Math.min(SW, SH) / 640;
  UI = clamp(Math.min(SW, SH) / 480, 0.75, 1.35);
  const cs = getComputedStyle(document.getElementById('safe'));
  SAFE = { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 };
}
window.addEventListener('resize', resize);
resize();

/* ---------------- GİRİŞ (dokunmatik + klavye + fare) ---------------- */
const Input = {
  left: null, right: null, keys: {},
  mouse: { x: 0, y: 0, down: false, used: false },
  stickMax() { return 62 * UI; },
  vec(s) {
    if (!s) return { x: 0, y: 0, m: 0 };
    const dx = s.x - s.ox, dy = s.y - s.oy, len = Math.hypot(dx, dy), max = this.stickMax();
    if (len < 1) return { x: 0, y: 0, m: 0 };
    const m = Math.min(1, len / max);
    return { x: dx / len * m, y: dy / len * m, m };
  },
  move() {
    const v = this.vec(this.left);
    let kx = 0, ky = 0;
    const k = this.keys;
    if (k.KeyA || k.ArrowLeft) kx -= 1;
    if (k.KeyD || k.ArrowRight) kx += 1;
    if (k.KeyW || k.ArrowUp) ky -= 1;
    if (k.KeyS || k.ArrowDown) ky += 1;
    if (kx || ky) { const l = Math.hypot(kx, ky); return { x: kx / l, y: ky / l, m: 1 }; }
    return v;
  },
  aim() { return this.vec(this.right); },
  reset() { this.left = this.right = null; this.keys = {}; this.mouse.down = false; },
};

function followStick(s) {
  const dx = s.x - s.ox, dy = s.y - s.oy, len = Math.hypot(dx, dy), max = Input.stickMax();
  if (len > max) { s.ox = s.x - dx / len * max; s.oy = s.y - dy / len * max; }
}

canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  SFX.init();
  Input.mouse.used = false;
  for (const t of e.changedTouches) {
    const s = { id: t.identifier, ox: t.clientX, oy: t.clientY, x: t.clientX, y: t.clientY };
    if (t.clientX < SW / 2) { if (!Input.left) Input.left = s; }
    else if (!Input.right) Input.right = s;
  }
}, { passive: false });
canvas.addEventListener('touchmove', (e) => {
  e.preventDefault();
  for (const t of e.changedTouches) {
    for (const s of [Input.left, Input.right]) {
      if (s && s.id === t.identifier) { s.x = t.clientX; s.y = t.clientY; followStick(s); }
    }
  }
}, { passive: false });
const endTouch = (e) => {
  for (const t of e.changedTouches) {
    if (Input.left && Input.left.id === t.identifier) Input.left = null;
    if (Input.right && Input.right.id === t.identifier) Input.right = null;
  }
};
canvas.addEventListener('touchend', endTouch);
canvas.addEventListener('touchcancel', endTouch);

canvas.addEventListener('mousemove', (e) => { Input.mouse.x = e.clientX; Input.mouse.y = e.clientY; Input.mouse.used = true; });
canvas.addEventListener('mousedown', (e) => { SFX.init(); Input.mouse.down = true; Input.mouse.used = true; Input.mouse.x = e.clientX; Input.mouse.y = e.clientY; });
window.addEventListener('mouseup', () => { Input.mouse.down = false; });
window.addEventListener('keydown', (e) => {
  Input.keys[e.code] = true;
  if ((e.code === 'Escape' || e.code === 'KeyP') && G && G.phase !== 'ended') UI_API.togglePause();
});
window.addEventListener('keyup', (e) => { Input.keys[e.code] = false; });
window.addEventListener('blur', () => Input.reset());
document.addEventListener('visibilitychange', () => { if (document.hidden && G && !G.paused && G.phase !== 'ended') UI_API.togglePause(); });

/* ---------------- HARİTA ---------------- */
function overlaps(a, b, m) {
  return a.x < b.x + b.w + m && a.x + a.w + m > b.x && a.y < b.y + b.h + m && a.y + a.h + m > b.y;
}

function buildMap(levelIdx) {
  const rng = seededRandom(levelIdx * 7919 + 17);
  const spawn = { x: WORLD_W / 2, y: WORLD_H / 2 };
  const blocks = [];
  const safeZone = { x: spawn.x - 170, y: spawn.y - 170, w: 340, h: 340 };

  const place = (w, h, extra) => {
    for (let tries = 0; tries < 60; tries++) {
      const r = { x: 80 + rng() * (WORLD_W - 160 - w), y: 80 + rng() * (WORLD_H - 160 - h), w, h, ...extra };
      if (overlaps(r, safeZone, 0)) continue;
      if (blocks.some((b) => overlaps(r, b, 70))) continue;
      blocks.push(r);
      return r;
    }
    return null;
  };

  for (let i = 0; i < 20; i++) {
    const long = 90 + rng() * 190, short = 50 + rng() * 40;
    if (rng() < 0.5) place(long, short, {}); else place(short, long, {});
  }
  for (let i = 0; i < 16; i++) place(46, 46, { crate: true, hp: 25, flash: 0 });

  const freeSpot = (minFromSpawn) => {
    for (let tries = 0; tries < 200; tries++) {
      const p = { x: 120 + rng() * (WORLD_W - 240), y: 120 + rng() * (WORLD_H - 240) };
      if (Math.hypot(p.x - spawn.x, p.y - spawn.y) < minFromSpawn) continue;
      if (blocks.some((b) => overlaps({ x: p.x - 40, y: p.y - 50, w: 80, h: 90 }, b, 10))) continue;
      return p;
    }
    return { x: 200, y: 200 };
  };

  const colors = ['#e91e63', '#03a9f4', '#ffc107'];
  const hostages = [];
  for (let i = 0; i < 3; i++) {
    let p;
    do { p = freeSpot(520); } while (hostages.some((h) => Math.hypot(h.x - p.x, h.y - p.y) < 400) && hostages.length < 3 && rng() < 0.95);
    hostages.push({ x: p.x, y: p.y, freed: false, fade: 1.5, color: colors[i] });
  }

  const decor = [];
  for (let i = 0; i < 260; i++) decor.push({ x: rng() * WORLD_W, y: rng() * WORLD_H, k: rng() });

  return { spawn, blocks, hostages, decor };
}

function pushOutOfBlocks(o, blocks) {
  for (const b of blocks) {
    const nx = clamp(o.x, b.x, b.x + b.w), ny = clamp(o.y, b.y, b.y + b.h);
    const dx = o.x - nx, dy = o.y - ny;
    const d2 = dx * dx + dy * dy;
    if (d2 >= o.r * o.r) continue;
    if (d2 > 0.0001) {
      const d = Math.sqrt(d2), push = o.r - d;
      o.x += dx / d * push; o.y += dy / d * push;
    } else {
      // merkez bloğun içinde: en kısa yoldan dışarı it
      const left = o.x - b.x, right = b.x + b.w - o.x, top = o.y - b.y, bottom = b.y + b.h - o.y;
      const m = Math.min(left, right, top, bottom);
      if (m === left) o.x = b.x - o.r; else if (m === right) o.x = b.x + b.w + o.r;
      else if (m === top) o.y = b.y - o.r; else o.y = b.y + b.h + o.r;
    }
  }
  o.x = clamp(o.x, o.r, WORLD_W - o.r);
  o.y = clamp(o.y, o.r, WORLD_H - o.r);
}

function pointInBlock(x, y, blocks) {
  for (const b of blocks) if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) return b;
  return null;
}

/* ---------------- OYUN KURULUMU ---------------- */
let nextId = 1;

function newGame(levelIdx, heroId) {
  const L = LEVELS[levelIdx];
  const hero = HEROES.find((h) => h.id === heroId) || HEROES[0];
  const map = buildMap(levelIdx);
  G = {
    li: levelIdx, L, hero, map, t: 0,
    player: { x: map.spawn.x, y: map.spawn.y, r: 18, hp: hero.hp, maxHp: hero.hp, angle: 0, weapon: 'pistol', wlvl: 1, ammo: Infinity, cool: 0, inv: 0, walk: 0, hurtFlash: 0 },
    bullets: [], ebullets: [], enemies: [], parts: [], texts: [], pickups: [],
    wave: -1, queue: [], spawnT: 0, waveDelay: 1.2, boss: null, bossDone: false,
    phase: 'waves', endT: 0, banner: null, score: 0, kills: 0, shake: 0,
    cam: { x: 0, y: 0 }, paused: false, hpMult: 1 + levelIdx * 0.15, dmgMult: 0.7 + levelIdx * 0.1,
  };
  Input.reset();
  showBanner('GÖREV ' + (levelIdx + 1), L.name, 2.2);
}

function showBanner(big, small, time = 2) { G.banner = { big, small, t: time, max: time }; }

function floatText(x, y, text, color = '#fff', size = 22) { G.texts.push({ x, y, text, color, size, life: 1.1 }); }

function burst(x, y, n, colors, speed = 220, size = 5, life = 0.6) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, s = speed * (0.3 + Math.random());
    G.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: life * (0.6 + Math.random() * 0.6), max: life, r: size * (0.5 + Math.random()), color: pick(colors), kind: 'dot' });
  }
}

function explosion(x, y, scale = 1) {
  G.parts.push({ x, y, vx: 0, vy: 0, life: 0.35, max: 0.35, r: 50 * scale, color: '#fff3b0', kind: 'ring' });
  burst(x, y, 14 * scale, ['#ffd166', '#ff9f1c', '#ff6b35', '#fff'], 260 * scale, 7 * scale, 0.55);
  burst(x, y, 6 * scale, ['rgba(80,80,80,.6)', 'rgba(120,120,120,.5)'], 80, 14 * scale, 0.9);
  for (let i = 0; i < 4 * scale; i++) {
    const a = Math.random() * TAU;
    G.parts.push({ x, y, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160, life: 0.8, max: 0.8, r: 7, color: '#ffe066', kind: 'star', rot: Math.random() * TAU });
  }
  G.shake = Math.max(G.shake, 8 * scale);
}

/* ---------------- DALGALAR & DOĞMA ---------------- */
function startWave(n) {
  G.wave = n;
  const spec = G.L.waves[n];
  const list = [];
  for (const [type, count] of Object.entries(spec)) for (let i = 0; i < count; i++) list.push(type);
  for (let i = list.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [list[i], list[j]] = [list[j], list[i]]; }
  G.queue = list;
  G.spawnT = 0.5;
  showBanner('DALGA ' + (n + 1) + ' / ' + G.L.waves.length, n === G.L.waves.length - 1 ? 'Son dalga, dayan!' : 'Robotlar geliyor!', 1.8);
}

function findSpawnSpot(minD, maxD, r) {
  const p = G.player;
  for (let tries = 0; tries < 50; tries++) {
    const a = Math.random() * TAU, d = rand(minD, maxD);
    const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
    if (x < r + 20 || y < r + 20 || x > WORLD_W - r - 20 || y > WORLD_H - r - 20) continue;
    const probe = { x: x - r - 10, y: y - r - 10, w: r * 2 + 20, h: r * 2 + 20 };
    if (G.map.blocks.some((b) => overlaps(probe, b, 0))) continue;
    return { x, y };
  }
  return { x: clamp(p.x + minD, 60, WORLD_W - 60), y: clamp(p.y, 60, WORLD_H - 60) };
}

function spawnEnemy(type, at) {
  const d = ENEMIES[type];
  const pos = at || findSpawnSpot(460, 900, d.r);
  const hp = d.hp * G.hpMult;
  G.enemies.push({ id: nextId++, type, x: pos.x, y: pos.y, r: d.r, hp, maxHp: hp, angle: 0, cool: rand(1.0, 2.2), mcool: 0, flash: 0, strafe: Math.random() < 0.5 ? 1 : -1, strafeT: rand(1, 3), spawnT: 0.5 });
  G.parts.push({ x: pos.x, y: pos.y, vx: 0, vy: 0, life: 0.5, max: 0.5, r: d.r * 2, color: '#ff4d4d', kind: 'ring' });
}

function spawnBoss() {
  const type = G.L.boss, d = BOSSES[type];
  const pos = findSpawnSpot(380, 520, d.r);
  const hp = d.hp * (1 + G.li * 0.05);
  G.boss = { type, x: pos.x, y: pos.y, r: d.r, hp, maxHp: hp, angle: 0, flash: 0, state: 'move', st: 2.0, pat: 0, shots: 0, shotT: 0, spin: 0, chargeAngle: 0, contactCool: 0 };
  explosion(pos.x, pos.y, 1.6);
  SFX.boom(true);
}

/* ---------------- ATEŞ ---------------- */
function playerFire() {
  const p = G.player, w = WEAPONS[p.weapon];
  const count = w.count + Math.floor((p.wlvl - 1) * w.addCount);
  const spread = count > 1 ? Math.max(w.spread, 0.12 * (count - 1)) : 0;
  const dmg = w.dmg * G.hero.power * (1 + 0.35 * (p.wlvl - 1));
  for (let i = 0; i < count; i++) {
    const a = p.angle + (count > 1 ? (i / (count - 1) - 0.5) * spread : 0) + (Math.random() - 0.5) * w.jitter * 2;
    // namlu yerine gövdeden çıkar: dibe girmiş robotlar da vurulabilsin
    const sx = p.x + Math.cos(p.angle) * 12;
    const sy = p.y + Math.sin(p.angle) * 12;
    const speed = w.speed * (p.weapon === 'shotgun' ? rand(0.85, 1.1) : 1);
    G.bullets.push({ x: sx, y: sy, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: w.r, dmg, color: w.color, life: w.life || 1.3, pierce: !!w.pierce, explode: w.explode || 0, hits: w.pierce ? new Set() : null, kind: p.weapon });
  }
  p.cool = w.rate * (p.wlvl >= 3 ? 0.85 : 1);
  G.parts.push({ x: p.x + Math.cos(p.angle) * 36, y: p.y + Math.sin(p.angle) * 36, vx: 0, vy: 0, life: 0.06, max: 0.06, r: 10, color: '#fff3b0', kind: 'dot' });
  if (p.weapon === 'rocket') G.shake = Math.max(G.shake, 4);
  SFX.shoot(p.weapon);
  if (p.ammo !== Infinity) {
    p.ammo -= 1;
    if (p.ammo <= 0) {
      floatText(p.x, p.y - 40, 'Mermi bitti!', '#ffd166');
      p.weapon = 'pistol'; p.wlvl = 1; p.ammo = Infinity;
    }
  }
}

function enemyFire(x, y, angle, spec, big) {
  const n = spec.count || 1;
  for (let i = 0; i < n; i++) {
    const a = angle + (n > 1 ? (i / (n - 1) - 0.5) * spec.spread : 0);
    G.ebullets.push({ x: x + Math.cos(angle) * 20, y: y + Math.sin(angle) * 20, vx: Math.cos(a) * spec.speed, vy: Math.sin(a) * spec.speed, r: big ? 9 : 6, dmg: spec.dmg, life: 4 });
  }
}

/* ---------------- HASAR ---------------- */
function hurtPlayer(dmg, fromX, fromY) {
  const p = G.player;
  if (p.inv > 0 || G.phase === 'ended' || G.phase === 'lost') return;
  p.hp -= dmg * G.dmgMult;
  p.inv = 0.45;
  p.hurtFlash = 0.15;
  G.shake = Math.max(G.shake, 7);
  SFX.hurt();
  if (fromX !== undefined) {
    const a = Math.atan2(p.y - fromY, p.x - fromX);
    p.x += Math.cos(a) * 14; p.y += Math.sin(a) * 14;
    pushOutOfBlocks(p, G.map.blocks);
  }
  if (p.hp <= 0) {
    p.hp = 0;
    G.phase = 'lost';
    G.endT = 1.6;
    burst(p.x, p.y, 30, ['#bbb', '#888', '#fff'], 200, 10, 1);
    SFX.lose();
  }
}

function damageEnemy(e, dmg) {
  e.hp -= dmg;
  e.flash = 0.08;
  burst(e.x, e.y, 3, ['#ffe066', '#fff'], 150, 3, 0.25);
  if (e.hp > 0) { SFX.hit(); return; }
  const d = ENEMIES[e.type];
  G.enemies.splice(G.enemies.indexOf(e), 1);
  G.kills++;
  G.score += d.score;
  floatText(e.x, e.y - 20, '+' + d.score, '#ffd166');
  explosion(e.x, e.y, e.type === 'heavy' ? 1.3 : 0.9);
  burst(e.x, e.y, 6, ['#777', '#999', '#555'], 200, 5, 0.8);
  SFX.boom(false);
  const roll = Math.random();
  if (roll < 0.12) dropPickup(e.x, e.y, 'weapon');
  else if (roll < 0.2) dropPickup(e.x, e.y, 'health');
}

function damageBoss(b, dmg) {
  b.hp -= dmg;
  b.flash = 0.06;
  burst(b.x, b.y, 2, ['#ffe066', '#fff'], 150, 3, 0.25);
  if (b.hp > 0) { SFX.hit(); return; }
  G.score += 3000;
  floatText(b.x, b.y - 60, '+3000', '#ffd166', 34);
  const game = G;
  for (let i = 0; i < 6; i++) setTimeout(() => { if (G === game) { explosion(b.x + rand(-60, 60), b.y + rand(-60, 60), 1.5); SFX.boom(true); } }, i * 180);
  G.boss = null;
  G.bossDone = true;
  G.phase = 'won';
  G.endT = 2.4;
  G.enemies.forEach((e) => explosion(e.x, e.y, 0.8));
  G.enemies = [];
  G.ebullets = [];
  showBanner('BOSS YENİLDİ!', 'Harika iş, ' + G.hero.name + '!', 2.4);
  SFX.win();
}

function damageCrate(b, dmg) {
  b.hp -= dmg;
  b.flash = 0.08;
  if (b.hp > 0) return;
  G.map.blocks.splice(G.map.blocks.indexOf(b), 1);
  burst(b.x + b.w / 2, b.y + b.h / 2, 14, ['#b9772f', '#7a4a17', '#d9a05b'], 220, 6, 0.7);
  SFX.boom(false);
  const roll = Math.random();
  if (roll < 0.5) dropPickup(b.x + b.w / 2, b.y + b.h / 2, 'weapon');
  else if (roll < 0.8) dropPickup(b.x + b.w / 2, b.y + b.h / 2, 'health');
}

function dropPickup(x, y, kind) {
  G.pickups.push({ x, y, kind, weapon: kind === 'weapon' ? pick(DROP_WEAPONS) : null, life: 16 });
}

function splash(x, y, radius, dmg) {
  explosion(x, y, 1.2);
  SFX.boom(false);
  for (const e of G.enemies.slice()) if (Math.hypot(e.x - x, e.y - y) < radius + e.r) damageEnemy(e, dmg);
  if (G.boss && Math.hypot(G.boss.x - x, G.boss.y - y) < radius + G.boss.r) damageBoss(G.boss, dmg);
  for (const b of G.map.blocks.slice()) {
    if (!b.crate) continue;
    if (Math.hypot(b.x + b.w / 2 - x, b.y + b.h / 2 - y) < radius + 23) damageCrate(b, dmg);
  }
}

/* ---------------- GÜNCELLEME ---------------- */
function update(dt) {
  G.t += dt;
  const p = G.player;

  if (G.banner) { G.banner.t -= dt; if (G.banner.t <= 0) G.banner = null; }
  G.shake = Math.max(0, G.shake - dt * 30);

  if (G.phase === 'lost' || G.phase === 'won') {
    G.endT -= dt;
    updateParticles(dt);
    if (G.phase === 'won') updateBullets(dt);
    if (G.endT <= 0) { const won = G.phase === 'won'; G.phase = 'ended'; UI_API.finish(won); }
    return;
  }

  updatePlayer(dt);
  updateWaves(dt);
  updateEnemies(dt);
  if (G.boss) updateBoss(G.boss, dt);
  updateBullets(dt);
  updatePickups(dt);
  updateHostages(dt);
  updateParticles(dt);
}

function clearShot(x1, y1, x2, y2) {
  const len = Math.hypot(x2 - x1, y2 - y1), steps = Math.ceil(len / 16);
  for (let i = 1; i < steps; i++) {
    const k = i / steps;
    if (pointInBlock(x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, G.map.blocks)) return false;
  }
  return true;
}

function nearestTarget(maxD) {
  const p = G.player;
  let best = null, bd = maxD;
  for (const e of G.enemies) {
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < bd && clearShot(p.x, p.y, e.x, e.y)) { bd = d; best = e; }
  }
  if (G.boss) { const d = Math.hypot(G.boss.x - p.x, G.boss.y - p.y) - G.boss.r * 0.5; if (d < bd) { bd = d; best = G.boss; } }
  if (!best) {
    for (const b of G.map.blocks) {
      if (!b.crate) continue;
      const c = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
      const d = Math.hypot(c.x - p.x, c.y - p.y);
      if (d < Math.min(bd, 260)) { bd = d; best = c; }
    }
  }
  return best;
}

function updatePlayer(dt) {
  const p = G.player;
  const mv = Input.move();
  const speed = G.hero.speed;
  p.x += mv.x * speed * dt;
  p.y += mv.y * speed * dt;
  pushOutOfBlocks(p, G.map.blocks);
  if (mv.m > 0.05) p.walk += dt * 14 * mv.m;

  p.cool -= dt;
  p.inv -= dt;
  p.hurtFlash -= dt;

  let firing = false;
  const aim = Input.aim();
  if (aim.m > 0.25) {
    p.angle = Math.atan2(aim.y, aim.x);
    firing = true;
  } else if (Input.mouse.used) {
    const wx = Input.mouse.x / SCALE + G.cam.x, wy = Input.mouse.y / SCALE + G.cam.y;
    p.angle = Math.atan2(wy - p.y, wx - p.x);
    firing = Input.mouse.down || !!Input.keys.Space;
  } else if (autoAim) {
    const target = nearestTarget(480);
    if (target) { p.angle = Math.atan2(target.y - p.y, target.x - p.x); firing = true; }
    else if (mv.m > 0.1) p.angle = Math.atan2(mv.y, mv.x);
  } else if (mv.m > 0.1) {
    p.angle = Math.atan2(mv.y, mv.x);
  }
  if (firing && p.cool <= 0) playerFire();
}

function updateWaves(dt) {
  if (G.phase === 'waves') {
    if (G.wave < 0) {
      G.waveDelay -= dt;
      if (G.waveDelay <= 0) startWave(0);
      return;
    }
    if (G.queue.length) {
      G.spawnT -= dt;
      if (G.spawnT <= 0 && G.enemies.length < G.L.maxAlive) {
        spawnEnemy(G.queue.shift());
        G.spawnT = 0.55;
      }
    } else if (G.enemies.length === 0) {
      if (G.wave < G.L.waves.length - 1) {
        G.phase = 'between';
        G.waveDelay = 2.2;
        showBanner('DALGA TEMİZ!', 'Bir sonraki dalgaya hazırlan', 2);
        dropPickup(G.player.x + rand(-120, 120), G.player.y + rand(-120, 120), Math.random() < 0.5 ? 'health' : 'weapon');
      } else {
        G.phase = 'bossIntro';
        G.waveDelay = 2.6;
        showBanner('⚠ BOSS GELİYOR ⚠', BOSSES[G.L.boss].name, 2.6);
        SFX.alarm();
      }
    }
  } else if (G.phase === 'between') {
    G.waveDelay -= dt;
    if (G.waveDelay <= 0) { G.phase = 'waves'; startWave(G.wave + 1); }
  } else if (G.phase === 'bossIntro') {
    G.waveDelay -= dt;
    if (G.waveDelay <= 0) { G.phase = 'boss'; spawnBoss(); }
  }
}

function updateEnemies(dt) {
  const p = G.player;
  for (const e of G.enemies) {
    const d = ENEMIES[e.type];
    e.flash -= dt;
    e.spawnT -= dt;
    const dx = p.x - e.x, dy = p.y - e.y, dd = Math.hypot(dx, dy) || 1;
    const targetAngle = Math.atan2(dy, dx);
    let diff = ((targetAngle - e.angle + Math.PI * 3) % TAU) - Math.PI;
    e.angle += clamp(diff, -6 * dt, 6 * dt);

    if (d.speed > 0 && e.spawnT <= 0) {
      e.strafeT -= dt;
      if (e.strafeT <= 0) { e.strafe *= -1; e.strafeT = rand(1.2, 3); }
      let fwd = 1;
      if (d.shoot) fwd = dd > d.range + 40 ? 1 : dd < d.range - 90 ? -0.6 : 0;
      const side = d.shoot ? 0.55 : 0.25;
      const ux = dx / dd, uy = dy / dd;
      let vx = ux * fwd + -uy * e.strafe * side;
      let vy = uy * fwd + ux * e.strafe * side;
      // birbirine yapışmasın
      for (const o of G.enemies) {
        if (o === e) continue;
        const ox = e.x - o.x, oy = e.y - o.y, od = Math.hypot(ox, oy);
        if (od > 0 && od < e.r + o.r + 8) { vx += ox / od * 0.8; vy += oy / od * 0.8; }
      }
      const vl = Math.hypot(vx, vy);
      if (vl > 1) { vx /= vl; vy /= vl; }
      e.x += vx * d.speed * dt;
      e.y += vy * d.speed * dt;
      pushOutOfBlocks(e, G.map.blocks);
    }

    if (d.shoot && e.spawnT <= 0) {
      e.cool -= dt;
      if (e.cool <= 0 && dd < d.range + 260) {
        enemyFire(e.x, e.y, e.angle, d.shoot, false);
        e.cool = d.shoot.rate * rand(0.8, 1.25);
        SFX.enemyShoot();
      }
    }
    if (d.melee) {
      e.mcool -= dt;
      if (dd < e.r + p.r + 4 && e.mcool <= 0) { hurtPlayer(d.melee, e.x, e.y); e.mcool = 0.8; }
    }
  }
}

function updateBoss(b, dt) {
  const d = BOSSES[b.type];
  const p = G.player;
  const rage = b.hp < b.maxHp * 0.5;
  b.flash -= dt;
  b.contactCool -= dt;
  const dx = p.x - b.x, dy = p.y - b.y, dd = Math.hypot(dx, dy) || 1;
  const toPlayer = Math.atan2(dy, dx);
  const turn = (target, speed) => { const diff = ((target - b.angle + Math.PI * 3) % TAU) - Math.PI; b.angle += clamp(diff, -speed * dt, speed * dt); };
  const move = (vx, vy, spd) => {
    b.x += vx * spd * dt; b.y += vy * spd * dt;
    if (!d.flying) pushOutOfBlocks(b, G.map.blocks);
    else { b.x = clamp(b.x, b.r, WORLD_W - b.r); b.y = clamp(b.y, b.r, WORLD_H - b.r); }
  };
  const bulletSpec = (count, spread, speed) => ({ count: count + (rage ? 2 : 0), spread: spread + (rage ? 0.25 : 0), speed: speed * (rage ? 1.12 : 1), dmg: 10 });

  b.st -= dt;
  switch (b.state) {
    case 'move': {
      turn(toPlayer, 2.5);
      const fwd = dd > 330 ? 1 : dd < 220 ? -0.5 : 0.2;
      move(dx / dd * fwd, dy / dd * fwd, d.speed);
      if (b.st <= 0) {
        const pat = d.patterns[b.pat % d.patterns.length];
        b.pat++;
        b.state = pat;
        b.shots = 0;
        b.shotT = 0;
        if (pat === 'aimed') b.st = 1.4;
        else if (pat === 'radial') b.st = 1.0;
        else if (pat === 'spiral') b.st = 2.6;
        else if (pat === 'spawn') b.st = 0.6;
        else if (pat === 'strafe') { b.st = 2.2; b.strafeDir = Math.random() < 0.5 ? 1 : -1; }
        else if (pat === 'charge') { b.state = 'windup'; b.st = 0.8; b.chargeAngle = toPlayer; }
      }
      break;
    }
    case 'aimed': {
      turn(toPlayer, 4);
      b.shotT -= dt;
      if (b.shotT <= 0 && b.shots < 4) {
        enemyFire(b.x, b.y, b.angle, bulletSpec(5, 0.7, 300), true);
        b.shots++; b.shotT = 0.32; SFX.enemyShoot();
      }
      break;
    }
    case 'radial': {
      b.shotT -= dt;
      if (b.shotT <= 0 && b.shots < 2) {
        const n = rage ? 22 : 16;
        for (let i = 0; i < n; i++) enemyFire(b.x, b.y, (i + b.shots * 0.5) / n * TAU, { count: 1, spread: 0, speed: 240, dmg: 10 }, true);
        b.shots++; b.shotT = 0.45; SFX.enemyShoot();
      }
      break;
    }
    case 'spiral': {
      b.spin += dt * (rage ? 4.2 : 3.2);
      b.angle = b.spin;
      b.shotT -= dt;
      if (b.shotT <= 0) {
        for (let k = 0; k < (rage ? 4 : 3); k++) enemyFire(b.x, b.y, b.spin + k / (rage ? 4 : 3) * TAU, { count: 1, spread: 0, speed: 230, dmg: 9 }, true);
        b.shotT = 0.11;
      }
      break;
    }
    case 'spawn': {
      if (b.shots === 0) {
        const n = rage ? 4 : 3;
        for (let i = 0; i < n; i++) {
          const a = i / n * TAU;
          const at = { x: clamp(b.x + Math.cos(a) * (b.r + 50), 60, WORLD_W - 60), y: clamp(b.y + Math.sin(a) * (b.r + 50), 60, WORLD_H - 60) };
          spawnEnemy(Math.random() < 0.6 ? 'runner' : 'grunt', at);
        }
        b.shots = 1;
        floatText(b.x, b.y - b.r - 20, 'Yardımcılar!', '#ff8080', 24);
      }
      break;
    }
    case 'strafe': {
      turn(toPlayer, 4);
      const ux = dx / dd, uy = dy / dd;
      move(-uy * b.strafeDir, ux * b.strafeDir, d.speed * 1.8);
      b.shotT -= dt;
      if (b.shotT <= 0) { enemyFire(b.x, b.y, toPlayer, bulletSpec(1, 0, 340), true); b.shotT = 0.22; SFX.enemyShoot(); }
      break;
    }
    case 'windup': {
      turn(b.chargeAngle, 8);
      if (b.st <= 0) { b.state = 'charge'; b.st = 0.75; }
      break;
    }
    case 'charge': {
      const ox = b.x, oy = b.y;
      move(Math.cos(b.chargeAngle), Math.sin(b.chargeAngle), rage ? 760 : 640);
      if (Math.random() < 0.6) G.parts.push({ x: ox, y: oy, vx: 0, vy: 0, life: 0.4, max: 0.4, r: b.r * 0.5, color: 'rgba(200,200,200,.5)', kind: 'dot' });
      if (Math.hypot(b.x - ox, b.y - oy) < 2) b.st = 0; // duvara çarptı
      if (b.st <= 0) G.shake = Math.max(G.shake, 6);
      break;
    }
  }
  if (b.st <= 0 && b.state !== 'move') {
    b.state = 'move';
    b.st = rage ? 1.3 : 2.0;
  }

  if (dd < b.r + p.r && b.contactCool <= 0) {
    hurtPlayer(b.state === 'charge' ? 22 : 12, b.x, b.y);
    b.contactCool = 0.6;
  }
}

function updateBullets(dt) {
  const blocks = G.map.blocks;
  for (let i = G.bullets.length - 1; i >= 0; i--) {
    const bl = G.bullets[i];
    bl.x += bl.vx * dt; bl.y += bl.vy * dt; bl.life -= dt;
    let dead = bl.life <= 0 || bl.x < 0 || bl.y < 0 || bl.x > WORLD_W || bl.y > WORLD_H;
    if (!dead) {
      const blk = pointInBlock(bl.x, bl.y, blocks);
      if (blk) {
        dead = true;
        if (blk.crate && !bl.explode) damageCrate(blk, bl.dmg);
        burst(bl.x, bl.y, 3, ['#ddd', '#fff'], 120, 3, 0.2);
      }
    }
    if (!dead) {
      for (const e of G.enemies) {
        if (bl.hits && bl.hits.has(e.id)) continue;
        if (Math.hypot(e.x - bl.x, e.y - bl.y) < e.r + bl.r) {
          if (bl.explode) { dead = true; break; }
          damageEnemy(e, bl.dmg);
          if (bl.pierce) bl.hits.add(e.id); else { dead = true; break; }
        }
      }
    }
    if (!dead && G.boss) {
      const b = G.boss;
      if (!(bl.hits && bl.hits.has('boss')) && Math.hypot(b.x - bl.x, b.y - bl.y) < b.r + bl.r) {
        if (bl.explode) dead = true;
        else { damageBoss(b, bl.dmg); if (bl.pierce) bl.hits.add('boss'); else dead = true; }
      }
    }
    if (dead) {
      if (bl.explode) splash(bl.x, bl.y, bl.explode, bl.dmg);
      G.bullets.splice(i, 1);
    } else if (bl.kind === 'rocket' && Math.random() < 0.7) {
      G.parts.push({ x: bl.x, y: bl.y, vx: rand(-20, 20), vy: rand(-20, 20), life: 0.45, max: 0.45, r: 6, color: 'rgba(180,180,180,.6)', kind: 'dot' });
    }
  }

  const p = G.player;
  for (let i = G.ebullets.length - 1; i >= 0; i--) {
    const bl = G.ebullets[i];
    bl.x += bl.vx * dt; bl.y += bl.vy * dt; bl.life -= dt;
    let dead = bl.life <= 0 || bl.x < 0 || bl.y < 0 || bl.x > WORLD_W || bl.y > WORLD_H || pointInBlock(bl.x, bl.y, blocks);
    if (!dead && G.phase !== 'won' && Math.hypot(p.x - bl.x, p.y - bl.y) < p.r + bl.r - 3) {
      hurtPlayer(bl.dmg, bl.x - bl.vx * 0.05, bl.y - bl.vy * 0.05);
      dead = true;
    }
    if (dead) G.ebullets.splice(i, 1);
  }
}

function updatePickups(dt) {
  const p = G.player;
  for (let i = G.pickups.length - 1; i >= 0; i--) {
    const k = G.pickups[i];
    k.life -= dt;
    if (k.life <= 0) { G.pickups.splice(i, 1); continue; }
    if (Math.hypot(k.x - p.x, k.y - p.y) > 38) continue;
    G.pickups.splice(i, 1);
    if (k.kind === 'health') {
      p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.35));
      floatText(p.x, p.y - 40, '+Can', '#7CFC00');
      burst(p.x, p.y, 10, ['#7CFC00', '#fff'], 120, 4, 0.5);
      SFX.heal();
    } else {
      const w = WEAPONS[k.weapon];
      if (p.weapon === k.weapon) {
        p.wlvl = Math.min(3, p.wlvl + 1);
        floatText(p.x, p.y - 40, w.name + ' Sv.' + p.wlvl + '!', '#ffd166', 26);
      } else {
        p.weapon = k.weapon; p.wlvl = 1;
        floatText(p.x, p.y - 40, w.name + '!', w.color, 26);
      }
      p.ammo = w.ammo;
      G.score += 50;
      SFX.pickup();
    }
  }
}

function updateHostages(dt) {
  const p = G.player;
  for (const h of G.map.hostages) {
    if (h.freed) { h.fade -= dt * 0.6; continue; }
    if (Math.hypot(h.x - p.x, h.y - p.y) < 50) {
      h.freed = true;
      G.score += 500;
      floatText(h.x, h.y - 50, 'Kurtarıldı! +500', '#7CFC00', 26);
      burst(h.x, h.y, 24, ['#ffe066', '#7CFC00', '#4dd2ff', '#ff80ab'], 220, 6, 0.9);
      SFX.rescue();
      const left = G.map.hostages.filter((x) => !x.freed).length;
      if (left === 0) { showBanner('TÜM REHİNELER KURTULDU!', '+1 yıldız', 2); }
    }
  }
}

function updateParticles(dt) {
  for (let i = G.parts.length - 1; i >= 0; i--) {
    const q = G.parts[i];
    q.life -= dt;
    if (q.life <= 0) { G.parts.splice(i, 1); continue; }
    q.x += q.vx * dt; q.y += q.vy * dt;
    q.vx *= 1 - 3 * dt; q.vy *= 1 - 3 * dt;
    if (q.rot !== undefined) q.rot += dt * 8;
  }
  for (let i = G.texts.length - 1; i >= 0; i--) {
    const t = G.texts[i];
    t.life -= dt; t.y -= 40 * dt;
    if (t.life <= 0) G.texts.splice(i, 1);
  }
  for (const b of G.map.blocks) if (b.flash > 0) b.flash -= dt;
}

/* ---------------- ÇİZİM ---------------- */
function render() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const th = G.L.theme;
  ctx.fillStyle = th.edge;
  ctx.fillRect(0, 0, SW, SH);

  const vw = SW / SCALE, vh = SH / SCALE;
  const p = G.player;
  const camX = vw >= WORLD_W ? (WORLD_W - vw) / 2 : clamp(p.x - vw / 2, 0, WORLD_W - vw);
  const camY = vh >= WORLD_H ? (WORLD_H - vh) / 2 : clamp(p.y - vh / 2, 0, WORLD_H - vh);
  G.cam.x = camX; G.cam.y = camY;
  const sx = (Math.random() - 0.5) * G.shake, sy = (Math.random() - 0.5) * G.shake;
  ctx.setTransform(DPR * SCALE, 0, 0, DPR * SCALE, DPR * (-camX * SCALE + sx), DPR * (-camY * SCALE + sy));

  // zemin
  const tile = 100;
  const x0 = Math.max(0, Math.floor(camX / tile) * tile), y0 = Math.max(0, Math.floor(camY / tile) * tile);
  const x1 = Math.min(WORLD_W, camX + vw + tile), y1 = Math.min(WORLD_H, camY + vh + tile);
  ctx.fillStyle = th.ground;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  ctx.fillStyle = th.ground2;
  for (let x = x0; x < x1; x += tile) for (let y = y0; y < y1; y += tile) if (((x + y) / tile) % 2 === 0) ctx.fillRect(x, y, tile, tile);
  ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 10;
  ctx.strokeRect(-5, -5, WORLD_W + 10, WORLD_H + 10);

  const inView = (x, y, m) => x > camX - m && x < camX + vw + m && y > camY - m && y < camY + vh + m;
  for (const d of G.map.decor) if (inView(d.x, d.y, 30)) drawDecor(ctx, d, th, G.t);
  for (const h of G.map.hostages) if ((!h.freed || h.fade > 0) && inView(h.x, h.y, 80)) drawHostage(ctx, h, G.t);
  for (const k of G.pickups) if (inView(k.x, k.y, 40)) drawPickup(ctx, k, G.t);

  for (const b of G.map.blocks) if (inView(b.x + b.w / 2, b.y + b.h / 2, Math.max(b.w, b.h))) drawBlock(ctx, b, th);

  for (const e of G.enemies) if (inView(e.x, e.y, 60)) {
    if (e.spawnT > 0) ctx.globalAlpha = 1 - e.spawnT / 0.5;
    drawRobot(ctx, e, G.t);
    ctx.globalAlpha = 1;
    if (e.hp < e.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(e.x - 20, e.y - e.r - 14, 40, 6);
      ctx.fillStyle = '#ff4d4d'; ctx.fillRect(e.x - 20, e.y - e.r - 14, 40 * Math.max(0, e.hp / e.maxHp), 6);
    }
  }

  if (G.phase !== 'lost' && G.phase !== 'ended') {
    const blink = p.inv > 0 && Math.sin(G.t * 40) > 0;
    if (!blink || p.hurtFlash > 0) drawSoldier(ctx, p.x, p.y, p.angle, G.hero, p.weapon, p.walk, p.hurtFlash > 0);
    ctx.fillStyle = '#fff'; ctx.font = '800 15px "Baloo 2", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 4;
    ctx.strokeText(G.hero.name, p.x, p.y - 34); ctx.fillText(G.hero.name, p.x, p.y - 34);
  }

  if (G.boss) drawBoss(ctx, G.boss, G.t);

  // mermiler
  for (const bl of G.bullets) {
    ctx.fillStyle = bl.color;
    if (bl.kind === 'laser') {
      ctx.strokeStyle = bl.color; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(bl.x, bl.y); ctx.lineTo(bl.x - bl.vx * 0.025, bl.y - bl.vy * 0.025); ctx.stroke();
    } else {
      circle(ctx, bl.x, bl.y, bl.r + 2); ctx.globalAlpha = 0.35; ctx.fill(); ctx.globalAlpha = 1;
      circle(ctx, bl.x, bl.y, bl.r); ctx.fill();
    }
  }
  for (const bl of G.ebullets) {
    ctx.fillStyle = '#ff3b3b'; circle(ctx, bl.x, bl.y, bl.r + 3); ctx.fill();
    ctx.fillStyle = '#ffe0e0'; circle(ctx, bl.x, bl.y, bl.r * 0.5); ctx.fill();
  }

  // parçacıklar
  for (const q of G.parts) {
    const a = q.life / q.max;
    ctx.globalAlpha = clamp(a, 0, 1);
    ctx.fillStyle = q.color;
    if (q.kind === 'ring') {
      ctx.strokeStyle = q.color; ctx.lineWidth = 6 * a;
      circle(ctx, q.x, q.y, q.r * (1.2 - a)); ctx.stroke();
    } else if (q.kind === 'star') {
      ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot);
      ctx.beginPath();
      for (let i = 0; i < 10; i++) { const rr = i % 2 ? q.r * 0.45 : q.r; const an = i / 10 * TAU; ctx.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); }
      ctx.closePath(); ctx.fill(); ctx.restore();
    } else {
      circle(ctx, q.x, q.y, q.r * (0.4 + a * 0.6)); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  for (const t of G.texts) {
    ctx.globalAlpha = clamp(t.life * 2, 0, 1);
    ctx.font = '800 ' + t.size + 'px "Baloo 2", system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = 5;
    ctx.strokeText(t.text, t.x, t.y); ctx.fillStyle = t.color; ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;

  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  drawHud();
}

function edgeArrow(wx, wy, color, size) {
  const sx = (wx - G.cam.x) * SCALE, sy = (wy - G.cam.y) * SCALE;
  const m = 34 * UI;
  if (sx > m && sx < SW - m && sy > m && sy < SH - m) return;
  const cx = SW / 2, cy = SH / 2;
  const a = Math.atan2(sy - cy, sx - cx);
  const ex = clamp(sx, m + SAFE.l, SW - m - SAFE.r), ey = clamp(sy, m + SAFE.t + 90 * UI, SH - m - SAFE.b);
  ctx.save();
  ctx.translate(ex, ey); ctx.rotate(a);
  ctx.fillStyle = color; ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(size, 0); ctx.lineTo(-size * 0.7, -size * 0.75); ctx.lineTo(-size * 0.35, 0); ctx.lineTo(-size * 0.7, size * 0.75); ctx.closePath();
  ctx.stroke(); ctx.fill();
  ctx.restore();
}

function hudText(text, x, y, size, color = '#fff', align = 'left') {
  ctx.font = '800 ' + size + 'px "Baloo 2", system-ui, sans-serif';
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = Math.max(3, size / 6);
  ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y);
}

function drawHud() {
  const p = G.player, u = UI;
  const L = 14 + SAFE.l, T = 12 + SAFE.t;

  // işaret okları
  for (const h of G.map.hostages) if (!h.freed) edgeArrow(h.x, h.y, '#7CFC00', 16 * u);
  if (G.boss) edgeArrow(G.boss.x, G.boss.y, '#ff3b3b', 22 * u);
  if (!G.queue.length && G.enemies.length <= 3) for (const e of G.enemies) edgeArrow(e.x, e.y, '#ff9f1c', 13 * u);

  // can barı
  const bw = 200 * u, bh = 18 * u;
  hudText(G.hero.name, L, T + 10 * u, 18 * u, '#ffd166');
  ctx.fillStyle = 'rgba(0,0,0,.5)'; roundRect(ctx, L, T + 22 * u, bw, bh, bh / 2); ctx.fill();
  const hpk = p.hp / p.maxHp;
  ctx.fillStyle = hpk > 0.5 ? '#7bd14b' : hpk > 0.25 ? '#ffc107' : '#ff4d4d';
  if (hpk > 0) { roundRect(ctx, L + 2, T + 24 * u, (bw - 4) * hpk, bh - 4, (bh - 4) / 2); ctx.fill(); }
  hudText(Math.ceil(p.hp) + ' / ' + p.maxHp, L + bw / 2, T + 22 * u + bh / 2, 13 * u, '#fff', 'center');

  // silah
  const w = WEAPONS[p.weapon];
  const stars = '★'.repeat(p.wlvl) + '☆'.repeat(3 - p.wlvl);
  hudText(w.name + '  ' + stars, L, T + 56 * u, 17 * u, w.color);
  hudText(p.ammo === Infinity ? 'Mermi: ∞' : 'Mermi: ' + p.ammo, L, T + 76 * u, 14 * u, '#fff');

  // skor
  hudText(String(G.score), SW / 2, T + 16 * u, 28 * u, '#fff', 'center');
  let info = '';
  if (G.phase === 'boss' || G.phase === 'bossIntro') info = 'BOSS SAVAŞI';
  else if (G.wave >= 0) info = 'Dalga ' + (G.wave + 1) + '/' + G.L.waves.length + '  •  Robot: ' + (G.enemies.length + G.queue.length);
  hudText(info, SW / 2, T + 42 * u, 14 * u, '#e9dcae', 'center');

  // rehineler (sağ üst, duraklat düğmesinin solu)
  const freed = G.map.hostages.filter((h) => h.freed).length;
  hudText('Rehine ' + freed + '/3', SW - 70 - SAFE.r, T + 22, 16 * u, '#7CFC00', 'right');

  // boss barı
  if (G.boss) {
    const b = G.boss, w2 = Math.min(SW * 0.6, 460 * u), x = SW / 2 - w2 / 2, y = T + 58 * u;
    ctx.fillStyle = 'rgba(0,0,0,.6)'; roundRect(ctx, x, y, w2, 16 * u, 8 * u); ctx.fill();
    ctx.fillStyle = b.hp < b.maxHp * 0.5 ? '#ff3b3b' : '#ff9f1c';
    roundRect(ctx, x + 2, y + 2, (w2 - 4) * Math.max(0, b.hp / b.maxHp), 12 * u, 6 * u); ctx.fill();
    hudText(BOSSES[b.type].name, SW / 2, y + 28 * u, 15 * u, '#fff', 'center');
  }

  // joystickler
  for (const s of [Input.left, Input.right]) {
    if (!s) continue;
    const max = Input.stickMax();
    ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 3;
    circle(ctx, s.ox, s.oy, max); ctx.fill(); ctx.stroke();
    const v = Input.vec(s);
    ctx.fillStyle = s === Input.right ? 'rgba(255,120,80,.75)' : 'rgba(255,255,255,.7)';
    circle(ctx, s.ox + v.x * max, s.oy + v.y * max, max * 0.42); ctx.fill();
  }
  // ilk saniyelerde kontrol ipucu
  if (G.t < 6 && !Input.mouse.used && !Input.left && !Input.right) {
    ctx.globalAlpha = Math.min(1, (6 - G.t) / 1.5) * 0.85;
    hudText('👈 Yürü', SW * 0.2, SH - 50 * u - SAFE.b, 22 * u, '#fff', 'center');
    hudText(autoAim ? 'Otomatik nişan açık 🎯' : 'Ateş et 👉', SW * 0.8, SH - 50 * u - SAFE.b, 22 * u, '#fff', 'center');
    ctx.globalAlpha = 1;
  }

  // düşük can uyarısı
  if (p.hp / p.maxHp < 0.3 && p.hp > 0) {
    const g = ctx.createRadialGradient(SW / 2, SH / 2, Math.min(SW, SH) * 0.35, SW / 2, SH / 2, Math.max(SW, SH) * 0.7);
    g.addColorStop(0, 'rgba(255,0,0,0)');
    g.addColorStop(1, 'rgba(255,0,0,' + (0.25 + 0.15 * Math.sin(G.t * 6)) + ')');
    ctx.fillStyle = g; ctx.fillRect(0, 0, SW, SH);
  }
  if (p.hurtFlash > 0) { ctx.fillStyle = 'rgba(255,0,0,.18)'; ctx.fillRect(0, 0, SW, SH); }

  // büyük yazı
  if (G.banner) {
    const bn = G.banner;
    const a = Math.min(1, bn.t / 0.4, (bn.max - bn.t) / 0.25);
    ctx.globalAlpha = clamp(a, 0, 1);
    const scale = 1 + Math.max(0, 0.25 - (bn.max - bn.t)) * 1.5;
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    ctx.fillRect(0, SH * 0.32, SW, 100 * u);
    ctx.font = (42 * u * scale) + 'px "Black Ops One", Impact, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = 6;
    ctx.strokeText(bn.big, SW / 2, SH * 0.32 + 38 * u); ctx.fillStyle = '#ffd166'; ctx.fillText(bn.big, SW / 2, SH * 0.32 + 38 * u);
    hudText(bn.small, SW / 2, SH * 0.32 + 76 * u, 20 * u, '#fff', 'center');
    ctx.globalAlpha = 1;
  }
}

/* ---------------- DÖNGÜ ---------------- */
let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.033, (now - lastTime) / 1000);
  lastTime = now;
  if (G) {
    if (!G.paused && G.phase !== 'ended') update(dt);
    render();
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
