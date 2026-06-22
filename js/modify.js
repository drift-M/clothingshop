/* ===== modify.js — 库存调整页面 ===== */

const Modify = {
  selectedItem: null,
  originalSizes: {},

  init() {
    document.getElementById('modify-item-select').addEventListener('change', (e) => this.onItemSelect(e));
    document.getElementById('btn-save-modify').addEventListener('click', () => this.handleSave());
  },

  render() {
    this.selectedItem = null;
    this.originalSizes = {};

    // 填充款式选择
    const items = Store.getItems();
    const select = document.getElementById('modify-item-select');
    select.innerHTML = '<option value="">-- 请选择 --</option>' +
      items.map(i => `<option value="${i.id}">${i.code} ${i.name}</option>`).join('');

    document.getElementById('modify-panel').style.display = 'none';

    // 渲染调整记录
    this.renderAdjustmentLog();
  },

  onItemSelect(e) {
    const itemId = e.target.value;
    const panel = document.getElementById('modify-panel');

    if (!itemId) {
      panel.style.display = 'none';
      this.selectedItem = null;
      return;
    }

    const item = Store.getItemById(itemId);
    if (!item) {
      panel.style.display = 'none';
      return;
    }

    this.selectedItem = item;
    this.originalSizes = { ...item.sizes };

    // 显示标题
    document.getElementById('modify-item-title').textContent = `${item.code} ${item.name}`;

    // 生成尺码编辑区
    const grid = document.getElementById('modify-size-grid');
    grid.innerHTML = Utils.SIZES.map(size => `
      <div class="modify-size-item">
        <span class="modify-size-label">${size}</span>
        <button class="modify-size-btn" onclick="Modify.adjustSize('${size}', -1)">−</button>
        <input type="number" id="modify-size-${size}" class="modify-size-input" value="${item.sizes[size] || 0}" min="0"
               onchange="Modify.onSizeInput('${size}', this.value)">
        <button class="modify-size-btn" onclick="Modify.adjustSize('${size}', 1)">+</button>
      </div>
    `).join('');

    document.getElementById('modify-reason').value = '';
    panel.style.display = 'block';
  },

  adjustSize(size, delta) {
    const input = document.getElementById(`modify-size-${size}`);
    let val = parseInt(input.value) || 0;
    val = Math.max(0, val + delta);
    input.value = val;
  },

  onSizeInput(size, value) {
    const input = document.getElementById(`modify-size-${size}`);
    input.value = Math.max(0, parseInt(value) || 0);
  },

  async handleSave() {
    if (!this.selectedItem) return;

    const reason = document.getElementById('modify-reason').value.trim();
    const changes = [];

    Utils.SIZES.forEach(size => {
      const newVal = Math.max(0, parseInt(document.getElementById(`modify-size-${size}`).value) || 0);
      const oldVal = this.originalSizes[size] || 0;
      const delta = newVal - oldVal;
      if (delta !== 0) {
        changes.push({ size, delta, oldVal, newVal });
      }
    });

    if (changes.length === 0) {
      Utils.showToast('未做任何修改', 'error');
      return;
    }

    // 逐个应用调整
    changes.forEach(c => {
      Store.addAdjustment({
        itemId: this.selectedItem.id,
        size: c.size,
        delta: c.delta,
        reason
      });
    });

    Utils.showToast(`库存已更新（${changes.length}项变更）`);

    // 刷新页面
    this.render();

    // 重新选中该商品
    const select = document.getElementById('modify-item-select');
    select.value = this.selectedItem.id;
    this.onItemSelect({ target: select });
  },

  renderAdjustmentLog() {
    const container = document.getElementById('adjustment-log');
    const adjustments = Store.getAdjustments();

    if (adjustments.length === 0) {
      container.innerHTML = '<div class="empty-state">暂无调整记录</div>';
      return;
    }

    // 只显示最近 20 条
    const recent = adjustments.slice(0, 20);

    container.innerHTML = recent.map(adj => {
      const deltaStr = adj.delta > 0 ? `+${adj.delta}` : `${adj.delta}`;
      const deltaColor = adj.delta > 0 ? 'color:#00b894' : 'color:#e74c3c';
      return `
        <div class="adjustment-item">
          <div class="adjustment-time">${Utils.formatTimestamp(adj.timestamp)}</div>
          <div class="adjustment-desc">
            <strong>${adj.itemCode} ${adj.itemName}</strong>
            — ${adj.size}码:
            <span style="${deltaColor};font-weight:700">${deltaStr}</span>
            (${adj.oldValue} → ${adj.newValue})
            ${adj.reason ? `<span style="color:#636e72"> [${adj.reason}]</span>` : ''}
          </div>
        </div>
      `;
    }).join('');
  }
};
