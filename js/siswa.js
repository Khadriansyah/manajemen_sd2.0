/* ============================================
   SIAKAD SD Lite — Siswa Module
   ============================================ */

const SiswaModule = {
  currentPage: 1,
  perPage: 10,
  filteredData: [],
  filterKelas: '',
  searchQuery: '',

  render(container) {
    this.filteredData = DataStore.getAll(DataStore.KEYS.SISWA).filter(s => s.status === 'aktif');
    this.currentPage = 1;
    this.filterKelas = '';
    this.searchQuery = '';

    const kelas = DataStore.getAll(DataStore.KEYS.KELAS);

    container.innerHTML = `
      <div class="page-header fade-in-up">
        <div class="page-header-row">
          <div>
            <h1>Data Siswa</h1>
            <p>Kelola data induk siswa sekolah</p>
          </div>
          <button class="btn btn-primary" onclick="SiswaModule.openForm()">
            ➕ Tambah Siswa
          </button>
        </div>
      </div>

      <div class="table-container fade-in-up">
        <div class="table-header">
          <h3>Daftar Siswa</h3>
          <div class="table-actions">
            <div class="table-search">
              <span class="search-icon">🔍</span>
              <input type="text" id="siswaSearchInput" placeholder="Cari nama/NISN..." oninput="SiswaModule.onSearch(this.value)">
            </div>
            <select class="form-control" style="width:auto;padding:7px 32px 7px 12px;" onchange="SiswaModule.onFilterKelas(this.value)">
              <option value="">Semua Kelas</option>
              ${kelas.map(k => `<option value="${k.id}">${k.nama}</option>`).join('')}
            </select>
          </div>
        </div>
        <div style="overflow-x:auto;">
          <table>
            <thead>
              <tr>
                <th>No</th>
                <th>NISN</th>
                <th>Nama Siswa</th>
                <th>Kelas</th>
                <th>Jenis Kelamin</th>
                <th>Orang Tua</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody id="siswaTableBody">
            </tbody>
          </table>
        </div>
        <div class="table-footer">
          <div class="table-info" id="siswaTableInfo"></div>
          <div class="pagination" id="siswaPagination"></div>
        </div>
      </div>
    `;

    this.renderTable();
  },

  filterData() {
    let data = DataStore.getAll(DataStore.KEYS.SISWA);
    
    // Filter by status
    data = data.filter(s => s.status === 'aktif');

    // Filter by kelas
    if (this.filterKelas) {
      data = data.filter(s => s.kelasId === this.filterKelas);
    }

    // Search
    if (this.searchQuery) {
      const q = this.searchQuery.toLowerCase();
      data = data.filter(s =>
        s.nama.toLowerCase().includes(q) ||
        s.nisn.toLowerCase().includes(q) ||
        (s.namaOrangTua || '').toLowerCase().includes(q)
      );
    }

    this.filteredData = data;
    this.currentPage = 1;
    this.renderTable();
  },

  onSearch(value) {
    this.searchQuery = value;
    this.filterData();
  },

  onFilterKelas(value) {
    this.filterKelas = value;
    this.filterData();
  },

  renderTable() {
    const tbody = document.getElementById('siswaTableBody');
    const info = document.getElementById('siswaTableInfo');
    const pagination = document.getElementById('siswaPagination');
    if (!tbody) return;

    const start = (this.currentPage - 1) * this.perPage;
    const end = start + this.perPage;
    const pageData = this.filteredData.slice(start, end);
    const totalPages = Math.ceil(this.filteredData.length / this.perPage);

    tbody.innerHTML = pageData.length === 0 ? `
      <tr><td colspan="8" style="text-align:center;padding:32px;color:var(--text-muted);">
        Tidak ada data siswa ditemukan
      </td></tr>
    ` : pageData.map((s, i) => `
      <tr>
        <td>${start + i + 1}</td>
        <td><code style="font-size:0.75rem;color:var(--accent-tertiary)">${s.nisn}</code></td>
        <td style="color:var(--text-primary);font-weight:500;">${s.nama}</td>
        <td><span class="badge badge-info">${s.kelasNama || '-'}</span></td>
        <td>${s.jenisKelamin}</td>
        <td>${s.namaOrangTua}</td>
        <td><span class="badge badge-success">Aktif</span></td>
        <td>
          <div style="display:flex;gap:4px;">
            <button class="btn btn-ghost btn-sm" onclick="SiswaModule.openForm('${s.id}')" title="Edit">✏️</button>
            <button class="btn btn-ghost btn-sm" onclick="SiswaModule.viewDetail('${s.id}')" title="Detail">👁️</button>
            <button class="btn btn-ghost btn-sm" onclick="SiswaModule.confirmDelete('${s.id}')" title="Hapus">🗑️</button>
          </div>
        </td>
      </tr>
    `).join('');

    info.textContent = `Menampilkan ${start + 1}-${Math.min(end, this.filteredData.length)} dari ${this.filteredData.length} siswa`;

    let paginationHtml = '';
    if (totalPages > 1) {
      paginationHtml += `<button onclick="SiswaModule.goToPage(${this.currentPage - 1})" ${this.currentPage === 1 ? 'disabled' : ''}>‹</button>`;
      for (let p = 1; p <= totalPages; p++) {
        if (totalPages > 7 && p > 2 && p < totalPages - 1 && Math.abs(p - this.currentPage) > 1) {
          if (p === 3 || p === totalPages - 2) paginationHtml += `<button disabled>…</button>`;
          continue;
        }
        paginationHtml += `<button class="${p === this.currentPage ? 'active' : ''}" onclick="SiswaModule.goToPage(${p})">${p}</button>`;
      }
      paginationHtml += `<button onclick="SiswaModule.goToPage(${this.currentPage + 1})" ${this.currentPage === totalPages ? 'disabled' : ''}>›</button>`;
    }
    pagination.innerHTML = paginationHtml;
  },

  goToPage(page) {
    const totalPages = Math.ceil(this.filteredData.length / this.perPage);
    if (page < 1 || page > totalPages) return;
    this.currentPage = page;
    this.renderTable();
  },

  openForm(id) {
    const kelas = DataStore.getAll(DataStore.KEYS.KELAS);
    const siswa = id ? DataStore.getById(DataStore.KEYS.SISWA, id) : null;
    const title = siswa ? 'Edit Data Siswa' : 'Tambah Siswa Baru';

    App.openModal(`
      <div class="modal-header">
        <h2>${title}</h2>
        <button class="modal-close" onclick="App.forceCloseModal()">✕</button>
      </div>
      <div class="modal-body">
        <form onsubmit="SiswaModule.saveForm(event, '${id || ''}')">
          <div class="form-row">
            <div class="form-group">
              <label>NISN *</label>
              <input class="form-control" name="nisn" value="${siswa ? siswa.nisn : ''}" required placeholder="Nomor Induk Siswa Nasional">
            </div>
            <div class="form-group">
              <label>Nama Lengkap *</label>
              <input class="form-control" name="nama" value="${siswa ? siswa.nama : ''}" required placeholder="Nama lengkap siswa">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Tempat Lahir</label>
              <input class="form-control" name="tempatLahir" value="${siswa ? siswa.tempatLahir : ''}" placeholder="Kota kelahiran">
            </div>
            <div class="form-group">
              <label>Tanggal Lahir</label>
              <input class="form-control" type="date" name="tanggalLahir" value="${siswa ? siswa.tanggalLahir : ''}">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Jenis Kelamin *</label>
              <select class="form-control" name="jenisKelamin" required>
                <option value="Laki-laki" ${siswa && siswa.jenisKelamin === 'Laki-laki' ? 'selected' : ''}>Laki-laki</option>
                <option value="Perempuan" ${siswa && siswa.jenisKelamin === 'Perempuan' ? 'selected' : ''}>Perempuan</option>
              </select>
            </div>
            <div class="form-group">
              <label>Kelas *</label>
              <select class="form-control" name="kelasId" required>
                <option value="">Pilih Kelas</option>
                ${kelas.map(k => `<option value="${k.id}" ${siswa && siswa.kelasId === k.id ? 'selected' : ''}>${k.nama}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Nama Orang Tua / Wali *</label>
              <input class="form-control" name="namaOrangTua" value="${siswa ? siswa.namaOrangTua : ''}" required placeholder="Nama orang tua/wali">
            </div>
            <div class="form-group">
              <label>No. Kontak</label>
              <input class="form-control" name="kontakOrangTua" value="${siswa ? siswa.kontakOrangTua : ''}" placeholder="08xxxxxxxxxx">
            </div>
          </div>
          <div class="form-group">
            <label>Alamat</label>
            <input class="form-control" name="alamat" value="${siswa ? siswa.alamat || '' : ''}" placeholder="Alamat lengkap">
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-secondary" onclick="App.forceCloseModal()">Batal</button>
            <button type="submit" class="btn btn-primary">${siswa ? 'Simpan Perubahan' : 'Tambah Siswa'}</button>
          </div>
        </form>
      </div>
    `);
  },

  saveForm(event, id) {
    event.preventDefault();
    const form = event.target;
    const kelas = DataStore.getAll(DataStore.KEYS.KELAS);
    const kelasId = form.kelasId.value;
    const kelasObj = kelas.find(k => k.id === kelasId);

    const data = {
      nisn: form.nisn.value,
      nama: form.nama.value,
      tempatLahir: form.tempatLahir.value,
      tanggalLahir: form.tanggalLahir.value,
      jenisKelamin: form.jenisKelamin.value,
      kelasId: kelasId,
      kelasNama: kelasObj ? kelasObj.nama : '',
      namaOrangTua: form.namaOrangTua.value,
      kontakOrangTua: form.kontakOrangTua.value,
      alamat: form.alamat.value,
      status: 'aktif'
    };

    if (id) {
      DataStore.update(DataStore.KEYS.SISWA, id, data);
      App.toast('Data siswa berhasil diperbarui');
    } else {
      data.tahunMasuk = new Date().getFullYear();
      DataStore.add(DataStore.KEYS.SISWA, data);
      App.toast('Siswa baru berhasil ditambahkan');
    }

    App.forceCloseModal();
    this.render(document.getElementById('pageContent'));
  },

  viewDetail(id) {
    const s = DataStore.getById(DataStore.KEYS.SISWA, id);
    if (!s) return;

    App.openModal(`
      <div class="modal-header">
        <h2>Detail Siswa</h2>
        <button class="modal-close" onclick="App.forceCloseModal()">✕</button>
      </div>
      <div class="modal-body">
        <div style="display:flex;align-items:center;gap:16px;margin-bottom:24px;">
          <div style="width:56px;height:56px;border-radius:50%;background:linear-gradient(135deg,var(--accent-primary),var(--accent-secondary));display:flex;align-items:center;justify-content:center;font-size:1.5rem;color:#fff;font-weight:700;">
            ${s.nama.charAt(0)}
          </div>
          <div>
            <h3 style="font-size:1.1rem;">${s.nama}</h3>
            <p style="color:var(--text-muted);font-size:0.8rem;">NISN: ${s.nisn}</p>
          </div>
        </div>
        <div class="detail-grid" style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
          <div class="form-group"><label>Tempat, Tanggal Lahir</label><p style="color:var(--text-primary)">${s.tempatLahir}, ${App.formatDate(s.tanggalLahir)}</p></div>
          <div class="form-group"><label>Jenis Kelamin</label><p style="color:var(--text-primary)">${s.jenisKelamin}</p></div>
          <div class="form-group"><label>Kelas</label><p style="color:var(--text-primary)">${s.kelasNama}</p></div>
          <div class="form-group"><label>Tahun Masuk</label><p style="color:var(--text-primary)">${s.tahunMasuk || '-'}</p></div>
          <div class="form-group"><label>Nama Orang Tua</label><p style="color:var(--text-primary)">${s.namaOrangTua}</p></div>
          <div class="form-group"><label>Kontak</label><p style="color:var(--text-primary)">${s.kontakOrangTua}</p></div>
        </div>
        <div class="form-group"><label>Alamat</label><p style="color:var(--text-primary)">${s.alamat || '-'}</p></div>
        <div class="form-actions">
          <button class="btn btn-secondary" onclick="App.forceCloseModal()">Tutup</button>
          <button class="btn btn-primary" onclick="App.forceCloseModal();SiswaModule.openForm('${s.id}')">Edit Data</button>
        </div>
      </div>
    `);
  },

  confirmDelete(id) {
    const s = DataStore.getById(DataStore.KEYS.SISWA, id);
    if (!s) return;
    App.openModal(`
      <div class="modal-header">
        <h2>Konfirmasi Hapus</h2>
        <button class="modal-close" onclick="App.forceCloseModal()">✕</button>
      </div>
      <div class="modal-body" style="text-align:center;">
        <div style="font-size:3rem;margin-bottom:16px;">⚠️</div>
        <p style="margin-bottom:8px;">Apakah Anda yakin ingin menghapus siswa:</p>
        <p style="font-weight:700;font-size:1.1rem;color:var(--text-primary);margin-bottom:24px;">${s.nama}</p>
        <div class="form-actions" style="justify-content:center;">
          <button class="btn btn-secondary" onclick="App.forceCloseModal()">Batal</button>
          <button class="btn btn-danger" onclick="SiswaModule.deleteSiswa('${id}')">Ya, Hapus</button>
        </div>
      </div>
    `);
  },

  deleteSiswa(id) {
    DataStore.update(DataStore.KEYS.SISWA, id, { status: 'nonaktif' });
    App.forceCloseModal();
    App.toast('Siswa berhasil dihapus (diarsipkan)', 'warning');
    this.render(document.getElementById('pageContent'));
  }
};
