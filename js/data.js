/* ============================================
   SIAKAD SD Lite — Data Layer
   Hybrid: In-memory cache + Supabase sync
   Fallback: localStorage jika Supabase offline
   ============================================ */

const DataStore = {
  // In-memory cache
  _cache: {},
  _connected: false,

  // Storage Keys (tetap sama untuk kompatibilitas)
  KEYS: {
    SISWA: 'siakad_siswa',
    GURU: 'siakad_guru',
    KELAS: 'siakad_kelas',
    PRESENSI: 'siakad_presensi',
    NILAI: 'siakad_nilai',
    PEMBAYARAN: 'siakad_pembayaran',
    TARIF: 'siakad_tarif',
    SETTINGS: 'siakad_settings',
    SEEDED: 'siakad_seeded'
  },

  // Map storage keys → Supabase table names
  TABLE_MAP: {
    siakad_siswa: 'students',
    siakad_guru: 'teachers',
    siakad_kelas: 'classes',
    siakad_presensi: 'attendance',
    siakad_nilai: 'grades',
    siakad_pembayaran: 'payments',
    siakad_tarif: 'tarif'
  },

  // ============================================
  // Initialization — Load from Supabase or localStorage
  // ============================================
  async init() {
    try {
      // Test Supabase connection
      const connected = await SupabaseClient.ping();
      if (!connected) throw new Error('Supabase not reachable');

      console.log('🔌 Connected to Supabase');
      this._connected = true;

      // Load all tables into cache
      for (const [key, table] of Object.entries(this.TABLE_MAP)) {
        try {
          const rows = await SupabaseClient.fetchAll(table);
          this._cache[key] = rows.map(row => objToCamel(row));
        } catch (err) {
          console.warn(`⚠️ Failed to load ${table}:`, err.message);
          this._cache[key] = [];
        }
      }

      // Seed if tables are empty
      const hasData = this.getAll(this.KEYS.GURU).length > 0;
      if (!hasData) {
        console.log('📦 Seeding data ke Supabase...');
        await this.seedToSupabase();
      }

      console.log('✅ Data loaded from Supabase');

    } catch (err) {
      console.warn('⚠️ Supabase offline, using localStorage:', err.message);
      this._connected = false;

      // Fallback: load from localStorage
      for (const key of Object.values(this.KEYS)) {
        const data = localStorage.getItem(key);
        this._cache[key] = data ? JSON.parse(data) : [];
      }

      // Seed localStorage if needed
      if (!localStorage.getItem(this.KEYS.SEEDED)) {
        this._seedLocalStorage();
      }
    }

    return this._connected;
  },

  // ============================================
  // CRUD — Synchronous reads from cache
  // ============================================
  getAll(key) {
    return this._cache[key] || [];
  },

  getById(key, id) {
    return this.getAll(key).find(item => item.id === id);
  },

  search(key, query, fields) {
    const q = query.toLowerCase();
    return this.getAll(key).filter(item =>
      fields.some(field => (item[field] || '').toLowerCase().includes(q))
    );
  },

  // ============================================
  // CRUD — Write to cache + async Supabase sync
  // ============================================
  add(key, item) {
    item.id = this.generateId();
    item.createdAt = new Date().toISOString();

    // Update cache
    if (!this._cache[key]) this._cache[key] = [];
    this._cache[key].push(item);

    // Sync to Supabase (async, fire-and-forget)
    if (this._connected) {
      const table = this.TABLE_MAP[key];
      if (table) {
        SupabaseClient.insert(table, prepareForDB(item)).catch(err =>
          console.error(`❌ Supabase INSERT ${table}:`, err.message)
        );
      }
    } else {
      // localStorage fallback
      this._saveToLocalStorage(key);
    }

    return item;
  },

  update(key, id, updates) {
    const items = this.getAll(key);
    const index = items.findIndex(item => item.id === id);
    if (index === -1) return null;

    // Update cache
    items[index] = { ...items[index], ...updates, updatedAt: new Date().toISOString() };
    this._cache[key] = items;

    // Sync to Supabase
    if (this._connected) {
      const table = this.TABLE_MAP[key];
      if (table) {
        SupabaseClient.update(table, id, prepareForDB(updates)).catch(err =>
          console.error(`❌ Supabase UPDATE ${table}:`, err.message)
        );
      }
    } else {
      this._saveToLocalStorage(key);
    }

    return items[index];
  },

  remove(key, id) {
    // Update cache
    this._cache[key] = this.getAll(key).filter(item => item.id !== id);

    // Sync to Supabase
    if (this._connected) {
      const table = this.TABLE_MAP[key];
      if (table) {
        SupabaseClient.delete(table, id).catch(err =>
          console.error(`❌ Supabase DELETE ${table}:`, err.message)
        );
      }
    } else {
      this._saveToLocalStorage(key);
    }
  },

  // Save entire array — used by presensi & nilai modules
  // Performs a smart diff to sync additions/deletions/updates to Supabase
  save(key, items) {
    if (this._connected) {
      const oldItems = this._cache[key] || [];
      const oldMap = new Map(oldItems.map(i => [i.id, i]));
      const newMap = new Map(items.map(i => [i.id, i]));
      const table = this.TABLE_MAP[key];

      if (table) {
        // Delete removed items
        for (const [id] of oldMap) {
          if (!newMap.has(id)) {
            SupabaseClient.delete(table, id).catch(err =>
              console.error(`❌ Supabase DELETE ${table}:`, err.message)
            );
          }
        }

        // Insert new items
        const toInsert = [];
        for (const [id, item] of newMap) {
          if (!oldMap.has(id)) {
            toInsert.push(prepareForDB(item));
          }
        }
        if (toInsert.length > 0) {
          SupabaseClient.insert(table, toInsert).catch(err =>
            console.error(`❌ Supabase BATCH INSERT ${table}:`, err.message)
          );
        }

        // Update modified items
        for (const [id, item] of newMap) {
          if (oldMap.has(id)) {
            const oldItem = oldMap.get(id);
            if (JSON.stringify(oldItem) !== JSON.stringify(item)) {
              SupabaseClient.update(table, id, prepareForDB(item)).catch(err =>
                console.error(`❌ Supabase UPDATE ${table}:`, err.message)
              );
            }
          }
        }
      }

      // Update cache
      this._cache[key] = [...items];

    } else {
      // localStorage fallback
      this._cache[key] = [...items];
      this._saveToLocalStorage(key);
    }
  },

  // ============================================
  // Helpers
  // ============================================
  generateId() {
    return 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 9);
  },

  _saveToLocalStorage(key) {
    localStorage.setItem(key, JSON.stringify(this._cache[key] || []));
  },

  // ============================================
  // Stats (same as before, reads from cache)
  // ============================================
  getStats() {
    const siswa = this.getAll(this.KEYS.SISWA).filter(s => s.status === 'aktif');
    const guru = this.getAll(this.KEYS.GURU).filter(g => g.status === 'aktif');
    const kelas = this.getAll(this.KEYS.KELAS);
    const today = new Date().toISOString().split('T')[0];
    const presensiToday = this.getAll(this.KEYS.PRESENSI).filter(p => p.tanggal === today);

    const hadirToday = presensiToday.filter(p => p.status === 'Hadir').length;
    const totalToday = presensiToday.length;
    const kehadiranPersen = totalToday > 0 ? Math.round((hadirToday / totalToday) * 100) : 0;

    const pembayaran = this.getAll(this.KEYS.PEMBAYARAN);
    const currentMonth = new Date().getMonth();
    let tunggakan = 0;
    siswa.forEach(s => {
      const paid = pembayaran.filter(p => p.siswaId === s.id && p.tahun === 2026);
      if (paid.length < currentMonth + 1) tunggakan++;
    });

    return {
      totalSiswa: siswa.length,
      totalGuru: guru.length,
      totalKelas: kelas.length,
      kehadiranPersen,
      hadirToday,
      totalToday,
      tunggakan
    };
  },

  getPresensiWeekly() {
    const presensi = this.getAll(this.KEYS.PRESENSI);
    const days = [];
    const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

    for (let d = 6; d >= 0; d--) {
      const date = new Date();
      date.setDate(date.getDate() - d);
      const tanggal = date.toISOString().split('T')[0];
      const dayPresensi = presensi.filter(p => p.tanggal === tanggal);
      const hadir = dayPresensi.filter(p => p.status === 'Hadir').length;
      const total = dayPresensi.length;
      days.push({
        day: dayNames[date.getDay()],
        date: tanggal,
        hadir,
        total,
        persen: total > 0 ? Math.round((hadir / total) * 100) : 0
      });
    }
    return days;
  },

  // ============================================
  // Seed Data to Supabase
  // ============================================
  async seedToSupabase() {
    try {
      // 1. Seed Guru
      const guru = [
        { id: 'g1', nip: '198501012010011001', nama: 'Drs. Ahmad Sudrajat, M.Pd', jabatan: 'Kepala Sekolah', bidangStudi: '-', status: 'aktif' },
        { id: 'g2', nip: '198703152012042002', nama: 'Siti Nurhaliza, S.Pd', jabatan: 'Guru Kelas', bidangStudi: 'Semua Mapel Kelas 1', status: 'aktif' },
        { id: 'g3', nip: '199001202013041003', nama: 'Budi Santoso, S.Pd', jabatan: 'Guru Kelas', bidangStudi: 'Semua Mapel Kelas 2', status: 'aktif' },
        { id: 'g4', nip: '198806252011052004', nama: 'Dewi Lestari, S.Pd', jabatan: 'Guru Kelas', bidangStudi: 'Semua Mapel Kelas 3', status: 'aktif' },
        { id: 'g5', nip: '199205102014031005', nama: 'Rizki Pratama, S.Pd', jabatan: 'Guru Kelas', bidangStudi: 'Semua Mapel Kelas 4', status: 'aktif' },
        { id: 'g6', nip: '198912082012042006', nama: 'Maya Anggraini, S.Pd', jabatan: 'Guru Kelas', bidangStudi: 'Semua Mapel Kelas 5', status: 'aktif' },
        { id: 'g7', nip: '198404152009031007', nama: 'Hendro Wibowo, S.Pd', jabatan: 'Guru Kelas', bidangStudi: 'Semua Mapel Kelas 6', status: 'aktif' },
        { id: 'g8', nip: '199108122015042008', nama: 'Fitri Handayani, S.Pd', jabatan: 'Guru Mapel', bidangStudi: 'Pendidikan Agama Islam', status: 'aktif' },
        { id: 'g9', nip: '199310202016031009', nama: 'Andi Firmansyah, S.Pd', jabatan: 'Guru Mapel', bidangStudi: 'PJOK', status: 'aktif' },
        { id: 'g10', nip: '198711302013052010', nama: 'Ratna Sari, S.Pd', jabatan: 'Tata Usaha', bidangStudi: '-', status: 'aktif' },
      ];
      await SupabaseClient.insert('teachers', guru.map(g => prepareForDB(g)));
      this._cache[this.KEYS.GURU] = guru;

      // 2. Seed Kelas
      const kelas = [
        { id: 'k1', nama: 'Kelas 1A', tingkat: 1, tahunAjaran: '2025/2026', waliKelasId: 'g2', waliKelasNama: 'Siti Nurhaliza, S.Pd' },
        { id: 'k2', nama: 'Kelas 2A', tingkat: 2, tahunAjaran: '2025/2026', waliKelasId: 'g3', waliKelasNama: 'Budi Santoso, S.Pd' },
        { id: 'k3', nama: 'Kelas 3A', tingkat: 3, tahunAjaran: '2025/2026', waliKelasId: 'g4', waliKelasNama: 'Dewi Lestari, S.Pd' },
        { id: 'k4', nama: 'Kelas 4A', tingkat: 4, tahunAjaran: '2025/2026', waliKelasId: 'g5', waliKelasNama: 'Rizki Pratama, S.Pd' },
        { id: 'k5', nama: 'Kelas 5A', tingkat: 5, tahunAjaran: '2025/2026', waliKelasId: 'g6', waliKelasNama: 'Maya Anggraini, S.Pd' },
        { id: 'k6', nama: 'Kelas 6A', tingkat: 6, tahunAjaran: '2025/2026', waliKelasId: 'g7', waliKelasNama: 'Hendro Wibowo, S.Pd' },
      ];
      await SupabaseClient.insert('classes', kelas.map(k => prepareForDB(k)));
      this._cache[this.KEYS.KELAS] = kelas;

      // 3. Seed Siswa
      const namaDepan = ['Andi', 'Budi', 'Citra', 'Dina', 'Eko', 'Fani', 'Gita', 'Hadi', 'Indah', 'Joko', 'Kartika', 'Lina', 'Mira', 'Nadia', 'Omar', 'Putri', 'Rafi', 'Sari', 'Taufik', 'Umar', 'Vina', 'Wati', 'Yusuf', 'Zahra', 'Arif', 'Bayu', 'Devi', 'Fajar', 'Galih', 'Hana'];
      const namaBelakang = ['Pratama', 'Wijaya', 'Kusuma', 'Sari', 'Hidayat', 'Ramadhani', 'Putra', 'Dewi', 'Nugroho', 'Lestari', 'Wibowo', 'Anggraini', 'Saputra', 'Maharani', 'Santoso'];
      const siswa = [];
      let siswaNum = 1;

      kelas.forEach(k => {
        for (let i = 0; i < 5; i++) {
          const depan = namaDepan[(siswaNum - 1) % namaDepan.length];
          const belakang = namaBelakang[(siswaNum - 1) % namaBelakang.length];
          const tahunLahir = 2019 - k.tingkat;
          const bulan = String(((siswaNum * 3) % 12) + 1).padStart(2, '0');
          const tanggal = String(((siswaNum * 7) % 28) + 1).padStart(2, '0');
          siswa.push({
            id: 's' + siswaNum,
            nisn: '00' + String(30000 + siswaNum).padStart(8, '0'),
            nama: depan + ' ' + belakang,
            tempatLahir: ['Jakarta', 'Bandung', 'Surabaya', 'Yogyakarta', 'Semarang'][siswaNum % 5],
            tanggalLahir: `${tahunLahir}-${bulan}-${tanggal}`,
            jenisKelamin: siswaNum % 2 === 0 ? 'Perempuan' : 'Laki-laki',
            namaOrangTua: 'Bp/Ibu ' + belakang,
            kontakOrangTua: '08' + String(1200000000 + siswaNum * 1111).padStart(10, '0'),
            alamat: 'Jl. Merdeka No. ' + siswaNum + ', Kota',
            kelasId: k.id,
            kelasNama: k.nama,
            status: 'aktif',
            tahunMasuk: 2025 - k.tingkat + 1
          });
          siswaNum++;
        }
      });
      await SupabaseClient.insert('students', siswa.map(s => prepareForDB(s)));
      this._cache[this.KEYS.SISWA] = siswa;

      // 4. Seed Presensi (7 hari terakhir)
      const presensi = [];
      const statusOptions = ['Hadir', 'Hadir', 'Hadir', 'Hadir', 'Hadir', 'Hadir', 'Hadir', 'Sakit', 'Izin', 'Alfa'];
      for (let d = 6; d >= 0; d--) {
        const date = new Date();
        date.setDate(date.getDate() - d);
        if (date.getDay() === 0 || date.getDay() === 6) continue;
        const tgl = date.toISOString().split('T')[0];
        siswa.forEach(s => {
          presensi.push({
            id: this.generateId(),
            siswaId: s.id,
            siswaNama: s.nama,
            kelasId: s.kelasId,
            kelasNama: s.kelasNama,
            tanggal: tgl,
            status: statusOptions[Math.floor(Math.random() * statusOptions.length)]
          });
        });
      }
      // Batch insert in chunks (Supabase has payload limits)
      for (let i = 0; i < presensi.length; i += 50) {
        const chunk = presensi.slice(i, i + 50);
        await SupabaseClient.insert('attendance', chunk.map(p => prepareForDB(p)));
      }
      this._cache[this.KEYS.PRESENSI] = presensi;

      // 5. Seed Nilai
      const mataPelajaran = ['Matematika', 'B. Indonesia', 'IPA', 'IPS', 'PKn', 'B. Inggris', 'Agama', 'PJOK', 'SBdP'];
      const nilai = [];
      siswa.forEach(s => {
        mataPelajaran.forEach(mapel => {
          const uh1 = 60 + Math.floor(Math.random() * 35);
          const uh2 = 60 + Math.floor(Math.random() * 35);
          const tugas = 65 + Math.floor(Math.random() * 30);
          const uts = 55 + Math.floor(Math.random() * 40);
          const uas = 55 + Math.floor(Math.random() * 40);
          const rataRata = Math.round((uh1 + uh2 + tugas + uts + uas) / 5);
          nilai.push({
            id: this.generateId(),
            siswaId: s.id,
            siswaNama: s.nama,
            kelasId: s.kelasId,
            kelasNama: s.kelasNama,
            mataPelajaran: mapel,
            semester: 'Ganjil',
            tahunAjaran: '2025/2026',
            uh1, uh2, tugas, uts, uas, rataRata
          });
        });
      });
      for (let i = 0; i < nilai.length; i += 50) {
        const chunk = nilai.slice(i, i + 50);
        await SupabaseClient.insert('grades', chunk.map(n => prepareForDB(n)));
      }
      this._cache[this.KEYS.NILAI] = nilai;

      // 6. Seed Tarif
      const tarif = [
        { id: 't1', nama: 'SPP Bulanan', nominal: 150000, keterangan: 'SPP Bulanan untuk semua kelas' },
        { id: 't2', nama: 'Uang Kegiatan', nominal: 50000, keterangan: 'Iuran kegiatan semester' },
      ];
      await SupabaseClient.insert('tarif', tarif.map(t => prepareForDB(t)));
      this._cache[this.KEYS.TARIF] = tarif;

      // 7. Seed Pembayaran SPP
      const bulanNama = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
      const pembayaran = [];
      const currentMonth = new Date().getMonth();
      siswa.forEach(s => {
        const paidMonths = Math.floor(Math.random() * (currentMonth + 1));
        for (let m = 0; m < paidMonths; m++) {
          pembayaran.push({
            id: this.generateId(),
            siswaId: s.id,
            siswaNama: s.nama,
            kelasId: s.kelasId,
            kelasNama: s.kelasNama,
            jenis: 'SPP Bulanan',
            bulan: bulanNama[m],
            bulanIndex: m,
            tahun: 2026,
            nominal: 150000,
            tanggalBayar: `2026-${String(m + 1).padStart(2, '0')}-${String(5 + Math.floor(Math.random() * 20)).padStart(2, '0')}`,
            status: 'Lunas'
          });
        }
      });
      for (let i = 0; i < pembayaran.length; i += 50) {
        const chunk = pembayaran.slice(i, i + 50);
        await SupabaseClient.insert('payments', chunk.map(p => prepareForDB(p)));
      }
      this._cache[this.KEYS.PEMBAYARAN] = pembayaran;

      console.log('✅ Seed data berhasil dimasukkan ke Supabase');

    } catch (err) {
      console.error('❌ Error seeding to Supabase:', err);
      // Fall back to localStorage seed
      this._connected = false;
      this._seedLocalStorage();
    }
  },

  // ============================================
  // localStorage fallback seed (same as original)
  // ============================================
  _seedLocalStorage() {
    if (localStorage.getItem(this.KEYS.SEEDED)) return;

    const guru = [
      { id: 'g1', nip: '198501012010011001', nama: 'Drs. Ahmad Sudrajat, M.Pd', jabatan: 'Kepala Sekolah', bidangStudi: '-', status: 'aktif' },
      { id: 'g2', nip: '198703152012042002', nama: 'Siti Nurhaliza, S.Pd', jabatan: 'Guru Kelas', bidangStudi: 'Semua Mapel Kelas 1', status: 'aktif' },
      { id: 'g3', nip: '199001202013041003', nama: 'Budi Santoso, S.Pd', jabatan: 'Guru Kelas', bidangStudi: 'Semua Mapel Kelas 2', status: 'aktif' },
      { id: 'g4', nip: '198806252011052004', nama: 'Dewi Lestari, S.Pd', jabatan: 'Guru Kelas', bidangStudi: 'Semua Mapel Kelas 3', status: 'aktif' },
      { id: 'g5', nip: '199205102014031005', nama: 'Rizki Pratama, S.Pd', jabatan: 'Guru Kelas', bidangStudi: 'Semua Mapel Kelas 4', status: 'aktif' },
      { id: 'g6', nip: '198912082012042006', nama: 'Maya Anggraini, S.Pd', jabatan: 'Guru Kelas', bidangStudi: 'Semua Mapel Kelas 5', status: 'aktif' },
      { id: 'g7', nip: '198404152009031007', nama: 'Hendro Wibowo, S.Pd', jabatan: 'Guru Kelas', bidangStudi: 'Semua Mapel Kelas 6', status: 'aktif' },
      { id: 'g8', nip: '199108122015042008', nama: 'Fitri Handayani, S.Pd', jabatan: 'Guru Mapel', bidangStudi: 'Pendidikan Agama Islam', status: 'aktif' },
      { id: 'g9', nip: '199310202016031009', nama: 'Andi Firmansyah, S.Pd', jabatan: 'Guru Mapel', bidangStudi: 'PJOK', status: 'aktif' },
      { id: 'g10', nip: '198711302013052010', nama: 'Ratna Sari, S.Pd', jabatan: 'Tata Usaha', bidangStudi: '-', status: 'aktif' },
    ];
    this._cache[this.KEYS.GURU] = guru;
    this._saveToLocalStorage(this.KEYS.GURU);

    const kelas = [
      { id: 'k1', nama: 'Kelas 1A', tingkat: 1, tahunAjaran: '2025/2026', waliKelasId: 'g2', waliKelasNama: 'Siti Nurhaliza, S.Pd' },
      { id: 'k2', nama: 'Kelas 2A', tingkat: 2, tahunAjaran: '2025/2026', waliKelasId: 'g3', waliKelasNama: 'Budi Santoso, S.Pd' },
      { id: 'k3', nama: 'Kelas 3A', tingkat: 3, tahunAjaran: '2025/2026', waliKelasId: 'g4', waliKelasNama: 'Dewi Lestari, S.Pd' },
      { id: 'k4', nama: 'Kelas 4A', tingkat: 4, tahunAjaran: '2025/2026', waliKelasId: 'g5', waliKelasNama: 'Rizki Pratama, S.Pd' },
      { id: 'k5', nama: 'Kelas 5A', tingkat: 5, tahunAjaran: '2025/2026', waliKelasId: 'g6', waliKelasNama: 'Maya Anggraini, S.Pd' },
      { id: 'k6', nama: 'Kelas 6A', tingkat: 6, tahunAjaran: '2025/2026', waliKelasId: 'g7', waliKelasNama: 'Hendro Wibowo, S.Pd' },
    ];
    this._cache[this.KEYS.KELAS] = kelas;
    this._saveToLocalStorage(this.KEYS.KELAS);

    const namaDepan = ['Andi', 'Budi', 'Citra', 'Dina', 'Eko', 'Fani', 'Gita', 'Hadi', 'Indah', 'Joko', 'Kartika', 'Lina', 'Mira', 'Nadia', 'Omar', 'Putri', 'Rafi', 'Sari', 'Taufik', 'Umar', 'Vina', 'Wati', 'Yusuf', 'Zahra', 'Arif', 'Bayu', 'Devi', 'Fajar', 'Galih', 'Hana'];
    const namaBelakang = ['Pratama', 'Wijaya', 'Kusuma', 'Sari', 'Hidayat', 'Ramadhani', 'Putra', 'Dewi', 'Nugroho', 'Lestari', 'Wibowo', 'Anggraini', 'Saputra', 'Maharani', 'Santoso'];
    const siswa = [];
    let siswaNum = 1;
    kelas.forEach(k => {
      for (let i = 0; i < 5; i++) {
        const depan = namaDepan[(siswaNum - 1) % namaDepan.length];
        const belakang = namaBelakang[(siswaNum - 1) % namaBelakang.length];
        const tahunLahir = 2019 - k.tingkat;
        const bulan = String(((siswaNum * 3) % 12) + 1).padStart(2, '0');
        const tanggal = String(((siswaNum * 7) % 28) + 1).padStart(2, '0');
        siswa.push({
          id: 's' + siswaNum, nisn: '00' + String(30000 + siswaNum).padStart(8, '0'),
          nama: depan + ' ' + belakang, tempatLahir: ['Jakarta', 'Bandung', 'Surabaya', 'Yogyakarta', 'Semarang'][siswaNum % 5],
          tanggalLahir: `${tahunLahir}-${bulan}-${tanggal}`, jenisKelamin: siswaNum % 2 === 0 ? 'Perempuan' : 'Laki-laki',
          namaOrangTua: 'Bp/Ibu ' + belakang, kontakOrangTua: '08' + String(1200000000 + siswaNum * 1111).padStart(10, '0'),
          alamat: 'Jl. Merdeka No. ' + siswaNum, kelasId: k.id, kelasNama: k.nama, status: 'aktif', tahunMasuk: 2025 - k.tingkat + 1
        });
        siswaNum++;
      }
    });
    this._cache[this.KEYS.SISWA] = siswa;
    this._saveToLocalStorage(this.KEYS.SISWA);

    const statusOptions = ['Hadir', 'Hadir', 'Hadir', 'Hadir', 'Hadir', 'Hadir', 'Hadir', 'Sakit', 'Izin', 'Alfa'];
    const presensi = [];
    for (let d = 6; d >= 0; d--) {
      const date = new Date(); date.setDate(date.getDate() - d);
      if (date.getDay() === 0 || date.getDay() === 6) continue;
      const tgl = date.toISOString().split('T')[0];
      siswa.forEach(s => {
        presensi.push({ id: this.generateId(), siswaId: s.id, siswaNama: s.nama, kelasId: s.kelasId, kelasNama: s.kelasNama, tanggal: tgl, status: statusOptions[Math.floor(Math.random() * statusOptions.length)] });
      });
    }
    this._cache[this.KEYS.PRESENSI] = presensi;
    this._saveToLocalStorage(this.KEYS.PRESENSI);

    const mataPelajaran = ['Matematika', 'B. Indonesia', 'IPA', 'IPS', 'PKn', 'B. Inggris', 'Agama', 'PJOK', 'SBdP'];
    const nilai = [];
    siswa.forEach(s => {
      mataPelajaran.forEach(mapel => {
        const uh1 = 60 + Math.floor(Math.random() * 35), uh2 = 60 + Math.floor(Math.random() * 35);
        const tugas = 65 + Math.floor(Math.random() * 30), uts = 55 + Math.floor(Math.random() * 40), uas = 55 + Math.floor(Math.random() * 40);
        nilai.push({ id: this.generateId(), siswaId: s.id, siswaNama: s.nama, kelasId: s.kelasId, kelasNama: s.kelasNama, mataPelajaran: mapel, semester: 'Ganjil', tahunAjaran: '2025/2026', uh1, uh2, tugas, uts, uas, rataRata: Math.round((uh1 + uh2 + tugas + uts + uas) / 5) });
      });
    });
    this._cache[this.KEYS.NILAI] = nilai;
    this._saveToLocalStorage(this.KEYS.NILAI);

    const tarif = [
      { id: 't1', nama: 'SPP Bulanan', nominal: 150000, keterangan: 'SPP Bulanan untuk semua kelas' },
      { id: 't2', nama: 'Uang Kegiatan', nominal: 50000, keterangan: 'Iuran kegiatan semester' },
    ];
    this._cache[this.KEYS.TARIF] = tarif;
    this._saveToLocalStorage(this.KEYS.TARIF);

    const bulanNama = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    const pembayaran = [];
    const currentMonth = new Date().getMonth();
    siswa.forEach(s => {
      const paidMonths = Math.floor(Math.random() * (currentMonth + 1));
      for (let m = 0; m < paidMonths; m++) {
        pembayaran.push({ id: this.generateId(), siswaId: s.id, siswaNama: s.nama, kelasId: s.kelasId, kelasNama: s.kelasNama, jenis: 'SPP Bulanan', bulan: bulanNama[m], bulanIndex: m, tahun: 2026, nominal: 150000, tanggalBayar: `2026-${String(m + 1).padStart(2, '0')}-${String(5 + Math.floor(Math.random() * 20)).padStart(2, '0')}`, status: 'Lunas' });
      }
    });
    this._cache[this.KEYS.PEMBAYARAN] = pembayaran;
    this._saveToLocalStorage(this.KEYS.PEMBAYARAN);

    localStorage.setItem(this.KEYS.SEEDED, 'true');
    console.log('✅ Seed data loaded to localStorage (fallback)');
  },

  // Reset all data
  resetAll() {
    Object.values(this.KEYS).forEach(key => localStorage.removeItem(key));
    this._cache = {};
  }
};
