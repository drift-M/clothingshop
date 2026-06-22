/* ===== inventory.js — 库存管理页面 ===== */

const Inventory = {
  currentKeyword: '',

  init() {
    const searchInput = document.getElementById('inventory-search');
    const clearBtn = document.getElementById('inventory-search-clear');

    searchInput.addEventListener('input', Utils.debounce((e) => {
      this.currentKeyword = e.target.value.trim();
      this.renderList();
    }, 250));

    clearBtn.addEventListener('click', () => {
      searchInput.value = '';
      this.currentKeyword = '';
      this.renderList();
    });
  },

  render() {
    this.currentKeyword = '';
    document.getElementById('inventory-search').value = '';
    this.renderList();
  },

  renderList() {
    const items = Store.searchItems(this.currentKeyword);
    const grid = document.getElementById('inventory-grid');
    const summary = document.getElementById('inventory-summary');

    // 汇总信息
    const totalItems = items.length;
    const totalStock = items.reduce((sum, item) => sum + Utils.totalStock(item.sizes), 0);
    summary.textContent = `共 ${totalItems} 款 | 总库存 ${totalStock} 件`;

    if (items.length === 0) {
      grid.innerHTML = '<div class="empty-state">暂无服装款式，点击上方添加</div>';
      return;
    }

    grid.innerHTML = items.map(item => {
      const stock = Utils.totalStock(item.sizes);
      const initialTotal = Utils.totalStock(item.initialSizes || item.sizes);
      const stockPercent = initialTotal > 0 ? Math.round((stock / initialTotal) * 100) : 0;
      const stockColor = stockPercent > 50 ? '#00b894' : stockPercent > 20 ? '#f39c12' : '#e74c3c';

      const sizeTags = Utils.SIZES.map(s => {
        const qty = item.sizes[s] || 0;
        return `<span class="size-tag ${qty === 0 ? 'zero' : ''}">${s}:${qty}</span>`;
      }).join('');

      const imgSection = item.imageBase64
        ? `<img class="inv-card-img" src="${item.imageBase64}" alt="${item.name}">`
        : `<div class="inv-card-placeholder">👗</div>`;

      return `
        <div class="inv-card" data-id="${item.id}" onclick="Inventory.onCardClick('${item.id}')">
          ${imgSection}
          <div class="inv-card-body">
            <div class="inv-card-header">
              <span class="inv-card-code">${item.code}</span>
              <span class="inv-card-price">${Utils.formatMoney(item.salePrice)}</span>
            </div>
            <div class="inv-card-name">${item.name}</div>
            <div class="inv-card-sizes">${sizeTags}</div>
            <div class="inv-card-stock">
              <div class="inv-card-stock-bar" style="width:${stockPercent}%;background:${stockColor}"></div>
            </div>
          </div>
        </div>
      `;
    }).join('');
  },

  onCardClick(itemId) {
    // 跳转到编辑页面
    window.location.hash = `#/item-form?id=${itemId}`;
  }
};
