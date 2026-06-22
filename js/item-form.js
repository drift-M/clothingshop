/* ===== item-form.js — 添加/编辑服装款式 ===== */

const ItemForm = {
  editingId: null,
  imageBase64: '',

  init() {
    const form = document.getElementById('item-form');
    const imageArea = document.getElementById('image-upload-area');
    const imageInput = document.getElementById('item-image-input');
    const deleteBtn = document.getElementById('item-form-delete');

    form.addEventListener('submit', (e) => this.handleSubmit(e));
    deleteBtn.addEventListener('click', () => this.handleDelete());

    imageArea.addEventListener('click', () => imageInput.click());
    imageInput.addEventListener('change', (e) => this.handleImageSelect(e));
  },

  render(params) {
    this.editingId = null;
    this.imageBase64 = '';

    const form = document.getElementById('item-form');
    form.reset();

    // 重置尺码输入
    Utils.SIZES.forEach(s => {
      document.getElementById(`size-${s}`).value = 0;
    });

    // 重置图片
    document.getElementById('image-preview-wrap').style.display = 'none';
    document.getElementById('image-placeholder').style.display = 'flex';

    // 根据是否有 id 参数决定是新增还是编辑
    if (params && params.id) {
      const item = Store.getItemById(params.id);
      if (item) {
        this.editingId = item.id;
        this.imageBase64 = item.imageBase64;

        document.getElementById('item-form-title').textContent = '编辑款式';
        document.getElementById('item-form-submit').textContent = '保存修改';
        document.getElementById('item-form-delete').style.display = 'inline-flex';
        document.getElementById('item-code').value = item.code;
        document.getElementById('item-name').value = item.name;
        document.getElementById('item-cost').value = item.costPrice;
        document.getElementById('item-sale').value = item.salePrice;

        Utils.SIZES.forEach(s => {
          document.getElementById(`size-${s}`).value = item.sizes[s] || 0;
        });

        if (item.imageBase64) {
          document.getElementById('image-preview').src = item.imageBase64;
          document.getElementById('image-preview-wrap').style.display = 'block';
          document.getElementById('image-placeholder').style.display = 'none';
        }
      }
    } else {
      document.getElementById('item-form-title').textContent = '添加款式';
      document.getElementById('item-form-submit').textContent = '添加款式';
      document.getElementById('item-form-delete').style.display = 'none';

      // 自动生成编号
      document.getElementById('item-code').value = Store.generateCode();
    }

    document.getElementById('item-form-error').textContent = '';
  },

  async handleImageSelect(e) {
    const file = e.target.files[0];
    if (!file) return;

    try {
      this.imageBase64 = await Utils.compressImage(file, 400, 0.6);
      document.getElementById('image-preview').src = this.imageBase64;
      document.getElementById('image-preview-wrap').style.display = 'block';
      document.getElementById('image-placeholder').style.display = 'none';
    } catch (err) {
      Utils.showToast('图片处理失败', 'error');
    }

    // 重置 input 以便再次选择同一文件
    e.target.value = '';
  },

  handleSubmit(e) {
    e.preventDefault();
    const errorEl = document.getElementById('item-form-error');

    const code = document.getElementById('item-code').value.trim();
    const name = document.getElementById('item-name').value.trim();
    const costPrice = parseFloat(document.getElementById('item-cost').value);
    const salePrice = parseFloat(document.getElementById('item-sale').value);

    if (!code || !name) {
      errorEl.textContent = '请填写编号和名称';
      return;
    }
    if (isNaN(costPrice) || isNaN(salePrice)) {
      errorEl.textContent = '请输入有效的价格';
      return;
    }
    if (salePrice <= 0) {
      errorEl.textContent = '售价必须大于0';
      return;
    }

    const sizes = {};
    Utils.SIZES.forEach(s => {
      sizes[s] = Math.max(0, parseInt(document.getElementById(`size-${s}`).value) || 0);
    });

    if (this.editingId) {
      // 编辑模式
      Store.updateItem(this.editingId, {
        code,
        name,
        imageBase64: this.imageBase64,
        costPrice,
        salePrice,
        sizes
      });
      Utils.showToast('修改成功');
    } else {
      // 新增模式
      Store.addItem({
        code,
        name,
        imageBase64: this.imageBase64,
        costPrice,
        salePrice,
        sizes
      });
      Utils.showToast('添加成功');
    }

    window.location.hash = '#/inventory';
  },

  async handleDelete() {
    if (!this.editingId) return;

    const confirmed = await Utils.confirm('确认删除', '删除后将无法恢复，确认要删除此款式吗？');
    if (!confirmed) return;

    Store.deleteItem(this.editingId);
    Utils.showToast('已删除');
    window.location.hash = '#/inventory';
  }
};
