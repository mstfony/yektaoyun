// Görsel efektler: toz, kıvılcım, duman, patlama, mermi izi
import * as THREE from 'three';
import { rand } from './util.js';

function softTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.4, 'rgba(255,255,255,.6)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  return t;
}

export class Fx {
  constructor(scene) {
    this.scene = scene;
    this.tex = softTex();
    this.parts = [];
    // tek, hazır bekleyen ışık: sahneye sonradan ışık eklemek iOS'ta takılmaya yol açar
    this.flashLight = new THREE.PointLight('#ff9a40', 0, 60, 1.5);
    scene.add(this.flashLight);
    this.flashLife = 0; this.flashMax = 1; this.flashI = 0;
  }

  sprite(pos, { color, size, life, vel, grow = 1, additive = false, gravity = 0, opacity = 1 }) {
    const m = new THREE.SpriteMaterial({ map: this.tex, color, transparent: true, opacity, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
    const s = new THREE.Sprite(m);
    s.position.copy(pos);
    s.scale.setScalar(size);
    this.scene.add(s);
    this.parts.push({ s, life, max: life, vel: vel || new THREE.Vector3(), grow, size, gravity, opacity });
  }

  dust(pos, color = '#b8a888', n = 8, scale = 1) {
    for (let i = 0; i < n; i++) {
      this.sprite(pos, { color, size: rand(0.3, 0.8) * scale, life: rand(0.8, 1.6), vel: new THREE.Vector3(rand(-1.5, 1.5), rand(0.5, 3), rand(-1.5, 1.5)).multiplyScalar(scale), grow: 2.5, opacity: 0.7 });
    }
  }

  sparks(pos, n = 10) {
    for (let i = 0; i < n; i++) {
      this.sprite(pos, { color: '#ffd27a', size: rand(0.06, 0.16), life: rand(0.2, 0.5), vel: new THREE.Vector3(rand(-6, 6), rand(1, 7), rand(-6, 6)), additive: true, gravity: 12 });
    }
  }

  smoke(pos, scale = 1, dark = false) {
    this.sprite(pos.clone().add(new THREE.Vector3(rand(-0.3, 0.3), 0, rand(-0.3, 0.3)).multiplyScalar(scale)), {
      color: dark ? '#2a2a2a' : '#777', size: rand(0.6, 1.1) * scale, life: rand(1.5, 2.5), vel: new THREE.Vector3(rand(-0.4, 0.4), rand(1.2, 2.2), rand(-0.4, 0.4)).multiplyScalar(scale), grow: 2.2, opacity: 0.55,
    });
  }

  explosion(pos, scale = 1) {
    for (let i = 0; i < 18; i++) this.sprite(pos, { color: i % 3 ? '#ff9a2a' : '#ffe08a', size: rand(1, 2.4) * scale, life: rand(0.35, 0.7), vel: new THREE.Vector3(rand(-5, 5), rand(1, 7), rand(-5, 5)).multiplyScalar(scale), grow: 2, additive: true });
    for (let i = 0; i < 16; i++) this.smoke(pos.clone().add(new THREE.Vector3(0, scale, 0)), scale * 2, true);
    this.sparks(pos, 30);
    this.flashLight.position.copy(pos).add(new THREE.Vector3(0, 2, 0));
    this.flashLight.distance = 50 * scale;
    this.flashI = 80 * scale; this.flashLife = this.flashMax = 0.6;
  }

  muzzle(pos) {
    this.sprite(pos, { color: '#ffd080', size: 0.9, life: 0.07, additive: true });
    for (let i = 0; i < 3; i++) this.sprite(pos, { color: '#999', size: 0.3, life: 1.2, vel: new THREE.Vector3(rand(-0.3, 0.3), rand(0.3, 0.8), rand(-1.5, -0.5)), grow: 3, opacity: 0.35 });
  }

  update(dt) {
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      p.life -= dt;
      if (p.life <= 0) { this.scene.remove(p.s); p.s.material.dispose(); this.parts.splice(i, 1); continue; }
      p.vel.y -= p.gravity * dt;
      p.s.position.addScaledVector(p.vel, dt);
      p.vel.multiplyScalar(1 - dt * 1.2);
      const k = 1 - p.life / p.max;
      p.s.scale.setScalar(p.size * (1 + (p.grow - 1) * k));
      p.s.material.opacity = p.opacity * (1 - k);
    }
    this.flashLife = Math.max(0, this.flashLife - dt);
    this.flashLight.intensity = this.flashI * (this.flashLife / this.flashMax);
  }

  clear() {
    for (const p of this.parts) { this.scene.remove(p.s); p.s.material.dispose(); }
    this.parts = [];
    this.flashLife = 0; this.flashLight.intensity = 0;
  }
}
