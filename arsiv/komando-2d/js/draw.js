// Çizim fonksiyonları: asker, robotlar, boss'lar, harita parçaları

function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function circle(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); }

function shadow(c, x, y, rx, ry) {
  c.fillStyle = 'rgba(0,0,0,.22)';
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fill();
}

function drawSoldier(c, x, y, angle, hero, weaponKey, walk, flash) {
  const w = WEAPONS[weaponKey] || WEAPONS.pistol;
  c.save();
  c.translate(x, y);
  shadow(c, 0, 10, 20, 9);
  c.rotate(angle);

  // ayaklar (yürürken sallanır)
  const step = Math.sin(walk) * 6;
  c.fillStyle = '#3b2f2a';
  roundRect(c, -7 + step, -14, 13, 9, 4); c.fill();
  roundRect(c, -7 - step, 5, 13, 9, 4); c.fill();

  // sırt çantası
  c.fillStyle = hero.helmet;
  roundRect(c, -22, -11, 10, 22, 4); c.fill();

  // silah
  const thick = weaponKey === 'rocket' ? 10 : 7;
  c.fillStyle = w.gun;
  roundRect(c, 6, 3 - thick / 2 + 2, w.len + 6, thick, 2); c.fill();
  if (weaponKey === 'laser') { c.fillStyle = '#4dd2ff'; c.fillRect(w.len + 6, 3, 6, 4); }
  if (weaponKey === 'rocket') { c.fillStyle = '#ff6b35'; circle(c, w.len + 13, 5, 4); c.fill(); }

  // gövde (yelek)
  c.fillStyle = flash ? '#ffffff' : hero.vest;
  circle(c, 0, 0, 17); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2; c.stroke();
  c.fillStyle = 'rgba(255,255,255,.18)';
  roundRect(c, -4, -12, 8, 24, 3); c.fill();

  // eller
  c.fillStyle = hero.skin;
  circle(c, 14, 6, 5); c.fill();
  circle(c, 9, -8, 5); c.fill();

  // kask
  c.fillStyle = flash ? '#ffffff' : hero.helmet;
  circle(c, -1, 0, 12); c.fill();
  c.fillStyle = 'rgba(255,255,255,.25)';
  circle(c, -4, -4, 4); c.fill();
  // yüz önde
  c.fillStyle = hero.skin;
  c.beginPath(); c.arc(-1, 0, 12, -0.7, 0.7); c.lineTo(-1, 0); c.closePath(); c.fill();
  c.restore();
}

function drawRobot(c, e, t) {
  const d = ENEMIES[e.type];
  c.save();
  c.translate(e.x, e.y);
  shadow(c, 0, e.r * 0.6, e.r * 1.05, e.r * 0.45);
  const body = e.flash > 0 ? '#ffffff' : d.body;

  if (e.type === 'turret') {
    c.fillStyle = d.dark;
    c.beginPath();
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + Math.PI / 8; c.lineTo(Math.cos(a) * e.r * 1.15, Math.sin(a) * e.r * 1.15); }
    c.closePath(); c.fill();
    c.rotate(e.angle);
    c.fillStyle = '#222'; roundRect(c, 4, -5, e.r + 14, 10, 3); c.fill();
    c.fillStyle = body; circle(c, 0, 0, e.r * 0.8); c.fill();
    c.fillStyle = '#ff3b3b'; circle(c, e.r * 0.35, 0, 4); c.fill();
    c.restore();
    return;
  }

  c.rotate(e.angle);
  if (e.type === 'runner') {
    // tekerlekler
    c.fillStyle = '#222';
    const spin = (t * 20) % 6;
    roundRect(c, -12, -e.r - 4, 22, 7, 3); c.fill();
    roundRect(c, -12, e.r - 3, 22, 7, 3); c.fill();
    c.fillStyle = '#555'; c.fillRect(-10 + spin, -e.r - 3, 2, 5); c.fillRect(-10 + spin, e.r - 2, 2, 5);
    c.fillStyle = body;
    c.beginPath(); c.moveTo(e.r + 6, 0); c.lineTo(-e.r, -e.r); c.lineTo(-e.r * 0.6, 0); c.lineTo(-e.r, e.r); c.closePath(); c.fill();
    c.fillStyle = '#fff200'; circle(c, 4, 0, 4); c.fill();
    c.restore();
    return;
  }

  if (e.type === 'heavy') {
    c.fillStyle = '#2b2b2b';
    roundRect(c, -e.r, -e.r - 6, e.r * 2, 10, 4); c.fill();
    roundRect(c, -e.r, e.r - 4, e.r * 2, 10, 4); c.fill();
  } else {
    // kollar
    c.fillStyle = d.dark;
    roundRect(c, 2, -e.r - 2, 16, 7, 3); c.fill();
    roundRect(c, 2, e.r - 5, 16, 7, 3); c.fill();
  }
  // silah
  c.fillStyle = '#2b2b2b';
  roundRect(c, e.r * 0.4, -4, e.r + 10, 8, 2); c.fill();
  if (e.type === 'heavy') { roundRect(c, e.r * 0.4, -14, e.r + 4, 6, 2); c.fill(); roundRect(c, e.r * 0.4, 8, e.r + 4, 6, 2); c.fill(); }
  // gövde
  c.fillStyle = body;
  roundRect(c, -e.r, -e.r, e.r * 2, e.r * 2, e.r * 0.45); c.fill();
  c.strokeStyle = d.dark; c.lineWidth = 3; c.stroke();
  // göz
  c.fillStyle = '#111';
  roundRect(c, e.r * 0.15, -e.r * 0.55, e.r * 0.55, e.r * 1.1, 4); c.fill();
  c.fillStyle = (Math.sin(t * 8 + e.id) > -0.8) ? '#ff2d2d' : '#7a0000';
  roundRect(c, e.r * 0.25, -e.r * 0.35, e.r * 0.35, e.r * 0.7, 3); c.fill();
  // anten
  c.strokeStyle = '#222'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(-e.r * 0.5, 0); c.lineTo(-e.r - 6, -6); c.stroke();
  c.fillStyle = '#ffde59'; circle(c, -e.r - 6, -6, 3); c.fill();
  c.restore();
}

function drawBoss(c, b, t) {
  const d = BOSSES[b.type];
  const body = b.flash > 0 ? '#ffffff' : d.body;
  const r = b.r;
  c.save();
  c.translate(b.x, b.y);
  if (d.flying) shadow(c, 18, r * 0.9, r * 0.9, r * 0.35);
  else shadow(c, 0, r * 0.55, r * 1.1, r * 0.45);
  if (d.flying) c.translate(0, -16);

  // hücum öncesi uyarı
  if (b.state === 'windup') {
    c.save();
    c.rotate(b.chargeAngle);
    c.fillStyle = 'rgba(255,40,40,' + (0.25 + 0.2 * Math.sin(t * 30)) + ')';
    c.fillRect(0, -r * 0.8, 520, r * 1.6);
    c.restore();
  }

  c.rotate(b.angle);
  if (b.type === 'tank') {
    c.fillStyle = '#222';
    roundRect(c, -r * 1.1, -r - 10, r * 2.2, 22, 8); c.fill();
    roundRect(c, -r * 1.1, r - 12, r * 2.2, 22, 8); c.fill();
    c.fillStyle = '#444';
    for (let i = 0; i < 8; i++) { const ox = ((i * 14 + t * 60) % (r * 2.2)) - r * 1.1; c.fillRect(ox, -r - 8, 4, 18); c.fillRect(ox, r - 10, 4, 18); }
    c.fillStyle = body; roundRect(c, -r, -r * 0.85, r * 2, r * 1.7, 12); c.fill();
    c.strokeStyle = d.dark; c.lineWidth = 4; c.stroke();
    c.fillStyle = '#2b2b2b'; roundRect(c, 10, -9, r + 40, 18, 5); c.fill();
    c.fillStyle = d.dark; circle(c, 0, 0, r * 0.55); c.fill();
    c.fillStyle = '#ff2d2d'; circle(c, r * 0.25, 0, 7); c.fill();
  } else if (b.type === 'spider') {
    c.strokeStyle = d.dark; c.lineWidth = 9; c.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const side = i < 4 ? -1 : 1;
      const k = i % 4;
      const a = side * (0.5 + k * 0.6);
      const wig = Math.sin(t * 14 + i) * 0.15;
      c.beginPath(); c.moveTo(0, 0);
      const kx = Math.cos(a + wig) * r * 1.2, ky = Math.sin(a + wig) * r * 1.2;
      c.lineTo(kx, ky); c.lineTo(kx * 1.5, ky * 1.5 + side * 6); c.stroke();
    }
    c.fillStyle = body; circle(c, -r * 0.3, 0, r * 0.85); c.fill();
    c.fillStyle = d.dark; circle(c, r * 0.45, 0, r * 0.5); c.fill();
    c.fillStyle = '#ff2d2d';
    [[0.6, -0.2], [0.6, 0.2], [0.75, -0.08], [0.75, 0.08]].forEach(([a, bb]) => { circle(c, r * a, r * bb, 5); c.fill(); });
  } else if (b.type === 'golem') {
    c.fillStyle = d.dark;
    circle(c, r * 0.3, -r * 0.85, r * 0.38); c.fill();
    circle(c, r * 0.3, r * 0.85, r * 0.38); c.fill();
    c.fillStyle = body;
    c.beginPath();
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; const rr = r * (i % 2 ? 0.92 : 1.05); c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    c.closePath(); c.fill();
    c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.5)'; circle(c, -r * 0.3, -r * 0.3, r * 0.25); c.fill();
    c.fillStyle = '#00e5ff'; circle(c, r * 0.5, -r * 0.2, 7); c.fill(); circle(c, r * 0.5, r * 0.2, 7); c.fill();
  } else if (b.type === 'heli') {
    c.fillStyle = d.dark; roundRect(c, -r * 1.9, -7, r * 1.4, 14, 6); c.fill();
    c.fillStyle = '#222'; roundRect(c, -r * 1.95, -20, 12, 40, 4); c.fill();
    c.fillStyle = body; c.beginPath(); c.ellipse(0, 0, r, r * 0.62, 0, 0, TAU); c.fill();
    c.strokeStyle = d.dark; c.lineWidth = 4; c.stroke();
    c.fillStyle = '#7fd3ff'; c.beginPath(); c.ellipse(r * 0.5, 0, r * 0.35, r * 0.35, 0, 0, TAU); c.fill();
    c.fillStyle = '#2b2b2b'; roundRect(c, r * 0.2, r * 0.55, r * 0.8, 9, 3); c.fill(); roundRect(c, r * 0.2, -r * 0.55 - 9, r * 0.8, 9, 3); c.fill();
    // pervane
    c.save(); c.rotate(t * 25);
    c.fillStyle = 'rgba(30,30,30,.55)';
    roundRect(c, -r * 1.5, -6, r * 3, 12, 6); c.fill();
    c.rotate(Math.PI / 2);
    roundRect(c, -r * 1.5, -6, r * 3, 12, 6); c.fill();
    c.restore();
    c.fillStyle = '#111'; circle(c, 0, 0, 8); c.fill();
  } else {
    // Dr. Vida mega robot
    c.fillStyle = d.dark;
    roundRect(c, -r * 0.2, -r - 22, r, 26, 10); c.fill();
    roundRect(c, -r * 0.2, r - 4, r, 26, 10); c.fill();
    c.fillStyle = '#2b2b2b';
    roundRect(c, r * 0.6, -r - 16, 40, 14, 4); c.fill();
    roundRect(c, r * 0.6, r + 2, 40, 14, 4); c.fill();
    c.fillStyle = body; roundRect(c, -r, -r, r * 2, r * 2, r * 0.4); c.fill();
    c.strokeStyle = '#f5b041'; c.lineWidth = 4; c.stroke();
    // cam kubbe içinde Dr. Vida
    c.fillStyle = 'rgba(150,230,255,.55)'; circle(c, 0, 0, r * 0.55); c.fill();
    c.fillStyle = '#a3e635'; circle(c, 0, 0, r * 0.3); c.fill();
    c.fillStyle = '#fff'; circle(c, r * 0.12, -r * 0.1, 6); c.fill(); circle(c, r * 0.12, r * 0.1, 6); c.fill();
    c.fillStyle = '#000'; circle(c, r * 0.15, -r * 0.1, 3); c.fill(); circle(c, r * 0.15, r * 0.1, 3); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, r * 0.55, -2.4, -1.6); c.stroke();
    c.fillStyle = (Math.sin(t * 6) > 0) ? '#ff2d2d' : '#ffde59';
    circle(c, -r * 0.7, -r * 0.7, 6); c.fill(); circle(c, -r * 0.7, r * 0.7, 6); c.fill();
  }
  c.restore();
}

function drawBlock(c, b, theme) {
  if (b.crate) {
    c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(b.x + 5, b.y + 6, b.w, b.h);
    c.fillStyle = b.flash > 0 ? '#fff' : '#b9772f';
    c.fillRect(b.x, b.y, b.w, b.h);
    c.strokeStyle = '#7a4a17'; c.lineWidth = 4;
    c.strokeRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4);
    c.beginPath(); c.moveTo(b.x + 4, b.y + 4); c.lineTo(b.x + b.w - 4, b.y + b.h - 4);
    c.moveTo(b.x + b.w - 4, b.y + 4); c.lineTo(b.x + 4, b.y + b.h - 4); c.stroke();
    return;
  }
  c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(b.x + 8, b.y + 10, b.w, b.h);
  c.fillStyle = theme.block; roundRect(c, b.x, b.y, b.w, b.h, 6); c.fill();
  c.fillStyle = theme.blockTop; roundRect(c, b.x + 4, b.y + 4, b.w - 8, b.h - 14, 5); c.fill();
  // tema detayları
  c.fillStyle = 'rgba(0,0,0,.12)';
  if (theme.decor === 'city') {
    for (let x = b.x + 14; x < b.x + b.w - 14; x += 26)
      for (let y = b.y + 12; y < b.y + b.h - 22; y += 22) { c.fillStyle = (x * 7 + y) % 3 ? 'rgba(255,240,150,.5)' : 'rgba(0,0,0,.2)'; c.fillRect(x, y, 10, 8); }
  } else if (theme.decor === 'forest') {
    for (let x = b.x + 10; x < b.x + b.w - 10; x += 18) { c.fillRect(x, b.y + 6, 3, b.h - 18); }
  } else if (theme.decor === 'castle') {
    c.fillStyle = 'rgba(180,120,255,.35)';
    for (let x = b.x + 8; x < b.x + b.w - 14; x += 22) c.fillRect(x, b.y + 4, 12, 6);
  } else {
    c.fillStyle = 'rgba(255,255,255,.18)';
    c.fillRect(b.x + 10, b.y + 8, Math.min(40, b.w - 20), 4);
  }
}

function drawDecor(c, d, theme, t) {
  c.save();
  c.translate(d.x, d.y);
  switch (theme.decor) {
    case 'forest':
      if (d.k < 0.6) { c.fillStyle = '#5e8f32'; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * 5, 0); c.lineTo(i * 6 + 2, -10 - d.k * 6); c.lineTo(i * 5 + 4, 0); c.fill(); } }
      else { c.fillStyle = d.k < 0.8 ? '#ffeb3b' : '#ff80ab'; circle(c, 0, 0, 4); c.fill(); c.fillStyle = '#fff'; circle(c, 0, 0, 1.6); c.fill(); }
      break;
    case 'desert':
      if (d.k < 0.25) { c.fillStyle = '#4caf50'; roundRect(c, -4, -18, 8, 20, 4); c.fill(); roundRect(c, -12, -12, 6, 9, 3); c.fill(); roundRect(c, 6, -14, 6, 9, 3); c.fill(); }
      else { c.fillStyle = 'rgba(140,100,50,.35)'; c.beginPath(); c.ellipse(0, 0, 6 + d.k * 8, 3 + d.k * 3, 0, 0, TAU); c.fill(); }
      break;
    case 'snow':
      if (d.k < 0.3) { c.fillStyle = '#2e7d32'; c.beginPath(); c.moveTo(0, -24); c.lineTo(12, 4); c.lineTo(-12, 4); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, -24); c.lineTo(5, -12); c.lineTo(-5, -12); c.fill(); }
      else { c.fillStyle = 'rgba(120,160,200,.25)'; c.beginPath(); c.ellipse(0, 0, 10 + d.k * 8, 4, 0, 0, TAU); c.fill(); }
      break;
    case 'city':
      c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(-8, 0); c.lineTo(0, 4 * d.k); c.lineTo(8, -2); c.stroke();
      if (d.k > 0.85) { c.fillStyle = '#f1c40f'; c.fillRect(-14, -2, 28, 4); }
      break;
    default:
      c.fillStyle = 'rgba(190,120,255,' + (0.25 + 0.2 * Math.sin(t * 2 + d.k * 10)) + ')';
      circle(c, 0, 0, 3 + d.k * 4); c.fill();
  }
  c.restore();
}

function drawHostage(c, h, t) {
  c.save();
  c.translate(h.x, h.y);
  if (h.freed) {
    c.globalAlpha = clamp(h.fade, 0, 1);
    const jump = Math.abs(Math.sin(t * 10)) * 10;
    c.fillStyle = h.color; circle(c, 0, -jump, 11); c.fill();
    c.fillStyle = '#f1c27d'; circle(c, 0, -jump - 12, 8); c.fill();
    c.restore();
    return;
  }
  shadow(c, 0, 18, 26, 9);
  c.fillStyle = '#5a5a5a'; c.fillRect(-26, 14, 52, 8);
  c.fillStyle = h.color; circle(c, 0, 2, 11); c.fill();
  c.fillStyle = '#f1c27d'; circle(c, 0, -12, 8); c.fill();
  const wave = Math.sin(t * 8 + h.x) * 6;
  c.strokeStyle = '#f1c27d'; c.lineWidth = 4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(8, -2); c.lineTo(16, -14 + wave); c.stroke();
  c.strokeStyle = '#444'; c.lineWidth = 3;
  for (let x = -22; x <= 22; x += 11) { c.beginPath(); c.moveTo(x, -30); c.lineTo(x, 16); c.stroke(); }
  c.fillStyle = '#444'; c.fillRect(-26, -34, 52, 6);
  // yardım baloncuğu
  const bob = Math.sin(t * 4 + h.y) * 3;
  c.fillStyle = '#fff'; roundRect(c, -30, -66 + bob, 60, 24, 10); c.fill();
  c.beginPath(); c.moveTo(-6, -43 + bob); c.lineTo(0, -36 + bob); c.lineTo(6, -43 + bob); c.fill();
  c.fillStyle = '#e63946'; c.font = '800 14px "Baloo 2", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('İMDAT!', 0, -54 + bob);
  c.restore();
}

function drawPickup(c, p, t) {
  const bob = Math.sin(t * 5 + p.x) * 4;
  const blink = p.life < 3 && Math.sin(t * 20) > 0;
  if (blink) return;
  c.save();
  c.translate(p.x, p.y);
  shadow(c, 0, 14, 16, 6);
  c.translate(0, bob);
  c.fillStyle = 'rgba(255,255,255,' + (0.25 + 0.15 * Math.sin(t * 6)) + ')';
  circle(c, 0, 0, 24); c.fill();
  if (p.kind === 'health') {
    c.fillStyle = '#fff'; roundRect(c, -15, -15, 30, 30, 7); c.fill();
    c.fillStyle = '#e63946'; c.fillRect(-4, -11, 8, 22); c.fillRect(-11, -4, 22, 8);
  } else {
    const w = WEAPONS[p.weapon];
    c.fillStyle = '#2f3b19'; roundRect(c, -17, -15, 34, 30, 7); c.fill();
    c.strokeStyle = w.color; c.lineWidth = 3; c.stroke();
    c.fillStyle = w.gun; roundRect(c, -12, -3, 24, 7, 2); c.fill();
    c.fillStyle = w.color; c.fillRect(-12, 5, 6, 6);
    c.fillStyle = '#fff'; c.font = '800 11px "Baloo 2", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(w.name.slice(0, 3).toLocaleUpperCase('tr'), 0, -9);
  }
  c.restore();
}
