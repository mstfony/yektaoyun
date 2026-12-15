// Yekta Sniper: ana oyun döngüsü, keskin nişancı kontrolleri, görev akışı
import * as THREE from 'three';
import { clamp, lerp, rand, Store } from './util.js';
import { Sound } from './audio.js';
import { World } from './world.js';
import { Fx } from './fx.js';
import { createActor, loadHumans } from './actors.js';
import { Hero, CAMOS } from './humans.js';
import { STORY, CAST, fillName } from './story.js';
import { MISSIONS } from './missions.js';

const $ = (id) => document.getElementById(id);

/* ================= AYARLAR ================= */
const BULLET_SPEED = 520;        // m/s (oyun için biraz yavaş: mermi kamerası güzel görünsün)
const GRAVITY = 9.81;
const WIND_FACTOR = 1.6;         // rüzgârın mermiye etkisi
const ZOOMS = [4, 8, 12, 16];
const BASE_FOV = 60;
const SCOPE_FOV = 55;
const BOLT_TIME = 1.35;

let quality = Store.get('quality', 'high');
const profile = Store.get('profile', { name: 'Yekta', camo: 'col' });
const heroName = () => (profile.name || 'Yekta').trim() || 'Yekta';

/* ================= RENDER ================= */
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
$('view').appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.1, 5000);
camera.rotation.order = 'YXZ';
scene.add(camera);
const camBullet = new THREE.PerspectiveCamera(38, 1, 0.05, 5000);
scene.add(camBullet);
// üçüncü şahıs ve sinematik kamera (nişan kamerası `camera` göz konumunda kalır)
const camView = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.1, 5000);
scene.add(camView);

function applyQuality() {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality === 'high' ? 2 : 1.25));
  renderer.shadowMap.enabled = quality === 'high';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
}
applyQuality();

// menü sahnesi: karakter vitrini
const menuScene = new THREE.Scene();
menuScene.background = new THREE.Color('#1b2414');
menuScene.fog = new THREE.Fog('#1b2414', 6, 16);
const menuCam = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
{
  menuScene.add(new THREE.HemisphereLight('#dfe8c8', '#2a3020', 1.4));
  const key = new THREE.DirectionalLight('#fff1d6', 2.4); key.position.set(-3, 5, 4); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -2, right: 2, top: 3, bottom: -1 });
  menuScene.add(key);
  const rim = new THREE.DirectionalLight('#9fd0ff', 1.6); rim.position.set(3, 3, -4); menuScene.add(rim);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(4, 40), new THREE.MeshStandardMaterial({ color: '#2c3622', roughness: 1 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; menuScene.add(floor);
}
let menuHero = null;

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = camBullet.aspect = camView.aspect = menuCam.aspect = w / h;
  camera.updateProjectionMatrix();
  camBullet.updateProjectionMatrix();
  camView.updateProjectionMatrix();
  menuCam.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

const fx = new Fx(scene);

// silah (dürbün dışındayken sağ altta görünür)
const rifle = new THREE.Group();
{
  const dark = new THREE.MeshLambertMaterial({ color: '#3d423d' });
  const stock = new THREE.MeshLambertMaterial({ color: '#6b6a4a' });
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.9, 10), dark);
  barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0, -0.75);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.5), dark); body.position.set(0, -0.01, -0.15);
  const st = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.45), stock); st.position.set(0, -0.05, 0.28);
  const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.36, 12), dark);
  scopeTube.rotation.x = Math.PI / 2; scopeTube.position.set(0, 0.08, -0.15);
  const lensF = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.035, 0.08, 12), dark);
  lensF.rotation.x = Math.PI / 2; lensF.position.set(0, 0.08, -0.35);
  const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 6), dark);
  bolt.rotation.z = Math.PI / 2; bolt.position.set(0.06, 0.01, -0.02);
  rifle.add(barrel, body, st, scopeTube, lensF, bolt);
  rifle.position.set(0.24, -0.24, -0.5);
  rifle.rotation.y = 0.05;
  rifle.scale.setScalar(0.85);
  rifle.traverse((m) => { m.frustumCulled = false; });
}

// mermi (sadece mermi kamerasında görünür)
const bulletMesh = new THREE.Group();
{
  const brass = new THREE.MeshStandardMaterial({ color: '#c9a14a', metalness: 0.9, roughness: 0.25 });
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.04, 12), brass);
  tip.rotation.x = -Math.PI / 2; tip.position.z = -0.035;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 12), brass);
  body.rotation.x = Math.PI / 2;
  bulletMesh.add(tip, body);
  bulletMesh.scale.setScalar(3);
  bulletMesh.visible = false;
  scene.add(bulletMesh);
}
const trailGeo = new THREE.BufferGeometry();
const TRAIL_N = 40;
trailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL_N * 3), 3));
const trail = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35 }));
trail.frustumCulled = false;
trail.visible = false;
scene.add(trail);

/* ================= OYUN DURUMU ================= */
let game = null;
const humansReady = loadHumans().then(() => { humansLoaded = true; }).catch((e) => { console.error('Model yüklenemedi', e); });

const ui = {
  toast(text, time = 2.2) {
    const el = $('toast');
    el.textContent = text;
    el.style.opacity = 1;
    clearTimeout(this._tt);
    this._tt = setTimeout(() => { el.style.opacity = 0; }, time * 1000);
  },
};

function startMission(index) {
  endMission();
  const M = MISSIONS[index];
  const world = new World(scene, M.theme, M.seed, quality);
  game = {
    index, M, world, scene, fx, ui, sound: Sound,
    actors: [],
    t: 0, timeLeft: M.time, ammo: M.ammo, shots: 0, hits: 0, heads: 0,
    yaw: 0, pitch: -0.04, scoped: false, zoomI: 1, fov: BASE_FOV,
    stamina: 1, holding: false, exhausted: 0, recoil: 0, boltT: 0,
    bullets: [], timeScale: 1, cam: null,
    state: 'intro', introT: 1.6, endT: 0, result: null, paused: false,
    alarm: false, hostageT: null,
  };
  M.build(world);
  world.perch(M.perch, M.perchStyle);
  game.story = STORY[M.id] || null;
  game.said = new Set(); game.radioQ = []; game.radioT = 0; game.kills = 0;
  game.hero = new Hero(scene, profile.camo, quality === 'high');
  game.hero.update(0, 'aim', 0, 0);
  {
    // göz (nişan kamerası) karakterin başında olsun
    const h = game.hero.B.head.getWorldPosition(new THREE.Vector3());
    game.heroHead = h.clone().sub(game.hero.group.position);
    game.eyeY = M.perch + game.heroHead.y + 0.1;
  }
  game.aimDist = 150;
  for (const spec of M.actors) {
    const a = createActor(game, spec);
    a.spec = a.spec || spec;
    game.actors.push(a);
  }
  camera.position.set(0, game.eyeY, 0);
  game.focus = missionFocus();
  // gölgeleri bir kez hazırla
  renderer.shadowMap.needsUpdate = true;
  Sound.startAmbient();
  setScope(false);
  $('missionName').textContent = M.name.toLocaleUpperCase('tr');
  $('windTxt').textContent = Math.abs(M.wind).toFixed(1);
  $('windArrow').style.transform = `rotate(${M.wind >= 0 ? 0 : 180}deg)`;
  $('windArrow').style.opacity = M.wind === 0 ? 0.3 : 1;
  renderAmmo();
  updateObjectives();
  showScreen(null);
  placeHero();
  if (game.story) {
    playCine(game.story.intro, () => { game.state = 'intro'; game.introT = 1.0; $('hud').classList.add('on'); ui.toast(game.story.title, 2); }, true);
  } else {
    $('hud').classList.add('on');
    ui.toast(M.name, 2);
  }
}

// hedeflerin ortası: sinematik çekimler için
function missionFocus() {
  const c = new THREE.Vector3(); let n = 0;
  for (const a of game.actors) if (a.kind !== 'civilian') { c.add(a.group.position); n++; }
  return n ? c.divideScalar(n) : new THREE.Vector3(0, 0, -150);
}
function placeHero() {
  const h = game.hero, o = game.heroHead;
  const yaw = camera.rotation.y;
  h.group.position.set(-(o.x * Math.cos(yaw) + o.z * Math.sin(yaw)), game.M.perch, -(-o.x * Math.sin(yaw) + o.z * Math.cos(yaw)));
}

function endMission() {
  if (!game) return;
  endCine(false);
  hideDialog();
  $('scope').classList.remove('on'); $('cross').classList.remove('on');
  if (game.hero) game.hero.dispose();
  for (const a of game.actors) a.dispose();
  game.world.dispose();
  fx.clear();
  Sound.stopAmbient();
  bulletMesh.visible = trail.visible = false;
  game = null;
}

/* ================= HEDEF SAYIMI ================= */
function countKind(kind) {
  const list = game.actors.filter((a) => a.kind === kind);
  return [list.filter((a) => !a.alive).length, list.length];
}

function objectiveProgress(o) {
  switch (o.type) {
    case 'targets': return countKind('steel');
    case 'enemies': { const l = game.actors.filter((a) => a.kind === 'enemy' && !a.spec.boss); return [l.filter((a) => !a.alive).length, l.length]; }
    case 'drones': return countKind('drone');
    case 'truck': { const [d, n] = countKind('truck'); return [d, n]; }
    case 'bomb': { const [d, n] = countKind('bomb'); return [d, n]; }
    case 'boss': { const l = game.actors.filter((a) => a.spec.boss); return [l.filter((a) => !a.alive).length, l.length]; }
    default: return [0, 1];
  }
}

function updateObjectives() {
  const html = game.M.objectives.map((o) => {
    const [d, n] = objectiveProgress(o);
    const done = d >= n;
    return `<div class="${done ? 'done' : ''}">${done ? '✔' : '▸'} ${o.text} ${n > 1 ? d + '/' + n : ''}</div>`;
  }).join('');
  $('objectives').innerHTML = html;
}

function allDone() { return game.M.objectives.every((o) => { const [d, n] = objectiveProgress(o); return d >= n; }); }

/* ================= DÜRBÜN ================= */
function setScope(on) {
  if (!game) return;
  game.scoped = on;
  $('scope').classList.toggle('on', on);
  $('cross').classList.toggle('on', !on);
  $('scopeBtn').classList.toggle('held', on);
  rifle.visible = false;
  if (on) Sound.zoom();
}
function setZoom(i) {
  if (!game) return;
  game.zoomI = clamp(i, 0, ZOOMS.length - 1);
  $('zoomTxt').textContent = ZOOMS[game.zoomI] + 'x';
  Sound.zoom();
}

/* ================= BALİSTİK ================= */
const ray = new THREE.Raycaster();
const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3();

function hitList() {
  const list = game.world.colliders.slice();
  for (const a of game.actors) if (a.group.visible) for (const m of a.hitMeshes) if (a.alive || a.kind === 'truck') list.push(m);
  return list;
}

function castSegment(from, to, list) {
  tmpV.subVectors(to, from);
  const len = tmpV.length();
  if (len < 1e-6) return null;
  ray.set(from, tmpV.normalize());
  ray.far = len;
  const hits = ray.intersectObjects(list, false);
  let best = hits.length ? hits[0] : null;
  // zemin
  const y1 = game.world.heightAt(to.x, to.z);
  if (to.y < y1) {
    const y0 = game.world.heightAt(from.x, from.z);
    const a = from.y - y0, b = to.y - y1;
    const k = a / Math.max(1e-6, a - b);
    const gp = new THREE.Vector3().lerpVectors(from, to, clamp(k, 0, 1));
    const gd = gp.distanceTo(from);
    if (!best || gd < best.distance) best = { point: gp, distance: gd, object: null, ground: true };
  }
  return best;
}

// Merminin yolunu hesapla (yan etki yok): ilk çarpma noktası
function predict(pos, vel, list, maxT = 2.5) {
  const p = pos.clone(), v = vel.clone(), next = new THREE.Vector3();
  const h = 1 / 120;
  let t = 0;
  while (t < maxT) {
    v.x += game.M.wind * WIND_FACTOR * h;
    v.y -= GRAVITY * h;
    next.copy(p).addScaledVector(v, h);
    const hit = castSegment(p, next, list);
    if (hit) return { hit, t: t + h * (hit.distance / Math.max(1e-6, next.distanceTo(p))) };
    p.copy(next);
    t += h;
  }
  return null;
}

// Mesafe ölçer: nişangâhın çok yakınında bir hedef varsa onun mesafesini al
// (kafanın kenarına nişan alınca arkadaki binayı ölçüp mermiyi yukarı göndermesin)
function nearTargetRange(dir) {
  let best = Infinity, bestAng = Infinity;
  for (const a of game.actors) {
    if (!a.alive || !a.group.visible) continue;
    a.worldCenter(tmpV2);
    tmpV.subVectors(tmpV2, camera.position);
    const d = tmpV.length();
    const ang = tmpV.normalize().angleTo(dir);
    if (ang < Math.max(0.006, 3 / d) && ang < bestAng) { bestAng = ang; best = d; }
  }
  return best;
}

function rangeAtCenter() {
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  const near = nearTargetRange(dir);
  if (isFinite(near)) return near;
  ray.set(camera.position, dir);
  ray.far = 2000;
  const hits = ray.intersectObjects(hitList(), false);
  let d = hits.length ? hits[0].distance : Infinity;
  // zemin: adım adım
  for (let s = 2; s < Math.min(d, 1500); s *= 1.08) {
    tmpV2.copy(camera.position).addScaledVector(dir, s);
    if (tmpV2.y < game.world.heightAt(tmpV2.x, tmpV2.z)) { d = Math.min(d, s); break; }
  }
  return d;
}

function fire() {
  if (!game || game.state !== 'play' || game.paused) return;
  if (game.boltT > 0) return;
  if (game.ammo <= 0) { ui.toast('Mermi kalmadı!'); Sound.click(); return; }
  Sound.unlock();
  game.ammo--; game.shots++;
  renderAmmo();

  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  // dürbün otomatik mesafe ayarı (sadece düşüş; rüzgâr oyuncuya kalır)
  let range = rangeAtCenter();
  if (!isFinite(range)) range = 600;
  range = clamp(range, 20, 1200);
  const tFlight = range / BULLET_SPEED;
  const lift = Math.atan2(0.5 * GRAVITY * tFlight * tFlight, range);
  const right = new THREE.Vector3().crossVectors(dir, camera.up).normalize();
  const up = new THREE.Vector3().crossVectors(right, dir).normalize();
  const shotDir = dir.clone().applyAxisAngle(right, lift).normalize();

  const start = camera.position.clone().addScaledVector(dir, 0.6).addScaledVector(up, -0.05);
  const vel = shotDir.multiplyScalar(BULLET_SPEED);
  const bullet = { pos: start.clone(), vel, t: 0, trail: [] };
  game.bullets.push(bullet);

  Sound.shot();
  Sound.bolt();
  if (game.scoped) fx.muzzle(camera.position.clone().addScaledVector(dir, 1.6).addScaledVector(up, -0.15).addScaledVector(right, 0.15));
  else fx.muzzle(game.hero.muzzleWorld(new THREE.Vector3()));
  game.hero.recoil = 1;
  game.recoil = 1;
  game.boltT = BOLT_TIME;
  $('fireBtn').classList.add('reload');
  flash(0.15);

  // mermi kamerası?
  const pred = predict(start, vel, hitList());
  if (pred && pred.hit.object && pred.hit.object.userData.actor) {
    const a = pred.hit.object.userData.actor;
    const partName = pred.hit.object.userData.part;
    const meaningful = (a.kind === 'enemy' || a.kind === 'drone' || a.kind === 'bomb' || (a.kind === 'truck' && partName === 'tank') || a.kind === 'steel') && a.alive;
    if (meaningful) {
      const remaining = game.actors.filter((x) => x.isTarget && x !== a).length;
      const dist = pred.hit.point.distanceTo(start);
      const cinematic = remaining === 0 || partName === 'head' || (dist > 170 && Math.random() < 0.45) || a.kind === 'truck' || a.kind === 'bomb';
      if (cinematic) startBulletCam(bullet, pred.t);
    }
  }
}

function startBulletCam(bullet, flightTime) {
  game.cam = { bullet, phase: 'fly', realT: 0, after: 0 };
  game.timeScale = clamp(flightTime / 1.9, 0.02, 0.6);
  game.state = 'cam';
  $('hud').classList.add('cam');
  $('scope').classList.remove('on');
  $('cross').classList.remove('on');
  bulletMesh.visible = true;
  trail.visible = true;
  Sound.whoosh();
}

function endBulletCam() {
  game.cam = null;
  game.timeScale = 1;
  bulletMesh.visible = trail.visible = false;
  $('hud').classList.remove('cam');
  if (game.state === 'cam') game.state = 'play';
  setScope(game.scoped);
  checkEnd();
}

function updateBullets(dt) {
  const list = hitList();
  for (let i = game.bullets.length - 1; i >= 0; i--) {
    const b = game.bullets[i];
    let remaining = dt;
    let done = false;
    while (remaining > 0 && !done) {
      const h = Math.min(remaining, 1 / 240);
      remaining -= h;
      b.vel.x += game.M.wind * WIND_FACTOR * h;
      b.vel.y -= GRAVITY * h;
      const next = b.pos.clone().addScaledVector(b.vel, h);
      const hit = castSegment(b.pos, next, list);
      if (hit) { onImpact(b, hit); done = true; b.pos.copy(hit.point); }
      else b.pos.copy(next);
      b.t += h;
      if (b.t > 3) done = true;
    }
    b.trail.push(b.pos.clone());
    if (b.trail.length > TRAIL_N) b.trail.shift();
    if (done) {
      game.bullets.splice(i, 1);
      if (game.cam && game.cam.bullet === b) { game.cam.phase = 'impact'; game.cam.impactPoint = b.pos.clone(); game.cam.after = 0; game.timeScale = 0.3; }
      else if (!game.cam) checkEnd();
    }
  }
}

function alertAround(point, radius) {
  for (const a of game.actors) {
    if (a.kind !== 'enemy' && a.kind !== 'civilian') continue;
    if (!a.alive || a.alert) continue;
    if (a.group.position.distanceTo(point) < radius) {
      a.setAlert(point);
      if (a.kind === 'enemy' && !game.alarm) {
        game.alarm = true;
        Sound.alarm();
        ui.toast('Fark edildin! Hedefler kaçıyor!');
        radio('alarm');
        if (game.M.hostageTimer && a.spec.tag === 'guard') game.hostageT = game.M.hostageTimer;
      }
    }
  }
}

function onImpact(b, hit) {
  const dir = b.vel.clone().normalize();
  const obj = hit.object;
  const actor = obj && obj.userData.actor;
  if (actor) {
    actor.lastHitPoint = hit.point;
    const res = actor.hit(obj.userData.part, dir, hit.point);
    if (!res) { fx.dust(hit.point, '#999', 4, 0.5); return; }
    if (res.armor) {
      Sound.impact(false); alertAround(hit.point, 40);
      if (res.boss) { game.hits++; showHitmark(false); fx.sparks(hit.point, 8); radio('bossHit'); }
      return;
    }
    if (actor.kind === 'civilian' || actor.kind === 'hostage') {
      fx.dust(hit.point, '#aaa', 6, 0.6);
      game.result = { win: false, reason: actor.kind === 'hostage' ? 'Rehine vuruldu! Görev başarısız.' : 'Bir sivil vuruldu! Keskin nişancı asla masumlara ateş etmez.' };
      if (game.state !== 'cam') game.state = 'ending';
      game.endT = 1.2;
      Sound.fail();
      return;
    }
    game.hits++;
    if (res.head) game.heads++;
    game.kills++;
    if (game.kills === 1) { radio('firstHit'); radio('firstKill'); }
    if (actor.spec && actor.spec.boss) radio('bossDown');
    if (actor.kind === 'bomb') radio('bombDone');
    showHitmark(res.head);
    Sound.hitConfirm(res.head);
    if (actor.kind === 'enemy') {
      fx.dust(hit.point, '#8a8a80', 5, 0.5);
      ui.toast(res.head ? 'KAFADAN! Etkisiz.' : 'Hedef etkisiz.');
      alertAround(actor.group.position, 70);
    } else if (actor.kind === 'steel') {
      fx.dust(hit.point, '#c8b088', 6, 0.5);
      ui.toast(res.bull ? 'TAM ON İKİDEN!' : 'İsabet!');
    } else if (actor.kind === 'drone') {
      ui.toast('Drone düştü!');
      Sound.impact(false);
    } else if (actor.kind === 'truck') {
      Sound.boom();
      ui.toast('Kamyon durduruldu!');
      alertAround(actor.group.position, 80);
    } else if (actor.kind === 'bomb') {
      ui.toast('BOMBA ETKİSİZ!', 3);
      Sound.success();
    }
    updateObjectives();
    if (game.actors.filter((x) => x.isTarget).length === 1) radio('lastOne');
  } else {
    const color = hit.ground ? (game.world.theme.ground) : '#bbbbbb';
    fx.dust(hit.point, color, 10, 0.8);
    if (!hit.ground) fx.sparks(hit.point, 5);
    Sound.impact(hit.ground);
    alertAround(hit.point, 28);
  }
}

/* ================= OYUN SONU ================= */
function checkEnd() {
  if (!game || game.state === 'ending' || game.state === 'done' || game.state === 'story') return;
  if (game.result) { game.state = 'ending'; game.endT = Math.max(game.endT, 0.8); return; }
  if (allDone()) {
    game.result = { win: true };
    game.state = 'ending';
    game.endT = 1.6;
    Sound.success();
    return;
  }
  if (game.ammo <= 0 && game.bullets.length === 0) fail('Mermin bitti, hedefler hâlâ ayakta.');
}

function fail(reason) {
  if (!game || game.result) return;
  game.result = { win: false, reason };
  if (game.state !== 'cam') { game.state = 'ending'; game.endT = 1.4; }
  Sound.fail();
}

function finish() {
  game.state = 'done';
  const M = game.M, r = game.result;
  const prog = Store.get('progress', { unlocked: 0, stars: {} });
  let stars = 0;
  if (r.win) {
    stars = 1 + (game.shots === game.hits ? 1 : 0) + (game.timeLeft >= M.time * 0.4 ? 1 : 0);
    prog.stars[M.id] = Math.max(prog.stars[M.id] || 0, stars);
    prog.unlocked = Math.max(prog.unlocked, Math.min(MISSIONS.length - 1, game.index + 1));
    Store.set('progress', prog);
  }
  const last = game.index === MISSIONS.length - 1;
  $('resTitle').textContent = r.win ? (last ? (M.id === 'bomb' ? 'ŞEHİR KURTULDU!' : 'OPERASYON TAMAMLANDI') : 'BÖLÜM TAMAMLANDI') : 'GÖREV BAŞARISIZ';
  $('resStars').innerHTML = [0, 1, 2].map((i) => `<span class="${i < stars ? '' : 'off'}">★</span>`).join('');
  $('resStars').style.display = r.win ? '' : 'none';
  $('resTxt').textContent = r.win ? (last ? 'Akrep Operasyonu tamamlandı. ' + heroName() + ', sen gerçek bir kahramansın!' : 'Temiz iş. Sıradaki bölüm açıldı.') : r.reason + (game.story ? '  ' + fillName(game.story.fail, heroName()) : '');
  const acc = game.shots ? Math.round(game.hits / game.shots * 100) : 0;
  $('resStats').innerHTML = `<span>İsabet oranı</span><span class="v">%${acc} (${game.hits}/${game.shots})</span>`
    + `<span>Kafadan / tam isabet</span><span class="v">${game.heads}</span>`
    + `<span>Kalan süre</span><span class="v">${fmtTime(game.timeLeft)}</span>`
    + (r.win ? `<span>Yıldız şartları</span><span class="v" style="font-size:14px;color:#9aa58a">Hiç ıskalama • Sürenin %40'ı kalsın</span>` : '');
  const btns = $('resBtns');
  btns.innerHTML = '';
  const add = (label, cls, fn) => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = label; b.onclick = () => { Sound.click(); fn(); }; btns.appendChild(b); };
  if (r.win && !last) add('SONRAKİ BÖLÜM ▶', 'big', () => openBrief(game.index + 1));
  add('TEKRAR', r.win && !last ? 'alt' : 'big', () => startMission(game.index));
  add('MENÜ', 'alt', goMenu);
  $('hud').classList.remove('on');
  showScreen('result');
}

/* ================= DÖNGÜ ================= */
let last = performance.now();
let rangeTimer = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const dtReal = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!game) { renderMenu(dtReal); return; }
  if (game.paused) return;

  const dt = dtReal * game.timeScale;
  game.t += dtReal;

  if (game.state === 'intro') {
    game.introT -= dtReal;
    if (game.introT <= 0) { game.state = 'play'; radio('start'); }
  }
  if (game.state === 'play' && game.timeLeft < 30 && game.M.time > 60) radio('lowTime');
  updateRadio(dtReal);

  // süre
  if (game.state === 'play' || game.state === 'cam') {
    game.timeLeft -= dt;
    if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      if (!game.result) {
        if (game.M.id === 'bomb') { const b = game.actors.find((a) => a.kind === 'bomb'); if (b) { fx.explosion(b.group.position, 3); Sound.boom(); } fail('Süre doldu, bomba patladı!'); }
        else fail('Süre doldu.');
      }
    }
    if (game.hostageT != null && !game.result) {
      const guardsLeft = game.actors.some((a) => a.alive && a.spec.tag === 'guard');
      if (!guardsLeft) game.hostageT = null;
      else {
        game.hostageT -= dt;
        ui.toast('Rehine tehlikede! ' + Math.ceil(game.hostageT) + ' sn', 0.4);
        if (game.hostageT <= 0) fail('Korumalar rehineyi kaçırdı.');
      }
    }
  }
  const tl = $('timer');
  tl.textContent = fmtTime(game.timeLeft);
  tl.classList.toggle('low', game.timeLeft < 20);

  // nişancı
  updateAim(dtReal);

  // dünya
  for (const a of game.actors) { a.update(dt); if (a.updateFx) a.updateFx(); }
  updateBullets(dt);
  fx.update(dt);
  game.world.update(game.t);
  if (game.state === 'play') checkWorldFails();

  // drone sesi
  let near = Infinity;
  for (const a of game.actors) if (a.kind === 'drone' && a.alive && a.group.visible) near = Math.min(near, a.distanceTo(camera.position));
  Sound.setDroneHum(near < 400 ? (1 - near / 400) : 0);

  // mesafe ölçer
  rangeTimer -= dtReal;
  if (game.scoped && rangeTimer <= 0) {
    rangeTimer = 0.12;
    const r = rangeAtCenter();
    $('rangeTxt').textContent = isFinite(r) && r < 1500 ? Math.round(r) + ' m' : '---';
  }

  // mermi kamerası
  if (game.cam) updateBulletCam(dtReal);

  if (game.state === 'ending') {
    game.endT -= dtReal;
    if (game.endT <= 0) {
      if (game.result.win && game.story && !game.outroDone) {
        game.outroDone = true;
        $('hud').classList.remove('on');
        playCine(game.story.outro, finish, false);
      } else finish();
    }
  }

  // karakter ve kameralar
  placeHero();
  game.hero.update(dtReal, 'aim', camera.rotation.y, camera.rotation.x);
  game.hero.group.visible = !(game.scoped && !game.cam && game.state !== 'story');
  let view = camera;
  if (game.cam) view = camBullet;
  else if (game.state === 'story') { updateCine(dtReal); view = camView; }
  else if (!game.scoped) { updateThirdPerson(dtReal); view = camView; }
  renderer.render(scene, view);
}
requestAnimationFrame(frame);

function checkWorldFails() {
  const M = game.M;
  if (M.droneLimit) {
    for (const a of game.actors) if (a.kind === 'drone' && a.alive && a.group.visible && a.distanceTo(camera.position) < M.droneLimit) {
      fx.explosion(a.group.position, 1); Sound.boom(); a.alive = false; a.group.visible = false;
      fail('Bir drone üsse ulaştı!');
    }
  }
  for (const a of game.actors) if (a.kind === 'truck' && a.escaped) fail('Kamyon kaçtı!');
}

function updateAim(dt) {
  const g = game;
  // nefes
  if (g.holding && g.exhausted <= 0) {
    g.stamina -= dt / 4.5;
    if (g.stamina <= 0) { g.stamina = 0; g.exhausted = 1.6; g.holding = false; $('breathBtn').classList.remove('held'); Sound.breath(false); }
  } else {
    g.stamina = Math.min(1, g.stamina + dt / 5);
    if (g.exhausted > 0) g.exhausted -= dt;
  }
  $('breathBar').firstElementChild.style.width = (g.stamina * 100) + '%';

  // silahı doldur
  if (g.boltT > 0) {
    g.boltT -= dt;
    if (g.boltT <= 0) $('fireBtn').classList.remove('reload');
  }

  // FOV
  const targetFov = g.scoped ? SCOPE_FOV / ZOOMS[g.zoomI] : BASE_FOV;
  g.fov = lerp(g.fov, targetFov, 1 - Math.pow(0.0001, dt));
  camera.fov = g.fov;
  camera.updateProjectionMatrix();

  // titreme
  const t = g.t;
  const steady = g.holding && g.exhausted <= 0 ? 0.12 : g.exhausted > 0 ? 1.5 : 1;
  const amp = (g.scoped ? 0.0024 : 0.001) * steady;
  const sx = (Math.sin(t * 0.9) * 0.6 + Math.sin(t * 1.73 + 1) * 0.4) * amp;
  const sy = (Math.sin(t * 1.31 + 2) * 0.6 + Math.sin(t * 0.57) * 0.4) * amp;
  // geri tepme
  g.recoil = Math.max(0, g.recoil - dt * 3.2);
  const kick = Math.sin(Math.min(1, g.recoil) * Math.PI) * 0.05 * (g.scoped ? 1 : 0.6);

  camera.rotation.y = g.yaw + sx;
  camera.rotation.x = clamp(g.pitch + sy + kick, -1.2, 1.0);
  rifle.position.z = -0.5 + g.recoil * 0.08;
  rifle.rotation.x = g.recoil * 0.15;
  rifle.position.y = -0.24 + Math.sin(t * 1.4) * 0.003;
}

function updateBulletCam(dtReal) {
  const c = game.cam;
  c.realT += dtReal;
  const b = c.bullet;
  if (c.phase === 'fly') {
    const dir = b.vel.clone().normalize();
    const side = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
    const sway = Math.sin(c.realT * 1.5) * 0.4;
    camBullet.position.copy(b.pos).addScaledVector(dir, -1.6).addScaledVector(side, 0.45 + sway).add(new THREE.Vector3(0, 0.22, 0));
    camBullet.lookAt(tmpV.copy(b.pos).addScaledVector(dir, 3));
    bulletMesh.position.copy(b.pos);
    bulletMesh.lookAt(tmpV.copy(b.pos).add(dir));
    bulletMesh.rotateY(Math.PI); // lookAt +Z'yi çevirir; ucumuz -Z'de
    c.spin = (c.spin || 0) + dtReal * 20;
    bulletMesh.rotateZ(c.spin); // kendi ekseni etrafında dönsün
    const arr = trail.geometry.attributes.position.array;
    for (let i = 0; i < TRAIL_N; i++) {
      const p = b.trail[Math.max(0, b.trail.length - TRAIL_N + i)] || b.pos;
      arr[i * 3] = p.x; arr[i * 3 + 1] = p.y; arr[i * 3 + 2] = p.z;
    }
    trail.geometry.attributes.position.needsUpdate = true;
    if (c.realT > 6) endBulletCam();
  } else {
    bulletMesh.visible = false;
    c.after += dtReal;
    if (c.after < 0.05) {
      const back = camBullet.position.clone().sub(c.impactPoint).setY(0).normalize();
      c.watchFrom = c.impactPoint.clone().addScaledVector(back, 7).add(new THREE.Vector3(2, 2, 0));
    }
    camBullet.position.lerp(c.watchFrom, Math.min(1, dtReal * 3));
    camBullet.lookAt(c.impactPoint.clone().add(new THREE.Vector3(0, 0.6, 0)));
    game.timeScale = lerp(game.timeScale, 1, dtReal * 1.2);
    if (c.after > 1.7) endBulletCam();
  }
}

/* ================= ÜÇÜNCÜ ŞAHIS KAMERA ================= */
const _dir = new THREE.Vector3(), _right = new THREE.Vector3(), _look = new THREE.Vector3();
const WUP = new THREE.Vector3(0, 1, 0);
function updateThirdPerson(dt) {
  camera.getWorldDirection(_dir);
  _right.crossVectors(_dir, WUP).normalize();
  rangeTimer3 -= dt;
  if (rangeTimer3 <= 0) { rangeTimer3 = 0.2; const r = rangeAtCenter(); game.aimDist = clamp(isFinite(r) ? r : 400, 12, 800); }
  camView.position.copy(camera.position).addScaledVector(_dir, -2.2).addScaledVector(_right, 0.85).addScaledVector(WUP, 0.62);
  camView.lookAt(_look.copy(camera.position).addScaledVector(_dir, game.aimDist));
  if (camView.fov !== BASE_FOV) { camView.fov = BASE_FOV; camView.updateProjectionMatrix(); }
}
let rangeTimer3 = 0;

/* ================= SİNEMATİK + DİYALOG ================= */
const cine = { lines: null, i: 0, done: null, t: 0, lineT: 0, snap: true, pos: new THREE.Vector3(), look: new THREE.Vector3(), typed: 0 };

function playCine(lines, done, chapterCard) {
  cine.lines = lines; cine.i = -1; cine.done = done; cine.t = 0; cine.snap = true;
  game.state = 'story';
  setScope(false);
  document.body.classList.add('cine');
  $('cine').classList.add('on');
  const card = $('chapter');
  if (chapterCard && game.story) {
    $('chNo').textContent = game.story.chapter;
    $('chTitle').textContent = game.story.title;
    card.classList.remove('show'); void card.offsetWidth; card.classList.add('show');
  } else card.classList.remove('show');
  nextLine();
}
function nextLine() {
  cine.i++;
  if (!cine.lines || cine.i >= cine.lines.length) { endCine(true); return; }
  const L = cine.lines[cine.i];
  cine.lineT = 0;
  showDialog(L, false);
}
function endCine(callDone) {
  if (!cine.lines) return;
  const done = cine.done;
  cine.lines = null; cine.done = null;
  document.body.classList.remove('cine');
  $('cine').classList.remove('on');
  hideDialog();
  if (callDone && done) done();
}
function cineTap() {
  if (!cine.lines) return;
  if (dlg.full && dlg.shown < dlg.full.length) { dlg.shown = dlg.full.length; $('dlgText').textContent = dlg.full; return; }
  Sound.click();
  nextLine();
}
function shotFor(shot, t) {
  const P = cine.pos, Lk = cine.look;
  const yaw = camera.rotation.y;
  const fwd = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
  const side = new THREE.Vector3(-fwd.z, 0, fwd.x);
  const head = game.hero.B.head.getWorldPosition(new THREE.Vector3());
  const F = game.focus;
  if (shot === 'hero') {
    const a = Math.sin(t * 0.25) * 0.25;
    P.copy(head).addScaledVector(fwd, 1.9).addScaledVector(side, 0.9 + a).add(new THREE.Vector3(0, 0.05, 0));
    Lk.copy(head).add(new THREE.Vector3(0, -0.2, 0));
  } else if (shot === 'target') {
    const base = Math.atan2(-F.x, -F.z) + 0.5 + t * 0.06;
    P.set(F.x + Math.sin(base) * 26, F.y + 9, F.z + Math.cos(base) * 26);
    Lk.copy(F).add(new THREE.Vector3(0, 1.5, 0));
  } else if (shot === 'over') {
    P.copy(head).addScaledVector(fwd, -2.6).addScaledVector(side, 0.9).add(new THREE.Vector3(0, 0.6, 0));
    Lk.copy(F);
  } else if (shot === 'wide') {
    const m = new THREE.Vector3().lerpVectors(camera.position, F, 0.45);
    const a = t * 0.04;
    P.set(m.x + 60 * Math.cos(a), Math.max(camera.position.y, F.y) + 32, m.z + 40 + 20 * Math.sin(a));
    Lk.copy(m);
  } else {
    const a = shot === 'boss' ? game.actors.find((x) => x.spec && x.spec.boss) : game.actors[+shot.split(':')[1]];
    if (!a) return shotFor('target', t);
    const c = a.worldCenter(new THREE.Vector3());
    const ay = a.group.rotation.y + 0.5 + Math.sin(t * 0.3) * 0.2;
    P.set(c.x + Math.sin(ay) * 3.4, c.y + 0.6, c.z + Math.cos(ay) * 3.4);
    Lk.copy(c).add(new THREE.Vector3(0, 0.25, 0));
  }
}
const _cp = new THREE.Vector3(), _cl = new THREE.Vector3();
function updateCine(dt) {
  if (!cine.lines) return;
  cine.t += dt; cine.lineT += dt;
  const L = cine.lines[Math.min(cine.i, cine.lines.length - 1)];
  shotFor(L.shot || 'hero', cine.t);
  if (cine.snap || L.cut) { _cp.copy(cine.pos); _cl.copy(cine.look); cine.snap = false; }
  else { const k = 1 - Math.exp(-dt * 2.2); _cp.lerp(cine.pos, k); _cl.lerp(cine.look, k); }
  camView.position.copy(_cp); camView.lookAt(_cl);
  if (camView.fov !== 45) { camView.fov = 45; camView.updateProjectionMatrix(); }
  typeDialog(dt);
  // uzun süre dokunulmazsa kendiliğinden ilerle
  if (cine.lineT > 4 + (dlg.full ? dlg.full.length * 0.06 : 0)) nextLine();
}

const dlg = { full: '', shown: 0, acc: 0 };
function showDialog(L, isRadio) {
  const c = CAST[L.who] || CAST.demir;
  const name = heroName();
  const el = $('dialog');
  el.classList.toggle('radio', isRadio);
  el.classList.add('on');
  el.style.setProperty('--who', c.color);
  $('dlgBadge').textContent = c.badge;
  $('dlgName').textContent = fillName(c.name, name).toLocaleUpperCase('tr');
  dlg.full = fillName(L.text, name); dlg.shown = 0; dlg.acc = 0;
  $('dlgText').textContent = '';
  if (isRadio) Sound.radio();
}
function typeDialog(dt) {
  if (!dlg.full || dlg.shown >= dlg.full.length) return;
  dlg.acc += dt * 45;
  const n = Math.min(dlg.full.length, Math.floor(dlg.acc));
  if (n !== dlg.shown) { dlg.shown = n; $('dlgText').textContent = dlg.full.slice(0, n); }
}
function hideDialog() { $('dialog').classList.remove('on'); dlg.full = ''; }

// görev içi telsiz: her olay bir kez konuşulur
function radio(key) {
  if (!game || !game.story || !game.story.radio || game.said.has(key)) return;
  const lines = game.story.radio[key];
  if (!lines) return;
  game.said.add(key);
  game.radioQ.push(...lines);
}
function updateRadio(dt) {
  if (game.state === 'story') return;
  if (game.radioT > 0) {
    game.radioT -= dt;
    typeDialog(dt);
    if (game.radioT <= 0) hideDialog();
    return;
  }
  if (game.radioQ.length && !game.result) {
    const L = game.radioQ.shift();
    showDialog(L, true);
    game.radioT = clamp(L.text.length * 0.06, 2.6, 6);
  }
}

/* ================= MENÜ VİTRİNİ ================= */
function renderMenu(dt) {
  if (!menuHero && humansLoaded) {
    menuHero = new Hero(menuScene, profile.camo, true);
    menuHero.group.position.set(0, 0, 0);
  }
  if (menuHero) {
    menuHero.update(dt, 'stand', -Math.PI + 0.45 + Math.sin(performance.now() / 4000) * 0.2, 0);
  }
  // karakter ekranın sağ tarafında dursun
  const wide = innerWidth / innerHeight;
  const off = wide > 1.3 ? -1.25 : -0.7;
  menuCam.position.set(off, 1.25, 5.6);
  menuCam.lookAt(off, 0.98, 0); // kamera sola kayık: karakter ekranın sağında
  renderer.render(menuScene, menuCam);
}
let menuSpin = 0, humansLoaded = false;

/* ================= YARDIMCILAR ================= */
function fmtTime(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function renderAmmo() {
  $('ammo').innerHTML = Array.from({ length: game.M.ammo }, (_, i) => `<i class="${i < game.M.ammo - game.ammo ? 'used' : ''}"></i>`).join('');
}
function flash(op) { const f = $('flash'); f.style.transition = 'none'; f.style.opacity = op; requestAnimationFrame(() => { f.style.transition = 'opacity .25s'; f.style.opacity = 0; }); }
function showHitmark(head) {
  const h = $('hitmark');
  h.classList.toggle('head', head);
  h.classList.add('show');
  setTimeout(() => h.classList.remove('show'), 350);
}

/* ================= GİRİŞ ================= */
const view = $('view');
const look = { id: null, x: 0, y: 0 };

function rotate(dx, dy) {
  if (!game || game.state !== 'play' || game.paused) return;
  const k = 0.0042 * (game.fov / BASE_FOV) * (game.scoped ? 1.15 : 1);
  game.yaw -= dx * k;
  game.pitch = clamp(game.pitch - dy * k, -0.9, 0.5);
}

view.addEventListener('pointerdown', (e) => {
  Sound.unlock();
  if (!game) return;
  // fare: sağ tık dürbün, sol tuşla sürükleyerek bak (dokunmatikle aynı)
  if (e.pointerType === 'mouse' && e.button === 2) { setScope(!game.scoped); return; }
  if (look.id === null) { look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; }
});
view.addEventListener('pointermove', (e) => {
  if (e.pointerId !== look.id) return;
  rotate(e.clientX - look.x, e.clientY - look.y);
  look.x = e.clientX; look.y = e.clientY;
});
const lookEnd = (e) => { if (e.pointerId === look.id) look.id = null; };
view.addEventListener('pointerup', lookEnd);
view.addEventListener('pointercancel', lookEnd);
view.addEventListener('contextmenu', (e) => e.preventDefault());
view.addEventListener('wheel', (e) => { if (game && game.scoped) setZoom(game.zoomI + (e.deltaY < 0 ? 1 : -1)); }, { passive: true });

function hold(el, down, up) {
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); Sound.unlock(); down(); });
  if (up) { el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up); }
}
hold($('fireBtn'), fire);
hold($('scopeBtn'), () => game && setScope(!game.scoped));
hold($('zoomIn'), () => { if (game) { if (!game.scoped) setScope(true); setZoom(game.zoomI + 1); } });
hold($('zoomOut'), () => game && setZoom(game.zoomI - 1));
const breathDown = () => { if (!game || game.exhausted > 0) return; if (!game.holding) Sound.breath(true); game.holding = true; $('breathBtn').classList.add('held'); };
const breathUp = () => { if (!game) return; if (game.holding) Sound.breath(false); game.holding = false; $('breathBtn').classList.remove('held'); };
hold($('breathBtn'), breathDown, breathUp);
window.addEventListener('keydown', (e) => {
  if (!game) return;
  if (game.state === 'story') { if (e.code === 'Space' || e.code === 'Enter') cineTap(); if (e.code === 'Escape') endCine(true); return; }
  if (e.key === 'Shift') breathDown();
  if (e.code === 'Space') fire();
  if (e.code === 'KeyE') setScope(!game.scoped);
  if (e.code === 'Escape' || e.code === 'KeyP') togglePause();
});
window.addEventListener('keyup', (e) => { if (e.key === 'Shift') breathUp(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && game && !game.paused && game.state !== 'done') togglePause(); });

/* ================= MENÜLER ================= */
function showScreen(id) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
}

function togglePause() {
  if (!game || game.state === 'done') return;
  game.paused = !game.paused;
  if (game.paused) { breathUp(); look.id = null; }
  last = performance.now();
  showScreen(game.paused ? 'pause' : null);
}

function goMenu() {
  endMission();
  $('hud').classList.remove('on');
  refreshMenu();
  showScreen('menu');
}

function refreshMenu() {
  $('sndBtn').textContent = Sound.enabled ? 'SES: AÇIK' : 'SES: KAPALI';
  $('logoName').textContent = heroName().toLocaleUpperCase('tr');
  $('qualBtn').textContent = quality === 'high' ? 'GRAFİK: YÜKSEK' : 'GRAFİK: HIZLI';
  const prog = Store.get('progress', { unlocked: 0, stars: {} });
  const total = Object.values(prog.stars).reduce((a, b) => a + b, 0);
  $('totalStars').textContent = total ? '★ ' + total + ' / ' + MISSIONS.length * 3 : '';
}

function missionList() {
  const prog = Store.get('progress', { unlocked: 0, stars: {} });
  // Bölümler sırayla açılır. Eski sürüm tüm kilitleri açmış olsa bile
  // tamamlanmamış ilk görevin ötesini açık bırakma.
  let unlocked = 0;
  while (unlocked < MISSIONS.length - 1 && prog.stars[MISSIONS[unlocked].id]) unlocked++;
  prog.unlocked = unlocked;
  Store.set('progress', prog);
  const box = $('missionList');
  box.innerHTML = '';
  MISSIONS.forEach((M, i) => {
    const locked = i > prog.unlocked;
    const st = prog.stars[M.id] || 0;
    const b = document.createElement('button');
    b.className = 'mcard' + (locked ? ' locked' : '');
    const S = STORY[M.id];
    b.innerHTML = `<span class="no">${S ? S.chapter : 'GÖREV ' + (i + 1)}</span><span class="nm">${S ? S.title : M.name}</span><span class="meta">${M.tips[0]}</span><span class="st">${'★'.repeat(st)}<span style="opacity:.25">${'★'.repeat(3 - st)}</span></span>`;
    b.onclick = () => { if (locked) return; Sound.click(); openBrief(i); };
    box.appendChild(b);
  });
}

let briefIndex = 0;
function openBrief(i) {
  endMission();
  $('hud').classList.remove('on');
  briefIndex = i;
  const M = MISSIONS[i];
  const S = STORY[M.id];
  $('briefTag').textContent = (S ? S.chapter : 'GÖREV ' + (i + 1)) + ' / ' + MISSIONS.length + '  •  ' + M.name.toLocaleUpperCase('tr');
  $('briefTitle').textContent = S ? S.title : M.name.toLocaleUpperCase('tr');
  $('briefTxt').textContent = fillName(M.brief, heroName());
  $('briefList').innerHTML = M.tips.map((t) => `<li>${t}</li>`).join('')
    + `<li>Süre ${fmtTime(M.time)} • ${M.ammo} mermi</li>`
    + (M.actors.some((a) => a.type === 'civilian' || a.type === 'hostage') ? '<li class="bad">Sivillere ve rehinelere ateş etme!</li>' : '');
  showScreen('brief');
}

$('playBtn').onclick = () => { Sound.unlock(); Sound.click(); missionList(); showScreen('missions'); };
$('briefGo').onclick = () => { Sound.click(); showScreen('loading'); humansReady.then(() => setTimeout(() => startMission(briefIndex), 30)); };
$('helpBtn').onclick = () => { Sound.click(); showScreen('help'); };
$('charBtn').onclick = () => { Sound.unlock(); Sound.click(); openChar(); };
function openChar() {
  $('nameInp').value = heroName();
  const box = $('camoList'); box.innerHTML = '';
  for (const c of CAMOS) {
    const b = document.createElement('button');
    b.className = 'chip camo' + (c.id === profile.camo ? ' sel' : '');
    b.innerHTML = `<i style="background:${c.color}"></i>${c.name}`;
    b.onclick = () => { Sound.click(); profile.camo = c.id; Store.set('profile', profile); if (menuHero) menuHero.setCamo(c.id); openChar(); };
    box.appendChild(b);
  }
  showScreen('charScr');
}
$('nameInp').addEventListener('input', () => { profile.name = $('nameInp').value.replace(/[<>]/g, '').slice(0, 14); Store.set('profile', profile); });
$('charOk').onclick = () => { Sound.click(); $('nameInp').blur(); refreshMenu(); showScreen('menu'); };
$('cine').addEventListener('pointerdown', (e) => { e.preventDefault(); cineTap(); });
$('skipBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); Sound.click(); endCine(true); });
$('sndBtn').onclick = () => { Sound.unlock(); Sound.enabled = !Sound.enabled; refreshMenu(); };
$('qualBtn').onclick = () => { quality = quality === 'high' ? 'low' : 'high'; Store.set('quality', quality); applyQuality(); resize(); refreshMenu(); };
$('pauseBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); togglePause(); });
$('resumeBtn').onclick = togglePause;
$('restartBtn').onclick = () => { const i = game.index; startMission(i); };
$('quitBtn').onclick = goMenu;
document.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => { Sound.click(); if (b.dataset.go === 'missions') missionList(); if (b.dataset.go === 'menu') refreshMenu(); showScreen(b.dataset.go); }; });

// menü arka planı için ilk sahne: poligon
refreshMenu();
showScreen('menu');

// test ve hata ayıklama için
window.__sniper = { ready: humansReady, get game() { return game; }, startMission, fire, setScope, setZoom, MISSIONS, camera, renderer, scene };

// geliştirme: bir hedefi yakından görüntüle (__sniper.snap(actor)); __sniper.unsnap() kapatır
window.__sniper.snap = (a, dist = 4, ang = 0, h = 1.1, fov = 35) => {
  const cam = new THREE.PerspectiveCamera(fov, innerWidth / innerHeight, 0.05, 2000);
  const p = a.group.position, yaw = a.group.rotation.y + ang;
  cam.position.set(p.x + Math.sin(yaw) * dist, p.y + h, p.z + Math.cos(yaw) * dist);
  cam.lookAt(p.x, p.y + h * 0.8, p.z);
  renderer.render(scene, cam);
  let img = document.getElementById('dbgimg');
  if (!img) { img = document.createElement('img'); img.id = 'dbgimg'; img.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:contain;z-index:9999;background:#000'; document.body.appendChild(img); }
  img.src = renderer.domElement.toDataURL('image/jpeg', 0.85); img.style.display = 'block';
};
window.__sniper.unsnap = () => { const i = document.getElementById('dbgimg'); if (i) i.style.display = 'none'; };
