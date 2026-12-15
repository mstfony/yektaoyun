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
  {
    id: 'pool', name: 'Havuz Baskını', theme: 'pool', perch: 20, perchStyle: 'roof',
    time: 110, ammo: 8, wind: 0.8, seed: 107,
    brief: 'AKREP ekibinin üç silahlı adamı eski eğitim tesisindeki havuza girdi. Su altından tek tek çıkıyorlar. Havuzdan kaçmalarına izin verme!',
    tips: ['3 silahlı hedef', 'Hedefler havuzdan sırayla çıkıyor', 'Hafif rüzgâr'],
    objectives: [{ type: 'enemies', text: 'Havuzdan çıkanları etkisiz bırak' }],
    build(w) {
      // Tesisin beton terası ve derin havuzu.
      const deckMat = new THREE.MeshLambertMaterial({ color: '#b7b4a6' });
      const deckSlab = (x, z, width, depth) => {
        const deck = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), deckMat);
        deck.rotation.x = -Math.PI / 2;
        deck.position.set(x, 0.04, z);
        deck.receiveShadow = true;
        w.root.add(deck);
      };
      // Havuzun içini açık bırak; beton döşeme yalnızca çevresinde olsun.
      deckSlab(-36, -150, 28, 90);
      deckSlab(36, -150, 28, 90);
      deckSlab(0, -178.5, 44, 33);
      deckSlab(0, -121.5, 44, 33);
      w.box(0, -2.6, -150, 44, 0.7, 24, '#68777a');
      for (const x of [-22, 22]) w.box(x, -2.6, -150, 1, 3.7, 24, '#d4d0c2');
      for (const z of [-138, -162]) w.box(0, -2.6, z, 44, 3.7, 1, '#d4d0c2');
      const waterCanvas = document.createElement('canvas');
      waterCanvas.width = 512; waterCanvas.height = 256;
      const waterInk = waterCanvas.getContext('2d');
      const waterGradient = waterInk.createLinearGradient(0, 0, 512, 256);
      waterGradient.addColorStop(0, '#54d2dc');
      waterGradient.addColorStop(0.5, '#19a8c5');
      waterGradient.addColorStop(1, '#1684a9');
      waterInk.fillStyle = waterGradient;
      waterInk.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 90; i++) {
        const x = (i * 83) % 512, y = (i * 47) % 256;
        waterInk.beginPath();
        waterInk.ellipse(x, y, 8 + (i % 5) * 3, 1.5 + (i % 3), 0, 0, Math.PI * 2);
        waterInk.strokeStyle = i % 3 ? 'rgba(220,255,255,.20)' : 'rgba(5,87,125,.16)';
        waterInk.lineWidth = 1.5;
        waterInk.stroke();
      }
      const waterTexture = new THREE.CanvasTexture(waterCanvas);
      waterTexture.colorSpace = THREE.SRGBColorSpace;
      waterTexture.wrapS = waterTexture.wrapT = THREE.RepeatWrapping;
      waterTexture.repeat.set(1.5, 1);
      const water = new THREE.Mesh(
        new THREE.PlaneGeometry(42, 22),
        new THREE.MeshPhongMaterial({ map: waterTexture, color: '#eaffff', specular: '#d5ffff', shininess: 110, side: THREE.DoubleSide }),
      );
      water.rotation.x = -Math.PI / 2;
      water.position.set(0, 0.55, -150);
      water.renderOrder = 2;
      w.root.add(water);
      w.poolWater = water;
      // Havuz çevresindeki basit tesis ayrıntıları.
      for (const x of [-34, 34]) {
        w.box(x, 0, -150, 0.35, 2.5, 0.35, '#e5e0cf');
        w.box(x, 2.35, -150, 0.8, 0.12, 0.8, '#f2d38a');
      }
      w.trees(32, { x0: -260, x1: 260, z0: -500, z1: -40, avoid: (x, z) => Math.abs(x) < 80 && z > -205 && z < -95 }, 'palm');
    },
    actors: [
      { type: 'enemy', pos: [-12, -151, -0.35], face: 0, static: true, emerge: { delay: 1.2, duration: 2.0, depth: 2.5 } },
      { type: 'enemy', pos: [0, -150, -0.35], face: 0, static: true, emerge: { delay: 4.2, duration: 2.0, depth: 2.5 } },
      { type: 'enemy', pos: [12, -149, -0.35], face: 0, static: true, emerge: { delay: 7.2, duration: 2.0, depth: 2.5 } },
    ],
  },
  {
    id: 'relay', name: 'Karanlık Frekans', theme: 'night', perch: 26, perchStyle: 'roof',
    time: 130, ammo: 10, wind: -1.6, seed: 131,
    brief: 'Havuz ekibinin telsizinden dağdaki gizli rölenin koordinatları çıktı. Komutan orada yedek saldırı sinyalini hazırlıyor. Röleyi sustur, komutanı durdur ve korumaları etkisiz bırak!',
    tips: ['2 muhafız ve 1 zırhlı komutan', 'Verici düzeneğini vur', 'Gece görüşü: dürbünü kullan'],
    objectives: [
      { type: 'enemies', text: 'Muhafızları etkisiz bırak' },
      { type: 'boss', text: 'Komutanı durdur' },
      { type: 'bomb', text: 'Verici düzeneğini sustur' },
    ],
    build(w) {
      // Kayalık dağ üssü ve röle binası.
      w.rocks(70, { x0: -420, x1: 420, z0: -680, z1: -360 });
      w.rocks(26, { x0: -430, x1: -190, z0: -330, z1: -110 });
      w.rocks(26, { x0: 190, x1: 430, z0: -330, z1: -110 });
      w.building(45, -214, 26, 20, 8, '#4b5358', 'window');
      w.building(-55, -178, 22, 18, 10, '#53575a', 'glass');
      w.building(110, -285, 28, 22, 12, '#454b51', 'window');
      // Çatı üstündeki yüksek verici direği ve yönlü anten.
      w.box(72, 0, -210, 1.2, 38, 1.2, '#656d70');
      w.box(72, 25, -210, 14, 0.35, 0.35, '#838b8c');
      w.box(72, 12, -210, 8, 0.3, 0.3, '#838b8c');
      for (const x of [67, 77]) w.box(x, 0, -210, 0.45, 29, 0.45, '#565d61');
      const dish = new THREE.Mesh(new THREE.CircleGeometry(3.2, 28), new THREE.MeshLambertMaterial({ color: '#b9c1bd', side: THREE.DoubleSide }));
      dish.position.set(71, 20, -208.8);
      dish.rotation.y = -0.2;
      w.root.add(dish);
      // Çevre güvenlik duvarları ve giriş yolu.
      for (const x of [-5, 95]) w.wall(x, -214, 1, 2.2, Math.PI / 2, '#70787a');
      w.wall(45, -252, 100, 2.2, 0, '#70787a');
      const road = new THREE.Mesh(new THREE.PlaneGeometry(180, 10), new THREE.MeshLambertMaterial({ color: '#292f35' }));
      road.rotation.x = -Math.PI / 2;
      road.position.set(20, 0.05, -185);
      road.receiveShadow = true;
      w.root.add(road);
      // Sıcak güvenlik ışığı, uzaktan seçilen kırmızı verici lambaları.
      const lamp = new THREE.PointLight('#ffc783', 520, 210, 2);
      lamp.position.set(45, 18, -208);
      w.root.add(lamp);
      const beaconMat = new THREE.MeshBasicMaterial({ color: '#ff3428' });
      for (const y of [27, 36]) {
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), beaconMat);
        beacon.position.set(72, y, -210);
        w.root.add(beacon);
      }
      w.trees(55, { x0: -420, x1: 420, z0: -700, z1: -45, avoid: (x, z) => Math.abs(x - 45) < 115 && z > -275 && z < -135 }, 'pine');
    },
    actors: [
      { type: 'bomb', pos: [43, -211, 8.55] },
      { type: 'enemy', boss: true, pos: [49, -211, 8.55], face: 0.2, static: true, act: 'phone' },
      { type: 'enemy', pos: [22, -198], face: 0.1, static: true, act: 'binoc' },
      { type: 'enemy', path: [[61, -205], [76, -205]], speed: 1.1, wait: 2.5 },
    ],
  },
  {
    id: 'canyon', name: 'Kanyon Geçidi', theme: 'desert', perch: 12, perchStyle: 'rock',
    time: 105, ammo: 9, wind: 2.2, seed: 149,
    brief: 'AKREP’in kaçak silah kamyonu kanyon yolundan geçiyor. Kırmızı yakıt tankını vur ve yolu koruyan üç adamı etkisiz bırak.',
    tips: ['3 nöbetçi ve hareketli kamyon', 'Kamyonun kırmızı tankını vur', 'Rüzgâr sağa esiyor'],
    objectives: [{ type: 'truck', text: 'Silah kamyonunu durdur' }, { type: 'enemies', text: 'Nöbetçileri etkisiz bırak' }],
    build(w) {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(900, 12), new THREE.MeshLambertMaterial({ color: '#786447' }));
      road.rotation.x = -Math.PI / 2; road.position.set(0, 0.05, -205); road.receiveShadow = true; w.root.add(road);
      w.rocks(100, { x0: -380, x1: 380, z0: -440, z1: -255 });
      w.rocks(60, { x0: -420, x1: 420, z0: -150, z1: -25 });
      w.building(-72, -228, 18, 14, 7, '#91734e');
      w.building(86, -177, 20, 16, 8, '#a18155');
      for (const x of [-20, 20]) w.box(x, 0, -213, 1.2, 4, 1.2, '#d3b56e');
      w.trees(20, { x0: -430, x1: 430, z0: -600, z1: -260 }, 'palm');
    },
    actors: [
      { type: 'truck', path: [[-300, -205], [300, -205]], speed: 7.5, delay: 2 },
      { type: 'enemy', pos: [-22, -190], face: 0.2, static: true, act: 'binoc' },
      { type: 'enemy', path: [[32, -220], [68, -220]], speed: 1.1, wait: 2 },
      { type: 'enemy', pos: [105, -166], face: -0.3, static: true, act: 'smoke' },
    ],
  },
  {
    id: 'radar', name: 'Sessiz Radar', theme: 'night', perch: 24, perchStyle: 'rock',
    time: 115, ammo: 9, wind: -1.1, seed: 163,
    brief: 'Dağdaki radar istasyonu yeni dronlara koordinat gönderiyor. Verici kutusunu sustur ve istasyondaki üç nöbetçiyi indir.',
    tips: ['3 nöbetçi', 'Verici kutusu çatıda', 'Dürbünde gece görüşü kullan'],
    objectives: [{ type: 'enemies', text: 'Radar nöbetçilerini etkisiz bırak' }, { type: 'bomb', text: 'Radar vericisini sustur' }],
    build(w) {
      w.rocks(65, { x0: -350, x1: 350, z0: -520, z1: -300 });
      w.building(28, -212, 38, 28, 12, '#424b51', 'window');
      w.building(-74, -190, 25, 20, 9, '#535b5c');
      w.box(58, 0, -213, 1.5, 34, 1.5, '#677276');
      w.box(58, 24, -213, 15, 0.5, 0.5, '#a3abad');
      w.box(58, 15, -213, 10, 0.4, 0.4, '#929b9e');
      for (const x of [53, 63]) w.box(x, 0, -213, 0.45, 27, 0.45, '#555e61');
      const glow = new THREE.PointLight('#ffb66b', 420, 180, 2); glow.position.set(30, 18, -210); w.root.add(glow);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.65, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff3428' }));
      beacon.position.set(58, 31, -213); w.root.add(beacon);
      w.trees(42, { x0: -400, x1: 400, z0: -600, z1: -70, avoid: (x, z) => Math.abs(x - 28) < 110 && z > -280 && z < -140 }, 'pine');
    },
    actors: [
      { type: 'bomb', pos: [30, -211, 12.55] },
      { type: 'enemy', pos: [18, -196], face: 0, static: true, act: 'binoc' },
      { type: 'enemy', path: [[62, -197], [87, -197]], speed: 1.15, wait: 2 },
      { type: 'enemy', pos: [-55, -177], face: 0.4, static: true, act: 'smoke' },
    ],
  },
  {
    id: 'lighthouse', name: 'Fenerde Pusu', theme: 'port', perch: 22, perchStyle: 'roof',
    time: 105, ammo: 8, wind: 2.8, seed: 179,
    brief: 'AKREP’in ekibi kıyı fenerini gözetleme noktasına çevirdi. Fenerin tepesindeki sinyal bombasını ve üç silahlı adamı etkisiz hale getir.',
    tips: ['3 silahlı hedef', 'Bombayı fenerin tepesinde ara', 'Kıyı rüzgârı güçlü'],
    objectives: [{ type: 'enemies', text: 'Pusudaki adamları etkisiz bırak' }, { type: 'bomb', text: 'Sinyal bombasını durdur' }],
    build(w) {
      w.building(42, -220, 18, 18, 28, '#d8d0ba', 'window');
      w.box(42, 28, -220, 20, 1, 20, '#6c6256');
      w.box(42, 29, -220, 12, 7, 12, '#e7d6a5');
      w.box(42, 34, -220, 15, 0.8, 15, '#514e49');
      w.building(-48, -178, 28, 20, 9, '#858782');
      w.building(105, -286, 32, 24, 12, '#777d7e', 'glass');
      for (const z of [-170, -250]) {
        const pier = new THREE.Mesh(new THREE.PlaneGeometry(90, 8), new THREE.MeshLambertMaterial({ color: '#77766e' }));
        pier.rotation.x = -Math.PI / 2; pier.position.set(0, 0.05, z); pier.receiveShadow = true; w.root.add(pier);
      }
      w.box(-110, 0, -210, 3, 8, 3, '#826c4e');
      w.trees(30, { x0: -400, x1: 400, z0: -600, z1: -60 }, 'round');
    },
    actors: [
      { type: 'bomb', pos: [42, -211.5, 29] },
      { type: 'enemy', path: [[8, -194], [30, -194]], speed: 0.9, wait: 3 },
      { type: 'enemy', pos: [75, -205], face: -0.2, static: true, act: 'binoc' },
      { type: 'enemy', pos: [-34, -166], face: 0.3, static: true, act: 'smoke' },
    ],
  },
  {
    id: 'snowdrone', name: 'Buz Hattı', theme: 'mountain', perch: 20, perchStyle: 'rock',
    time: 125, ammo: 12, wind: -2.4, seed: 193, droneLimit: 55,
    brief: 'Kar fırtınasında ilerleyen keşif dronları dağ üssünün konumunu arıyor. Beşini de yaklaşmadan düşür; hedefler zikzak çiziyor.',
    tips: ['5 hareketli drone', 'Rüzgâr sola esiyor', 'Hedeflerin biraz önüne nişan al'],
    objectives: [{ type: 'drones', text: 'Keşif dronlarını düşür' }],
    build(w) {
      w.rocks(95, { x0: -420, x1: 420, z0: -680, z1: -160 });
      w.building(-45, -110, 22, 16, 7, '#66716d');
      w.building(52, -130, 18, 14, 6, '#747c7a');
      w.box(0, 0, -152, 1, 24, 1, '#929b9e');
      w.box(-7, 0, -160, 10, 1, 10, '#bcc4c6');
      w.trees(190, { x0: -600, x1: 600, z0: -850, z1: 40, avoid: (x, z) => Math.abs(x) < 85 && z > -210 && z < 30 }, 'pine');
    },
    actors: [
      { type: 'drone', from: [-100, 62, -360], to: [-8, 22, -12], speed: 11, delay: 2, weaveAmp: 5 },
      { type: 'drone', from: [120, 76, -420], to: [8, 24, -12], speed: 12, delay: 12, weaveAmp: 6 },
      { type: 'drone', from: [-220, 48, -330], to: [-5, 20, -12], speed: 13, delay: 23, weaveAmp: 4 },
      { type: 'drone', from: [240, 70, -390], to: [7, 25, -12], speed: 14, delay: 34, weaveAmp: 7 },
      { type: 'drone', from: [0, 90, -470], to: [0, 28, -12], speed: 15, delay: 45, weaveAmp: 6 },
    ],
  },
  {
    id: 'finale', name: 'Son Sinyal', theme: 'city', perch: 30, perchStyle: 'roof',
    time: 120, ammo: 10, wind: 1.7, seed: 211,
    brief: 'AKREP’in yardımcısı şehir çatısındaki son vericiden kaçış ekibine sinyal yolluyor. Üç korumayı, zırhlı komutanı ve verici kutusunu etkisiz bırak.',
    tips: ['3 koruma ve 1 zırhlı komutan', 'Komutanın başına nişan al', 'Verici kırmızı ışıkların yanında'],
    objectives: [{ type: 'enemies', text: 'Korumaları etkisiz bırak' }, { type: 'boss', text: 'Zırhlı komutanı durdur' }, { type: 'bomb', text: 'Son sinyali kes' }],
    build(w) {
      const blocks = [[-70, -115, 30, 24, 22], [55, -125, 28, 24, 26], [-78, -208, 28, 28, 30], [72, -218, 28, 24, 22], [-20, -292, 34, 26, 36], [70, -310, 32, 28, 44], [-110, -320, 28, 28, 32], [0, -405, 38, 30, 50]];
      blocks.forEach(([x, z, ww, d, h], i) => w.building(x, z, ww, d, h, CITY[i % CITY.length], i % 2 ? 'glass' : 'window'));
      // hedeflerin durduğu çatı
      w.building(32, -299, 43, 22, 18, '#7d7468', 'window');
      for (const z of [-165, -258, -355]) {
        const road = new THREE.Mesh(new THREE.PlaneGeometry(600, 12), new THREE.MeshLambertMaterial({ color: '#383b40' }));
        road.rotation.x = -Math.PI / 2; road.position.set(0, 0.04, z); road.receiveShadow = true; w.root.add(road);
      }
      w.box(33, 18, -306, 2, 2, 2, '#6b7073');
      w.box(42, 0, -302, 1, 32, 1, '#555e62');
      w.box(42, 22, -302, 16, 0.45, 0.45, '#9ba3a4');
      const lamp = new THREE.PointLight('#ffad68', 520, 180, 2); lamp.position.set(34, 19, -300); w.root.add(lamp);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.65, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff3328' }));
      beacon.position.set(42, 29, -302); w.root.add(beacon);
    },
    actors: [
      { type: 'bomb', pos: [30, -300, 18.55] },
      { type: 'enemy', boss: true, pos: [38, -302, 18.55], face: 0.2, static: true, act: 'phone' },
      { type: 'enemy', path: [[14, -291, 18.55], [27, -291, 18.55]], speed: 0.9, wait: 2 },
      { type: 'enemy', pos: [52, -306, 18.55], face: -0.2, static: true, act: 'smoke' },
      { type: 'enemy', path: [[-62, -262], [-24, -262]], speed: 1.1, wait: 2.5 },
    ],
  },
  {
    id: 'railway', name: 'Gece Treni', theme: 'port', perch: 18, perchStyle: 'roof',
    time: 100, ammo: 9, wind: -1.8, seed: 227,
    brief: 'AKREP’in silah kasaları yük trenine aktarılıyor. Ray kenarındaki üç nöbetçiyi etkisiz bırak ve kaçış sinyalini kes.',
    tips: ['3 nöbetçi', 'Sinyal kutusu yük vagonunun yanında', 'Hareketli hedefleri takip et'],
    objectives: [{ type: 'enemies', text: 'Nöbetçileri etkisiz bırak' }, { type: 'bomb', text: 'Kaçış sinyalini kes' }],
    build(w) {
      for (const x of [-8, 8]) w.box(x, 0, -215, 0.45, 0.35, 600, '#47494a');
      for (let z = -500; z < 80; z += 12) w.box(0, 0, z, 18, 0.25, 0.6, '#655b4c');
      for (const [x, z, color] of [[-12, -190, '#386b78'], [12, -235, '#8b4938'], [-12, -280, '#566d4d']]) w.container(x, z, 0, color);
      w.building(-55, -205, 30, 22, 10, '#797d7b', 'window');
      w.building(62, -275, 34, 24, 13, '#777c7d', 'glass');
      w.box(3, 0, -180, 1, 8, 1, '#b84832');
      w.box(3, 7, -180, 8, 0.5, 0.5, '#e0d7bd');
      w.trees(35, { x0: -350, x1: 350, z0: -600, z1: -50, avoid: (x, z) => Math.abs(x) < 45 && z < -150 && z > -320 }, 'round');
    },
    actors: [
      { type: 'bomb', pos: [12, -231.5] },
      { type: 'enemy', path: [[-34, -185], [30, -185]], speed: 1.2, wait: 2 },
      { type: 'enemy', pos: [37, -248], face: 0.3, static: true, act: 'binoc' },
      { type: 'enemy', pos: [-48, -265], face: -0.2, static: true, act: 'smoke' },
    ],
  },
  {
    id: 'hangar', name: 'Son Hangar', theme: 'mountain', perch: 24, perchStyle: 'rock',
    time: 115, ammo: 10, wind: 1.3, seed: 239,
    brief: 'AKREP’in kalan adamları dağ hangarında son drone grubunu hazırlıyor. Üç korumayı ve zırhlı komutanı etkisiz bırak, dronları taşıyan aracı durdur.',
    tips: ['3 koruma ve 1 zırhlı komutan', 'Aracın kırmızı yakıt tankını vur', 'Komutanın başını hedefle'],
    objectives: [{ type: 'enemies', text: 'Hangar korumalarını etkisiz bırak' }, { type: 'boss', text: 'Komutanı durdur' }, { type: 'truck', text: 'Drone aracını durdur' }],
    build(w) {
      w.rocks(75, { x0: -420, x1: 420, z0: -520, z1: -260 });
      w.building(28, -232, 54, 34, 18, '#59615f', 'window');
      w.building(-82, -242, 24, 20, 10, '#68716c');
      w.box(28, 18, -249, 56, 1, 2, '#42494a');
      for (const x of [4, 52]) w.box(x, 0, -248, 1, 18, 1, '#555e5d');
      w.box(28, 18, -248, 48, 0.45, 0.45, '#a6b0ae');
      for (const x of [-12, 68]) {
        const lamp = new THREE.PointLight('#ffc878', 300, 100, 2); lamp.position.set(x, 13, -210); w.root.add(lamp);
      }
      w.trees(60, { x0: -420, x1: 420, z0: -650, z1: -50, avoid: (x, z) => Math.abs(z + 205) < 9 || (Math.abs(x - 28) < 110 && z > -275 && z < -150) }, 'pine');
    },
    actors: [
      { type: 'truck', path: [[-280, -205], [280, -205]], speed: 6.5, delay: 4 },
      { type: 'enemy', boss: true, pos: [35, -226, 18.55], face: 0.2, static: true, act: 'phone' },
      { type: 'enemy', pos: [3, -196], face: 0, static: true, act: 'binoc' },
      { type: 'enemy', path: [[48, -194], [78, -194]], speed: 1.0, wait: 2.5 },
      { type: 'enemy', pos: [-65, -222], face: -0.2, static: true, act: 'smoke' },
    ],
  },
  {
    id: 'jungle', name: 'Orman Hattı', theme: 'town', perch: 18, perchStyle: 'rock',
    time: 110, ammo: 9, wind: 1.5, seed: 251,
    brief: 'AKREP’in haberleşme ekibi orman içindeki eski istasyonda saklanıyor. Üç adamı etkisiz bırak ve yardım çağrısı yapan vericiyi sustur.',
    tips: ['3 silahlı hedef', 'Verici kulübenin yanında', 'Ağaçların arasından görüş ara'],
    objectives: [{ type: 'enemies', text: 'Ekibi etkisiz bırak' }, { type: 'bomb', text: 'Vericiyi sustur' }],
    build(w) {
      w.building(24, -205, 30, 24, 9, '#706450');
      w.building(-78, -260, 22, 18, 7, '#756a56');
      w.box(45, 0, -205, 1, 28, 1, '#555e5a');
      w.box(45, 20, -205, 12, 0.45, 0.45, '#aab0a8');
      w.box(45, 12, -205, 8, 0.35, 0.35, '#9ba39b');
      w.trees(180, { x0: -330, x1: 330, z0: -570, z1: -45, avoid: (x, z) => Math.abs(x - 24) < 85 && z > -250 && z < -150 }, 'pine');
      w.rocks(25, { x0: -300, x1: 300, z0: -480, z1: -300 });
    },
    actors: [
      { type: 'bomb', pos: [28, -204, 9.55] },
      { type: 'enemy', pos: [5, -184], face: 0.2, static: true, act: 'binoc' },
      { type: 'enemy', path: [[40, -190], [70, -190]], speed: 1, wait: 2.5 },
      { type: 'enemy', pos: [-58, -246], face: 0.4, static: true, act: 'smoke' },
    ],
  },
  {
    id: 'dam', name: 'Baraj Savunması', theme: 'mountain', perch: 22, perchStyle: 'rock',
    time: 120, ammo: 12, wind: -2, seed: 263, droneLimit: 50,
    brief: 'Dört saldırı dronu barajın kontrol merkezine yaklaşıyor. Herhangi biri hedefe ulaşmadan hepsini düşür.',
    tips: ['4 hareketli drone', 'Rüzgâr sola itiyor', 'Dronlar alçalarak yaklaşıyor'],
    objectives: [{ type: 'drones', text: 'Saldırı dronlarını düşür' }],
    build(w) {
      w.box(0, 0, -240, 180, 12, 18, '#737d80');
      for (const x of [-65, -30, 30, 65]) w.box(x, 8, -228, 2, 18, 2, '#596267');
      w.building(-38, -175, 28, 20, 12, '#596b71', 'window');
      w.building(48, -180, 22, 18, 9, '#69777a');
      w.box(0, 0, -205, 1, 25, 1, '#929b9e');
      w.trees(75, { x0: -400, x1: 400, z0: -600, z1: -45, avoid: (x, z) => Math.abs(x) < 110 && z > -280 && z < -140 }, 'pine');
      w.rocks(35, { x0: -400, x1: 400, z0: -520, z1: -300 });
    },
    actors: [
      { type: 'drone', from: [-110, 58, -390], to: [-8, 22, -12], speed: 11, delay: 2, weaveAmp: 4 },
      { type: 'drone', from: [140, 70, -420], to: [8, 25, -12], speed: 12, delay: 13, weaveAmp: 6 },
      { type: 'drone', from: [-230, 48, -350], to: [-5, 20, -12], speed: 13, delay: 26, weaveAmp: 5 },
      { type: 'drone', from: [220, 80, -450], to: [5, 26, -12], speed: 14, delay: 38, weaveAmp: 7 },
    ],
  },
  {
    id: 'refinery', name: 'Alev Hattı', theme: 'desert', perch: 16, perchStyle: 'rock',
    time: 105, ammo: 9, wind: 2.6, seed: 277,
    brief: 'AKREP’in yakıt kamyonu rafineriden kaçıyor. Kırmızı tankını vur, çevredeki üç korumayı da etkisiz hale getir.',
    tips: ['Hareketli kamyon ve 3 koruma', 'Kırmızı yakıt tankı zayıf nokta', 'Rüzgâr kuvvetli'],
    objectives: [{ type: 'truck', text: 'Yakıt kamyonunu durdur' }, { type: 'enemies', text: 'Korumaları etkisiz bırak' }],
    build(w) {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(850, 10), new THREE.MeshLambertMaterial({ color: '#806c4c' }));
      road.rotation.x = -Math.PI / 2; road.position.set(0, 0.05, -210); road.receiveShadow = true; w.root.add(road);
      w.building(-58, -230, 28, 24, 14, '#8b795d');
      w.building(82, -188, 34, 26, 16, '#77684e');
      for (const [x, z, h] of [[-18, -250, 24], [18, -245, 18], [50, -255, 28]]) {
        w.box(x, 0, z, 5, h, 5, '#746448');
        w.box(x, h, z, 6, 0.6, 6, '#9a7c4d');
      }
      w.rocks(60, { x0: -430, x1: 430, z0: -520, z1: -300 });
      w.trees(25, { x0: -450, x1: 450, z0: -650, z1: -270 }, 'palm');
    },
    actors: [
      { type: 'truck', path: [[-320, -210], [320, -210]], speed: 8, delay: 2 },
      { type: 'enemy', pos: [-25, -186], face: 0.2, static: true, act: 'smoke' },
      { type: 'enemy', path: [[42, -232], [78, -232]], speed: 1.2, wait: 2 },
      { type: 'enemy', pos: [110, -169], face: -0.3, static: true, act: 'binoc' },
    ],
  },
  {
    id: 'oldtown', name: 'Eski Şehir', theme: 'city', perch: 28, perchStyle: 'roof',
    time: 115, ammo: 10, wind: -1.4, seed: 281,
    brief: 'AKREP’in saha komutanı eski şehirdeki dar sokaklardan kaçmaya çalışıyor. Üç adamını, zırhlı komutanı ve çatıdaki sinyal kutusunu hedef al.',
    tips: ['3 koruma ve zırhlı komutan', 'Komutanın başını hedefle', 'Sinyal kutusu çatı kenarında'],
    objectives: [{ type: 'enemies', text: 'Korumaları etkisiz bırak' }, { type: 'boss', text: 'Komutanı durdur' }, { type: 'bomb', text: 'Sinyali kes' }],
    build(w) {
      const blocks = [[-65, -120, 28, 24, 20], [60, -130, 30, 24, 25], [-78, -210, 30, 28, 30], [72, -220, 26, 24, 22], [-20, -300, 34, 26, 38], [88, -310, 30, 26, 34], [-108, -330, 28, 28, 32]];
      blocks.forEach(([x, z, ww, d, h], i) => w.building(x, z, ww, d, h, CITY[i % CITY.length], i % 2 ? 'glass' : 'window'));
      // hedeflerin durduğu çatı
      w.building(35, -299, 48, 24, 18, '#8a7a66', 'window');
      for (const z of [-165, -255, -350]) {
        const road = new THREE.Mesh(new THREE.PlaneGeometry(520, 12), new THREE.MeshLambertMaterial({ color: '#393b40' }));
        road.rotation.x = -Math.PI / 2; road.position.set(0, 0.04, z); road.receiveShadow = true; w.root.add(road);
      }
      w.box(40, 0, -300, 1, 32, 1, '#565f62');
      w.box(40, 22, -300, 16, 0.5, 0.5, '#9ca5a5');
      const lamp = new THREE.PointLight('#ffa967', 430, 160, 2); lamp.position.set(32, 18, -298); w.root.add(lamp);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff3328' })); beacon.position.set(40, 29, -300); w.root.add(beacon);
    },
    actors: [
      { type: 'bomb', pos: [30, -300, 18.55] },
      { type: 'enemy', boss: true, pos: [45, -302, 18.55], face: 0.2, static: true, act: 'phone' },
      { type: 'enemy', path: [[14, -291, 18.55], [25, -291, 18.55]], speed: 1, wait: 2 },
      { type: 'enemy', pos: [56, -307, 18.55], face: -0.2, static: true, act: 'binoc' },
      { type: 'enemy', path: [[-58, -260], [-22, -260]], speed: 1.1, wait: 2.5 },
    ],
  },
  {
    id: 'harborfinal', name: 'Son Liman', theme: 'port', perch: 24, perchStyle: 'roof',
    time: 120, ammo: 10, wind: 2, seed: 293,
    brief: 'AKREP’in son silah gemisi limandan ayrılmak üzere. Sinyal bombasını devre dışı bırak, üç korumayı ve gemideki komutanı durdur.',
    tips: ['3 koruma ve zırhlı komutan', 'Sinyal kutusu gemi güvertesinde', 'Komutan iki gövde atışı ister'],
    objectives: [{ type: 'enemies', text: 'Korumaları etkisiz bırak' }, { type: 'boss', text: 'Gemi komutanını durdur' }, { type: 'bomb', text: 'Kaçış sinyalini kes' }],
    build(w) {
      w.building(-90, -210, 36, 28, 12, '#858985', 'window');
      w.building(120, -285, 42, 30, 16, '#777d7c', 'glass');
      w.box(24, 0, -240, 110, 3, 26, '#464b4d');
      w.box(24, 3, -240, 76, 6, 17, '#596266');
      w.box(12, 9, -240, 18, 6, 12, '#747a78');
      w.box(64, 0, -240, 1.2, 24, 1.2, '#555d60');
      w.box(64, 18, -240, 12, 0.45, 0.45, '#a6adac');
      const deck = new THREE.Mesh(new THREE.PlaneGeometry(100, 8), new THREE.MeshLambertMaterial({ color: '#77766f' }));
      deck.rotation.x = -Math.PI / 2; deck.position.set(-15, 0.04, -180); deck.receiveShadow = true; w.root.add(deck);
      w.trees(40, { x0: -420, x1: 420, z0: -650, z1: -70 }, 'round');
    },
    actors: [
      { type: 'bomb', pos: [50, -236, 9] },
      { type: 'enemy', boss: true, pos: [34, -236, 9], face: 0.2, static: true, act: 'phone' },
      { type: 'enemy', path: [[-5, -229.2, 3], [18, -229.2, 3]], speed: 1, wait: 2.5 },
      { type: 'enemy', pos: [60, -229.2, 3], face: -0.2, static: true, act: 'binoc' },
      { type: 'enemy', pos: [-42, -175], face: 0.3, static: true, act: 'smoke' },
    ],
  },
];
