document.addEventListener('DOMContentLoaded', () => {
    const fetchAllSalesBtn = document.getElementById('fetchAllSalesBtn');
    const fetchSpecificSalesBtn = document.getElementById('fetchSpecificSalesBtn');
    const fetchSalesFromToBtn = document.getElementById('fetchSalesFromToBtn');
    const salesTableBody = document.getElementById('salesTableBody');
    const salesFilterDropdown = document.getElementById('salesFilterDropdown');
    const customerTypeFilter = document.getElementById('customerTypeFilter');
    const totalExpectedAmountElem = document.getElementById('totalExpectedAmount');
    const totalAmountPaidElem = document.getElementById('totalAmountPaid');
    const backdrop = document.getElementById('backdrop');
    const backdropTitle = document.getElementById('backdropTitle');
    const backdropMessage = document.getElementById('backdropMessage');
    const backdropIcon = document.getElementById('backdropIcon');
    const closeBackdropBtn = document.getElementById('closeBackdropBtn');
    const dateBackdrop = document.getElementById('dateBackdrop');
    const dateModalTitle = document.getElementById('dateModalTitle');
    const specificSaleDate = document.getElementById('specificSaleDate');
    const dateFromInput = document.getElementById('dateFromInput');
    const dateToInput = document.getElementById('dateToInput');
    const specificDateField = document.getElementById('specificDateField');
    const dateRangeFields = document.getElementById('dateRangeFields');
    const cancelDateModalBtn = document.getElementById('cancelDateModalBtn');
    const closeDateModalBtn = document.getElementById('closeDateModalBtn');
    const applyDateFilterBtn = document.getElementById('applyDateFilterBtn');
    let activeDateFilterMode = 'specific';
    let currentSales = [];

    function formatMoney(value) {
        const amount = Number(value || 0);
        return new Intl.NumberFormat('en-UG', {
            style: 'currency',
            currency: 'UGX',
            maximumFractionDigits: 2
        }).format(amount);
    }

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
        activeDateFilterMode = mode;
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
        if (activeDateFilterMode === 'specific') {
            const saleDate = specificSaleDate.value;
            if (!saleDate) {
                showBackdrop('Date required', 'Please choose a sales date.', 'error');
                return;
            }
            fetchSales('http://127.0.0.1:5000/fetchSpecificSales', { saleDate });
        } else {
            const dateFrom = dateFromInput.value;
            const dateTo = dateToInput.value;

            if (!dateFrom || !dateTo) {
                showBackdrop('Date range required', 'Please select both start and end dates.', 'error');
                return;
            }

            if (dateFrom > dateTo) {
                showBackdrop('Invalid range', 'Start date cannot be later than end date.', 'error');
                return;
            }

            fetchSales('http://127.0.0.1:5000/fetchSpecificSalesFromTo', { dateFrom, dateTo });
        }

        hideDateBackdrop();
    });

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

    document.getElementById('logoutBtn').addEventListener('click', () => {
        localStorage.removeItem('token');
        window.location.href = '/templates/index.html';
    });

    function fetchSales(endpoint, payload) {
        fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload || {})
        })
        .then(response => response.json())
        .then(data => {
            if (data.status && Array.isArray(data.log)) {
                currentSales = data.log;
                renderFilteredSales();
            } else {
                showBackdrop('Fetch failed', data.log || 'Unable to load sales.', 'error');
            }
        })
        .catch(error => {
            console.error('Error fetching sales:', error);
            showBackdrop('Fetch failed', 'Network error while fetching sales.', 'error');
        });
    }

    function renderFilteredSales() {
        const customerFilter = customerTypeFilter.value;
        const filteredSales = currentSales.filter((sale) => {
            const isWalkIn = sale.isWalkIn === true || sale.soldTo === 'walk-in-customer';
            return customerFilter === 'all'
                || (customerFilter === 'walk-in' && isWalkIn)
                || (customerFilter === 'registered' && !isWalkIn);
        });
        displaySales(filteredSales);
        calculateTotals(filteredSales);
    }

    function displaySales(sales) {
        salesTableBody.innerHTML = '';

        if (!Array.isArray(sales) || sales.length === 0) {
            salesTableBody.innerHTML = '<tr><td colspan="7" class="empty-state">No sales found.</td></tr>';
            return;
        }

        sales.forEach((sale) => {
            const row = document.createElement('tr');
            const paymentStatus = (sale.paymentStatus || 'Pending').toLowerCase();
            const statusClass = paymentStatus.includes('paid') || paymentStatus.includes('completed') ? 'paid' : paymentStatus.includes('pending') || paymentStatus.includes('due') ? 'pending' : 'failed';

            row.innerHTML = `
                <td>${sale.soldToName || (sale.isWalkIn ? 'Walk-in Customer' : 'Unknown Customer')}</td>
                <td>${sale.soldBy || '—'}</td>
                <td>${sale.numberOfItemsSold || 0}</td>
                <td>${formatMoney(sale.grandTotal)}</td>
                <td>${formatMoney(sale.amountPaid)}</td>
                <td>${sale.paymentType || '—'}</td>
                <td><span class="badge ${statusClass}">${sale.paymentStatus || 'Pending'}</span></td>
            `;
            salesTableBody.appendChild(row);
        });
    }

    function calculateTotals(sales) {
        let totalExpected = 0;
        let totalPaid = 0;

        sales.forEach((sale) => {
            totalExpected += Number(sale.grandTotal || 0);
            totalPaid += Number(sale.amountPaid || 0);
        });

        totalExpectedAmountElem.textContent = formatMoney(totalExpected);
        totalAmountPaidElem.textContent = formatMoney(totalPaid);
    }

    fetchAllSalesBtn.addEventListener('click', () => {
        fetchSales('http://127.0.0.1:5000/fetchAllSales');
    });

    fetchSpecificSalesBtn.addEventListener('click', () => {
        openDateBackdrop('specific');
    });

    fetchSalesFromToBtn.addEventListener('click', () => {
        openDateBackdrop('range');
    });

    salesFilterDropdown.addEventListener('change', (event) => {
        const filterOption = event.target.value;

        if (filterOption === 'today') {
            const today = new Date().toISOString().split('T')[0];
            fetchSales('http://127.0.0.1:5000/fetchSpecificSales', { saleDate: today });
        } else if (filterOption === 'thisMonth') {
            const date = new Date();
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const dateFrom = `${year}-${month}-01`;
            const dateTo = new Date(year, date.getMonth() + 1, 0).toISOString().split('T')[0];
            fetchSales('http://127.0.0.1:5000/fetchSpecificSalesFromTo', { dateFrom, dateTo });
        } else {
            fetchSales('http://127.0.0.1:5000/fetchAllSales');
        }
    });

    customerTypeFilter.addEventListener('change', renderFilteredSales);

    fetchUserData();
    fetchSales('http://127.0.0.1:5000/fetchAllSales');
});
