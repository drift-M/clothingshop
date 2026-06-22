/* ===== auth.js — 用户注册与登录 ===== */

const Auth = {
  // 初始化
  init() {
    document.getElementById('login-form').addEventListener('submit', (e) => this.handleLogin(e));
    document.getElementById('register-form').addEventListener('submit', (e) => this.handleRegister(e));
  },

  // 处理登录
  async handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;
    const errorEl = document.getElementById('login-error');

    errorEl.textContent = '';

    if (!username || !password) {
      errorEl.textContent = '请输入用户名和密码';
      return;
    }

    const passwordHash = await Utils.hashPassword(password);
    const user = Store.findUserByUsername(username);

    if (!user || user.passwordHash !== passwordHash) {
      errorEl.textContent = '用户名或密码错误';
      return;
    }

    // 登录成功
    Store.setSession(user.id, user.username);
    Utils.showToast('登录成功');
    App.onLogin();
  },

  // 处理注册
  async handleRegister(e) {
    e.preventDefault();
    const username = document.getElementById('reg-username').value.trim();
    const password = document.getElementById('reg-password').value;
    const password2 = document.getElementById('reg-password2').value;
    const errorEl = document.getElementById('register-error');

    errorEl.textContent = '';

    if (username.length < 3) {
      errorEl.textContent = '用户名至少3个字符';
      return;
    }
    if (password.length < 6) {
      errorEl.textContent = '密码至少6个字符';
      return;
    }
    if (password !== password2) {
      errorEl.textContent = '两次密码输入不一致';
      return;
    }

    // 检查用户名是否已存在
    if (Store.findUserByUsername(username)) {
      errorEl.textContent = '用户名已被注册';
      return;
    }

    const passwordHash = await Utils.hashPassword(password);
    Store.addUser(username, passwordHash);
    Utils.showToast('注册成功，请登录');

    // 跳转到登录页
    window.location.hash = '#/login';
    document.getElementById('register-form').reset();
  },

  // 登出
  logout() {
    Store.clearSession();
    App.onLogout();
    Utils.showToast('已退出登录');
  },

  // 检查是否已登录
  isLoggedIn() {
    const session = Store.getSession();
    if (!session) return false;
    const user = Store.findUserByUsername(session.username);
    return !!user;
  },

  // 获取当前用户名
  getCurrentUsername() {
    const session = Store.getSession();
    return session ? session.username : '';
  }
};
