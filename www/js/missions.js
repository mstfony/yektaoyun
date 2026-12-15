// Görevler: her biri kendi haritasını kurar ve hedeflerini tanımlar.
// Oyuncu (0, perch, 0) noktasında, -Z yönüne bakar. 1 birim = 1 metre.
import * as THREE from 'three';
import { rand } from './util.js';

const BEIGE = ['#d8c3a0', '#cdb38a', '#e0d0b0', '#c9a97f', '#d6bf98'];
const CONT = ['#a8432f', '#2f6a8a', '#3c7a3c', '#c48a2a', '#6a6a6a', '#8a3a6a', '#2a4a7a'];
const CITY = ['#8a8f99', '#6f7680', '#9aa0a8', '#7a7066', '#5e6670'];

export const MISSIONS = [
  {
    id: 'range', name: 'Atış Poligonu', theme: 'range', perch: 6, perchStyle: 'tower',
    time: 150, ammo: 10, wind: 0, seed: 11,
    brief: '{ad}, Özel Kuvvetler keskin nişancı birliğine hoş geldin! Yüzbaşı Demir seni poligonda bekliyor. Dürbünü kullanmayı öğren ve 5 çelik hedefi vur. Sonuncusu hareket ediyor, önüne nişan al!',
    tips: ['Mesafe 60–260 m', 'Rüzgâr yok', 'Hareketli hedef var'],
    objectives: [{ type: 'targets', text: 'Hedefleri vur' }],
    build(w) {
      for (const [x, z] of [[-20, -66], [15, -106], [-30, -156], [25, -206], [0, -266]]) w.box(x, 0, z, 16, 3.5, 4, '#7a6a4a');
      for (let z = -40; z > -300; z -= 40) { w.wall(-60, z, 1, 1.2, 0, '#ddd'); w.wall(60, z, 1, 1.2, 0, '#ddd'); }
      w.building(-80, -40, 16, 10, 4, '#a89a7a');
      w.trees(140, { x0: -400, x1: 400, z0: -700, z1: 200, avoid: (x, z) => Math.abs(x) < 90 && z > -330 });
      w.rocks(40, { x0: -300, x1: 300, z0: -600, z1: -320 });
    },
    actors: [
      { type: 'steel', pos: [-20, -60] },
      { type: 'steel', pos: [15, -100] },
      { type: 'steel', pos: [-30, -150], scale: 1.15 },
      { type: 'steel', pos: [25, -200], scale: 1.3 },
      { type: 'steel', pos: [0, -260], scale: 1.45, move: { amp: 10, speed: 0.55 } },
    ],
  },
  {
    id: 'port', name: 'Liman Nöbetçileri', theme: 'port', perch: 24, perchStyle: 'roof',
    time: 160, ammo: 8, wind: 1.2, seed: 23,
    brief: 'AKREP çetesi limana kaçak silah indiriyor. Konteyner sahasındaki 3 silahlı nöbetçiyi etkisiz bırak. Liman işçileri masum, onlara dikkat et!',
    tips: ['Mesafe 120–230 m', 'Hafif rüzgâr', 'Siviller var'],
    objectives: [{ type: 'enemies', text: 'Nöbetçileri etkisiz bırak' }],
    build(w) {
      const rows = [-140, -190, -245];
      rows.forEach((z, r) => {
        for (let c = 0; c < 5; c++) {
          if ((r + c) % 4 === 3) continue;
          const x = -70 + c * 34 + rand(-2, 2);
          w.container(x, z + rand(-1, 1), 0, CONT[(r * 5 + c) % CONT.length]);
          if ((r * 7 + c) % 4 === 1) w.container(x, z, 0, CONT[(r + c * 3) % CONT.length], 1);
        }
      });
      w.building(-150, -200, 40, 30, 12, '#9a9a94', 'window');
      w.building(150, -280, 50, 30, 14, '#8a8f8a', 'window');
      // vinç
      const legs = [[230, -150], [242, -150], [230, -170], [242, -170]];
      for (const [x, z] of legs) w.box(x, 0, z, 1, 30, 1, '#d4a12a');
      w.box(236, 30, -160, 14, 2, 22, '#d4a12a');
      w.box(236, 32, -190, 2, 2, 70, '#d4a12a');
      w.trees(40, { x0: -500, x1: -200, z0: -600, z1: 100 }, 'round');
    },
    actors: [
      { type: 'enemy', path: [[-60, -118], [30, -118], [30, -122]], speed: 1.3, wait: 4 },
      { type: 'enemy', path: [[-18, -166], [52, -166]], speed: 1.2, wait: 3 },
      { type: 'enemy', pos: [100, -218], face: 0.3, static: true, act: 'binoc' },
      { type: 'civilian', path: [[-90, -110], [-40, -110]], speed: 1.1, wait: 5 },
      { type: 'civilian', path: [[92, -160], [92, -200]], speed: 1.0, wait: 6 },
    ],
  },
  {
    id: 'hostage', name: 'Rehine Kurtarma', theme: 'town', perch: 22, perchStyle: 'roof',
    time: 100, ammo: 6, wind: 2, seed: 37, hostageTimer: 12,
    brief: 'AKREP, dron mühendisi Selin\'i kaçırdı. Onu köydeki avluda tutuyorlar. 2 korumayı ve çatıdaki gözcüyü etkisiz bırak. Alarm verirsen korumalar Selin\'i kaçırmaya çalışır, hızlı ol!',
    tips: ['Mesafe 160–230 m', 'Rüzgâr 2 m/s', 'Rehineyi vurma!'],
    objectives: [{ type: 'enemies', text: 'Kaçıranları etkisiz bırak' }],
    build(w) {
      const houses = [[-60, -120, 14, 12, 6], [40, -130, 12, 10, 7], [-20, -210, 16, 14, 8], [-40, -230, 12, 12, 8], [60, -240, 18, 12, 9], [100, -180, 12, 12, 6], [-110, -180, 14, 14, 7], [-90, -290, 20, 14, 10], [20, -300, 16, 12, 9]];
      for (const [x, z, ww, d, h] of houses) w.building(x, z, ww, d, h, BEIGE[(x + z) & 3]);
      // avlu duvarları
      w.wall(10, -158, 30, 1.4, 0, '#c9b28c');
      w.wall(-5, -172, 28, 2.2, Math.PI / 2, '#c9b28c');
      w.wall(25, -172, 28, 2.2, Math.PI / 2, '#c9b28c');
      w.wall(10, -186, 30, 2.6, 0, '#c9b28c');
      w.trees(60, { x0: -400, x1: 400, z0: -600, z1: 100, avoid: (x, z) => Math.abs(x) < 160 && z > -340 }, 'palm');
    },
    actors: [
      { type: 'hostage', pos: [9, -172] },
      { type: 'enemy', pos: [5, -169], face: 0.4, static: true, tag: 'guard', act: 'smoke' },
      { type: 'enemy', path: [[13, -176], [19, -166], [13, -164]], speed: 1.0, wait: 3, tag: 'guard' },
      { type: 'enemy', pos: [-40, -227, 8.55], face: 0.2, static: true, act: 'binoc' },
      { type: 'civilian', path: [[-70, -150], [-30, -150]], speed: 1.2, wait: 4 },
    ],
  },
  {
    id: 'drones', name: 'Drone Saldırısı', theme: 'mountain', perch: 20, perchStyle: 'rock',
    time: 140, ammo: 16, wind: 0, seed: 51, droneLimit: 45,
    brief: 'AKREP, Selin\'in çalınan dronlarıyla dağdaki üssümüze saldırıyor! Hiçbiri sana 45 metreden fazla yaklaşmadan hepsini düşür. Hareket ettikleri için biraz önlerine nişan al.',
    tips: ['7 drone', 'Hızlı ve hareketli hedefler', 'Bol mermi'],
    objectives: [{ type: 'drones', text: 'Dronları düşür' }],
    build(w) {
      w.building(-40, -60, 16, 10, 4, '#6b7a5a');
      w.building(30, -70, 12, 10, 4, '#6b7a5a');
      w.box(0, 0, -100, 1, 18, 1, '#999');
      w.box(-6, 0, -110, 8, 1, 8, '#aaa');
      w.trees(260, { x0: -700, x1: 700, z0: -900, z1: 100, avoid: (x, z) => Math.abs(x) < 70 && z > -140 && z < 30 });
      w.rocks(80, { x0: -400, x1: 400, z0: -700, z1: -150 });
    },
    actors: [
      { type: 'drone', from: [-60, 60, -400], to: [-8, 24, -10], speed: 11, delay: 2 },
      { type: 'drone', from: [80, 70, -430], to: [10, 26, -10], speed: 12, delay: 9 },
      { type: 'drone', from: [-200, 50, -340], to: [-6, 24, -10], speed: 13, delay: 18 },
      { type: 'drone', from: [220, 80, -380], to: [8, 25, -10], speed: 13, delay: 24 },
      { type: 'drone', from: [0, 90, -480], to: [0, 26, -10], speed: 14, delay: 32, weaveAmp: 4 },
      { type: 'drone', from: [-120, 40, -420], to: [-5, 24, -10], speed: 15, delay: 40, weaveAmp: 5 },
      { type: 'drone', from: [140, 55, -460], to: [5, 24, -10], speed: 15, delay: 42, weaveAmp: 5 },
    ],
  },
  {
    id: 'convoy', name: 'Çölde Konvoy', theme: 'desert', perch: 10, perchStyle: 'rock',
    time: 100, ammo: 8, wind: -3, seed: 67,
    brief: 'Dronları yöneten zırhlı kamyon patlayıcılarla vadiden kaçıyor. Zırh mermiyi durdurur; yan taraftaki kırmızı yakıt tankını vur! Kontrol noktasındaki 2 nöbetçiyi de etkisiz bırak.',
    tips: ['Mesafe ~200 m', 'Rüzgâr 3 m/s sola', 'Hareketli araç'],
    objectives: [{ type: 'truck', text: 'Kamyonu durdur' }, { type: 'enemies', text: 'Nöbetçiler' }],
    build(w) {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(1000, 9), new THREE.MeshLambertMaterial({ color: '#8a7a5e' }));
      road.rotation.x = -Math.PI / 2; road.position.set(0, 0.05, -200); road.receiveShadow = true; w.root.add(road);
      w.box(52, 0, -206, 1, 3, 1, '#c33'); w.box(52, 2.6, -200, 0.3, 0.3, 10, '#eee');
      w.building(70, -214, 6, 5, 3, '#cbb38a');
      for (let i = 0; i < 6; i++) w.box(40 + i * 1.3, 0, -192, 1.2, 1, 0.8, '#9a8a6a');
      w.building(-120, -260, 20, 14, 6, '#c9a97f');
      w.rocks(90, { x0: -500, x1: 500, z0: -700, z1: -230 });
      w.rocks(30, { x0: -500, x1: 500, z0: -170, z1: -30 });
      w.trees(30, { x0: -500, x1: 500, z0: -700, z1: -260 }, 'palm');
    },
    actors: [
      { type: 'truck', path: [[-330, -199], [330, -199]], speed: 8, delay: 3 },
      { type: 'enemy', pos: [48, -196], face: -0.4, static: true, act: 'smoke' },
      { type: 'enemy', path: [[58, -195], [66, -195]], speed: 0.9, wait: 5 },
    ],
  },
  {
    id: 'bomb', name: 'Şehirde Bomba', theme: 'city', perch: 30, perchStyle: 'roof',
    time: 140, ammo: 12, wind: 4, seed: 89,
    brief: 'Son bölüm! AKREP şehrin ortasındaki bir çatıya bomba kurdu ve kendisi de orada. Korumaları ve kırmızı bereli AKREP\'i etkisiz bırak, bombanın tetik kutusunu vur. AKREP çelik yelek giyiyor! Rüzgâr sert.',
    tips: ['Mesafe 150–320 m', 'Sert rüzgâr 4 m/s', 'Süre dolarsa bomba patlar'],
    objectives: [{ type: 'enemies', text: 'Korumalar' }, { type: 'boss', text: 'AKREP' }, { type: 'bomb', text: 'Bombanın tetik kutusunu vur' }],
    build(w) {
      const blocks = [[-70, -110, 30, 24, 22], [60, -120, 26, 26, 26], [-80, -200, 30, 30, 34], [70, -210, 24, 24, 18], [-20, -300, 26, 22, 40], [30, -300, 22, 22, 18], [100, -310, 30, 30, 44], [-110, -320, 30, 30, 28], [0, -420, 40, 30, 60], [-130, -430, 30, 30, 50], [130, -440, 30, 30, 36]];
      blocks.forEach(([x, z, ww, d, h], i) => w.building(x, z, ww, d, h, CITY[i % CITY.length], i % 2 ? 'glass' : 'window'));
      // yollar
      for (const z of [-160, -255, -370]) { const r = new THREE.Mesh(new THREE.PlaneGeometry(600, 12), new THREE.MeshLambertMaterial({ color: '#3d3f44' })); r.rotation.x = -Math.PI / 2; r.position.set(0, 0.04, z); r.receiveShadow = true; w.root.add(r); }
      // çatı eşyaları
      w.box(36, 18, -294, 3, 2, 3, '#777');
      w.box(24, 18, -306, 2, 1.2, 4, '#666');
    },
    actors: [
      { type: 'bomb', pos: [30, -298, 18.55] },
      { type: 'enemy', path: [[22, -292, 18.55], [38, -292, 18.55]], speed: 1.0, wait: 4 },
      { type: 'enemy', pos: [26, -304, 18.55], face: 0.6, static: true, act: 'smoke' },
      { type: 'enemy', boss: true, pos: [34, -303, 18.55], face: 0.15, static: true, act: 'phone' },
      { type: 'enemy', path: [[-40, -253], [20, -253]], speed: 1.3, wait: 3 },
      { type: 'enemy', pos: [66, -205, 18.55], face: -0.3, static: true, act: 'binoc' },
      { type: 'civilian', path: [[-90, -160], [40, -160]], speed: 1.3, wait: 2 },
      { type: 'civilian', path: [[60, -258], [-10, -258]], speed: 1.1, wait: 5 },
      { type: 'civilian', path: [[-20, -368], [80, -368]], speed: 1.4, wait: 3 },
    ],
  },
];
