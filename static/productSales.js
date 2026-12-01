document.addEventListener('DOMContentLoaded', () => {
    const fetchSpecificSalesBtn = document.getElementById('fetchSpecificProductSalesBtn');
    const fetchSalesFromToBtn = document.getElementById('fetchProductSalesFromToBtn');
    const salesTableBody = document.getElementById('salesTableBody');
    const userName = document.getElementById('userName');
    const mainRole = document.getElementById('mainRole');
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

    function getUserProfile() {
        const token = localStorage.getItem('token');
        if (!token) {
            window.location.href = '/templates/index.html';
            return;
        }

        fetch('http://127.0.0.1:5000/profile', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        })
        .then(response => response.json())
        .then(data => {
            if (data.status) {
                userName.textContent = data.userName || 'User';
                mainRole.textContent = data.role ? `• ${data.role}` : '';
            } else {
                showNotice('Session expired', data.log || 'Please sign in again.', 'error');
                setTimeout(() => {
                    window.location.href = '/templates/index.html';
                }, 1200);
            }
        })
        .catch(() => {
            showNotice('Profile error', 'Unable to load profile information.', 'error');
        });
    }

    document.getElementById('logout').addEventListener('click', () => {
        localStorage.removeItem('token');
        window.location.href = '/templates/index.html';
    });

    fetchSpecificSalesBtn.addEventListener('click', () => {
        const saleDate = document.getElementById('specificDate').value;
        if (!saleDate) {
            showNotice('Date required', 'Please select a specific sales date.', 'error');
            return;
        }
        fetchSales('http://127.0.0.1:5000/fetchSpecificProductSales', { saleDate });
    });

    fetchSalesFromToBtn.addEventListener('click', () => {
        const dateFrom = document.getElementById('dateFrom').value;
        const dateTo = document.getElementById('dateTo').value;
        if (!dateFrom || !dateTo) {
            showNotice('Date range required', 'Please select both start and end dates.', 'error');
            return;
        }
        fetchSales('http://127.0.0.1:5000/fetchSpecificProductSalesFromTo', { dateFrom, dateTo });
    });

    function fetchSales(endpoint, payload = {}) {
        fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        })
        .then(response => response.json())
        .then(data => {
            if (data.status) {
                fetchProductNames(data.log);
            } else {
                showNotice('Sales fetch failed', data.log || 'Unable to load product sales.', 'error');
            }
        })
        .catch((error) => {
            console.error('Error fetching sales:', error);
            showNotice('Sales fetch failed', 'Unable to fetch product sales right now.', 'error');
        });
    }

    function fetchProductNames(sales) {
        const productIds = [...new Set(sales.map(sale => sale.productId))];

        Promise.all(productIds.map(productId =>
            fetch('http://127.0.0.1:5000/fetchSpecificProductById', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ productId })
            }).then(response => response.json())
        ))
        .then(productDetails => {
            const productNamesMap = {};
            productDetails.forEach(product => {
                if (product.status && product.log && product.log[0]) {
                    const prod = product.log[0];
                    productNamesMap[prod.productId] = prod.productName;
                }
            });
            displaySales(sales, productNamesMap);
        })
        .catch((error) => {
            console.error('Error fetching product names:', error);
            showNotice('Product lookup failed', 'Unable to match sales with product names.', 'error');
        });
    }

    function displaySales(sales, productNamesMap) {
        salesTableBody.innerHTML = '';

        if (!Array.isArray(sales) || sales.length === 0) {
            salesTableBody.innerHTML = '<tr><td colspan="7" class="empty-state">No sales found for the selected period.</td></tr>';
            return;
        }

        sales.forEach(sale => {
            const productName = productNamesMap[sale.productId] || 'Unknown Product';
            const saleDetails = parseSaleDetails(sale.others);
            const unitCost = Number(saleDetails.unitCost);
            const grossProfit = saleDetails.unitCost !== undefined && saleDetails.unitCost !== null && Number.isFinite(unitCost)
                ? Number(sale.total || 0) - unitCost * Number(sale.quantity || 0)
                : null;
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${sale.saleId || '—'}</td>
                <td>${productName}</td>
                <td>${formatMoney(sale.unitPrice)}</td>
                <td>${sale.quantity || 0}</td>
                <td>${sale.units || '—'}</td>
                <td>${formatMoney(sale.total)}</td>
                <td>${grossProfit === null ? '—' : formatMoney(grossProfit)}</td>
            `;
            salesTableBody.appendChild(row);
        });
    }

    function parseSaleDetails(value) {
        if (value && typeof value === 'object') return value;
        if (typeof value !== 'string' || !value) return {};
        try {
            return JSON.parse(value);
        } catch (error) {
            console.error('Unable to parse sale details:', error);
            return {};
        }
    }

    function formatMoney(value) {
        const amount = Number(value || 0);
        return new Intl.NumberFormat('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    }

    getUserProfile();
    fetchSales('http://127.0.0.1:5000/fetchAllProductSales');
});