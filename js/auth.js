/* ============================================
   SIAKAD SD Lite — Authentication Module
   Simple client-side auth with role-based access
   ============================================ */

const AuthModule = {
  // Storage keys
  SESSION_KEY: 'siakad_session',
  USERS_KEY: 'siakad_users',

  // Role-based page access map
  ACCESS_MAP: {
    admin: ['dashboard', 'siswa', 'guru', 'kelas', 'presensi', 'nilai', 'keuangan'],
    guru: ['dashboard', 'presensi', 'nilai']
  },

  // Sidebar menu items per role
  MENU_MAP: {
    admin: ['dashboard', 'siswa', 'guru', 'kelas', 'presensi', 'nilai', 'keuangan'],
    guru: ['dashboard', 'presensi', 'nilai']
  },

  // ============================================
  // SHA-256 Hash (Web Crypto API)
  // ============================================
  async hashPassword(password) {
    const encoder = new TextEncoder();
    const data = encoder.encode(password + '_siakad_salt_2026');
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  },

  // ============================================
  // Initialize default users
  // ============================================
  async initDefaultUsers() {
    let users = this.getUsers();

    if (users.length === 0) {
      const adminHash = await this.hashPassword('admin123');
      const guruHash = await this.hashPassword('guru123');

      users = [
        {
          id: 'u_admin',
          username: 'admin',
          passwordHash: adminHash,
          nama: 'Administrator',
          namaLengkap: 'Admin Tata Usaha',
          role: 'admin',
          status: 'aktif',
          createdAt: new Date().toISOString()
        },
        {
          id: 'u_guru',
          username: 'guru',
          passwordHash: guruHash,
          nama: 'Guru',
          namaLengkap: 'Guru / Wali Kelas',
          role: 'guru',
          status: 'aktif',
          createdAt: new Date().toISOString()
        }
      ];

      localStorage.setItem(this.USERS_KEY, JSON.stringify(users));
    }

    return users;
  },

  // ============================================
  // User CRUD
  // ============================================
  getUsers() {
    const data = localStorage.getItem(this.USERS_KEY);
    return data ? JSON.parse(data) : [];
  },

  getUserByUsername(username) {
    return this.getUsers().find(u => u.username === username && u.status === 'aktif');
  },

  saveUsers(users) {
    localStorage.setItem(this.USERS_KEY, JSON.stringify(users));
  },

  // ============================================
  // Login / Logout / Session
  // ============================================
  async login(username, password) {
    const user = this.getUserByUsername(username);
    if (!user) {
      return { success: false, message: 'Username tidak ditemukan' };
    }

    const hash = await this.hashPassword(password);
    if (hash !== user.passwordHash) {
      return { success: false, message: 'Password salah' };
    }

    // Create session
    const session = {
      userId: user.id,
      username: user.username,
      nama: user.nama,
      namaLengkap: user.namaLengkap,
      role: user.role,
      loginAt: new Date().toISOString()
    };

    sessionStorage.setItem(this.SESSION_KEY, JSON.stringify(session));
    return { success: true, user: session };
  },

  logout() {
    sessionStorage.removeItem(this.SESSION_KEY);
  },

  isLoggedIn() {
    return sessionStorage.getItem(this.SESSION_KEY) !== null;
  },

  getCurrentUser() {
    const data = sessionStorage.getItem(this.SESSION_KEY);
    return data ? JSON.parse(data) : null;
  },

  // ============================================
  // Access Control
  // ============================================
  hasAccess(page) {
    const user = this.getCurrentUser();
    if (!user) return false;
    const allowed = this.ACCESS_MAP[user.role] || [];
    return allowed.includes(page);
  },

  getAccessiblePages() {
    const user = this.getCurrentUser();
    if (!user) return [];
    return this.MENU_MAP[user.role] || [];
  },

  // ============================================
  // Change Password
  // ============================================
  async changePassword(currentPassword, newPassword) {
    const session = this.getCurrentUser();
    if (!session) return { success: false, message: 'Sesi tidak valid' };

    const users = this.getUsers();
    const user = users.find(u => u.id === session.userId);
    if (!user) return { success: false, message: 'User tidak ditemukan' };

    // Verify current password
    const currentHash = await this.hashPassword(currentPassword);
    if (currentHash !== user.passwordHash) {
      return { success: false, message: 'Password saat ini salah' };
    }

    // Validate new password
    if (newPassword.length < 6) {
      return { success: false, message: 'Password baru minimal 6 karakter' };
    }

    // Update password
    user.passwordHash = await this.hashPassword(newPassword);
    this.saveUsers(users);

    return { success: true, message: 'Password berhasil diubah' };
  },

  // ============================================
  // Render Login Screen
  // ============================================
  renderLoginScreen() {
    const appLayout = document.querySelector('.app-layout');
    if (appLayout) appLayout.style.display = 'none';

    // Remove loading overlay if present
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) overlay.remove();

    let loginScreen = document.getElementById('loginScreen');
    if (!loginScreen) {
      loginScreen = document.createElement('div');
      loginScreen.id = 'loginScreen';
      document.body.appendChild(loginScreen);
    }

    loginScreen.style.display = 'flex';
    loginScreen.innerHTML = `
      <div class="login-container">
        <div class="login-card">
          <div class="login-header">
            <div class="login-logo">🎓</div>
            <h1 class="login-title">SIAKAD SD Lite</h1>
            <p class="login-subtitle">Sistem Informasi Akademik Sekolah Dasar</p>
          </div>

          <form class="login-form" onsubmit="AuthModule.handleLogin(event)">
            <div id="loginError" class="login-error" style="display:none;"></div>

            <div class="login-field">
              <label for="loginUsername">Username</label>
              <div class="login-input-wrapper">
                <span class="login-input-icon">👤</span>
                <input 
                  type="text" 
                  id="loginUsername" 
                  name="username"
                  placeholder="Masukkan username" 
                  required 
                  autocomplete="username"
                  autofocus
                >
              </div>
            </div>

            <div class="login-field">
              <label for="loginPassword">Password</label>
              <div class="login-input-wrapper">
                <span class="login-input-icon">🔒</span>
                <input 
                  type="password" 
                  id="loginPassword" 
                  name="password"
                  placeholder="Masukkan password" 
                  required 
                  autocomplete="current-password"
                >
                <button type="button" class="login-toggle-pw" onclick="AuthModule.togglePasswordVisibility()" tabindex="-1">
                  <span id="togglePwIcon">👁️</span>
                </button>
              </div>
            </div>

            <button type="submit" class="login-btn" id="loginBtn">
              <span id="loginBtnText">Masuk</span>
              <span id="loginBtnSpinner" class="login-spinner" style="display:none;"></span>
            </button>
          </form>

          <div class="login-footer">
            <p>© 2026 SIAKAD SD Lite — Manajemen Sekolah</p>
          </div>
        </div>

        <div class="login-bg-decoration">
          <div class="login-bg-circle circle-1"></div>
          <div class="login-bg-circle circle-2"></div>
          <div class="login-bg-circle circle-3"></div>
        </div>
      </div>
    `;

    // Focus username input
    setTimeout(() => {
      const usernameInput = document.getElementById('loginUsername');
      if (usernameInput) usernameInput.focus();
    }, 100);
  },

  // ============================================
  // Handle Login Form Submit
  // ============================================
  async handleLogin(event) {
    event.preventDefault();

    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    const errorEl = document.getElementById('loginError');
    const btnText = document.getElementById('loginBtnText');
    const btnSpinner = document.getElementById('loginBtnSpinner');
    const loginBtn = document.getElementById('loginBtn');

    // Show loading state
    loginBtn.disabled = true;
    btnText.textContent = 'Memproses...';
    btnSpinner.style.display = 'inline-block';
    errorEl.style.display = 'none';

    // Small delay for UX feedback
    await new Promise(r => setTimeout(r, 500));

    const result = await this.login(username, password);

    if (result.success) {
      // Success animation
      const loginCard = document.querySelector('.login-card');
      if (loginCard) {
        loginCard.style.transform = 'scale(0.95)';
        loginCard.style.opacity = '0';
      }

      setTimeout(() => {
        this.hideLoginScreen();
        App.onLoginSuccess();
      }, 300);
    } else {
      // Show error
      errorEl.textContent = result.message;
      errorEl.style.display = 'flex';

      // Shake animation
      const loginCard = document.querySelector('.login-card');
      if (loginCard) {
        loginCard.classList.add('login-shake');
        setTimeout(() => loginCard.classList.remove('login-shake'), 600);
      }

      // Reset button
      loginBtn.disabled = false;
      btnText.textContent = 'Masuk';
      btnSpinner.style.display = 'none';

      // Focus password field
      document.getElementById('loginPassword').value = '';
      document.getElementById('loginPassword').focus();
    }
  },

  hideLoginScreen() {
    const loginScreen = document.getElementById('loginScreen');
    if (loginScreen) loginScreen.style.display = 'none';

    const appLayout = document.querySelector('.app-layout');
    if (appLayout) appLayout.style.display = 'flex';
  },

  // ============================================
  // Toggle Password Visibility
  // ============================================
  togglePasswordVisibility() {
    const input = document.getElementById('loginPassword');
    const icon = document.getElementById('togglePwIcon');
    if (input.type === 'password') {
      input.type = 'text';
      icon.textContent = '🙈';
    } else {
      input.type = 'password';
      icon.textContent = '👁️';
    }
  },

  // ============================================
  // Change Password Modal
  // ============================================
  openChangePasswordModal() {
    App.openModal(`
      <div class="modal-header">
        <h2>🔐 Ubah Password</h2>
        <button class="modal-close" onclick="App.forceCloseModal()">✕</button>
      </div>
      <div class="modal-body">
        <form onsubmit="AuthModule.handleChangePassword(event)">
          <div class="form-group">
            <label>Password Saat Ini *</label>
            <input class="form-control" name="currentPassword" type="password" required placeholder="Masukkan password saat ini">
          </div>
          <div class="form-group">
            <label>Password Baru *</label>
            <input class="form-control" name="newPassword" type="password" required placeholder="Minimal 6 karakter" minlength="6">
          </div>
          <div class="form-group">
            <label>Konfirmasi Password Baru *</label>
            <input class="form-control" name="confirmPassword" type="password" required placeholder="Ulangi password baru" minlength="6">
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-secondary" onclick="App.forceCloseModal()">Batal</button>
            <button type="submit" class="btn btn-primary">💾 Simpan</button>
          </div>
        </form>
      </div>
    `);
  },

  async handleChangePassword(event) {
    event.preventDefault();
    const form = event.target;
    const currentPassword = form.currentPassword.value;
    const newPassword = form.newPassword.value;
    const confirmPassword = form.confirmPassword.value;

    if (newPassword !== confirmPassword) {
      App.toast('Password baru dan konfirmasi tidak cocok', 'error');
      return;
    }

    const result = await this.changePassword(currentPassword, newPassword);

    if (result.success) {
      App.forceCloseModal();
      App.toast(result.message);
    } else {
      App.toast(result.message, 'error');
    }
  }
};
