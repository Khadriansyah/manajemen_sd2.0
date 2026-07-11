/* ============================================
   SIAKAD SD Lite — Keuangan (SPP) Module
   ============================================ */

const KeuanganModule = {
  selectedKelas: '',
  bulanNama: ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'],

  render(container) {
    const kelas = DataStore.getAll(DataStore.KEYS.KELAS);
    this.selectedKelas = '';

    // Calculate summary stats
    const siswa = DataStore.getAll(DataStore.KEYS.SISWA).filter(s => s.status === 'aktif');
    const pembayaran = DataStore.getAll(DataStore.KEYS.PEMBAYARAN);
    const tarif = DataStore.getAll(DataStore.KEYS.TARIF);
    const sppTarif = tarif.find(t => t.nama === 'SPP Bulanan');
    const nominal = sppTarif ? sppTarif.nominal : 150000;
    const currentMonth = new Date().getMonth();

    let totalPemasukan = 0;
    let totalTunggakan = 0;
    let siswaTunggak = 0;
    let siswaLunas = 0;

    pembayaran.filter(p => p.tahun === 2026).forEach(p => totalPemasukan += p.nominal);

    siswa.forEach(s => {
      const paid = pembayaran.filter(p => p.siswaId === s.id && p.tahun === 2026);
      const expectedMonths = currentMonth + 1;
      if (paid.length >= expectedMonths) {
        siswaLunas++;
      } else {
        siswaTunggak++;
        totalTunggakan += (expectedMonths - paid.length) * nominal;
      }
    });

    container.innerHTML = `
      <div class="page-header fade-in-up">
        <div class="page-header-row">
          <div>
            <h1>Keuangan — SPP & Pembayaran</h1>
            <p>Pencatatan dan monitoring pembayaran SPP siswa</p>
          </div>
          <button class="btn btn-primary" onclick="KeuanganModule.openPaymentForm()">
            💳 Catat Pembayaran
          </button>
        </div>
      </div>

      <!-- Summary Stats -->
      <div class="stats-grid fade-in-up">
        <div class="stat-card">
          <div class="stat-icon teal">💰</div>
          <div class="stat-info">
            <div class="stat-label">Total Pemasukan 2026</div>
            <div class="stat-value" style="font-size:1.3rem;">${App.formatCurrency(totalPemasukan)}</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon red">📉</div>
          <div class="stat-info">
            <div class="stat-label">Total Tunggakan</div>
            <div class="stat-value" style="font-size:1.3rem;color:var(--accent-danger)">${App.formatCurrency(totalTunggakan)}</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon blue">✅</div>
          <div class="stat-info">
            <div class="stat-label">Siswa Lunas</div>
            <div class="stat-value">${siswaLunas}</div>
            <div class="stat-change">dari ${siswa.length} siswa</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon orange">⚠️</div>
          <div class="stat-info">
            <div class="stat-label">Siswa Menunggak</div>
            <div class="stat-value" style="color:var(--accent-warning)">${siswaTunggak}</div>
            <div class="stat-change negative">Perlu follow up</div>
          </div>
        </div>
      </div>

      <!-- Tab Nav -->
      <div class="tab-nav fade-in-up">
        <button class="tab-btn active" onclick="KeuanganModule.switchTab(this, 'status')">Status Pembayaran</button>
        <button class="tab-btn" onclick="KeuanganModule.switchTab(this, 'riwayat')">Riwayat Transaksi</button>
        <button class="tab-btn" onclick="KeuanganModule.switchTab(this, 'tarif')">Master Tarif</button>
      </div>

      <!-- Filter -->
      <div class="filter-bar fade-in-up">
        <select onchange="KeuanganModule.onKelasChange(this.value)">
          <option value="">Semua Kelas</option>
          ${kelas.map(k => `<option value="${k.id}">${k.nama}</option>`).join('')}
        </select>
      </div>

      <!-- Content -->
      <div id="keuanganContent" class="fade-in-up"></div>
    `;

    this.showStatus();
  },

  switchTab(btn, tab) {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    if (tab === 'status') this.showStatus();
    else if (tab === 'riwayat') this.showRiwayat();
    else this.showTarif();
  },

  onKelasChange(value) {
    this.selectedKelas = value;
    this.showStatus();
  },

  showStatus() {
    const content = document.getElementById('keuanganContent');
    if (!content) return;

    let siswa = DataStore.getAll(DataStore.KEYS.SISWA).filter(s => s.status === 'aktif');
    if (this.selectedKelas) siswa = siswa.filter(s => s.kelasId === this.selectedKelas);
    
    const pembayaran = DataStore.getAll(DataStore.KEYS.PEMBAYARAN);
    const currentMonth = new Date().getMonth();

    const statusData = siswa.map(s => {
      const paid = pembayaran.filter(p => p.siswaId === s.id && p.tahun === 2026);
      const paidMonths = paid.map(p => p.bulanIndex);
      const monthStatus = [];
      for (let m = 0; m <= currentMonth; m++) {
        monthStatus.push({ month: m, paid: paidMonths.includes(m) });
      }
      const unpaidCount = monthStatus.filter(m => !m.paid).length;
      return { ...s, monthStatus, unpaidCount, totalTunggakan: unpaidCount * 150000 };
    });

    // Sort: tunggakan first
    statusData.sort((a, b) => b.unpaidCount - a.unpaidCount);

    content.innerHTML = `
      <div class="table-container">
        <div class="table-header">
          <h3>Status Pembayaran SPP — Tahun 2026</h3>
        </div>
        <div style="overflow-x:auto;">
          <table>
            <thead>
              <tr>
                <th>Nama Siswa</th>
                <th>Kelas</th>
                <th>Status Bulan</th>
                <th>Tunggakan</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${statusData.map(s => `
                <tr>
                  <td style="color:var(--text-primary);font-weight:500;">${s.nama}</td>
                  <td><span class="badge badge-info">${s.kelasNama}</span></td>
                  <td>
                    <div class="payment-status">
                      ${s.monthStatus.map(ms => `
                        <div class="payment-month ${ms.paid ? 'paid' : 'unpaid'}" title="${this.bulanNama[ms.month]}">
                          ${this.bulanNama[ms.month].substring(0, 1)}
                        </div>
                      `).join('')}
                    </div>
                  </td>
                  <td>
                    ${s.unpaidCount === 0 
                      ? '<span class="badge badge-success">Lunas ✓</span>'
                      : `<span style="color:var(--accent-danger);font-weight:600;">${App.formatCurrency(s.totalTunggakan)}</span>`
                    }
                  </td>
                  <td>
                    ${s.unpaidCount > 0 
                      ? `<button class="btn btn-primary btn-sm" onclick="KeuanganModule.openPaymentForm('${s.id}')">Bayar</button>`
                      : '<span style="color:var(--text-muted);font-size:0.8rem;">—</span>'
                    }
                  </td>
                </tr>
              `).join('')}
              ${statusData.length === 0 ? '<tr><td colspan="5" style="text-align:center;padding:32px;color:var(--text-muted);">Tidak ada data</td></tr>' : ''}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  showRiwayat() {
    const content = document.getElementById('keuanganContent');
    if (!content) return;

    let pembayaran = DataStore.getAll(DataStore.KEYS.PEMBAYARAN);
    if (this.selectedKelas) pembayaran = pembayaran.filter(p => p.kelasId === this.selectedKelas);
    pembayaran.sort((a, b) => new Date(b.tanggalBayar) - new Date(a.tanggalBayar));

    content.innerHTML = `
      <div class="table-container">
        <div class="table-header">
          <h3>Riwayat Transaksi Pembayaran</h3>
        </div>
        <div style="overflow-x:auto;">
          <table>
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Nama Siswa</th>
                <th>Kelas</th>
                <th>Jenis</th>
                <th>Bulan</th>
                <th>Nominal</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${pembayaran.slice(0, 50).map(p => `
                <tr>
                  <td>${App.formatDate(p.tanggalBayar)}</td>
                  <td style="color:var(--text-primary);font-weight:500;">${p.siswaNama}</td>
                  <td><span class="badge badge-info">${p.kelasNama}</span></td>
                  <td>${p.jenis}</td>
                  <td>${p.bulan}</td>
                  <td style="color:var(--accent-success);font-weight:600;">${App.formatCurrency(p.nominal)}</td>
                  <td><span class="badge badge-success">Lunas</span></td>
                </tr>
              `).join('')}
              ${pembayaran.length === 0 ? '<tr><td colspan="7" style="text-align:center;padding:32px;color:var(--text-muted);">Belum ada riwayat pembayaran</td></tr>' : ''}
            </tbody>
          </table>
        </div>
        ${pembayaran.length > 50 ? `<div class="table-footer"><div class="table-info">Menampilkan 50 dari ${pembayaran.length} transaksi</div></div>` : ''}
      </div>
    `;
  },

  showTarif() {
    const content = document.getElementById('keuanganContent');
    if (!content) return;

    const tarif = DataStore.getAll(DataStore.KEYS.TARIF);

    content.innerHTML = `
      <div class="table-container">
        <div class="table-header">
          <h3>Master Tarif</h3>
          <button class="btn btn-primary btn-sm" onclick="KeuanganModule.openTarifForm()">➕ Tambah Tarif</button>
        </div>
        <div style="overflow-x:auto;">
          <table>
            <thead>
              <tr>
                <th>No</th>
                <th>Nama Tarif</th>
                <th>Nominal</th>
                <th>Keterangan</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${tarif.map((t, i) => `
                <tr>
                  <td>${i + 1}</td>
                  <td style="color:var(--text-primary);font-weight:500;">${t.nama}</td>
                  <td style="color:var(--accent-primary);font-weight:600;">${App.formatCurrency(t.nominal)}</td>
                  <td>${t.keterangan || '-'}</td>
                  <td>
                    <div style="display:flex;gap:4px;">
                      <button class="btn btn-ghost btn-sm" onclick="KeuanganModule.openTarifForm('${t.id}')">✏️</button>
                      <button class="btn btn-ghost btn-sm" onclick="KeuanganModule.deleteTarif('${t.id}')">🗑️</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  openPaymentForm(siswaId) {
    const siswa = DataStore.getAll(DataStore.KEYS.SISWA).filter(s => s.status === 'aktif');
    const tarif = DataStore.getAll(DataStore.KEYS.TARIF);
    const pembayaran = DataStore.getAll(DataStore.KEYS.PEMBAYARAN);
    const currentMonth = new Date().getMonth();

    // If siswaId provided, find unpaid months
    let unpaidMonths = [];
    if (siswaId) {
      const paid = pembayaran.filter(p => p.siswaId === siswaId && p.tahun === 2026);
      const paidMonths = paid.map(p => p.bulanIndex);
      for (let m = 0; m <= currentMonth; m++) {
        if (!paidMonths.includes(m)) unpaidMonths.push(m);
      }
    }

    App.openModal(`
      <div class="modal-header">
        <h2>💳 Catat Pembayaran SPP</h2>
        <button class="modal-close" onclick="App.forceCloseModal()">✕</button>
      </div>
      <div class="modal-body">
        <form onsubmit="KeuanganModule.savePayment(event)">
          <div class="form-group">
            <label>Siswa *</label>
            <select class="form-control" name="siswaId" required onchange="KeuanganModule.updatePaymentMonths(this.value)">
              <option value="">Pilih Siswa</option>
              ${siswa.map(s => `<option value="${s.id}" ${siswaId === s.id ? 'selected' : ''}>${s.nama} (${s.kelasNama})</option>`).join('')}
            </select>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Jenis Pembayaran *</label>
              <select class="form-control" name="jenis" required onchange="KeuanganModule.updateNominal(this.value)">
                ${tarif.map(t => `<option value="${t.nama}" data-nominal="${t.nominal}">${t.nama} — ${App.formatCurrency(t.nominal)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label>Bulan *</label>
              <select class="form-control" name="bulan" required id="paymentMonth">
                ${(unpaidMonths.length > 0 ? unpaidMonths : Array.from({length: 12}, (_, i) => i)).map(m => `
                  <option value="${m}">${this.bulanNama[m]}</option>
                `).join('')}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Nominal *</label>
              <input class="form-control" name="nominal" type="number" id="paymentNominal" value="${tarif.length > 0 ? tarif[0].nominal : 150000}" required>
            </div>
            <div class="form-group">
              <label>Tanggal Bayar *</label>
              <input class="form-control" name="tanggalBayar" type="date" value="${new Date().toISOString().split('T')[0]}" required>
            </div>
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-secondary" onclick="App.forceCloseModal()">Batal</button>
            <button type="submit" class="btn btn-primary">💾 Simpan Pembayaran</button>
          </div>
        </form>
      </div>
    `);
  },

  updatePaymentMonths(siswaId) {
    const pembayaran = DataStore.getAll(DataStore.KEYS.PEMBAYARAN);
    const paid = pembayaran.filter(p => p.siswaId === siswaId && p.tahun === 2026);
    const paidMonths = paid.map(p => p.bulanIndex);
    const currentMonth = new Date().getMonth();

    const select = document.getElementById('paymentMonth');
    if (!select) return;

    select.innerHTML = '';
    for (let m = 0; m <= currentMonth; m++) {
      if (!paidMonths.includes(m)) {
        select.innerHTML += `<option value="${m}">${this.bulanNama[m]}</option>`;
      }
    }

    if (select.options.length === 0) {
      select.innerHTML = '<option value="" disabled>Semua bulan sudah lunas ✓</option>';
    }
  },

  updateNominal(jenis) {
    const tarif = DataStore.getAll(DataStore.KEYS.TARIF);
    const t = tarif.find(x => x.nama === jenis);
    const input = document.getElementById('paymentNominal');
    if (t && input) input.value = t.nominal;
  },

  savePayment(event) {
    event.preventDefault();
    const form = event.target;
    const siswaId = form.siswaId.value;
    const siswa = DataStore.getById(DataStore.KEYS.SISWA, siswaId);
    if (!siswa) { App.toast('Pilih siswa terlebih dahulu', 'error'); return; }

    const bulanIndex = parseInt(form.bulan.value);
    if (isNaN(bulanIndex)) { App.toast('Bulan tidak valid', 'error'); return; }

    // Check if already paid
    const existing = DataStore.getAll(DataStore.KEYS.PEMBAYARAN).find(p =>
      p.siswaId === siswaId && p.bulanIndex === bulanIndex && p.tahun === 2026 && p.jenis === form.jenis.value
    );
    if (existing) { App.toast('Pembayaran bulan ini sudah tercatat!', 'warning'); return; }

    const data = {
      siswaId,
      siswaNama: siswa.nama,
      kelasId: siswa.kelasId,
      kelasNama: siswa.kelasNama,
      jenis: form.jenis.value,
      bulan: this.bulanNama[bulanIndex],
      bulanIndex,
      tahun: 2026,
      nominal: parseInt(form.nominal.value),
      tanggalBayar: form.tanggalBayar.value,
      status: 'Lunas'
    };

    DataStore.add(DataStore.KEYS.PEMBAYARAN, data);
    App.forceCloseModal();
    App.toast(`Pembayaran ${data.bulan} untuk ${siswa.nama} berhasil dicatat!`);
    this.render(document.getElementById('pageContent'));
  },

  openTarifForm(id) {
    const tarif = id ? DataStore.getById(DataStore.KEYS.TARIF, id) : null;
    App.openModal(`
      <div class="modal-header">
        <h2>${tarif ? 'Edit Tarif' : 'Tambah Tarif Baru'}</h2>
        <button class="modal-close" onclick="App.forceCloseModal()">✕</button>
      </div>
      <div class="modal-body">
        <form onsubmit="KeuanganModule.saveTarif(event, '${id || ''}')">
          <div class="form-group">
            <label>Nama Tarif *</label>
            <input class="form-control" name="nama" value="${tarif ? tarif.nama : ''}" required placeholder="Contoh: SPP Bulanan">
          </div>
          <div class="form-group">
            <label>Nominal (Rp) *</label>
            <input class="form-control" name="nominal" type="number" value="${tarif ? tarif.nominal : ''}" required placeholder="150000">
          </div>
          <div class="form-group">
            <label>Keterangan</label>
            <input class="form-control" name="keterangan" value="${tarif ? tarif.keterangan || '' : ''}" placeholder="Keterangan tarif">
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-secondary" onclick="App.forceCloseModal()">Batal</button>
            <button type="submit" class="btn btn-primary">Simpan</button>
          </div>
        </form>
      </div>
    `);
  },

  saveTarif(event, id) {
    event.preventDefault();
    const form = event.target;
    const data = {
      nama: form.nama.value,
      nominal: parseInt(form.nominal.value),
      keterangan: form.keterangan.value
    };

    if (id) {
      DataStore.update(DataStore.KEYS.TARIF, id, data);
      App.toast('Tarif berhasil diperbarui');
    } else {
      DataStore.add(DataStore.KEYS.TARIF, data);
      App.toast('Tarif baru berhasil ditambahkan');
    }

    App.forceCloseModal();
    // Re-render the tarif tab
    this.showTarif();
  },

  deleteTarif(id) {
    DataStore.remove(DataStore.KEYS.TARIF, id);
    App.toast('Tarif berhasil dihapus', 'warning');
    this.showTarif();
  }
};
