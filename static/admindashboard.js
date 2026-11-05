let salesTrendChart;

function formatCurrency(value) {
  const amount = Number(value || 0);
  return new Intl.NumberFormat('en-UG', {
    style: 'currency',
    currency: 'UGX',
    maximumFractionDigits: 0
  }).format(amount);
}

function formatMonth(monthKey) {
  if (!monthKey) return 'N/A';
  const [year, month] = monthKey.split('-').map(Number);
  const date = new Date(year, month - 1, 1);
  return new Intl.DateTimeFormat('en-US', { month: 'short', year: '2-digit' }).format(date);
}

async function ensureAdminAccess() {
  const token = localStorage.getItem('token');
  if (!token) {
    window.location.href = '/templates/index.html';
    return false;
  }

  try {
    const response = await fetch('http://127.0.0.1:5000/profile', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    const result = await response.json().catch(() => ({ status: false, log: 'Invalid profile response' }));

    if (!result || !result.status) {
      console.warn('Profile check failed for admin dashboard:', result);
      return true;
    }

    const role = String(result.role || '').toUpperCase();
    if (role !== 'ADMIN' && role !== 'MANAGER') {
      window.location.href = '/templates/usersDashboard.html';
      return false;
    }

    const badge = document.getElementById('userRoleBadge');
    if (badge) badge.textContent = role;
    return true;
  } catch (error) {
    console.error('Profile validation error:', error);
    return true;
  }
}

async function loadDashboardSummary() {
  const token = localStorage.getItem('token');
  if (!token) return;

  try {
    const response = await fetch('http://127.0.0.1:5000/adminDashboardSummary', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      }
    });

    const result = await response.json();
    if (!result || !result.status) {
      throw new Error(result && result.log ? result.log : 'Unable to load dashboard report');
    }

    const summary = result.log || {};

    document.getElementById('dailySalesValue').textContent = formatCurrency(summary.todaySales);
    document.getElementById('dailyExpensesValue').textContent = formatCurrency(summary.todayExpenses);
    document.getElementById('openingCashValue').textContent = formatCurrency(summary.openingBalance);
    document.getElementById('dailyNetValue').textContent = formatCurrency(summary.dailyNet);
    document.getElementById('summaryTotalSales').textContent = formatCurrency(summary.totalSales);
    document.getElementById('summaryTotalExpenses').textContent = formatCurrency(summary.totalExpenses);
    document.getElementById('summaryMonthlyProfit').textContent = formatCurrency(summary.monthlyProfit);

    const netText = summary.dailyNet >= 0 ? 'Positive today' : 'Negative today';
    document.getElementById('dailyNetMeta').textContent = netText;

    renderTrendChart(summary.trend || []);
    renderMonthlyOverview(summary.monthlyOverview || []);
  } catch (error) {
    console.error('Failed to load dashboard summary:', error);
    document.getElementById('dailySalesValue').textContent = 'UGX 0';
    document.getElementById('dailyExpensesValue').textContent = 'UGX 0';
    document.getElementById('openingCashValue').textContent = 'UGX 0';
    document.getElementById('dailyNetValue').textContent = 'UGX 0';
  }
}

function renderTrendChart(trend) {
  const canvas = document.getElementById('salesTrendChart');
  if (!canvas) return;

  const labels = trend.map((point) => point.label || '');
  const values = trend.map((point) => Number(point.sales || 0));

  if (salesTrendChart) {
    salesTrendChart.destroy();
  }

  salesTrendChart = new Chart(canvas.getContext('2d'), {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Sales',
        data: values,
        borderColor: '#4f46e5',
        backgroundColor: 'rgba(79, 70, 229, 0.12)',
        borderWidth: 3,
        fill: true,
        tension: 0.35,
        pointRadius: 4,
        pointHoverRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: (value) => 'UGX ' + Number(value).toLocaleString()
          }
        }
      }
    }
  });
}

function renderMonthlyOverview(monthlyOverview) {
  const container = document.getElementById('monthlyOverview');
  if (!container) return;

  if (!monthlyOverview.length) {
    container.innerHTML = '<p class="empty-state">No monthly performance data available.</p>';
    return;
  }

  container.innerHTML = monthlyOverview.map((item) => `
    <div class="overview-item">
      <div>
        <strong>${formatMonth(item.month)}</strong>
      </div>
      <div class="mini-metrics">
        <span>Sales: ${formatCurrency(item.sales)}</span>
        <span>Exp: ${formatCurrency(item.expenses)}</span>
        <span>Profit: ${formatCurrency(item.profit)}</span>
      </div>
    </div>
  `).join('');
}

document.getElementById('homeBtn')?.addEventListener('click', () => {
  window.location.href = '/templates/usersDashboard.html';
});

document.getElementById('logoutBtn')?.addEventListener('click', () => {
  localStorage.removeItem('token');
  localStorage.removeItem('userName');
  window.location.href = '/templates/index.html';
});

document.addEventListener('DOMContentLoaded', async () => {
  const allowed = await ensureAdminAccess();
  if (!allowed) return;
  await loadDashboardSummary();
});
