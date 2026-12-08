# Product Requirements Document (PRD) — Web Application Specification
## Sistem Informasi Manajemen Inventaris Berbasis Multi-VM VirtualBox, Docker Container, dan Nginx Load Balancer

| Informasi | Detail |
| :--- | :--- |
| **Nama Proyek** | Sistem Informasi Manajemen Inventaris (Web Application) |
| **Dokumen** | Web Application Product Requirements Document (`PRD_WEB_APPLICATION.md`) |
| **Dokumen Referensi** | `.agents/PRD_Sistem_Informasi_Manajemen_Inventaris.md` (PRD Utama v1.0) |
| **Versi** | 1.0 |
| **Tanggal** | 8 Desember 2026 |
| **Status** | Draft — Siap Review & Implementasi |
| **Backend Stack** | Laravel 11 REST API, Laravel Sanctum, Spatie Laravel Permission, PostgreSQL, Laravel Excel, DomPDF, Pest/PHPUnit |
| **Frontend Stack** | React, Vite, Tailwind CSS, React Router, Axios, TanStack Query, React Hook Form, Zod, Recharts |
| **Target Infrastruktur** | VirtualBox Multi-VM (Ubuntu Server LTS), Docker & Docker Compose, Nginx Load Balancer |

---

## Daftar Isi

- [A. Product Overview](#a-product-overview)
- [B. User Roles & Permissions](#b-user-roles--permissions)
- [C. Application Sitemap](#c-application-sitemap)
- [D. Detailed Page Specification](#d-detailed-page-specification)
- [E. Dashboard Specification](#e-dashboard-specification)
- [F. Inventory Management Specification](#f-inventory-management-specification)
- [G. Stock Transaction Specification](#g-stock-transaction-specification)
- [H. Database & Data Relationship](#h-database--data-relationship)
- [I. Business Logic & Validation](#i-business-logic--validation)
- [J. API Specification](#j-api-specification)
- [K. UI/UX & Design System](#k-uiux--design-system)
- [L. Frontend Architecture](#l-frontend-architecture)
- [M. Backend Architecture](#m-backend-architecture)
- [N. Security Specification](#n-security-specification)
- [O. Testing & Acceptance Criteria](#o-testing--acceptance-criteria)
- [P. Development Roadmap](#p-development-roadmap)
- [Ringkasan Open Decisions](#ringkasan-open-decisions)

---

## A. Product Overview

### A.1 Deskripsi Produk
**Sistem Informasi Manajemen Inventaris** adalah aplikasi web berbasis arsitektur *Single Page Application* (SPA) dengan React dan *RESTful API* menggunakan Laravel yang terhubung ke basis data relasional PostgreSQL. Aplikasi ini berfungsi sebagai pusat pencatatan master data barang, kategori, pemasok, pemantauan saldo stok *real-time*, pencatatan transaksi barang masuk (*inbound*), barang keluar (*outbound*), penyesuaian stok (*stock adjustment*), pelaporan inventaris, serta pencatatan jejak audit (*audit log*).

Dari sisi deployment, aplikasi web ini dirancang agar bersifat *stateless* pada lapisan aplikasi sehingga dapat dijalankan di dalam Docker container secara identik pada dua *Application Server* (`APP-SERVER-01` dan `APP-SERVER-02`) di belakang *Nginx Load Balancer* (`LB-SERVER`), dengan penyimpanan data terpusat pada `DB-SERVER` (PostgreSQL).

### A.2 Tujuan Aplikasi
1. Menyediakan antarmuka web yang terstruktur, cepat, dan aman untuk mengelola seluruh siklus hidup inventaris organisasi dalam satu gudang terpusat.
2. Menjamin akurasi dan integritas saldo stok melalui mekanisme transaksi basis data atomik dan *row-level locking* untuk mencegah saldo negatif serta *race condition* pada lingkungan multi-server.
3. Memberikan visibilitas penuh terhadap riwayat pergerakan stok (*stock ledger*) dan aktivitas pengguna melalui fitur riwayat transaksi, laporan yang dapat diekspor, serta audit log.
4. Menerapkan kontrol akses berbasis peran (*Role-Based Access Control* / RBAC) yang ditegakkan secara ketat di sisi backend API maupun di sisi navigasi frontend.

### A.3 Permasalahan yang Diselesaikan
| Permasalahan Operasional | Solusi Aplikasi Web |
| :--- | :--- |
| Ketidaksesuaian antara stok fisik dan catatan manual. | Pencatatan transaksi masuk, keluar, dan penyesuaian stok secara *real-time* dengan validasi stok tersedia dan fitur *Stock Adjustment* beralasan. |
| Duplikasi kode barang (SKU) dan inkonsistensi data master. | Validasi keunikan SKU dan nama kategori di level form dan *unique constraint* di PostgreSQL. |
| Sulitnya menelusuri siapa yang mengubah stok dan kapan perubahan terjadi. | Pencatatan otomatis setiap transaksi ke *ledger* (`inventory_transactions`) dan aktivitas sensitif ke `audit_logs`. |
| Pengeluaran barang melebihi stok akibat transaksi bersamaan (*concurrent requests*). | Implementasi `DB::transaction()` dengan `SELECT ... FOR UPDATE` pada `stock_balances` di backend Laravel. |
| Keterlambatan pembuatan laporan periodik stok dan mutasi barang. | Halaman Laporan Inventaris dengan filter dinamis serta ekspor langsung ke Excel/CSV dan PDF. |

### A.4 Target Pengguna
1. **Administrator**: Pengelola sistem dan TI yang mengatur akun pengguna, peran/izin, master data, memantau audit log, dan melakukan *reversal* transaksi jika terjadi kesalahan pencatatan.
2. **Petugas Gudang**: Staf operasional harian yang menerima barang dari pemasok (Barang Masuk) dan mengeluarkan barang untuk kebutuhan operasional (Barang Keluar).
3. **Manager**: Kepala gudang atau pimpinan operasional yang memantau performa stok melalui dashboard, menyusun laporan periodik, dan melakukan penyesuaian stok (*stock opname*).
4. **Viewer**: Pihak internal atau auditor yang membutuhkan akses baca (*read-only*) terhadap data barang, posisi stok, dan riwayat transaksi tanpa izin mengubah data.

### A.5 Ruang Lingkup Versi Pertama (v1.0)
- Autentikasi pengguna (login, logout, profil aktif) berbasis Laravel Sanctum.
- Manajemen Pengguna, Role, dan Permission (RBAC menggunakan Spatie Laravel Permission).
- Manajemen Master Data: Barang (termasuk SKU, kategori, satuan, batas stok minimum, status aktif), Kategori, dan Pemasok.
- Transaksi Inventaris: Barang Masuk (`IN`), Barang Keluar (`OUT`), Penyesuaian Stok (`ADJUSTMENT`), dan Pembatalan melalui Reversal (`REVERSED`).
- Riwayat Transaksi dan Detail Transaksi dengan pelacakan perubahan stok.
- Dashboard Inventaris informatif dengan metrik ringkasan, daftar stok minimum, dan grafik transaksi (Recharts).
- Laporan Stok dan Laporan Transaksi dengan filter serta ekspor ke Excel/CSV (Laravel Excel) dan PDF (DomPDF).
- Audit Log aktivitas penting pengguna.
- Pengaturan profil pengguna dan konfigurasi dasar sistem.

### A.6 Batasan Sistem (Out of Scope v1.0)
Sesuai PRD utama, hal-hal berikut **tidak** termasuk dalam versi pertama:
- **Multi-warehouse / multi-gudang**: Sistem mengasumsikan satu lokasi gudang/inventaris terpusat.
- **Aplikasi mobile native** (Android/iOS).
- **Integrasi ERP atau sistem akuntansi eksternal**.
- **Pemindaian Barcode / QR Code dan RFID**.
- **Pembelian otomatis (*auto-purchasing*) kepada pemasok**.
- **Multi-tenant untuk banyak organisasi**.
- **High Availability Database (replikasi PostgreSQL) dan Kubernetes**.
- *Catatan*: Load Balancer Nginx dan infrastruktur VirtualBox merupakan komponen infrastruktur deployment, bukan modul fungsional di dalam antarmuka frontend aplikasi web.

---

## B. User Roles & Permissions

### B.1 Deskripsi Empat Peran Pengguna

1. **Administrator (`administrator`)**
   - Pemegang hak akses tertinggi pada aplikasi.
   - Bertanggung jawab atas manajemen pengguna, manajemen role & permission, pengelolaan penuh master data (barang, kategori, pemasok), transaksi stok (masuk, keluar, penyesuaian, reversal), laporan, pengaturan sistem, dan pemantauan audit log.
2. **Petugas Gudang (`petugas_gudang`)**
   - Pengguna operasional harian gudang.
   - Dapat melihat master data barang, kategori, dan pemasok; membuat transaksi Barang Masuk (`IN`) dan Barang Keluar (`OUT`); serta melihat dashboard operasional dan riwayat transaksi.
   - Tidak dapat menghapus atau mengubah master data, tidak dapat melakukan *reversal*, tidak dapat melakukan penyesuaian stok manual, dan tidak dapat mengelola pengguna.
3. **Manager (`manager`)**
   - Pengguna level pengawasan dan analisis.
   - Dapat melihat dashboard lengkap, seluruh master data, riwayat transaksi, melakukan *Stock Adjustment* (koreksi opname dengan alasan wajib), serta melihat dan mengekspor Laporan Inventaris (Excel/PDF).
   - Tidak dapat mengelola pengguna/role dan tidak dapat mengubah master data barang/kategori/pemasok.
4. **Viewer (`viewer`)**
   - Pengguna *read-only* (misalnya auditor internal atau staf lintas divisi).
   - Hanya dapat melihat Dashboard ringkasan, daftar & detail Barang, Kategori, Pemasok, dan Riwayat Transaksi.
   - Tidak memiliki akses ke aksi tulis (*Create*, *Update*, *Delete*), ekspor laporan, penyesuaian stok, maupun audit log.

> **Prinsip Penegakan Keamanan RBAC**:
> Seluruh hak akses **wajib** divalidasi di backend menggunakan middleware Spatie Laravel Permission (`permission:...` / `role:...`) dan Laravel Policy pada setiap endpoint REST API. Penyembunyikan menu atau tombol di React frontend hanyalah peningkat UX, bukan kontrol keamanan. Request ilegal dari frontend atau API client langsung harus mengembalikan HTTP `403 Forbidden`.

### B.2 Permission Matrix

Berikut matriks hak akses detail per modul. Notasi: **V** = View (Lihat), **C** = Create (Buat), **U** = Update (Ubah), **D** = Delete/Deactivate (Hapus/Nonaktifkan), **E** = Export (Excel/PDF), **X** = Tindakan Khusus (Reversal / Adjust).

| Modul / Fitur | Administrator | Petugas Gudang | Manager | Viewer | Nama Permission (Spatie) |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Dashboard Ringkasan & Grafik** | V | V | V | V | `dashboard.view` |
| **Manajemen Barang** | V, C, U, D | V | V | V | `products.view`, `products.create`, `products.update`, `products.delete` |
| **Manajemen Kategori** | V, C, U, D | V | V | V | `categories.view`, `categories.create`, `categories.update`, `categories.delete` |
| **Manajemen Pemasok** | V, C, U, D | V | V | V | `suppliers.view`, `suppliers.create`, `suppliers.update`, `suppliers.delete` |
| **Transaksi Barang Masuk (`IN`)** | V, C | V, C | V | V | `transactions.view`, `transactions.in` |
| **Transaksi Barang Keluar (`OUT`)** | V, C | V, C | V | V | `transactions.view`, `transactions.out` |
| **Penyesuaian Stok (`ADJUSTMENT`)** | V, C | — | V, C | — | `stock_adjustments.view`, `stock_adjustments.create` |
| **Riwayat & Detail Transaksi** | V | V | V | V | `transactions.view` |
| **Reversal Transaksi (`REVERSED`)** | X | — | — | — | `transactions.reverse` |
| **Saldo Stok (`stock_balances`)** | V | V | V | V | `stock_balances.view` |
| **Laporan Inventaris & Ekspor** | V, E | — | V, E | — | `reports.view`, `reports.export` |
| **Manajemen Pengguna** | V, C, U, D | — | — | — | `users.view`, `users.create`, `users.update`, `users.delete` |
| **Manajemen Role & Permission** | V, C, U, D | — | — | — | `roles.view`, `roles.manage` |
| **Audit Log** | V | — | — | — | `audit_logs.view` |
| **Profil Pengguna Sendiri** | V, U | V, U | V, U | V, U | *(Authenticated user)* |
| **Pengaturan Sistem** | V, U | — | — | — | `settings.manage` |

*Catatan Konsistensi PRD Utama*: Tidak ada alur *multi-step approval* (seperti Manager menyetujui draft Petugas Gudang) pada versi 1.0 karena transaksi masuk/keluar oleh Petugas Gudang langsung berstatus `POSTED`. Koreksi kesalahan dilakukan melalui *Reversal* (Administrator) atau *Stock Adjustment* (Administrator/Manager).

---

## C. Application Sitemap

### C.1 Diagram Sitemap Aplikasi (Mermaid)

```mermaid
flowchart TD
    Auth["/login<br/>Halaman Login"] --> Guard{"Auth Guard<br/>(Sanctum Token)"}
    Guard -->|Valid| Layout["AppLayout<br/>(Sidebar + Topbar)"]

    Layout --> Dash["/<br/>Dashboard"]

    Layout --> InvGroup["Inventaris & Master Data"]
    InvGroup --> ProdList["/products<br/>Manajemen Barang"]
    ProdList --> ProdAdd["/products/create<br/>Tambah Barang"]
    ProdList --> ProdDetail["/products/:id<br/>Detail Barang"]
    ProdDetail --> ProdEdit["/products/:id/edit<br/>Edit Barang"]
    InvGroup --> CatList["/categories<br/>Manajemen Kategori"]
    InvGroup --> SupList["/suppliers<br/>Manajemen Pemasok"]

    Layout --> TrxGroup["Transaksi Stok"]
    TrxGroup --> TrxIn["/transactions/in<br/>Barang Masuk"]
    TrxIn --> TrxInDetail["/transactions/in/:id<br/>Detail Barang Masuk"]
    TrxGroup --> TrxOut["/transactions/out<br/>Barang Keluar"]
    TrxOut --> TrxOutDetail["/transactions/out/:id<br/>Detail Barang Keluar"]
    TrxGroup --> TrxAdj["/transactions/adjustment<br/>Penyesuaian Stok"]
    TrxGroup --> TrxHist["/transactions<br/>Riwayat Transaksi"]
    TrxHist --> TrxDetail["/transactions/:id<br/>Detail Transaksi"]

    Layout --> RepGroup["Laporan & Analitik"]
    RepGroup --> Reports["/reports<br/>Laporan Inventaris"]

    Layout --> AdmGroup["Administrasi Sistem"]
    AdmGroup --> Users["/users<br/>Manajemen Pengguna"]
    AdmGroup --> Roles["/roles<br/>Manajemen Role & Permission"]
    AdmGroup --> Audit["/audit-logs<br/>Audit Log"]
    AdmGroup --> Settings["/settings<br/>Pengaturan"]

    Layout --> UserMenu["Menu Profil Topbar"]
    UserMenu --> Profile["/profile<br/>Profil Pengguna"]
```

### C.2 Struktur Navigasi (Sidebar, Topbar, Breadcrumb)

1. **Sidebar (Navigasi Utama Kiri)**
   - Lebar tetap `256px` pada desktop (dapat di-*collapse* menjadi `72px` ikon saja) dan berupa *slide-over drawer* pada layar mobile (`< 1024px`).
   - Dikelompokkan menjadi 4 bagian logis berdasarkan fungsi bisnis, dan **hanya merender menu sesuai permission user**:
     - **Utama**: Dashboard (`/`)
     - **Master Data**: Manajemen Barang (`/products`), Kategori (`/categories`), Pemasok (`/suppliers`)
     - **Transaksi**: Barang Masuk (`/transactions/in`), Barang Keluar (`/transactions/out`), Penyesuaian Stok (`/transactions/adjustment`), Riwayat Transaksi (`/transactions`)
     - **Laporan & Sistem**: Laporan Inventaris (`/reports`), Manajemen Pengguna (`/users`), Role & Permission (`/roles`), Audit Log (`/audit-logs`), Pengaturan (`/settings`)
2. **Topbar (Header Atas)**
   - **Kiri**: Tombol toggle sidebar (desktop/mobile) + **Breadcrumb** dinamis yang menunjukkan hierarki lokasi halaman saat ini (contoh: `Transaksi > Riwayat Transaksi > TRX-OUT-20261208-0001`).
   - **Kanan**: Badge peran aktif pengguna (misal `Petugas Gudang`), dropdown menu pengguna (berisi tautan ke **Profil Pengguna** `/profile`, **Pengaturan** `/settings` bagi Admin, dan tombol **Logout**).
3. **Hubungan Antarhalaman**
   - Klik nama barang pada tabel **Manajemen Barang** (`/products`) atau widget **Stok Minimum** di Dashboard mengarahkan ke **Detail Barang** (`/products/:id`), yang menampilkan histori mutasi barang tersebut dan tombol pintas ke Edit Barang (`/products/:id/edit`).
   - Setelah berhasil submit form **Barang Masuk** (`/transactions/in`) atau **Barang Keluar** (`/transactions/out`), sistem mengarahkan ke **Detail Transaksi Barang Masuk** (`/transactions/in/:id`) atau **Detail Transaksi Barang Keluar** (`/transactions/out/:id`).
   - Dari **Riwayat Transaksi** (`/transactions`), klik nomor transaksi membuka **Detail Transaksi** (`/transactions/:id`), yang juga dapat diakses untuk melihat transaksi tipe `IN`, `OUT`, maupun `ADJUSTMENT`.

---

## D. Detailed Page Specification

Setiap halaman berikut didefinisikan secara konkret dengan 14 atribut implementasi agar tidak ada ambiguitas selama pengembangan.

### D.1 Halaman Login (`/login`)
1. **Tujuan halaman**: Mengautentikasi pengguna sebelum mengakses sistem dan memperoleh token akses Sanctum beserta profil role/permission.
2. **Pengguna yang dapat mengakses**: Publik (pengguna belum terautentikasi; pengguna yang sudah login otomatis di-*redirect* ke `/`).
3. **Layout dan struktur halaman**: *Centered single-card layout* di tengah layar (`max-w-md`), latar belakang netral (`slate-50`), logo dan nama aplikasi di atas kartu, form login di dalam kartu putih.
4. **Komponen UI**: `Card`, `FormField` (Email, Password dengan tombol toggle *show/hide*), `Button` (Primary Submit), `Alert` (inline error banner).
5. **Informasi yang ditampilkan**: Judul sistem ("Sistem Informasi Manajemen Inventaris"), subtitle instruksi login, label input email & password, pesan error validasi atau autentikasi.
6. **Tombol dan aksi yang tersedia**: Tombol "Masuk" (submit form), tombol ikon mata untuk menampilkan/menyembunyikan password.
7. **Interaksi pengguna**: Pengguna mengisi email & password -> menekan Enter atau klik "Masuk" -> sistem mengirim request login -> menyimpan token dan profil user -> mengarahkan ke `/` (Dashboard).
8. **Validasi input**: `email`: wajib diisi, format email valid; `password`: wajib diisi, minimal 6 karakter. Validasi dijalankan dengan Zod sebelum API dipanggil.
9. **Loading state**: Tombol "Masuk" menampilkan spinner, teks berubah menjadi "Memverifikasi...", dan seluruh input di-*disable* selama request berlangsung.
10. **Empty state**: Tidak berlaku (form awal selalu kosong).
11. **Error state**:
    - Kredensial salah (`401`/`422`): Banner merah di atas form ("Email atau kata sandi tidak valid.").
    - Akun nonaktif (`403`): Banner peringatan ("Akun Anda dinonaktifkan. Hubungi Administrator.").
    - Terlalu banyak percobaan (`429`): Banner peringatan rate limit ("Terlalu banyak percobaan login. Coba lagi dalam 1 menit.").
12. **Success feedback**: Redirect instan ke Dashboard (`/`) dengan toast sambutan ("Selamat datang kembali, [Nama]!").
13. **Konfirmasi tindakan penting**: Tidak diperlukan.
14. **API endpoint yang digunakan**: `POST /api/v1/auth/login`.

---

### D.2 Halaman Dashboard (`/`)
1. **Tujuan halaman**: Menyajikan ringkasan kondisi stok terkini, peringatan barang stok minimum, serta tren dan aktivitas transaksi terbaru.
2. **Pengguna yang dapat mengakses**: Semua role terautentikasi (`administrator`, `petugas_gudang`, `manager`, `viewer`).
3. **Layout dan struktur halaman**: `AppLayout` -> `PageHeader` -> Baris 1: Grid 4 `StatCard` (atau 6 KPI ringkas) -> Baris 2: Grafik Transaksi (2/3 lebar) + Widget Stok Minimum (1/3 lebar) -> Baris 3: Tabel Aktivitas Transaksi Terbaru.
4. **Komponen UI**: `PageHeader`, `StatCard`, `FilterBar` (periode grafik: 7 Hari / 30 Hari / 12 Bulan), `ResponsiveContainer` + `AreaChart`/`BarChart` (Recharts), `DataTable` ringkas, `StatusBadge`, `LoadingSkeleton`, `EmptyState`.
5. **Informasi yang ditampilkan**: Total jenis barang aktif, total kuantitas stok fisik, jumlah kategori, jumlah pemasok aktif, total barang masuk & keluar pada periode terpilih, daftar barang dengan stok `<= minimum_stock`, 10 transaksi terakhir.
6. **Tombol dan aksi yang tersedia**: Filter periode grafik, tombol pintas "Catat Barang Masuk" & "Catat Barang Keluar" (khusus `administrator` dan `petugas_gudang`), tautan "Lihat Semua" ke `/products` dan `/transactions`.
7. **Interaksi pengguna**: Mengubah dropdown periode grafik akan memicu ulang query grafik via TanStack Query; klik item pada widget stok minimum mengarahkan ke `/products/:id`; klik transaksi terbaru mengarahkan ke `/transactions/:id`.
8. **Validasi input**: Parameter query `period` harus salah satu dari `7d`, `30d`, `12m`.
9. **Loading state**: `LoadingSkeleton` berbentuk persegi panjang pada setiap `StatCard`, area grafik, dan baris tabel.
10. **Empty state**: Jika belum ada barang atau transaksi, tampilkan `EmptyState` informatif ("Belum ada aktivitas transaksi pada periode ini") beserta tombol aksi jika user berhak.
11. **Error state**: Banner error dengan tombol "Muat Ulang" (`refetch()`).
12. **Success feedback**: Data ter-render halus tanpa pop-up tambahan.
13. **Konfirmasi tindakan penting**: Tidak ada aksi destruktif di halaman ini.
14. **API endpoint yang digunakan**: `GET /api/v1/dashboard/summary`, `GET /api/v1/dashboard/low-stock`, `GET /api/v1/dashboard/transaction-chart?period=30d`.

---

### D.3 Halaman Manajemen Barang (`/products`)
1. **Tujuan halaman**: Menampilkan daftar seluruh master barang beserta saldo stok terkini, pencarian, filter, pengurutan, dan navigasi ke pengelolaan barang.
2. **Pengguna yang dapat mengakses**: Semua role terautentikasi (melihat). Tombol Tambah/Edit/Nonaktifkan hanya untuk `administrator`.
3. **Layout dan struktur halaman**: `PageHeader` (judul + tombol "+ Tambah Barang") -> `FilterBar` (pencarian SKU/nama, dropdown kategori, dropdown status aktif/stok) -> `DataTable` -> `Pagination`.
4. **Komponen UI**: `PageHeader`, `SearchInput` (debounce 300ms), `FilterBar`, `DataTable` (sortable columns), `StatusBadge` (Aktif/Nonaktif & Aman/Stok Rendah/Habis), `Pagination`, `ConfirmDialog`, `LoadingSkeleton`, `EmptyState`.
5. **Informasi yang ditampilkan**: Kolom SKU, Nama Barang, Kategori, Satuan, Stok Terkini, Minimum Stock, Status Stok, Status Aktif, dan kolom Aksi.
6. **Tombol dan aksi yang tersedia**: "+ Tambah Barang" (Admin), ikon "Detail" (`/products/:id`), ikon "Edit" (`/products/:id/edit`, Admin), ikon "Nonaktifkan/Aktifkan" (Admin).
7. **Interaksi pengguna**: Mengetik di `SearchInput` atau mengubah filter langsung memperbarui URL query params dan memanggil ulang API halaman 1; klik header kolom untuk sorting (`name`, `sku`, `stock`, `created_at`).
8. **Validasi input**: Query `per_page` dibatasi `10`, `15`, `25`, `50`, `100`.
9. **Loading state**: Skeleton tabel 8 baris saat fetch awal atau transisi filter.
10. **Empty state**: `EmptyState` dengan pesan "Tidak ada barang yang cocok dengan filter" dan tombol "Reset Filter".
11. **Error state**: Alert error dengan tombol coba lagi.
12. **Success feedback**: Toast hijau saat status aktif/nonaktif barang berhasil diubah.
13. **Konfirmasi tindakan penting**: Klik "Nonaktifkan Barang" memunculkan `ConfirmDialog` ("Nonaktifkan barang [SKU - Nama]? Barang nonaktif tidak dapat dipilih pada transaksi baru, namun riwayat tetap tersimpan.").
14. **API endpoint yang digunakan**: `GET /api/v1/products`, `GET /api/v1/categories`, `DELETE /api/v1/products/{id}`.

---

### D.4 Halaman Tambah Barang (`/products/create`)
1. **Tujuan halaman**: Menambahkan item master barang baru ke sistem beserta inisialisasi saldo stok awal `0`.
2. **Pengguna yang dapat mengakses**: Hanya `administrator`.
3. **Layout dan struktur halaman**: `PageHeader` dengan tombol "Kembali ke Daftar Barang" -> Form 2 kolom di dalam `Card` (`max-w-3xl`).
4. **Komponen UI**: `PageHeader`, `FormField` (SKU, Nama Barang, Kategori Select, Satuan, Minimum Stock, Deskripsi, Toggle Status Aktif), `Button` (Batal, Simpan Barang).
5. **Informasi yang ditampilkan**: Field input terstruktur dengan tanda `*` untuk field wajib dan helper text pada `minimum_stock` ("Sistem akan memberi peringatan jika stok mencapai atau di bawah angka ini").
6. **Tombol dan aksi yang tersedia**: "Batal" (kembali ke `/products`), "Simpan Barang" (submit).
7. **Interaksi pengguna**: Mengisi form -> validasi Zod real-time -> klik Simpan -> redirect ke `/products/:id` atau `/products`.
8. **Validasi input**:
   - `sku`: wajib, string, maks 64 karakter, alfanumerik/dash/underscore, unik di database.
   - `name`: wajib, string, maks 200 karakter.
   - `category_id`: wajib, harus ID kategori valid.
   - `unit`: wajib, string, maks 30 karakter (misal: `pcs`, `unit`, `box`, `kg`, `rim`).
   - `minimum_stock`: wajib, integer `>= 0`.
   - `description`: opsional, teks.
9. **Loading state**: Tombol submit disabled + spinner; dropdown kategori menampilkan placeholder "Memuat kategori..." saat fetch.
10. **Empty state**: Jika belum ada kategori sama sekali, tampilkan banner peringatan dengan tautan ke `/categories`.
11. **Error state**: Validasi backend `422` (misal SKU sudah terpakai) dipetakan langsung ke pesan error di bawah field terkait.
12. **Success feedback**: Toast "Barang [Nama] berhasil ditambahkan." dan redirect ke `/products`.
13. **Konfirmasi tindakan penting**: Jika form sudah diubah (*dirty*) dan user klik Batal, tampilkan `ConfirmDialog` ("Perubahan belum disimpan. Yakin ingin keluar?").
14. **API endpoint yang digunakan**: `GET /api/v1/categories`, `POST /api/v1/products`.

---

### D.5 Halaman Edit Barang (`/products/:id/edit`)
1. **Tujuan halaman**: Memperbarui informasi master data barang yang sudah ada (tanpa mengubah saldo stok secara langsung).
2. **Pengguna yang dapat mengakses**: Hanya `administrator`.
3. **Layout dan struktur halaman**: Identik dengan `/products/create`, ditambah *read-only info banner* yang menampilkan "Stok Terkini: [X] [satuan] (Perubahan stok hanya dapat dilakukan melalui Transaksi atau Penyesuaian Stok)".
4. **Komponen UI**: Sama dengan Tambah Barang + `Alert` info stok *read-only*.
5. **Informasi yang ditampilkan**: Data barang saat ini yang sudah terisi otomatis (*pre-filled*) pada form.
6. **Tombol dan aksi yang tersedia**: "Batal" (kembali ke `/products/:id`), "Simpan Perubahan".
7. **Interaksi pengguna**: Halaman memuat detail barang -> mengisi form -> user mengubah field -> submit `PUT`.
8. **Validasi input**: Sama seperti Tambah Barang; pengecekan unik `sku` mengabaikan ID barang yang sedang diedit.
9. **Loading state**: `LoadingSkeleton` form saat memuat data awal produk; spinner pada tombol Simpan saat submit.
10. **Empty state**: Jika ID barang tidak ditemukan (`404`), tampilkan halaman not-found dengan tombol kembali ke `/products`.
11. **Error state**: Pemetaan error `422` ke masing-masing input atau toast error jaringan.
12. **Success feedback**: Toast "Data barang berhasil diperbarui." dan redirect ke `/products/:id`.
13. **Konfirmasi tindakan penting**: Konfirmasi jika meninggalkan form yang belum disimpan.
14. **API endpoint yang digunakan**: `GET /api/v1/products/{id}`, `GET /api/v1/categories`, `PUT /api/v1/products/{id}`.

---

### D.6 Halaman Detail Barang (`/products/:id`)
1. **Tujuan halaman**: Menampilkan informasi lengkap satu barang, status saldo stok terkini, serta kartu stok / riwayat mutasi transaksi yang melibatkan barang tersebut.
2. **Pengguna yang dapat mengakses**: Semua role terautentikasi.
3. **Layout dan struktur halaman**: `PageHeader` (Nama barang, SKU, tombol Edit bagi Admin) -> Grid 2 bagian atas (Kartu Informasi Barang + Kartu Ringkasan Stok & Status) -> Bagian bawah: Tabel Riwayat Mutasi Barang tersebut.
4. **Komponen UI**: `PageHeader`, `Card`, `StatusBadge`, `DataTable`, `Pagination`, `LoadingSkeleton`, `EmptyState`.
5. **Informasi yang ditampilkan**: SKU, Nama, Kategori, Satuan, Deskripsi, Status Aktif, Stok Terkini, Minimum Stock, Status Kecukupan Stok, Tanggal dibuat/diperbarui, serta daftar mutasi (`transaction_number`, tipe `IN`/`OUT`/`ADJUSTMENT`, kuantitas, tanggal, pencatat).
6. **Tombol dan aksi yang tersedia**: "Kembali", "Edit Barang" (Admin), "Nonaktifkan" (Admin), tautan ke `/transactions/:id` pada setiap baris mutasi.
7. **Interaksi pengguna**: User dapat menelusuri histori keluar/masuk barang per halaman; klik nomor transaksi membuka `/transactions/:id`.
8. **Validasi input**: Parameter `:id` harus numerik valid.
9. **Loading state**: Skeleton kartu detail dan tabel mutasi.
10. **Empty state**: Pada tabel mutasi: "Belum ada transaksi yang melibatkan barang ini."
11. **Error state**: State `404` ("Barang tidak ditemukan") atau error server.
12. **Success feedback**: Toast jika status barang diubah dari halaman ini.
13. **Konfirmasi tindakan penting**: `ConfirmDialog` jika Admin menekan tombol Nonaktifkan Barang.
14. **API endpoint yang digunakan**: `GET /api/v1/products/{id}`, `GET /api/v1/transactions?product_id={id}`.

---

### D.7 Halaman Manajemen Kategori (`/categories`)
1. **Tujuan halaman**: Mengelola daftar kategori barang sebagai klasifikasi master data.
2. **Pengguna yang dapat mengakses**: Semua role (melihat). Tambah/Edit/Hapus hanya untuk `administrator`.
3. **Layout dan struktur halaman**: `PageHeader` (judul + tombol "+ Tambah Kategori") -> `SearchInput` -> `DataTable` daftar kategori + Modal form Tambah/Edit Kategori.
4. **Komponen UI**: `PageHeader`, `SearchInput`, `DataTable`, `Modal` (untuk Create/Edit kategori), `FormField`, `ConfirmDialog`, `EmptyState`, `LoadingSkeleton`.
5. **Informasi yang ditampilkan**: Nama Kategori, Deskripsi, Jumlah Barang Terkait (`products_count`), Tanggal Dibuat, dan Aksi.
6. **Tombol dan aksi yang tersedia**: "+ Tambah Kategori" (Admin), "Edit" (Admin), "Hapus" (Admin).
7. **Interaksi pengguna**: Klik "+ Tambah Kategori" atau "Edit" membuka `Modal`; submit memperbarui daftar secara otomatis via invalidasi cache TanStack Query.
8. **Validasi input**: `name`: wajib, maks 100 karakter, unik (case-insensitive check di backend); `description`: opsional.
9. **Loading state**: Skeleton tabel saat memuat; tombol simpan pada modal menampilkan spinner.
10. **Empty state**: "Belum ada kategori barang. Tambahkan kategori pertama Anda."
11. **Error state**:
    - Duplikat nama (`422`): Pesan error di bawah input Nama Kategori.
    - Hapus kategori yang masih dipakai produk (`422`): Toast/Alert error ("Kategori tidak dapat dihapus karena masih digunakan oleh [N] barang.").
12. **Success feedback**: Toast "Kategori berhasil ditambahkan/diperbarui/dihapus."
13. **Konfirmasi tindakan penting**: Klik Hapus membuka `ConfirmDialog` ("Yakin ingin menghapus kategori [Nama]?").
14. **API endpoint yang digunakan**: `GET /api/v1/categories`, `POST /api/v1/categories`, `PUT /api/v1/categories/{id}`, `DELETE /api/v1/categories/{id}`.

---

### D.8 Halaman Manajemen Pemasok (`/suppliers`)
1. **Tujuan halaman**: Mengelola data vendor/pemasok untuk keperluan pencatatan transaksi barang masuk.
2. **Pengguna yang dapat mengakses**: Semua role (melihat). Tambah/Edit/Nonaktifkan hanya untuk `administrator`.
3. **Layout dan struktur halaman**: `PageHeader` (judul + tombol "+ Tambah Pemasok") -> `FilterBar` (cari nama/kontak + filter status aktif) -> `DataTable` -> `Pagination` -> `Modal` Form Pemasok.
4. **Komponen UI**: `PageHeader`, `SearchInput`, `DataTable`, `StatusBadge`, `Modal` form, `ConfirmDialog`, `Pagination`, `EmptyState`, `LoadingSkeleton`.
5. **Informasi yang ditampilkan**: Nama Pemasok, Contact Person, Nomor Telepon, Email, Alamat, Status Aktif, Jumlah Transaksi Masuk terkait.
6. **Tombol dan aksi yang tersedia**: "+ Tambah Pemasok" (Admin), "Edit" (Admin), "Nonaktifkan/Hapus" (Admin).
7. **Interaksi pengguna**: Pencarian real-time; membuka modal tambah/edit; menyimpan data pemasok.
8. **Validasi input**: `name`: wajib, maks 150 karakter; `contact_person`: opsional, maks 100 karakter; `phone`: opsional, format nomor telepon valid maks 30 karakter; `email`: opsional, format email valid; `address`: opsional.
9. **Loading state**: Skeleton tabel dan loading state tombol submit modal.
10. **Empty state**: "Belum ada data pemasok terdaftar."
11. **Error state**: Error validasi field pada modal atau toast error jika pemasok yang memiliki riwayat transaksi dicoba dihapus permanen.
12. **Success feedback**: Toast "Data pemasok berhasil disimpan."
13. **Konfirmasi tindakan penting**: `ConfirmDialog` sebelum menonaktifkan/menghapus pemasok.
14. **API endpoint yang digunakan**: `GET /api/v1/suppliers`, `POST /api/v1/suppliers`, `PUT /api/v1/suppliers/{id}`, `DELETE /api/v1/suppliers/{id}`.

---

### D.9 Halaman Barang Masuk (`/transactions/in`)
1. **Tujuan halaman**: Mencatat transaksi penerimaan barang dari pemasok yang secara otomatis menambah saldo stok barang secara atomik.
2. **Pengguna yang dapat mengakses**: `administrator` dan `petugas_gudang`.
3. **Layout dan struktur halaman**: `PageHeader` -> Form 2 bagian: (1) Card Header Transaksi (Nomor Transaksi otomatis preview, Tanggal Transaksi, Pemasok, Catatan) dan (2) Card Daftar Item Barang Masuk (tabel dinamis multi-baris + tombol "+ Tambah Baris Barang") -> Panel Ringkasan & Tombol Submit.
4. **Komponen UI**: `PageHeader`, `FormField`, Select Pemasok, DatePicker/DateTime input, Dynamic Line-Item Builder (Select Barang, Input Kuantitas, Input Harga Satuan/`unit_cost` opsional, Input Catatan Item, tombol hapus baris), Ringkasan Total Item & Total Kuantitas, `ConfirmDialog`, `Button`.
5. **Informasi yang ditampilkan**: Preview prefix nomor transaksi (`Otomatis oleh sistem`), daftar pemasok aktif, daftar barang aktif beserta stok saat ini, subtotal kuantitas dan estimasi nilai per baris.
6. **Tombol dan aksi yang tersedia**: "+ Tambah Baris", "Hapus Baris", "Reset Form", "Simpan Transaksi Barang Masuk".
7. **Interaksi pengguna**: Memilih pemasok (opsional) -> menambah satu atau beberapa baris barang -> memasukkan kuantitas (`>= 1`) -> klik Simpan -> muncul modal konfirmasi ringkasan -> konfirmasi -> redirect ke `/transactions/in/:id`.
8. **Validasi input**:
   - `items`: wajib array minimal 1 item; tidak boleh memilih `product_id` duplikat dalam satu form (atau digabung otomatis / dicegah dengan peringatan).
   - `items.*.product_id`: wajib dipilih, produk aktif.
   - `items.*.quantity`: wajib integer `> 0`.
   - `items.*.unit_cost`: opsional, angka `>= 0`.
   - `transaction_date`: wajib, tidak melebihi waktu sekarang (atau tanggal valid).
9. **Loading state**: Dropdown barang/pemasok menampilkan skeleton/loading; tombol konfirmasi pada modal disabled dengan spinner saat `POST` berlangsung.
10. **Empty state**: Jika belum ada barang aktif, tampilkan informasi agar Admin menambahkan barang terlebih dahulu.
11. **Error state**: Inline validation error per baris item; toast/banner merah jika API mengembalikan `422` atau `500`.
12. **Success feedback**: Toast "Transaksi Barang Masuk [TRX-IN-...] berhasil disimpan dan stok telah diperbarui."
13. **Konfirmasi tindakan penting**: Wajib `ConfirmDialog` sebelum submit akhir yang merangkum Pemasok, Jumlah Jenis Barang, dan Total Kuantitas yang akan ditambahkan ke stok.
14. **API endpoint yang digunakan**: `GET /api/v1/suppliers?is_active=1`, `GET /api/v1/products?is_active=1`, `POST /api/v1/transactions/in`.

---

### D.10 Halaman Detail Transaksi Barang Masuk (`/transactions/in/:id`)
1. **Tujuan halaman**: Menampilkan bukti/detail lengkap satu transaksi penerimaan barang (`IN`) beserta rincian penambahan stoknya.
2. **Pengguna yang dapat mengakses**: Semua role terautentikasi (`administrator`, `petugas_gudang`, `manager`, `viewer`).
3. **Layout dan struktur halaman**: `PageHeader` (Nomor transaksi, `StatusBadge`, tombol Reversal bagi Admin) -> Card Metadata Transaksi -> `DataTable` Rincian Item Barang Masuk -> Log/Status Reversal (jika berstatus `REVERSED`).
4. **Komponen UI**: `PageHeader`, `Card`, `StatusBadge`, `DataTable`, `ConfirmDialog` (untuk modal alasan reversal), `LoadingSkeleton`.
5. **Informasi yang ditampilkan**: Nomor transaksi, Tipe (`IN`), Status (`POSTED` / `REVERSED`), Tanggal Transaksi, Nama Pemasok, Nama Petugas Pencatat, Catatan Header, Tabel item (SKU, Nama Barang, Satuan, Kuantitas Masuk, Biaya Satuan, Catatan Item).
6. **Tombol dan aksi yang tersedia**: "Kembali ke Riwayat", "Catat Barang Masuk Lagi" (Admin/Petugas Gudang), "Reverse Transaksi" (khusus `administrator` jika status masih `POSTED`).
7. **Interaksi pengguna**: Melihat detail item; klik nama barang menuju `/products/:id`; Admin dapat menekan "Reverse Transaksi" dan mengisi alasan pembatalan.
8. **Validasi input**: Jika melakukan reversal, `reason` wajib diisi minimal 5 karakter.
9. **Loading state**: Skeleton header dan tabel item.
10. **Empty state**: Jika ID bukan transaksi tipe `IN` atau tidak ditemukan (`404`), tampilkan pesan tidak ditemukan.
11. **Error state**: Jika reversal gagal karena stok barang saat ini sudah terlanjur keluar sehingga tidak cukup untuk dikurangi (`422`), tampilkan `Alert` error yang jelas.
12. **Success feedback**: Toast "Transaksi berhasil di-reverse dan saldo stok telah dikembalikan."
13. **Konfirmasi tindakan penting**: `ConfirmDialog` wajib disertai input alasan sebelum mengeksekusi Reversal.
14. **API endpoint yang digunakan**: `GET /api/v1/transactions/{id}`, `POST /api/v1/transactions/{id}/reverse`.

---

### D.11 Halaman Barang Keluar (`/transactions/out`)
1. **Tujuan halaman**: Mencatat pengeluaran barang dari inventaris dengan validasi ketat ketersediaan stok (*prevent negative stock*).
2. **Pengguna yang dapat mengakses**: `administrator` dan `petugas_gudang`.
3. **Layout dan struktur halaman**: `PageHeader` -> Card Header Transaksi (Nomor Transaksi otomatis, Tanggal Transaksi, Catatan/Tujuan) -> Card Daftar Item Barang Keluar (multi-baris dengan indikator **Stok Tersedia** *real-time* per baris) -> Panel Ringkasan & Submit.
4. **Komponen UI**: `PageHeader`, `FormField`, Dynamic Line-Item Builder (Select Barang menampilkan sisa stok, badge "Tersedia: X unit", input Kuantitas Keluar, input Catatan), `Alert` peringatan jika kuantitas melebihi stok, `ConfirmDialog`, `Button`.
5. **Informasi yang ditampilkan**: Daftar barang aktif dengan stok `> 0`, saldo stok tersedia per item yang dipilih, sisa stok setelah dikurangi (preview), total item & kuantitas keluar.
6. **Tombol dan aksi yang tersedia**: "+ Tambah Baris", "Hapus Baris", "Reset Form", "Simpan Transaksi Barang Keluar".
7. **Interaksi pengguna**: Memilih barang -> sistem langsung menampilkan stok tersedia -> mengisi kuantitas -> jika melebihi stok, input berubah merah dan tombol submit memblokir pengiriman -> klik Simpan -> konfirmasi -> redirect ke `/transactions/out/:id`.
8. **Validasi input**:
   - `items`: wajib minimal 1 baris, tidak boleh duplikat `product_id`.
   - `items.*.quantity`: integer `> 0` dan `<= available_stock`.
   - Validasi akhir tetap ditegakkan ulang di backend dengan *row-level lock* (`SELECT ... FOR UPDATE`).
9. **Loading state**: Spinner pada tombol konfirmasi saat memproses `POST /api/v1/transactions/out`.
10. **Empty state**: Jika seluruh barang stoknya `0`, tampilkan banner informasi ("Tidak ada barang dengan stok tersedia untuk dikeluarkan").
11. **Error state**: Jika antara waktu muat halaman dan waktu submit ada user lain yang menghabiskan stok (*race condition*), backend mengembalikan HTTP `422` ("Stok [Nama Barang] tidak mencukupi. Tersedia: X, diminta: Y.") yang ditampilkan sebagai banner error dan memicu *refetch* stok terbaru.
12. **Success feedback**: Toast "Transaksi Barang Keluar [TRX-OUT-...] berhasil dicatat."
13. **Konfirmasi tindakan penting**: Wajib `ConfirmDialog` sebelum submit yang merangkum daftar barang dan total kuantitas yang akan dikurangi dari stok.
14. **API endpoint yang digunakan**: `GET /api/v1/products?is_active=1`, `POST /api/v1/transactions/out`.

---

### D.12 Halaman Detail Transaksi Barang Keluar (`/transactions/out/:id`)
1. **Tujuan halaman**: Menampilkan rincian transaksi pengeluaran barang (`OUT`) yang telah diposting atau di-reverse.
2. **Pengguna yang dapat mengakses**: Semua role terautentikasi.
3. **Layout dan struktur halaman**: `PageHeader` (Nomor transaksi, `StatusBadge`, tombol Reversal bagi Admin) -> Card Metadata Transaksi -> `DataTable` Rincian Item Barang Keluar -> Info Reversal (jika ada).
4. **Komponen UI**: `PageHeader`, `Card`, `StatusBadge`, `DataTable`, `ConfirmDialog`, `LoadingSkeleton`.
5. **Informasi yang ditampilkan**: Nomor transaksi, Tipe (`OUT`), Status (`POSTED`/`REVERSED`), Tanggal Transaksi, Petugas Pencatat, Catatan/Tujuan, Tabel item (SKU, Nama Barang, Satuan, Kuantitas Keluar, Catatan Item).
6. **Tombol dan aksi yang tersedia**: "Kembali ke Riwayat", "Catat Barang Keluar Lagi" (Admin/Petugas Gudang), "Reverse Transaksi" (khusus `administrator` jika `POSTED`).
7. **Interaksi pengguna**: Melihat detail barang keluar; klik item untuk ke `/products/:id`; Admin dapat melakukan reversal (mengembalikan stok ke `stock_balances`).
8. **Validasi input**: Alasan reversal wajib diisi saat Admin membatalkan transaksi.
9. **Loading state**: Skeleton kartu dan tabel.
10. **Empty state**: Pesan `404` jika transaksi tidak ditemukan atau bukan tipe `OUT`.
11. **Error state**: Banner error jika gagal memuat data atau gagal reversal.
12. **Success feedback**: Toast "Transaksi barang keluar berhasil di-reverse dan stok telah dikembalikan."
13. **Konfirmasi tindakan penting**: `ConfirmDialog` dengan input alasan wajib sebelum reversal.
14. **API endpoint yang digunakan**: `GET /api/v1/transactions/{id}`, `POST /api/v1/transactions/{id}/reverse`.

---

### D.13 Halaman Penyesuaian Stok / Stock Adjustment (`/transactions/adjustment`)
1. **Tujuan halaman**: Memungkinkan Administrator dan Manager melakukan koreksi saldo stok (*stock opname* / barang rusak / hilang) dengan alasan wajib dan jejak audit lengkap.
2. **Pengguna yang dapat mengakses**: `administrator` dan `manager`.
3. **Layout dan struktur halaman**: `PageHeader` -> Form Penyesuaian Stok (`max-w-2xl`) + Tabel Riwayat Penyesuaian Terbaru di bawahnya.
4. **Komponen UI**: `PageHeader`, `Card`, `FormField` (Select Barang, Read-only Stok Sebelumnya, Input Stok Setelah Penyesuaian, Indikator Selisih Otomatis, Textarea Alasan), `ConfirmDialog`, `DataTable` riwayat adjustment.
5. **Informasi yang ditampilkan**: Stok sistem saat ini (`quantity_before`), stok hasil hitung fisik (`quantity_after`), selisih (`difference` dengan warna hijau jika `+` dan merah jika `-`), daftar penyesuaian sebelumnya.
6. **Tombol dan aksi yang tersedia**: "Simpan Penyesuaian Stok", "Reset".
7. **Interaksi pengguna**: Memilih barang -> sistem menampilkan `quantity_before` -> mengisi `quantity_after` -> sistem menghitung `difference` secara langsung -> mengisi alasan -> klik Simpan -> konfirmasi -> stok & tabel riwayat ter-update.
8. **Validasi input**: `product_id`: wajib; `quantity_after`: wajib integer `>= 0` dan tidak boleh sama dengan `quantity_before`; `reason`: wajib teks minimal 5 karakter.
9. **Loading state**: Loading spinner pada tombol simpan; skeleton pada tabel riwayat adjustment.
10. **Empty state**: Pada tabel riwayat: "Belum ada catatan penyesuaian stok."
11. **Error state**: Banner error jika validasi backend gagal (`422`).
12. **Success feedback**: Toast "Penyesuaian stok untuk [Nama Barang] berhasil disimpan."
13. **Konfirmasi tindakan penting**: `ConfirmDialog` menampilkan perbandingan `Stok Sebelum -> Stok Sesudah (Selisih)` dan alasan sebelum dieksekusi.
14. **API endpoint yang digunakan**: `GET /api/v1/products?is_active=1`, `GET /api/v1/stock-adjustments`, `POST /api/v1/transactions/adjustment`.

---

### D.14 Halaman Riwayat Transaksi (`/transactions`)
1. **Tujuan halaman**: Menyediakan pusat penelusuran seluruh transaksi inventaris (`IN`, `OUT`, `ADJUSTMENT`) dengan filter dan pencarian komprehensif.
2. **Pengguna yang dapat mengakses**: Semua role terautentikasi.
3. **Layout dan struktur halaman**: `PageHeader` -> `FilterBar` (pencarian nomor transaksi, filter tipe transaksi, filter rentang tanggal, filter status, filter pengguna) -> `DataTable` -> `Pagination`.
4. **Komponen UI**: `PageHeader`, `SearchInput`, `FilterBar`, `DataTable`, `StatusBadge` (Tipe: IN/OUT/ADJUSTMENT; Status: POSTED/REVERSED), `Pagination`, `LoadingSkeleton`, `EmptyState`.
5. **Informasi yang ditampilkan**: Nomor Transaksi, Tanggal Transaksi, Tipe, Pemasok (jika `IN`), Jumlah Jenis Item, Total Kuantitas, Pencatat (`user.name`), Status, Aksi.
6. **Tombol dan aksi yang tersedia**: Tombol "Lihat Detail" pada tiap baris, tombol pintas "+ Barang Masuk" & "+ Barang Keluar" (bagi Admin & Petugas Gudang).
7. **Interaksi pengguna**: Filter dan pencarian langsung memperbarui query API; klik baris atau nomor transaksi membuka `/transactions/:id`.
8. **Validasi input**: `start_date` tidak boleh lebih besar dari `end_date`.
9. **Loading state**: Skeleton tabel 10 baris.
10. **Empty state**: "Belum ada transaksi yang sesuai dengan filter."
11. **Error state**: Alert error dengan tombol "Coba Lagi".
12. **Success feedback**: Tidak ada toast khusus saat hanya membaca daftar.
13. **Konfirmasi tindakan penting**: Tidak ada di halaman daftar (aksi reversal dilakukan di halaman detail).
14. **API endpoint yang digunakan**: `GET /api/v1/transactions`, `GET /api/v1/users` (untuk opsi filter user bagi Admin/Manager).

---

### D.15 Halaman Detail Transaksi (`/transactions/:id`)
1. **Tujuan halaman**: Menampilkan informasi universal suatu transaksi berdasarkan ID-nya (baik `IN`, `OUT`, maupun `ADJUSTMENT`), termasuk dampak perubahan stoknya.
2. **Pengguna yang dapat mengakses**: Semua role terautentikasi.
3. **Layout dan struktur halaman**: `PageHeader` (Nomor Transaksi + Badge Tipe & Status + Tombol Aksi) -> Card Informasi Transaksi -> Card/Tabel Item & Perubahan Stok -> Bagian Audit/Reversal.
4. **Komponen UI**: `PageHeader`, `Card`, `StatusBadge`, `DataTable`, `ConfirmDialog` (modal reversal), `LoadingSkeleton`.
5. **Informasi yang ditampilkan**: Nomor transaksi, tipe, status, tanggal, pencatat, pemasok (jika `IN`), catatan, rincian barang dan kuantitas perubahan (`+X` untuk IN, `-X` untuk OUT, `before -> after` untuk ADJUSTMENT).
6. **Tombol dan aksi yang tersedia**: "Kembali ke Riwayat", "Reverse Transaksi" (hanya `administrator`, hanya untuk tipe `IN`/`OUT` berstatus `POSTED`).
7. **Interaksi pengguna**: Melihat rincian lengkap; Admin dapat melakukan reversal dengan mengisi alasan.
8. **Validasi input**: Alasan reversal wajib minimal 5 karakter.
9. **Loading state**: Skeleton detail.
10. **Empty state**: Halaman `404` jika transaksi tidak ditemukan.
11. **Error state**: Pesan error `422` jika reversal melanggar aturan stok non-negatif.
12. **Success feedback**: Toast "Transaksi berhasil di-reverse."
13. **Konfirmasi tindakan penting**: `ConfirmDialog` dengan input alasan sebelum reversal.
14. **API endpoint yang digunakan**: `GET /api/v1/transactions/{id}`, `POST /api/v1/transactions/{id}/reverse`.

---

### D.16 Halaman Laporan Inventaris (`/reports`)
1. **Tujuan halaman**: Menyediakan laporan posisi stok terkini dan laporan rekapitulasi transaksi berdasarkan periode dengan kemampuan ekspor Excel dan PDF.
2. **Pengguna yang dapat mengakses**: `administrator` dan `manager`.
3. **Layout dan struktur halaman**: `PageHeader` -> Tab Navigasi (`Laporan Stok` | `Laporan Transaksi`) -> `FilterBar` + Tombol Ekspor (`Export Excel` & `Export PDF`) -> Ringkasan Metrik Laporan -> `DataTable` Pratinjau Laporan.
4. **Komponen UI**: `PageHeader`, Tabs, `FilterBar` (Kategori & Status Stok pada tab Stok; Rentang Tanggal, Tipe Transaksi, Barang pada tab Transaksi), `Button` Ekspor Excel/PDF, `DataTable`, `Pagination`, `LoadingSkeleton`, `EmptyState`.
5. **Informasi yang ditampilkan**:
   - *Tab Stok*: SKU, Nama Barang, Kategori, Satuan, Stok Terkini, Minimum Stock, Status Stok.
   - *Tab Transaksi*: Nomor Transaksi, Tanggal, Tipe, Pemasok, Pencatat, Daftar Barang & Kuantitas, Status.
6. **Tombol dan aksi yang tersedia**: "Terapkan Filter", "Export Excel (.xlsx)", "Export PDF (.pdf)".
7. **Interaksi pengguna**: Mengubah tab atau filter memperbarui pratinjau tabel; klik Export memicu download file biner dari endpoint Laravel Excel / DomPDF sesuai filter aktif.
8. **Validasi input**: Pada tab transaksi, rentang tanggal `start_date <= end_date`.
9. **Loading state**: Tombol export menampilkan spinner ("Menyiapkan file...") selama file di-generate di backend.
10. **Empty state**: "Tidak ada data laporan untuk kriteria yang dipilih." (Tombol export di-*disable* jika data kosong).
11. **Error state**: Toast error jika gagal mengunduh file atau timeout.
12. **Success feedback**: File otomatis terunduh + toast "Laporan berhasil diunduh."
13. **Konfirmasi tindakan penting**: Tidak diperlukan.
14. **API endpoint yang digunakan**: `GET /api/v1/reports/stock`, `GET /api/v1/reports/stock/export?format=xlsx|pdf`, `GET /api/v1/reports/transactions`, `GET /api/v1/reports/transactions/export?format=xlsx|pdf`.

---

### D.17 Halaman Manajemen Pengguna (`/users`)
1. **Tujuan halaman**: Mengelola akun pengguna, menetapkan role, serta mengaktifkan atau menonaktifkan akses pengguna.
2. **Pengguna yang dapat mengakses**: Hanya `administrator`.
3. **Layout dan struktur halaman**: `PageHeader` (judul + tombol "+ Tambah Pengguna") -> `FilterBar` (cari nama/email, filter role, filter status) -> `DataTable` -> `Pagination` -> `Modal` Tambah/Edit Pengguna.
4. **Komponen UI**: `PageHeader`, `SearchInput`, `FilterBar`, `DataTable`, `StatusBadge`, `Modal`, `FormField`, `ConfirmDialog`, `LoadingSkeleton`, `EmptyState`.
5. **Informasi yang ditampilkan**: Nama, Email, Role, Status (`Aktif`/`Nonaktif`), Tanggal Terdaftar, Aksi.
6. **Tombol dan aksi yang tersedia**: "+ Tambah Pengguna", "Edit", "Nonaktifkan / Aktifkan".
7. **Interaksi pengguna**: Membuka modal untuk membuat user baru atau mengedit nama, email, role, serta reset password opsional.
8. **Validasi input**: `name`: wajib, maks 150 karakter; `email`: wajib, email valid, unik; `role_id`: wajib valid; `password`: wajib saat create (min 8 karakter), opsional saat update.
9. **Loading state**: Skeleton tabel dan spinner tombol modal.
10. **Empty state**: "Tidak ada pengguna yang cocok dengan filter."
11. **Error state**: Pesan `422` jika email sudah terdaftar atau jika Admin mencoba menonaktifkan akunnya sendiri.
12. **Success feedback**: Toast "Data pengguna berhasil disimpan."
13. **Konfirmasi tindakan penting**: `ConfirmDialog` saat menonaktifkan pengguna ("Pengguna yang dinonaktifkan akan langsung kehilangan akses sesi aktifnya.").
14. **API endpoint yang digunakan**: `GET /api/v1/users`, `GET /api/v1/roles`, `POST /api/v1/users`, `PUT /api/v1/users/{id}`, `DELETE /api/v1/users/{id}`.

---

### D.18 Halaman Manajemen Role dan Permission (`/roles`)
1. **Tujuan halaman**: Melihat daftar role sistem dan mengatur pemetaan permission per role menggunakan Spatie Laravel Permission.
2. **Pengguna yang dapat mengakses**: Hanya `administrator`.
3. **Layout dan struktur halaman**: `PageHeader` -> Layout 2 panel: Panel Kiri daftar Role (`administrator`, `petugas_gudang`, `manager`, `viewer` + tombol "+ Tambah Role" opsional) dan Panel Kanan Matriks Checkbox Permission yang dikelompokkan per modul.
4. **Komponen UI**: `PageHeader`, `Card`, Checkbox Group per Modul, `Badge` jumlah pengguna pada role, `Button` "Simpan Permission", `ConfirmDialog`.
5. **Informasi yang ditampilkan**: Nama role, label role, jumlah user dengan role tersebut, daftar seluruh permission terkelompok (`dashboard`, `products`, `categories`, `suppliers`, `transactions`, `stock_adjustments`, `reports`, `users`, `roles`, `audit_logs`, `settings`).
6. **Tombol dan aksi yang tersedia**: Pilih Role, centang/hapus centang permission, "Simpan Perubahan Permission".
7. **Interaksi pengguna**: Klik role di panel kiri -> panel kanan menampilkan permission aktif role tersebut -> ubah checkbox -> klik Simpan. Role `administrator` dikunci agar permission kritikal (`roles.manage`, `users.view`) tidak terhapus secara tidak sengaja.
8. **Validasi input**: `permissions`: wajib array berisi nama permission yang terdaftar di database.
9. **Loading state**: Skeleton panel kanan saat berpindah role; spinner pada tombol Simpan.
10. **Empty state**: Jika belum ada role terpilih, tampilkan instruksi "Pilih role di sebelah kiri untuk melihat atau mengubah permission."
11. **Error state**: Alert error jika gagal menyimpan sinkronisasi permission.
12. **Success feedback**: Toast "Permission untuk role [Nama Role] berhasil diperbarui."
13. **Konfirmasi tindakan penting**: `ConfirmDialog` sebelum menyimpan perubahan permission ("Perubahan hak akses akan langsung berlaku pada pengguna dengan role ini.").
14. **API endpoint yang digunakan**: `GET /api/v1/roles`, `GET /api/v1/permissions`, `PUT /api/v1/roles/{id}/permissions`.

---

### D.19 Halaman Audit Log (`/audit-logs`)
1. **Tujuan halaman**: Menampilkan catatan historis seluruh aktivitas penting dan perubahan data di sistem secara *read-only* untuk keperluan keamanan dan penelusuran.
2. **Pengguna yang dapat mengakses**: Hanya `administrator`.
3. **Layout dan struktur halaman**: `PageHeader` -> `FilterBar` (cari aksi/entitas, filter pengguna, filter rentang tanggal) -> `DataTable` -> `Pagination` -> `Modal` Detail Payload JSON (`old_values` vs `new_values`).
4. **Komponen UI**: `PageHeader`, `SearchInput`, `FilterBar`, `DataTable`, `StatusBadge` (action badge), `Modal` JSON diff viewer, `Pagination`, `LoadingSkeleton`, `EmptyState`.
5. **Informasi yang ditampilkan**: Timestamp, Nama Pengguna, Aksi (`PRODUCT_CREATED`, `TRANSACTION_OUT_CREATED`, `TRANSACTION_REVERSED`, `USER_LOGIN`, dll.), Tipe & ID Entitas, IP Address, tombol Detail.
6. **Tombol dan aksi yang tersedia**: Filter, Reset Filter, "Lihat Payload" (membuka modal JSON).
7. **Interaksi pengguna**: Filter log berdasarkan pengguna, tanggal, atau jenis aksi; klik "Lihat Payload" untuk melihat detail `old_values` dan `new_values`.
8. **Validasi input**: `start_date <= end_date`.
9. **Loading state**: Skeleton tabel 10 baris.
10. **Empty state**: "Belum ada catatan audit log yang sesuai."
11. **Error state**: Alert error dengan tombol muat ulang.
12. **Success feedback**: Tidak diperlukan (halaman read-only).
13. **Konfirmasi tindakan penting**: Tidak ada (audit log bersifat *immutable*, tidak ada tombol hapus).
14. **API endpoint yang digunakan**: `GET /api/v1/audit-logs`, `GET /api/v1/users`.

---

### D.20 Halaman Profil Pengguna (`/profile`)
1. **Tujuan halaman**: Memungkinkan pengguna yang sedang login melihat informasi akunnya, memperbarui nama profil, serta mengganti kata sandi sendiri.
2. **Pengguna yang dapat mengakses**: Semua role terautentikasi.
3. **Layout dan struktur halaman**: `PageHeader` -> Grid 2 kartu (`max-w-4xl`): Kartu 1 "Informasi Profil" (Nama, Email read-only/editable sesuai kebijakan, Role read-only) dan Kartu 2 "Ganti Kata Sandi".
4. **Komponen UI**: `PageHeader`, `Card`, `FormField`, `StatusBadge` (role), `Button`.
5. **Informasi yang ditampilkan**: Nama lengkap, email, label role, tanggal bergabung, form ubah password (`current_password`, `new_password`, `new_password_confirmation`).
6. **Tombol dan aksi yang tersedia**: "Simpan Profil", "Ubah Kata Sandi".
7. **Interaksi pengguna**: User dapat mengubah nama atau mengisi form ganti password secara terpisah.
8. **Validasi input**: `name`: wajib, maks 150 karakter; `current_password`: wajib saat ganti password; `new_password`: minimal 8 karakter, harus cocok dengan konfirmasi.
9. **Loading state**: Spinner pada masing-masing tombol simpan saat submit.
10. **Empty state**: Tidak berlaku.
11. **Error state**: `422` jika `current_password` salah ("Kata sandi saat ini tidak sesuai.").
12. **Success feedback**: Toast "Profil berhasil diperbarui." atau "Kata sandi berhasil diubah."
13. **Konfirmasi tindakan penting**: Tidak diperlukan.
14. **API endpoint yang digunakan**: `GET /api/v1/auth/me`, `PUT /api/v1/auth/profile`, `PUT /api/v1/auth/password`.

---

### D.21 Halaman Pengaturan (`/settings`)
1. **Tujuan halaman**: Menyediakan konfigurasi dasar operasional aplikasi web yang dikelola Administrator (seperti nama organisasi/gudang, zona waktu tampilan, format tanggal, dan nilai default batas stok minimum).
2. **Pengguna yang dapat mengakses**: Hanya `administrator`.
3. **Layout dan struktur halaman**: `PageHeader` -> `Card` Form Pengaturan Umum + `Card` Informasi Sistem & Kesehatan Node (menampilkan status koneksi API / info versi aplikasi tanpa mencampurkan kontrol infrastruktur VirtualBox).
4. **Komponen UI**: `PageHeader`, `Card`, `FormField`, Select Zona Waktu (`Asia/Jakarta`, `Asia/Makassar`, `Asia/Jayapura`, `UTC`), Input Default Minimum Stock, `Button`.
5. **Informasi yang ditampilkan**: Nama organisasi/instansi, alamat gudang tunggal, default `minimum_stock` untuk produk baru, zona waktu tampilan (database tetap menyimpan UTC sesuai PRD utama), versi aplikasi.
6. **Tombol dan aksi yang tersedia**: "Simpan Pengaturan".
7. **Interaksi pengguna**: Admin mengubah konfigurasi dan klik Simpan.
8. **Validasi input**: `organization_name`: wajib maks 150 karakter; `default_minimum_stock`: integer `>= 0`; `timezone`: string timezone IANA valid.
9. **Loading state**: Skeleton form saat memuat; spinner pada tombol simpan.
10. **Empty state**: Menggunakan nilai default bawaan jika belum pernah dikustomisasi.
11. **Error state**: Banner error jika gagal menyimpan.
12. **Success feedback**: Toast "Pengaturan sistem berhasil disimpan."
13. **Konfirmasi tindakan penting**: Tidak diperlukan.
14. **API endpoint yang digunakan**: `GET /api/v1/settings`, `PUT /api/v1/settings`.

> **`OPEN DECISION` (OD-08: Penyimpanan Pengaturan Sistem)**: PRD utama tidak mendefinisikan tabel `settings`. Rekomendasi: Tambahkan tabel sederhana `settings` (`key` unique, `value` text/json, `updated_at`) atau simpan konfigurasi ringan di database agar konsisten di antara `APP-SERVER-01` dan `APP-SERVER-02` (hindari menulis ke file `.env` atau file lokal container karena dua App Server berjalan terpisah).

---

## E. Dashboard Specification

Dashboard dirancang sebagai pusat pemantauan operasional *real-time* yang hanya menampilkan metrik nyata yang dapat dihitung langsung dari tabel PostgreSQL.

### E.1 Widget, Sumber Data, dan Perhitungan

| Widget | Metrik yang Ditampilkan | Sumber Data & Rumus Agregasi SQL/Eloquent | Perilaku Saat Data Kosong |
| :--- | :--- | :--- | :--- |
| **Card 1: Total Jenis Barang** | Jumlah produk aktif terdaftar | `COUNT(products.id)` di mana `is_active = true` (dan `deleted_at IS NULL`) | Menampilkan `0` dengan subteks "Belum ada barang" |
| **Card 2: Total Stok Barang** | Total keseluruhan unit stok fisik | `SUM(stock_balances.quantity)` bergabung dengan `products` aktif | Menampilkan `0` |
| **Card 3: Jumlah Kategori** | Total kategori barang | `COUNT(categories.id)` | Menampilkan `0` |
| **Card 4: Jumlah Pemasok** | Total pemasok aktif | `COUNT(suppliers.id)` di mana `is_active = true` | Menampilkan `0` |
| **Card 5: Ringkasan Barang Masuk** | Total transaksi `IN` & total unit masuk pada periode aktif | `COUNT(id)` dan `SUM(items.quantity)` dari `inventory_transactions` di mana `type = 'IN'`, `status = 'POSTED'`, dan berada dalam periode filter | Menampilkan `0 transaksi (0 unit)` |
| **Card 6: Ringkasan Barang Keluar** | Total transaksi `OUT` & total unit keluar pada periode aktif | `COUNT(id)` dan `SUM(items.quantity)` dari `inventory_transactions` di mana `type = 'OUT'`, `status = 'POSTED'`, dan berada dalam periode filter | Menampilkan `0 transaksi (0 unit)` |
| **Grafik Transaksi (Recharts)** | Tren kuantitas & jumlah transaksi Barang Masuk vs Barang Keluar per hari/bulan | Agregasi `DATE(transaction_date)` pada `inventory_transactions` (`status = 'POSTED'`) dikelompokkan berdasarkan `type` (`IN` vs `OUT`) | Menampilkan *empty chart placeholder* ("Belum ada pergerakan stok pada periode ini") |
| **Widget Barang Stok Minimum** | Daftar maksimal 10 barang dengan stok menipis atau habis | `products` aktif di mana `stock_balances.quantity <= products.minimum_stock`, diurutkan dari stok terendah | Menampilkan state hijau: "Semua stok barang berada di atas batas minimum" |
| **Aktivitas Transaksi Terbaru** | 10 transaksi terakhir (`IN`, `OUT`, `ADJUSTMENT`) | `inventory_transactions` diurutkan `transaction_date DESC` limit `10`, relasi `user` dan jumlah item | Menampilkan `EmptyState` dengan tautan ke Barang Masuk (jika berhak) |

### E.2 Periode Filter Dashboard
- Filter periode berlaku untuk **Ringkasan Barang Masuk/Keluar** dan **Grafik Transaksi**:
  - `7d`: 7 hari terakhir (agregasi per hari).
  - `30d` *(Default)*: 30 hari terakhir (agregasi per hari).
  - `12m`: 12 bulan terakhir (agregasi per bulan).
- Perubahan filter disimpan pada query state TanStack Query (`['dashboard', 'chart', period]`) sehingga perpindahan antar periode terasa responsif dengan caching.

---

## F. Inventory Management Specification

### F.1 Manajemen Barang (`/products`)
1. **Tampilan Daftar & Fitur Tabel**:
   - **Pencarian**: Mencari secara *case-insensitive* (`ILIKE` di PostgreSQL) pada kolom `sku` dan `name`.
   - **Filter Kategori**: Dropdown kategori (`category_id`).
   - **Filter Status**:
     - Status Aktif: `Semua`, `Aktif` (`is_active = true`), `Nonaktif` (`is_active = false`).
     - Kondisi Stok: `Semua`, `Aman` (`quantity > minimum_stock`), `Stok Rendah` (`0 < quantity <= minimum_stock`), `Habis` (`quantity = 0`).
   - **Sorting**: Mendukung pengurutan `asc`/`desc` pada `sku`, `name`, `quantity`, `minimum_stock`, dan `created_at`.
   - **Pagination**: Server-side pagination (`page`, `per_page` default 15, opsi 10/15/25/50/100).
2. **Atribut Barang**:
   - `sku`: Kode barang unik (maks 64 karakter, otomatis di-trim dan disarankan huruf kapital).
   - `name`: Nama barang (maks 200 karakter).
   - `category_id`: Relasi wajib ke `categories`.
   - `unit`: Satuan ukur barang (misal `pcs`, `unit`, `box`, `kg`, `liter`, `rim`).
   - `minimum_stock`: Ambang batas stok minimum (`>= 0`).
   - `description`: Keterangan tambahan barang (opsional).
   - `is_active`: Menentukan apakah barang muncul di dropdown transaksi baru (`true`/`false`).
   - `stock_balance.quantity`: Informasi stok terkini (bersifat *read-only* di modul barang; diinisialisasi otomatis `0` saat barang dibuat).

> **`OPEN DECISION` (OD-02: Kolom Harga pada Master Barang)**:
> Pada tabel kebutuhan fungsional PRD utama (`FR-003`), kata "harga" disebutkan secara umum, namun pada rancangan skema database (`products` di Section 7.2 PRD utama) tidak terdapat kolom harga, melainkan hanya `unit_cost` pada `inventory_transaction_items`.
> - **Rekomendasi**: Pada versi 1.0, pertahankan struktur tabel `products` sesuai Section 7.2 PRD utama tanpa kolom harga wajib, dan catat harga beli per unit (`unit_cost`) pada setiap transaksi Barang Masuk (`inventory_transaction_items`). Jika valuasi harga jual/standar dibutuhkan di masa depan, kolom `default_price` (`DECIMAL(15,2) NULL`) dapat ditambahkan melalui migration terpisah tanpa merusak skema inti.

### F.2 Manajemen Kategori (`/categories`)
- **CRUD Kategori**: Tambah, lihat daftar, ubah, dan hapus kategori.
- **Validasi Nama & Duplikasi**: Nama kategori wajib diisi (maks 100 karakter) dan dicegah duplikasinya secara *case-insensitive* di backend (`LOWER(name)` unik).
- **Penanganan Kategori yang Masih Digunakan**:
  - Foreign key `products.category_id` menggunakan `ON DELETE RESTRICT`.
  - Sebelum menghapus, backend memeriksa apakah `products_count > 0`. Jika masih ada barang yang terhubung, backend menolak penghapusan dengan HTTP `422` dan pesan jelas agar Admin memindahkan atau menonaktifkan barang terkait terlebih dahulu.

### F.3 Manajemen Pemasok (`/suppliers`)
- **CRUD Pemasok**: Tambah, lihat, ubah, dan nonaktifkan/hapus pemasok.
- **Field Data**: `name` (wajib, maks 150 karakter), `contact_person` (opsional, maks 100 karakter), `phone` (opsional, maks 30 karakter), `email` (opsional, format email valid, maks 150 karakter), `address` (opsional, teks), dan `is_active` (boolean, default `true`).
- **Integritas Riwayat**: Pemasok yang sudah pernah digunakan pada `inventory_transactions` tidak boleh di-*hard delete*; tindakan penghapusan akan menonaktifkan pemasok (`is_active = false` / soft delete) agar riwayat barang masuk tetap memiliki referensi nama pemasok.

---

## G. Stock Transaction Specification

Seluruh transaksi stok menggunakan **Ledger Pattern** yang bersifat *atomic* dan *immutable* (transaksi `POSTED` tidak dapat diedit atau dihapus langsung).

### G.1 Alur Bisnis Transaksi Stok (Mermaid)

```mermaid
flowchart TD
    Start([User Membuka Form Transaksi]) --> SelectType{Jenis Transaksi}

    SelectType -->|Barang Masuk IN| FormIn["Pilih Pemasok, Tanggal, Multi-Item + Kuantitas (>0)"]
    FormIn --> ConfirmIn["Konfirmasi Ringkasan Transaksi"]
    ConfirmIn --> TxIn["DB::transaction() + lockForUpdate()"]
    TxIn --> UpdateIn["Create Header (POSTED) + Items + Increment stock_balances + Audit Log"]
    UpdateIn --> DoneIn([Redirect ke Detail Barang Masuk])

    SelectType -->|Barang Keluar OUT| FormOut["Pilih Tanggal, Multi-Item + Cek Stok Tersedia"]
    FormOut --> ClientCheck{"Kuantitas <= Stok?"}
    ClientCheck -->|Tidak| BlockClient["Blokir Submit + Peringatan Inline"]
    ClientCheck -->|Ya| ConfirmOut["Konfirmasi Ringkasan Transaksi"]
    ConfirmOut --> TxOut["DB::transaction() + Sort product_id + SELECT ... FOR UPDATE"]
    TxOut --> ServerCheck{"Stok DB >= Kuantitas?"}
    ServerCheck -->|Tidak| Rollback["Rollback + HTTP 422 Insufficient Stock"]
    ServerCheck -->|Ya| UpdateOut["Create Header (POSTED) + Items + Decrement stock_balances + Audit Log"]
    UpdateOut --> DoneOut([Redirect ke Detail Barang Keluar])

    SelectType -->|Stock Adjustment| FormAdj["Pilih Barang + Lihat Stok Sistem + Input Stok Fisik + Alasan"]
    FormAdj --> ConfirmAdj["Konfirmasi Selisih Stok"]
    ConfirmAdj --> TxAdj["DB::transaction() + lockForUpdate()"]
    TxAdj --> UpdateAdj["Create Header (ADJUSTMENT/POSTED) + stock_adjustments + Set stock_balances + Audit Log"]
    UpdateAdj --> DoneAdj([Tampilkan Toast & Update Riwayat])
```

### G.2 Barang Masuk (`/transactions/in`)
1. **Nomor Transaksi Otomatis**: Dihasilkan di backend saat penyimpanan dengan format `TRX-IN-YYYYMMDD-XXXX` (unik).
2. **Tanggal Transaksi**: Default waktu saat ini (zona waktu tampilan pengguna, disimpan sebagai UTC di PostgreSQL).
3. **Pemilihan Pemasok**: Dropdown pemasok aktif (opsional, karena barang masuk bisa berasal dari pengembalian internal atau sumber tanpa pemasok).
4. **Multi-Item Barang**: Pengguna dapat menambah 1 atau lebih baris barang aktif. Setiap baris berisi: `product_id`, `quantity` (wajib `> 0`), `unit_cost` (opsional `>= 0`), dan `notes` (opsional).
5. **Ringkasan & Konfirmasi**: Menampilkan total jenis barang dan total unit masuk dalam dialog konfirmasi sebelum request `POST` dikirim.
6. **Perubahan Stok**: Setelah commit transaksi database berhasil, `stock_balances.quantity` bertambah sebesar `quantity` untuk setiap item, dan tercatat di `audit_logs`.

### G.3 Barang Keluar (`/transactions/out`)
1. **Nomor Transaksi Otomatis**: Dihasilkan di backend dengan format `TRX-OUT-YYYYMMDD-XXXX` (unik).
2. **Informasi Stok Tersedia**: Saat pengguna memilih barang pada baris form, antarmuka langsung menampilkan saldo `stock_balances.quantity` terkini beserta estimasi sisa stok setelah dikurangi.
3. **Validasi Stok**:
   - Di frontend: Input `quantity` harus `> 0` dan `<= stok tersedia`. Jika melebihi, tampilkan pesan error merah dan nonaktifkan tombol submit.
   - Di backend: Sistem mengurutkan item berdasarkan `product_id` (mencegah *deadlock*), mengunci baris `stock_balances` dengan `SELECT ... FOR UPDATE`, lalu memvalidasi ulang `stock.quantity >= item.quantity`. Jika gagal, seluruh transaksi di-*rollback* dan mengembalikan HTTP `422`.
4. **Perubahan Stok**: Hanya berkurang jika seluruh item dalam transaksi lolos validasi stok dan database transaction berhasil di-*commit*.

### G.4 Stock Adjustment (`/transactions/adjustment`)
1. **Akses Terbatas**: Hanya dapat dilakukan oleh `administrator` dan `manager`.
2. **Alur Pencatatan**:
   - Memilih barang aktif -> sistem menampilkan **Stok Sebelumnya** (`quantity_before`).
   - Memasukkan **Stok Setelah Penyesuaian** (`quantity_after`, integer `>= 0`).
   - Sistem menghitung **Selisih Stok** (`difference = quantity_after - quantity_before`).
   - Wajib mengisi **Alasan Penyesuaian** (`reason`, misal hasil *stock opname*, barang rusak, kedaluwarsa).
3. **Pencatatan Ledger & Audit**:
   - Membuat record header `inventory_transactions` dengan `type = 'ADJUSTMENT'` dan `status = 'POSTED'`.
   - Membuat record detail pada `stock_adjustments` yang menyimpan `product_id`, `user_id` (pengguna pencatat), `quantity_before`, `quantity_after`, `difference`, dan `reason`.
   - Memperbarui `stock_balances.quantity` menjadi `quantity_after` dalam satu transaksi atomik dan mencatatnya ke `audit_logs`.

### G.5 Transaction History & Reversal (`/transactions` & `/transactions/:id`)
1. **Daftar & Filter**:
   - Filter berdasarkan `type` (`IN`, `OUT`, `ADJUSTMENT`), `status` (`POSTED`, `REVERSED`), rentang tanggal (`start_date` s.d. `end_date`), `user_id`, dan pencarian `transaction_number`.
2. **Detail & Perubahan Stok**:
   - Halaman detail menampilkan seluruh metadata, item transaksi, dan dampak perubahan stok (`+quantity` atau `-quantity`).
3. **Mekanisme Reversal**:
   - Transaksi yang sudah `POSTED` **tidak boleh dihapus atau diubah**.
   - Jika terjadi kesalahan input, `administrator` dapat menekan **Reverse Transaksi** dan wajib mengisi alasan reversal.
   - Saat reversal dieksekusi dalam `DB::transaction()` + `lockForUpdate()`:
     - Untuk transaksi `IN`: sistem memvalidasi apakah `stock_balances.quantity >= item.quantity`. Jika cukup, stok dikurangi kembali; jika tidak cukup (barang sudah terlanjur keluar), reversal ditolak dengan HTTP `422`.
     - Untuk transaksi `OUT`: sistem mengembalikan (menambah) stok ke `stock_balances`.
   - Status transaksi berubah dari `POSTED` menjadi `REVERSED`, catatan alasan ditambahkan, dan kejadian dicatat di `audit_logs`.

> **`OPEN DECISION` (OD-03 & OD-06: Status `DRAFT` dan Reversal pada `ADJUSTMENT`)**:
> - **OD-03**: PRD utama mencantumkan `DRAFT`, `POSTED`, `REVERSED` pada skema `inventory_transactions`. Pada v1.0, direkomendasikan seluruh transaksi yang disubmit di web langsung berstatus `POSTED` agar alur kerja tetap ringkas tanpa *approval workflow* tambahan, sementara enum `DRAFT` tetap dipertahankan di database untuk pengembangan lanjutan.
> - **OD-06**: Reversal hanya diizinkan pada transaksi `IN` dan `OUT` berstatus `POSTED`. Koreksi atas transaksi `ADJUSTMENT` dilakukan dengan membuat `ADJUSTMENT` baru agar kronologi hasil hitung fisik tetap utuh.

---

## H. Database & Data Relationship

Database menggunakan **PostgreSQL**. Seluruh waktu (`created_at`, `updated_at`, `transaction_date`) disimpan dalam **UTC** (`TIMESTAMP WITH TIME ZONE`).

### H.1 Entity Relationship Diagram (Mermaid)

```mermaid
erDiagram
    ROLES ||--o{ MODEL_HAS_ROLES : "assigned"
    USERS ||--o{ MODEL_HAS_ROLES : "has"
    ROLES ||--o{ ROLE_HAS_PERMISSIONS : "has"
    PERMISSIONS ||--o{ ROLE_HAS_PERMISSIONS : "granted"

    CATEGORIES ||--o{ PRODUCTS : "categorizes"
    PRODUCTS ||--|| STOCK_BALANCES : "has_current_stock"
    PRODUCTS ||--o{ INVENTORY_TRANSACTION_ITEMS : "included_in"
    PRODUCTS ||--o{ STOCK_ADJUSTMENTS : "adjusted_by"

    SUPPLIERS ||--o{ INVENTORY_TRANSACTIONS : "supplies"
    USERS ||--o{ INVENTORY_TRANSACTIONS : "records"
    USERS ||--o{ STOCK_ADJUSTMENTS : "performs"
    USERS ||--o{ AUDIT_LOGS : "triggers"

    INVENTORY_TRANSACTIONS ||--o{ INVENTORY_TRANSACTION_ITEMS : "contains"
    INVENTORY_TRANSACTIONS ||--o{ STOCK_ADJUSTMENTS : "links_to"

    ROLES {
        bigint id PK
        string name UK
        string label
        string guard_name
        timestamp created_at
        timestamp updated_at
    }

    USERS {
        bigint id PK
        string name
        string email UK
        string password
        boolean is_active
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    CATEGORIES {
        bigint id PK
        string name UK
        text description
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    SUPPLIERS {
        bigint id PK
        string name
        string contact_person
        string phone
        string email
        text address
        boolean is_active
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    PRODUCTS {
        bigint id PK
        bigint category_id FK
        string sku UK
        string name
        string unit
        text description
        integer minimum_stock
        boolean is_active
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    STOCK_BALANCES {
        bigint id PK
        bigint product_id FK
        integer quantity
        timestamp updated_at
    }

    INVENTORY_TRANSACTIONS {
        bigint id PK
        string transaction_number UK
        string type
        string status
        bigint supplier_id FK
        bigint user_id FK
        string reference_number
        text notes
        timestamp transaction_date
        timestamp created_at
        timestamp updated_at
    }

    INVENTORY_TRANSACTION_ITEMS {
        bigint id PK
        bigint transaction_id FK
        bigint product_id FK
        integer quantity
        decimal unit_cost
        string notes
    }

    STOCK_ADJUSTMENTS {
        bigint id PK
        bigint transaction_id FK
        bigint product_id FK
        bigint user_id FK
        integer quantity_before
        integer quantity_after
        integer difference
        text reason
        timestamp created_at
    }

    AUDIT_LOGS {
        bigint id PK
        bigint user_id FK
        string action
        string entity_type
        bigint entity_id
        jsonb old_values
        jsonb new_values
        string ip_address
        timestamp created_at
    }
```

### H.2 Spesifikasi Tabel, Kolom, Constraint, dan Indeks

> **`OPEN DECISION` (OD-04: Spatie Laravel Permission vs Kolom `role_id` Tunggal)**:
> PRD utama (Section 7.1) secara eksplisit mengizinkan penggunaan tabel bawaan **Spatie Laravel Permission** sebagai pengganti tabel `roles` sederhana.
> - **Rekomendasi**: Gunakan Spatie Laravel Permission (`roles`, `permissions`, `model_has_roles`, `role_has_permissions`, `model_has_permissions`) dengan tambahan kolom `label` pada `roles` agar halaman Manajemen Role & Permission dapat mengelola hak akses secara granular, tanpa menambah `role_id` duplikat di `users`.

> **`OPEN DECISION` (OD-05: Soft Delete vs Deaktivasi pada Master Data)**:
> PRD utama (Section 7.4) menyarankan *soft delete* untuk master data dan melarang *soft delete* untuk ledger transaksi.
> - **Rekomendasi**: Terapkan `deleted_at` (`SoftDeletes`) + `is_active` pada `users`, `categories`, `products`, dan `suppliers`. Gunakan `is_active = false` untuk menonaktifkan item sementara dari form transaksi, dan `SoftDeletes` untuk penghapusan administratif yang tetap menjaga integritas foreign key historis. **Dilarang keras** menerapkan `SoftDeletes` pada `inventory_transactions`, `inventory_transaction_items`, `stock_adjustments`, dan `audit_logs`.

| Tabel | Fungsi | Kolom Utama & Tipe Data (PostgreSQL) | Constraint & Index |
| :--- | :--- | :--- | :--- |
| **`roles`** | Data role pengguna (Spatie) | `id` (BIGSERIAL PK), `name` (VARCHAR 50), `label` (VARCHAR 100), `guard_name` (VARCHAR 50), `created_at`, `updated_at` | `UNIQUE(name, guard_name)` |
| **`users`** | Data akun pengguna | `id` (BIGSERIAL PK), `name` (VARCHAR 150), `email` (VARCHAR 150), `password` (VARCHAR 255), `is_active` (BOOLEAN default `true`), `remember_token`, `created_at`, `updated_at`, `deleted_at` | `UNIQUE(email)`, `INDEX(email)`, `INDEX(is_active)` |
| **`categories`** | Kategori barang | `id` (BIGSERIAL PK), `name` (VARCHAR 100), `description` (TEXT NULL), `created_at`, `updated_at`, `deleted_at` | `UNIQUE(name)`, `INDEX(name)` |
| **`products`** | Master barang | `id` (BIGSERIAL PK), `category_id` (BIGINT FK -> `categories.id` RESTRICT), `sku` (VARCHAR 64), `name` (VARCHAR 200), `unit` (VARCHAR 30), `description` (TEXT NULL), `minimum_stock` (INTEGER default `5`), `is_active` (BOOLEAN default `true`), `created_at`, `updated_at`, `deleted_at` | `UNIQUE(sku)`, `CHECK(minimum_stock >= 0)`, `INDEX(sku)`, `INDEX(category_id)`, `INDEX(name)` |
| **`suppliers`** | Data pemasok | `id` (BIGSERIAL PK), `name` (VARCHAR 150), `contact_person` (VARCHAR 100 NULL), `phone` (VARCHAR 30 NULL), `email` (VARCHAR 150 NULL), `address` (TEXT NULL), `is_active` (BOOLEAN default `true`), `created_at`, `updated_at`, `deleted_at` | `INDEX(name)`, `INDEX(is_active)` |
| **`inventory_transactions`** | Header transaksi inventaris | `id` (BIGSERIAL PK), `transaction_number` (VARCHAR 64), `type` (VARCHAR 20: `IN`/`OUT`/`ADJUSTMENT`), `status` (VARCHAR 20: `DRAFT`/`POSTED`/`REVERSED`), `supplier_id` (BIGINT NULL FK -> `suppliers.id` SET NULL), `user_id` (BIGINT FK -> `users.id` RESTRICT), `reference_number` (VARCHAR 100 NULL), `notes` (TEXT NULL), `transaction_date` (TIMESTAMPTZ), `created_at`, `updated_at` | `UNIQUE(transaction_number)`, `INDEX(transaction_date)`, `INDEX(type, status)`, `INDEX(user_id)` |
| **`inventory_transaction_items`** | Detail barang pada transaksi | `id` (BIGSERIAL PK), `transaction_id` (BIGINT FK -> `inventory_transactions.id` CASCADE), `product_id` (BIGINT FK -> `products.id` RESTRICT), `quantity` (INTEGER), `unit_cost` (DECIMAL 15,2 NULL), `notes` (VARCHAR 255 NULL) | `CHECK(quantity > 0)`, `CHECK(unit_cost IS NULL OR unit_cost >= 0)`, `INDEX(transaction_id)`, `INDEX(product_id)` |
| **`stock_balances`** | Ringkasan saldo stok per barang | `id` (BIGSERIAL PK), `product_id` (BIGINT FK -> `products.id` CASCADE), `quantity` (INTEGER default `0`), `updated_at` (TIMESTAMPTZ) | `UNIQUE(product_id)`, `CHECK(quantity >= 0)` |
| **`stock_adjustments`** | Catatan penyesuaian stok | `id` (BIGSERIAL PK), `transaction_id` (BIGINT NULL FK -> `inventory_transactions.id` SET NULL), `product_id` (BIGINT FK -> `products.id` RESTRICT), `user_id` (BIGINT FK -> `users.id` RESTRICT), `quantity_before` (INTEGER), `quantity_after` (INTEGER), `difference` (INTEGER), `reason` (TEXT), `created_at` (TIMESTAMPTZ) | `CHECK(quantity_before >= 0)`, `CHECK(quantity_after >= 0)`, `INDEX(product_id)`, `INDEX(user_id)` |
| **`audit_logs`** | Jejak aktivitas penting | `id` (BIGSERIAL PK), `user_id` (BIGINT NULL FK -> `users.id` SET NULL), `action` (VARCHAR 100), `entity_type` (VARCHAR 100), `entity_id` (BIGINT NULL), `old_values` (JSONB NULL), `new_values` (JSONB NULL), `ip_address` (VARCHAR 45 NULL), `created_at` (TIMESTAMPTZ) | `INDEX(user_id)`, `INDEX(entity_type, entity_id)`, `INDEX(action)`, `INDEX(created_at)` |

*(Tabel tambahan opsional untuk Sanctum: `personal_access_tokens`; untuk Spatie Permission: `permissions`, `model_has_roles`, `model_has_permissions`, `role_has_permissions`; untuk Pengaturan sesuai OD-08: `settings`.)*

---

## I. Business Logic & Validation

### I.1 Matriks Aturan Bisnis & Penegakan Berlapis

| Kode | Aturan Bisnis | Validasi Frontend (React Hook Form + Zod) | Validasi Backend (Laravel Form Request + Service + PostgreSQL) |
| :--- | :--- | :--- | :--- |
| **BL-01** | **SKU barang harus unik** | Cek format string non-kosong, maks 64 karakter; tampilkan error dari response `422`. | `Rule::unique('products', 'sku')->ignore($id)` + `UNIQUE` constraint di PostgreSQL. |
| **BL-02** | **Email pengguna harus unik** | Validasi format email Zod (`z.string().email()`). | `Rule::unique('users', 'email')->ignore($id)` + `UNIQUE` constraint di PostgreSQL. |
| **BL-03** | **Nomor transaksi harus unik** | Tidak diinput manual oleh user (ditampilkan otomatis oleh sistem). | Generator di `StockService` (`TRX-{TYPE}-{YYYYMMDD}-{SEQ}`) + `UNIQUE` constraint di `inventory_transactions`. |
| **BL-04** | **Kuantitas transaksi `> 0`** | `z.number().int().min(1, 'Kuantitas minimal 1')` pada form IN & OUT. | `items.*.quantity` => `'required|integer|min:1'` + `CHECK (quantity > 0)` di PostgreSQL. |
| **BL-05** | **Stok tidak boleh bernilai negatif** | `minimum_stock` dan `quantity_after` divalidasi `>= 0`. | Validasi di `StockService` + `CHECK (quantity >= 0)` pada `stock_balances`. |
| **BL-06** | **Barang keluar tidak boleh melebihi stok tersedia** | Pembandingan real-time `quantity <= selectedProduct.stock_balance.quantity` di form Barang Keluar. | Di dalam `StockService::processGoodsOut()`, lakukan `lockForUpdate()` lalu cek `if ($stock->quantity < $qty) throw InsufficientStockException`. |
| **BL-07** | **Perubahan stok bersifat atomic** | UI mencegah double-submit (disable button saat `isPending`). | Seluruh insert header, insert items, update `stock_balances`, dan `audit_logs` dibungkus dalam `DB::transaction(..., 5)`. |
| **BL-08** | **Transaksi `POSTED` tidak boleh dihapus** | Tidak menyediakan tombol Delete pada transaksi. | Tidak ada endpoint `DELETE /api/v1/transactions/{id}`. |
| **BL-09** | **Pembatalan melalui Reversal** | Modal Reversal mewajibkan alasan pembatalan (`min 5 chars`). | `POST /api/v1/transactions/{id}/reverse` hanya untuk Admin, mengubah status menjadi `REVERSED`, dan membalik saldo stok secara atomik. |
| **BL-10** | **Penyesuaian stok wajib alasan & pencatat** | `reason` wajib diisi (`z.string().min(5)`). | `'reason' => 'required|string|min:5'`, `user_id` diambil dari `$request->user()->id` (bukan dari body request). |
| **BL-11** | **Aman terhadap race condition** | Tidak bergantung pada state frontend untuk keputusan akhir. | Pengurutan `product_id` sebelum locking (mencegah *deadlock*) + PostgreSQL `SELECT ... FOR UPDATE`. |
| **BL-12** | **Riwayat perubahan stok dapat ditelusuri** | Setiap produk memiliki tab/tabel mutasi di `/products/:id`. | Setiap perubahan `stock_balances` wajib melalui `inventory_transactions` + `audit_logs`. |

> **`OPEN DECISION` (OD-07: Format Nomor Transaksi Otomatis)**:
> PRD utama mewajibkan `transaction_number` unik tanpa menetapkan pola string baku.
> - **Rekomendasi**: Gunakan format `TRX-{TYPE}-{YYYYMMDD}-{XXXX}` (contoh: `TRX-IN-20261208-0001`, `TRX-OUT-20261208-0012`, `TRX-ADJ-20261208-0003`) dengan generator berbasis `MAX(id)` atau sequence PostgreSQL di dalam transaksi sehingga terjamin unik bahkan saat dua Application Server memproses request bersamaan.

---

## J. API Specification

Seluruh endpoint berada di bawah prefix `/api/v1` dan menggunakan header `Accept: application/json`.

### J.1 Format Respons Standar

**Sukses (`200 OK` / `201 Created`)**:
```json
{
  "success": true,
  "message": "Operasi berhasil.",
  "data": {},
  "meta": {
    "current_page": 1,
    "per_page": 15,
    "total": 45,
    "last_page": 3
  }
}
```
*(Objek `meta` hanya disertakan pada endpoint yang menggunakan pagination).*

**Error (`400`, `401`, `403`, `404`, `422`, `429`, `500`)**:
```json
{
  "success": false,
  "message": "Validasi gagal.",
  "errors": {
    "sku": ["SKU sudah digunakan oleh barang lain."]
  }
}
```

### J.2 Authentication (`/auth`)

| Method | URL | Tujuan | Authorization | Request Body / Query | Status & Kemungkinan Error |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/login` | Login & dapatkan token Sanctum | Publik | Body: `{"email": "string", "password": "string"}` | `200` OK; `401` Kredensial salah; `403` Akun nonaktif; `422` Validasi; `429` Rate limit |
| `POST` | `/api/v1/auth/logout` | Cabut token akses saat ini | `auth:sanctum` | — | `200` OK; `401` Unauthenticated |
| `GET` | `/api/v1/auth/me` | Ambil profil user, role, & daftar permission | `auth:sanctum` | — | `200` OK; `401` Unauthenticated |
| `PUT` | `/api/v1/auth/profile` | Ubah nama profil sendiri | `auth:sanctum` | Body: `{"name": "string"}` | `200` OK; `401`, `422` |
| `PUT` | `/api/v1/auth/password` | Ubah kata sandi sendiri | `auth:sanctum` | Body: `{"current_password": "string", "new_password": "string", "new_password_confirmation": "string"}` | `200` OK; `401`, `422` Password lama tidak cocok |

**Contoh Response `POST /api/v1/auth/login` (`200 OK`)**:
```json
{
  "success": true,
  "message": "Login berhasil.",
  "data": {
    "token": "1|laravel_sanctum_token_example...",
    "user": {
      "id": 1,
      "name": "Admin Utama",
      "email": "admin@inventory.local",
      "role": "administrator",
      "role_label": "Administrator",
      "permissions": ["dashboard.view", "products.view", "products.create", "transactions.in"]
    }
  }
}
```

### J.3 Users (`/users`)

| Method | URL | Tujuan | Authorization | Request Body / Query | Status & Kemungkinan Error |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/users` | Daftar pengguna (paginated) | `users.view` | Query: `search`, `role`, `is_active`, `page`, `per_page` | `200` OK; `401`, `403` |
| `POST` | `/api/v1/users` | Buat pengguna baru | `users.create` | Body: `{"name", "email", "password", "role_id", "is_active"}` | `201` Created; `401`, `403`, `422` Email duplikat |
| `GET` | `/api/v1/users/{id}` | Detail pengguna | `users.view` | — | `200` OK; `401`, `403`, `404` |
| `PUT` | `/api/v1/users/{id}` | Perbarui data/role/status pengguna | `users.update` | Body: `{"name", "email", "role_id", "is_active", "password?"}` | `200` OK; `401`, `403`, `404`, `422` |
| `DELETE` | `/api/v1/users/{id}` | Nonaktifkan / soft-delete pengguna | `users.delete` | — | `200` OK; `401`, `403`, `404`, `422` Tidak boleh hapus diri sendiri |

### J.4 Roles & Permissions (`/roles`, `/permissions`)

| Method | URL | Tujuan | Authorization | Request Body / Query | Status & Kemungkinan Error |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/roles` | Daftar seluruh role beserta jumlah user & permissions | `roles.view` | — | `200` OK; `401`, `403` |
| `GET` | `/api/v1/permissions` | Daftar seluruh permission dikelompokkan per modul | `roles.view` | — | `200` OK; `401`, `403` |
| `PUT` | `/api/v1/roles/{id}/permissions` | Sinkronisasi permission untuk sebuah role | `roles.manage` | Body: `{"permissions": ["products.view", "transactions.in"]}` | `200` OK; `401`, `403`, `404`, `422` |

### J.5 Categories (`/categories`)

| Method | URL | Tujuan | Authorization | Request Body / Query | Status & Kemungkinan Error |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/categories` | Daftar kategori + jumlah produk | `categories.view` | Query: `search`, `page`, `per_page` | `200` OK; `401`, `403` |
| `POST` | `/api/v1/categories` | Tambah kategori baru | `categories.create` | Body: `{"name": "string", "description": "string|null"}` | `201` Created; `401`, `403`, `422` Nama duplikat |
| `GET` | `/api/v1/categories/{id}` | Detail kategori | `categories.view` | — | `200` OK; `401`, `403`, `404` |
| `PUT` | `/api/v1/categories/{id}` | Ubah kategori | `categories.update` | Body: `{"name": "string", "description": "string|null"}` | `200` OK; `401`, `403`, `404`, `422` |
| `DELETE` | `/api/v1/categories/{id}` | Hapus kategori | `categories.delete` | — | `200` OK; `401`, `403`, `404`, `422` Masih dipakai produk |

### J.6 Products (`/products`)

| Method | URL | Tujuan | Authorization | Request Body / Query | Status & Kemungkinan Error |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/products` | Daftar barang (filter, search, sort, paginate) | `products.view` | Query: `search`, `category_id`, `is_active`, `stock_status` (`normal\|low\|out`), `sort_by`, `sort_dir`, `page`, `per_page` | `200` OK; `401`, `403` |
| `POST` | `/api/v1/products` | Tambah barang baru & init `stock_balances = 0` | `products.create` | Body: `{"category_id", "sku", "name", "unit", "minimum_stock", "description?", "is_active?"}` | `201` Created; `401`, `403`, `422` SKU duplikat |
| `GET` | `/api/v1/products/{id}` | Detail barang + saldo stok | `products.view` | — | `200` OK; `401`, `403`, `404` |
| `PUT` | `/api/v1/products/{id}` | Ubah master barang | `products.update` | Body: `{"category_id", "sku", "name", "unit", "minimum_stock", "description?", "is_active?"}` | `200` OK; `401`, `403`, `404`, `422` |
| `DELETE` | `/api/v1/products/{id}` | Nonaktifkan / soft-delete barang | `products.delete` | — | `200` OK; `401`, `403`, `404` |

### J.7 Suppliers (`/suppliers`)

| Method | URL | Tujuan | Authorization | Request Body / Query | Status & Kemungkinan Error |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/suppliers` | Daftar pemasok | `suppliers.view` | Query: `search`, `is_active`, `page`, `per_page` | `200` OK; `401`, `403` |
| `POST` | `/api/v1/suppliers` | Tambah pemasok | `suppliers.create` | Body: `{"name", "contact_person?", "phone?", "email?", "address?", "is_active?"}` | `201` Created; `401`, `403`, `422` |
| `GET` | `/api/v1/suppliers/{id}` | Detail pemasok | `suppliers.view` | — | `200` OK; `401`, `403`, `404` |
| `PUT` | `/api/v1/suppliers/{id}` | Ubah pemasok | `suppliers.update` | Body: `{"name", "contact_person?", "phone?", "email?", "address?", "is_active?"}` | `200` OK; `401`, `403`, `404`, `422` |
| `DELETE` | `/api/v1/suppliers/{id}` | Nonaktifkan / soft-delete pemasok | `suppliers.delete` | — | `200` OK; `401`, `403`, `404` |

### J.8 Inventory Transactions (`/transactions`) & Stock Balances (`/stock-balances`)

| Method | URL | Tujuan | Authorization | Request Body / Query | Status & Kemungkinan Error |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/transactions` | Riwayat transaksi | `transactions.view` | Query: `search`, `type` (`IN\|OUT\|ADJUSTMENT`), `status` (`POSTED\|REVERSED`), `user_id`, `product_id`, `start_date`, `end_date`, `page`, `per_page` | `200` OK; `401`, `403` |
| `POST` | `/api/v1/transactions/in` | Catat barang masuk (`IN`) | `transactions.in` | Body: `{"supplier_id?", "transaction_date", "notes?", "items": [{"product_id", "quantity", "unit_cost?", "notes?"}]}` | `201` Created; `401`, `403`, `422` Validasi item |
| `POST` | `/api/v1/transactions/out` | Catat barang keluar (`OUT`) | `transactions.out` | Body: `{"transaction_date", "notes?", "items": [{"product_id", "quantity", "notes?"}]}` | `201` Created; `401`, `403`, `422` Stok tidak cukup |
| `POST` | `/api/v1/transactions/adjustment` | Catat penyesuaian stok (`ADJUSTMENT`) | `stock_adjustments.create` | Body: `{"product_id", "quantity_after", "reason"}` | `201` Created; `401`, `403`, `422` |
| `GET` | `/api/v1/transactions/{id}` | Detail transaksi & item | `transactions.view` | — | `200` OK; `401`, `403`, `404` |
| `POST` | `/api/v1/transactions/{id}/reverse` | Batalkan transaksi `POSTED` via reversal | `transactions.reverse` | Body: `{"reason": "string"}` | `200` OK; `401`, `403`, `404`, `422` Sudah di-reverse / stok tak cukup |
| `GET` | `/api/v1/stock-balances` | Daftar saldo stok terkini per barang | `stock_balances.view` | Query: `search`, `category_id`, `low_stock_only`, `page`, `per_page` | `200` OK; `401`, `403` |
| `GET` | `/api/v1/stock-adjustments` | Daftar riwayat penyesuaian stok | `stock_adjustments.view` | Query: `product_id`, `user_id`, `page`, `per_page` | `200` OK; `401`, `403` |

**Contoh Request `POST /api/v1/transactions/out`**:
```json
{
  "transaction_date": "2026-12-08T10:15:00Z",
  "notes": "Pengeluaran operasional divisi IT",
  "items": [
    {
      "product_id": 1,
      "quantity": 5,
      "notes": "Unit baru"
    }
  ]
}
```

**Contoh Error `422` Stok Tidak Mencukupi**:
```json
{
  "success": false,
  "message": "Stok untuk barang 'SSD NVMe 512GB' (SKU: ELK-SSD-512GB) tidak mencukupi. Tersedia: 3, diminta: 5.",
  "errors": {
    "items.0.quantity": ["Stok tersedia hanya 3 unit."]
  }
}
```

### J.9 Dashboard (`/dashboard`)

| Method | URL | Tujuan | Authorization | Query Parameters | Status & Kemungkinan Error |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/dashboard/summary` | KPI ringkas & aktivitas terbaru | `dashboard.view` | `period` (`7d\|30d\|12m`) | `200` OK; `401`, `403` |
| `GET` | `/api/v1/dashboard/low-stock` | Daftar barang stok `<= minimum_stock` | `dashboard.view` | `limit` (default 10) | `200` OK; `401`, `403` |
| `GET` | `/api/v1/dashboard/transaction-chart` | Data deret waktu IN vs OUT untuk Recharts | `dashboard.view` | `period` (`7d\|30d\|12m`) | `200` OK; `401`, `403`, `422` |

### J.10 Reports (`/reports`)

| Method | URL | Tujuan | Authorization | Query Parameters | Status & Kemungkinan Error |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/reports/stock` | Pratinjau laporan stok | `reports.view` | `category_id`, `stock_status`, `page`, `per_page` | `200` OK; `401`, `403` |
| `GET` | `/api/v1/reports/stock/export` | Download laporan stok Excel/PDF | `reports.export` | `format` (`xlsx\|pdf`), `category_id`, `stock_status` | `200` Binary Stream; `401`, `403`, `422` |
| `GET` | `/api/v1/reports/transactions` | Pratinjau laporan transaksi | `reports.view` | `start_date`, `end_date`, `type`, `product_id`, `category_id`, `page`, `per_page` | `200` OK; `401`, `403`, `422` |
| `GET` | `/api/v1/reports/transactions/export` | Download laporan transaksi Excel/PDF | `reports.export` | `format` (`xlsx\|pdf`), `start_date`, `end_date`, `type`, `product_id`, `category_id` | `200` Binary Stream; `401`, `403`, `422` |

### J.11 Audit Logs (`/audit-logs`) & Settings (`/settings`)

| Method | URL | Tujuan | Authorization | Request / Query | Status & Kemungkinan Error |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/audit-logs` | Daftar jejak audit | `audit_logs.view` | Query: `search`, `action`, `user_id`, `entity_type`, `start_date`, `end_date`, `page`, `per_page` | `200` OK; `401`, `403` |
| `GET` | `/api/v1/settings` | Ambil pengaturan aplikasi *(OD-08)* | `settings.manage` | — | `200` OK; `401`, `403` |
| `PUT` | `/api/v1/settings` | Perbarui pengaturan aplikasi *(OD-08)* | `settings.manage` | Body: `{"organization_name", "warehouse_address?", "default_minimum_stock", "timezone"}` | `200` OK; `401`, `403`, `422` |

---

## K. UI/UX & Design System

Aplikasi mengadopsi gaya **Modern Enterprise Admin Dashboard** yang bersih, terstruktur, berfokus pada keterbacaan angka/tabel (*high data-ink ratio*), minim dekorasi berlebihan, dan tanpa gradasi mencolok.

### K.1 Color Palette (Tailwind CSS Tokens)

| Peran Warna | Token / Hex | Penggunaan |
| :--- | :--- | :--- |
| **Background Canvas** | `#F8FAFC` (`slate-50`) | Latar utama area konten halaman |
| **Surface / Card** | `#FFFFFF` (`white`) | Kartu konten, tabel, modal, topbar |
| **Sidebar Surface** | `#0F172A` (`slate-900`) | Navigasi utama kiri (kontras tinggi, nyaman untuk kerja harian) |
| **Primary Brand** | `#4F46E5` (`indigo-600`) | Tombol aksi utama, link aktif, fokus ring input |
| **Primary Hover** | `#4338CA` (`indigo-700`) | Hover tombol utama |
| **Text Primary** | `#0F172A` (`slate-900`) | Judul, nilai KPI, isi utama |
| **Text Secondary** | `#64748B` (`slate-500`) | Label kolom, subjudul, metadata |
| **Border Default** | `#E2E8F0` (`slate-200`) | Garis batas kartu, input, pemisah tabel |
| **Success (Stok Aman / IN)** | `#059669` (`emerald-600`) / `#ECFDF5` | Status stok aman, transaksi masuk (`IN`), toast sukses |
| **Warning (Low Stock / Adjust)** | `#D97706` (`amber-600`) / `#FFFBEB` | Peringatan stok menipis, penyesuaian stok (`ADJUSTMENT`) |
| **Danger (Habis / OUT / Error)** | `#DC2626` (`red-600`) / `#FEF2F2` | Stok habis, validasi gagal, tombol konfirmasi destruktif |

### K.2 Typography, Spacing, Radius, & Shadow
- **Font Family**: `Inter` (UI & teks umum) dan `JetBrains Mono` / `monospace` untuk kode **SKU**, **Nomor Transaksi**, dan **Angka Tabel** (`tabular-nums`).
- **Skala Tipografi**:
  - Page Title (`h1`): `20px`–`24px`, `font-semibold` (`600`), `tracking-tight`.
  - Section Title (`h2`): `16px`, `font-semibold` (`600`).
  - Body / Table Cell: `13px`–`14px`, `font-normal` (`400`) atau `font-medium` (`500`).
  - Table Header / Micro Label: `11px`–`12px`, `font-semibold`, `uppercase`, `tracking-wider`.
- **Spacing System**: Kelipatan `4px` (`p-4` = 16px, `p-6` = 24px untuk padding card/page, `gap-4` / `gap-6` antar grid).
- **Border Radius**: `rounded-lg` (`8px`) untuk tombol, input, badge; `rounded-xl` (`12px`) untuk kartu dan modal.
- **Shadow**: Minimalis (`shadow-sm` untuk kartu ber-border `slate-200`, `shadow-xl` hanya untuk modal/dropdown mengambang).

### K.3 Pola Komponen & Interaksi
- **Button Variants**: `primary` (indigo solid), `secondary` (white + border slate-300), `danger` (red-600 solid untuk konfirmasi destruktif), `ghost` (transparan untuk aksi ikon tabel). Tinggi standar `36px` (`h-9`) atau `40px` (`h-10`).
- **Input Styles**: Border `1px solid slate-300`, focus ring `2px indigo-500/20` + border `indigo-600`, label di atas input, pesan error merah `12px` tepat di bawah input.
- **Table Styles**: Header latar `slate-50`, border horizontal tipis `slate-100`, baris hover `slate-50/70`, angka rata kanan atau tengah konsisten, aksi rata kanan.
- **Badge / Status Styles**: *Pill badge* lembut dengan ikon atau teks eksplisit (tidak mengandalkan warna saja sesuai prinsip aksesibilitas PRD utama).
- **Modal & Drawer**: Modal terpusat (`max-w-md` atau `max-w-lg`) dengan backdrop `bg-slate-900/50`; drawer mobile untuk sidebar.
- **Toast Notification**: Muncul di pojok kanan atas (`top-4 right-4`), otomatis hilang setelah `4 detik`, dapat ditutup manual.
- **Responsive & Mobile Navigation**:
  - Desktop (`>= 1024px`): Sidebar persisten di kiri, konten fleksibel (`max-w-7xl mx-auto`).
  - Tablet/Mobile (`< 1024px`): Sidebar tersembunyi di balik tombol hamburger pada Topbar; tabel dibungkus `overflow-x-auto`.

### K.4 Daftar Komponen Reusable Wajib
1. `AppLayout`: Pembungkus utama (Sidebar + Topbar + Outlet + Toast container).
2. `Sidebar`: Navigasi berbasis permission dengan dukungan mode collapsed & mobile drawer.
3. `Topbar`: Toggle sidebar, `Breadcrumb`, badge role user, menu profil & logout.
4. `PageHeader`: Judul halaman, deskripsi singkat, breadcrumb/back link, dan slot tombol aksi kanan.
5. `DataTable`: Tabel generik dengan dukungan *sorting*, *loading skeleton*, *empty state*, dan *row click*.
6. `SearchInput`: Input pencarian dengan ikon kaca pembesar, tombol clear (`X`), dan *debounce* 300ms.
7. `FilterBar`: Kontainer responsif untuk `SearchInput` dan dropdown filter serta tombol "Reset Filter".
8. `StatCard`: Kartu KPI Dashboard dengan judul, nilai utama, ikon, dan subteks pembanding.
9. `FormField`: Pembungkus label, tanda wajib (`*`), slot input/select, helper text, dan pesan error Zod/API.
10. `ConfirmDialog`: Dialog konfirmasi standar untuk aksi penting (posting transaksi, reversal, deaktivasi).
11. `StatusBadge`: Pemetaan konsisten untuk status `POSTED`, `REVERSED`, `IN`, `OUT`, `ADJUSTMENT`, `Aktif`, `Nonaktif`, `Stok Aman`, `Stok Rendah`, `Habis`.
12. `Pagination`: Navigasi halaman (Prev, nomor halaman, Next, info `Menampilkan X–Y dari Z data`, pemilih `per_page`).
13. `EmptyState`: Ilustrasi ikon netral, judul, deskripsi, dan tombol CTA opsional.
14. `LoadingSkeleton`: Placeholder animasi `animate-pulse` untuk kartu, form, dan baris tabel.

---

## L. Frontend Architecture

### L.1 Struktur Folder React (`frontend/src/`)

```text
frontend/src/
├── api/
│   ├── client.ts             # Konfigurasi instance Axios, baseURL /api/v1, interceptors
│   ├── auth.api.ts           # Endpoint auth & profile
│   ├── products.api.ts       # Endpoint products, categories, suppliers
│   ├── transactions.api.ts   # Endpoint transactions, stock-balances, adjustments
│   ├── dashboard.api.ts      # Endpoint summary, low-stock, chart
│   └── admin.api.ts          # Endpoint users, roles, audit-logs, reports, settings
├── components/
│   ├── layout/               # AppLayout.tsx, Sidebar.tsx, Topbar.tsx, PageHeader.tsx
│   ├── data-display/         # DataTable.tsx, StatCard.tsx, StatusBadge.tsx, Pagination.tsx
│   ├── feedback/             # ConfirmDialog.tsx, EmptyState.tsx, LoadingSkeleton.tsx, Toast.tsx
│   └── forms/                # FormField.tsx, SearchInput.tsx, FilterBar.tsx
├── hooks/
│   ├── useAuth.ts            # Akses user, role, helper hasPermission()
│   ├── useDebounce.ts        # Debounce input pencarian
│   └── useToast.ts           # Trigger notifikasi toast
├── pages/
│   ├── auth/                 # LoginPage.tsx, ProfilePage.tsx
│   ├── dashboard/            # DashboardPage.tsx
│   ├── products/             # ProductListPage.tsx, ProductCreatePage.tsx, ProductEditPage.tsx, ProductDetailPage.tsx
│   ├── categories/           # CategoryListPage.tsx
│   ├── suppliers/            # SupplierListPage.tsx
│   ├── transactions/         # TransactionInPage.tsx, TransactionInDetailPage.tsx, TransactionOutPage.tsx, TransactionOutDetailPage.tsx, AdjustmentPage.tsx, TransactionHistoryPage.tsx, TransactionDetailPage.tsx
│   ├── reports/              # ReportsPage.tsx
│   └── admin/                # UserListPage.tsx, RolePermissionPage.tsx, AuditLogPage.tsx, SettingsPage.tsx
├── routes/
│   ├── AppRouter.tsx         # Definisi React Router v6
│   └── ProtectedRoute.tsx    # Auth guard & Permission guard
├── schemas/                  # Skema validasi Zod (auth.schema.ts, product.schema.ts, transaction.schema.ts, dll.)
├── store/
│   └── authStore.ts          # Global auth state (token, user, permissions)
├── types/
│   └── index.ts              # Interface TypeScript seluruh model & API response
├── utils/
│   ├── formatters.ts         # Format tanggal lokal, angka, mata uang
│   └── errorHandler.ts       # Ekstraktor pesan error Axios/Laravel 422
├── App.tsx
└── main.tsx
```

### L.2 Mekanisme Teknis Frontend
1. **Routing & Role-Based Access (`ProtectedRoute`)**:
   - Seluruh rute selain `/login` dibungkus `ProtectedRoute` yang memeriksa keberadaan token dan memverifikasi sesi via `/auth/me`.
   - Rute khusus menerima prop `requiredPermission` (contoh: `requiredPermission="users.view"`). Jika user tidak memiliki permission tersebut, tampilkan halaman `403 Akses Ditolak` yang rapi.
2. **Token & Session Handling**:
   > **`OPEN DECISION` (OD-01: Autentikasi Sanctum Stateless Bearer Token vs Cookie SPA)**:
   > Dalam topologi 2 Application Server di belakang Nginx Load Balancer, *sticky session* tidak selalu aktif dan container tidak berbagi filesystem.
   > - **Rekomendasi**: Gunakan **Laravel Sanctum Stateless Bearer Token** (`Authorization: Bearer <token>`). Token disimpan di `localStorage` atau memori + disisipkan otomatis oleh Axios Request Interceptor. Dengan pola ini, request ke-1 dapat dilayani `APP-SERVER-01` dan request ke-2 dilayani `APP-SERVER-02` secara mulus tanpa masalah sinkronisasi session cookie atau CSRF mismatch. (Sebagai alternatif jika ingin cookie HTTP-only di masa depan, wajib mengaktifkan shared Redis/Database session store pada kedua VM).
3. **Server State (TanStack Query)**:
   - Setiap query menggunakan *queryKey* terstruktur (misal `['products', filters]`).
   - Setiap mutasi (`useMutation`) pada transaksi (`IN`, `OUT`, `ADJUSTMENT`, `REVERSE`) wajib memanggil `queryClient.invalidateQueries()` untuk `['products']`, `['transactions']`, `['dashboard']`, dan `['stock-balances']`.
4. **Form & Error Handling**:
   - Seluruh form menggunakan `useForm` (React Hook Form) + `zodResolver`.
   - Axios Response Interceptor mendeteksi `401 Unauthorized` -> hapus token lokal -> redirect ke `/login`. Error `422` dari Laravel dipetakan langsung ke `setError()` pada field form terkait.

---

## M. Backend Architecture

### M.1 Struktur Direktori Laravel (`backend/app/`)

```text
backend/app/
├── Exceptions/
│   └── InsufficientStockException.php
├── Exports/                   # Laravel Excel Export Classes (StockReportExport, TransactionReportExport)
├── Http/
│   ├── Controllers/Api/V1/    # Thin Controllers (hanya menerima Request, memanggil Service, mengembalikan Resource)
│   │   ├── AuthController.php
│   │   ├── UserController.php
│   │   ├── RoleController.php
│   │   ├── CategoryController.php
│   │   ├── SupplierController.php
│   │   ├── ProductController.php
│   │   ├── TransactionController.php
│   │   ├── StockBalanceController.php
│   │   ├── DashboardController.php
│   │   ├── ReportController.php
│   │   ├── AuditLogController.php
│   │   └── SettingController.php
│   ├── Middleware/            # Role/Permission checks (Spatie) & ForceJsonResponse
│   ├── Requests/              # FormRequest Validation (StoreProductRequest, StoreTransactionInRequest, StoreTransactionOutRequest, dll.)
│   └── Resources/             # API Resources untuk konsistensi JSON output (ProductResource, TransactionResource, dll.)
├── Models/                    # Eloquent Models + relasi + SoftDeletes (khusus master data)
├── Policies/                  # Laravel Policies untuk otorisasi tingkat model/aksi
└── Services/                  # Business Logic Layer
    ├── StockService.php       # Logika atomik Barang Masuk, Barang Keluar, Adjustment, & Reversal
    ├── TransactionNumberService.php
    ├── ReportService.php
    └── AuditLogService.php
```

### M.2 Prinsip Pemisahan Tanggung Jawab
- **Controller**: Dilarang menulis logika bisnis, perhitungan stok, atau query transaksi kompleks di dalam Controller. Controller hanya bertugas menerima `FormRequest`, memanggil `Service`, dan membungkus hasil ke dalam `API Resource`.
- **Form Request**: Bertanggung jawab atas validasi struktur input, tipe data, keunikan (`Rule::unique`), dan otorisasi awal (`authorize()`).
- **Service Layer (`StockService`)**:
  - Seluruh mutasi stok (`processGoodsIn`, `processGoodsOut`, `processAdjustment`, `processReversal`) **wajib** dibungkus dalam `DB::transaction(function () { ... }, 5)` (dengan retry deadlock otomatis).
  - Sebelum melakukan iterasi item pada transaksi keluar/masuk, array item **diurutkan berdasarkan `product_id` menaik** (`sortBy('product_id')`) agar urutan penguncian baris antar-request paralel selalu konsisten dan bebas *deadlock*.
  - Mengambil record `stock_balances` menggunakan `->lockForUpdate()->first()` (`SELECT ... FOR UPDATE` di PostgreSQL).
- **Queue / Jobs**: Pada versi 1.0, seluruh transaksi dan ekspor laporan skala kecil-menengah dijalankan secara sinkron untuk respons instan, dengan struktur `Jobs/` siap pakai bila ekspor laporan berukuran sangat besar membutuhkan pemrosesan asinkron di fase berikutnya.

---

## N. Security Specification

| Aspek Keamanan | Ketentuan Implementasi Teknis |
| :--- | :--- |
| **Authentication** | Laravel Sanctum Personal Access Tokens. Token memiliki masa berlaku terkonfigurasi (`expiration` di `config/sanctum.php`, misal 480 menit / 8 jam) dan di-revoke saat logout atau saat akun dinonaktifkan. |
| **Authorization (RBAC)** | Spatie Laravel Permission middleware pada seluruh route grup `/api/v1` privat + Laravel Policy untuk pengecekan granular. Endpoint tanpa token mengembalikan `401`; role/permission tidak sesuai mengembalikan `403`. |
| **Password Hashing** | Menggunakan `Hash::make()` (Bcrypt dengan cost factor `12` atau Argon2id) bawaan Laravel. Kolom `password` dan `remember_token` wajib berada di `$hidden` pada Model `User`. |
| **Input Validation** | Seluruh input divalidasi di server melalui Laravel `FormRequest`. Query database wajib menggunakan Eloquent ORM / Parameter Binding (anti SQL Injection). |
| **Rate Limiting** | Endpoint `POST /api/v1/auth/login` dibatasi maksimal `5 percobaan per menit` per kombinasi email+IP (`RateLimiter::for('login', ...)`). Endpoint API umum dibatasi `60–120 req/menit` per user/IP. |
| **Session & Multi-VM** | Karena menggunakan Bearer token Sanctum yang disimpan di PostgreSQL (`personal_access_tokens`), tidak ada ketergantungan pada local file session di `APP-SERVER-01` maupun `APP-SERVER-02`. |
| **CORS & CSRF** | `config/cors.php` hanya mengizinkan origin domain/IP Nginx Load Balancer (`192.168.56.10`) dan origin development (`localhost:3000` / `localhost:5173`). Karena menggunakan Bearer Token header (bukan cookie session), risiko CSRF pada endpoint API tereliminasi; jika cookie stateful diaktifkan, CSRF Sanctum wajib aktif. |
| **Environment Secrets** | `APP_KEY`, `DB_PASSWORD`, dan kredensial lainnya disimpan di `.env` pada masing-masing server/container (tidak pernah di-commit ke Git). Kedua App Server wajib menggunakan `APP_KEY` yang identik. |
| **Audit Log** | Setiap login, logout, perubahan master data, transaksi stok, penyesuaian stok, reversal, serta perubahan user/role dicatat ke tabel `audit_logs` beserta `user_id`, `ip_address`, `old_values`, dan `new_values`. |
| **Database Access Restrictions** | PostgreSQL pada `DB-SERVER` (`192.168.56.13`) dikonfigurasi (`pg_hba.conf` & `ufw`) agar **hanya** menerima koneksi port `5432` dari IP `APP-SERVER-01` (`192.168.56.11`) dan `APP-SERVER-02` (`192.168.56.12`), serta diblokir dari jaringan publik. |
| **Error Response Hygiene** | Pada mode produksi (`APP_DEBUG=false`), exception handler Laravel dilarang membocorkan *stack trace*, query SQL, atau path server ke response JSON; cukup kembalikan pesan ramah pengguna dengan kode status HTTP yang sesuai. |

---

## O. Testing & Acceptance Criteria

### O.1 Strategi & Jenis Pengujian

| Jenis Pengujian | Tool | Cakupan Pengujian |
| :--- | :--- | :--- |
| **Backend Unit Testing** | Pest / PHPUnit | Helper generator nomor transaksi, perhitungan selisih adjustment, validasi aturan domain pada `StockService`. |
| **Backend Feature & API Testing** | Pest / PHPUnit | Seluruh endpoint `/api/v1/*`: skenario sukses, validasi `422`, `404`, format JSON Resource, serta ekspor Excel/PDF. |
| **Authorization Testing** | Pest / PHPUnit | Memastikan setiap role (`administrator`, `petugas_gudang`, `manager`, `viewer`) hanya bisa mengakses endpoint sesuai Permission Matrix dan mendapat `403` untuk aksi terlarang. |
| **Stock Integrity & Concurrent Testing** | Pest / PHPUnit + k6 | Simulasi 10+ request paralel `POST /api/v1/transactions/out` terhadap produk dengan stok terbatas untuk memastikan tidak ada saldo negatif dan total item keluar tidak melebihi stok awal. |
| **Frontend Component Testing** | Vitest + React Testing Library | Validasi form Zod (SKU, kuantitas `> 0`, stok keluar melebihi stok tersedia), rendering `StatusBadge`, `DataTable`, dan proteksi menu berdasarkan permission. |
| **End-to-End (E2E) Testing** | Playwright | Alur lengkap browser melalui Nginx Load Balancer: Login -> Tambah Barang -> Barang Masuk -> Barang Keluar -> Cek Riwayat & Audit Log -> Logout. |

### O.2 Acceptance Criteria per Modul

- **Auth & RBAC**: Login valid mengembalikan token & permissions; kredensial salah ditolak (`401`/`422`); akun nonaktif ditolak (`403`); setiap endpoint privat menolak akses tanpa token (`401`) atau role tidak berwenang (`403`).
- **Master Data**: Admin dapat CRUD Barang, Kategori, Pemasok; SKU duplikat & kategori duplikat ditolak (`422`); kategori yang masih dipakai barang tidak bisa dihapus (`422`); barang baru otomatis memiliki `stock_balances.quantity = 0`.
- **Transaksi & Stok**: Barang masuk menambah stok; barang keluar mengurangi stok; barang keluar melebihi stok ditolak (`422`) tanpa mengubah saldo; penyesuaian stok mencatat `before`, `after`, `difference`, dan `reason`; reversal hanya oleh Admin dan membalik saldo secara atomik.
- **Dashboard & Laporan**: KPI dashboard akurat sesuai data DB; grafik Recharts berubah sesuai periode `7d`/`30d`/`12m`; laporan stok dan transaksi dapat difilter dan diunduh dalam format `.xlsx` dan `.pdf`.
- **Audit Log**: Setiap operasi kritis tercatat dengan timestamp, pelaku, dan payload perubahan.

### O.3 Skenario Pengujian Given-When-Then

#### Skenario 1: Transaksi Barang Masuk (`IN`)
- **Given**: User login sebagai `petugas_gudang`, produk `ELK-SSD-512GB` aktif dengan stok saat ini `10 unit`, dan pemasok `PT Mitra Logistik` aktif.
- **When**: User membuka `/transactions/in`, memilih pemasok tersebut, menambahkan produk `ELK-SSD-512GB` dengan kuantitas `15`, lalu menekan "Simpan Transaksi" dan mengonfirmasi dialog.
- **Then**: Sistem mengembalikan HTTP `201`, membuat record `inventory_transactions` bertipe `IN` berstatus `POSTED`, menambahkan `stock_balances.quantity` menjadi `25`, mencatat `audit_logs`, dan mengarahkan user ke halaman detail transaksi.

#### Skenario 2: Transaksi Barang Keluar (`OUT`) Valid
- **Given**: User login sebagai `petugas_gudang`, produk `ELK-SSD-512GB` memiliki stok tersedia `25 unit`.
- **When**: User membuka `/transactions/out`, memilih `ELK-SSD-512GB` dengan kuantitas `5`, lalu mengonfirmasi penyimpanan.
- **Then**: Sistem mengunci baris stok dengan `SELECT ... FOR UPDATE`, memverifikasi `25 >= 5`, mengembalikan HTTP `201`, mengurangi `stock_balances.quantity` menjadi `20`, dan mencatat transaksi `OUT` berstatus `POSTED`.

#### Skenario 3: Penolakan Barang Keluar Melebihi Stok (Termasuk Concurrency)
- **Given**: Produk `ELK-RAM-16GB` memiliki stok `5 unit`. Dua petugas mengirim request `POST /api/v1/transactions/out` secara bersamaan masing-masing meminta `4 unit`.
- **When**: Kedua request tiba di `APP-SERVER-01` dan `APP-SERVER-02` pada saat yang sama.
- **Then**: PostgreSQL mengunci baris `stock_balances` untuk request pertama -> request pertama sukses (`201`) dan saldo menjadi `1 unit` -> request kedua membaca saldo `1 unit`, gagal validasi (`1 < 4`), melakukan *rollback* transaksi, mengembalikan HTTP `422`, dan saldo akhir di database tetap `1` (tidak pernah negatif).

#### Skenario 4: Penyesuaian Stok (`Stock Adjustment`)
- **Given**: User login sebagai `manager`, produk `KMS-BBL-50M` tercatat di sistem sebanyak `10 roll`, namun hasil hitung fisik di gudang hanya `8 roll` karena `2 roll` rusak.
- **When**: Manager membuka `/transactions/adjustment`, memilih `KMS-BBL-50M`, mengisi kuantitas setelah penyesuaian `8`, mengisi alasan `"2 roll rusak terkena air saat pemindahan rak"`, dan mengonfirmasi.
- **Then**: Sistem menyimpan transaksi bertipe `ADJUSTMENT`, mencatat pada `stock_adjustments` (`quantity_before: 10`, `quantity_after: 8`, `difference: -2`, `user_id` Manager), memperbarui `stock_balances.quantity` menjadi `8`, dan mencatatnya di `audit_logs`.

#### Skenario 5: Reversal Transaksi oleh Administrator
- **Given**: User login sebagai `administrator` dan melihat transaksi `TRX-OUT-20261208-0001` (keluar `5 unit`, status `POSTED`, stok barang saat ini `20`).
- **When**: Admin menekan "Reverse Transaksi" pada halaman detail dan mengisi alasan `"Salah input jumlah pengiriman"`.
- **Then**: Sistem mengubah status transaksi menjadi `REVERSED`, mengembalikan `5 unit` ke `stock_balances` (menjadi `25`), dan mencatat event `TRANSACTION_REVERSED` di `audit_logs`.

---

## P. Development Roadmap

Urutan implementasi disusun berdasarkan dependensi teknis antarmodul agar tim pengembang dapat bekerja bertahap dan teruji:

| Fase | Nama Fase | Lingkup Pekerjaan | Dependensi |
| :---: | :--- | :--- | :--- |
| **1** | **Project Foundation** | Inisialisasi monorepo (`backend/` Laravel 11, `frontend/` React + Vite + Tailwind), konfigurasi linter (Laravel Pint, ESLint/TypeScript), koneksi PostgreSQL. | — |
| **2** | **Database Schema** | Pembuatan seluruh migration (`roles`, `permissions`, `users`, `categories`, `suppliers`, `products`, `stock_balances`, `inventory_transactions`, `inventory_transaction_items`, `stock_adjustments`, `audit_logs`, `settings`) beserta constraint & seeder awal. | Fase 1 |
| **3** | **Authentication** | Implementasi Sanctum token auth (`/auth/login`, `/auth/logout`, `/auth/me`, `/auth/profile`, `/auth/password`), rate limiter login, Axios interceptor, dan halaman `/login` & `/profile`. | Fase 2 |
| **4** | **RBAC** | Setup Spatie Laravel Permission, middleware route API, seeder 4 role & seluruh permission, `ProtectedRoute` frontend, halaman `/users` & `/roles`. | Fase 2, 3 |
| **5** | **Master Data** | Implementasi backend & frontend CRUD untuk Manajemen Kategori (`/categories`), Manajemen Pemasok (`/suppliers`), dan Manajemen Barang (`/products`, create, edit, detail) beserta inisialisasi `stock_balances`. | Fase 4 |
| **6** | **Inventory Transaction** | Implementasi `StockService` (Goods In, Goods Out) dengan `DB::transaction()` dan `lockForUpdate()`, halaman `/transactions/in`, `/transactions/out`, serta halaman detailnya. | Fase 5 |
| **7** | **Stock Management** | Implementasi Stock Adjustment (`/transactions/adjustment`), Riwayat Transaksi (`/transactions`), Detail Transaksi (`/transactions/:id`), dan fitur Reversal Admin. | Fase 6 |
| **8** | **Dashboard** | Implementasi endpoint agregasi `/dashboard/*` dan halaman Dashboard dengan `StatCard`, grafik Recharts (`7d`/`30d`/`12m`), widget stok minimum, dan aktivitas terbaru. | Fase 5, 6, 7 |
| **9** | **Reports** | Implementasi endpoint pratinjau laporan stok & transaksi, integrasi Laravel Excel (`.xlsx`) dan DomPDF (`.pdf`), serta halaman `/reports`. | Fase 5, 6, 7 |
| **10** | **Audit Log & Settings** | Implementasi `AuditLogService` di seluruh mutasi, halaman `/audit-logs` dengan JSON payload viewer, dan halaman `/settings`. | Fase 3–9 |
| **11** | **Testing** | Penulisan dan eksekusi Pest/PHPUnit (unit, feature, auth, concurrency test), Vitest component tests, dan Playwright E2E tests. | Fase 1–10 |
| **12** | **Integration & Deployment Prep** | Pembuatan `Dockerfile` (backend & frontend), `docker-compose.yml`, konfigurasi Nginx Load Balancer (`APP-SERVER-01`, `APP-SERVER-02`, `DB-SERVER`, `LB-SERVER`), uji *round-robin* & *failover* di VirtualBox Multi-VM. | Fase 11 |

---

## Ringkasan Open Decisions

Berikut daftar keputusan desain yang belum dirinci di PRD utama dan telah didokumentasikan sebagai `OPEN DECISION` beserta rekomendasinya pada dokumen ini:

| ID | Topik | Rekomendasi PRD Web Application |
| :--- | :--- | :--- |
| **OD-01** | Pola Autentikasi Sanctum pada Multi-VM | Gunakan **Stateless Bearer Token** (`Authorization: Bearer`) agar request antar `APP-SERVER-01` dan `APP-SERVER-02` berjalan mulus tanpa *sticky session* maupun konflik CSRF. |
| **OD-02** | Kolom Harga pada Master Barang (`products`) | Pertahankan tabel `products` sesuai Section 7.2 PRD utama dan catat `unit_cost` pada `inventory_transaction_items` saat Barang Masuk. |
| **OD-03** | Penggunaan Status `DRAFT` Transaksi | Pada v1.0, seluruh transaksi yang disubmit langsung berstatus `POSTED` (*single-step*) tanpa alur approval baru; enum `DRAFT` tetap disiapkan di DB. |
| **OD-04** | Implementasi RBAC Database | Gunakan **Spatie Laravel Permission** (`roles`, `permissions`, `model_has_roles`, `role_has_permissions`) dengan kolom tambahan `label` pada `roles`. |
| **OD-05** | Soft Delete vs Deaktivasi Master Data | Gunakan `is_active` + `SoftDeletes` (`deleted_at`) pada master data (`users`, `categories`, `products`, `suppliers`); larang keras soft-delete pada tabel ledger & audit log. |
| **OD-06** | Reversal pada Transaksi `ADJUSTMENT` | Reversal hanya untuk transaksi `IN` dan `OUT` (`POSTED`). Koreksi `ADJUSTMENT` dilakukan dengan membuat `ADJUSTMENT` baru. |
| **OD-07** | Format Nomor Transaksi Otomatis | Gunakan format `TRX-{TYPE}-{YYYYMMDD}-{XXXX}` yang digenerate secara atomik di backend `StockService`. |
| **OD-08** | Penyimpanan Pengaturan Sistem (`/settings`) | Simpan pengaturan umum pada tabel database `settings` agar tersinkron di kedua Application Server. |

---
**Akhir Dokumen `PRD_WEB_APPLICATION.md` — Versi 1.0**
