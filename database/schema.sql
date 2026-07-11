-- ============================================
-- SIAKAD SD Lite — Supabase Database Schema
-- Jalankan di Supabase SQL Editor
-- ============================================

-- Drop existing tables if any (urutan penting karena foreign key)
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS grades CASCADE;
DROP TABLE IF EXISTS attendance CASCADE;
DROP TABLE IF EXISTS students CASCADE;
DROP TABLE IF EXISTS classes CASCADE;
DROP TABLE IF EXISTS teachers CASCADE;
DROP TABLE IF EXISTS tarif CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- ============================================
-- Tabel: teachers (Guru & Staf)
-- ============================================
CREATE TABLE teachers (
  id TEXT PRIMARY KEY,
  nip TEXT NOT NULL,
  nama TEXT NOT NULL,
  jabatan TEXT,
  bidang_studi TEXT DEFAULT '-',
  status TEXT DEFAULT 'aktif',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- Tabel: classes (Kelas)
-- ============================================
CREATE TABLE classes (
  id TEXT PRIMARY KEY,
  nama TEXT NOT NULL,
  tingkat INT NOT NULL,
  tahun_ajaran TEXT DEFAULT '2025/2026',
  wali_kelas_id TEXT REFERENCES teachers(id) ON DELETE SET NULL,
  wali_kelas_nama TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- Tabel: students (Siswa)
-- ============================================
CREATE TABLE students (
  id TEXT PRIMARY KEY,
  nisn TEXT NOT NULL,
  nama TEXT NOT NULL,
  tempat_lahir TEXT,
  tanggal_lahir TEXT,
  jenis_kelamin TEXT,
  nama_orang_tua TEXT,
  kontak_orang_tua TEXT,
  alamat TEXT,
  kelas_id TEXT REFERENCES classes(id) ON DELETE SET NULL,
  kelas_nama TEXT,
  status TEXT DEFAULT 'aktif',
  tahun_masuk INT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- Tabel: attendance (Presensi)
-- ============================================
CREATE TABLE attendance (
  id TEXT PRIMARY KEY,
  siswa_id TEXT REFERENCES students(id) ON DELETE CASCADE,
  siswa_nama TEXT,
  kelas_id TEXT REFERENCES classes(id) ON DELETE CASCADE,
  kelas_nama TEXT,
  tanggal TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Hadir','Sakit','Izin','Alfa')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- Tabel: grades (Nilai)
-- ============================================
CREATE TABLE grades (
  id TEXT PRIMARY KEY,
  siswa_id TEXT REFERENCES students(id) ON DELETE CASCADE,
  siswa_nama TEXT,
  kelas_id TEXT REFERENCES classes(id) ON DELETE CASCADE,
  kelas_nama TEXT,
  mata_pelajaran TEXT NOT NULL,
  semester TEXT DEFAULT 'Ganjil',
  tahun_ajaran TEXT DEFAULT '2025/2026',
  uh1 INT DEFAULT 0,
  uh2 INT DEFAULT 0,
  tugas INT DEFAULT 0,
  uts INT DEFAULT 0,
  uas INT DEFAULT 0,
  rata_rata INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- Tabel: payments (Pembayaran)
-- ============================================
CREATE TABLE payments (
  id TEXT PRIMARY KEY,
  siswa_id TEXT REFERENCES students(id) ON DELETE CASCADE,
  siswa_nama TEXT,
  kelas_id TEXT REFERENCES classes(id) ON DELETE CASCADE,
  kelas_nama TEXT,
  jenis TEXT NOT NULL,
  bulan TEXT,
  bulan_index INT,
  tahun INT DEFAULT 2026,
  nominal INT NOT NULL,
  tanggal_bayar TEXT,
  status TEXT DEFAULT 'Lunas',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- Tabel: tarif (Master Tarif)
-- ============================================
CREATE TABLE tarif (
  id TEXT PRIMARY KEY,
  nama TEXT NOT NULL,
  nominal INT NOT NULL,
  keterangan TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- Tabel: users (Akun Pengguna)
-- ============================================
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  nama TEXT NOT NULL,
  nama_lengkap TEXT,
  role TEXT NOT NULL CHECK (role IN ('admin', 'guru')),
  status TEXT DEFAULT 'aktif',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- Row Level Security (RLS)
-- ============================================
ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE grades ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE tarif ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Policy: Allow all for anon key (development)
-- ⚠️ Untuk production, ganti dengan policy yang lebih ketat!
CREATE POLICY "Allow all for anon" ON teachers FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for anon" ON classes FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for anon" ON students FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for anon" ON attendance FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for anon" ON grades FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for anon" ON payments FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for anon" ON tarif FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for anon" ON users FOR ALL USING (true) WITH CHECK (true);

-- ============================================
-- Index untuk query yang sering dipakai
-- ============================================
CREATE INDEX idx_students_kelas ON students(kelas_id);
CREATE INDEX idx_students_status ON students(status);
CREATE INDEX idx_attendance_kelas_date ON attendance(kelas_id, tanggal);
CREATE INDEX idx_attendance_siswa ON attendance(siswa_id);
CREATE INDEX idx_grades_siswa ON grades(siswa_id);
CREATE INDEX idx_grades_kelas_mapel ON grades(kelas_id, mata_pelajaran);
CREATE INDEX idx_payments_siswa ON payments(siswa_id);
CREATE INDEX idx_payments_tahun ON payments(tahun);
CREATE INDEX idx_users_username ON users(username);
