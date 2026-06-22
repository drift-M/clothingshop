/* ===== sales.js — 每日记账页面 ===== */

const Sales = {
  currentDate: '',

  init() {
    document.getElementById('btn-add-sale').addEventListener('click', () => this.openSaleModal());
    document.getElementById('sales-prev-day').addEventListener('click', () => this.changeDay(-1));
    document.getElementById('sales-next-day').addEventListener('click', () => this.changeDay(1));
    document.getElementById('sales-date').addEventListener('change', (e) => {
      this.currentDate = e.target.value;
      this.render();
    });

    // 模态框
    document.getElementById('sale-modal-close').addEventListener('click', () => this.closeSaleModal());
    document.getElementById('sale-modal-cancel').addEventListener('click', () => this.closeSaleModal());
    document.getElementById('sale-form').addEventListener('submit', (e) => this.handleAddSale(e));
    document.getElementById('sale-item').addEventListener('change', () => this.updateSalePreview());
    document.getElementById('sale-size').addEventListener('change', () => this.updateSalePreview());
    document.getElementById('sale-quantity').addEventListener('input', () => this.updateSalePreview());
  },

  render() {
    if (!this.currentDate) {
      this.currentDate = Utils.today();
    }
    document.getElementById('sales-date').value = this.currentDate;

    // 日统计
    const sales = Store.getSalesByDate(this.currentDate);
    const stats = Store._calcStats(sales);

    document.getElementById('sales-day-revenue').textContent = Utils.formatMoney(stats.revenue);
    document.getElementById('sales-day-count').textContent = stats.count;
    document.getElementById('sales-day-net').textContent = Utils.formatMoney(stats.netIncome);

    // 销售列表
    this.renderSalesList();
  },

  renderSalesList() {
    const container = document.getElementById('sales-list');
    const sales = Store.getSalesByDate(this.currentDate);

    if (sales.length === 0) {
      container.innerHTML = '<div class="empty-state">当日暂无销售记录</div>';
      return;
    }

    container.innerHTML = sales.map(s => `
      <div class="sale-item">
        <div class="sale-info">
          <div class="sale-item-name">${s.itemCode} ${s.itemName}</div>
          <div class="sale-item-detail">尺码: ${s.size} | ${s.quantity}件 × ${Utils.formatMoney(s.salePrice)} = ${Utils.formatMoney(s.totalSaleAmount)}</div>
        </div>
        <span class="sale-net">+${Utils.formatMoney(s.netIncome)}</span>
        <button class="sale-delete" onclick="Sales.handleDeleteSale('${s.id}')" title="撤销">✕</button>
      </div>
    `).join('');
  },

  changeDay(delta) {
    const d = new Date(this.currentDate);
    d.setDate(d.getDate() + delta);
    this.currentDate = Utils.formatDate(d);
    this.render();
  },

  // ===== 销售模态框 =====
  openSaleModal() {
    document.getElementById('sale-modal').style.display = 'flex';
    document.getElementById('sale-form').reset();
    document.getElementById('sale-preview').style.display = 'none';
    document.getElementById('sale-form-error').textContent = '';

    // 填充商品选项
    const items = Store.getItems();
    const select = document.getElementById('sale-item');
    select.innerHTML = '<option value="">-- 请选择 --</option>' +
      items.map(i => `<option value="${i.id}">${i.code} ${i.name} ${Utils.formatMoney(i.salePrice)}</option>`).join('');

    // 清空尺码选项
    document.getElementById('sale-size').innerHTML = '<option value="">-- 请先选择商品 --</option>';
  },

  closeSaleModal() {
    document.getElementById('sale-modal').style.display = 'none';
  },

  updateSalePreview() {
    const itemId = document.getElementById('sale-item').value;
    const sizeSelect = document.getElementById('sale-size');
    const preview = document.getElementById('sale-preview');

    if (!itemId) {
      sizeSelect.innerHTML = '<option value="">-- 请先选择商品 --</option>';
      preview.style.display = 'none';
      return;
    }

    const item = Store.getItemById(itemId);
    if (!item) return;

    // 更新尺码选项（仅显示有库存的尺码）
    const currentSize = sizeSelect.value;
    const availableSizes = Utils.SIZES.filter(s => (item.sizes[s] || 0) > 0);

    if (availableSizes.length === 0) {
      sizeSelect.innerHTML = '<option value="">该商品无库存</option>';
      preview.style.display = 'none';
      return;
    }

    sizeSelect.innerHTML = availableSizes.map(s =>
      `<option value="${s}">${s} (库存: ${item.sizes[s]})</option>`
    ).join('');

    // 尝试保持之前的选择
    if (availableSizes.includes(currentSize)) {
      sizeSelect.value = currentSize;
    }

    // 更新预览
    const size = sizeSelect.value;
    const qty = parseInt(document.getElementById('sale-quantity').value) || 0;

    if (!size) {
      preview.style.display = 'none';
      return;
    }

    const maxQty = item.sizes[size] || 0;
    if (qty > maxQty) {
      document.getElementById('sale-quantity').value = maxQty;
    }

    const finalQty = Math.min(qty, maxQty);
    const totalSale = item.salePrice * finalQty;
    const totalCost = item.costPrice * finalQty;
    const net = totalSale - totalCost;

    document.getElementById('preview-price').textContent = Utils.formatMoney(item.salePrice);
    document.getElementById('preview-qty').textContent = finalQty + ' 件';
    document.getElementById('preview-total').textContent = Utils.formatMoney(totalSale);
    document.getElementById('preview-cost').textContent = Utils.formatMoney(totalCost);
    document.getElementById('preview-net').textContent = Utils.formatMoney(net);
    preview.style.display = 'block';
  },

  handleAddSale(e) {
    e.preventDefault();
    const errorEl = document.getElementById('sale-form-error');

    const itemId = document.getElementById('sale-item').value;
    const size = document.getElementById('sale-size').value;
    const quantity = parseInt(document.getElementById('sale-quantity').value);

    if (!itemId) {
      errorEl.textContent = '请选择商品';
      return;
    }
    if (!size) {
      errorEl.textContent = '请选择尺码';
      return;
    }
    if (!quantity || quantity < 1) {
      errorEl.textContent = '请输入有效数量';
      return;
    }

    const item = Store.getItemById(itemId);
    if (!item) {
      errorEl.textContent = '商品不存在';
      return;
    }
    if ((item.sizes[size] || 0) < quantity) {
      errorEl.textContent = `库存不足，${size}码仅剩 ${item.sizes[size]} 件`;
      return;
    }

    const sale = Store.addSale({
      itemId,
      size,
      quantity,
      date: this.currentDate
    });

    if (!sale) {
      errorEl.textContent = '记录失败，请重试';
      return;
    }

    this.closeSaleModal();
    Utils.showToast('销售记录已添加');
    this.render();
  },

  async handleDeleteSale(saleId) {
    const confirmed = await Utils.confirm('撤销销售', '确认撤销此条销售记录？库存将恢复。');
    if (!confirmed) return;

    Store.deleteSale(saleId);
    Utils.showToast('已撤销');
    this.render();
  }
};
