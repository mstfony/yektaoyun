// Oyun verileri: kahramanlar, silahlar, düşmanlar, bölümler, boss'lar

const HEROES = [
  { id: 'yekta', name: 'Yekta', rank: 'Komutan', desc: 'Takımın lideri. Her işte iyi.',
    vest: '#4f7a2c', helmet: '#3b5e1f', skin: '#f1c27d', hp: 100, speed: 230, power: 1.0 },
  { id: 'simsek', name: 'Şimşek', rank: 'Hızlı Koşucu', desc: 'Rüzgar gibi koşar, kurşunlardan kaçar.',
    vest: '#d99a06', helmet: '#a87400', skin: '#e0ac69', hp: 80, speed: 300, power: 0.9 },
  { id: 'demir', name: 'Demir', rank: 'Zırhlı Asker', desc: 'Kocaman zırhı var, kolay kolay yorulmaz.',
    vest: '#56677a', helmet: '#3a4757', skin: '#c68642', hp: 160, speed: 190, power: 1.0 },
  { id: 'keskin', name: 'Keskin', rank: 'Nişancı', desc: 'Attığını vurur, mermileri çok güçlü.',
    vest: '#7d3c98', helmet: '#5b2c6f', skin: '#f1c27d', hp: 90, speed: 220, power: 1.45 },
];

// count: mermi sayısı, addCount: her seviyede eklenen mermi
const WEAPONS = {
  pistol:  { name: 'Tabanca',   rate: 0.26, speed: 720,  dmg: 10, spread: 0.06, jitter: 0.04, count: 1, addCount: 1,   ammo: Infinity, r: 5, color: '#ffe066', len: 20, gun: '#333' },
  smg:     { name: 'Makineli',  rate: 0.085, speed: 820, dmg: 7,  spread: 0.10, jitter: 0.12, count: 1, addCount: 0.5, ammo: 220, r: 4, color: '#ffd43b', len: 30, gun: '#2b2b2b' },
  shotgun: { name: 'Pompalı',   rate: 0.62, speed: 680,  dmg: 9,  spread: 0.55, jitter: 0.06, count: 6, addCount: 1,   ammo: 45, r: 4, color: '#ffb347', len: 32, gun: '#5a3b1e', life: 0.42 },
  rocket:  { name: 'Roketatar', rate: 0.75, speed: 470,  dmg: 28, spread: 0.18, jitter: 0.02, count: 1, addCount: 0.5, ammo: 22, r: 7, color: '#ff6b35', len: 36, gun: '#3d5229', explode: 95 },
  laser:   { name: 'Lazer',     rate: 0.14, speed: 1250, dmg: 12, spread: 0.10, jitter: 0.01, count: 1, addCount: 0.5, ammo: 130, r: 4, color: '#4dd2ff', len: 34, gun: '#1b4f72', pierce: true },
};
const DROP_WEAPONS = ['smg', 'shotgun', 'rocket', 'laser'];

const ENEMIES = {
  grunt:  { name: 'Robot Er',   hp: 30,  speed: 95,  r: 18, body: '#c0392b', dark: '#7b241c', score: 100, shoot: { rate: 1.9, speed: 290, dmg: 8, count: 1, spread: 0 }, range: 300 },
  runner: { name: 'Koşucu Bot', hp: 18,  speed: 200, r: 14, body: '#e67e22', dark: '#a04000', score: 120, melee: 12 },
  heavy:  { name: 'Ağır Bot',   hp: 130, speed: 55,  r: 26, body: '#6c7a89', dark: '#3d4752', score: 300, shoot: { rate: 2.3, speed: 260, dmg: 10, count: 3, spread: 0.4 }, range: 330 },
  turret: { name: 'Taret',      hp: 75,  speed: 0,   r: 20, body: '#34495e', dark: '#1c2833', score: 200, shoot: { rate: 1.3, speed: 330, dmg: 8, count: 1, spread: 0 }, range: 560 },
};

const BOSSES = {
  tank:   { name: 'Dev Tank',            hp: 900,  r: 56, speed: 60,  body: '#5d6e2e', dark: '#38441a', patterns: ['aimed', 'radial', 'aimed', 'spawn'] },
  spider: { name: 'Örümcek Robot',       hp: 1200, r: 50, speed: 115, body: '#2c2c54', dark: '#17172e', patterns: ['charge', 'radial', 'spawn', 'aimed'] },
  golem:  { name: 'Buz Golemi',          hp: 1500, r: 60, speed: 70,  body: '#7fb3d5', dark: '#3e6f91', patterns: ['spiral', 'aimed', 'charge', 'radial'] },
  heli:   { name: 'Saldırı Helikopteri', hp: 1700, r: 58, speed: 150, body: '#4a4f57', dark: '#23262b', patterns: ['strafe', 'spiral', 'spawn', 'aimed'], flying: true },
  vida:   { name: 'Dr. Vida Mega Robot', hp: 2100, r: 66, speed: 80,  body: '#6c3483', dark: '#3b1a49', patterns: ['spiral', 'aimed', 'spawn', 'charge', 'radial', 'strafe'] },
};

const LEVELS = [
  { name: 'Orman Üssü', boss: 'tank', maxAlive: 6,
    brief: 'Robotlar ormandaki eski üssü ele geçirmiş. Ağaçların arasından sessizce ilerle, köylüleri kurtar!',
    theme: { ground: '#86b552', ground2: '#7dab4a', block: '#6d4c41', blockTop: '#8d6e63', edge: '#2e4a1a', decor: 'forest' },
    waves: [{ grunt: 5 }, { grunt: 6, runner: 3 }, { grunt: 6, runner: 4, turret: 2 }] },
  { name: 'Çöl Kampı', boss: 'spider', maxAlive: 7,
    brief: 'Kumların altında dev bir örümcek robot saklanıyor. Kampı temizle ve onu ortaya çıkar!',
    theme: { ground: '#e9c77e', ground2: '#e2bd6d', block: '#b07a4f', blockTop: '#cf9a6a', edge: '#8a5a2b', decor: 'desert' },
    waves: [{ grunt: 6, runner: 4 }, { grunt: 6, runner: 5, heavy: 1 }, { grunt: 6, runner: 6, turret: 3, heavy: 1 }] },
  { name: 'Karlı Dağ', boss: 'golem', maxAlive: 7,
    brief: 'Dağın tepesindeki radar istasyonu robotların elinde. Soğuğa dikkat, buz golemi seni bekliyor!',
    theme: { ground: '#eef4f8', ground2: '#e2ebf2', block: '#8fb0c8', blockTop: '#c6dceb', edge: '#5d7e96', decor: 'snow' },
    waves: [{ grunt: 7, runner: 5 }, { grunt: 6, heavy: 2, turret: 2 }, { grunt: 8, runner: 6, heavy: 2 }] },
  { name: 'Robot Şehri', boss: 'heli', maxAlive: 8,
    brief: 'Şehrin sokakları robotlarla dolu. Binaların arkasına saklan, helikoptere dikkat et!',
    theme: { ground: '#a2a8ae', ground2: '#979ea5', block: '#5b6470', blockTop: '#7c8693', edge: '#3c434b', decor: 'city' },
    waves: [{ grunt: 8, runner: 6 }, { grunt: 8, heavy: 2, turret: 3 }, { grunt: 8, runner: 8, heavy: 3 }] },
  { name: 'Dr. Vida\'nın Kalesi', boss: 'vida', maxAlive: 8,
    brief: 'Son görev! Dr. Vida kalesinde dev robotuna bindi. Onu yen ve dünyayı kurtar!',
    theme: { ground: '#4d4262', ground2: '#463b5b', block: '#2b2240', blockTop: '#5d4d80', edge: '#1a1328', decor: 'castle' },
    waves: [{ grunt: 8, runner: 8, heavy: 2 }, { grunt: 10, turret: 4, heavy: 3 }, { grunt: 10, runner: 10, heavy: 4, turret: 2 }] },
];
