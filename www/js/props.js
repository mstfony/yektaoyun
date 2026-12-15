// Gerçekçi araç ve nesne hedefleri: kamyon, drone, bomba, çelik silüet
import * as THREE from 'three';
import { rand, TAU } from './util.js';

const V = new THREE.Vector3();
const std = (color, rough = 0.7, metal = 0.1) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
const M = {
  olive: std('#56603c', 0.8), oliveDark: std('#3e4630', 0.85), black: std('#1a1a1a', 0.6, 0.2), rubber: std('#151515', 0.95),
  rim: std('#4a4f45', 0.5, 0.5), steel: std('#8a8f93', 0.4, 0.7), glass: new THREE.MeshStandardMaterial({ color: '#223038', roughness: 0.05, metalness: 0.6 }),
  canvas: std('#6b6a4c', 1.0), chrome: std('#cfd3d6', 0.25, 0.9), red: std('#b3261e', 0.45, 0.3), yellow: std('#e2b021', 0.5),
  headlight: new THREE.MeshStandardMaterial({ color: '#fffbe6', emissive: '#fff3c0', emissiveIntensity: 0.6, roughness: 0.2 }),
  tail: new THREE.MeshStandardMaterial({ color: '#7a0000', emissive: '#ff2000', emissiveIntensity: 0.5 }),
  carbon: std('#26292c', 0.5, 0.3), plastic: std('#dfe2e4', 0.5), prop: std('#202224', 0.4),
  c4: std('#cfc8a8', 0.9), tape: std('#2b2b2b', 0.7), wood: std('#6d5236', 0.9), paint: std('#e8e8e4', 0.6, 0.3),
};

function mesh(geo, mat, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  if (parent) parent.add(m);
  return m;
}

export class Prop {
  constructor(game, kind, spec) {
    this.game = game; this.kind = kind; this.spec = spec;
    this.alive = true;
    this.tags = { target: true };
    this.group = new THREE.Group();
    this.hitMeshes = [];
    game.scene.add(this.group);
  }
  get isTarget() { return this.tags.target && this.alive; }
  hitbox(m, part) { m.userData = { actor: this, part }; this.hitMeshes.push(m); return m; }
  dispose() { this.game.scene.remove(this.group); }
  worldCenter(out) { return out.copy(this.group.position).add(V.set(0, 1.1, 0)); }
  update() {}
}

/* ================= ASKERİ KAMYON ================= */
export class Truck extends Prop {
  constructor(game, spec) {
    super(game, 'truck', spec);
    const g = this.group, body = new THREE.Group();
    g.add(body); this.body = body;
    const hb = (m, p = 'armor') => this.hitbox(m, p);
    // şasi
    hb(mesh(new THREE.BoxGeometry(1.1, 0.35, 8.2), M.black, 0, 0.95, 0.4, body));
    // motor kaputu ve kabin (araç +Z'ye bakar)
    hb(mesh(new THREE.BoxGeometry(2.3, 1.1, 1.8), M.olive, 0, 1.65, 3.7, body));
    hb(mesh(new THREE.BoxGeometry(2.45, 1.75, 2.0), M.olive, 0, 2.1, 1.95, body));
    mesh(new THREE.BoxGeometry(2.5, 0.12, 2.1), M.oliveDark, 0, 3.02, 1.95, body);
    // ön cam ve yan camlar
    const ws = mesh(new THREE.BoxGeometry(2.1, 0.8, 0.05), M.glass, 0, 2.5, 2.97, body); ws.rotation.x = -0.12;
    for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.05, 0.65, 1.0), M.glass, s * 1.24, 2.5, 2.2, body);
    // ızgara, farlar, tampon
    const grille = mesh(new THREE.BoxGeometry(1.5, 0.75, 0.06), M.black, 0, 1.6, 4.62, body);
    for (let i = -6; i <= 6; i++) mesh(new THREE.BoxGeometry(0.04, 0.7, 0.08), M.oliveDark, i * 0.11, 1.6, 4.64, body);
    for (const s of [-1, 1]) {
      const hl = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 16), M.headlight, s * 0.95, 1.75, 4.62, body); hl.rotation.x = Math.PI / 2;
      mesh(new THREE.BoxGeometry(0.06, 0.4, 0.06), M.black, s * 1.35, 2.6, 2.95, body);
      mesh(new THREE.BoxGeometry(0.08, 0.3, 0.2), M.black, s * 1.45, 2.55, 3.0, body);
      mesh(new THREE.BoxGeometry(0.25, 0.12, 0.08), M.tail, s * 1.05, 1.1, -3.65, body);
    }
    mesh(new THREE.BoxGeometry(2.5, 0.28, 0.3), M.black, 0, 1.05, 4.75, body);
    void grille;
    // yük kasası ve branda
    hb(mesh(new THREE.BoxGeometry(2.5, 0.9, 4.8), M.oliveDark, 0, 1.6, -1.2, body));
    const canopy = mesh(new THREE.CylinderGeometry(1.25, 1.25, 4.8, 18, 1, false, 0, Math.PI), M.canvas, 0, 2.05, -1.2, body);
    canopy.rotation.set(Math.PI / 2, Math.PI / 2, 0); canopy.rotation.order = 'YXZ';
    canopy.rotation.set(0, 0, 0); canopy.rotateX(Math.PI / 2); canopy.rotateY(-Math.PI / 2);
    canopy.material = M.canvas.clone(); canopy.material.side = THREE.DoubleSide;
    hb(canopy);
    for (let i = 0; i < 5; i++) {
      const rib = mesh(new THREE.TorusGeometry(1.25, 0.03, 6, 18, Math.PI), M.oliveDark, 0, 2.05, -3.5 + i * 1.15, body);
      void rib;
    }
    // egzoz
    this.exhaust = mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.8, 10), M.black, 1.3, 2.4, 1.0, body);
    // yakıt tankı: oyuncu tarafında (sol, -X)
    this.tank = hb(mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.5, 20), M.red, -1.4, 1.15, 0.6, body), 'tank');
    this.tank.rotation.x = Math.PI / 2;
    for (const z of [0.1, 1.1]) { const s = mesh(new THREE.TorusGeometry(0.43, 0.035, 6, 20), M.steel, -1.4, 1.15, z, body); void s; }
    const cap = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 10), M.chrome, -1.4, 1.6, 0.6, body); void cap;
    mesh(new THREE.BoxGeometry(0.02, 0.5, 0.8), M.yellow, -1.83, 1.15, 0.6, body);
    // tekerlekler
    this.wheels = [];
    const tireGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.42, 22), rimGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.44, 12), hubGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.48, 8);
    for (const z of [3.6, -0.6, -2.4]) for (const s of [-1, 1]) {
      const w = new THREE.Group(); w.position.set(s * 1.18, 0.55, z); w.rotation.z = Math.PI / 2;
      hb(mesh(tireGeo, M.rubber, 0, 0, 0, w)); mesh(rimGeo, M.rim, 0, 0, 0, w); mesh(hubGeo, M.steel, 0, 0, 0, w);
      for (let k = 0; k < 6; k++) { const bolt = mesh(new THREE.BoxGeometry(0.05, 0.46, 0.05), M.steel, Math.cos(k) * 0.2, 0, Math.sin(k) * 0.2, w); void bolt; }
      body.add(w); this.wheels.push(w);
    }
    // çamurluklar
    for (const z of [-0.6, -2.4]) for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.5, 0.06, 1.3), M.black, s * 1.18, 1.18, z, body);

    this.path = spec.path.map(([x, z]) => new THREE.Vector3(x, game.world.heightAt(x, z), z));
    this.pi = 1;
    g.position.copy(this.path[0]);
    V.subVectors(this.path[1], this.path[0]);
    g.rotation.y = Math.atan2(V.x, V.z);
    this.speed = spec.speed;
    this.delay = spec.delay || 0;
    this.escaped = false;
    this.t = 0;
  }
  update(dt) {
    this.t += dt;
    if (this.burning && Math.random() < 0.6) this.game.fx.smoke(this.group.position.clone().add(V.set(rand(-1, 1), 3, rand(-2, 2))), 2.5, true);
    if (!this.alive || this.escaped) return;
    if (this.delay > 0) { this.delay -= dt; return; }
    const g = this.group;
    const target = this.path[this.pi];
    V.subVectors(target, g.position); V.y = 0;
    const d = V.length();
    if (d < 1) { this.pi++; if (this.pi >= this.path.length) this.escaped = true; return; }
    V.normalize();
    g.position.addScaledVector(V, Math.min(d, this.speed * dt));
    g.position.y = this.game.world.heightAt(g.position.x, g.position.z);
    for (const w of this.wheels) w.rotation.x += dt * this.speed / 0.55;
    this.body.position.y = Math.sin(this.t * 13) * 0.015;
    this.body.rotation.z = Math.sin(this.t * 2.1) * 0.01;
    if (Math.random() < dt * 8) this.game.fx.sprite(this.exhaust.getWorldPosition(new THREE.Vector3()).add(V.set(0, 0.9, 0)), { color: '#444', size: 0.25, life: 1.2, vel: new THREE.Vector3(rand(-0.3, 0.3), 1.2, rand(-0.3, 0.3)), grow: 4, opacity: 0.35 });
  }
  hit(partName) {
    if (!this.alive) return null;
    if (partName !== 'tank') {
      this.game.fx.sparks(this.lastHitPoint || this.group.position, 10);
      this.game.ui.toast('Zırhlı! Kırmızı yakıt tankını vur!');
      return { armor: true };
    }
    this.alive = false;
    const p = this.tank.getWorldPosition(new THREE.Vector3());
    this.game.fx.explosion(p, 2.2);
    this.body.traverse((m) => { if (m.isMesh && m.material.color) { m.material = m.material.clone(); m.material.color.multiplyScalar(0.22); if (m.material.emissive) m.material.emissiveIntensity = 0; } });
    this.tank.visible = false;
    this.burning = true;
    this.body.rotation.z = -0.04;
    return { head: false };
  }
}

/* ================= DRONE ================= */
export class Drone extends Prop {
  constructor(game, spec) {
    super(game, 'drone', spec);
    const g = this.group, body = new THREE.Group();
    g.add(body); this.body = body;
    const hb = (m) => this.hitbox(m, 'body');
    // gövde
    const core = hb(mesh(new THREE.CapsuleGeometry(0.16, 0.42, 4, 10), M.carbon, 0, 0, 0, body)); core.rotation.x = Math.PI / 2; core.scale.set(1.3, 1, 0.7);
    hb(mesh(new THREE.BoxGeometry(0.3, 0.06, 0.5), M.plastic, 0, 0.1, 0, body));
    mesh(new THREE.BoxGeometry(0.2, 0.05, 0.14), M.black, 0, 0.14, -0.12, body); // pil
    // gimbal kamera
    const gimbal = mesh(new THREE.SphereGeometry(0.09, 12, 10), M.black, 0, -0.16, 0.22, body);
    mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 12), M.glass, 0, -0.16, 0.31, body).rotation.x = Math.PI / 2;
    void gimbal;
    // kollar, motorlar, pervaneler
    this.props = [];
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const ax = x * 0.42, az = z * 0.42;
      const arm = hb(mesh(new THREE.BoxGeometry(0.05, 0.04, 0.62), M.carbon, ax / 2, 0.02, az / 2, body));
      arm.rotation.y = Math.atan2(x, z);
      hb(mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.09, 12), M.black, ax, 0.06, az, body));
      const prop = new THREE.Group(); prop.position.set(ax, 0.115, az);
      mesh(new THREE.BoxGeometry(0.42, 0.008, 0.035), M.prop, 0, 0, 0, prop);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(0.22, 20), new THREE.MeshBasicMaterial({ color: '#444', transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }));
      disc.rotation.x = -Math.PI / 2; prop.add(disc);
      body.add(prop); this.props.push(prop);
      // iniş ayakları
      mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6), M.black, ax * 0.7, -0.12, az * 0.7, body);
    }
    // seyir ışıkları (sisten etkilenmez, uzaktan görünür)
    this.led = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), new THREE.MeshBasicMaterial({ color: '#ff2020', fog: false }));
    this.led.position.set(0, -0.04, -0.33); body.add(this.led);
    this.ledG = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), new THREE.MeshBasicMaterial({ color: '#20ff60', fog: false }));
    this.ledG.position.set(0.42, 0.04, 0.42); body.add(this.ledG);
    g.scale.setScalar(2.4);

    g.position.set(...spec.from);
    this.target = new THREE.Vector3(...spec.to);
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
      this.body.rotation.x += dt * 3; this.body.rotation.z += dt * 7;
      for (const p of this.props) p.rotation.y += dt * 8;
      if (Math.random() < 0.7) this.game.fx.smoke(g.position, 0.5, true);
      if (g.position.y <= this.game.world.heightAt(g.position.x, g.position.z) + 0.4) {
        this.crashed = true;
        this.game.fx.explosion(g.position, 0.6);
        g.visible = false;
      }
      return;
    }
    for (const p of this.props) p.rotation.y += dt * 60;
    this.led.visible = Math.sin(this.t * 7) > 0.3;
    V.subVectors(this.target, g.position);
    const d = V.length();
    if (d > 0.5) {
      V.normalize();
      const wob = Math.sin(this.t * (this.spec.weave || 0.8)) * (this.spec.weaveAmp ?? 2.5);
      g.position.addScaledVector(V, this.speed * dt);
      g.position.x += Math.cos(this.t * 0.9) * wob * dt;
      g.position.y += Math.sin(this.t * 1.7) * 0.6 * dt;
      g.rotation.y = Math.atan2(V.x, V.z);
      this.body.rotation.x = 0.22 + Math.sin(this.t * 3) * 0.03; // ileri eğik uçuş
      this.body.rotation.z = Math.cos(this.t * 0.9) * wob * 0.04;
    }
  }
  distanceTo(p) { return this.group.position.distanceTo(p); }
  hit() {
    if (!this.alive) return null;
    this.alive = false;
    this.game.fx.sparks(this.group.position, 22);
    this.game.fx.smoke(this.group.position, 1, true);
    return { head: false };
  }
}

/* ================= BOMBA ================= */
export class Bomb extends Prop {
  constructor(game, spec) {
    super(game, 'bomb', spec);
    const g = this.group;
    const y = spec.pos[2] ?? game.world.heightAt(spec.pos[0], spec.pos[1]);
    g.position.set(spec.pos[0], y, spec.pos[1]);
    // kasa
    mesh(new THREE.BoxGeometry(1.2, 0.55, 0.8), M.olive, 0, 0.275, 0, g);
    mesh(new THREE.BoxGeometry(1.24, 0.06, 0.84), M.oliveDark, 0, 0.56, 0, g);
    // C4 kalıpları
    for (let i = 0; i < 4; i++) {
      mesh(new THREE.BoxGeometry(0.28, 0.12, 0.5), M.c4, -0.42 + i * 0.28, 0.65, -0.05, g);
      mesh(new THREE.BoxGeometry(0.29, 0.125, 0.05), M.tape, -0.42 + i * 0.28, 0.65, 0.05, g);
    }
    // kablolar
    const colors = ['#d32f2f', '#1976d2', '#fbc02d', '#388e3c'];
    colors.forEach((c, i) => {
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.42 + i * 0.28, 0.72, 0.1), new THREE.Vector3(-0.3 + i * 0.15, 0.95, 0.3), new THREE.Vector3(0, 0.88, 0.42)]);
      mesh(new THREE.TubeGeometry(curve, 12, 0.012, 5), std(c, 0.5), 0, 0, 0, g);
    });
    // tetik kutusu + sayaç ekranı
    const det = new THREE.Group(); det.position.set(0, 0.86, 0.42); g.add(det);
    this.det = this.hitbox(mesh(new THREE.BoxGeometry(0.46, 0.28, 0.14), M.black, 0, 0, 0, det), 'det');
    this.lcdCanvas = document.createElement('canvas');
    this.lcdCanvas.width = 128; this.lcdCanvas.height = 48;
    this.lcdTex = new THREE.CanvasTexture(this.lcdCanvas);
    this.lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.13), new THREE.MeshBasicMaterial({ map: this.lcdTex }));
    this.lcd.position.set(0, 0.03, 0.072); det.add(this.lcd);
    this.ledMat = new THREE.MeshBasicMaterial({ color: '#ff2a1a' });
    mesh(new THREE.SphereGeometry(0.025, 8, 8), this.ledMat, 0.17, -0.09, 0.07, det);
    mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.5, 6), M.black, -0.18, 0.38, 0, det);
    this.light = new THREE.PointLight('#ff2a1a', 4, 6);
    this.light.position.set(0, 1.3, 0.7); g.add(this.light);
    this.t = 0; this.lastSec = -1;
    g.rotation.y = spec.face ?? 0;
  }
  drawLcd(text, color) {
    const c = this.lcdCanvas.getContext('2d');
    c.fillStyle = '#100'; c.fillRect(0, 0, 128, 48);
    c.fillStyle = color; c.font = 'bold 34px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text, 64, 26);
    this.lcdTex.needsUpdate = true;
  }
  update(dt) {
    this.t += dt;
    if (!this.alive) return;
    const on = Math.sin(this.t * 10) > 0;
    this.ledMat.color.set(on ? '#ff2a1a' : '#400');
    this.light.intensity = on ? 5 : 0.6;
    const s = Math.max(0, Math.ceil(this.game.timeLeft));
    if (s !== this.lastSec) { this.lastSec = s; this.drawLcd(Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'), '#ff3b2a'); }
  }
  hit() {
    if (!this.alive) return null;
    this.alive = false;
    this.game.fx.sparks(this.det.getWorldPosition(new THREE.Vector3()), 26);
    this.drawLcd('--:--', '#3bff6a');
    this.ledMat.color.set('#00ff66');
    this.light.color.set('#00ff66'); this.light.intensity = 3;
    return { head: false, bomb: true };
  }
}

/* ================= ÇELİK SİLÜET HEDEF ================= */
let silhouetteGeo = null;
function getSilhouette() {
  if (silhouetteGeo) return silhouetteGeo;
  // insan silüeti (IPSC tarzı): kafa + omuzlar + gövde, 0.5 x 0.95 m
  const s = new THREE.Shape();
  s.moveTo(-0.25, 0); s.lineTo(0.25, 0); s.lineTo(0.25, 0.55);
  s.lineTo(0.17, 0.68); s.lineTo(0.08, 0.7); s.lineTo(0.08, 0.74);
  s.absarc(0, 0.84, 0.11, -0.6, Math.PI + 0.6, false);
  s.lineTo(-0.08, 0.7); s.lineTo(-0.17, 0.68); s.lineTo(-0.25, 0.55); s.lineTo(-0.25, 0);
  silhouetteGeo = new THREE.ExtrudeGeometry(s, { depth: 0.015, bevelEnabled: false, curveSegments: 14 });
  silhouetteGeo.translate(0, -0.95, 0); // asma noktası üstte
  return silhouetteGeo;
}

export class Steel extends Prop {
  constructor(game, spec) {
    super(game, 'steel', spec);
    const g = this.group;
    g.position.set(spec.pos[0], game.world.heightAt(spec.pos[0], spec.pos[1]), spec.pos[1]);
    g.rotation.y = spec.face ?? 0;
    const k = spec.scale || 1;
    // çerçeve: iki direk + üst kiriş
    for (const x of [-0.45, 0.45]) mesh(new THREE.BoxGeometry(0.07, 1.9, 0.07), M.wood, x * k, 0.95, 0, g);
    mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0 * k, 8), M.steel, 0, 1.9, 0, g).rotation.z = Math.PI / 2;
    mesh(new THREE.BoxGeometry(1.2 * k, 0.25, 0.3), M.wood, 0, 0.12, 0, g);
    // salınan plaka (zincirle asılı)
    this.swing = new THREE.Group(); this.swing.position.y = 1.9; g.add(this.swing);
    for (const x of [-0.12, 0.12]) mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 4), M.steel, x * k, -0.1, 0, this.swing);
    this.plate = this.hitbox(mesh(getSilhouette(), M.paint.clone(), 0, -0.05, -0.008, this.swing), 'plate');
    this.plate.scale.setScalar(k * 1.1);
    this.angle = 0; this.vel = 0;
    this.k = k;
    if (spec.move) { this.move = spec.move; this.t = 0; this.x0 = spec.pos[0]; this.rail = mesh(new THREE.BoxGeometry(spec.move.amp * 2 + 2, 0.08, 0.15), M.steel, 0, 0.04, 0.4, game.world.root); this.rail.position.add(g.position); }
    this.marks = [];
  }
  update(dt) {
    if (this.move && this.alive) { this.t += dt; this.group.position.x = this.x0 + Math.sin(this.t * this.move.speed) * this.move.amp; }
    // sarkaç
    this.vel += (-this.angle * 30 - this.vel * 1.6) * dt;
    this.angle += this.vel * dt;
    this.swing.rotation.x = this.angle;
  }
  hit(partName, dir, point) {
    const local = this.plate.worldToLocal(point.clone());
    const head = local.y > -0.25; // kafa bölgesi
    // boya izi
    const mark = new THREE.Mesh(new THREE.CircleGeometry(0.022 / this.k, 10), new THREE.MeshBasicMaterial({ color: '#333' }));
    mark.position.set(local.x, local.y, 0.017);
    this.plate.add(mark);
    const localDir = dir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -this.group.rotation.y);
    this.vel += (localDir.z < 0 ? 1 : -1) * 5; // plaka mermi yönünde savrulur
    this.game.sound.ding(Math.min(0.8, point.length() / 343));
    if (!this.alive) return { again: true };
    this.alive = false;
    this.plate.material.color.set(head ? '#ff7043' : '#d9d9d4');
    return { head, bull: head };
  }
}
