/* ===== app.js — SPA 路由与主控制器 ===== */

const App = {
  currentPage: '',

  init() {
    // 初始化各模块
    Auth.init();
    Inventory.init();
    ItemForm.init();
    Sales.init();
    Accounting.init();
    Modify.init();

    // 登出按钮
    document.getElementById('btn-logout').addEventListener('click', () => Auth.logout());

    // 路由监听
    window.addEventListener('hashchange', () => this.route());

    // 初次路由
    this.route();
  },

  route() {
    const hash = window.location.hash || '#/login';
    const path = hash.replace('#/', '');
    const [route, queryString] = path.split('?');
    const params = this.parseQuery(queryString);

    // 认证检查
    const loggedIn = Auth.isLoggedIn();

    if (loggedIn) {
      // 已登录，隐藏认证页面，显示应用主体
      document.querySelectorAll('.auth-page').forEach(p => p.style.display = 'none');
      document.getElementById('app-shell').style.display = 'flex';
      document.getElementById('nav-username').textContent = '👤 ' + Auth.getCurrentUsername();

      // 如果访问的是登录/注册页面，重定向到仪表盘
      if (route === 'login' || route === 'register') {
        window.location.hash = '#/dashboard';
        return;
      }
    } else {
      // 未登录，只显示认证页面
      document.querySelectorAll('.auth-page').forEach(p => p.style.display = 'none');
      document.getElementById('app-shell').style.display = 'none';

      if (route === 'register') {
        document.getElementById('page-register').style.display = 'flex';
      } else {
        document.getElementById('page-login').style.display = 'flex';
        if (route !== 'login') {
          window.location.hash = '#/login';
          return;
        }
      }
      return;
    }

    // 页面路由
    const validRoutes = ['dashboard', 'inventory', 'item-form', 'sales', 'accounting', 'modify'];
    const page = validRoutes.includes(route) ? route : 'dashboard';

    // 隐藏所有页面
    document.querySelectorAll('.page-section').forEach(s => s.classList.remove('active'));

    // 显示目标页面
    const pageEl = document.getElementById(`page-${page}`);
    if (pageEl) {
      pageEl.classList.add('active');
    }

    // 更新导航栏高亮
    document.querySelectorAll('.nav-link').forEach(link => {
      const linkRoute = link.getAttribute('data-route');
      link.classList.toggle('active', linkRoute === page);
    });

    // 调用页面渲染
    this.currentPage = page;
    switch (page) {
      case 'dashboard':
        Dashboard.render();
        break;
      case 'inventory':
        Inventory.render();
        break;
      case 'item-form':
        ItemForm.render(params);
        break;
      case 'sales':
        Sales.render();
        break;
      case 'accounting':
        Accounting.render();
        break;
      case 'modify':
        Modify.render();
        break;
    }
  },

  parseQuery(queryString) {
    if (!queryString) return {};
    const params = {};
    queryString.split('&').forEach(pair => {
      const [key, value] = pair.split('=');
      params[decodeURIComponent(key)] = decodeURIComponent(value || '');
    });
    return params;
  },

  onLogin() {
    window.location.hash = '#/dashboard';
  },

  onLogout() {
    window.location.hash = '#/login';
  }
};

// 启动应用
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
