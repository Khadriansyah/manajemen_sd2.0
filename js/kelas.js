/* ============================================
   SIAKAD SD Lite — Kelas Module
   ============================================ */

const KelasModule = {
  render(container) {
    const kelas = DataStore.getAll(DataStore.KEYS.KELAS);
    const siswa = DataStore.getAll(DataStore.KEYS.SISWA).filter(s => s.status === 'aktif');

    container.innerHTML = `
      <div class="page-header fade-in-up">
        <div class="page-header-row">
          <div>
            <h1>Data Kelas</h1>
            <p>Kelola kelas dan penugasan wali kelas</p>
          </div>
          <button class="btn btn-primary" onclick="KelasModule.openForm()">
            ➕ Tambah Kelas
          </button>
        </div>
      </div>

      <div class="stats-grid fade-in-up">
        ${kelas.map(k => {
          const count = siswa.filter(s => s.kelasId === k.id).length;
          const lk = siswa.filter(s => s.kelasId === k.id && s.jenisKelamin === 'Laki-laki').length;
          const pr = count - lk;
          const colors = ['teal', 'purple', 'blue', 'orange', 'teal', 'purple'];
          const icons = ['📗', '📘', '📙', '📕', '📒', '📓'];
          const colorIdx = (k.tingkat - 1) % colors.length;
          return `
            <div class="stat-card" style="cursor:pointer;" onclick="KelasModule.viewDetail('${k.id}')">
              <div class="stat-icon ${colors[colorIdx]}">${icons[colorIdx]}</div>
              <div class="stat-info">
                <div class="stat-label">${k.nama}</div>
                <div class="stat-value">${count} <span style="font-size:0.8rem;font-weight:400;color:var(--text-muted);">siswa</span></div>
                <div class="stat-change" style="color:var(--text-muted);">L: ${lk} · P: ${pr} · Wali: ${k.waliKelasNama ? k.waliKelasNama.split(',')[0].split(' ').slice(0,2).join(' ') : '-'}</div>
              </div>
              <div style="display:flex;gap:4px;position:absolute;top:12px;right:12px;">
                <button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();KelasModule.openForm('${k.id}')" title="Edit">✏️</button>
                <button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();KelasModule.confirmDelete('${k.id}')" title="Hapus">🗑️</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      ${kelas.length === 0 ? `
        <div class="empty-state">
          <div class="empty-icon">🏫</div>
          <h3>Belum ada kelas</h3>
          <p>Klik "Tambah Kelas" untuk membuat kelas baru</p>
        </div>
      ` : ''}
    `;
  },

  viewDetail(id) {
    const k = DataStore.getById(DataStore.KEYS.KELAS, id);
    if (!k) return;
    const siswa = DataStore.getAll(DataStore.KEYS.SISWA).filter(s => s.kelasId === id && s.status === 'aktif');

    App.openModal(`
      <div class="modal-header">
        <h2>${k.nama} — Detail Kelas</h2>
        <button class="modal-close" onclick="App.forceCloseModal()">✕</button>
      </div>
      <div class="modal-body">
        <div class="detail-grid" style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:24px;">
          <div class="form-group"><label>Tahun Ajaran</label><p style="color:var(--text-primary)">${k.tahunAjaran}</p></div>
          <div class="form-group"><label>Tingkat</label><p style="color:var(--text-primary)">Kelas ${k.tingkat}</p></div>
          <div class="form-group"><label>Wali Kelas</label><p style="color:var(--text-primary)">${k.waliKelasNama || '-'}</p></div>
          <div class="form-group"><label>Jumlah Siswa</label><p style="color:var(--text-primary)">${siswa.length}</p></div>
        </div>
        <h4 style="margin-bottom:12px;font-size:0.9rem;">Daftar Siswa</h4>
        <div style="max-height:250px;overflow-y:auto;border:1px solid var(--border-color);border-radius:var(--radius-md);">
          <table>
            <thead><tr><th>No</th><th>NISN</th><th>Nama</th><th>JK</th></tr></thead>
            <tbody>
              ${siswa.map((s, i) => `
                <tr>
                  <td>${i + 1}</td>
                  <td><code style="font-size:0.7rem">${s.nisn}</code></td>
                  <td style="color:var(--text-primary)">${s.nama}</td>
                  <td>${s.jenisKelamin === 'Laki-laki' ? 'L' : 'P'}</td>
                </tr>
              `).join('')}
              ${siswa.length === 0 ? '<tr><td colspan="4" style="text-align:center;padding:16px;color:var(--text-muted)">Belum ada siswa</td></tr>' : ''}
            </tbody>
          </table>
        </div>
        <div class="form-actions">
          <button class="btn btn-secondary" onclick="App.forceCloseModal()">Tutup</button>
        </div>
      </div>
    `);
  },

  openForm(id) {
    const guru = DataStore.getAll(DataStore.KEYS.GURU).filter(g => g.status === 'aktif' && (g.jabatan === 'Guru Kelas' || g.jabatan === 'Guru Mapel'));
    const kelas = id ? DataStore.getById(DataStore.KEYS.KELAS, id) : null;
    const title = kelas ? 'Edit Kelas' : 'Tambah Kelas Baru';

    App.openModal(`
      <div class="modal-header">
        <h2>${title}</h2>
        <button class="modal-close" onclick="App.forceCloseModal()">✕</button>
      </div>
      <div class="modal-body">
        <form onsubmit="KelasModule.saveForm(event, '${id || ''}')">
          <div class="form-row">
            <div class="form-group">
              <label>Nama Kelas *</label>
              <input class="form-control" name="nama" value="${kelas ? kelas.nama : ''}" required placeholder="Contoh: Kelas 1A">
            </div>
            <div class="form-group">
              <label>Tingkat *</label>
              <select class="form-control" name="tingkat" required>
                ${[1,2,3,4,5,6].map(t => `<option value="${t}" ${kelas && kelas.tingkat == t ? 'selected' : ''}>Kelas ${t}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Tahun Ajaran *</label>
              <input class="form-control" name="tahunAjaran" value="${kelas ? kelas.tahunAjaran : '2025/2026'}" required placeholder="2025/2026">
            </div>
            <div class="form-group">
              <label>Wali Kelas</label>
              <select class="form-control" name="waliKelasId">
                <option value="">Pilih Wali Kelas</option>
                ${guru.map(g => `<option value="${g.id}" ${kelas && kelas.waliKelasId === g.id ? 'selected' : ''}>${g.nama}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-secondary" onclick="App.forceCloseModal()">Batal</button>
            <button type="submit" class="btn btn-primary">${kelas ? 'Simpan Perubahan' : 'Tambah Kelas'}</button>
          </div>
        </form>
      </div>
    `);
  },

  saveForm(event, id) {
    event.preventDefault();
    const form = event.target;
    const guru = DataStore.getAll(DataStore.KEYS.GURU);
    const waliId = form.waliKelasId.value;
    const waliObj = guru.find(g => g.id === waliId);

    const data = {
      nama: form.nama.value,
      tingkat: parseInt(form.tingkat.value),
      tahunAjaran: form.tahunAjaran.value,
      waliKelasId: waliId,
      waliKelasNama: waliObj ? waliObj.nama : ''
    };

    if (id) {
      DataStore.update(DataStore.KEYS.KELAS, id, data);
      App.toast('Kelas berhasil diperbarui');
    } else {
      DataStore.add(DataStore.KEYS.KELAS, data);
      App.toast('Kelas baru berhasil ditambahkan');
    }

    App.forceCloseModal();
    this.render(document.getElementById('pageContent'));
  },

  confirmDelete(id) {
    const k = DataStore.getById(DataStore.KEYS.KELAS, id);
    if (!k) return;
    App.openModal(`
      <div class="modal-header">
        <h2>Konfirmasi Hapus</h2>
        <button class="modal-close" onclick="App.forceCloseModal()">✕</button>
      </div>
      <div class="modal-body" style="text-align:center;">
        <div style="font-size:3rem;margin-bottom:16px;">⚠️</div>
        <p>Hapus kelas <strong>${k.nama}</strong>?</p>
        <p style="color:var(--text-muted);font-size:0.8rem;margin-top:8px;">Siswa di kelas ini tidak akan dihapus.</p>
        <div class="form-actions" style="justify-content:center;margin-top:24px;">
          <button class="btn btn-secondary" onclick="App.forceCloseModal()">Batal</button>
          <button class="btn btn-danger" onclick="KelasModule.deleteKelas('${id}')">Ya, Hapus</button>
        </div>
      </div>
    `);
  },

  deleteKelas(id) {
    DataStore.remove(DataStore.KEYS.KELAS, id);
    App.forceCloseModal();
    App.toast('Kelas berhasil dihapus', 'warning');
    this.render(document.getElementById('pageContent'));
  }
};
