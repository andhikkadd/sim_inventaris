# Analisis Proyek — Sistem Informasi Manajemen Inventaris
**Berdasarkan PRD Utama:** `.agents/PRD_Sistem_Informasi_Manajemen_Inventaris.md` (v1.0)  
**Lokasi Dokumen:** `docs/PROJECT_ANALYSIS.md`  
**Tanggal:** 8 Desember 2026  

> **Catatan Sumber Dokumen:**  
> Pada saat analisis dilakukan, file `docs/PRD_UTAMA.md` tidak ditemukan di direktori `docs/`. Dokumen PRD utama yang tersedia di workspace adalah `.agents/PRD_Sistem_Informasi_Manajemen_Inventaris.md` (Versi 1.0, 1.268 baris). Seluruh analisis di bawah ini mengacu langsung pada dokumen tersebut tanpa mengubah keputusan teknis apa pun.

---

## 1. Ringkasan Analisis PRD Utama

Proyek ini memiliki dua dimensi utama yang saling terhubung:
1. **Aplikasi Web Inventaris**: Mengelola master data (pengguna, role, kategori, barang/SKU, pemasok), transaksi pergerakan stok (barang masuk, barang keluar, penyesuaian stok, reversal), riwayat transaksi, dashboard, laporan, dan audit log dengan kontrol akses berbasis peran (RBAC).
2. **Infrastruktur Terdistribusi Sederhana**: Menjalankan aplikasi yang dikemas dalam **Docker Container** pada **dua Application Server** (`APP-SERVER-01` dan `APP-SERVER-02`) di atas **VirtualBox Multi-VM (Ubuntu Server LTS)**, dengan **Nginx Load Balancer** (`LB-SERVER`) di depan dan **PostgreSQL** terpisah pada `DB-SERVER`, dilengkapi monitoring dasar serta prosedur backup & restore.

---

## 2. Identifikasi Kebutuhan Sistem

### 2.1 Kebutuhan Fungsional (FR)
| ID | Fitur | Prioritas | Ringkasan Kebutuhan |
| :--- | :--- | :---: | :--- |
| `FR-001` | Autentikasi | P0 | Login (email & password), logout, pengelolaan sesi, proteksi endpoint privat. |
| `FR-002` | RBAC | P0 | Hak akses 4 role (`Administrator`, `Petugas Gudang`, `Manager`, `Viewer`) ditegakkan di backend (middleware/policy). |
| `FR-003` | Manajemen Barang | P0 | CRUD data barang, SKU unik, kategori, satuan, deskripsi, batas stok minimum, status aktif/nonaktif. |
| `FR-004` | Manajemen Kategori | P0 | CRUD kategori barang. |
| `FR-005` | Manajemen Pemasok | P1 | CRUD data pemasok (nama, kontak, telepon, email, alamat). |
| `FR-006` | Barang Masuk | P0 | Memilih pemasok (bila relevan), multi-item barang, kuantitas, catatan, nomor transaksi otomatis, menambah stok. |
| `FR-007` | Barang Keluar | P0 | Multi-item barang, kuantitas, catatan/tujuan, validasi ketersediaan stok, mengurangi stok hanya jika transaksi berhasil. |
| `FR-008` | Riwayat Transaksi | P0 | Menampilkan transaksi masuk, keluar, dan penyesuaian dengan filter. |
| `FR-009` | Dashboard | P1 | Total jenis barang, total kuantitas stok, barang stok rendah, ringkasan masuk/keluar, aktivitas terbaru. |
| `FR-010` | Laporan | P1 | Laporan stok dan transaksi dengan filter tanggal, barang, kategori, jenis transaksi (+ opsi ekspor CSV/XLSX atau PDF). |
| `FR-011` | Audit Log | P1 | Mencatat aktivitas penting pengguna (`old_values`, `new_values`, `ip_address`). |
| `FR-012` | Penyesuaian Stok | P1 | Koreksi stok dengan alasan wajib dan otorisasi. |

### 2.2 Kebutuhan Non-Fungsional (NFR) & Keamanan
- **Performa (`NFR-001`)**: Target P95 respons API `< 1 detik` pada beban uji yang disepakati.
- **Availability (`NFR-002`)**: Aplikasi tetap dapat diakses apabila salah satu Application Server dihentikan.
- **Skalabilitas (`NFR-003`)**: Dapat menambah instance Application Server.
- **Keamanan (`NFR-004`)**: HTTPS (bila sertifikat tersedia), hashing password bawaan Laravel, validasi input server, RBAC *least privilege*, ORM/prepared statements, escape output, CSRF sesuai pola auth, rate limiting login/endpoint sensitif, secret pada env var (tidak di-commit), pembatasan akses jaringan ke PostgreSQL, audit log, audit dependensi.
- **Integritas (`NFR-005`)**: Tidak terjadi stok negatif atau transaksi setengah tersimpan (*atomic*).
- **Maintainability (`NFR-006`)**: Struktur kode modular dan terdokumentasi.
- **Portability (`NFR-007`)**: Layanan aplikasi berjalan melalui Docker.
- **Observability (`NFR-008`)**: Log dan metrik layanan dapat dipantau.
- **Backup (`NFR-009`)**: Database memiliki prosedur backup dan restore teruji.

### 2.3 Acceptance Criteria Utama (`AC-001` s.d. `AC-013`)
- Autentikasi valid diterima (`AC-001`), tidak valid ditolak (`AC-002`), akses sesuai role (`AC-003`).
- Admin dapat CRUD barang (`AC-004`), SKU duplikat ditolak (`AC-005`).
- Barang masuk menambah stok (`AC-006`), barang keluar mengurangi stok (`AC-007`), barang keluar melebihi stok ditolak (`AC-008`), perubahan stok dan ledger atomik (`AC-009`), riwayat dapat difilter (`AC-010`).
- Request dilayani kedua Application Server (`AC-011`), aplikasi tetap hidup saat satu App Server mati (`AC-012`), backup database dapat di-restore pada lingkungan uji (`AC-013`).

---

## 3. Teknologi yang Wajib Digunakan

| Lapisan / Area | Teknologi Wajib (Sesuai PRD Utama) |
| :--- | :--- |
| **Backend** | Laravel, Laravel REST API |
| **Package Backend (Disarankan PRD)** | Laravel Sanctum, Spatie Laravel Permission, Laravel Excel, DomPDF, Pest atau PHPUnit, Laravel Pint |
| **Frontend** | React + Vite |
| **Library Frontend (Disarankan PRD)** | React Router, Axios, TanStack Query, Zustand (opsional), Tailwind CSS, React Hook Form, Zod, Recharts |
| **Database** | PostgreSQL |
| **Web Server / Load Balancer** | Nginx (reverse proxy & round-robin load balancer) |
| **Containerization** | Docker Engine & Docker Compose |
| **Hypervisor & OS VM** | Oracle VirtualBox & Ubuntu Server LTS |
| **Cache / Session (Opsional)** | Redis atau Database (sebagai *shared session store* antar-App Server) |
| **Monitoring & Logging** | Prometheus, Grafana, Node Exporter, cAdvisor, Loki (opsional) |
| **Testing & QA** | Pest/PHPUnit, Bruno/Insomnia, Vitest, Playwright, k6, OWASP ZAP |
| **Version Control** | Git dan GitHub |

---

## 4. Fitur, Modul Aplikasi, dan Batasan Ruang Lingkup

### 4.1 Modul Dalam Ruang Lingkup Versi 1.0
1. Autentikasi & Profil Pengguna (Login, Logout, Profil Aktif).
2. Manajemen Pengguna & Role (RBAC: `Administrator`, `Petugas Gudang`, `Manager`, `Viewer`).
3. Master Data: Kategori, Barang (SKU), Pemasok.
4. Transaksi Inventaris: Barang Masuk, Barang Keluar, Penyesuaian Stok, Riwayat & Detail Transaksi, Reversal Transaksi.
5. Dashboard & Laporan Inventaris (Stok & Transaksi).
6. Audit Log.
7. Containerization, Multi-VM Deployment, Nginx Load Balancing, Monitoring Dasar, Backup & Restore.

### 4.2 Di Luar Ruang Lingkup Versi 1.0 (Dilarang Ditambahkan di v1.0)
- Aplikasi mobile native.
- Integrasi ERP atau sistem akuntansi eksternal.
- Pembelian otomatis kepada pemasok.
- Barcode scanner / QR / RFID.
- Multi-tenant untuk banyak organisasi / multi-gudang.
- High Availability Database (replikasi PostgreSQL) dan Redundant Load Balancer.
- Kubernetes atau orkestrasi container skala besar.

---

## 5. Identifikasi Kebutuhan Database

### 5.1 Entitas Utama (10 Tabel Inti)
1. `roles`: `id`, `name` (unik), `created_at`, `updated_at`. *(Catatan: PRD utama menyebut tabel bawaan Spatie Laravel Permission dapat menggantikan rancangan role sederhana).*
2. `users`: `id`, `name`, `email` (unik), `password`, `is_active`, `created_at`, `updated_at` (serta relasi role).
3. `categories`: `id`, `name`, `description` (opsional), `created_at`, `updated_at`.
4. `products`: `id`, `category_id` (FK), `sku` (unik), `name`, `unit`, `description` (opsional), `minimum_stock`, `is_active`, `created_at`, `updated_at`.
5. `suppliers`: `id`, `name`, `contact_person`, `email` (opsional), `phone`, `address`, `created_at`, `updated_at`.
6. `inventory_transactions`: `id`, `transaction_number` (unik), `type` (`IN`/`OUT`/`ADJUSTMENT`), `supplier_id` (nullable FK), `user_id` (FK), `status` (`DRAFT`/`POSTED`/`REVERSED`), `notes`, `transaction_date`, `created_at`, `updated_at`.
7. `inventory_transaction_items`: `id`, `transaction_id` (FK), `product_id` (FK), `quantity` (`> 0`), `unit_cost` (opsional), `notes`.
8. `stock_balances`: `id`, `product_id` (unik FK), `quantity` (saldo terkini), `updated_at`.
9. `stock_adjustments`: `id`, `product_id` (FK), `user_id` (FK), `quantity_before`, `quantity_after`, `reason`, `created_at`.
10. `audit_logs`: `id`, `user_id` (nullable FK), `action`, `entity_type`, `entity_id`, `old_values` (JSON nullable), `new_values` (JSON nullable), `ip_address`, `created_at`.

### 5.2 Indeks & Integritas Data
- Unique index pada `products.sku`, `inventory_transactions.transaction_number`, `users.email`, dan `stock_balances.product_id`.
- Index pada `inventory_transactions.transaction_date`, serta composite index pada `(type, status)`.
- Check constraint untuk kuantitas item positif (`quantity > 0`) dan saldo stok tidak negatif (`quantity >= 0`).
- Soft delete hanya dipertimbangkan untuk master data; **dilarang** memakai soft delete pada ledger transaksi.

---

## 6. Identifikasi Kebutuhan Backend & Frontend

### 6.1 Kebutuhan Backend (Laravel REST API — Prefix `/api/v1`)
- **Pemisahan Layer**: Controller -> Form Request (validasi) -> Policy/Middleware (otorisasi) -> Service Layer (logika bisnis & `DB::transaction()`) -> Model -> API Resource -> Job/Queue (bila perlu).
- **Endpoint Inti**:
  - Auth: `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`.
  - Products: `GET/POST /products`, `GET/PUT/PATCH/DELETE /products/{id}`.
  - Categories & Suppliers: `GET/POST /categories`, `GET/PUT/DELETE /categories/{id}`, `GET/POST /suppliers`, `GET/PUT/DELETE /suppliers/{id}`.
  - Transactions: `GET /transactions`, `POST /transactions/in`, `POST /transactions/out`, `GET /transactions/{id}`, `POST /transactions/{id}/reverse` (+ endpoint untuk penyesuaian stok & manajemen user/role/audit log).
  - Dashboard & Reports: `GET /dashboard/summary`, `GET /dashboard/low-stock`, `GET /reports/stock`, `GET /reports/transactions`.
- **Standar**: HTTP status code tepat, pagination, filter & sorting tervalidasi, JSON response konsisten, rate limiting pada autentikasi, tidak pernah mengirim password hash/secret.

### 6.2 Kebutuhan Frontend (React + Vite)
- **14 Halaman Minimum**: Login, Dashboard, Data barang, Tambah/edit barang, Kategori, Pemasok, Barang masuk, Barang keluar, Riwayat transaksi, Detail transaksi, Laporan, Manajemen pengguna, Audit log, Profil dan pengaturan akun.
- **Prinsip UI/UX**: Navigasi dinamis sesuai role, tabel dengan pencarian/filter/sorting/pagination, validasi form jelas, dialog konfirmasi sebelum posting transaksi atau reversal, indikator loading/empty/error state, serta tidak hanya mengandalkan warna untuk membedakan status.

---

## 7. Identifikasi Aturan Bisnis & Validasi

1. `products.sku` wajib unik.
2. `users.email` wajib unik.
3. `inventory_transactions.transaction_number` wajib unik.
4. Kuantitas item transaksi harus `> 0`.
5. Saldo stok (`stock_balances.quantity`) tidak boleh negatif (`>= 0`).
6. Barang keluar tidak boleh melebihi stok tersedia.
7. Perubahan stok dan pencatatan ledger harus atomik dalam `DB::transaction()`.
8. Transaksi berstatus `POSTED` tidak boleh dihapus langsung (`DELETE`).
9. Koreksi transaksi yang sudah diposting dilakukan melalui pembatalan / transaksi reversal tercatat.
10. Penyesuaian stok wajib mencatat alasan dan identitas pengguna pencatat.
11. Operasi pengubah stok harus aman terhadap *concurrency* menggunakan *row-level locking* (`SELECT ... FOR UPDATE`).
12. Penyimpanan waktu konsisten dalam UTC di database dan dikonversi ke zona waktu tampilan di frontend.

---

## 8. Identifikasi Kebutuhan Deployment

- **Topologi 4 VM VirtualBox (Ubuntu Server LTS)**:
  - `LB-SERVER` (`192.168.56.10`, 1–2 vCPU, 1–2 GB RAM): Nginx reverse proxy & load balancer (Round Robin, `max_fails`, `fail_timeout`).
  - `APP-SERVER-01` (`192.168.56.11`, 2 vCPU, 2–4 GB RAM): Docker Engine & Compose (Laravel app runtime + Nginx internal).
  - `APP-SERVER-02` (`192.168.56.12`, 2 vCPU, 2–4 GB RAM): Docker Engine & Compose identik dengan `APP-SERVER-01` (commit/tag image, `APP_KEY`, dan kredensial DB yang sama).
  - `DB-SERVER` (`192.168.56.13`, 2 vCPU, >= 4 GB RAM): PostgreSQL terisolasi (hanya menerima akses dari App Server).
- **Jaringan VM**: Host-Only Adapter untuk komunikasi internal + IP statis, serta NAT Adapter bila perlu akses internet instalasi paket.
- **Aturan Multi-Instance**:
  - Jalankan database migration secara terkontrol **satu kali per release**, tidak bersamaan dari kedua App Server.
  - Gunakan *shared session store* (Database atau Redis) bila memakai session server-side, dan gunakan object/shared storage untuk file upload (tidak mengandalkan disk lokal container).
  - Sediakan health endpoint agar load balancer dan monitoring dapat mendeteksi kegagalan node.
- **Monitoring & Backup**: Prometheus, Grafana, Node Exporter, cAdvisor (+ Loki opsional), serta script/prosedur backup & restore PostgreSQL yang teruji.

---

## 9. Bagian yang Masih Ambigu / Belum Ditentukan (`OPEN DECISION`)

Hal-hal berikut teridentifikasi dari pembacaan PRD utama dan memerlukan keputusan eksplisit sebelum atau saat implementasi:

| ID | Aspek Ambigu dalam PRD Utama | Penjelasan Ketidakjelasan |
| :--- | :--- | :--- |
| **OD-01** | **Mekanisme Autentikasi Sanctum (Stateless Token vs Cookie Stateful)** | PRD menyebut Laravel Sanctum (Section 10.2) sekaligus menyebut shared session store (Database/Redis) pada Section 4.5. Belum ditentukan apakah frontend React SPA berkomunikasi via **Bearer Token** atau **Cookie-based SPA Session + CSRF**. |
| **OD-02** | **Kolom Harga pada Tabel `products`** | Tabel kebutuhan fungsional `FR-003` menyebut "harga", sedangkan skema kolom `products` (Section 7.2) tidak mencantumkan kolom harga dan hanya `inventory_transaction_items` yang memiliki `unit_cost` opsional. |
| **OD-03** | **Penggunaan Status `DRAFT` pada `inventory_transactions`** | Section 7.2 mencantumkan status `DRAFT`, `POSTED`, `REVERSED`, namun deskripsi fitur (Section 5.1) langsung memproses stok setelah submit tanpa alur simpan draft atau persetujuan draft. |
| **OD-04** | **Skema RBAC: Tabel `roles` Sederhana vs Spatie Laravel Permission** | Section 7.2 merancang `roles` + `users` sederhana, sementara Section 7.1 & 10.2 menyarankan Spatie Laravel Permission (`permissions`, `model_has_roles`, `role_has_permissions`). Perlu ditetapkan model mana yang dipakai. |
| **OD-05** | **Hak Akses Detail `Stock Adjustment` (`FR-012`) & `Reversal`** | Tabel Peran (Section 2) dan `FR-012` menyebut penyesuaian stok butuh otorisasi, dan Section 6 menyebut reversal, namun belum dirinci role mana saja (`Administrator`, `Manager`, atau `Petugas Gudang`) yang berhak mengeksekusi masing-masing aksi tersebut. |
| **OD-06** | **Format Nomor Transaksi & Kebijakan Soft Delete Master Data** | PRD mewajibkan `transaction_number` unik namun belum menetapkan format baku, dan menyarankan *soft delete* untuk master data di Section 7.4 namun belum merinci batasannya terhadap `is_active` dan validasi `UNIQUE` SKU setelah soft delete. |
| **OD-07** | **Ketidaksinkronan Penempatan Frontend pada Arsitektur Docker** | Section 13.2 hanya mencontohkan container `app` (PHP-FPM) dan `web` (Nginx), belum menentukan apakah static build React disajikan oleh Nginx internal yang sama di dalam App Server atau container frontend terpisah. |
| **OD-08** | **Format Ekspor Laporan (`FR-010`)** | Section 5.1 menyebut ekspor CSV/XLSX atau PDF sebagai opsi P1 dan Section 10.2 mencantumkan Laravel Excel & DomPDF, namun belum diputuskan apakah keduanya wajib tersedia pada rilis v1.0. |
| **OD-09** | **Batas Spesifik Beban Uji Performa (`NFR-001`)** | Target `P95 < 1 detik` menyebut "pada beban uji yang disepakati", namun angka jumlah *concurrent virtual users* (VUs) dan durasi uji k6 belum ditetapkan. |

---

## 10. Daftar Tahapan Implementasi & Dependency

### 10.1 Diagram Dependency (Mermaid)

```mermaid
flowchart LR
    T1["1. Finalisasi Open Decisions & Setup Repo"] --> T2["2. Desain & Migration DB PostgreSQL"]
    T2 --> T3["3. Autentikasi & RBAC Backend"]
    T3 --> T4["4. Master Data API & UI (Kategori, Barang, Pemasok)"]
    T4 --> T5["5. Service Transaksi Stok & Concurrency Locking"]
    T5 --> T6["6. Riwayat, Penyesuaian Stok, & Reversal"]
    T6 --> T7["7. Dashboard, Laporan, & Audit Log"]
    T3 --> T8["8. Frontend Core Layout & Auth Guard"]
    T8 --> T4
    T7 --> T9["9. Pengujian Aplikasi (Unit, Feature, Concurrency, E2E)"]
    T1 --> T10["10. Setup 4 VM VirtualBox & Jaringan Statis"]
    T9 --> T11["11. Dockerization & Deploy ke APP-01, APP-02, DB"]
    T10 --> T11
    T11 --> T12["12. Konfigurasi Nginx Load Balancer & Health Check"]
    T12 --> T13["13. Uji Failover, Load Test k6, Security, Monitoring, Backup/Restore"]
```

### 10.2 Tabel Urutan Tahapan Implementasi

| Tahap | Deskripsi Pekerjaan | Dependency | Output Utama |
| :---: | :--- | :---: | :--- |
| **1** | Finalisasi `OPEN DECISION` (OD-01 s.d. OD-09) & inisialisasi monorepo (`backend/`, `frontend/`, `infrastructure/`). | — | Keputusan teknis terkunci & struktur repo. |
| **2** | Pembuatan ERD final, migration PostgreSQL (termasuk *unique/check constraints*), dan seeder awal. | Tahap 1 | Skema database tervalidasi. |
| **3** | Implementasi autentikasi (Sanctum), manajemen user, RBAC middleware/policy, serta health endpoint API. | Tahap 2 | Endpoint auth, user/role, & `/health`. |
| **4** | Implementasi CRUD API dan UI Frontend untuk Kategori, Pemasok, dan Barang (termasuk inisialisasi `stock_balances`). | Tahap 3 | Modul Master Data end-to-end. |
| **5** | Implementasi `StockService` (Barang Masuk & Keluar) menggunakan `DB::transaction()` + `SELECT ... FOR UPDATE`, beserta UI form transaksi. | Tahap 4 | Alur mutasi stok atomik & anti-negatif. |
| **6** | Implementasi Penyesuaian Stok, Riwayat & Detail Transaksi, serta mekanisme Reversal. | Tahap 5 | Ledger inventaris & koreksi lengkap. |
| **7** | Implementasi Dashboard (metrik & grafik), Laporan (filter & ekspor), dan Audit Log di semua aksi sensitif. | Tahap 6 | Dashboard, Laporan, & Audit Trail. |
| **8** | Pengujian backend (unit, feature, RBAC, concurrency), pengujian frontend (Vitest), dan E2E (Playwright). | Tahap 7 | Seluruh test suite lulus. |
| **9** | Pembuatan `Dockerfile` (backend & frontend), `docker-compose.yml`, serta penyiapan 4 VM VirtualBox (IP statis & firewall PostgreSQL). | Tahap 1, 8 | Image Docker siap deploy & 4 VM siap pakai. |
| **10** | Deploy PostgreSQL ke `DB-SERVER`, deploy container identik ke `APP-SERVER-01` & `APP-SERVER-02`, jalankan migration satu kali. | Tahap 9 | Layanan backend/frontend aktif di kedua App VM. |
| **11** | Konfigurasi Nginx pada `LB-SERVER` untuk *Round Robin* dan *passive health check*. | Tahap 10 | Aplikasi dapat diakses melalui IP Load Balancer. |
| **12** | Uji distribusi request, uji *failover* (matikan 1 App Server), *load test* k6, *security scan*, pasang Prometheus/Grafana, dan uji backup/restore DB. | Tahap 11 | Sistem tervalidasi & siap rilis v1.0.0. |

