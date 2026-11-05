document.addEventListener('DOMContentLoaded', () => {
    const createRoleForm = document.getElementById('createRoleForm');
    const rolesTableBody = document.getElementById('rolesTableBody');
    const backdrop = document.getElementById('backdrop');
    const backdropTitle = document.getElementById('backdropTitle');
    const backdropMessage = document.getElementById('backdropMessage');
    const backdropIcon = document.getElementById('backdropIcon');
    const closeBackdropBtn = document.getElementById('closeBackdropBtn');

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
                const userName = result.userName || 'User';
                const currentHour = new Date().getHours();
                const greeting = currentHour < 12 ? 'Good Morning' : currentHour < 18 ? 'Good Afternoon' : 'Good Evening';
                document.getElementById('greeting').textContent = greeting;
                document.getElementById('user-info');
            } else {
                showBackdrop('Session expired', result.log || 'Your session is invalid.', 'error');
                setTimeout(() => {
                    window.location.href = '/templates/index.html';
                }, 1200);
            }
        } catch (error) {
            console.error('Error fetching user profile:', error);
            showBackdrop('Profile error', 'Unable to fetch profile data.', 'error');
            setTimeout(() => {
                window.location.href = '/templates/index.html';
            }, 1200);
        }
    }

    function goHome() {
        window.location.href = '/templates/usersDashboard.html';
    }

    document.getElementById('logoutBtn').addEventListener('click', () => {
        localStorage.removeItem('token');
        window.location.href = '/templates/index.html';
    });

    createRoleForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const role = document.getElementById('role').value.trim();
        if (!role) {
            showBackdrop('Missing field', 'Please enter a role name.', 'error');
            return;
        }

        const token = localStorage.getItem('token');
        if (!token) {
            showBackdrop('Authentication required', 'Please sign in again.', 'error');
            setTimeout(() => {
                window.location.href = '/templates/index.html';
            }, 1200);
            return;
        }

        const payload = {
            role,
            others: {
                userName: localStorage.getItem('userName') || 'system'
            }
        };

        try {
            const response = await fetch('http://127.0.0.1:5000/createRole', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify(payload)
            });

            const data = await response.json();
            if (data.status) {
                showBackdrop('Success', 'Role created successfully.', 'success');
                createRoleForm.reset();
                fetchAllRoles();
            } else {
                showBackdrop('Create failed', data.log || 'Unable to create the role.', 'error');
            }
        } catch (error) {
            console.error('Error creating role:', error);
            showBackdrop('Create failed', 'Network error while creating the role.', 'error');
        }
    });

    async function fetchAllRoles() {
        try {
            const response = await fetch('http://127.0.0.1:5000/fetchAllRoles', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            const data = await response.json();
            if (data.status) {
                displayRoles(data.log || []);
            } else {
                showBackdrop('Fetch failed', data.log || 'Unable to load roles.', 'error');
            }
        } catch (error) {
            console.error('Error fetching roles:', error);
            showBackdrop('Fetch failed', 'Unable to load role records.', 'error');
        }
    }

    function displayRoles(roles) {
        rolesTableBody.innerHTML = '';

        if (!Array.isArray(roles) || roles.length === 0) {
            rolesTableBody.innerHTML = '<tr><td colspan="3" class="empty-state">No roles available.</td></tr>';
            return;
        }

        roles.forEach((role) => {
            const row = document.createElement('tr');
            const roleId = role.roleId || role.id || '—';
            const roleName = role.role || '—';
            const others = role.others ? JSON.stringify(role.others) : '—';

            row.innerHTML = `
                <td>${roleId}</td>
                <td>${roleName}</td>
                <td>${others}</td>
            `;
            rolesTableBody.appendChild(row);
        });
    }

    fetchUserData();
    fetchAllRoles();
});
