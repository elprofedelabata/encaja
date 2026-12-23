#!/usr/bin/env bash
# Prueba la API con un servidor y datos temporales. Uso: npm run test:api
set -u
cd "$(dirname "$0")/.."
TMP=$(mktemp -d); PORT=8099; U="http://127.0.0.1:$PORT/api/index.php"
ENCAJA_DATA="$TMP/data" php -S 127.0.0.1:$PORT -t public >"$TMP/log" 2>&1 & PID=$!
trap 'kill $PID; rm -rf "$TMP"' EXIT
sleep 1; bad=0
php -r '$i=imagecreatetruecolor(60,40);imagejpeg($i,$argv[1]);imagepng($i,$argv[2]);' "$TMP/a.jpg" "$TMP/a.png"
post() { local jar=$1 r=$2; shift 2; curl -s -X POST -w ' %{http_code}' -b "$TMP/$jar" -c "$TMP/$jar" -H 'X-Encaja: 1' "$@" "$U?r=$r"; }
get() { curl -s -w ' %{http_code}' -b "$TMP/$1" "$U?r=$2"; }
check() { if [[ "$2" == *"$3"* ]]; then echo "ok    $1"; else echo "FALLO $1: $2"; bad=1; fi; }

check 'pide configuración' "$(get a data)" needsSetup
CODE=$(grep -oP 'CODIGO: \K\w+' "$TMP/data/codigo-de-instalacion.php")
S=(-F name1=Ana -F username1=ana -F password1=clave-de-ana -F name2=Luis -F username2=luis -F password2=clave-de-luis)
check 'el código no se ve por web' "$(cd "$TMP/data" && php codigo-de-instalacion.php; echo fin)" fin
check 'código erróneo' "$(post a setup -F code=MAL "${S[@]}")" 403
check 'configura' "$(post a setup -F code=$CODE "${S[@]}")" 200
check 'no se configura dos veces' "$(post x setup -F code=$CODE "${S[@]}")" 401
check 'sin sesión no hay datos' "$(get x data)" 401
check 'sin cabecera se rechaza' "$(curl -s -w ' %{http_code}' -F username=ana -F password=clave-de-ana "$U?r=login")" 403
check 'clave errónea' "$(post a login -F username=ana -F password=nada)" 403
check 'entra Ana' "$(post a login -F username=ANA -F password=clave-de-ana)" '"Salón"'
check 'entra Luis' "$(post b login -F username=luis -F password=clave-de-luis)" 200
P=(-F "photo=@$TMP/a.jpg" -F "thumb=@$TMP/a.jpg")
check 'exige nombre o enlace' "$(post a item -F store=Rastro)" 400
check 'rechaza lo que no es JPEG' "$(post a item -F name=Mesa -F "photo=@$TMP/a.png" -F "thumb=@$TMP/a.png")" 400
check 'rechaza enlaces peligrosos' "$(post a item -F name=Mesa -F 'url=javascript:alert(1)' "${P[@]}")" 400
R=$(post a item -F name=Mesa -F price=32050 -F roomId=2 -F width=120.5 "${P[@]}")
check 'crea mueble' "$R" '"savedId":1'
check 'precio en céntimos' "$R" '"price":32050'
F=$(grep -oP '"photo":"\K\w+' <<<"$R")
check 'foto con sesión' "$(curl -s -o /dev/null -w '%{http_code} %{content_type}' -b "$TMP/b" "$U?r=photo&f=$F-t")" '200 image/jpeg'
check 'foto sin sesión' "$(get x "photo&f=$F")" 401
check 'no se sale de la carpeta' "$(get a 'photo&f=../../index')" 404
check 'vota Ana' "$(post a vote -F id=1 -F value=1)" '"votes":{"1":true}'
check 'vota Luis' "$(post b vote -F id=1 -F value=0)" '"votes":{"1":true,"2":false}'
check 'cambia el voto' "$(post b vote -F id=1 -F value=1)" '"votes":{"1":true,"2":true}'
check 'retira el voto' "$(post b vote -F id=1 -F value=)" '"votes":{"1":true}'
check 'voto no válido' "$(post b vote -F id=1 -F value=7)" 400
check 'no se descarta a mano' "$(post a status -F id=1 -F status=descartado)" 400
check 'estado no válido' "$(post a status -F id=1 -F status=roto)" 400
check 'comprado' "$(post a status -F id=1 -F status=comprado)" '"status":"comprado"'
check 'edita sin cambiar la foto' "$(post b item -F id=1 -F 'name=Mesa nueva' -F roomId=2)" "$F"
check 'borra habitación' "$(post a room-delete -F id=2)" '"roomId":null'
check 'cambia clave' "$(post b password -F current=clave-de-luis -F next=otra-clave-9)" 200
check 'elimina mueble' "$(post a item-delete -F id=1)" '"items":[]'
check 'borra sus fotos' "$(ls "$TMP/data/photos" | wc -l)" 0
check 'crea solo con enlace' "$(post a item -F url=https://ejemplo.es/mesa)" '"name":"","price":null'
check 'le añade la foto después' "$(post a item -F id=1 -F url=https://ejemplo.es/mesa "${P[@]}")" 200
check 'guarda esa foto' "$(ls "$TMP/data/photos" | wc -l)" 2
check 'cierra sesión' "$(post a logout)" 200
check 'sesión cerrada' "$(get a data)" 401
for _ in {1..10}; do post x login -F username=ana -F password=no >/dev/null; done
check 'frena intentos' "$(post x login -F username=ana -F password=clave-de-ana)" 429
grep -iE 'warning|fatal|deprecated|Encaja:' "$TMP/log" && bad=1
exit $bad
