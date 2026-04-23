#!/usr/bin/env bash
# Smoke test API (butuh server jalan, mis. bun dev).
# Usage: ./scripts/curl-smoke.sh
#        BASE=http://127.0.0.1:3000 ./scripts/curl-smoke.sh
#        USER_PROXY_SECRET=xxx ./scripts/curl-smoke.sh   # tambah tes list bid penuh
#
# Mengasumsikan data seed bawaan (src/data/*.json) + password DevPassword123.

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BASE="${BASE:-http://localhost:3000}"
BODY="/tmp/autobid-curl-smoke-body.json"

# ObjectId dari seed
AUCTION_OPEN="507f191e810c19729de88001"
CAR_BUDI="507f191e810c19729de87001"
USER_BUDI="507f191e810c19729de86002"
USER_CITRA="507f191e810c19729de86004"
BID_CITRA="507f191e810c19729de89001"

PASS=0
FAIL=0
CURL_HTTP_CODE=""

pass() {
    echo "  OK   $1"
    PASS=$((PASS + 1))
}

fail() {
    echo "  FAIL $1"
    FAIL=$((FAIL + 1))
}

expect_2xx() {
    local label=$1
    if [[ "$CURL_HTTP_CODE" =~ ^2[0-9][0-9]$ ]]; then
        pass "$label (HTTP $CURL_HTTP_CODE)"
    else
        fail "$label (HTTP $CURL_HTTP_CODE) $(head -c 280 <"$BODY" 2>/dev/null | tr '\n' ' ')"
    fi
}

expect_http() {
    local label=$1
    local want=$2
    if [[ "$CURL_HTTP_CODE" == "$want" ]]; then
        pass "$label (HTTP $CURL_HTTP_CODE)"
    else
        fail "$label (want $want, got $CURL_HTTP_CODE) $(head -c 200 <"$BODY" 2>/dev/null | tr '\n' ' ')"
    fi
}

# Proxy users: JWT valid tapi tak berhak → 403; tanpa Bearer → 401
expect_http_any() {
    local label=$1
    shift
    local c
    for c in "$@"; do
        if [[ "$CURL_HTTP_CODE" == "$c" ]]; then
            pass "$label (HTTP $CURL_HTTP_CODE)"
            return
        fi
    done
    fail "$label (want salah satu: $*, got $CURL_HTTP_CODE) $(head -c 200 <"$BODY" 2>/dev/null | tr '\n' ' ')"
}

json_token() {
    python3 -c "import json; d=json.load(open('$BODY')); print(d.get('data',{}).get('token') or '')"
}

json_num() {
    python3 -c "import json; d=json.load(open('$BODY')); print(int(d.get('data',{}).get('$1', 0)))"
}

echo "== autobid-car-system curl smoke =="
echo "BASE=$BASE"
echo ""

echo "-- login (admin, seller, buyer) --"
CURL_HTTP_CODE=$(curl -sS -w '%{http_code}' -o "$BODY" -X POST "$BASE/api/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"email":"admin@autobid.local","password":"DevPassword123"}')
expect_2xx "POST /api/auth/login admin"
TOKEN_ADMIN="$(json_token)"

CURL_HTTP_CODE=$(curl -sS -w '%{http_code}' -o "$BODY" -X POST "$BASE/api/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"email":"budi.seller@example.com","password":"DevPassword123"}')
expect_2xx "POST /api/auth/login seller Budi"
TOKEN_SELLER="$(json_token)"

CURL_HTTP_CODE=$(curl -sS -w '%{http_code}' -o "$BODY" -X POST "$BASE/api/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"email":"citra.buyer@example.com","password":"DevPassword123"}')
expect_2xx "POST /api/auth/login buyer Citra"
TOKEN_BUYER="$(json_token)"

if [[ -z "$TOKEN_ADMIN" || -z "$TOKEN_SELLER" || -z "$TOKEN_BUYER" ]]; then
    echo "Token kosong — cek AUTH_JWT_SECRET di server (.env) dan seed user."
    exit 1
fi

echo ""
echo "-- publik (tanpa Bearer) --"
CURL_HTTP_CODE=$(curl -sS -w '%{http_code}' -o "$BODY" "$BASE/api/cars")
expect_2xx "GET /api/cars"

CURL_HTTP_CODE=$(curl -sS -w '%{http_code}' -o "$BODY" "$BASE/api/cars/$CAR_BUDI")
expect_2xx "GET /api/cars/:id"

CURL_HTTP_CODE=$(curl -sS -w '%{http_code}' -o "$BODY" "$BASE/api/auctions?status=open")
expect_2xx "GET /api/auctions?status=open"

CURL_HTTP_CODE=$(curl -sS -w '%{http_code}' -o "$BODY" "$BASE/api/auctions/$AUCTION_OPEN")
expect_2xx "GET /api/auctions/:id"

CURL_HTTP_CODE=$(curl -sS -w '%{http_code}' -o "$BODY" "$BASE/api/bids?auctionId=$AUCTION_OPEN")
expect_2xx "GET /api/bids?auctionId="

echo ""
echo "-- users (proxy + JWT) --"
CURL_HTTP_CODE=$(curl -sS -w '%{http_code}' -o "$BODY" "$BASE/api/users" \
    -H "Authorization: Bearer $TOKEN_ADMIN")
expect_2xx "GET /api/users (admin)"

CURL_HTTP_CODE=$(curl -sS -w '%{http_code}' -o "$BODY" "$BASE/api/users" \
    -H "Authorization: Bearer $TOKEN_BUYER")
expect_http_any "GET /api/users (buyer ditolak)" "403" "401"

CURL_HTTP_CODE=$(curl -sS -w '%{http_code}' -o "$BODY" "$BASE/api/users/$USER_CITRA" \
    -H "Authorization: Bearer $TOKEN_BUYER")
expect_2xx "GET /api/users/:id (profil sendiri)"

echo ""
echo "-- cars (mutasi seller) --"
CURL_HTTP_CODE=$(curl -sS -w '%{http_code}' -o "$BODY" -X POST "$BASE/api/cars" \
    -H "Authorization: Bearer $TOKEN_SELLER" \
    -H "Content-Type: application/json" \
    -d "{\"sellerId\":\"$USER_BUDI\",\"title\":\"Smoke Car\",\"brand\":\"X\",\"model\":\"Y\",\"year\":2020,\"condition\":\"baik\",\"description\":\"curl-smoke\",\"startingPrice\":100000000,\"images\":[],\"status\":\"pending\"}")
expect_2xx "POST /api/cars (seller milik sellerId)"

echo ""
echo "-- bids --"
CURL_HTTP_CODE=$(curl -sS -w '%{http_code}' -o "$BODY" "$BASE/api/auctions/$AUCTION_OPEN")
expect_2xx "GET /api/auctions/:id (ambil floor bid)"
FLOOR="$(json_num currentHighestBid)"
NEXT=$((FLOOR + 1000000))

CURL_HTTP_CODE=$(curl -sS -w '%{http_code}' -o "$BODY" -X POST "$BASE/api/bids" \
    -H "Authorization: Bearer $TOKEN_BUYER" \
    -H "Content-Type: application/json" \
    -d "{\"auctionId\":\"$AUCTION_OPEN\",\"userId\":\"$USER_CITRA\",\"amount\":$NEXT}")
expect_2xx "POST /api/bids (buyer, amount > floor)"

CURL_HTTP_CODE=$(curl -sS -w '%{http_code}' -o "$BODY" "$BASE/api/bids/$BID_CITRA" \
    -H "Authorization: Bearer $TOKEN_BUYER")
expect_2xx "GET /api/bids/:id (pemilik bid)"

if [[ -n "${USER_PROXY_SECRET:-}" ]]; then
    echo ""
    echo "-- USER_PROXY_SECRET (opsional) --"
    CURL_HTTP_CODE=$(curl -sS -w '%{http_code}' -o "$BODY" "$BASE/api/bids" \
        -H "Authorization: Bearer $USER_PROXY_SECRET")
    expect_2xx "GET /api/bids tanpa query (service)"
else
    echo ""
    echo "-- skip GET /api/bids (full list): set USER_PROXY_SECRET di env --"
fi

echo ""
echo "-- ringkasan --"
echo "  passed: $PASS"
echo "  failed: $FAIL"
if [[ "$FAIL" -gt 0 ]]; then
    exit 1
fi
