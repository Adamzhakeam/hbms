document.addEventListener('DOMContentLoaded', async () => {
  const token = localStorage.getItem('token');
  if (!token) {
    window.location.href = '/templates/index.html';
    return;
  }

  const settingsPanel = document.getElementById('settingsPanel');
  const settingsForm = document.getElementById('settingsForm');
  const openingForm = document.getElementById('openingForm');
  const closingForm = document.getElementById('closingForm');
  const morningRangeInput = document.getElementById('morningRange');
  const eveningRangeInput = document.getElementById('eveningRange');
  const dateFromFilter = document.getElementById('dateFromFilter');
  const dateToFilter = document.getElementById('dateToFilter');
  const applyDateFilterBtn = document.getElementById('applyDateFilter');
  const resetDateFilterBtn = document.getElementById('resetDateFilter');
  const prevPageBtn = document.getElementById('prevPageBtn');
  const nextPageBtn = document.getElementById('nextPageBtn');
  const pageInfoText = document.getElementById('pageInfoText');
  const tableBody = document.getElementById('cashDrawerTableBody');
  const backdrop = document.getElementById('backdrop');
  const backdropTitle = document.getElementById('backdropTitle');
  const backdropMessage = document.getElementById('backdropMessage');
  const backdropIcon = document.getElementById('backdropIcon');
  const closeBackdropBtn = document.getElementById('closeBackdropBtn');

  function showNotice(title, message, type = 'error') {
    backdropTitle.textContent = title;
    backdropMessage.textContent = message;
    backdrop.classList.remove('hidden');

    if (type === 'success') {
      backdropIcon.textContent = '✓';
      backdropIcon.style.background = 'rgba(16, 185, 129, 0.12)';
      backdropIcon.style.color = '#10b981';
    } else {
      backdropIcon.textContent = '!';
      backdropIcon.style.background = 'rgba(239, 68, 68, 0.12)';
      backdropIcon.style.color = '#ef4444';
    }
  }

  function hideNotice() {
    backdrop.classList.add('hidden');
  }

  closeBackdropBtn.addEventListener('click', hideNotice);
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) {
      hideNotice();
    }
  });

  document.getElementById('dashboardBtn').addEventListener('click', () => {
    window.location.href = '/templates/usersDashboard.html';
  });

  document.getElementById('logoutBtn').addEventListener('click', () => {
    localStorage.removeItem('token');
    window.location.href = '/templates/index.html';
  });

  function getJsonResponse(response) {
    if (response.status === 401) {
      showNotice('Session expired', 'Please log in again.', 'error');
      setTimeout(() => {
        localStorage.removeItem('token');
        window.location.href = '/templates/index.html';
      }, 1200);
      return null;
    }
    return response.json();
  }

  async function fetchUserProfile() {
    const response = await fetch('http://127.0.0.1:5000/profile', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    const data = await response.json();
    return data || {};
  }

  async function loadSettings() {
    try {
      const response = await fetch('http://127.0.0.1:5000/fetchCashDrawerSettings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({})
      });

      const data = await response.json();
      if (data && data.status && data.log) {
        const settings = data.log;
        morningRangeInput.value = settings.morning?.rangeText || '';
        eveningRangeInput.value = settings.evening?.rangeText || '';
      }
    } catch (error) {
      console.error('Error loading drawer settings:', error);
    }
  }

  async function saveSettings(event) {
    event.preventDefault();

    const morning = morningRangeInput.value.trim();
    const evening = eveningRangeInput.value.trim();

    if (!morning || !evening) {
      showNotice('Missing ranges', 'Set both the morning and evening windows.', 'error');
      return;
    }

    try {
      const response = await fetch('http://127.0.0.1:5000/setCashDrawerSettings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ morning, evening })
      });

      const data = await response.json();
      if (data && data.status) {
        showNotice('Settings updated', data.log || 'Cash drawer windows saved successfully.', 'success');
      } else {
        showNotice('Update failed', data && data.log ? data.log : 'Unable to update time ranges.', 'error');
      }
    } catch (error) {
      console.error('Error updating settings:', error);
      showNotice('Update failed', 'Unable to save the time windows.', 'error');
    }
  }

  async function submitOpeningBalance(event) {
    event.preventDefault();
    const openingBalance = Number(document.getElementById('openingBalance').value);

    if (!openingBalance && openingBalance !== 0) {
      showNotice('Missing amount', 'Please enter the opening cash amount.', 'error');
      return;
    }

    try {
      const response = await fetch('http://127.0.0.1:5000/openCashDrawer', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ openingBalance })
      });

      const data = await response.json();
      if (data && data.status) {
        showNotice('Opening saved', 'Opening balance recorded successfully.', 'success');
        openingForm.reset();
        await loadCashDrawerHistory(1);
      } else {
        showNotice('Opening failed', data && data.log ? data.log : 'Unable to save opening balance.', 'error');
      }
    } catch (error) {
      console.error('Error opening cash drawer:', error);
      showNotice('Opening failed', 'Unable to submit the opening balance.', 'error');
    }
  }

  async function submitClosingBalance(event) {
    event.preventDefault();
    const closingBalance = Number(document.getElementById('closingBalance').value);

    if (!closingBalance && closingBalance !== 0) {
      showNotice('Missing amount', 'Please enter the closing cash amount.', 'error');
      return;
    }

    try {
      const response = await fetch('http://127.0.0.1:5000/closeCashDrawer', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ closingBalance })
      });

      const data = await response.json();
      if (data && data.status) {
        showNotice('Closing saved', 'Closing balance recorded successfully.', 'success');
        closingForm.reset();
        await loadCashDrawerHistory(1);
      } else {
        showNotice('Closing failed', data && data.log ? data.log : 'Unable to save closing balance.', 'error');
      }
    } catch (error) {
      console.error('Error closing cash drawer:', error);
      showNotice('Closing failed', 'Unable to submit the closing balance.', 'error');
    }
  }

  let currentCashDrawerPage = 1;

  function evaluationId(value) {
    return value === null || value === undefined || value === '' ? '0' : value;
  }

  async function loadCashDrawerHistory(page = 1) {
    const dateFrom = dateFromFilter.value;
    const dateTo = dateToFilter.value;

    if (dateFrom && dateTo && dateFrom > dateTo) {
      showNotice('Invalid date range', 'The start date must be earlier than or equal to the end date.', 'error');
      return;
    }

    try {
      const response = await fetch('http://127.0.0.1:5000/fetchCashDrawerEntries', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ dateFrom, dateTo, page, limit: 5 })
      });

      const data = await response.json();
      const entries = Array.isArray(data && data.log) ? data.log : [];
      const totalPages = Number(data && data.totalPages ? data.totalPages : 1);
      const pageNumber = Number(data && data.page ? data.page : page);

      if (!entries.length) {
        tableBody.innerHTML = '<tr><td class="empty-state" colspan="7">No saved balances found for the selected dates.</td></tr>';
      } else {
        tableBody.innerHTML = entries.map((entry) => {
          const openingBalance = Number(entry.openingBalance || 0);
          const closingBalance = Number(entry.closingBalance || 0);
          const status = String(entry.status || 'open').toLowerCase();
          const statusClass = status === 'closed' ? 'status-closed' : 'status-open';

          return `
            <tr>
              <td>${evaluationId(entry.date)}</td>
              <td>${openingBalance.toLocaleString('en-US')}</td>
              <td>${evaluationId(entry.openingBalanceBy)}</td>
              <td>${closingBalance.toLocaleString('en-US')}</td>
              <td>${evaluationId(entry.closingBalanceBy)}</td>
              <td><span class="status-badge ${statusClass}">${status}</span></td>
              <td>${evaluationId(entry.openingTime)} / ${evaluationId(entry.closingTime)}</td>
            </tr>
          `;
        }).join('');
      }

      currentCashDrawerPage = pageNumber;
      pageInfoText.textContent = `Page ${pageNumber} of ${totalPages}`;
      prevPageBtn.disabled = pageNumber <= 1;
      nextPageBtn.disabled = pageNumber >= totalPages;
    } catch (error) {
      console.error('Error loading cash drawer history:', error);
      showNotice('History unavailable', 'Unable to load the saved balances.', 'error');
    }
  }

  applyDateFilterBtn.addEventListener('click', () => {
    currentCashDrawerPage = 1;
    loadCashDrawerHistory(1);
  });

  resetDateFilterBtn.addEventListener('click', () => {
    dateFromFilter.value = '';
    dateToFilter.value = '';
    currentCashDrawerPage = 1;
    loadCashDrawerHistory(1);
  });

  prevPageBtn.addEventListener('click', () => {
    if (currentCashDrawerPage > 1) {
      loadCashDrawerHistory(currentCashDrawerPage - 1);
    }
  });

  nextPageBtn.addEventListener('click', () => {
    loadCashDrawerHistory(currentCashDrawerPage + 1);
  });

  try {
    const profile = await fetchUserProfile();
    const role = String(profile.role || '').toUpperCase();
    const canManageSettings = ['ADMIN', 'MANAGER'].includes(role);

    if (canManageSettings) {
      settingsPanel.classList.remove('hidden');
      settingsForm.addEventListener('submit', saveSettings);
      await loadSettings();
    } else {
      settingsPanel.classList.add('hidden');
    }

    await loadCashDrawerHistory(1);
  } catch (error) {
    console.error('Profile load failed:', error);
    setTimeout(() => {
      localStorage.removeItem('token');
      window.location.href = '/templates/index.html';
    }, 1200);
    return;
  }

  openingForm.addEventListener('submit', submitOpeningBalance);
  closingForm.addEventListener('submit', submitClosingBalance);
});
