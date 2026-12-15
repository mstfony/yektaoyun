// Hedefler: insanlar, dronlar, kamyon, bomba, atış tahtası
import * as THREE from 'three';
import { rand, pick, clamp, TAU } from './util.js';
import { targetFaceTex } from './world.js';

const V = new THREE.Vector3();
const matCache = {};
const mat = (color) => (matCache[color] ||= new THREE.MeshLambertMaterial({ color }));

function part(geo, color, x, y, z, hitPart, actor) {
  const m = new THREE.Mesh(geo, mat(color));
  m.position.set(x, y, z);
  m.castShadow = true;
  m.userData = { actor, part: hitPart };
  return m;
}

const G = {
  torso: new THREE.BoxGeometry(0.46, 0.62, 0.26),
  vest: new THREE.BoxGeometry(0.5, 0.42, 0.32),
  hip: new THREE.BoxGeometry(0.42, 0.2, 0.24),
  leg: new THREE.BoxGeometry(0.17, 0.86, 0.19),
  arm: new THREE.BoxGeometry(0.13, 0.62, 0.14),
  head: new THREE.SphereGeometry(0.13, 12, 10),
  helmet: new THREE.SphereGeometry(0.155, 12, 8, 0, TAU, 0, Math.PI / 2),
  cap: new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12),
  rifle: new THREE.BoxGeometry(0.06, 0.1, 0.95),
  mag: new THREE.BoxGeometry(0.05, 0.16, 0.06),
  boot: new THREE.BoxGeometry(0.18, 0.1, 0.28),
};

const SHIRTS = ['#c0392b', '#2e86c1', '#f1c40f', '#27ae60', '#8e44ad', '#e67e22', '#ecf0f1'];
const SKINS = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524'];

export class Actor {
  constructor(game, kind) {
    this.game = game;
    this.kind = kind;       // enemy | civilian | hostage | drone | truck | bomb | board
    this.alive = true;
    this.group = new THREE.Group();
    this.hitMeshes = [];
    game.scene.add(this.group);
  }
  get isTarget() { return this.tags?.target && this.alive; }
  add(mesh) { this.group.add(mesh); if (mesh.userData.actor) this.hitMeshes.push(mesh); return mesh; }
  dispose() { this.game.scene.remove(this.group); }
  worldCenter(out) { return out.copy(this.group.position).add(new THREE.Vector3(0, 1.1, 0)); }
}

/* ---------------- İNSAN ---------------- */
export class Human extends Actor {
  constructor(game, spec) {
    super(game, spec.type);
    this.spec = spec;
    this.tags = { target: spec.type === 'enemy' };
    const enemy = spec.type === 'enemy', hostage = spec.type === 'hostage';
    const skin = pick(SKINS);
    const shirt = enemy ? pick(['#3b4232', '#2f3a2a', '#2b2b2b', '#4a4a3a']) : hostage ? '#d9752b' : pick(SHIRTS);
    const pants = enemy ? '#2a2f24' : hostage ? '#d9752b' : pick(['#2c3e50', '#34495e', '#5d4037', '#444']);
    const g = this.group;
    this.body = new THREE.Group(); g.add(this.body);
    const B = this.body;

    // bacaklar (kalça pivotu)
    this.legL = new THREE.Group(); this.legR = new THREE.Group();
    this.legL.position.set(-0.11, 0.92, 0); this.legR.position.set(0.11, 0.92, 0);
    for (const L of [this.legL, this.legR]) {
      const leg = part(G.leg, pants, 0, -0.43, 0, 'body', this); L.add(leg); this.hitMeshes.push(leg);
      L.add(part(G.boot, '#1d1d1d', 0, -0.86, 0.04, null, null));
      B.add(L);
    }
    const hip = part(G.hip, pants, 0, 0.98, 0, 'body', this); B.add(hip); this.hitMeshes.push(hip);
    const torso = part(G.torso, shirt, 0, 1.38, 0, 'body', this); B.add(torso); this.hitMeshes.push(torso);
    if (enemy) { const v = part(G.vest, '#4b513c', 0, 1.42, 0, 'body', this); B.add(v); this.hitMeshes.push(v); }
    this.neck = new THREE.Group(); this.neck.position.set(0, 1.72, 0); B.add(this.neck);
    const head = part(G.head, enemy ? '#222' : skin, 0, 0.1, 0, 'head', this); this.neck.add(head); this.hitMeshes.push(head);
    if (enemy) {
      this.neck.add(part(G.helmet, '#3d4433', 0, 0.12, 0, 'head', this));
      const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.02), mat(skin)); eyes.position.set(0, 0.12, 0.125); this.neck.add(eyes);
    } else if (!hostage) {
      this.neck.add(part(G.cap, pick(['#3a2a1a', '#111', '#6b4a2a', '#c9a15a']), 0, 0.2, 0, 'head', this));
    } else {
      const bag = part(new THREE.SphereGeometry(0.15, 10, 8), '#6b5a44', 0, 0.12, 0, 'head', this); this.neck.add(bag);
    }
    // kollar (omuz pivotu)
    this.armL = new THREE.Group(); this.armR = new THREE.Group();
    this.armL.position.set(-0.3, 1.66, 0); this.armR.position.set(0.3, 1.66, 0);
    for (const A of [this.armL, this.armR]) {
      const a = part(G.arm, shirt, 0, -0.3, 0, 'body', this); A.add(a); this.hitMeshes.push(a);
      A.add(part(new THREE.SphereGeometry(0.07, 8, 6), skin, 0, -0.62, 0, null, null));
      B.add(A);
    }
    if (enemy) {
      this.rifle = new THREE.Group();
      this.rifle.add(part(G.rifle, '#1a1a1a', 0, 0, 0, null, null));
      this.rifle.add(part(G.mag, '#1a1a1a', 0, -0.1, 0.08, null, null));
      this.rifle.position.set(0.12, 1.25, 0.28);
      this.rifle.rotation.x = -0.35;
      B.add(this.rifle);
      this.armR.rotation.x = -0.9; this.armL.rotation.x = -1.1; this.armL.rotation.z = 0.5;
    }
    if (hostage) {
      // diz çökmüş, eller arkada
      this.legL.rotation.x = this.legR.rotation.x = -1.45;
      this.body.position.y = -0.5;
      this.armL.rotation.x = this.armR.rotation.x = 0.6;
    }
    if (spec.sit) { this.legL.rotation.x = this.legR.rotation.x = -1.5; this.body.position.y = -0.45; }

    this.path = (spec.path || [spec.pos]).map(([x, z, y]) => new THREE.Vector3(x, y ?? game.world.heightAt(x, z), z));
    this.pi = 0;
    g.position.copy(this.path[0]);
    g.rotation.y = spec.face ?? 0; // model +Z'ye bakar; 0 = oyuncuya doğru
    this.speed = spec.speed ?? 1.3;
    this.wait = rand(0.5, spec.wait ?? 3);
    this.walkT = rand(0, 10);
    this.state = this.path.length > 1 ? 'walk' : 'idle';
    this.lookT = rand(2, 5);
    this.baseYaw = g.rotation.y;
    this.alert = false;
    this.fall = null;
  }

  setAlert(threatPos) {
    if (!this.alive || this.alert || this.kind === 'hostage') return;
    this.alert = true;
    this.speed = this.kind === 'enemy' ? 4.2 : 3.6;
    // kaçış/siper noktaları: bulunduğu yerin çevresinde
    const c = this.group.position.clone();
    const pts = [];
    for (let i = 0; i < 4; i++) pts.push(new THREE.Vector3(c.x + rand(-28, 28), c.y, c.z + rand(-22, 10)));
    if (this.spec.flee) pts.unshift(...this.spec.flee.map(([x, z]) => new THREE.Vector3(x, this.game.world.heightAt(x, z), z)));
    for (const p of pts) if (this.spec.path?.[0]?.[2] !== undefined) p.y = this.spec.path[0][2];
    this.path = pts; this.pi = 0; this.state = 'walk'; this.wait = rand(0.2, 0.6);
    this.spec.static = false;
  }

  update(dt) {
    const g = this.group;
    if (this.fall) {
      const f = this.fall;
      f.t = Math.min(1, f.t + dt * 1.9);
      const e = 1 - Math.pow(1 - f.t, 3);
      this.body.rotation.x = f.dir * e * 1.5;
      this.body.position.y = f.y0 - e * 0.15;
      this.legL.rotation.x = lerpA(this.legL.rotation.x, 0.2, dt * 5);
      this.legR.rotation.x = lerpA(this.legR.rotation.x, -0.1, dt * 5);
      this.armL.rotation.x = lerpA(this.armL.rotation.x, -2.4 * f.dir, dt * 4);
      this.armR.rotation.x = lerpA(this.armR.rotation.x, -2.1 * f.dir, dt * 4);
      if (this.rifle && f.t < 1) { this.rifle.position.y -= dt * 2; this.rifle.rotation.z += dt * 3; }
      return;
    }
    if (this.kind === 'hostage') { this.neck.rotation.x = Math.sin(performance.now() / 700) * 0.15; return; }

    if (this.state === 'walk' && !this.spec.static) {
      const target = this.path[this.pi];
      V.subVectors(target, g.position); V.y = 0;
      const d = V.length();
      if (d < 0.3) {
        this.state = 'idle';
        this.wait = this.alert ? rand(0.3, 1.2) : rand(1.5, this.spec.wait ?? 4);
        this.pi = (this.pi + 1) % this.path.length;
      } else {
        V.normalize();
        g.position.addScaledVector(V, Math.min(d, this.speed * dt));
        g.position.y = target.y;
        const yaw = Math.atan2(V.x, V.z);
        g.rotation.y = lerpA(g.rotation.y, yaw, dt * 8);
        this.walkT += dt * this.speed * 4.2;
        const s = Math.sin(this.walkT) * (this.alert ? 0.9 : 0.5);
        this.legL.rotation.x = s; this.legR.rotation.x = -s;
        if (!this.rifle) { this.armL.rotation.x = -s * 0.8; this.armR.rotation.x = s * 0.8; }
        this.body.position.y = Math.abs(Math.cos(this.walkT)) * 0.04;
      }
    } else {
      this.wait -= dt;
      this.legL.rotation.x = lerpA(this.legL.rotation.x, this.spec.sit ? -1.5 : 0, dt * 6);
      this.legR.rotation.x = lerpA(this.legR.rotation.x, this.spec.sit ? -1.5 : 0, dt * 6);
      if (!this.rifle && !this.spec.sit) { this.armL.rotation.x = lerpA(this.armL.rotation.x, 0, dt * 6); this.armR.rotation.x = lerpA(this.armR.rotation.x, 0, dt * 6); }
      // etrafa bakın
      this.lookT -= dt;
      if (this.lookT <= 0) { this.lookT = rand(2, 5); this.lookYaw = rand(-0.9, 0.9); }
      this.neck.rotation.y = lerpA(this.neck.rotation.y, this.lookYaw || 0, dt * 2);
      if (this.wait <= 0 && this.path.length > 1 && !this.spec.static) this.state = 'walk';
    }
  }

  hit(part, dir) {
    if (!this.alive) return null;
    this.alive = false;
    // mermi yönüne göre geriye düş
    const local = dir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -this.group.rotation.y);
    this.fall = { t: 0, dir: local.z > 0 ? 1 : -1, y0: this.body.position.y };
    return { head: part === 'head' };
  }
}

function lerpA(a, b, t) {
  let d = ((b - a + Math.PI * 3) % TAU) - Math.PI;
  return a + d * clamp(t, 0, 1);
}

/* ---------------- DRONE ---------------- */
export class Drone extends Actor {
  constructor(game, spec) {
    super(game, 'drone');
    this.tags = { target: true };
    this.spec = spec;
    const g = this.group;
    const body = part(new THREE.BoxGeometry(0.7, 0.22, 0.7), '#2b2f33', 0, 0, 0, 'body', this); this.add(body);
    const cam = part(new THREE.SphereGeometry(0.14, 10, 8), '#111', 0, -0.16, 0.25, 'body', this); this.add(cam);
    this.rotors = [];
    for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) {
      const arm = part(new THREE.BoxGeometry(0.08, 0.06, 0.85), '#3a3f44', x / 2, 0, z / 2, 'body', this);
      arm.rotation.y = Math.atan2(x, z); this.add(arm);
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.02, 16), new THREE.MeshBasicMaterial({ color: '#888', transparent: true, opacity: 0.45 }));
      r.position.set(x, 0.12, z); r.userData = { actor: this, part: 'body' };
      g.add(r); this.hitMeshes.push(r); this.rotors.push(r);
    }
    // uzaktan görünsün diye sisten etkilenmeyen parlak ışık
    this.led = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshBasicMaterial({ color: '#ff2020', fog: false }));
    this.led.position.set(0, 0.16, 0); g.add(this.led);
    g.scale.setScalar(2.2);
    g.position.set(spec.from[0], spec.from[1], spec.from[2]);
    this.target = new THREE.Vector3(spec.to[0], spec.to[1], spec.to[2]);
    this.speed = spec.speed;
    this.delay = spec.delay || 0;
    this.t = rand(0, 10);
    this.fallV = 0;
    g.visible = this.delay <= 0;
  }
  update(dt) {
    const g = this.group;
    this.t += dt;
    if (this.delay > 0) { this.delay -= dt; g.visible = this.delay <= 0; return; }
    if (!this.alive) {
      if (this.crashed) return;
      this.fallV += 9.8 * dt;
      g.position.y -= this.fallV * dt;
      g.rotation.x += dt * 4; g.rotation.z += dt * 6;
      if (Math.random() < 0.6) this.game.fx.smoke(g.position, 0.6);
      if (g.position.y <= this.game.world.heightAt(g.position.x, g.position.z) + 0.3) {
        this.crashed = true;
        this.game.fx.explosion(g.position, 0.6);
        g.visible = false;
      }
      return;
    }
    for (const r of this.rotors) r.rotation.y += dt * 40;
    this.led.visible = Math.sin(this.t * 8) > 0;
    V.subVectors(this.target, g.position);
    const d = V.length();
    if (d > 0.5) {
      V.normalize();
      // hafif yalpalama (kaçınma)
      const wob = Math.sin(this.t * (this.spec.weave || 0.8)) * (this.spec.weaveAmp ?? 2.5);
      g.position.addScaledVector(V, this.speed * dt);
      g.position.x += Math.cos(this.t * 0.9) * wob * dt;
      g.position.y += Math.sin(this.t * 1.7) * 0.6 * dt;
      g.rotation.y = Math.atan2(V.x, V.z);
      g.rotation.x = 0.18;
    }
  }
  distanceTo(p) { return this.group.position.distanceTo(p); }
  hit() {
    if (!this.alive) return null;
    this.alive = false;
    this.game.fx.sparks(this.group.position, 18);
    return { head: false };
  }
}

/* ---------------- KAMYON ---------------- */
export class Truck extends Actor {
  constructor(game, spec) {
    super(game, 'truck');
    this.tags = { target: true };
    this.spec = spec;
    const g = this.group;
    const body = new THREE.Group(); g.add(body);
    const add = (geo, color, x, y, z, partName) => { const m = part(geo, color, x, y, z, partName, this); body.add(m); this.hitMeshes.push(m); return m; };
    add(new THREE.BoxGeometry(2.4, 2.2, 2.2), '#6b6f4a', 0, 1.9, 3.0, 'armor');
    add(new THREE.BoxGeometry(2.2, 0.9, 0.1), '#9cc3d9', 0, 2.3, 4.12, 'armor');
    add(new THREE.BoxGeometry(2.5, 2.6, 5.2), '#5b603f', 0, 2.1, -0.9, 'armor');
    add(new THREE.BoxGeometry(2.6, 0.4, 8.2), '#2a2a2a', 0, 0.75, 0.6, 'armor');
    this.tank = add(new THREE.CylinderGeometry(0.42, 0.42, 1.6, 14), '#c0392b', -1.45, 1.15, 1.6, 'tank');
    this.tank.rotation.x = Math.PI / 2;
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.15, 14), mat('#f1c40f'));
    stripe.position.copy(this.tank.position); stripe.rotation.x = Math.PI / 2; body.add(stripe);
    this.wheels = [];
    for (const z of [3, 0.2, -2.2]) for (const x of [-1.2, 1.2]) {
      const w = add(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 14), '#151515', x, 0.55, z, 'armor');
      w.rotation.z = Math.PI / 2; this.wheels.push(w);
    }
    this.body = body;
    this.path = spec.path.map(([x, z]) => new THREE.Vector3(x, game.world.heightAt(x, z), z));
    this.pi = 1;
    g.position.copy(this.path[0]);
    this.speed = spec.speed;
    this.delay = spec.delay || 0;
    this.escaped = false;
  }
  update(dt) {
    if (!this.alive || this.escaped) return;
    if (this.delay > 0) { this.delay -= dt; return; }
    const g = this.group;
    const target = this.path[this.pi];
    V.subVectors(target, g.position); V.y = 0;
    const d = V.length();
    if (d < 1) {
      this.pi++;
      if (this.pi >= this.path.length) { this.escaped = true; return; }
      return;
    }
    V.normalize();
    g.position.addScaledVector(V, Math.min(d, this.speed * dt));
    g.position.y = this.game.world.heightAt(g.position.x, g.position.z);
    g.rotation.y = lerpA(g.rotation.y, Math.atan2(V.x, V.z), dt * 2);
    for (const w of this.wheels) w.rotation.x += dt * this.speed / 0.55;
    this.body.position.y = Math.sin(performance.now() / 90) * 0.02;
  }
  hit(partName) {
    if (!this.alive) return null;
    if (partName !== 'tank') {
      this.game.fx.sparks(this.lastHitPoint || this.group.position, 8);
      this.game.ui.toast('Zırhlı! Kırmızı yakıt tankını vur!');
      return { armor: true };
    }
    this.alive = false;
    const p = this.tank.getWorldPosition(new THREE.Vector3());
    this.game.fx.explosion(p, 2.2);
    this.body.traverse((m) => { if (m.material && m.material.color) { m.material = m.material.clone(); m.material.color.multiplyScalar(0.25); } });
    this.tank.visible = false;
    this.burning = true;
    return { head: false };
  }
  updateFx() { if (this.burning && Math.random() < 0.5) this.game.fx.smoke(this.group.position.clone().add(new THREE.Vector3(0, 3, 0)), 2.5, true); }
}

/* ---------------- BOMBA ---------------- */
export class Bomb extends Actor {
  constructor(game, spec) {
    super(game, 'bomb');
    this.tags = { target: true };
    const g = this.group;
    const y = spec.pos[2] ?? game.world.heightAt(spec.pos[0], spec.pos[1]);
    g.position.set(spec.pos[0], y, spec.pos[1]);
    g.rotation.y = Math.PI;
    const table = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.8, 0.8), mat('#5d4037')); table.position.y = 0.4; g.add(table);
    for (let i = 0; i < 4; i++) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.6, 10), mat('#b5651d'));
      c.rotation.z = Math.PI / 2; c.position.set(0, 0.95, -0.25 + i * 0.12); g.add(c);
    }
    // vurulacak nokta: tetik kutusu
    this.det = part(new THREE.BoxGeometry(0.42, 0.3, 0.12), '#1b1b1b', 0, 1.1, 0.32, 'det', this); this.add(this.det);
    this.screen = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.14), new THREE.MeshBasicMaterial({ color: '#ff2a1a' }));
    this.screen.position.set(0, 1.12, 0.385); g.add(this.screen);
    this.light = new THREE.PointLight('#ff2a1a', 4, 6);
    this.light.position.set(0, 1.4, 0.6); g.add(this.light);
    this.t = 0;
  }
  update(dt) {
    this.t += dt;
    if (!this.alive) return;
    const on = Math.sin(this.t * 10) > 0;
    this.screen.material.color.set(on ? '#ff2a1a' : '#550000');
    this.light.intensity = on ? 5 : 0.5;
  }
  hit() {
    if (!this.alive) return null;
    this.alive = false;
    this.game.fx.sparks(this.det.getWorldPosition(new THREE.Vector3()), 24);
    this.screen.material.color.set('#00ff66');
    this.light.color.set('#00ff66'); this.light.intensity = 3;
    this.det.visible = false;
    return { head: false, bomb: true };
  }
}

/* ---------------- ATIŞ TAHTASI ---------------- */
export class Board extends Actor {
  constructor(game, spec) {
    super(game, 'board');
    this.tags = { target: true };
    const g = this.group;
    g.position.set(spec.pos[0], game.world.heightAt(spec.pos[0], spec.pos[1]), spec.pos[1]);
    const size = spec.size || 1.2;
    for (const x of [-size * 0.4, size * 0.4]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.2, 0.08), mat('#6b4f2a')); l.position.set(x, 0.6, 0); g.add(l); }
    this.pivot = new THREE.Group(); this.pivot.position.y = 1.15; g.add(this.pivot);
    const face = new THREE.Mesh(new THREE.BoxGeometry(size, size, 0.05), [mat('#8a6a3a'), mat('#8a6a3a'), mat('#8a6a3a'), mat('#8a6a3a'), new THREE.MeshLambertMaterial({ map: targetFaceTex() }), mat('#8a6a3a')]);
    face.position.y = size / 2; face.castShadow = true;
    face.userData = { actor: this, part: 'face' };
    this.pivot.add(face); this.hitMeshes.push(face);
    this.face = face; this.size = size;
    this.flip = 0;
    if (spec.move) { this.move = spec.move; this.t = 0; this.x0 = spec.pos[0]; }
  }
  update(dt) {
    if (this.move && this.alive) { this.t += dt; this.group.position.x = this.x0 + Math.sin(this.t * this.move.speed) * this.move.amp; }
    if (!this.alive && this.flip < 1) { this.flip = Math.min(1, this.flip + dt * 3); this.pivot.rotation.x = -this.flip * Math.PI / 2; }
  }
  hit(partName, dir, point) {
    if (!this.alive) return null;
    this.alive = false;
    const local = this.face.worldToLocal(point.clone());
    const r = Math.hypot(local.x, local.y) / (this.size / 2);
    return { head: r < 0.2, bull: r < 0.2 };
  }
}

export function createActor(game, spec) {
  switch (spec.type) {
    case 'drone': return new Drone(game, spec);
    case 'truck': return new Truck(game, spec);
    case 'bomb': return new Bomb(game, spec);
    case 'board': return new Board(game, spec);
    default: return new Human(game, spec);
  }
}
