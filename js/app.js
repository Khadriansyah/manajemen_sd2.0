/* ============================================
   SIAKAD SD Lite — App Router & Core Logic
   ============================================ */

const App = {
  currentPage: 'dashboard',

  async init() {
    // Initialize default users first
    await AuthModule.initDefaultUsers();

    // Check if user is logged in
    if (!AuthModule.isLoggedIn()) {
      // Remove loading overlay
      const overlay = document.getElementById('loadingOverlay');
      if (overlay) overlay.remove();

      // Show login screen
      AuthModule.renderLoginScreen();
      return;
    }

    // User is logged in — proceed with app initialization
    await this.initApp();
  },

  async initApp() {
    // Set current date in header
    this.updateDate();

    // Update header user info
    this.updateUserInfo();

    // Update sidebar visibility based on role
    this.updateSidebarAccess();

    // Initialize data layer (Supabase or localStorage fallback)
    try {
      const loadingText = document.getElementById('loadingText');
      if (loadingText) loadingText.textContent = 'Menghubungkan ke Supabase...';

      const connected = await DataStore.init();

      // Update connection status indicator
      this.updateDbStatus(connected);

      if (loadingText) loadingText.textContent = 'Memuat halaman...';
    } catch (err) {
      console.error('Init error:', err);
      this.updateDbStatus(false);
    }

    // Hide loading overlay
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
      overlay.style.opacity = '0';
      setTimeout(() => overlay.remove(), 500);
    }

    // Handle hash-based routing
    window.addEventListener('hashchange', () => this.handleRoute());
    
    // Initial route
    this.handleRoute();

    // Close dropdown on outside click
    document.addEventListener('click', (e) => {
      const dropdown = document.getElementById('userDropdown');
      const headerUser = document.getElementById('headerUser');
      if (dropdown && headerUser && !headerUser.contains(e.target)) {
        dropdown.classList.remove('active');
      }
    });
  },

  // Called after successful login from AuthModule
  async onLoginSuccess() {
    // Show app layout
    const appLayout = document.querySelector('.app-layout');
    if (appLayout) appLayout.style.display = 'flex';

    await this.initApp();
  },

  updateDbStatus(connected) {
    const dot = document.getElementById('dbStatusDot');
    const text = document.getElementById('dbStatusText');
    if (dot && text) {
      if (connected) {
        dot.style.background = '#00d4aa';
        text.style.color = '#00d4aa';
        text.textContent = 'Supabase ✓';
      } else {
        dot.style.background = '#fdcb6e';
        text.style.color = '#fdcb6e';
        text.textContent = 'Offline (Local)';
      }
    }
  },

  // ---- User Info & Sidebar Access ----
  updateUserInfo() {
    const user = AuthModule.getCurrentUser();
    if (!user) return;

    const initials = user.nama.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
    const roleName = user.role === 'admin' ? 'Administrator' : 'Guru / Wali Kelas';

    // Update header
    const avatar = document.getElementById('userAvatar');
    const name = document.getElementById('userName');
    const role = document.getElementById('userRole');
    const dropdownName = document.getElementById('dropdownName');
    const dropdownRole = document.getElementById('dropdownRole');

    if (avatar) avatar.textContent = initials;
    if (name) name.textContent = user.namaLengkap || user.nama;
    if (role) role.textContent = roleName;
    if (dropdownName) dropdownName.textContent = user.namaLengkap || user.nama;
    if (dropdownRole) dropdownRole.textContent = roleName;
  },

  updateSidebarAccess() {
    const accessiblePages = AuthModule.getAccessiblePages();
    
    document.querySelectorAll('.nav-item[data-page]').forEach(item => {
      const page = item.dataset.page;
      if (accessiblePages.includes(page)) {
        item.style.display = '';
        item.style.opacity = '';
        item.style.pointerEvents = '';
      } else {
        item.style.display = 'none';
      }
    });
  },

  // ---- User Dropdown ----
  toggleUserDropdown(event) {
    event.stopPropagation();
    const dropdown = document.getElementById('userDropdown');
    if (dropdown) {
      dropdown.classList.toggle('active');
    }
  },

  // ---- Logout ----
  handleLogout() {
    // Close dropdown
    const dropdown = document.getElementById('userDropdown');
    if (dropdown) dropdown.classList.remove('active');

    AuthModule.logout();

    // Hide app, show login
    const appLayout = document.querySelector('.app-layout');
    if (appLayout) appLayout.style.display = 'none';

    AuthModule.renderLoginScreen();

    // Clear hash
    window.location.hash = '';
  },

  handleRoute() {
    const hash = window.location.hash.slice(1) || 'dashboard';
    this.navigate(hash, false);
  },

  navigate(page, updateHash = true) {
    // Auth check
    if (!AuthModule.isLoggedIn()) {
      AuthModule.renderLoginScreen();
      return;
    }

    // Access check
    if (!AuthModule.hasAccess(page)) {
      this.toast('Anda tidak memiliki akses ke halaman ini', 'warning');
      page = 'dashboard';
    }

    this.currentPage = page;
    
    if (updateHash) {
      window.location.hash = page;
    }

    // Update sidebar active state
    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.toggle('active', item.dataset.page === page);
    });

    // Render page
    const content = document.getElementById('pageContent');
    content.style.opacity = '0';
    content.style.transform = 'translateY(10px)';
    
    setTimeout(() => {
      this.renderPage(page);
      content.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
      content.style.opacity = '1';
      content.style.transform = 'translateY(0)';
    }, 150);

    // Close mobile sidebar
    this.closeSidebar();
  },

  renderPage(page) {
    const content = document.getElementById('pageContent');
    switch (page) {
      case 'dashboard':
        DashboardModule.render(content);
        break;
      case 'siswa':
        SiswaModule.render(content);
        break;
      case 'guru':
        GuruModule.render(content);
        break;
      case 'kelas':
        KelasModule.render(content);
        break;
      case 'presensi':
        PresensiModule.render(content);
        break;
      case 'nilai':
        NilaiModule.render(content);
        break;
      case 'keuangan':
        KeuanganModule.render(content);
        break;
      default:
        content.innerHTML = `<div class="empty-state"><div class="empty-icon">🔍</div><h3>Halaman tidak ditemukan</h3></div>`;
    }
  },

  // ---- Sidebar ----
  toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('open');
    document.getElementById('sidebarOverlay').classList.toggle('active');
  },

  closeSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebarOverlay').classList.remove('active');
  },

  // ---- Modal ----
  openModal(html) {
    document.getElementById('modalContent').innerHTML = html;
    document.getElementById('modalOverlay').classList.add('active');
    document.body.style.overflow = 'hidden';
  },

  closeModal(event) {
    if (event && event.target !== event.currentTarget) return;
    document.getElementById('modalOverlay').classList.remove('active');
    document.body.style.overflow = '';
  },

  forceCloseModal() {
    document.getElementById('modalOverlay').classList.remove('active');
    document.body.style.overflow = '';
  },

  // ---- Toast ----
  toast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    const icons = { success: '✅', error: '❌', warning: '⚠️' };
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <span class="toast-icon">${icons[type] || '✅'}</span>
      <span>${message}</span>
    `;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  },

  // ---- Date ----
  updateDate() {
    const now = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const dateStr = now.toLocaleDateString('id-ID', options);
    document.getElementById('headerDate').textContent = dateStr;
  },

  // ---- Global Search ----
  globalSearch(query) {
    if (!query || query.length < 2) return;
    // Navigate to siswa page and search
    if (this.currentPage !== 'siswa') {
      this.navigate('siswa');
    }
    setTimeout(() => {
      const searchInput = document.getElementById('siswaSearchInput');
      if (searchInput) {
        searchInput.value = query;
        SiswaModule.filterData();
      }
    }, 200);
  },

  // ---- Utility ----
  formatCurrency(num) {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);
  },

  formatDate(dateStr) {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  },

  formatDateLong(dateStr) {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    return date.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }
};

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => App.init());
