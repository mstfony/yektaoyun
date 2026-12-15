// Gerçekçi insan hedefleri: iskeletli 3B model (Soldier.glb), animasyon karışımı,
// davranışlar (sigara, telefon, dürbün, sohbet), alarmda siper alma ve vurulma düşüşü.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { rand, pick, clamp, TAU } from './util.js';

// SOLDIER: askerler (yüzü -Z), CIVIL: siviller ve rehine (Michelle, yüzü +Z)
let SOLDIER = null, CIVIL = null, loading = null;
export function loadHumans() {
  return (loading ||= (async () => {
    const loader = new GLTFLoader();
    const [sg, cg] = await Promise.all([loader.loadAsync('models/Soldier.glb'), loader.loadAsync('models/Michelle.glb')]);
    const clips = sg.animations.filter((c) => c.name !== 'TPose');
    SOLDIER = { scene: sg.scene, clips, rotY: Math.PI };
    CIVIL = { scene: cg.scene, clips: clips.map((c) => retarget(sg.scene, c, cg.scene)), rotY: 0 };
  })());
}

// Askerin animasyonunu farklı kök yönlü sivil iskelete aktar: her kemiğin dünya uzayındaki
// dinlenme pozuna göre dönüş farkı alınır, hedef iskelette aynı fark uygulanır.
function retarget(srcScene, clip, tgtScene) {
  const src = SkeletonUtils.clone(srcScene), tgt = SkeletonUtils.clone(tgtScene);
  src.updateMatrixWorld(true); tgt.updateMatrixWorld(true);
  const pairs = [];
  tgt.traverse((b) => {
    if (!b.isBone) return;
    const sb = src.getObjectByName(b.name);
    if (!sb) return;
    pairs.push({ b, sb, restS: sb.getWorldQuaternion(new THREE.Quaternion()), restT: b.getWorldQuaternion(new THREE.Quaternion()), times: [], vals: [] });
  });
  const hipsS = src.getObjectByName('mixamorigHips'), hipsT = tgt.getObjectByName('mixamorigHips');
  const restSP = hipsS.getWorldPosition(new THREE.Vector3()), restTP = hipsT.getWorldPosition(new THREE.Vector3());
  const hScale = restTP.y / restSP.y;
  const R = new THREE.Quaternion().setFromAxisAngle(UP, Math.PI), Ri = R.clone().invert();
  const mixer = new THREE.AnimationMixer(src);
  mixer.clipAction(clip).play();
  const world = new Map(), D = new THREE.Quaternion(), Wt = new THREE.Quaternion(), pw = new THREE.Quaternion();
  const posVals = [], times = [];
  const fps = 30, n = Math.max(2, Math.round(clip.duration * fps) + 1);
  for (let i = 0; i < n; i++) {
    const t = Math.min(i / fps, clip.duration);
    mixer.setTime(t); src.updateMatrixWorld(true);
    times.push(t);
    world.clear();
    for (const p of pairs) {
      p.sb.getWorldQuaternion(D).multiply(_q.copy(p.restS).invert());
      D.premultiply(R).multiply(Ri);
      Wt.copy(D).multiply(p.restT);
      world.set(p.b, Wt.clone());
      if (world.has(p.b.parent)) pw.copy(world.get(p.b.parent)); else p.b.parent.getWorldQuaternion(pw);
      const local = pw.invert().multiply(Wt);
      p.vals.push(local.x, local.y, local.z, local.w);
    }
    const sp = hipsS.getWorldPosition(new THREE.Vector3()).sub(restSP).applyQuaternion(R).multiplyScalar(hScale).add(restTP);
    const lp = hipsT.parent.worldToLocal(sp);
    posVals.push(lp.x, lp.y, lp.z);
  }
  const tracks = pairs.map((p) => new THREE.QuaternionKeyframeTrack(p.b.name + '.quaternion', times, p.vals));
  tracks.push(new THREE.VectorKeyframeTrack(hipsT.name + '.position', times, posVals));
  return new THREE.AnimationClip(clip.name, clip.duration, tracks);
}

/* ---------- kemik yardımcıları (hepsi dünya uzayında çalışır) ---------- */
const UP = new THREE.Vector3(0, 1, 0), ZERO = new THREE.Vector3();
const IDQ = new THREE.Quaternion();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3();
const _s = new THREE.Vector3(), _t = new THREE.Vector3(), _ax = new THREE.Vector3(), _pp = new THREE.Vector3(), _el = new THREE.Vector3();
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _q4 = new THREE.Quaternion();
const _m4 = new THREE.Matrix4();
const V = new THREE.Vector3(), W1 = new THREE.Vector3(), W2 = new THREE.Vector3(), W3 = new THREE.Vector3(), W4 = new THREE.Vector3();

function setWorldQ(bone, q) {
  bone.parent.getWorldQuaternion(_q3);
  bone.quaternion.copy(_q3.invert().multiply(q));
  bone.updateMatrixWorld(true);
}
// kemiği, çocuğuna giden yön `dir` olacak şekilde döndür (w: karışım oranı)
function aimBone(bone, child, dir, w = 1) {
  bone.getWorldPosition(_a); child.getWorldPosition(_b);
  _b.sub(_a).normalize();
  _q.setFromUnitVectors(_b, _c.copy(dir).normalize());
  if (w < 1) _q.slerpQuaternions(IDQ, _q, w);
  bone.getWorldQuaternion(_q2);
  setWorldQ(bone, _q2.premultiply(_q));
}
function turnBone(bone, axis, angle) {
  _q.setFromAxisAngle(axis, angle);
  bone.getWorldQuaternion(_q2);
  setWorldQ(bone, _q2.premultiply(_q));
}
// iki kemikli IK: kök→orta→uç zinciri, uç hedefe; dirsek/diz `pole` yönüne
function ik(root, mid, end, la, lb, target, pole, w = 1) {
  root.getWorldPosition(_s);
  _ax.subVectors(target, _s);
  const d = clamp(_ax.length(), Math.abs(la - lb) + 1e-3, (la + lb) * 0.999);
  _ax.normalize();
  const along = (la * la - lb * lb + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, la * la - along * along));
  _pp.copy(pole).addScaledVector(_ax, -pole.dot(_ax)).normalize();
  _el.copy(_s).addScaledVector(_ax, along).addScaledVector(_pp, h);
  _t.copy(_s).addScaledVector(_ax, d);
  aimBone(root, mid, _d.subVectors(_el, _s), w);
  mid.getWorldPosition(_e);
  aimBone(mid, end, _d.subVectors(_t, _e), w);
}
function lerpA(a, b, t) {
  const d = ((b - a + Math.PI * 3) % TAU) - Math.PI;
  return a + d * clamp(t, 0, 1);
}
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const smooth = (x) => x * x * (3 - 2 * x);

/* ---------- eşyalar ---------- */
const std = (color, rough = 0.7, metal = 0.1) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
const IM = {
  gun: std('#1c1d1f', 0.5, 0.4), gunWood: std('#3a2c20', 0.8), gunGrey: std('#3b3d3a', 0.6, 0.3),
  white: std('#eeeeea', 0.8), tip: new THREE.MeshBasicMaterial({ color: '#ff6a1a' }),
  phone: std('#111', 0.3, 0.5), screen: new THREE.MeshBasicMaterial({ color: '#8fc4ff' }),
  binoc: std('#2a2c28', 0.6, 0.2), burlap: std('#8a7350', 1.0), proxy: new THREE.MeshBasicMaterial(),
};
function im(geo, mat, x, y, z, parent) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; }

function buildRifle() {
  // +Z namlu yönü, dipçik ucu z = -0.45
  const g = new THREE.Group();
  im(new THREE.BoxGeometry(0.055, 0.09, 0.46), IM.gun, 0, 0, 0, g);
  im(new THREE.BoxGeometry(0.06, 0.07, 0.26), IM.gunGrey, 0, -0.005, 0.33, g);
  im(new THREE.CylinderGeometry(0.011, 0.011, 0.3, 8), IM.gun, 0, 0.01, 0.6, g).rotation.x = Math.PI / 2;
  im(new THREE.BoxGeometry(0.045, 0.11, 0.24), IM.gun, 0, -0.02, -0.33, g);
  const mag = im(new THREE.BoxGeometry(0.035, 0.16, 0.07), IM.gun, 0, -0.11, 0.08, g); mag.rotation.x = 0.25;
  const grip = im(new THREE.BoxGeometry(0.035, 0.11, 0.045), IM.gun, 0, -0.085, -0.12, g); grip.rotation.x = -0.35;
  im(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 8), IM.gun, 0, 0.07, 0.02, g).rotation.x = Math.PI / 2;
  return g;
}
function buildCig() {
  const g = new THREE.Group();
  im(new THREE.CylinderGeometry(0.0045, 0.0045, 0.08, 6), IM.white, 0, 0, 0, g).rotation.x = Math.PI / 2;
  g.tip = im(new THREE.SphereGeometry(0.0055, 6, 4), IM.tip, 0, 0, 0.04, g);
  return g;
}
function buildPhone() {
  const g = new THREE.Group();
  im(new THREE.BoxGeometry(0.07, 0.145, 0.009), IM.phone, 0, 0, 0, g);
  const s = new THREE.Mesh(new THREE.PlaneGeometry(0.062, 0.13), IM.screen); s.position.z = 0.005; g.add(s);
  return g;
}
function buildBinoc() {
  const g = new THREE.Group();
  for (const x of [-0.034, 0.034]) im(new THREE.CylinderGeometry(0.025, 0.028, 0.13, 10), IM.binoc, x, 0, 0, g).rotation.x = Math.PI / 2;
  im(new THREE.BoxGeometry(0.05, 0.02, 0.05), IM.binoc, 0, 0.01, -0.01, g);
  return g;
}

// siviller: kıyafet renginde hafif çeşitlilik
const CIV_TINTS = ['#ffffff', '#ffffff', '#dfe8ff', '#ffe9d6', '#eee0ff', '#e2ffe2', '#fff6c8'];
const ENEMY_TINTS = ['#9aa088', '#8c927c', '#a39c8a', '#868c80'];

/* ================= İNSAN ================= */
export class Human {
  constructor(game, spec) {
    this.game = game; this.spec = spec; this.kind = spec.type;
    this.alive = true;
    this.tags = { target: spec.type === 'enemy' };
    this.hitMeshes = [];
    const enemy = this.enemy = this.kind === 'enemy';
    const hostage = this.hostage = this.kind === 'hostage';

    const g = this.group = new THREE.Group();
    game.scene.add(g);
    this.pivot = new THREE.Group(); g.add(this.pivot);
    const base = this.base = enemy ? SOLDIER : CIVIL;
    const model = this.model = SkeletonUtils.clone(base.scene);
    model.rotation.y = base.rotY; // bizim kuralımız: yüz +Z
    model.scale.setScalar(enemy ? 1 : rand(0.97, 1.07));
    this.pivot.add(model);

    const N = { hips: 'Hips', spine: 'Spine', spine1: 'Spine1', spine2: 'Spine2', neck: 'Neck', head: 'Head',
      lArm: 'LeftArm', lFore: 'LeftForeArm', lHand: 'LeftHand', rArm: 'RightArm', rFore: 'RightForeArm', rHand: 'RightHand',
      lUp: 'LeftUpLeg', lLeg: 'LeftLeg', lFoot: 'LeftFoot', rUp: 'RightUpLeg', rLeg: 'RightLeg', rFoot: 'RightFoot' };
    const B = this.B = {};
    for (const k in N) B[k] = model.getObjectByName('mixamorig' + N[k]);

    // görünüm: düşman zeytin yeşili + vizör, sivil renkli kıyafet, rehine turuncu tulum
    const tint = spec.boss ? '#4a4a4e' : enemy ? pick(ENEMY_TINTS) : hostage ? '#ffa060' : pick(CIV_TINTS);
    const shadows = game.world.quality === 'high';
    this.mats = [];
    model.traverse((o) => {
      if (!o.isMesh) return;
      o.frustumCulled = false;
      o.castShadow = shadows;
      o.material = o.material.clone();
      this.mats.push(o.material);
      if (o.name !== 'vanguard_visor') o.material.color.set(tint);
    });

    // konum, yol
    this.path = (spec.path || [spec.pos]).map(([x, z, y]) => new THREE.Vector3(x, y ?? game.world.heightAt(x, z), z));
    this.pi = 0;
    g.position.copy(this.path[0]);
    g.rotation.y = spec.face ?? 0;
    this.baseY = g.position.y;
    this.emerge = spec.emerge ? {
      delay: spec.emerge.delay ?? 0,
      duration: spec.emerge.duration ?? 1.8,
      depth: spec.emerge.depth ?? 2.2,
      elapsed: 0,
      done: false,
      splashed: false,
    } : null;
    if (this.emerge) {
      g.position.y -= this.emerge.depth;
      g.visible = this.emerge.delay <= 0;
    }
    this.speed = spec.speed ?? 1.3;
    this.wait = rand(0.5, spec.wait ?? 3);
    this.state = hostage ? 'hostage' : this.path.length > 1 && !spec.static ? 'walk' : 'idle';
    this.t = rand(0, 100);
    this.crouch = 0; this.crouchTarget = 0;
    this.bq = new THREE.Quaternion();
    this.items = {};

    // dinlenme pozunda (T-poz) uzuv uzunlukları ve kafaya takılan eşyalar
    g.updateMatrixWorld(true);
    const dist = (a, b) => a.getWorldPosition(_a).distanceTo(b.getWorldPosition(_b));
    this.armA = dist(B.lArm, B.lFore); this.armB = dist(B.lFore, B.lHand);
    this.legA = dist(B.lUp, B.lLeg); this.legB = dist(B.lLeg, B.lFoot);
    const headPos = this.pivot.worldToLocal(B.head.getWorldPosition(new THREE.Vector3()));
    const top = model.getObjectByName('mixamorigHeadTop_End');
    const headH = top ? this.pivot.worldToLocal(top.getWorldPosition(new THREE.Vector3())).y - headPos.y : 0.26;
    if (hostage) {
      const bag = im(new THREE.SphereGeometry(0.17, 14, 10), IM.burlap, headPos.x, headPos.y + headH * 0.6, headPos.z - 0.02, this.pivot);
      bag.scale.set(1.3, 1.1, 1.2); // saçı da örtsün
      const knot = im(new THREE.CylinderGeometry(0.06, 0.09, 0.05, 8), IM.burlap, headPos.x, headPos.y + 0.0, headPos.z, this.pivot); void knot;
      this.pivot.updateMatrixWorld(true);
      B.head.attach(bag); B.head.attach(knot);
    } else if (spec.boss) {
      // AKREP: kırmızı bere
      const beret = im(new THREE.SphereGeometry(0.15, 14, 8), std('#b3201a', 0.9), headPos.x + 0.02, headPos.y + headH - 0.02, headPos.z - 0.01, this.pivot);
      beret.scale.set(1.05, 0.38, 1.1); beret.rotation.z = -0.25;
      this.pivot.updateMatrixWorld(true);
      B.head.attach(beret);
      this.hp = 2;
    } else if (!enemy && Math.random() < 0.3) {
      // bazı sivillerde baret (iş kaskı) ya da şapka
      const hard = Math.random() < 0.5;
      const capMat = std(hard ? pick(['#f2f2ee', '#ffd21f', '#ff8a1f']) : pick(['#2b2b2b', '#24324a', '#8a2a22']), hard ? 0.45 : 0.9);
      const cap = new THREE.Group(); cap.position.set(headPos.x, headPos.y + headH - 0.09, headPos.z + 0.01); this.pivot.add(cap);
      im(new THREE.SphereGeometry(0.135, 14, 8, 0, TAU, 0, Math.PI / 2), capMat, 0, 0, 0, cap).scale.set(1, hard ? 0.95 : 0.75, 1.1);
      if (hard) im(new THREE.CylinderGeometry(0.165, 0.165, 0.012, 16), capMat, 0, 0.0, 0.02, cap);
      else im(new THREE.BoxGeometry(0.17, 0.012, 0.11), capMat, 0, 0.0, 0.14, cap);
      this.pivot.updateMatrixWorld(true);
      B.head.attach(cap);
    }

    // görünmez vuruş kutuları kemiklere bağlı (birim: cm, kemik ekseni +Y)
    const P = (bone, child, w, d, part, len, off = 0) => {
      const L = len ?? child.position.length();
      const dir = child ? child.position.clone().normalize() : UP.clone();
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, L, d), IM.proxy);
      m.quaternion.setFromUnitVectors(UP, dir);
      m.position.copy(dir).multiplyScalar(L / 2 + off);
      m.visible = false;
      m.userData = { actor: this, part };
      bone.add(m); this.hitMeshes.push(m);
    };
    P(B.head, null, 22, 25, 'head', 27, -2);
    P(B.neck, B.head, 13, 13, 'body');
    P(B.spine, B.spine1, 34, 23, 'body');
    P(B.spine1, B.spine2, 37, 24, 'body');
    P(B.spine2, B.neck, 42, 24, 'body', 22);
    P(B.hips, null, 36, 24, 'body', 26, -16);
    for (const s of ['l', 'r']) {
      P(B[s + 'Arm'], B[s + 'Fore'], 11, 11, 'body');
      P(B[s + 'Fore'], B[s + 'Hand'], 9, 9, 'body');
      P(B[s + 'Up'], B[s + 'Leg'], 17, 17, 'body');
      P(B[s + 'Leg'], B[s + 'Foot'], 12, 13, 'body');
    }

    // davranış
    this.act = spec.act ?? (hostage ? null
      : enemy ? (this.state === 'walk' ? pick(['patrol', 'patrol', 'scan']) : pick(['scan', 'smoke', 'binoc', 'phone', 'talk']))
      : this.state === 'walk' ? pick([null, null, 'phone']) : pick(['phone', 'talk', 'smoke', null]));
    if (enemy) { this.rifle = buildRifle(); this.pivot.add(this.rifle); }
    this.makeItems();

    // animasyon
    this.mixer = new THREE.AnimationMixer(model);
    this.actions = {};
    for (const clip of base.clips) this.actions[clip.name.toLowerCase()] = this.mixer.clipAction(clip);
    this.cur = null;
    this.setAnim('idle', 0);
    this.mixer.update(rand(0, 2));
  }

  get isTarget() { return this.tags.target && this.alive; }
  worldCenter(out) { return this.B.spine2.getWorldPosition(out); }
  dispose() {
    this.game.scene.remove(this.group);
    if (this.rifle && this.rifle.parent === this.game.scene) this.game.scene.remove(this.rifle);
    for (const m of this.mats) m.dispose();
    this.mixer.stopAllAction();
  }

  makeItems() {
    for (const k in this.items) this.pivot.remove(this.items[k]);
    this.items = {};
    const a = this.act;
    if (a === 'smoke') this.items.cig = buildCig();
    if (a === 'phone') this.items.phone = buildPhone();
    if (a === 'binoc') this.items.binoc = buildBinoc();
    for (const k in this.items) this.pivot.add(this.items[k]);
  }

  setAnim(name, fade = 0.3) {
    if (this.cur === name) return;
    const next = this.actions[name];
    next.reset().setEffectiveWeight(1).fadeIn(fade).play();
    if (this.cur) this.actions[this.cur].fadeOut(fade);
    this.cur = name;
  }

  // gövde çerçevesinden (x: sol, y: yukarı, z: ön) dünya yönüne
  bodyDir(x, y, z, out, q = this.bq) { return out.set(x, y, z).applyQuaternion(q); }

  placeItem(obj, pos, fwd, up) {
    _m4.lookAt(fwd, ZERO, up);
    obj.quaternion.setFromRotationMatrix(_m4).premultiply(_q4.copy(this.bq).invert());
    obj.position.copy(this.pivot.worldToLocal(_c.copy(pos)));
  }

  /* ---------------- ALARM / SİPER ---------------- */
  setAlert() {
    if (!this.alive || this.alert || this.hostage) return;
    this.alert = true;
    this.act = null; this.makeItems();
    this.speed = this.enemy ? rand(3.8, 4.6) : rand(3.2, 4.0);
    this.react = rand(0.25, 0.6); // irkilme: kısa an duraklayıp dönme
    this.peeking = false; this.peekT = rand(2.5, 4.5);
    this.spec.static = false;
    if (this.spec.flee) {
      this.path = this.spec.flee.map(([x, z]) => new THREE.Vector3(x, this.game.world.heightAt(x, z), z));
      this.pi = 0; this.cover = null; this.state = 'run';
      return;
    }
    const c = this.findCover();
    if (c) { this.cover = c; this.path = [c.pos]; this.pi = 0; this.state = 'run'; }
    else { this.cover = { pos: this.group.position.clone(), side: null, tall: false }; this.state = 'cover'; }
  }

  findCover() {
    const game = this.game, me = this.group.position;
    if (me.y > game.world.heightAt(me.x, me.z) + 1) return null; // çatıdakiler olduğu yerde çömelir
    const boxes = game.coverBoxes ||= game.world.colliders.map((c) => new THREE.Box3().setFromObject(c));
    const PX = 0, PZ = 0;
    const size = W1, ctr = W2, dir = W3, side = W4, p = new THREE.Vector3();
    let best = null, bestS = Infinity;
    for (const b of boxes) {
      if (b.min.y > me.y + 0.4 || b.max.y < me.y + 1.1) continue;
      b.getCenter(ctr); b.getSize(size);
      if (size.x > 70 || size.z > 70) continue;
      if (Math.hypot(ctr.x - me.x, ctr.z - me.z) > 45) continue;
      dir.set(ctr.x - PX, 0, ctr.z - PZ).normalize();
      side.set(-dir.z, 0, dir.x);
      const ext = Math.abs(dir.x) * size.x / 2 + Math.abs(dir.z) * size.z / 2;
      const sext = Math.abs(side.x) * size.x / 2 + Math.abs(side.z) * size.z / 2;
      const sgn = Math.sign((me.x - ctr.x) * side.x + (me.z - ctr.z) * side.z) || 1;
      p.copy(ctr).addScaledVector(dir, ext + 0.8).addScaledVector(side, sgn * Math.max(0, sext - 0.7));
      p.y = game.world.heightAt(p.x, p.z);
      if (Math.abs(p.y - me.y) > 0.6) continue;
      if (boxes.some((o) => o !== b && o.containsPoint(_c.set(p.x, p.y + 0.5, p.z)))) continue;
      const tall = b.max.y > p.y + 1.9;
      const score = Math.hypot(p.x - me.x, p.z - me.z) + (size.y > 8 ? 12 : 0);
      if (score >= bestS) continue;
      const out = side.clone().multiplyScalar(sgn);
      const peek = this.peekDistance(p, out, tall);
      if (peek == null) continue; // buradan hiç görünmez: oyuncu vuramaz
      bestS = score; best = { pos: p.clone(), side: out, tall, peek };
    }
    return best;
  }

  // Siperden ne kadar yana çıkınca oyuncu başı ve gövdeyi görür? Hiç görmüyorsa null
  peekDistance(pos, out, tall) {
    const { world, eyeY } = this.game;
    const eye = new THREE.Vector3(0, eyeY, 0), d = new THREE.Vector3(), ray = new THREE.Raycaster();
    const clear = (k, h) => {
      d.copy(pos).addScaledVector(out, k); d.y += h; d.sub(eye);
      const len = d.length();
      ray.set(eye, d.normalize()); ray.near = 2.5; ray.far = len - 0.2;
      return !ray.intersectObjects(world.colliders, false).length;
    };
    for (const k of tall ? [1.5, 2.2, 3, 4] : [0]) if (clear(k, 1.6) && (!tall || clear(k, 0.9))) return k;
    return null;
  }

  /* ---------------- GÜNCELLEME ---------------- */
  update(dt) {
    this.t += dt;
    if (!this.alive) { this.updateFall(dt); return; }
    if (this.emerge && !this.emerge.done && this.game.state === 'play') {
      const e = this.emerge;
      if (e.delay > 0) {
        e.delay -= dt;
        if (e.delay > 0) return;
        this.group.visible = true;
      }
      if (!e.splashed) {
        e.splashed = true;
        const surface = new THREE.Vector3(this.group.position.x, -0.08, this.group.position.z);
        for (let i = 0; i < 7; i++) this.game.fx.sprite(surface, {
          color: i % 2 ? '#b7f5f4' : '#5dc7d1', size: rand(0.18, 0.38), life: rand(0.35, 0.7),
          vel: new THREE.Vector3(rand(-1.8, 1.8), rand(1.2, 3.5), rand(-1.8, 1.8)), grow: 1.3, opacity: 0.75,
        });
      }
      e.elapsed += dt;
      const p = clamp(e.elapsed / e.duration, 0, 1);
      const eased = p * p * (3 - 2 * p);
      this.group.position.y = this.baseY - e.depth * (1 - eased);
      if (p >= 1) { e.done = true; this.group.position.y = this.baseY; }
    }
    this.think(dt);
    this.mixer.update(dt);
    this.pose(dt);
  }

  think(dt) {
    const g = this.group;
    const toPlayer = Math.atan2(-g.position.x, -g.position.z);
    if (this.react > 0) {
      this.react -= dt;
      g.rotation.y = lerpA(g.rotation.y, toPlayer, dt * 4);
      this.setAnim('idle', 0.15);
      return;
    }
    if (this.state === 'walk' || this.state === 'run') {
      const target = this.path[this.pi];
      V.subVectors(target, g.position); V.y = 0;
      const d = V.length();
      if (d < 0.35) {
        if (this.state === 'run') {
          if (this.pi < this.path.length - 1) this.pi++;
          else { this.state = 'cover'; if (!this.cover) this.cover = { pos: g.position.clone(), side: null, tall: false }; }
        } else {
          this.state = 'idle';
          this.wait = rand(1.5, this.spec.wait ?? 4);
          this.pi = (this.pi + 1) % this.path.length;
        }
      } else {
        V.normalize();
        g.position.addScaledVector(V, Math.min(d, this.speed * dt));
        g.position.y = target.y;
        g.rotation.y = lerpA(g.rotation.y, Math.atan2(V.x, V.z), dt * 8);
      }
      this.crouchTarget = 0;
      this.setAnim(this.state === 'run' ? 'run' : 'walk');
      this.actions.walk.timeScale = this.speed / 1.35;
      this.actions.run.timeScale = this.speed / 4.6;
    } else if (this.state === 'idle') {
      this.wait -= dt;
      if (this.wait <= 0 && this.path.length > 1 && !this.spec.static) this.state = 'walk';
      this.crouchTarget = 0;
      this.setAnim('idle');
    } else if (this.state === 'cover') {
      const c = this.cover;
      if (this.enemy) {
        this.peekT -= dt;
        if (this.peekT <= 0) { this.peeking = !this.peeking; this.peekT = this.peeking ? rand(1.5, 2.6) : rand(2.5, 5); }
      }
      const want = this.peeking && c.side && c.tall ? W1.copy(c.pos).addScaledVector(c.side, c.peek) : c.pos;
      V.subVectors(want, g.position); V.y = 0;
      const d = V.length();
      if (d > 0.08) { g.position.addScaledVector(V.normalize(), Math.min(d, 2.2 * dt)); this.setAnim('walk', 0.2); this.actions.walk.timeScale = 1.2; }
      else this.setAnim('idle', 0.3);
      g.rotation.y = lerpA(g.rotation.y, toPlayer, dt * 5);
      this.crouchTarget = this.peeking ? 0 : 1;
    } else if (this.state === 'hostage') {
      this.setAnim('idle');
    }
  }

  pose(dt) {
    const g = this.group, B = this.B;
    const hostage = this.hostage;
    this.crouch = damp(this.crouch, this.crouchTarget, 7, dt);
    const drop = hostage ? 0.53 : this.crouch * 0.45;
    this.model.position.y = -drop;
    g.updateMatrixWorld(true);
    this.pivot.getWorldQuaternion(this.bq);
    const bd = (x, y, z, out) => this.bodyDir(x, y, z, out);
    const fwd = bd(0, 0, 1, new THREE.Vector3()), upB = bd(0, 1, 0, new THREE.Vector3()), left = bd(1, 0, 0, new THREE.Vector3());

    // bacaklar: çömelme / diz çökme
    if (drop > 0.01) {
      for (const s of [1, -1]) {
        const up = s > 0 ? B.lUp : B.rUp, leg = s > 0 ? B.lLeg : B.rLeg, foot = s > 0 ? B.lFoot : B.rFoot;
        foot.getWorldQuaternion(_q4);
        const fq = _q4.clone();
        if (hostage) {
          up.getWorldPosition(_t);
          const tgt = _t.clone().add(bd(s * 0.02, -0.4, -0.44, V));
          ik(up, leg, foot, this.legA, this.legB, tgt, fwd);
        } else {
          const tgt = foot.getWorldPosition(new THREE.Vector3()).addScaledVector(upB, drop).addScaledVector(fwd, 0.08 * this.crouch).addScaledVector(left, s * 0.06 * this.crouch);
          ik(up, leg, foot, this.legA, this.legB, tgt, V.copy(fwd).addScaledVector(left, s * 0.3));
          setWorldQ(foot, fq);
        }
      }
      turnBone(B.spine1, left, (hostage ? 0.2 : 0.3) * (hostage ? 1 : this.crouch));
    }

    const t = this.t;
    if (hostage) {
      B.hips.getWorldPosition(W1);
      for (const s of [1, -1]) {
        const tgt = W2.copy(W1).add(bd(s * 0.07, 0.02, -0.2, V));
        ik(s > 0 ? B.lArm : B.rArm, s > 0 ? B.lFore : B.rFore, s > 0 ? B.lHand : B.rHand, this.armA, this.armB, tgt, bd(s * 0.6, -0.3, -1, W3));
      }
      turnBone(B.head, left, 0.35 + Math.sin(t * 0.7) * 0.08);
      turnBone(B.head, upB, Math.sin(t * 0.45) * 0.35 * smooth(clamp(Math.sin(t * 0.21) * 2, 0, 1)));
      return;
    }

    // tüfek
    let rifleMode = null;
    if (this.enemy) {
      const relaxed = !this.alert && (this.act === 'smoke' || this.act === 'phone' || this.act === 'binoc' || this.act === 'talk');
      rifleMode = relaxed ? 'back' : this.alert && this.state === 'cover' && this.peeking && this.crouch < 0.4 ? 'aim' : 'low';
      this.placeRifle(rifleMode, fwd, upB, left);
    }

    // kafa / göğüs bakış açısı
    let yaw = 0;
    const idle = this.state === 'idle' && !this.alert;
    if (idle && (this.act === 'scan' || this.act === 'binoc' || this.act === 'patrol' || !this.act)) yaw = Math.sin(t * (this.act === 'binoc' ? 0.22 : 0.45)) * (this.act === 'binoc' ? 0.55 : 0.75);
    if (this.state === 'walk' && !this.alert) yaw = Math.sin(t * 0.3) * 0.35;
    if (yaw) { turnBone(B.spine2, upB, yaw * 0.35); turnBone(B.head, upB, yaw * 0.6); }

    // kollar
    const arm = (s) => (s > 0 ? [B.lArm, B.lFore, B.lHand] : [B.rArm, B.rFore, B.rHand]);
    const reach = (s, tgt, pole, w = 1) => { const [a, f, h] = arm(s); ik(a, f, h, this.armA, this.armB, tgt, pole, w); };
    B.head.getWorldPosition(W1); // kafa tabanı
    const look = (x, y, z, out) => out.set(x, y, z).applyAxisAngle(UP, yaw).applyQuaternion(this.bq);

    if (rifleMode === 'low' || rifleMode === 'aim') {
      this.rifle.updateMatrixWorld(true);
      reach(-1, this.rifle.localToWorld(W2.set(0, -0.07, -0.12)), bd(-1, -0.7, -0.3, W3));
      reach(1, this.rifle.localToWorld(W2.set(0, -0.04, 0.24)), bd(0.5, -1, 0, W3));
      if (rifleMode === 'aim') turnBone(B.head, left, 0.12);
    } else if (this.alert && this.state === 'cover' && !this.enemy) {
      // siviller: çömelip elleri başında
      for (const s of [1, -1]) reach(s, W2.copy(W1).add(bd(s * 0.09, 0.17, 0.03, V)), bd(s, 0.2, 0.5, W3), this.crouch);
    } else if (this.act === 'phone') {
      reach(-1, W2.copy(W1).add(look(-0.1, 0.0, 0.09, V)), bd(-0.4, -1, 0.2, W3));
      this.placeHand(this.items.phone, B.rHand, B.rFore, 0.07, bd(1, 0, 0.15, W4), upB);
      turnBone(B.head, fwd, 0.1);
    } else if (this.act === 'smoke') {
      const p = (t % 7) / 7;
      const m = p < 0.1 ? smooth(p / 0.1) : p < 0.28 ? 1 : p < 0.38 ? 1 - smooth((p - 0.28) / 0.1) : 0;
      B.hips.getWorldPosition(W2).add(bd(-0.17, 0.12, 0.17, V));
      const mouth = W3.copy(W1).add(bd(-0.03, -0.01, 0.2, V));
      reach(-1, W2.lerp(mouth, m), bd(-0.4, -1, -0.2, W4));
      this.placeHand(this.items.cig, B.rHand, B.rFore, 0.085, bd(-0.15, 0.1, 1, W4), upB);
      this.items.cig.tip.material.color.set(m > 0.9 ? '#ffb040' : '#ff5a10');
      if (p > 0.38 && p < 0.55 && Math.random() < dt * 9) {
        const mp = B.head.getWorldPosition(W2).add(bd(0, 0.06, 0.16, V));
        this.game.fx.sprite(mp, { color: '#dcdcdc', size: 0.06, life: 1.6, vel: bd(rand(-0.1, 0.1), 0.25, 0.35, new THREE.Vector3()), grow: 0.5, opacity: 0.45 });
      }
    } else if (this.act === 'binoc') {
      for (const s of [1, -1]) reach(s, W2.copy(W1).add(look(s * 0.05, 0.02, 0.21, V)), bd(s * 0.8, -1, 0, W3));
      this.placeItem(this.items.binoc, W2.copy(W1).add(look(0, 0.12, 0.19, V)), look(0, 0, 1, W3), upB);
    } else if (this.act === 'talk') {
      B.spine2.getWorldPosition(W2).add(bd(-0.17 + Math.sin(t * 2.9) * 0.07, -0.05 + Math.sin(t * 2.1) * 0.09, 0.32, V));
      reach(-1, W2, bd(-1, -0.6, 0, W3), 0.8);
      turnBone(B.head, left, Math.sin(t * 2.6) * 0.07);
    }
  }

  placeHand(obj, hand, fore, ext, dirFwd, up) {
    hand.getWorldPosition(_e); fore.getWorldPosition(_t);
    _t.subVectors(_e, _t).normalize();
    this.placeItem(obj, _e.addScaledVector(_t, ext), dirFwd, up);
  }

  placeRifle(mode, fwd, upB, left) {
    const r = this.rifle, B = this.B;
    if (mode === 'back') {
      B.spine2.getWorldPosition(W1).addScaledVector(fwd, -0.19).addScaledVector(upB, 0.02);
      this.placeItem(r, W1, this.bodyDir(0.5, 0.86, 0, W2), this.bodyDir(0, 0, -1, W3));
    } else if (mode === 'low') {
      B.spine2.getWorldPosition(W1).addScaledVector(fwd, 0.27).addScaledVector(upB, -0.2).addScaledVector(left, -0.06);
      this.placeItem(r, W1, this.bodyDir(0.35, -0.5, 0.8, W2), upB);
    } else {
      // omuza alıp oyuncuya nişan
      const aim = W2.set(0, this.game.M.perch + 1, 0).sub(B.rArm.getWorldPosition(W1)).normalize();
      W1.addScaledVector(left, 0.07).addScaledVector(upB, 0.03).addScaledVector(aim, 0.42);
      this.placeItem(r, W1, aim, upB);
    }
  }

  /* ---------------- VURULMA ---------------- */
  hit(part, dir) {
    if (!this.alive) return null;
    if (this.hp > 1 && part !== 'head') {
      // çelik yelek: ilk gövde atışında sendeler ama düşmez
      this.hp--;
      this.setAlert();
      this.react = 0.5;
      return { armor: true, boss: true };
    }
    this.alive = false;
    const head = part === 'head';
    const g = this.group;
    const fd = new THREE.Vector3(dir.x, 0, dir.z).normalize().applyAxisAngle(UP, head ? rand(-1, 1) : rand(-0.35, 0.35));
    const axis = new THREE.Vector3().crossVectors(UP, fd).normalize().applyAxisAngle(UP, -g.rotation.y);
    this.fall = { t: 0, head, th: 0, w: head ? 0.2 : 2.2, fd, axis, landed: false, slide: head ? 0.05 : 0.4, drop0: this.model.position.y };
    // eşyalar düşsün / gizlensin
    for (const k in this.items) this.items[k].visible = false;
    if (this.rifle) {
      this.game.scene.attach(this.rifle);
      this.rifleV = new THREE.Vector3(rand(-0.6, 0.6), 1.2, rand(-0.6, 0.6)).addScaledVector(fd, 1.2);
      this.rifleSpin = new THREE.Vector3(rand(-6, 6), rand(-4, 4), rand(-6, 6));
    }
    return { head };
  }

  updateFall(dt) {
    const f = this.fall, B = this.B, g = this.group;
    if (!f) return;
    f.t += dt;
    if (f.t > 6) { this.updateRifle(dt); return; }
    // kafadan: dizler önce çözülür, sonra yığılır. Gövdeden: geriye savrulur.
    const knee = this.hostage ? 0 : f.head ? smooth(Math.min(1, f.t / 0.32)) * 0.5 : smooth(Math.min(1, f.t / 0.7)) * 0.14;
    this.model.position.y = Math.min(f.drop0, -knee);
    if (!f.head || f.t > 0.26) {
      f.w += (f.head ? 6 : 9) * Math.sin(f.th + 0.12) * dt;
      f.th += f.w * dt;
      const MAX = Math.PI / 2 - 0.05;
      if (f.th >= MAX) {
        f.th = MAX;
        if (f.w > 0.7) {
          f.w = -f.w * 0.25;
          if (!f.landed) { f.landed = true; this.game.fx.dust(B.spine2.getWorldPosition(new THREE.Vector3()), this.game.world.theme.ground, 8, 0.6); }
        } else f.w = 0;
      }
    }
    if (f.slide > 0) { const s = Math.min(f.slide, dt * 1.4); f.slide -= s; g.position.addScaledVector(f.fd, s); }
    this.pivot.quaternion.setFromAxisAngle(f.axis, f.th);
    this.pivot.position.y = 0.12 * Math.sin(f.th);

    // gevşeyen uzuvlar
    g.updateMatrixWorld(true);
    this.pivot.getWorldQuaternion(this.bq);
    const k = 1 - Math.exp(-dt * (f.head ? 8 : 6));
    const bd = (x, y, z, out) => this.bodyDir(x, y, z, out);
    for (const s of [1, -1]) {
      const L = s > 0;
      if (f.head) {
        aimBone(L ? B.lArm : B.rArm, L ? B.lFore : B.rFore, bd(s * 0.3, -0.9, 0.25, V), k);
        aimBone(L ? B.lFore : B.rFore, L ? B.lHand : B.rHand, bd(s * 0.15, -0.9, 0.45, V), k);
        if (!this.hostage) {
          const kn = 1 - smooth(clamp(f.th / 1.2, 0, 1)); // yere yığılırken bacaklar açılır
          aimBone(L ? B.lUp : B.rUp, L ? B.lLeg : B.rLeg, bd(s * 0.12, -1, 0.05 + 0.1 * kn, V), k);
          aimBone(L ? B.lLeg : B.rLeg, L ? B.lFoot : B.rFoot, bd(s * 0.05, -1 + 0.65 * kn, -kn - 0.05, V), k);
        }
      } else {
        aimBone(L ? B.lArm : B.rArm, L ? B.lFore : B.rFore, bd(s * 0.85, 0.45, -0.1, V), k);
        aimBone(L ? B.lFore : B.rFore, L ? B.lHand : B.rHand, bd(s * 0.55, 0.75, 0.05, V), k);
        if (!this.hostage) {
          aimBone(L ? B.lUp : B.rUp, L ? B.lLeg : B.rLeg, bd(s * 0.14, -1, 0.12, V), k);
          aimBone(L ? B.lLeg : B.rLeg, L ? B.lFoot : B.rFoot, bd(s * 0.08, -1, 0.0, V), k);
        }
      }
    }
    aimBone(B.spine2, B.neck, bd(0, 1, f.head ? 0.35 : -0.1, V), k * 0.6);
    this.updateRifle(dt);
  }

  updateRifle(dt) {
    const r = this.rifle;
    if (!r || !this.rifleV || r.landed) return;
    this.rifleV.y -= 9.8 * dt;
    r.position.addScaledVector(this.rifleV, dt);
    r.rotation.x += this.rifleSpin.x * dt; r.rotation.y += this.rifleSpin.y * dt; r.rotation.z += this.rifleSpin.z * dt;
    if (r.position.y <= this.baseY + 0.05) {
      r.position.y = this.baseY + 0.05;
      r.rotation.set(0, rand(0, TAU), Math.PI / 2);
      r.landed = true;
    }
  }
}

/* ================= OYUNCU KARAKTERİ (keskin nişancı) ================= */
export const CAMOS = [
  { id: 'col', name: 'ÇÖL', color: '#d8c49a', hat: '#a8915f' },
  { id: 'orman', name: 'ORMAN', color: '#8f9e68', hat: '#5d6b3c' },
  { id: 'kent', name: 'KENT', color: '#aab0b8', hat: '#6e747c' },
  { id: 'gece', name: 'GECE', color: '#5a6274', hat: '#30343e' },
];

function buildSniper() {
  // +Z namlu; dipçik ucu z = -0.55
  const g = new THREE.Group();
  const dark = std('#23261f', 0.55, 0.35), olive = std('#4a5236', 0.75), black = std('#141414', 0.4, 0.5);
  im(new THREE.BoxGeometry(0.06, 0.08, 0.42), dark, 0, 0, 0.0, g);                       // gövde
  im(new THREE.BoxGeometry(0.07, 0.09, 0.4), olive, 0, -0.03, 0.36, g);                    // el kundağı
  im(new THREE.CylinderGeometry(0.012, 0.014, 0.62, 10), black, 0, 0.0, 0.82, g).rotation.x = Math.PI / 2; // namlu
  im(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 10), black, 0, 0.0, 1.14, g).rotation.x = Math.PI / 2;    // susturucu ucu
  const stock = im(new THREE.BoxGeometry(0.05, 0.13, 0.36), olive, 0, -0.035, -0.37, g); void stock;
  im(new THREE.BoxGeometry(0.052, 0.05, 0.16), olive, 0, 0.045, -0.36, g);                // yanak desteği
  const grip = im(new THREE.BoxGeometry(0.035, 0.11, 0.05), olive, 0, -0.09, -0.12, g); grip.rotation.x = -0.4;
  im(new THREE.BoxGeometry(0.035, 0.1, 0.07), black, 0, -0.09, 0.08, g);                   // şarjör
  // dürbün
  im(new THREE.CylinderGeometry(0.022, 0.022, 0.3, 12), black, 0, 0.085, 0.02, g).rotation.x = Math.PI / 2;
  im(new THREE.CylinderGeometry(0.032, 0.024, 0.08, 12), black, 0, 0.085, 0.2, g).rotation.x = Math.PI / 2;
  im(new THREE.CylinderGeometry(0.026, 0.022, 0.05, 12), black, 0, 0.085, -0.15, g).rotation.x = Math.PI / 2;
  im(new THREE.CylinderGeometry(0.014, 0.014, 0.05, 8), black, 0, 0.045, 0.02, g);
  // katlanmış çatal ayak
  for (const s of [-1, 1]) { const l = im(new THREE.CylinderGeometry(0.007, 0.007, 0.24, 6), black, s * 0.02, -0.06, 0.47, g); l.rotation.x = Math.PI / 2 - 0.15; }
  g.muzzle = new THREE.Object3D(); g.muzzle.position.z = 1.2; g.add(g.muzzle);
  g.scale.setScalar(0.78); // gerçek boy ~1.3 m
  return g;
}

export class Hero {
  constructor(scene, camoId = 'col', shadows = true) {
    this.scene = scene;
    const g = this.group = new THREE.Group(); scene.add(g);
    this.pivot = new THREE.Group(); g.add(this.pivot);
    const model = this.model = SkeletonUtils.clone(SOLDIER.scene);
    model.rotation.y = SOLDIER.rotY;
    this.pivot.add(model);
    const N = { hips: 'Hips', spine: 'Spine', spine1: 'Spine1', spine2: 'Spine2', neck: 'Neck', head: 'Head',
      lArm: 'LeftArm', lFore: 'LeftForeArm', lHand: 'LeftHand', rArm: 'RightArm', rFore: 'RightForeArm', rHand: 'RightHand',
      lUp: 'LeftUpLeg', lLeg: 'LeftLeg', lFoot: 'LeftFoot', rUp: 'RightUpLeg', rLeg: 'RightLeg', rFoot: 'RightFoot' };
    const B = this.B = {};
    for (const k in N) B[k] = model.getObjectByName('mixamorig' + N[k]);
    this.bodyMats = [];
    model.traverse((o) => {
      if (!o.isMesh) return;
      o.frustumCulled = false; o.castShadow = shadows;
      o.material = o.material.clone();
      if (o.name !== 'vanguard_visor') this.bodyMats.push(o.material);
    });
    g.updateMatrixWorld(true);
    const dist = (a, b) => a.getWorldPosition(_a).distanceTo(b.getWorldPosition(_b));
    this.armA = dist(B.lArm, B.lFore); this.armB = dist(B.lFore, B.lHand);
    this.legA = dist(B.lUp, B.lLeg); this.legB = dist(B.lLeg, B.lFoot);
    // keskin nişancı şapkası (boonie)
    const hp = this.pivot.worldToLocal(B.head.getWorldPosition(new THREE.Vector3()));
    this.hatMat = std('#a8915f', 0.95);
    const hat = new THREE.Group(); hat.position.set(hp.x, hp.y + 0.17, hp.z - 0.005); this.pivot.add(hat);
    im(new THREE.CylinderGeometry(0.115, 0.135, 0.1, 16), this.hatMat, 0, 0.04, 0, hat);
    im(new THREE.CylinderGeometry(0.2, 0.21, 0.012, 20), this.hatMat, 0, -0.01, 0, hat);
    this.pivot.updateMatrixWorld(true);
    B.head.attach(hat);
    this.rifle = buildSniper(); this.pivot.add(this.rifle);
    this.setCamo(camoId);

    this.mixer = new THREE.AnimationMixer(model);
    this.idle = this.mixer.clipAction(SOLDIER.clips.find((c) => c.name === 'Idle')).play();
    this.bq = new THREE.Quaternion();
    this.t = 0; this.recoil = 0;
  }
  setCamo(id) {
    const c = CAMOS.find((x) => x.id === id) || CAMOS[0];
    for (const m of this.bodyMats) m.color.set(c.color);
    this.hatMat.color.set(c.hat);
  }
  dispose() { this.scene.remove(this.group); }
  bodyDir(x, y, z, out) { return out.set(x, y, z).applyQuaternion(this.bq); }
  placeItem(obj, pos, fwd, up) {
    _m4.lookAt(fwd, ZERO, up);
    obj.quaternion.setFromRotationMatrix(_m4).premultiply(_q4.copy(this.bq).invert());
    obj.position.copy(this.pivot.worldToLocal(_c.copy(pos)));
  }
  muzzleWorld(out) { this.rifle.updateMatrixWorld(true); return this.rifle.muzzle.getWorldPosition(out); }

  // mode: 'aim' = diz çökmüş nişan, 'stand' = ayakta, tüfek aşağıda
  update(dt, mode, yaw = 0, pitch = 0) {
    this.t += dt;
    this.mixer.update(dt);
    const g = this.group, B = this.B;
    g.rotation.y = yaw + Math.PI; // model +Z'ye bakar, nişan -Z'ye
    const aim = mode === 'aim';
    this.model.position.y = aim ? -0.5 : 0;
    g.updateMatrixWorld(true);
    this.pivot.getWorldQuaternion(this.bq);
    const bd = (x, y, z, out) => this.bodyDir(x, y, z, out);
    const fwd = bd(0, 0, 1, new THREE.Vector3()), upB = bd(0, 1, 0, new THREE.Vector3()), left = bd(1, 0, 0, new THREE.Vector3());
    this.recoil = Math.max(0, this.recoil - dt * 3);
    const kick = Math.sin(Math.min(1, this.recoil) * Math.PI);

    if (aim) {
      // sağ diz yerde, sol ayak önde
      B.rUp.getWorldPosition(_t);
      ik(B.rUp, B.rLeg, B.rFoot, this.legA, this.legB, _t.clone().add(bd(-0.03, -0.4, -0.44, V)), fwd);
      B.lUp.getWorldPosition(_t);
      ik(B.lUp, B.lLeg, B.lFoot, this.legA, this.legB, _t.clone().add(bd(0.06, -0.48, 0.42, V)), fwd);
      turnBone(B.spine, left, 0.12 - pitch * 0.45 - kick * 0.06);
      turnBone(B.spine2, left, -pitch * 0.35);
      turnBone(B.spine1, upB, 0.18);
      // tüfek omuzda, nişan yönünde
      const dir = W1.set(0, 0, -1).applyAxisAngle(_ax.set(1, 0, 0), pitch).applyAxisAngle(UP, yaw);
      const sh = B.rArm.getWorldPosition(W2).addScaledVector(left, 0.06).addScaledVector(upB, 0.02).addScaledVector(fwd, 0.04);
      sh.addScaledVector(dir, 0.43 - kick * 0.07);
      const rup = W3.copy(UP).addScaledVector(dir, -dir.dot(UP)).normalize();
      this.placeItem(this.rifle, sh, W4.copy(dir).addScaledVector(rup, kick * 0.12).normalize(), rup);
      this.rifle.updateMatrixWorld(true);
      ik(B.rArm, B.rFore, B.rHand, this.armA, this.armB, this.rifle.localToWorld(_e.set(0, -0.08, -0.13)), bd(-1, -0.9, -0.2, V));
      ik(B.lArm, B.lFore, B.lHand, this.armA, this.armB, this.rifle.localToWorld(_e.set(0, -0.06, 0.36)), bd(0.4, -1, 0, V));
      turnBone(B.head, left, 0.1);
      turnBone(B.head, fwd, -0.18);
    } else {
      // menü: ayakta, tüfek aşağıda, etrafı kolaçan
      const yawLook = Math.sin(this.t * 0.4) * 0.35;
      turnBone(B.head, upB, yawLook);
      B.spine2.getWorldPosition(W1).addScaledVector(fwd, 0.28).addScaledVector(upB, -0.18).addScaledVector(left, -0.08);
      this.placeItem(this.rifle, W1, this.bodyDir(0.3, -0.45, 0.85, W2), upB);
      this.rifle.updateMatrixWorld(true);
      ik(B.rArm, B.rFore, B.rHand, this.armA, this.armB, this.rifle.localToWorld(_e.set(0, -0.08, -0.13)), bd(-1, -0.7, -0.3, V));
      ik(B.lArm, B.lFore, B.lHand, this.armA, this.armB, this.rifle.localToWorld(_e.set(0, -0.06, 0.34)), bd(0.5, -1, 0, V));
    }
  }
}
