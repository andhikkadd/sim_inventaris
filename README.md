# Sistem Informasi Manajemen Inventaris
### Berbasis Multi-VM VirtualBox, Docker Container, dan Nginx Load Balancer

Aplikasi web manajemen inventaris dengan arsitektur terpisah antara **Backend REST API (Laravel)**, **Frontend SPA (React + Vite + Tailwind CSS)**, dan **Database (PostgreSQL 16)** yang dirancang untuk berjalan di atas **Docker Container** dan **Nginx Load Balancer** pada lingkungan Multi-VM.

---

## Struktur Direktori

```text
.
├── backend/                   # Laravel REST API (Sanctum, Spatie Permission, Excel, DomPDF)
├── frontend/                  # React + Vite + TypeScript + Tailwind CSS + TanStack Query + Recharts
├── infrastructure/            # Docker Compose & Konfigurasi Nginx Load Balancer
│   ├── docker-compose.yml
│   └── load-balancer/
│       └── nginx.conf
└── PRD_WEB_APPLICATION.md     # Dokumen Spesifikasi Aplikasi Web
```

---

## Fitur Utama

- **Autentikasi & RBAC**: Login berbasis token Laravel Sanctum dan hak akses granular (`Administrator`, `Petugas Gudang`, `Manager`, `Viewer`) menggunakan Spatie Laravel Permission.
- **Master Data**: Manajemen Barang (SKU unik, batas stok minimum, status aktif), Kategori, dan Pemasok.
- **Transaksi Stok Atomik**: Barang Masuk (`IN`), Barang Keluar (`OUT` dengan validasi anti stok negatif & *pessimistic row-level locking* `SELECT ... FOR UPDATE`), Penyesuaian Stok (`ADJUSTMENT`), Riwayat Transaksi, serta Reversal oleh Administrator.
- **Dashboard & Laporan**: Ringkasan KPI, grafik transaksi Recharts (`7d` / `30d` / `12m`), peringatan stok minimum, serta ekspor laporan ke **Excel (`.xlsx`)** dan **PDF (`.pdf`)**.
- **Audit Log & Pengaturan**: Pencatatan *immutable* aktivitas pengguna dan konfigurasi sistem tersentralisasi.

---

## Menjalankan dengan Docker Compose

```bash
cd infrastructure
docker compose up -d --build
```

Jalankan migrasi dan seeder awal:
```bash
docker exec -it inventory_app_server_01 php artisan migrate --seed
```

---

## Menjalankan Secara Lokal (Development)

### 1. Backend (Laravel)
```bash
cd backend
cp .env.example .env
composer install
php artisan key:generate
php artisan migrate --seed
php artisan serve --port=8000
```

### 2. Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Akses aplikasi di `http://localhost:3000`.

---

## Akun Demo Default (`password123`)

| Role | Email |
| :--- | :--- |
| Administrator | `admin@inventory.local` |
| Petugas Gudang | `gudang@inventory.local` |
| Manager | `manager@inventory.local` |
| Viewer | `viewer@inventory.local` |

