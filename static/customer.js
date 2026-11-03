document.addEventListener('DOMContentLoaded', () => {
    const registerCustomerForm = document.getElementById('registerCustomerForm');
    const refreshCustomersBtn = document.getElementById('refreshCustomersBtn');
    const backdrop = document.getElementById('backdrop');
    const backdropTitle = document.getElementById('backdropTitle');
    const backdropMessage = document.getElementById('backdropMessage');
    const backdropIcon = document.getElementById('backdropIcon');
    const closeBackdropBtn = document.getElementById('closeBackdropBtn');
    const customersTableBody = document.getElementById('customersTableBody');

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

    async function fetchUserData() {
        const token = localStorage.getItem('token');

        if (!token) {
            showBackdrop('Authentication required', 'User not authenticated. Please sign in again.', 'error');
            setTimeout(() => {
                window.location.href = '/templates/index.html';
            }, 1200);
            return;
        }

        try {
            const response = await fetch('http://127.0.0.1:5000/profile', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            const result = await response.json();
            if (result.status) {
                const name = result.userName || 'Customer Desk';
                document.getElementById('userName').textContent = name;
                document.getElementById('role').textContent = result.role || 'Administrator';

                const currentHour = new Date().getHours();
                const greeting = currentHour < 12 ? 'Good Morning' : currentHour < 18 ? 'Good Afternoon' : 'Good Evening';
                document.getElementById('greeting').textContent = greeting;
                document.getElementById('user-info').textContent = `Logged in as: ${name}`;
            } else {
                showBackdrop('Session expired', result.log || 'Your session is invalid. Please log in again.', 'error');
                setTimeout(() => {
                    window.location.href = '/templates/index.html';
                }, 1200);
            }
        } catch (error) {
            console.error('Error fetching user profile:', error);
            showBackdrop('Profile error', 'Failed to fetch user data. Please try again.', 'error');
            setTimeout(() => {
                window.location.href = '/templates/index.html';
            }, 1400);
        }
    }

    function goHome() {
        window.location.href = '/templates/usersDashboard.html';
    }

    document.getElementById('logoutBtn').addEventListener('click', () => {
        localStorage.removeItem('token');
        window.location.href = '/templates/index.html';
    });

    async function fetchAllCustomers() {
        try {
            const response = await fetch('http://127.0.0.1:5000/fetchAllCustomers', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            const data = await response.json();
            if (data.status) {
                displayCustomers(data.log || []);
            } else {
                showBackdrop('Customer list error', data.log || 'Unable to load customers.', 'error');
            }
        } catch (error) {
            console.error('Error fetching customers:', error);
            showBackdrop('Customer list error', 'Failed to fetch customer records.', 'error');
        }
    }

    function formatOthers(value) {
        if (!value) return '—';
        if (typeof value === 'object') {
            return JSON.stringify(value);
        }
        return value;
    }

    function displayCustomers(customers) {
        customersTableBody.innerHTML = '';

        if (!Array.isArray(customers) || customers.length === 0) {
            customersTableBody.innerHTML = '<tr><td colspan="5" class="empty-state">No customers found.</td></tr>';
            return;
        }

        customers.forEach((customer) => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${customer.customerId || '—'}</td>
                <td>${customer.customerName || '—'}</td>
                <td>${customer.customerPhoneNumber || '—'}</td>
                <td>${customer.customerLocation || '—'}</td>
                <td>${formatOthers(customer.others)}</td>
            `;
            customersTableBody.appendChild(row);
        });
    }

    if (registerCustomerForm) {
        registerCustomerForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            const formData = new FormData(registerCustomerForm);
            const payload = {
                others: {
                    userName: localStorage.getItem('userName') || 'changhong'
                }
            };

            formData.forEach((value, key) => {
                payload[key] = value;
            });

            try {
                const response = await fetch('http://127.0.0.1:5000/registerCustomer', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(payload)
                });

                const data = await response.json();
                if (data.status) {
                    showBackdrop('Success', 'Customer registered successfully.', 'success');
                    registerCustomerForm.reset();
                    fetchAllCustomers();
                } else {
                    showBackdrop('Registration failed', data.log || 'Customer could not be registered.', 'error');
                }
            } catch (error) {
                console.error('Error registering customer:', error);
                showBackdrop('Registration failed', 'Network error while registering the customer.', 'error');
            }
        });
    }

    if (refreshCustomersBtn) {
        refreshCustomersBtn.addEventListener('click', fetchAllCustomers);
    }

    fetchUserData();
    fetchAllCustomers();
});
