/* ============================================
   SIAKAD SD Lite — Dashboard Module
   ============================================ */

const DashboardModule = {
  render(container) {
    const stats = DataStore.getStats();
    const weekly = DataStore.getPresensiWeekly();
    const maxPersen = Math.max(...weekly.map(d => d.persen), 1);

    // Recent tunggakan
    const siswa = DataStore.getAll(DataStore.KEYS.SISWA).filter(s => s.status === 'aktif');
    const pembayaran = DataStore.getAll(DataStore.KEYS.PEMBAYARAN);
    const currentMonth = new Date().getMonth();
    const bulanNama = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    
    const tunggakanList = [];
    siswa.forEach(s => {
      const paid = pembayaran.filter(p => p.siswaId === s.id && p.tahun === 2026);
      const paidMonths = paid.map(p => p.bulanIndex);
      const unpaid = [];
      for (let m = 0; m <= currentMonth; m++) {
        if (!paidMonths.includes(m)) unpaid.push(bulanNama[m]);
      }
      if (unpaid.length > 0) {
        tunggakanList.push({ ...s, unpaidMonths: unpaid, totalTunggakan: unpaid.length * 150000 });
      }
    });
    tunggakanList.sort((a, b) => b.totalTunggakan - a.totalTunggakan);

    container.innerHTML = `
      <div class="page-header fade-in-up">
        <h1>Dashboard</h1>
        <p>Selamat datang di SIAKAD SD Lite — Ringkasan data sekolah Anda</p>
      </div>

      <!-- Stats Grid -->
      <div class="stats-grid fade-in-up">
        <div class="stat-card">
          <div class="stat-icon teal">👨‍🎓</div>
          <div class="stat-info">
            <div class="stat-label">Total Siswa Aktif</div>
            <div class="stat-value">${stats.totalSiswa}</div>
            <div class="stat-change">Tahun Ajaran 2025/2026</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon purple">👩‍🏫</div>
          <div class="stat-info">
            <div class="stat-label">Total Guru & Staf</div>
            <div class="stat-value">${stats.totalGuru}</div>
            <div class="stat-change">Aktif bertugas</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon blue">🏫</div>
          <div class="stat-info">
            <div class="stat-label">Jumlah Kelas</div>
            <div class="stat-value">${stats.totalKelas}</div>
            <div class="stat-change">6 tingkat</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon ${stats.tunggakan > 0 ? 'red' : 'orange'}">💰</div>
          <div class="stat-info">
            <div class="stat-label">Siswa Menunggak</div>
            <div class="stat-value">${stats.tunggakan}</div>
            <div class="stat-change negative">${stats.tunggakan > 0 ? 'Perlu tindak lanjut' : 'Semua lunas ✓'}</div>
          </div>
        </div>
      </div>

      <!-- Charts & Quick Actions Row -->
      <div class="grid-2 fade-in-up">
        <!-- Kehadiran Chart -->
        <div class="card">
          <div class="card-header">
            <h3>📈 Kehadiran 7 Hari Terakhir</h3>
          </div>
          <div class="chart-bar-container">
            ${weekly.map(d => `
              <div class="chart-bar-item">
                <div class="chart-bar-value">${d.persen}%</div>
                <div class="chart-bar" style="height: ${maxPersen > 0 ? (d.persen / maxPersen) * 100 : 0}%"></div>
                <div class="chart-bar-label">${d.day}</div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Quick Actions -->
        <div class="card">
          <div class="card-header">
            <h3>⚡ Aksi Cepat</h3>
          </div>
          <div class="quick-actions">
            <div class="quick-action-btn" onclick="App.navigate('presensi')">
              <span class="action-icon">📋</span>
              <span class="action-text">Input Presensi</span>
            </div>
            <div class="quick-action-btn" onclick="App.navigate('nilai')">
              <span class="action-icon">📝</span>
              <span class="action-text">Input Nilai</span>
            </div>
            <div class="quick-action-btn" onclick="App.navigate('siswa')">
              <span class="action-icon">➕</span>
              <span class="action-text">Tambah Siswa</span>
            </div>
            <div class="quick-action-btn" onclick="App.navigate('keuangan')">
              <span class="action-icon">💳</span>
              <span class="action-text">Bayar SPP</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Tunggakan Table -->
      <div class="table-container fade-in-up" style="margin-top: var(--space-lg);">
        <div class="table-header">
          <h3>⚠️ Daftar Tunggakan SPP Terbaru</h3>
          <button class="btn btn-secondary btn-sm" onclick="App.navigate('keuangan')">Lihat Semua →</button>
        </div>
        <table>
          <thead>
            <tr>
              <th>Nama Siswa</th>
              <th>Kelas</th>
              <th>Bulan Belum Bayar</th>
              <th>Total Tunggakan</th>
            </tr>
          </thead>
          <tbody>
            ${tunggakanList.slice(0, 5).map(s => `
              <tr>
                <td style="color: var(--text-primary); font-weight: 500;">${s.nama}</td>
                <td>${s.kelasNama}</td>
                <td>
                  <div style="display:flex; gap:4px; flex-wrap:wrap;">
                    ${s.unpaidMonths.slice(0, 4).map(b => `<span class="badge badge-danger">${b.substring(0,3)}</span>`).join('')}
                    ${s.unpaidMonths.length > 4 ? `<span class="badge badge-warning">+${s.unpaidMonths.length - 4}</span>` : ''}
                  </div>
                </td>
                <td style="color: var(--accent-danger); font-weight: 600;">${App.formatCurrency(s.totalTunggakan)}</td>
              </tr>
            `).join('')}
            ${tunggakanList.length === 0 ? `
              <tr>
                <td colspan="4" style="text-align:center; padding:32px; color:var(--text-muted);">
                  ✅ Tidak ada tunggakan — Semua siswa sudah lunas!
                </td>
              </tr>
            ` : ''}
          </tbody>
        </table>
      </div>
    `;
  }
};
