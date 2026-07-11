/* ============================================
   SIAKAD SD Lite — Presensi Module
   ============================================ */

const PresensiModule = {
  selectedKelas: '',
  selectedDate: new Date().toISOString().split('T')[0],
  presensiData: {},

  render(container) {
    const kelas = DataStore.getAll(DataStore.KEYS.KELAS);
    this.selectedKelas = kelas.length > 0 ? kelas[0].id : '';
    this.selectedDate = new Date().toISOString().split('T')[0];

    container.innerHTML = `
      <div class="page-header fade-in-up">
        <div class="page-header-row">
          <div>
            <h1>Presensi Harian</h1>
            <p>Pencatatan kehadiran siswa per kelas per hari</p>
          </div>
        </div>
      </div>

      <!-- Tab Navigation -->
      <div class="tab-nav fade-in-up">
        <button class="tab-btn active" onclick="PresensiModule.switchTab(this, 'input')">Input Presensi</button>
        <button class="tab-btn" onclick="PresensiModule.switchTab(this, 'rekap')">Rekap Presensi</button>
      </div>

      <!-- Filter Bar -->
      <div class="filter-bar fade-in-up">
        <select id="presensiKelas" onchange="PresensiModule.onKelasChange(this.value)">
          ${kelas.map(k => `<option value="${k.id}">${k.nama}</option>`).join('')}
        </select>
        <input type="date" class="form-control" style="width:auto;" id="presensiDate" value="${this.selectedDate}" onchange="PresensiModule.onDateChange(this.value)">
      </div>

      <!-- Content Area -->
      <div id="presensiContent" class="fade-in-up"></div>
    `;

    this.loadPresensi();
  },

  switchTab(btn, tab) {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    if (tab === 'input') {
      this.loadPresensi();
    } else {
      this.showRekap();
    }
  },

  onKelasChange(value) {
    this.selectedKelas = value;
    this.loadPresensi();
  },

  onDateChange(value) {
    this.selectedDate = value;
    this.loadPresensi();
  },

  loadPresensi() {
    const content = document.getElementById('presensiContent');
    if (!content) return;

    const siswa = DataStore.getAll(DataStore.KEYS.SISWA).filter(s => s.kelasId === this.selectedKelas && s.status === 'aktif');
    const existingPresensi = DataStore.getAll(DataStore.KEYS.PRESENSI).filter(p => p.kelasId === this.selectedKelas && p.tanggal === this.selectedDate);

    // Build presensi map
    this.presensiData = {};
    siswa.forEach(s => {
      const existing = existingPresensi.find(p => p.siswaId === s.id);
      this.presensiData[s.id] = existing ? existing.status : 'Hadir';
    });

    // Stats
    const statusCount = { Hadir: 0, Sakit: 0, Izin: 0, Alfa: 0 };
    Object.values(this.presensiData).forEach(s => statusCount[s]++);

    content.innerHTML = `
      <div class="summary-row">
        <div class="summary-item"><span class="summary-dot green"></span> Hadir: <strong>${statusCount.Hadir}</strong></div>
        <div class="summary-item"><span class="summary-dot blue"></span> Sakit: <strong>${statusCount.Sakit}</strong></div>
        <div class="summary-item"><span class="summary-dot yellow"></span> Izin: <strong>${statusCount.Izin}</strong></div>
        <div class="summary-item"><span class="summary-dot red"></span> Alfa: <strong>${statusCount.Alfa}</strong></div>
        <div class="summary-item" style="margin-left:auto;"><strong>${siswa.length}</strong> siswa total</div>
      </div>

      <div class="table-container">
        <div class="table-header">
          <h3>Presensi — ${this.selectedDate}</h3>
          <button class="btn btn-primary" onclick="PresensiModule.savePresensi()">💾 Simpan Presensi</button>
        </div>
        <div id="presensiList">
          ${siswa.length === 0 ? `
            <div class="empty-state">
              <div class="empty-icon">📋</div>
              <h3>Tidak ada siswa di kelas ini</h3>
            </div>
          ` : siswa.map((s, i) => `
            <div class="presensi-row">
              <span class="student-num">${i + 1}</span>
              <span class="student-name">${s.nama}</span>
              <div class="presensi-options">
                <button class="presensi-btn ${this.presensiData[s.id] === 'Hadir' ? 'active-h' : ''}" onclick="PresensiModule.setStatus('${s.id}', 'Hadir', this)">H</button>
                <button class="presensi-btn ${this.presensiData[s.id] === 'Sakit' ? 'active-s' : ''}" onclick="PresensiModule.setStatus('${s.id}', 'Sakit', this)">S</button>
                <button class="presensi-btn ${this.presensiData[s.id] === 'Izin' ? 'active-i' : ''}" onclick="PresensiModule.setStatus('${s.id}', 'Izin', this)">I</button>
                <button class="presensi-btn ${this.presensiData[s.id] === 'Alfa' ? 'active-a' : ''}" onclick="PresensiModule.setStatus('${s.id}', 'Alfa', this)">A</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  setStatus(siswaId, status, btn) {
    this.presensiData[siswaId] = status;

    // Update button UI
    const row = btn.closest('.presensi-row');
    row.querySelectorAll('.presensi-btn').forEach(b => {
      b.className = 'presensi-btn';
    });
    const classMap = { Hadir: 'active-h', Sakit: 'active-s', Izin: 'active-i', Alfa: 'active-a' };
    btn.classList.add(classMap[status]);

    // Update summary
    this.updateSummary();
  },

  updateSummary() {
    const statusCount = { Hadir: 0, Sakit: 0, Izin: 0, Alfa: 0 };
    Object.values(this.presensiData).forEach(s => statusCount[s]++);

    const summaryRow = document.querySelector('.summary-row');
    if (summaryRow) {
      const items = summaryRow.querySelectorAll('.summary-item strong');
      if (items.length >= 4) {
        items[0].textContent = statusCount.Hadir;
        items[1].textContent = statusCount.Sakit;
        items[2].textContent = statusCount.Izin;
        items[3].textContent = statusCount.Alfa;
      }
    }
  },

  savePresensi() {
    const siswa = DataStore.getAll(DataStore.KEYS.SISWA).filter(s => s.kelasId === this.selectedKelas && s.status === 'aktif');
    const kelas = DataStore.getById(DataStore.KEYS.KELAS, this.selectedKelas);

    // Remove existing presensi for this date/kelas
    let allPresensi = DataStore.getAll(DataStore.KEYS.PRESENSI);
    allPresensi = allPresensi.filter(p => !(p.kelasId === this.selectedKelas && p.tanggal === this.selectedDate));

    // Add new entries
    siswa.forEach(s => {
      allPresensi.push({
        id: DataStore.generateId(),
        siswaId: s.id,
        siswaNama: s.nama,
        kelasId: this.selectedKelas,
        kelasNama: kelas ? kelas.nama : '',
        tanggal: this.selectedDate,
        status: this.presensiData[s.id] || 'Hadir'
      });
    });

    DataStore.save(DataStore.KEYS.PRESENSI, allPresensi);
    App.toast('Presensi berhasil disimpan!');
  },

  showRekap() {
    const content = document.getElementById('presensiContent');
    if (!content) return;

    // Initialize rekap filter values if not set
    const now = new Date();
    if (!this.rekapMonth) this.rekapMonth = now.getMonth();
    if (!this.rekapYear) this.rekapYear = now.getFullYear();

    const kelas = DataStore.getAll(DataStore.KEYS.KELAS);
    const bulanNama = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

    // Build month/year options
    const currentYear = now.getFullYear();
    const yearOptions = [];
    for (let y = currentYear - 2; y <= currentYear + 1; y++) {
      yearOptions.push(y);
    }

    const siswa = DataStore.getAll(DataStore.KEYS.SISWA).filter(s => s.kelasId === this.selectedKelas && s.status === 'aktif');
    const presensi = DataStore.getAll(DataStore.KEYS.PRESENSI).filter(p => p.kelasId === this.selectedKelas);

    // Filter by selected month/year
    const monthStr = `${this.rekapYear}-${String(this.rekapMonth + 1).padStart(2, '0')}`;
    const monthPresensi = presensi.filter(p => p.tanggal.startsWith(monthStr));

    // Get unique dates in this month for detailed per-day tracking
    const uniqueDates = [...new Set(monthPresensi.map(p => p.tanggal))].sort();

    const rekapData = siswa.map(s => {
      const sp = monthPresensi.filter(p => p.siswaId === s.id);
      const hadir = sp.filter(p => p.status === 'Hadir').length;
      const sakit = sp.filter(p => p.status === 'Sakit').length;
      const izin = sp.filter(p => p.status === 'Izin').length;
      const alfa = sp.filter(p => p.status === 'Alfa').length;
      const total = sp.length;
      const persen = total > 0 ? Math.round((hadir / total) * 100) : 0;

      // Per-day status
      const perDay = {};
      uniqueDates.forEach(d => {
        const dayP = sp.find(p => p.tanggal === d);
        perDay[d] = dayP ? dayP.status : '-';
      });

      return { ...s, hadir, sakit, izin, alfa, total, persen, perDay };
    });

    // Find selected kelas name
    const selectedKelasObj = kelas.find(k => k.id === this.selectedKelas);
    const kelasNama = selectedKelasObj ? selectedKelasObj.nama : '-';

    content.innerHTML = `
      <div class="table-container">
        <div class="table-header" style="flex-wrap:wrap;gap:12px;">
          <h3>Rekap Presensi — ${bulanNama[this.rekapMonth]} ${this.rekapYear}</h3>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <select id="rekapMonth" onchange="PresensiModule.onRekapMonthChange(this.value)" style="padding:6px 10px;border-radius:8px;border:1px solid var(--border-color);background:var(--bg-secondary);color:var(--text-primary);font-size:0.8rem;">
              ${bulanNama.map((b, i) => `<option value="${i}" ${i === this.rekapMonth ? 'selected' : ''}>${b}</option>`).join('')}
            </select>
            <select id="rekapYear" onchange="PresensiModule.onRekapYearChange(this.value)" style="padding:6px 10px;border-radius:8px;border:1px solid var(--border-color);background:var(--bg-secondary);color:var(--text-primary);font-size:0.8rem;">
              ${yearOptions.map(y => `<option value="${y}" ${y === this.rekapYear ? 'selected' : ''}>${y}</option>`).join('')}
            </select>
            <button class="btn btn-primary" onclick="PresensiModule.exportRekapXlsx()" style="display:flex;align-items:center;gap:6px;">
              📥 Cetak XLSX
            </button>
          </div>
        </div>
        <div style="overflow-x:auto;">
          <table>
            <thead>
              <tr>
                <th>No</th>
                <th>Nama Siswa</th>
                <th>Hadir</th>
                <th>Sakit</th>
                <th>Izin</th>
                <th>Alfa</th>
                <th>Total</th>
                <th>% Kehadiran</th>
              </tr>
            </thead>
            <tbody>
              ${rekapData.map((s, i) => `
                <tr>
                  <td>${i + 1}</td>
                  <td style="color:var(--text-primary);font-weight:500;">${s.nama}</td>
                  <td><span class="badge badge-success">${s.hadir}</span></td>
                  <td><span class="badge badge-info">${s.sakit}</span></td>
                  <td><span class="badge badge-warning">${s.izin}</span></td>
                  <td><span class="badge badge-danger">${s.alfa}</span></td>
                  <td>${s.total}</td>
                  <td>
                    <div style="display:flex;align-items:center;gap:8px;">
                      <div style="flex:1;height:6px;background:var(--bg-tertiary);border-radius:3px;overflow:hidden;">
                        <div style="height:100%;width:${s.persen}%;background:${s.persen >= 80 ? 'var(--accent-success)' : s.persen >= 60 ? 'var(--accent-warning)' : 'var(--accent-danger)'};border-radius:3px;transition:width 0.3s;"></div>
                      </div>
                      <span style="font-size:0.75rem;font-weight:700;min-width:36px;text-align:right;color:${s.persen >= 80 ? 'var(--accent-success)' : s.persen >= 60 ? 'var(--accent-warning)' : 'var(--accent-danger)'}">${s.persen}%</span>
                    </div>
                  </td>
                </tr>
              `).join('')}
              ${rekapData.length === 0 ? '<tr><td colspan="8" style="text-align:center;padding:32px;color:var(--text-muted);">Belum ada data presensi</td></tr>' : ''}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  onRekapMonthChange(value) {
    this.rekapMonth = parseInt(value);
    this.showRekap();
  },

  onRekapYearChange(value) {
    this.rekapYear = parseInt(value);
    this.showRekap();
  },

  exportRekapXlsx() {
    const bulanNama = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    const month = this.rekapMonth ?? new Date().getMonth();
    const year = this.rekapYear ?? new Date().getFullYear();

    const siswa = DataStore.getAll(DataStore.KEYS.SISWA).filter(s => s.kelasId === this.selectedKelas && s.status === 'aktif');
    const presensi = DataStore.getAll(DataStore.KEYS.PRESENSI).filter(p => p.kelasId === this.selectedKelas);
    const kelas = DataStore.getAll(DataStore.KEYS.KELAS);
    const selectedKelasObj = kelas.find(k => k.id === this.selectedKelas);
    const kelasNama = selectedKelasObj ? selectedKelasObj.nama : '-';
    const waliKelas = selectedKelasObj ? (selectedKelasObj.waliKelasNama || '-') : '-';

    // Filter presensi for selected month
    const monthStr = `${year}-${String(month + 1).padStart(2, '0')}`;
    const monthPresensi = presensi.filter(p => p.tanggal.startsWith(monthStr));

    // Get unique dates sorted
    const uniqueDates = [...new Set(monthPresensi.map(p => p.tanggal))].sort();

    // Build rekap data
    const rekapData = siswa.map(s => {
      const sp = monthPresensi.filter(p => p.siswaId === s.id);
      const hadir = sp.filter(p => p.status === 'Hadir').length;
      const sakit = sp.filter(p => p.status === 'Sakit').length;
      const izin = sp.filter(p => p.status === 'Izin').length;
      const alfa = sp.filter(p => p.status === 'Alfa').length;
      const total = sp.length;
      const persen = total > 0 ? Math.round((hadir / total) * 100) : 0;

      // Per-day status
      const perDay = {};
      uniqueDates.forEach(d => {
        const dayP = sp.find(p => p.tanggal === d);
        perDay[d] = dayP ? dayP.status[0] : '-'; // H, S, I, A
      });

      return { nama: s.nama, nisn: s.nisn, hadir, sakit, izin, alfa, total, persen, perDay };
    });

    // ============================================
    // Build worksheet data (array of arrays)
    // ============================================
    const wsData = [];

    // Row 1: Title
    wsData.push(['REKAP PRESENSI SISWA']);
    // Row 2: School name
    wsData.push(['SIAKAD SD Lite — Sistem Informasi Akademik Sekolah Dasar']);
    // Row 3: empty
    wsData.push([]);
    // Row 4-7: Info
    wsData.push(['Kelas', ':', kelasNama]);
    wsData.push(['Wali Kelas', ':', waliKelas]);
    wsData.push(['Bulan', ':', `${bulanNama[month]} ${year}`]);
    wsData.push(['Tanggal Cetak', ':', new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })]);
    // Row 8: empty
    wsData.push([]);

    // Build header row with per-day columns
    const dayHeaders = uniqueDates.map(d => {
      const dt = new Date(d + 'T00:00:00');
      return dt.getDate().toString();
    });

    const headerRow = ['No', 'NISN', 'Nama Siswa', ...dayHeaders, 'Hadir', 'Sakit', 'Izin', 'Alfa', 'Total', '% Kehadiran'];
    wsData.push(headerRow);

    // Data rows
    rekapData.forEach((s, i) => {
      const dayValues = uniqueDates.map(d => s.perDay[d] || '-');
      wsData.push([
        i + 1,
        s.nisn,
        s.nama,
        ...dayValues,
        s.hadir,
        s.sakit,
        s.izin,
        s.alfa,
        s.total,
        s.persen + '%'
      ]);
    });

    // Summary row
    const totalHadir = rekapData.reduce((sum, s) => sum + s.hadir, 0);
    const totalSakit = rekapData.reduce((sum, s) => sum + s.sakit, 0);
    const totalIzin = rekapData.reduce((sum, s) => sum + s.izin, 0);
    const totalAlfa = rekapData.reduce((sum, s) => sum + s.alfa, 0);
    const totalAll = rekapData.reduce((sum, s) => sum + s.total, 0);
    const avgPersen = rekapData.length > 0 ? Math.round(rekapData.reduce((sum, s) => sum + s.persen, 0) / rekapData.length) : 0;

    const emptyDayCols = uniqueDates.map(() => '');
    wsData.push([]);
    wsData.push(['', '', 'TOTAL', ...emptyDayCols, totalHadir, totalSakit, totalIzin, totalAlfa, totalAll, avgPersen + '%']);

    // ============================================
    // Create workbook
    // ============================================
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(wsData);

    // Column widths
    const colWidths = [
      { wch: 4 },   // No
      { wch: 16 },  // NISN
      { wch: 28 },  // Nama
    ];
    uniqueDates.forEach(() => colWidths.push({ wch: 4 }));
    colWidths.push(
      { wch: 7 },   // Hadir
      { wch: 7 },   // Sakit
      { wch: 7 },   // Izin
      { wch: 7 },   // Alfa
      { wch: 7 },   // Total
      { wch: 12 }   // % Kehadiran
    );
    ws['!cols'] = colWidths;

    // Merge title cells
    const totalCols = headerRow.length;
    ws['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: totalCols - 1 } },  // Title
      { s: { r: 1, c: 0 }, e: { r: 1, c: totalCols - 1 } },  // Subtitle
    ];

    // Style: bold title row
    const titleCell = ws['A1'];
    if (titleCell) {
      titleCell.s = {
        font: { bold: true, sz: 16 },
        alignment: { horizontal: 'center' }
      };
    }

    XLSX.utils.book_append_sheet(wb, ws, 'Rekap Presensi');

    // Generate filename
    const filename = `Rekap_Presensi_${kelasNama.replace(/\s+/g, '_')}_${bulanNama[month]}_${year}.xlsx`;

    // Trigger download
    XLSX.writeFile(wb, filename);

    App.toast(`Rekap presensi berhasil diunduh: ${filename}`);
  }
};

