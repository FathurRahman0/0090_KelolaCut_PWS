# KelolaCut — Web Service Manajemen Keuangan & Operasional Barbershop

Backend REST API berbasis Express.js, Sequelize ORM, dan PostgreSQL (Supabase) untuk mengelola operasional barbershop oleh Owner. Dilengkapi autentikasi JWT (access & refresh token), otorisasi berbasis role (`owner`), validasi input terpisah, upload foto karyawan, dokumentasi interaktif Swagger UI (`/api-docs`), serta asisten virtual AI KelolaCut di halaman utama (`/`).

## Tautan Proyek

- **Deployment Vercel (Asisten Virtual AI):** [https://0090-kelola-cut-pws.vercel.app](https://0090-kelola-cut-pws.vercel.app)
- **Dokumentasi Swagger UI:** [https://0090-kelola-cut-pws.vercel.app/api-docs](https://0090-kelola-cut-pws.vercel.app/api-docs)
- **Spesifikasi OpenAPI JSON:** [https://0090-kelola-cut-pws.vercel.app/openapi.json](https://0090-kelola-cut-pws.vercel.app/openapi.json)
- **Dokumentasi Perancangan Sistem (ERD dan Use Case):** [https://docs.google.com/document/d/107P4niTmtLRkdDEKp4OV6KZkyYUEaQ_Uv0IghryeW6I/edit?usp=sharing](https://docs.google.com/document/d/107P4niTmtLRkdDEKp4OV6KZkyYUEaQ_Uv0IghryeW6I/edit?usp=sharing)

## Fitur Utama

1. **Autentikasi & Otorisasi (`owner`):** Registrasi akun Owner, login dengan JWT access token dan refresh token, perbarui sesi (`/api/auth/refresh`), cek profil, dan logout.
2. **Manajemen Karyawan / Barber (CRUDS):** Kelola data kapster, pencarian dan filter status, ubah status aktif, upload/hapus foto profil (Multer + Supabase Storage), serta pengaturan dan riwayat perubahan gaji.
3. **Inventaris & Pergerakan Stok (CRUDS):** Kelola data barang, pencarian dan filter stok rendah, catat stok masuk (terintegrasi pencatatan pengeluaran otomatis bila dari pembelian), stok keluar, dan riwayat pergerakan stok.
4. **Pemasukan (CRUDS):** Pencatatan transaksi pendapatan lengkap dengan pencarian sumber, filter rentang tanggal, dan perhitungan total.
5. **Pengeluaran (CRUDS):** Pencatatan biaya operasional per kategori, proteksi pengeluaran yang terhubung otomatis dengan gaji/stok, pencarian, dan filter periode.
6. **Pembayaran Gaji (CRUDS):** Ringkasan status pembayaran gaji per periode (`YYYY-MM`), pencatatan pembayaran yang otomatis membuat catatan pengeluaran kategori Gaji, pencarian riwayat, ubah tanggal bayar, dan pembatalan pembayaran.
7. **Dashboard & Laporan Keuangan:** Ringkasan pemasukan, pengeluaran, keuntungan bersih, grafik pendapatan, pengingat stok rendah, serta laporan keuangan per periode.
8. **Asisten Virtual KelolaCut:** Antarmuka chatbot non-teknis berbasis Gemini AI (`/`) yang terhubung dengan ringkasan data operasional barbershop secara langsung.

## Struktur Proyek

```text
├── config/                  # Konfigurasi Sequelize dan koneksi database
├── controller/              # Logika bisnis per modul + chatbot AI
├── docs/                    # Spesifikasi OpenAPI 3.0.3, Swagger UI, ERD & Use Case (.puml)
├── middleware/              # Auth JWT, role owner, Multer upload, & validators
├── models/                  # Model Sequelize dan relasi antarentitas
├── public/                  # Antarmuka web Asisten Virtual KelolaCut
├── routes/                  # Definisi endpoint REST API & chat streaming
├── tests/                   # Smoke test routing, Swagger, dan proteksi JWT
├── utils/                   # Utilitas JWT, storage, error handling, tanggal, & gaji
├── index.js                 # Entry point Express (kompatibel lokal & Vercel)
├── vercel.json              # Konfigurasi routing deployment Vercel
└── .env.example             # Contoh konfigurasi environment
