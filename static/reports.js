const reportResult = document.getElementById('reportResult');
const backdrop = document.getElementById('backdrop');
const backdropTitle = document.getElementById('backdropTitle');
const backdropMessage = document.getElementById('backdropMessage');
const backdropIcon = document.getElementById('backdropIcon');
const closeBackdropBtn = document.getElementById('closeBackdropBtn');
const dateBackdrop = document.getElementById('dateBackdrop');
const dateModalTitle = document.getElementById('dateModalTitle');
const specificDateField = document.getElementById('specificDateField');
const dateRangeFields = document.getElementById('dateRangeFields');
const specificSaleDate = document.getElementById('specificSaleDate');
const startDate = document.getElementById('startDate');
const endDate = document.getElementById('endDate');
const closeDateModalBtn = document.getElementById('closeDateModalBtn');
const cancelDateModalBtn = document.getElementById('cancelDateModalBtn');
const applyDateFilterBtn = document.getElementById('applyDateFilterBtn');
const customerTypeFilter = document.getElementById('customerTypeFilter');
let activeDateMode = 'specific';
let currentSalesReport = [];

function showBackdrop(title, message, type = 'error') {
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

function hideBackdrop() {
    backdrop.classList.add('hidden');
}

closeBackdropBtn.addEventListener('click', hideBackdrop);
backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) {
        hideBackdrop();
    }
});

function hideDateBackdrop() {
    dateBackdrop.classList.add('hidden');
}

function openDateBackdrop(mode) {
    activeDateMode = mode;
    if (mode === 'specific') {
        dateModalTitle.textContent = 'Select a specific date';
        specificDateField.classList.remove('hidden');
        dateRangeFields.classList.add('hidden');
    } else {
        dateModalTitle.textContent = 'Select a date range';
        specificDateField.classList.add('hidden');
        dateRangeFields.classList.remove('hidden');
    }
    dateBackdrop.classList.remove('hidden');
}

closeDateModalBtn.addEventListener('click', hideDateBackdrop);
cancelDateModalBtn.addEventListener('click', hideDateBackdrop);
dateBackdrop.addEventListener('click', (event) => {
    if (event.target === dateBackdrop) {
        hideDateBackdrop();
    }
});

applyDateFilterBtn.addEventListener('click', () => {
    if (activeDateMode === 'specific') {
        const selectedDate = specificSaleDate.value;
        if (!selectedDate) {
            showBackdrop('Date required', 'Please choose a sales date.', 'error');
            return;
        }
        fetchSales('http://127.0.0.1:5000/fetchSpecificSalesReports', { saleDate: selectedDate });
    } else {
        const from = startDate.value;
        const to = endDate.value;
        if (!from || !to) {
            showBackdrop('Range required', 'Please select both start and end dates.', 'error');
            return;
        }
        if (from > to) {
            showBackdrop('Invalid range', 'Start date cannot be later than end date.', 'error');
            return;
        }
        fetchSales('http://127.0.0.1:5000/fetchSpecificSalesFromToReports', { dateFrom: from, dateTo: to });
    }
    hideDateBackdrop();
});

function arrayToCsv(array) {
    if (!Array.isArray(array) || array.length === 0) {
        return '';
    }

    const headers = Object.keys(array[0]);
    let csvContent = headers.join(',') + '\n';

    array.forEach((row) => {
        const rowValues = headers.map((header) => {
            const value = row[header];
            return typeof value === 'string' ? `"${value.replace(/"/g, '""')}"` : String(value ?? '');
        });
        csvContent += rowValues.join(',') + '\n';
    });

    return csvContent;
}

function generateAndDisplayCsv(data) {
    if (!Array.isArray(data) || data.length === 0) {
        reportResult.textContent = 'No sales data available for the selected filters.';
        reportResult.classList.add('empty-state');
        document.getElementById('downloadCsvBtn')?.remove();
        return;
    }

    const csvContent = arrayToCsv(data);
    reportResult.textContent = csvContent;
    reportResult.classList.remove('empty-state');

    const existingDownloadBtn = document.getElementById('downloadCsvBtn');
    if (existingDownloadBtn) {
        existingDownloadBtn.remove();
    }

    const downloadBtn = document.createElement('button');
    downloadBtn.id = 'downloadCsvBtn';
    downloadBtn.type = 'button';
    downloadBtn.className = 'primary-btn';
    downloadBtn.textContent = 'Download CSV';
    downloadBtn.onclick = () => downloadCsv(csvContent);
    reportResult.insertAdjacentElement('afterend', downloadBtn);
}

function downloadCsv(csvContent) {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sales_report.csv';
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showBackdrop('CSV ready', 'Your sales report CSV has been generated.', 'success');
}

function filterSalesByCustomerType(sales) {
    const customerFilter = customerTypeFilter.value;
    return sales.filter((sale) => {
        const isWalkIn = sale.isWalkIn === true || sale.soldTo === 'walk-in-customer';
        return customerFilter === 'all'
            || (customerFilter === 'walk-in' && isWalkIn)
            || (customerFilter === 'registered' && !isWalkIn);
    });
}

async function fetchSales(endpoint, params = {}) {
    try {
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(params)
        });

        if (!response.ok) {
            throw new Error('Network response was not ok');
        }

        const data = await response.json();
        if (data.status && Array.isArray(data.log)) {
            currentSalesReport = data.log;
            generateAndDisplayCsv(filterSalesByCustomerType(currentSalesReport));
        } else {
            showBackdrop('Fetch failed', data.log || data.message || 'Unable to fetch sales report.', 'error');
        }
    } catch (error) {
        console.error('Report fetch error:', error);
        showBackdrop('Fetch failed', 'An error occurred while fetching sales data.', 'error');
    }
}

customerTypeFilter.addEventListener('change', () => {
    if (currentSalesReport.length > 0) {
        generateAndDisplayCsv(filterSalesByCustomerType(currentSalesReport));
    }
});

document.getElementById('fetchAllSalesBtn').addEventListener('click', () => {
    fetchSales('http://127.0.0.1:5000/fetchAllSalesReports');
});

document.getElementById('fetchSpecificDateBtn').addEventListener('click', () => {
    openDateBackdrop('specific');
});

document.getElementById('fetchSalesFromToBtn').addEventListener('click', () => {
    openDateBackdrop('range');
});

document.getElementById('generateCSVBtn').addEventListener('click', () => {
    const dateRange = document.getElementById('dateRangeDropdown').value;
    let endpoint = '';
    let params = {};

    switch (dateRange) {
        case 'today': {
            const today = new Date().toISOString().split('T')[0];
            endpoint = 'http://127.0.0.1:5000/fetchSpecificSalesReports';
            params = { saleDate: today };
            break;
        }
        case 'thisWeek': {
            const startOfWeek = getStartOfWeek();
            const endOfWeek = getEndOfWeek();
            endpoint = 'http://127.0.0.1:5000/fetchSpecificSalesFromToReports';
            params = { dateFrom: startOfWeek, dateTo: endOfWeek };
            break;
        }
        case 'thisMonth': {
            const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
            const endOfMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString().split('T')[0];
            endpoint = 'http://127.0.0.1:5000/fetchSpecificSalesFromToReports';
            params = { dateFrom: startOfMonth, dateTo: endOfMonth };
            break;
        }
        default:
            showBackdrop('No range selected', 'Choose a date range or use the date buttons above.', 'error');
            return;
    }

    fetchSales(endpoint, params);
});

function getStartOfWeek() {
    const today = new Date();
    const firstDay = new Date(today);
    const day = today.getDay();
    firstDay.setDate(today.getDate() - day);
    return firstDay.toISOString().split('T')[0];
}

function getEndOfWeek() {
    const today = new Date();
    const lastDay = new Date(today);
    lastDay.setDate(today.getDate() + (6 - today.getDay()));
    return lastDay.toISOString().split('T')[0];
}

async function fetchUserData() {
    const token = localStorage.getItem('token');
    if (!token) {
        showBackdrop('Authentication required', 'Please sign in again.', 'error');
        setTimeout(() => {
            window.location.href = '/templates/index.html';
        }, 1200);
        return;
    }

    try {
        const response = await fetch('http://127.0.0.1:5000/profile', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const result = await response.json();
        if (result.status) {
            const currentHour = new Date().getHours();
            const greeting = currentHour < 12 ? 'Good Morning' : currentHour < 18 ? 'Good Afternoon' : 'Good Evening';
            document.getElementById('greeting').textContent = `${greeting}, ${result.userName || 'Admin'}`;
            document.getElementById('user-info').textContent = `Logged in as: ${result.userName || 'User'}`;
        } else {
            showBackdrop('Session expired', result.log || 'Your session has expired.', 'error');
            setTimeout(() => {
                window.location.href = '/templates/index.html';
            }, 1200);
        }
    } catch (error) {
        console.error('Profile fetch error:', error);
        showBackdrop('Profile error', 'Unable to load your session.', 'error');
    }
}

document.getElementById('logoutBtn').addEventListener('click', function() {
    localStorage.removeItem('token');
    window.location.href = '/templates/index.html';
});

window.goHome = function() {
    window.location.href = '/templates/usersDashboard.html';
};

fetchUserData();
