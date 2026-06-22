/* ===== store.js — localStorage 数据操作层 ===== */

const Store = {
  // ===== 基础读写 =====
  _get(key) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      console.error('Store._get error:', key, e);
      return null;
    }
  },

  _set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      if (e.name === 'QuotaExceededError' || e.code === 22) {
        Utils.showToast('存储空间不足，请删除部分数据后重试', 'error');
      }
      console.error('Store._set error:', key, e);
      return false;
    }
  },

  _remove(key) {
    localStorage.removeItem(key);
  },

  // ===== 当前用户 =====
  _userId() {
    const session = this._get('glm_session');
    return session ? session.userId : null;
  },

  _userKey(prefix) {
    const uid = this._userId();
    return uid ? `${prefix}_${uid}` : null;
  },

  // ===== 用户管理 =====
  getUsers() {
    return this._get('glm_users') || { users: [] };
  },

  _saveUsers(data) {
    return this._set('glm_users', data);
  },

  findUserByUsername(username) {
    const { users } = this.getUsers();
    return users.find(u => u.username === username) || null;
  },

  addUser(username, passwordHash) {
    const data = this.getUsers();
    const user = {
      id: Utils.generateId('u'),
      username,
      passwordHash,
      createTime: Date.now()
    };
    data.users.push(user);
    this._saveUsers(data);
    return user;
  },

  // ===== 会话管理 =====
  getSession() {
    return this._get('glm_session');
  },

  setSession(userId, username) {
    return this._set('glm_session', { userId, username, loginTime: Date.now() });
  },

  clearSession() {
    this._remove('glm_session');
  },

  // ===== 服装款式 CRUD =====
  getItems() {
    const key = this._userKey('glm_items');
    if (!key) return [];
    const data = this._get(key);
    return data ? data.items : [];
  },

  _saveItems(items) {
    const key = this._userKey('glm_items');
    if (!key) return false;
    return this._set(key, { items });
  },

  getItemById(id) {
    return this.getItems().find(i => i.id === id) || null;
  },

  addItem(itemData) {
    const items = this.getItems();
    const item = {
      id: Utils.generateId('i'),
      code: itemData.code || this.generateCode(),
      name: itemData.name,
      imageBase64: itemData.imageBase64 || '',
      costPrice: Number(itemData.costPrice),
      salePrice: Number(itemData.salePrice),
      sizes: { ...itemData.sizes },
      initialSizes: { ...itemData.sizes },
      createTime: Date.now(),
      updateTime: Date.now()
    };
    items.push(item);
    this._saveItems(items);
    return item;
  },

  updateItem(id, updates) {
    const items = this.getItems();
    const idx = items.findIndex(i => i.id === id);
    if (idx === -1) return null;
    Object.assign(items[idx], updates, { updateTime: Date.now() });
    this._saveItems(items);
    return items[idx];
  },

  deleteItem(id) {
    let items = this.getItems();
    items = items.filter(i => i.id !== id);
    this._saveItems(items);
  },

  searchItems(keyword) {
    if (!keyword) return this.getItems();
    const kw = keyword.toLowerCase();
    return this.getItems().filter(i =>
      i.code.toLowerCase().includes(kw) ||
      i.name.toLowerCase().includes(kw)
    );
  },

  generateCode() {
    const key = this._userKey('glm_nextCode');
    let next = 1;
    if (key) {
      next = this._get(key) || 1;
    }
    const code = 'A' + String(next).padStart(3, '0');
    if (key) {
      this._set(key, next + 1);
    }
    return code;
  },

  // ===== 销售记录 CRUD =====
  getSales() {
    const key = this._userKey('glm_sales');
    if (!key) return [];
    const data = this._get(key);
    return data ? data.sales : [];
  },

  _saveSales(sales) {
    const key = this._userKey('glm_sales');
    if (!key) return false;
    return this._set(key, { sales });
  },

  addSale(saleData) {
    const items = this.getItems();
    const item = items.find(i => i.id === saleData.itemId);
    if (!item) return null;

    const size = saleData.size;
    const qty = Number(saleData.quantity);
    if (item.sizes[size] < qty) return null;

    // 扣减库存
    item.sizes[size] -= qty;
    this._saveItems(items);

    // 创建销售记录
    const sale = {
      id: Utils.generateId('s'),
      date: saleData.date || Utils.today(),
      itemId: item.id,
      itemCode: item.code,
      itemName: item.name,
      size,
      quantity: qty,
      costPrice: item.costPrice,
      salePrice: item.salePrice,
      totalSaleAmount: item.salePrice * qty,
      totalCostAmount: item.costPrice * qty,
      netIncome: (item.salePrice - item.costPrice) * qty,
      createTime: Date.now()
    };

    const allSales = this.getSales();
    allSales.push(sale);
    this._saveSales(allSales);
    return sale;
  },

  deleteSale(saleId) {
    const allSales = this.getSales();
    const sale = allSales.find(s => s.id === saleId);
    if (!sale) return false;

    // 恢复库存
    const items = this.getItems();
    const item = items.find(i => i.id === sale.itemId);
    if (item) {
      item.sizes[sale.size] = (item.sizes[sale.size] || 0) + sale.quantity;
      this._saveItems(items);
    }

    // 删除记录
    const filtered = allSales.filter(s => s.id !== saleId);
    this._saveSales(filtered);
    return true;
  },

  getSalesByDate(date) {
    return this.getSales().filter(s => s.date === date);
  },

  getSalesByMonth(yearMonth) {
    return this.getSales().filter(s => s.date.startsWith(yearMonth));
  },

  // ===== 库存调整 =====
  getAdjustments() {
    const key = this._userKey('glm_adjustments');
    if (!key) return [];
    return this._get(key) || [];
  },

  _saveAdjustments(adjustments) {
    const key = this._userKey('glm_adjustments');
    if (!key) return false;
    return this._set(key, adjustments);
  },

  addAdjustment(data) {
    // 先更新库存
    const items = this.getItems();
    const item = items.find(i => i.id === data.itemId);
    if (!item) return null;

    const oldVal = item.sizes[data.size] || 0;
    item.sizes[data.size] = Math.max(0, oldVal + data.delta);
    this._saveItems(items);

    // 记录调整日志
    const adjustments = this.getAdjustments();
    const adjustment = {
      id: Utils.generateId('adj'),
      itemId: item.id,
      itemCode: item.code,
      itemName: item.name,
      size: data.size,
      delta: data.delta,
      oldValue: oldVal,
      newValue: item.sizes[data.size],
      reason: data.reason || '',
      timestamp: Date.now()
    };
    adjustments.unshift(adjustment);
    this._saveAdjustments(adjustments);
    return adjustment;
  },

  // ===== 统计函数 =====
  getTodayStats() {
    const today = Utils.today();
    const sales = this.getSalesByDate(today);
    return this._calcStats(sales);
  },

  getMonthStats(yearMonth) {
    const sales = this.getSalesByMonth(yearMonth);
    return this._calcStats(sales);
  },

  _calcStats(sales) {
    let revenue = 0, cost = 0, netIncome = 0, count = 0;
    sales.forEach(s => {
      revenue += s.totalSaleAmount;
      cost += s.totalCostAmount;
      netIncome += s.netIncome;
      count += s.quantity;
    });
    return { revenue, cost, netIncome, count };
  },

  getRecentDailyRevenue(days = 7) {
    const result = [];
    const today = new Date();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = Utils.formatDate(d);
      const sales = this.getSalesByDate(dateStr);
      const stats = this._calcStats(sales);
      result.push({
        date: dateStr,
        label: `${d.getMonth() + 1}/${d.getDate()}`,
        ...stats
      });
    }
    return result;
  },

  getMonthDailySummary(yearMonth) {
    const [year, month] = yearMonth.split('-').map(Number);
    const daysInMonth = new Date(year, month, 0).getDate();
    const result = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const sales = this.getSalesByDate(dateStr);
      const stats = this._calcStats(sales);
      result.push({
        date: dateStr,
        label: `${d}日`,
        ...stats
      });
    }
    return result;
  },

  getHotItems(yearMonth, limit = 10) {
    const sales = this.getSalesByMonth(yearMonth);
    const itemMap = {};
    sales.forEach(s => {
      if (!itemMap[s.itemId]) {
        itemMap[s.itemId] = { itemId: s.itemId, code: s.itemCode, name: s.itemName, quantity: 0, revenue: 0 };
      }
      itemMap[s.itemId].quantity += s.quantity;
      itemMap[s.itemId].revenue += s.totalSaleAmount;
    });
    return Object.values(itemMap)
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, limit);
  },

  getSizeDistribution(yearMonth) {
    const sales = this.getSalesByMonth(yearMonth);
    const dist = {};
    Utils.SIZES.forEach(s => dist[s] = 0);
    sales.forEach(s => {
      if (dist[s.size] !== undefined) {
        dist[s.size] += s.quantity;
      }
    });
    return dist;
  },

  getTotalStock() {
    const items = this.getItems();
    return items.reduce((sum, item) => sum + Utils.totalStock(item.sizes), 0);
  }
};
