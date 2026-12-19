// js/auth.js
// Đăng nhập thật qua backend, khôi phục phiên khi tải lại trang, phân quyền giao diện theo vai trò.
// Lưu ý: ẩn/hiện giao diện chỉ để tiện dùng. Bảo mật thật nằm ở backend (auth_check.php).
(function () {
  'use strict';

  const ALL_ADMIN = ['dashboard', 'orders', 'custom', 'products', 'inventory', 'tasks', 'reports', 'accounts'];

  // Trang mỗi vai trò được vào
  const ROLE_PAGES = {
    Admin:     ALL_ADMIN.concat(['tracking', 'account']),
    NhanVien:  ALL_ADMIN.filter(p => p !== 'reports').concat(['tracking', 'account']),
    ThoLam:    ['tasks', 'account'],
    KhachHang: ['products', 'custom', 'tracking', 'account'],
  };
  // Trang mở ra ngay sau khi đăng nhập
  const ROLE_HOME = { Admin: 'dashboard', NhanVien: 'dashboard', ThoLam: 'tasks', KhachHang: 'products' };
  const ROLE_LABEL = { Admin: 'Quản trị', NhanVien: 'Nhân viên', ThoLam: 'Thợ làm', KhachHang: 'Khách hàng' };

  window.currentUser = null;

  // ---------- Gọi API backend (dùng chung cho các module sau) ----------
  async function api(path, method = 'GET', body = null) {
    const opt = { method, headers: {} };
    if (body) {
      opt.headers['Content-Type'] = 'application/json';
      opt.body = JSON.stringify(body);
    }
    const res = await fetch('backend/' + path, opt);
    if (res.status === 401 && window.currentUser && path !== 'auth/login.php') {
      sessionExpired();
    }
    try {
      return await res.json();
    } catch (e) {
      return { success: false, data: null, message: 'Phản hồi không hợp lệ từ máy chủ' };
    }
  }
  window.api = api;

  // ---------- Phân quyền giao diện ----------
  function canAccess(id) {
    if (id === 'login') return true;
    const u = window.currentUser;
    return !!u && (ROLE_PAGES[u.vaiTro] || []).includes(id);
  }

  // Bọc hàm go() của index.js: trang không có quyền thì chuyển về trang chính của vai trò
  const originalGo = window.go;
  window.go = function (id) {
    if (!canAccess(id)) {
      const u = window.currentUser;
      id = u ? (ROLE_HOME[u.vaiTro] || 'login') : 'login';
    }
    if (typeof originalGo === 'function') originalGo(id);
  };

  function applyRoleUI() {
    document.querySelectorAll('.nav-item[data-go]').forEach(btn => {
      btn.style.display = canAccess(btn.dataset.go) ? '' : 'none';
    });
    document.querySelectorAll('.site-nav [data-go]').forEach(link => {
      link.style.display = canAccess(link.dataset.go) ? '' : 'none';
    });
    const foot = document.querySelector('.sidebar-foot span');
    const u = window.currentUser;
    const brandRole = document.getElementById('brandRole');
    if (brandRole) brandRole.textContent = u ? (ROLE_LABEL[u.vaiTro] || u.vaiTro) : 'CỬA HÀNG';
    const accountName = document.getElementById('accountName');
    const accountUsername = document.getElementById('accountUsername');
    const accountRole = document.getElementById('accountRole');
    if (accountName) accountName.textContent = u ? (u.hoTen || 'Chưa cập nhật') : '—';
    if (accountUsername) accountUsername.textContent = u ? u.tenDangNhap : '—';
    if (accountRole) accountRole.textContent = u ? (ROLE_LABEL[u.vaiTro] || u.vaiTro) : '—';
    if (foot) {
      foot.textContent = u
        ? (u.hoTen || u.tenDangNhap) + ' · ' + (ROLE_LABEL[u.vaiTro] || u.vaiTro)
        : 'Cửa hàng vui vẻ';
    }
  }

  function setLoginError(msg) {
    const el = document.getElementById('loginError');
    if (el) el.textContent = msg || '';
  }

  function setRegisterError(msg) {
    const el = document.getElementById('registerError');
    if (el) el.textContent = msg || '';
  }

  function onLoggedIn(user) {
    window.currentUser = user;
    applyRoleUI();
    window.dispatchEvent(new CustomEvent('auth:changed', { detail: user }));
    setLoginError('');
    const target = user.vaiTro === 'KhachHang' ? 'customer.html' : 'admin.html';
    const current = location.pathname.split('/').pop();
    if (!current || current === 'index.html' || current !== target) {
      location.href = target;
      return;
    }
    window.go(ROLE_HOME[user.vaiTro] || 'login');
  }

  function sessionExpired() {
    window.currentUser = null;
    applyRoleUI();
    window.dispatchEvent(new CustomEvent('auth:changed', { detail: null }));
    const current = location.pathname.split('/').pop();
    if (current === 'admin.html' || current === 'customer.html') location.href = 'index.html';
    else {
      window.go('login');
      setLoginError('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại');
    }
  }

  // ---------- Đăng nhập / đăng xuất ----------
  async function handleLogin(e) {
    e.preventDefault(); // phải gọi trước mọi await
    const form = e.target;
    const btn = form.querySelector('button[type="submit"]');
    const tenDangNhap = document.getElementById('user').value.trim();
    const matKhau = document.getElementById('pass').value;

    setLoginError('');
    if (!tenDangNhap || !matKhau) {
      setLoginError('Vui lòng nhập tên đăng nhập và mật khẩu');
      return;
    }

    btn.disabled = true;
    try {
      const res = await api('auth/login.php', 'POST', { tenDangNhap, matKhau });
      if (!res.success) {
        setLoginError(res.message || 'Đăng nhập thất bại');
        return;
      }
      form.reset();
      onLoggedIn(res.data);
    } catch (err) {
      setLoginError('Không kết nối được máy chủ');
    } finally {
      btn.disabled = false;
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    const form = e.target;
    const button = form.querySelector('button[type="submit"]');
    const password = document.getElementById('registerPassword').value;
    const confirmation = document.getElementById('registerPasswordConfirm').value;
    setRegisterError('');
    if (password !== confirmation) {
      setRegisterError('Mật khẩu nhập lại chưa khớp');
      return;
    }
    const payload = Object.fromEntries(new FormData(form).entries());
    delete payload.confirmPassword;
    button.disabled = true;
    try {
      const response = await api('auth/register.php', 'POST', payload);
      if (!response.success) {
        setRegisterError(response.message || 'Đăng ký thất bại');
        return;
      }
      form.reset();
      onLoggedIn(response.data);
    } catch (error) {
      setRegisterError('Không kết nối được máy chủ');
    } finally {
      button.disabled = false;
    }
  }

  async function handleLogout() {
    try {
      await api('auth/logout.php', 'POST');
    } catch (err) {
      /* dù lỗi mạng vẫn đưa người dùng về trang đăng nhập */
    }
    window.currentUser = null;
    applyRoleUI();
    window.dispatchEvent(new CustomEvent('auth:changed', { detail: null }));
    location.href = 'index.html';
  }

  window.handleLogin = handleLogin;
  window.handleRegister = handleRegister;
  window.handleLogout = handleLogout;

  document.getElementById('showRegisterBtn')?.addEventListener('click', () => {
    document.getElementById('loginForm').hidden = true;
    document.getElementById('showRegisterBtn').hidden = true;
    document.getElementById('registerForm').hidden = false;
    setLoginError('');
  });
  document.getElementById('showLoginBtn')?.addEventListener('click', () => {
    document.getElementById('registerForm').hidden = true;
    document.getElementById('loginForm').hidden = false;
    document.getElementById('showRegisterBtn').hidden = false;
    setRegisterError('');
  });

  // ---------- Khôi phục phiên khi tải lại trang ----------
  applyRoleUI();
  api('auth/me.php')
    .then(res => {
      if (res.success) onLoggedIn(res.data);
      else if (['admin.html', 'customer.html'].includes(location.pathname.split('/').pop())) location.href = 'index.html';
    })
    .catch(() => {
      const current = location.pathname.split('/').pop();
      if (current === 'admin.html' || current === 'customer.html') location.href = 'index.html';
    });
})();
