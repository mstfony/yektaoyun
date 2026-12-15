# Yekta Sniper: Akrep Operasyonu

Three.js ile yapılmış, 6 bölümlük hikâyeli 3D keskin nişancı oyunu. iOS sürümü Capacitor ile paketlenir.

## Çalıştırma

```bash
npm install
python3 -m http.server 5178 --directory www
```

Tarayıcıda http://localhost:5178 adresini aç.

## iOS

```bash
npx cap sync ios
open ios/App/App.xcodeproj
```

## Web (IIS)

```bash
bash deploy/web-paket.sh
```

Paket `deploy/out/yekta-sniper-web.zip` olarak oluşur.

## Klasörler

- `www/`: oyunun kendisi (js, css, modeller)
- `ios/`: iOS projesi
- `deploy/`: IIS ayarı ve paketleme betiği
- `arsiv/`: eski sürümler
