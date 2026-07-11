Berikut adalah draf **Product Requirements Document (PRD)** untuk Aplikasi Manajemen Sekolah Dasar (SD) yang dirancang secara terstruktur dan komprehensif. Anda dapat menggunakan dokumen ini sebagai panduan dasar atau membagikannya kepada tim.

---

# PRODUCT REQUIREMENTS DOCUMENT (PRD)

**Nama Produk:** Aplikasi Manajemen SD (SIAKAD SD Lite)
**Platform:** Google Apps Script (Frontend/Middleware) & Supabase (Database)
**Status Dokumen:** Draf / Perencanaan Awal

## 1. Latar Belakang dan Tujuan

**Latar Belakang:**
Banyak Sekolah Dasar masih mengandalkan pencatatan manual atau file Excel/Spreadsheet yang terpisah-pisah untuk mengelola data siswa, nilai, presensi, dan keuangan. Hal ini menyebabkan redudansi data, kesulitan rekapitulasi, dan rentannya data hilang.

**Tujuan Produk:**
Membangun sistem manajemen sekolah yang terpusat, hemat biaya (memanfaatkan ekosistem Google Workspace gratis dan Supabase tier gratis/murah), serta mudah digunakan oleh staf sekolah tanpa memerlukan instalasi aplikasi khusus.

## 2. Aktor dan Hak Akses (User Personas)

| Peran Pengguna | Deskripsi Akses & Antarmuka Utama | Fokus Tugas |
| --- | --- | --- |
| **Admin / Tata Usaha (TU)** | Akses penuh (CRUD). Antarmuka via Google Sheets khusus atau GAS Web App (Dashboard). | Mengelola data induk siswa, mutasi, jadwal kelas, dan menerima pembayaran SPP. |
| **Guru / Wali Kelas** | Akses terbatas. Antarmuka via Google Forms atau Web App responsif. | Menginput presensi harian, nilai tugas/ujian, dan mencetak draf rapor. |
| **Wali Murid** | Akses baca (*Read-only*). Antarmuka via Web App ringan (Cek NISN) / Email / WA. | Memantau kehadiran anak, melihat tagihan SPP, dan melihat ringkasan nilai. |

---

## 3. Kebutuhan Fungsional (Core Features)

### A. Modul Data Induk (Master Data)

* **Manajemen Siswa:** Tambah, edit, arsip data siswa (NISN, Nama, TTL, Nama Orang Tua, Kontak, Status Aktif).
* **Manajemen Pegawai/Guru:** Pencatatan NIP, Nama, Jabatan, dan Bidang Studi.
* **Manajemen Kelas:** Pembuatan kelas per tahun ajaran (misal: Kelas 1A, 1B) dan penugasan Wali Kelas.

### B. Modul Akademik & Presensi

* **Presensi Harian:** Guru dapat memilih kelas, tanggal, dan mencentang status siswa (Hadir, Sakit, Izin, Alfa).
* **Manajemen Nilai:**
* Input nilai Formatif (Ulangan Harian, Tugas) dan Sumatif (UTS, UAS).
* Sistem menghitung rata-rata nilai secara otomatis.


* **Cetak Rapor:** *Generate* data nilai ke dalam *template* Google Docs untuk dicetak atau diunduh sebagai PDF.

### C. Modul Keuangan (SPP & Iuran)

* **Master Tarif:** Penentuan nominal SPP per angkatan atau uang gedung.
* **Pencatatan Transaksi:** TU dapat mencatat pembayaran masuk berdasarkan ID Siswa, tanggal, dan jenis bayaran.
* **Dashboard Tunggakan:** Fitur untuk menampilkan daftar siswa yang belum melunasi pembayaran pada bulan berjalan.

---

## 4. Spesifikasi Teknis & Arsitektur

* **Database (Backend):**
* **Supabase (PostgreSQL):** Menyimpan seluruh data relasional. Skema mencakup tabel `students`, `teachers`, `classes`, `attendance`, `grades`, dan `payments`.
* **REST API (PostgREST):** API bawaan Supabase untuk interaksi data.


* **Middleware & Frontend (Google Workspace):**
* **Google Apps Script (GAS):** Bertindak sebagai *backend logic* yang menghubungkan UI Google dengan Supabase via `UrlFetchApp`.
* **Google Sheets:** Sebagai *Admin Dashboard* (menggunakan *custom menu* Apps Script untuk Sinkronisasi Data, *Push* ke Supabase, dsb).
* **Google Forms / HTML Web App:** Sebagai antarmuka input data harian yang ramah HP (untuk Guru).


* **Keamanan (Security):**
* Autentikasi akun Google (hanya email domain sekolah/guru yang diizinkan mengakses Form/Web App internal).
* Supabase *Service Role Key* disimpan secara rahasia di dalam *Script Properties* pada Apps Script.



---

## 5. Fase Pengembangan (Roadmap)

1. **Fase 1: Minimum Viable Product (MVP)**
* Desain skema tabel di Supabase.
* Koneksi Google Apps Script ke Supabase (Fungsi GET & POST).
* Modul Data Induk (Siswa & Kelas) dan Presensi Dasar.


2. **Fase 2: Akademik & Rapor**
* Input nilai via Google Forms/Web App.
* Integrasi Apps Script dengan Google Docs untuk auto-generate PDF Rapor.


3. **Fase 3: Keuangan & Notifikasi (Opsional)**
* Modul pembayaran SPP.
* Pengiriman *email* atau pesan otomatis ke wali murid jika ada tunggakan atau rekap bulanan.


