/* ============================================
   SIAKAD SD Lite — Guru Module
   ============================================ */

const GuruModule = {
  render(container) {
    const guru = DataStore.getAll(DataStore.KEYS.GURU);

    container.innerHTML = `
      <div class="page-header fade-in-up">
        <div class="page-header-row">
          <div>
            <h1>Data Guru & Staf</h1>
            <p>Kelola data pegawai, guru, dan staf sekolah</p>
          </div>
          <button class="btn btn-primary" onclick="GuruModule.openForm()">
            ➕ Tambah Guru
          </button>
        </div>
      </div>

      <div class="table-container fade-in-up">
        <div class="table-header">
          <h3>Daftar Guru & Staf (${guru.filter(g => g.status === 'aktif').length} aktif)</h3>
          <div class="table-actions">
            <div class="table-search">
              <span class="search-icon">🔍</span>
              <input type="text" placeholder="Cari guru..." oninput="GuruModule.search(this.value)">
            </div>
          </div>
        </div>
        <div style="overflow-x:auto;">
          <table>
            <thead>
              <tr>
                <th>No</th>
                <th>NIP</th>
                <th>Nama</th>
                <th>Jabatan</th>
                <th>Bidang Studi</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody id="guruTableBody">
              ${guru.map((g, i) => `
                <tr>
                  <td>${i + 1}</td>
                  <td><code style="font-size:0.7rem;color:var(--accent-tertiary)">${g.nip}</code></td>
                  <td style="color:var(--text-primary);font-weight:500;">${g.nama}</td>
                  <td><span class="badge ${g.jabatan === 'Kepala Sekolah' ? 'badge-purple' : g.jabatan === 'Tata Usaha' ? 'badge-warning' : 'badge-info'}">${g.jabatan}</span></td>
                  <td>${g.bidangStudi}</td>
                  <td><span class="badge ${g.status === 'aktif' ? 'badge-success' : 'badge-danger'}">${g.status === 'aktif' ? 'Aktif' : 'Nonaktif'}</span></td>
                  <td>
                    <div style="display:flex;gap:4px;">
                      <button class="btn btn-ghost btn-sm" onclick="GuruModule.openForm('${g.id}')" title="Edit">✏️</button>
                      <button class="btn btn-ghost btn-sm" onclick="GuruModule.confirmDelete('${g.id}')" title="Hapus">🗑️</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
              ${guru.length === 0 ? '<tr><td colspan="7" style="text-align:center;padding:32px;color:var(--text-muted);">Belum ada data guru</td></tr>' : ''}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  search(query) {
    const guru = DataStore.getAll(DataStore.KEYS.GURU);
    const tbody = document.getElementById('guruTableBody');
    const q = query.toLowerCase();
    const filtered = guru.filter(g =>
      g.nama.toLowerCase().includes(q) ||
      g.nip.toLowerCase().includes(q) ||
      g.jabatan.toLowerCase().includes(q)
    );

    tbody.innerHTML = filtered.map((g, i) => `
      <tr>
        <td>${i + 1}</td>
        <td><code style="font-size:0.7rem;color:var(--accent-tertiary)">${g.nip}</code></td>
        <td style="color:var(--text-primary);font-weight:500;">${g.nama}</td>
        <td><span class="badge ${g.jabatan === 'Kepala Sekolah' ? 'badge-purple' : g.jabatan === 'Tata Usaha' ? 'badge-warning' : 'badge-info'}">${g.jabatan}</span></td>
        <td>${g.bidangStudi}</td>
        <td><span class="badge ${g.status === 'aktif' ? 'badge-success' : 'badge-danger'}">${g.status === 'aktif' ? 'Aktif' : 'Nonaktif'}</span></td>
        <td>
          <div style="display:flex;gap:4px;">
            <button class="btn btn-ghost btn-sm" onclick="GuruModule.openForm('${g.id}')" title="Edit">✏️</button>
            <button class="btn btn-ghost btn-sm" onclick="GuruModule.confirmDelete('${g.id}')" title="Hapus">🗑️</button>
          </div>
        </td>
      </tr>
    `).join('');

    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:32px;color:var(--text-muted);">Tidak ditemukan</td></tr>';
    }
  },

  openForm(id) {
    const guru = id ? DataStore.getById(DataStore.KEYS.GURU, id) : null;
    const title = guru ? 'Edit Data Guru' : 'Tambah Guru Baru';

    App.openModal(`
      <div class="modal-header">
        <h2>${title}</h2>
        <button class="modal-close" onclick="App.forceCloseModal()">✕</button>
      </div>
      <div class="modal-body">
        <form onsubmit="GuruModule.saveForm(event, '${id || ''}')">
          <div class="form-row">
            <div class="form-group">
              <label>NIP *</label>
              <input class="form-control" name="nip" value="${guru ? guru.nip : ''}" required placeholder="Nomor Induk Pegawai">
            </div>
            <div class="form-group">
              <label>Nama Lengkap *</label>
              <input class="form-control" name="nama" value="${guru ? guru.nama : ''}" required placeholder="Nama lengkap">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Jabatan *</label>
              <select class="form-control" name="jabatan" required>
                <option value="Guru Kelas" ${guru && guru.jabatan === 'Guru Kelas' ? 'selected' : ''}>Guru Kelas</option>
                <option value="Guru Mapel" ${guru && guru.jabatan === 'Guru Mapel' ? 'selected' : ''}>Guru Mapel</option>
                <option value="Kepala Sekolah" ${guru && guru.jabatan === 'Kepala Sekolah' ? 'selected' : ''}>Kepala Sekolah</option>
                <option value="Tata Usaha" ${guru && guru.jabatan === 'Tata Usaha' ? 'selected' : ''}>Tata Usaha</option>
              </select>
            </div>
            <div class="form-group">
              <label>Bidang Studi</label>
              <input class="form-control" name="bidangStudi" value="${guru ? guru.bidangStudi : ''}" placeholder="Bidang studi / mapel">
            </div>
          </div>
          <div class="form-group">
            <label>Status</label>
            <select class="form-control" name="status">
              <option value="aktif" ${guru && guru.status === 'aktif' ? 'selected' : ''}>Aktif</option>
              <option value="nonaktif" ${guru && guru.status === 'nonaktif' ? 'selected' : ''}>Nonaktif</option>
            </select>
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-secondary" onclick="App.forceCloseModal()">Batal</button>
            <button type="submit" class="btn btn-primary">${guru ? 'Simpan Perubahan' : 'Tambah Guru'}</button>
          </div>
        </form>
      </div>
    `);
  },

  saveForm(event, id) {
    event.preventDefault();
    const form = event.target;
    const data = {
      nip: form.nip.value,
      nama: form.nama.value,
      jabatan: form.jabatan.value,
      bidangStudi: form.bidangStudi.value || '-',
      status: form.status.value
    };

    if (id) {
      DataStore.update(DataStore.KEYS.GURU, id, data);
      App.toast('Data guru berhasil diperbarui');
    } else {
      DataStore.add(DataStore.KEYS.GURU, data);
      App.toast('Guru baru berhasil ditambahkan');
    }

    App.forceCloseModal();
    this.render(document.getElementById('pageContent'));
  },

  confirmDelete(id) {
    const g = DataStore.getById(DataStore.KEYS.GURU, id);
    if (!g) return;
    App.openModal(`
      <div class="modal-header">
        <h2>Konfirmasi Hapus</h2>
        <button class="modal-close" onclick="App.forceCloseModal()">✕</button>
      </div>
      <div class="modal-body" style="text-align:center;">
        <div style="font-size:3rem;margin-bottom:16px;">⚠️</div>
        <p>Hapus guru <strong>${g.nama}</strong>?</p>
        <div class="form-actions" style="justify-content:center;margin-top:24px;">
          <button class="btn btn-secondary" onclick="App.forceCloseModal()">Batal</button>
          <button class="btn btn-danger" onclick="GuruModule.deleteGuru('${id}')">Ya, Hapus</button>
        </div>
      </div>
    `);
  },

  deleteGuru(id) {
    DataStore.remove(DataStore.KEYS.GURU, id);
    App.forceCloseModal();
    App.toast('Guru berhasil dihapus', 'warning');
    this.render(document.getElementById('pageContent'));
  }
};
