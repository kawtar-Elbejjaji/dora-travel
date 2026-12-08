#!/usr/bin/env bash
# Test de fumée HTTP de bout en bout (serveur déjà lancé, base seedée). Usage : BASE=http://localhost:3000 scripts/smoke.sh
BASE=${BASE:-http://localhost:3000}; PW='DemoDora#2026'; fail=0
ok() { if [ "$2" = "$3" ]; then echo "  ✓ $1"; else echo "  ✗ $1 (attendu $3, obtenu $2)"; fail=1; fi; }
J='Content-Type: application/json'; T=$(mktemp); P=$(mktemp)
code() { curl -s -o /dev/null -w '%{http_code}' "$@"; }
echo "Connexion"
ok "voyageur" "$(code -c $T -H "$J" -d "{\"email\":\"voyageur@demo.dora.test\",\"password\":\"$PW\"}" $BASE/api/v1/auth/login)" 200
ok "partenaire1" "$(code -c $P -H "$J" -d "{\"email\":\"partenaire1@demo.dora.test\",\"password\":\"$PW\"}" $BASE/api/v1/auth/login)" 200
ok "mauvais mot de passe" "$(code -H "$J" -d '{"email":"voyageur@demo.dora.test","password":"xxxxxxxxxxx"}' $BASE/api/v1/auth/login)" 401
EXP=$(curl -s "$BASE/api/v1/experiences?category=surf" | python3 -c 'import sys,json;print(json.load(sys.stdin)["items"][0]["id"])')
SLOT=$(curl -s "$BASE/api/v1/experiences/$EXP/slots" | python3 -c 'import sys,json;print(json.load(sys.stdin)["slots"][4]["startsAt"])')
KEY="smoke-$(date +%s%N)"
BODY="{\"experienceId\":\"$EXP\",\"startsAt\":\"$SLOT\",\"participants\":2}"
echo "Demande de réservation"
ok "sans Idempotency-Key refusé" "$(code -b $T -H "$J" -d "$BODY" $BASE/api/v1/bookings)" 422
ok "non connecté refusé" "$(code -H "$J" -H "Idempotency-Key: $KEY" -d "$BODY" $BASE/api/v1/bookings)" 401
ok "origine étrangère refusée (CSRF)" "$(code -b $T -H "$J" -H 'Origin: https://evil.example' -H "Idempotency-Key: $KEY" -d "$BODY" $BASE/api/v1/bookings)" 403
R1=$(curl -s -w '\n%{http_code}' -b $T -H "$J" -H "Idempotency-Key: $KEY" -d "$BODY" $BASE/api/v1/bookings)
ok "création → 201" "$(echo "$R1" | tail -1)" 201
BID=$(echo "$R1" | head -1 | python3 -c 'import sys,json;print(json.load(sys.stdin)["booking"]["id"])')
echo "$R1" | head -1 | python3 -c 'import sys,json;b=json.load(sys.stdin)["booking"];print("    statut:",b["status"],"| réf:",b["reference"])'
R2=$(curl -s -w '\n%{http_code}' -b $T -H "$J" -H "Idempotency-Key: $KEY" -d "$BODY" $BASE/api/v1/bookings)
ok "rejeu même clé → 200 (pas de doublon)" "$(echo "$R2" | tail -1)" 200
echo "Autorisation par objet"
ok "voyageur ne peut pas accepter" "$(code -b $T -H "$J" -d '{}' $BASE/api/v1/partner/bookings/$BID/accept)" 403
ok "partenaire2 ne voit pas la demande (404)" "$(code -b $P -c $P -H "$J" -d "{\"email\":\"partenaire2@demo.dora.test\",\"password\":\"$PW\"}" $BASE/api/v1/auth/login >/dev/null; code -b $P -H "$J" -d '{}' $BASE/api/v1/partner/bookings/$BID/accept)" 404
code -c $P -H "$J" -d "{\"email\":\"partenaire1@demo.dora.test\",\"password\":\"$PW\"}" $BASE/api/v1/auth/login >/dev/null
echo "Réponse partenaire"
ok "partenaire1 accepte" "$(code -b $P -H "$J" -d '{}' $BASE/api/v1/partner/bookings/$BID/accept)" 200
ok "double acceptation → 409" "$(code -b $P -H "$J" -d '{}' $BASE/api/v1/partner/bookings/$BID/accept)" 409
curl -s -b $T $BASE/api/v1/bookings/$BID | python3 -c 'import sys,json;d=json.load(sys.stdin);print("    statut final:",d["booking"]["status"],"| historique:",[e["to_status"] for e in d["events"]])'
rm -f $T $P; [ $fail = 0 ] && echo "TOUT EST OK" || { echo "ÉCHECS"; exit 1; }
