#!/bin/sh
# IIS'e kopyalanacak web paketini hazırlar: deploy/out/yekta-sniper (klasör) ve yekta-sniper-web.zip
set -e
cd "$(dirname "$0")/.."
OUT=deploy/out/yekta-sniper
rm -rf deploy/out && mkdir -p "$OUT"
cp -R www/. "$OUT/"
cp deploy/web.config "$OUT/web.config"
find "$OUT" -name ".DS_Store" -delete
(cd deploy/out && zip -qr yekta-sniper-web.zip yekta-sniper)
echo "Hazır: deploy/out/yekta-sniper  ve  deploy/out/yekta-sniper-web.zip"
