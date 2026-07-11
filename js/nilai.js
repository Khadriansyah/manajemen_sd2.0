/* ============================================
   SIAKAD SD Lite — Nilai Module
   ============================================ */

const NilaiModule = {
  selectedKelas: '',
  selectedMapel: '',
  mataPelajaran: ['Matematika', 'B. Indonesia', 'IPA', 'IPS', 'PKn', 'B. Inggris', 'Agama', 'PJOK', 'SBdP'],

  render(container) {
    const kelas = DataStore.getAll(DataStore.KEYS.KELAS);
    this.selectedKelas = kelas.length > 0 ? kelas[0].id : '';
    this.selectedMapel = this.mataPelajaran[0];

    container.innerHTML = `
      <div class="page-header fade-in-up">
        <div class="page-header-row">
          <div>
            <h1>Input & Rekap Nilai</h1>
            <p>Kelola nilai formatif dan sumatif siswa</p>
          </div>
        </div>
      </div>

      <!-- Tab Navigation -->
      <div class="tab-nav fade-in-up">
        <button class="tab-btn active" onclick="NilaiModule.switchTab(this, 'input')">Input Nilai</button>
        <button class="tab-btn" onclick="NilaiModule.switchTab(this, 'rekap')">Rekap Nilai Siswa</button>
      </div>

      <!-- Filters -->
      <div class="filter-bar fade-in-up">
        <select id="nilaiKelas" onchange="NilaiModule.onKelasChange(this.value)">
          ${kelas.map(k => `<option value="${k.id}">${k.nama}</option>`).join('')}
        </select>
        <select id="nilaiMapel" onchange="NilaiModule.onMapelChange(this.value)">
          ${this.mataPelajaran.map(m => `<option value="${m}">${m}</option>`).join('')}
        </select>
      </div>

      <!-- Content Area -->
      <div id="nilaiContent" class="fade-in-up"></div>
    `;

    this.showInputNilai();
  },

  switchTab(btn, tab) {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    if (tab === 'input') {
      this.showInputNilai();
    } else {
      this.showRekapSiswa();
    }
  },

  onKelasChange(value) {
    this.selectedKelas = value;
    this.showInputNilai();
  },

  onMapelChange(value) {
    this.selectedMapel = value;
    this.showInputNilai();
  },

  showInputNilai() {
    const content = document.getElementById('nilaiContent');
    if (!content) return;

    const siswa = DataStore.getAll(DataStore.KEYS.SISWA).filter(s => s.kelasId === this.selectedKelas && s.status === 'aktif');
    const nilaiAll = DataStore.getAll(DataStore.KEYS.NILAI);

    content.innerHTML = `
      <div class="table-container">
        <div class="table-header" style="flex-wrap:wrap;gap:12px;">
          <h3>Nilai ${this.selectedMapel}</h3>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-secondary" onclick="NilaiModule.exportNilaiMapelXlsx()" style="display:flex;align-items:center;gap:6px;">
              📥 Cetak XLSX
            </button>
            <button class="btn btn-primary" onclick="NilaiModule.saveNilai()">💾 Simpan Nilai</button>
          </div>
        </div>
        <div style="overflow-x:auto;">
          <table>
            <thead>
              <tr>
                <th>No</th>
                <th>Nama Siswa</th>
                <th>UH 1</th>
                <th>UH 2</th>
                <th>Tugas</th>
                <th>UTS</th>
                <th>UAS</th>
                <th>Rata-rata</th>
                <th>Predikat</th>
              </tr>
            </thead>
            <tbody id="nilaiTableBody">
              ${siswa.map((s, i) => {
                const n = nilaiAll.find(v => v.siswaId === s.id && v.mataPelajaran === this.selectedMapel) || {};
                const avg = this.calcAvg(n.uh1, n.uh2, n.tugas, n.uts, n.uas);
                const predikat = this.getPredikat(avg);
                return `
                  <tr data-siswa-id="${s.id}">
                    <td>${i + 1}</td>
                    <td style="color:var(--text-primary);font-weight:500;">${s.nama}</td>
                    <td><input class="nilai-input" name="uh1" value="${n.uh1 || ''}" type="number" min="0" max="100" oninput="NilaiModule.calcRow(this)"></td>
                    <td><input class="nilai-input" name="uh2" value="${n.uh2 || ''}" type="number" min="0" max="100" oninput="NilaiModule.calcRow(this)"></td>
                    <td><input class="nilai-input" name="tugas" value="${n.tugas || ''}" type="number" min="0" max="100" oninput="NilaiModule.calcRow(this)"></td>
                    <td><input class="nilai-input" name="uts" value="${n.uts || ''}" type="number" min="0" max="100" oninput="NilaiModule.calcRow(this)"></td>
                    <td><input class="nilai-input" name="uas" value="${n.uas || ''}" type="number" min="0" max="100" oninput="NilaiModule.calcRow(this)"></td>
                    <td class="avg-cell" style="font-weight:700;color:var(--accent-primary)">${avg || '-'}</td>
                    <td class="predikat-cell"><span class="badge ${predikat.class}">${predikat.label}</span></td>
                  </tr>
                `;
              }).join('')}
              ${siswa.length === 0 ? '<tr><td colspan="9" style="text-align:center;padding:32px;color:var(--text-muted);">Tidak ada siswa di kelas ini</td></tr>' : ''}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  calcRow(input) {
    const row = input.closest('tr');
    const uh1 = parseFloat(row.querySelector('[name="uh1"]').value) || 0;
    const uh2 = parseFloat(row.querySelector('[name="uh2"]').value) || 0;
    const tugas = parseFloat(row.querySelector('[name="tugas"]').value) || 0;
    const uts = parseFloat(row.querySelector('[name="uts"]').value) || 0;
    const uas = parseFloat(row.querySelector('[name="uas"]').value) || 0;

    const avg = this.calcAvg(uh1, uh2, tugas, uts, uas);
    const predikat = this.getPredikat(avg);

    row.querySelector('.avg-cell').textContent = avg || '-';
    row.querySelector('.avg-cell').style.color = avg >= 75 ? 'var(--accent-success)' : avg >= 60 ? 'var(--accent-warning)' : 'var(--accent-danger)';
    row.querySelector('.predikat-cell').innerHTML = `<span class="badge ${predikat.class}">${predikat.label}</span>`;
  },

  calcAvg(uh1, uh2, tugas, uts, uas) {
    const vals = [uh1, uh2, tugas, uts, uas].map(v => parseFloat(v) || 0);
    if (vals.every(v => v === 0)) return 0;
    return Math.round(vals.reduce((a, b) => a + b, 0) / 5);
  },

  getPredikat(avg) {
    if (!avg || avg === 0) return { label: '-', class: '' };
    if (avg >= 90) return { label: 'A', class: 'badge-success' };
    if (avg >= 80) return { label: 'B', class: 'badge-info' };
    if (avg >= 70) return { label: 'C', class: 'badge-warning' };
    return { label: 'D', class: 'badge-danger' };
  },

  saveNilai() {
    const rows = document.querySelectorAll('#nilaiTableBody tr[data-siswa-id]');
    const siswa = DataStore.getAll(DataStore.KEYS.SISWA);
    const kelas = DataStore.getById(DataStore.KEYS.KELAS, this.selectedKelas);
    let allNilai = DataStore.getAll(DataStore.KEYS.NILAI);

    rows.forEach(row => {
      const siswaId = row.dataset.siswaId;
      const s = siswa.find(x => x.id === siswaId);
      const uh1 = parseFloat(row.querySelector('[name="uh1"]').value) || 0;
      const uh2 = parseFloat(row.querySelector('[name="uh2"]').value) || 0;
      const tugas = parseFloat(row.querySelector('[name="tugas"]').value) || 0;
      const uts = parseFloat(row.querySelector('[name="uts"]').value) || 0;
      const uas = parseFloat(row.querySelector('[name="uas"]').value) || 0;
      const rataRata = this.calcAvg(uh1, uh2, tugas, uts, uas);

      // Find existing or create new
      const existingIdx = allNilai.findIndex(n => n.siswaId === siswaId && n.mataPelajaran === this.selectedMapel);
      const data = {
        siswaId,
        siswaNama: s ? s.nama : '',
        kelasId: this.selectedKelas,
        kelasNama: kelas ? kelas.nama : '',
        mataPelajaran: this.selectedMapel,
        semester: 'Ganjil',
        tahunAjaran: '2025/2026',
        uh1, uh2, tugas, uts, uas, rataRata
      };

      if (existingIdx !== -1) {
        allNilai[existingIdx] = { ...allNilai[existingIdx], ...data };
      } else {
        data.id = DataStore.generateId();
        allNilai.push(data);
      }
    });

    DataStore.save(DataStore.KEYS.NILAI, allNilai);
    App.toast('Nilai berhasil disimpan!');
  },

  showRekapSiswa() {
    const content = document.getElementById('nilaiContent');
    if (!content) return;

    const siswa = DataStore.getAll(DataStore.KEYS.SISWA).filter(s => s.kelasId === this.selectedKelas && s.status === 'aktif');
    const nilaiAll = DataStore.getAll(DataStore.KEYS.NILAI).filter(n => n.kelasId === this.selectedKelas);

    const rekapData = siswa.map(s => {
      const nilaiSiswa = nilaiAll.filter(n => n.siswaId === s.id);
      const mapelValues = {};
      this.mataPelajaran.forEach(m => {
        const n = nilaiSiswa.find(v => v.mataPelajaran === m);
        mapelValues[m] = n ? n.rataRata : '-';
      });
      const totalNilai = nilaiSiswa.reduce((acc, n) => acc + (n.rataRata || 0), 0);
      const avgAll = nilaiSiswa.length > 0 ? Math.round(totalNilai / nilaiSiswa.length) : 0;
      return { ...s, mapelValues, avgAll };
    });

    // Sort by average descending
    rekapData.sort((a, b) => b.avgAll - a.avgAll);

    content.innerHTML = `
      <div class="table-container">
        <div class="table-header" style="flex-wrap:wrap;gap:12px;">
          <h3>Rekap Nilai Seluruh Mata Pelajaran</h3>
          <button class="btn btn-primary" onclick="NilaiModule.exportRekapNilaiXlsx()" style="display:flex;align-items:center;gap:6px;">
            📥 Cetak XLSX
          </button>
        </div>
        <div style="overflow-x:auto;">
          <table>
            <thead>
              <tr>
                <th>Rank</th>
                <th>Nama Siswa</th>
                ${this.mataPelajaran.map(m => `<th style="text-align:center;font-size:0.6rem;">${m}</th>`).join('')}
                <th style="text-align:center;">Rata²</th>
              </tr>
            </thead>
            <tbody>
              ${rekapData.map((s, i) => `
                <tr>
                  <td style="text-align:center;">
                    ${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}
                  </td>
                  <td style="color:var(--text-primary);font-weight:500;">${s.nama}</td>
                  ${this.mataPelajaran.map(m => {
                    const val = s.mapelValues[m];
                    const color = val === '-' ? 'var(--text-muted)' : val >= 75 ? 'var(--accent-success)' : val >= 60 ? 'var(--accent-warning)' : 'var(--accent-danger)';
                    return `<td style="text-align:center;color:${color};font-weight:600;font-size:0.8rem;">${val}</td>`;
                  }).join('')}
                  <td style="text-align:center;">
                    <span class="badge ${this.getPredikat(s.avgAll).class}" style="font-size:0.75rem;padding:4px 12px;">
                      ${s.avgAll} (${this.getPredikat(s.avgAll).label})
                    </span>
                  </td>
                </tr>
              `).join('')}
              ${rekapData.length === 0 ? `<tr><td colspan="${this.mataPelajaran.length + 3}" style="text-align:center;padding:32px;color:var(--text-muted);">Belum ada data nilai</td></tr>` : ''}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  exportNilaiMapelXlsx() {
    const siswa = DataStore.getAll(DataStore.KEYS.SISWA).filter(s => s.kelasId === this.selectedKelas && s.status === 'aktif');
    const nilaiAll = DataStore.getAll(DataStore.KEYS.NILAI);
    const kelas = DataStore.getAll(DataStore.KEYS.KELAS);
    const selectedKelasObj = kelas.find(k => k.id === this.selectedKelas);
    const kelasNama = selectedKelasObj ? selectedKelasObj.nama : '-';
    const waliKelas = selectedKelasObj ? (selectedKelasObj.waliKelasNama || '-') : '-';

    const wsData = [];
    wsData.push([`DAFTAR NILAI SISWA — ${this.selectedMapel.toUpperCase()}`]);
    wsData.push(['SIAKAD SD Lite — Sistem Informasi Akademik Sekolah Dasar']);
    wsData.push([]);
    wsData.push(['Kelas', ':', kelasNama]);
    wsData.push(['Wali Kelas', ':', waliKelas]);
    wsData.push(['Mata Pelajaran', ':', this.selectedMapel]);
    wsData.push(['Semester', ':', 'Ganjil / Genap']);
    wsData.push(['Tahun Ajaran', ':', '2025/2026']);
    wsData.push(['Tanggal Cetak', ':', new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })]);
    wsData.push([]);

    const headerRow = ['No', 'NISN', 'Nama Siswa', 'UH 1', 'UH 2', 'Tugas', 'UTS', 'UAS', 'Rata-rata', 'Predikat'];
    wsData.push(headerRow);

    let sumUh1 = 0, sumUh2 = 0, sumTugas = 0, sumUts = 0, sumUas = 0, sumAvg = 0;
    let count = 0;

    siswa.forEach((s, i) => {
      const n = nilaiAll.find(v => v.siswaId === s.id && v.mataPelajaran === this.selectedMapel) || {};
      const uh1 = parseFloat(n.uh1) || 0;
      const uh2 = parseFloat(n.uh2) || 0;
      const tugas = parseFloat(n.tugas) || 0;
      const uts = parseFloat(n.uts) || 0;
      const uas = parseFloat(n.uas) || 0;
      const avg = this.calcAvg(uh1, uh2, tugas, uts, uas);
      const predikat = this.getPredikat(avg);

      if (avg > 0) {
        sumUh1 += uh1; sumUh2 += uh2; sumTugas += tugas; sumUts += uts; sumUas += uas; sumAvg += avg;
        count++;
      }

      wsData.push([
        i + 1,
        s.nisn,
        s.nama,
        uh1 || '-',
        uh2 || '-',
        tugas || '-',
        uts || '-',
        uas || '-',
        avg || '-',
        predikat.label
      ]);
    });

    wsData.push([]);
    const avgUh1 = count > 0 ? Math.round(sumUh1 / count) : 0;
    const avgUh2 = count > 0 ? Math.round(sumUh2 / count) : 0;
    const avgTugas = count > 0 ? Math.round(sumTugas / count) : 0;
    const avgUts = count > 0 ? Math.round(sumUts / count) : 0;
    const avgUas = count > 0 ? Math.round(sumUas / count) : 0;
    const avgTotal = count > 0 ? Math.round(sumAvg / count) : 0;
    const predikatTotal = this.getPredikat(avgTotal);

    wsData.push(['', '', 'RATA-RATA KELAS', avgUh1 || '-', avgUh2 || '-', avgTugas || '-', avgUts || '-', avgUas || '-', avgTotal || '-', predikatTotal.label]);

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(wsData);

    ws['!cols'] = [
      { wch: 5 },  // No
      { wch: 16 }, // NISN
      { wch: 30 }, // Nama
      { wch: 8 },  // UH1
      { wch: 8 },  // UH2
      { wch: 8 },  // Tugas
      { wch: 8 },  // UTS
      { wch: 8 },  // UAS
      { wch: 12 }, // Rata-rata
      { wch: 10 }  // Predikat
    ];

    const totalCols = headerRow.length;
    ws['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: totalCols - 1 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: totalCols - 1 } }
    ];

    if (ws['A1']) {
      ws['A1'].s = { font: { bold: true, sz: 16 }, alignment: { horizontal: 'center' } };
    }

    XLSX.utils.book_append_sheet(wb, ws, `Nilai ${this.selectedMapel.substring(0, 20)}`);

    const filename = `Nilai_${this.selectedMapel.replace(/\s+/g, '_')}_${kelasNama.replace(/\s+/g, '_')}_2026.xlsx`;
    XLSX.writeFile(wb, filename);
    App.toast(`Data nilai ${this.selectedMapel} berhasil diunduh: ${filename}`);
  },

  exportRekapNilaiXlsx() {
    const siswa = DataStore.getAll(DataStore.KEYS.SISWA).filter(s => s.kelasId === this.selectedKelas && s.status === 'aktif');
    const nilaiAll = DataStore.getAll(DataStore.KEYS.NILAI).filter(n => n.kelasId === this.selectedKelas);
    const kelas = DataStore.getAll(DataStore.KEYS.KELAS);
    const selectedKelasObj = kelas.find(k => k.id === this.selectedKelas);
    const kelasNama = selectedKelasObj ? selectedKelasObj.nama : '-';
    const waliKelas = selectedKelasObj ? (selectedKelasObj.waliKelasNama || '-') : '-';

    const rekapData = siswa.map(s => {
      const nilaiSiswa = nilaiAll.filter(n => n.siswaId === s.id);
      const mapelValues = {};
      this.mataPelajaran.forEach(m => {
        const n = nilaiSiswa.find(v => v.mataPelajaran === m);
        mapelValues[m] = n ? n.rataRata : '-';
      });
      const totalNilai = nilaiSiswa.reduce((acc, n) => acc + (n.rataRata || 0), 0);
      const avgAll = nilaiSiswa.length > 0 ? Math.round(totalNilai / nilaiSiswa.length) : 0;
      return { ...s, mapelValues, avgAll };
    });

    rekapData.sort((a, b) => b.avgAll - a.avgAll);

    const wsData = [];
    wsData.push(['REKAPITULASI NILAI SISWA']);
    wsData.push(['SIAKAD SD Lite — Sistem Informasi Akademik Sekolah Dasar']);
    wsData.push([]);
    wsData.push(['Kelas', ':', kelasNama]);
    wsData.push(['Wali Kelas', ':', waliKelas]);
    wsData.push(['Semester', ':', 'Ganjil / Genap']);
    wsData.push(['Tahun Ajaran', ':', '2025/2026']);
    wsData.push(['Tanggal Cetak', ':', new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })]);
    wsData.push([]);

    const headerRow = ['Rank', 'NISN', 'Nama Siswa', ...this.mataPelajaran, 'Rata-rata', 'Predikat'];
    wsData.push(headerRow);

    const sumMapel = {};
    this.mataPelajaran.forEach(m => sumMapel[m] = { sum: 0, count: 0 });
    let sumTotalAll = 0, countAll = 0;

    rekapData.forEach((s, i) => {
      const mapelCols = this.mataPelajaran.map(m => {
        const val = s.mapelValues[m];
        if (val !== '-') {
          sumMapel[m].sum += val;
          sumMapel[m].count++;
        }
        return val;
      });

      if (s.avgAll > 0) {
        sumTotalAll += s.avgAll;
        countAll++;
      }

      const predikat = this.getPredikat(s.avgAll);
      wsData.push([
        i + 1,
        s.nisn,
        s.nama,
        ...mapelCols,
        s.avgAll || '-',
        predikat.label
      ]);
    });

    wsData.push([]);
    const avgMapelCols = this.mataPelajaran.map(m => {
      return sumMapel[m].count > 0 ? Math.round(sumMapel[m].sum / sumMapel[m].count) : '-';
    });
    const avgClassAll = countAll > 0 ? Math.round(sumTotalAll / countAll) : '-';
    const predikatClassAll = this.getPredikat(avgClassAll);

    wsData.push(['', '', 'RATA-RATA KELAS', ...avgMapelCols, avgClassAll, predikatClassAll.label]);

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(wsData);

    const colWidths = [
      { wch: 6 },  // Rank
      { wch: 16 }, // NISN
      { wch: 30 }, // Nama
    ];
    this.mataPelajaran.forEach(() => colWidths.push({ wch: 13 }));
    colWidths.push({ wch: 12 }, { wch: 10 });
    ws['!cols'] = colWidths;

    const totalCols = headerRow.length;
    ws['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: totalCols - 1 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: totalCols - 1 } }
    ];

    if (ws['A1']) {
      ws['A1'].s = { font: { bold: true, sz: 16 }, alignment: { horizontal: 'center' } };
    }

    XLSX.utils.book_append_sheet(wb, ws, 'Rekap Nilai');

    const filename = `Rekap_Nilai_${kelasNama.replace(/\s+/g, '_')}_2026.xlsx`;
    XLSX.writeFile(wb, filename);
    App.toast(`Rekapitulasi nilai berhasil diunduh: ${filename}`);
  }
};
