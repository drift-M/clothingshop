/* ===== dashboard.js — 仪表盘页面 ===== */

const Dashboard = {
  trendChart: null,

  render() {
    // 显示日期
    document.getElementById('dashboard-date').textContent = Utils.formatDateCN(Utils.today());

    // KPI 数据
    const todayStats = Store.getTodayStats();
    const totalStock = Store.getTotalStock();

    document.getElementById('kpi-today-revenue').textContent = Utils.formatMoney(todayStats.revenue);
    document.getElementById('kpi-today-net').textContent = Utils.formatMoney(todayStats.netIncome);
    document.getElementById('kpi-total-stock').textContent = totalStock + ' 件';

    // 今日销售明细
    this.renderTodaySales();

    // 7日趋势图
    this.renderTrendChart();
  },

  renderTodaySales() {
    const container = document.getElementById('dashboard-sales-list');
    const sales = Store.getSalesByDate(Utils.today());

    if (sales.length === 0) {
      container.innerHTML = '<div class="empty-state">今日暂无销售记录</div>';
      return;
    }

    container.innerHTML = sales.map(s => `
      <div class="sale-item">
        <div class="sale-info">
          <div class="sale-item-name">${s.itemCode} ${s.itemName}</div>
          <div class="sale-item-detail">尺码: ${s.size} | 数量: ${s.quantity}件 | 单价: ${Utils.formatMoney(s.salePrice)}</div>
        </div>
        <span class="sale-amount">${Utils.formatMoney(s.totalSaleAmount)}</span>
        <span class="sale-net">+${Utils.formatMoney(s.netIncome)}</span>
      </div>
    `).join('');
  },

  renderTrendChart() {
    const data = Store.getRecentDailyRevenue(7);

    if (this.trendChart) {
      this.trendChart.destroy();
      this.trendChart = null;
    }

    const ctx = document.getElementById('chart-dashboard-trend');
    if (!ctx) return;

    this.trendChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: data.map(d => d.label),
        datasets: [
          {
            label: '销售额',
            data: data.map(d => d.revenue),
            backgroundColor: 'rgba(255, 107, 53, 0.7)',
            borderRadius: 4,
            barPercentage: 0.6
          },
          {
            label: '净利润',
            data: data.map(d => d.netIncome),
            backgroundColor: 'rgba(0, 184, 148, 0.7)',
            borderRadius: 4,
            barPercentage: 0.6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top',
            labels: { font: { size: 12 }, usePointStyle: true, pointStyle: 'circle' }
          },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.dataset.label}: ${Utils.formatMoney(ctx.parsed.y)}`
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              callback: (v) => v >= 1000 ? (v / 1000) + 'k' : v,
              font: { size: 11 }
            },
            grid: { color: 'rgba(0,0,0,0.05)' }
          },
          x: {
            grid: { display: false },
            ticks: { font: { size: 11 } }
          }
        }
      }
    });
  }
};
