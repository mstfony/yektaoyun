// 3D dünya: arazi, gökyüzü, ışık, binalar ve tema eşyaları
import * as THREE from 'three';
import { seeded, makeNoise, clamp } from './util.js';

const texCache = {};

function canvasTex(key, size, draw, repeat = true) {
  if (texCache[key]) return texCache[key];
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  texCache[key] = t;
  return t;
}

export function groundTex() {
  return canvasTex('ground', 256, (g, s) => {
    g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 5000; i++) {
      const v = 170 + Math.random() * 70 | 0;
      g.fillStyle = `rgba(${v},${v},${v},${0.25 + Math.random() * 0.3})`;
      g.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 3, 1 + Math.random() * 3);
    }
  });
}

function facadeTex(kind) {
  return canvasTex('facade_' + kind, 256, (g, s) => {
    // 256px = 4m x 4m modül
    g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.06})`; g.fillRect(Math.random() * s, Math.random() * s, 3, 3); }
    if (kind === 'glass') {
      g.fillStyle = '#5a6a7a'; g.fillRect(16, 20, 224, 200);
      g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(16, 20, 100, 200);
      g.fillStyle = '#c8c8c8'; g.fillRect(124, 20, 8, 200);
    } else {
      g.fillStyle = '#2b3036'; g.fillRect(84, 70, 88, 110);
      g.fillStyle = 'rgba(150,180,200,.35)'; g.fillRect(90, 76, 36, 98);
      g.fillStyle = '#bdbdbd'; g.fillRect(78, 180, 100, 10);
    }
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, s - 6, s, 6);
  });
}

function containerTex() {
  return canvasTex('container', 128, (g, s) => {
    g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 8) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, 0, 3, s); g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(x + 4, 0, 2, s); }
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(90,50,20,${Math.random() * 0.15})`; g.fillRect(Math.random() * s, Math.random() * s, 4, 2); }
  });
}

export function targetFaceTex() {
  return canvasTex('targetface', 256, (g, s) => {
    g.fillStyle = '#f2ead3'; g.fillRect(0, 0, s, s);
    const rings = ['#f2ead3', '#222', '#f2ead3', '#222', '#d33'];
    for (let i = 0; i < 5; i++) { g.fillStyle = rings[i]; g.beginPath(); g.arc(s / 2, s / 2, s / 2 - 4 - i * 24, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(s / 2, s / 2, 6, 0, Math.PI * 2); g.fill();
  }, false);
}

// Kutunun UV'lerini metre ölçeğine göre ayarla (doku esnemesin)
export function worldBox(w, h, d, module = 4) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
    const k = f * 4 + i;
    uv.setXY(k, uv.getX(k) * dims[f][0] / module, uv.getY(k) * dims[f][1] / module);
  }
  return geo;
}

export const THEMES = {
  range:    { skyTop: '#5f8fc6', skyHor: '#cfe0ea', sun: '#fff4dc', sunI: 2.6, hemi: 1.1, ground: '#7e9a52', ground2: '#a09a6a', hill: 28, fogFar: 1600 },
  port:     { skyTop: '#6a8fb8', skyHor: '#d7e2e8', sun: '#fff1d6', sunI: 2.4, hemi: 1.1, ground: '#8c8c88', ground2: '#a0a09a', hill: 40, fogFar: 1500, water: true },
  town:     { skyTop: '#6d97c9', skyHor: '#ecdcc2', sun: '#ffe9c4', sunI: 2.8, hemi: 1.0, ground: '#b9a27a', ground2: '#a8906a', hill: 45, fogFar: 1500 },
  mountain: { skyTop: '#4f7db5', skyHor: '#d6e2ec', sun: '#fffaf0', sunI: 2.6, hemi: 1.2, ground: '#6f7a5a', ground2: '#9aa0a0', hill: 160, fogFar: 1800, snowcap: true },
  desert:   { skyTop: '#7aa6d6', skyHor: '#f0dcb4', sun: '#fff0cc', sunI: 3.0, hemi: 1.0, ground: '#d2b27a', ground2: '#c49d62', hill: 55, fogFar: 1700 },
  city:     { skyTop: '#2c3e66', skyHor: '#f0a46a', sun: '#ffb070', sunI: 2.0, hemi: 0.8, ground: '#5d6066', ground2: '#6c6f75', hill: 20, fogFar: 1300, dusk: true },
  pool:     { skyTop: '#5d92c6', skyHor: '#dce8eb', sun: '#fff3da', sunI: 2.5, hemi: 1.05, ground: '#9b9d91', ground2: '#b4b2a1', hill: 24, fogFar: 1450 },
  night:    { skyTop: '#1b2a43', skyHor: '#8493a3', sun: '#ffd1a3', sunI: 1.8, hemi: 1.15, ground: '#687267', ground2: '#858477', hill: 48, fogFar: 1400 },
};

export class World {
  constructor(scene, themeKey, seed, quality) {
    this.scene = scene;
    this.theme = THEMES[themeKey];
    this.themeKey = themeKey;
    this.rng = seeded(seed);
    this.noise = makeNoise(seed + 11);
    this.colliders = [];    // mermiyi durduran nesneler
    this.quality = quality;
    this.root = new THREE.Group();
    scene.add(this.root);
    this.buildSky();
    this.buildLights();
    this.buildTerrain();
  }

  // Görev alanı düz (y=0); dışarıda tepeler
  heightAt(x, z) {
    const t = this.theme;
    const inX = Math.max(0, Math.abs(x) - 320) / 260;
    const inZ = z > 40 ? (z - 40) / 200 : z < -620 ? (-620 - z) / 260 : 0;
    const mask = clamp(Math.max(inX, inZ), 0, 1);
    const m = mask * mask * (3 - 2 * mask);
    const n = this.noise(x / 260, z / 260);
    let h = m * n * t.hill * 2.2;
    h += (this.noise(x / 40 + 5, z / 40) - 0.5) * 0.6 * (1 - m); // ufak dalgalanma
    if (t.water && x > 330) h = Math.min(h, -2 - (x - 330) * 0.05);
    return h;
  }

  buildSky() {
    const t = this.theme;
    const geo = new THREE.SphereGeometry(4000, 32, 16);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color(t.skyTop) }, hor: { value: new THREE.Color(t.skyHor) }, sunDir: { value: new THREE.Vector3(0.4, 0.35, -0.6).normalize() }, sunCol: { value: new THREE.Color(t.sun) } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform vec3 top; uniform vec3 hor; uniform vec3 sunDir; uniform vec3 sunCol; varying vec3 vP;
        void main(){ float h = max(vP.y, 0.0); vec3 c = mix(hor, top, pow(h, 0.55));
          if (vP.y < 0.0) c = hor * 0.9;
          float s = max(dot(vP, sunDir), 0.0); c += sunCol * (pow(s, 900.0) * 2.5 + pow(s, 12.0) * 0.25);
          gl_FragColor = vec4(c, 1.0); }`,
    });
    this.sky = new THREE.Mesh(geo, mat);
    this.sky.renderOrder = -1;
    this.root.add(this.sky);
    this.scene.fog = new THREE.Fog(new THREE.Color(t.skyHor), 500, t.fogFar * 1.3);
    this.scene.background = new THREE.Color(t.skyHor);
    // bulutlar
    const cloudMat = new THREE.MeshBasicMaterial({ color: t.dusk ? '#e8a88a' : '#ffffff', transparent: true, opacity: 0.85, fog: false, depthWrite: false });
    for (let i = 0; i < 24; i++) {
      const g = new THREE.Group();
      const n = 3 + (this.rng() * 4 | 0);
      for (let k = 0; k < n; k++) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), cloudMat);
        s.scale.set(60 + this.rng() * 80, 18 + this.rng() * 16, 50 + this.rng() * 50);
        s.position.set(k * 60 - n * 30, this.rng() * 10, this.rng() * 40);
        g.add(s);
      }
      const a = this.rng() * Math.PI * 2, r = 1500 + this.rng() * 1500;
      g.position.set(Math.cos(a) * r, 380 + this.rng() * 250, Math.sin(a) * r);
      this.root.add(g);
    }
  }

  buildLights() {
    const t = this.theme;
    this.hemi = new THREE.HemisphereLight(new THREE.Color(t.skyTop).lerp(new THREE.Color('#ffffff'), 0.5), new THREE.Color(t.ground).multiplyScalar(0.6), t.hemi);
    this.root.add(this.hemi);
    const sun = new THREE.DirectionalLight(t.sun, t.sunI);
    sun.position.set(240, 260, -460);
    sun.target.position.set(0, 0, -260);
    this.root.add(sun, sun.target);
    if (this.quality === 'high') {
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      const c = sun.shadow.camera;
      c.left = -330; c.right = 330; c.top = 330; c.bottom = -330; c.near = 10; c.far = 1200;
      sun.shadow.bias = -0.0006;
      sun.shadow.normalBias = 0.4;
    }
    this.sun = sun;
  }

  buildTerrain() {
    const t = this.theme;
    const size = 3200, seg = 160;
    const geo = new THREE.PlaneGeometry(size, size, seg, seg);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const c1 = new THREE.Color(t.ground), c2 = new THREE.Color(t.ground2), snow = new THREE.Color('#f4f6f8'), tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i) - 260;
      const h = this.heightAt(x, z);
      pos.setY(i, h);
      pos.setZ(i, z);
      tmp.copy(c1).lerp(c2, clamp(this.noise(x / 90 + 3, z / 90) * 1.4 - 0.2, 0, 1));
      if (t.snowcap && h > 90) tmp.lerp(snow, clamp((h - 90) / 60, 0, 1));
      colors.set([tmp.r, tmp.g, tmp.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const tex = groundTex().clone();
    tex.needsUpdate = true;
    tex.repeat.set(size / 8, size / 8);
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, map: tex });
    const ground = new THREE.Mesh(geo, mat);
    ground.receiveShadow = true;
    this.root.add(ground);

    if (t.water) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(2000, 3200), new THREE.MeshPhongMaterial({ color: '#2f5f7a', shininess: 90, specular: '#88aacc', transparent: true, opacity: 0.92 }));
      w.rotation.x = -Math.PI / 2;
      w.position.set(1330, -0.8, -260);
      this.root.add(w);
      this.water = w;
    }
  }

  addCollider(mesh, shadows = true) {
    if (this.quality === 'high' && shadows) { mesh.castShadow = true; mesh.receiveShadow = true; }
    this.root.add(mesh);
    this.colliders.push(mesh);
    return mesh;
  }

  building(x, z, w, d, h, color, kind = 'window', rotY = 0) {
    const mat = new THREE.MeshLambertMaterial({ color, map: facadeTex(kind) });
    const roofMat = new THREE.MeshLambertMaterial({ color: new THREE.Color(color).multiplyScalar(0.7) });
    const geo = worldBox(w, h, d);
    const m = new THREE.Mesh(geo, [mat, mat, roofMat, roofMat, mat, mat]);
    m.position.set(x, this.heightAt(x, z) + h / 2, z);
    m.rotation.y = rotY;
    this.addCollider(m);
    // çatı kenarı
    const rim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.8, d + 0.4), roofMat);
    rim.position.set(x, m.position.y + h / 2 + 0.2, z);
    rim.rotation.y = rotY;
    // çatı zemini: kenardan biraz alçak, üst yüzeyi = h + 0.55
    const hole = new THREE.Mesh(new THREE.BoxGeometry(w - 0.6, 0.8, d - 0.6), new THREE.MeshLambertMaterial({ color: new THREE.Color(color).multiplyScalar(0.55) }));
    hole.position.set(x, m.position.y + h / 2 + 0.15, z);
    hole.receiveShadow = true;
    hole.rotation.y = rotY;
    this.root.add(rim, hole);
    return m;
  }

  box(x, y, z, w, h, d, color, rotY = 0, map = null) {
    const m = new THREE.Mesh(map ? worldBox(w, h, d, 3) : new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color, map }));
    m.position.set(x, y + h / 2, z);
    m.rotation.y = rotY;
    return this.addCollider(m);
  }

  container(x, z, rotY, color, stack = 0) {
    const m = this.box(x, this.heightAt(x, z) + stack * 2.6, z, 12, 2.6, 2.45, color, rotY, containerTex());
    return m;
  }

  wall(x, z, len, h, rotY, color) { return this.box(x, this.heightAt(x, z), z, len, h, 0.4, color, rotY); }

  trees(count, area, kind = 'pine') {
    const trunkGeo = new THREE.CylinderGeometry(0.25, 0.35, 3, 6);
    const topGeo = kind === 'pine' ? new THREE.ConeGeometry(2.2, 7, 7) : kind === 'palm' ? new THREE.SphereGeometry(2.6, 7, 5) : new THREE.IcosahedronGeometry(3, 0);
    const trunkMat = new THREE.MeshLambertMaterial({ color: '#5b4330' });
    const topMat = new THREE.MeshLambertMaterial({ color: kind === 'pine' ? '#2f4f2a' : kind === 'palm' ? '#4f7f35' : '#4d6f32' });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
    const tops = new THREE.InstancedMesh(topGeo, topMat, count);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    let n = 0;
    for (let i = 0; i < count * 4 && n < count; i++) {
      const x = area.x0 + this.rng() * (area.x1 - area.x0), z = area.z0 + this.rng() * (area.z1 - area.z0);
      if (area.avoid && area.avoid(x, z)) continue;
      const y = this.heightAt(x, z);
      const k = 0.8 + this.rng() * 0.8;
      s.set(k, k, k);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.rng() * 6);
      p.set(x, y + 1.5 * k, z); m.compose(p, q, s); trunks.setMatrixAt(n, m);
      p.set(x, y + (kind === 'pine' ? 6 : 4.8) * k, z); m.compose(p, q, s); tops.setMatrixAt(n, m);
      n++;
    }
    trunks.count = tops.count = n;
    if (this.quality === 'high') { tops.castShadow = true; }
    this.root.add(trunks, tops);
  }

  rocks(count, area) {
    const geo = new THREE.DodecahedronGeometry(1, 0);
    const mat = new THREE.MeshLambertMaterial({ color: '#8a8378' });
    const inst = new THREE.InstancedMesh(geo, mat, count);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      const x = area.x0 + this.rng() * (area.x1 - area.x0), z = area.z0 + this.rng() * (area.z1 - area.z0);
      const k = 0.5 + this.rng() * 2.5;
      s.set(k * (0.8 + this.rng() * 0.6), k * 0.6, k);
      q.setFromEuler(new THREE.Euler(this.rng(), this.rng() * 6, this.rng()));
      p.set(x, this.heightAt(x, z) + k * 0.2, z);
      m.compose(p, q, s); inst.setMatrixAt(i, m);
    }
    this.root.add(inst);
  }

  // oyuncunun durduğu yer (kule / çatı / kaya)
  perch(height, style) {
    const col = style === 'rock' ? '#7b756a' : style === 'roof' ? '#8b8a84' : '#6b5a44';
    if (style === 'tower') {
      const legMat = new THREE.MeshLambertMaterial({ color: '#4f4436' });
      for (const [x, z] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) {
        const l = new THREE.Mesh(new THREE.BoxGeometry(0.3, height, 0.3), legMat);
        l.position.set(x, height / 2, z + 1);
        this.root.add(l);
      }
      const floor = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.3, 4.4), new THREE.MeshLambertMaterial({ color: '#6b5a44' }));
      floor.position.set(0, height - 0.15, 1);
      this.root.add(floor);
    } else {
      const base = new THREE.Mesh(worldBox(14, height, 12), new THREE.MeshLambertMaterial({ color: col, map: style === 'roof' ? facadeTex('window') : groundTex() }));
      base.position.set(0, height / 2, 4);
      this.root.add(base);
    }
    // ön siper (kum torbası)
    const bagMat = new THREE.MeshLambertMaterial({ color: '#8a7a5a' });
    for (let i = 0; i < 7; i++) {
      const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.5, 3, 6), bagMat);
      b.rotation.z = Math.PI / 2;
      b.position.set(-1.5 + i * 0.5, height + 0.25, -1.0);
      this.root.add(b);
    }
  }

  update(t) {
    if (this.water) this.water.position.y = -0.8 + Math.sin(t * 0.6) * 0.08;
    if (this.poolWater?.material.map) {
      this.poolWater.material.map.offset.x = (t * 0.012) % 1;
      this.poolWater.material.map.offset.y = (t * 0.004) % 1;
    }
  }

  dispose() {
    if (this.poolWater?.material.map) this.poolWater.material.map.dispose();
    this.scene.remove(this.root);
    this.root.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
    });
    this.scene.fog = null;
  }
}
