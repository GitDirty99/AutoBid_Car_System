# autobid-car-system

## Struktur proyek

```
autobid-car-system/
├── src/
│   ├── app/                 # Next.js App Router (UI + api)
│   │   └── api/
│   │       ├── users/       # CRUD User
│   │       ├── cars/
│   │       ├── auctions/
│   │       └── bids/
│   ├── config/
│   │   ├── db.json          # Koneksi MongoDB (jangan commit secret)
│   │   └── index.ts
│   ├── data/                # Sample JSON untuk seed
│   │   ├── users.json
│   │   ├── cars.json
│   │   ├── auctions.json
│   │   └── bids.json
│   ├── lib/
│   │   └── auth/            # jwt-auth-token.ts (jose), password.ts (bcryptjs)
│   ├── modules/
│   │   ├── users/           # user.schema.ts, service, seed, migrate, …
│   │   ├── cars/
│   │   ├── auctions/
│   │   └── bids/
│   ├── proxy.ts             # Next 16 proxy (users + cars/auctions/bids)
│   ├── proxy/
│   │   ├── users.ts
│   │   └── resources.ts
│   ├── error.ts
│   ├── index.ts             # entry backend Henotic (jika dipakai)
│   └── router.ts
├── henotic.config.json
└── package.json
```

### MongoDB + Mongoose

## Perintah Henotic

### Generate model / CRUD

Format:

```bash
henotic generate <Model> field:tipe field:tipe ...
```

**Model Autobid** (urutkan seperti ini agar FK masuk akal):

```bash
henotic generate User name:string email:string password:string role:string

henotic generate Car sellerId:string title:string brand:string model:string year:number condition:string description:string startingPrice:number images:string status:string

henotic generate Auction carId:string createdByAdmin:string startDate:string endDate:string status:string currentHighestBid:number winnerUserId:string

henotic generate Bid auctionId:string userId:string amount:number bidTime:string
```

Penjelasan domain dan penyesuaian manual (`images` → `string[]`, `winnerUserId` opsional) ada di **`seno/README.md` §8**.

### Dev / build / start

```bash
henotic dev
henotic build
henotic start
```

Smoke test HTTP (dengan dev server jalan): `./scripts/curl-smoke.sh` — opsional `USER_PROXY_SECRET=... ./scripts/curl-smoke.sh` untuk ikut tes `GET /api/bids` tanpa query.

**UI CMS (admin):** login sebagai `admin@autobid.local` → **`/cms`** — kelola pengguna, mobil, lelang, dan bid (Bearer JWT dari `localStorage`, selaras aturan API/README).

**UI publik:** **`/cars`** (katalog), **`/auctions`** & **`/auctions/[id]`** (daftar + detail + riwayat bid via API publik).

### Seed & migrasi

```bash
henotic seed User
henotic seed --all

henotic unseed User
henotic unseed --all

henotic migrate User
henotic migrate --all

henotic drop User
henotic drop --all

henotic reset User
henotic reset --all
```

## Endpoint API

| Resource | GET all | GET by id | POST | PUT | DELETE |
|----------|---------|-----------|------|-----|--------|
| auth login | — | — | `POST /api/auth/login` | — | — |
| users | `/api/users` | `/api/users/:id` | ✓ (register) | ✓ | ✓ |
| cars | `/api/cars` | `/api/cars/:id` | ✓ | ✓ | ✓ |
| auctions | `GET /api/auctions` (opsional `?status=open` \| `closed`) | `/api/auctions/:id` | ✓ | ✓ | ✓ |
| bids | `GET /api/bids` (opsional `?auctionId=`) | `/api/bids/:id` | ✓ | ✓ | ✓ |

### Aturan domain (selaras `seno/README.md`)

- **Car:** `status` **`pending`** \| **`approved`**; create default **`pending`**. **`sellerId`** harus user **seller** atau **admin**.
- **Auction:** **`open`** \| **`closed`**; **`carId` unik** (satu mobil satu lelang). Mobil harus **`approved`**. Tanggal ISO, **`endDate > startDate`**. **`createdByAdmin`** = user **admin**. **`currentHighestBid`** opsional → default **`startingPrice`** mobil.
- **Bid:** hanya lelang **`open`** dan waktu dalam jadwal; nominal **>** `max(currentHighestBid, startingPrice)`; pembid **`buyer`** atau **admin**; **`bidTime`** opsional (server isi). Update tertinggi **atomik** (transaksi).

Detail ringkas juga di **`seno/README.md` §8.8**.

### Auth & user

- **`POST /api/auth/login`** — body `{ "email", "password" }`, response berisi **`token`** (JWT **HS256** lewat **[jose](https://github.com/panva/jose)**) + **`user`** tanpa password. Butuh **`AUTH_JWT_SECRET`** di `.env`.
- **`POST /api/users`** — register; password disimpan **bcrypt**; minimal **8** karakter; email unik.
- Password **tidak** ikut di response JSON user (lean / toJSON / projection).

## Proxy (Next.js 16)

File **`src/proxy.ts`** — matcher **`/api/users`**, **`/api/cars`**, **`/api/auctions`**, **`/api/bids`** (bukan `/api/auth/*`).

- Header **`x-request-id`** (request + response). Header **`x-auth-*`** dari client **dihapus**; nilai tepercaya hanya dari **Bearer** di proxy.
- **`POST /api/users`** (register) **publik**.
- **Sumber daya lelang (cars / auctions / bids):** kalau **`USER_PROXY_SECRET`** dan/atau **`AUTH_JWT_SECRET`** diset:
  - **Publik tanpa Bearer:** `GET /api/cars`, `GET /api/cars/:id`, `GET /api/auctions`, `GET /api/auctions/:id`, dan `GET /api/bids?auctionId=...`.
  - **Selain itu:** wajib **`Authorization: Bearer`** — JWT login atau **`USER_PROXY_SECRET`** (perilaku **service**).
  - **RBAC di route** (setelah proxy mengisi **`x-auth-service`** / **`x-auth-user-id`** / **`x-auth-role`**): mobil — **admin/service** atau **seller** (hanya **`sellerId`** sendiri); lelang — mutate hanya **admin/service**; bid — **POST** **buyer** dengan **`userId`** = user JWT (atau admin/service); **`GET /api/bids`** tanpa `auctionId` — admin/service; **`/api/bids/:id`** — admin/service atau pemilik bid.
- Untuk **`/api/users`**: seperti sebelumnya — **`Bearer <USER_PROXY_SECRET>`** → penuh; JWT **admin** → penuh; user biasa → hanya **GET/PUT** **`/api/users/:id`** sendiri.
- Kalau **`USER_PROXY_SECRET`** dan **`AUTH_JWT_SECRET`** **keduanya kosong** → route non-publik tetap tidak memaksa JWT di handler (mode dev).

Detail: **`src/proxy/users.ts`**, **`src/proxy/resources.ts`**, **`src/lib/auth/api-route-auth.ts`**.

## Konfigurasi

- **Atlas / production:** buat file **`.env`** di root project (sudah di-`.gitignore`) dan set:
  - **Next.js** memuat `.env` otomatis untuk dev/build/API (tanpa paket `dotenv`).
  - **Bun** juga memuat `.env` di cwd secara default, jadi `henotic seed` yang dijalankan lewat Bun biasanya tetap dapat `MONGODB_URI`. Kalau seed kamu jalan lewat **Node** mentah, export variabel di shell atau pakai `node --env-file=.env` (Node 20+).
  - `MONGODB_URI=mongodb+srv://USER:PASSWORD@host/DATABASE?retryWrites=true&w=majority`
  - **`AUTH_JWT_SECRET`** — panjang & acak; dipakai menandatangani JWT login.
  - Opsional: **`USER_PROXY_SECRET`**, **`AUTH_JWT_TTL_SECONDS`** — lihat **`.env.example`**.
  - Contoh bentuk ada di **`.env.example`**. Kalau password DB punya karakter khusus (`@`, `#`, dll.), harus **URL-encode** di dalam URI.
- **Fallback lokal:** kalau `MONGODB_URI` kosong, dipakai **`src/config/db.json`** (`url` + `nama database` per `NODE_ENV`).

## Seed data (ID tetap)

File di **`src/data/*.json`** memakai **`_id` MongoDB tetap** supaya relasi konsisten:

| Prefix `_id` (24 hex = ObjectId valid) | Entitas |
|----------------------------------------|---------|
| `507f191e810c19729de8600…` | User |
| `507f191e810c19729de8700…` | Car |
| `507f191e810c19729de8800…` | Auction |
| `507f191e810c19729de8900…` | Bid |

**Urutan seed:** `User` → `Car` → `Auction` → `Bid`. Pakai `henotic seed --all` hanya setelah memastikan CLI menjalankan modul dalam urutan dependensi; kalau ragu, seed per modul sesuai urutan di atas.

Seed user memakai password plain **`DevPassword123`** di JSON; saat **`henotic seed User`** di-hash dengan bcrypt. Ganti sebelum production.
