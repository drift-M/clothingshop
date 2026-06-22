/* ===== accounting.js — 财务报表页面（图表） ===== */

const Accounting = {
  currentMonth: '',
  chartDaily: null,
  chartCumulative: null,
  chartSize: null,

  init() {
    document.getElementById('acc-prev-month').addEventListener('click', () => this.changeMonth(-1));
    document.getElementById('acc-next-month').addEventListener('click', () => this.changeMonth(1));
  },

  render() {
    if (!this.currentMonth) {
      this.currentMonth = Utils.currentMonth();
    }
    document.getElementById('acc-month-label').textContent = Utils.formatMonthCN(this.currentMonth);

    // 月统计
    const stats = Store.getMonthStats(this.currentMonth);
    document.getElementById('acc-month-revenue').textContent = Utils.formatMoney(stats.revenue);
    document.getElementById('acc-month-net').textContent = Utils.formatMoney(stats.netIncome);
    document.getElementById('acc-month-count').textContent = stats.count + ' 件';

    // 图表
    this.renderDailyChart();
    this.renderCumulativeChart();
    this.renderSizeChart();

    // 表格
    this.renderHotItems();
    this.renderDailyDetail();
  },

  changeMonth(delta) {
    const [y, m] = this.currentMonth.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    this.currentMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    this.render();
  },

  renderDailyChart() {
    if (this.chartDaily) {
      this.chartDaily.destroy();
      this.chartDaily = null;
    }

    const summary = Store.getMonthDailySummary(this.currentMonth);
    const ctx = document.getElementById('chart-daily-revenue');
    if (!ctx) return;

    // 只显示有数据的日期范围
    const hasData = summary.some(d => d.revenue > 0);
    const labels = hasData
      ? summary.map(d => d.label)
      : summary.map(d => d.label);
    const revenueData = summary.map(d => d.revenue);
    const netData = summary.map(d => d.netIncome);

    this.chartDaily = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: '销售额',
            data: revenueData,
            backgroundColor: 'rgba(255, 107, 53, 0.75)',
            borderRadius: 3,
            barPercentage: 0.7
          },
          {
            label: '净利润',
            data: netData,
            backgroundColor: 'rgba(0, 184, 148, 0.75)',
            borderRadius: 3,
            barPercentage: 0.7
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
              callback: (v) => v >= 1000 ? (v / 1000).toFixed(1) + 'k' : v,
              font: { size: 11 }
            },
            grid: { color: 'rgba(0,0,0,0.05)' }
          },
          x: {
            grid: { display: false },
            ticks: {
              font: { size: 10 },
              maxRotation: 0,
              callback: function(val, idx) {
                // 只显示部分标签，避免拥挤
                return (idx + 1) % 5 === 0 || idx === 0 ? (idx + 1) + '' : '';
              }
            }
          }
        }
      }
    });
  },

  renderCumulativeChart() {
    if (this.chartCumulative) {
      this.chartCumulative.destroy();
      this.chartCumulative = null;
    }

    const summary = Store.getMonthDailySummary(this.currentMonth);
    const ctx = document.getElementById('chart-cumulative');
    if (!ctx) return;

    // 计算累计值
    let cumRevenue = 0, cumCost = 0;
    const revenueData = summary.map(d => { cumRevenue += d.revenue; return cumRevenue; });
    const costData = summary.map(d => { cumCost += d.cost; return cumCost; });

    this.chartCumulative = new Chart(ctx, {
      type: 'line',
      data: {
        labels: summary.map(d => d.label),
        datasets: [
          {
            label: '累计销售额',
            data: revenueData,
            borderColor: '#ff6b35',
            backgroundColor: 'rgba(255, 107, 53, 0.1)',
            fill: true,
            tension: 0.3,
            pointRadius: 2,
            pointHoverRadius: 5,
            borderWidth: 2
          },
          {
            label: '累计成本',
            data: costData,
            borderColor: '#e74c3c',
            backgroundColor: 'rgba(231, 76, 60, 0.08)',
            fill: true,
            tension: 0.3,
            pointRadius: 2,
            pointHoverRadius: 5,
            borderWidth: 2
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
              callback: (v) => v >= 1000 ? (v / 1000).toFixed(1) + 'k' : v,
              font: { size: 11 }
            },
            grid: { color: 'rgba(0,0,0,0.05)' }
          },
          x: {
            grid: { display: false },
            ticks: {
              font: { size: 10 },
              maxRotation: 0,
              callback: function(val, idx) {
                return (idx + 1) % 5 === 0 || idx === 0 ? (idx + 1) + '' : '';
              }
            }
          }
        }
      }
    });
  },

  renderSizeChart() {
    if (this.chartSize) {
      this.chartSize.destroy();
      this.chartSize = null;
    }

    const dist = Store.getSizeDistribution(this.currentMonth);
    const ctx = document.getElementById('chart-size-distribution');
    if (!ctx) return;

    const data = Utils.SIZES.map(s => dist[s] || 0);
    const hasData = data.some(v => v > 0);

    this.chartSize = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: Utils.SIZES,
        datasets: [{
          data: hasData ? data : [1, 1, 1, 1, 1],
          backgroundColor: hasData
            ? ['#ff6b35', '#00b894', '#6c5ce7', '#f39c12', '#e74c3c']
            : ['#ddd', '#ddd', '#ddd', '#ddd', '#ddd'],
          borderWidth: 2,
          borderColor: '#fff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: { font: { size: 12 }, usePointStyle: true, pointStyle: 'circle', padding: 16 }
          },
          tooltip: {
            callbacks: {
              label: (ctx) => hasData
                ? `${ctx.label}: ${ctx.parsed} 件`
                : '暂无数据'
            }
          }
        }
      }
    });
  },

  renderHotItems() {
    const container = document.getElementById('hot-items-table');
    const items = Store.getHotItems(this.currentMonth, 10);

    if (items.length === 0) {
      container.innerHTML = '<div class="empty-state">本月暂无销售数据</div>';
      return;
    }

    container.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>排名</th>
            <th>编号</th>
            <th>名称</th>
            <th class="text-right">销量</th>
            <th class="text-right">销售额</th>
          </tr>
        </thead>
        <tbody>
          ${items.map((item, i) => `
            <tr>
              <td>${i + 1}</td>
              <td>${item.code}</td>
              <td>${item.name}</td>
              <td class="text-right">${item.quantity} 件</td>
              <td class="text-right text-orange">${Utils.formatMoney(item.revenue)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  },

  renderDailyDetail() {
    const container = document.getElementById('daily-detail-table');
    const summary = Store.getMonthDailySummary(this.currentMonth);
    const daysWithData = summary.filter(d => d.count > 0);

    if (daysWithData.length === 0) {
      container.innerHTML = '<div class="empty-state">本月暂无销售数据</div>';
      return;
    }

    // 汇总行
    const totalStats = Store.getMonthStats(this.currentMonth);

    container.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>日期</th>
            <th class="text-right">销量</th>
            <th class="text-right">销售额</th>
            <th class="text-right">成本</th>
            <th class="text-right">净利润</th>
          </tr>
        </thead>
        <tbody>
          ${daysWithData.map(d => `
            <tr>
              <td>${d.date}</td>
              <td class="text-right">${d.count} 件</td>
              <td class="text-right text-orange">${Utils.formatMoney(d.revenue)}</td>
              <td class="text-right">${Utils.formatMoney(d.cost)}</td>
              <td class="text-right text-green">${Utils.formatMoney(d.netIncome)}</td>
            </tr>
          `).join('')}
          <tr style="font-weight:700; background:#f8f9fa">
            <td>合计</td>
            <td class="text-right">${totalStats.count} 件</td>
            <td class="text-right text-orange">${Utils.formatMoney(totalStats.revenue)}</td>
            <td class="text-right">${Utils.formatMoney(totalStats.cost)}</td>
            <td class="text-right text-green">${Utils.formatMoney(totalStats.netIncome)}</td>
          </tr>
        </tbody>
      </table>
    `;
  }
};
