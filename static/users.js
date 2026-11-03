document.addEventListener('DOMContentLoaded', () => {
  const createuserBtn = document.getElementById('createuserBtn');
  const createuserModal = document.getElementById('createuserModal');
  const closeCreateModalBtn = document.getElementById('closeCreateModalBtn');
  const createuserForm = document.getElementById('createuserForm');
  const roleSelect = document.getElementById('roles');
  const logoutBtn = document.getElementById('logout');

  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      localStorage.removeItem('token');
      window.location.href = '/templates/index.html';
    });
  }

  const backdropBtn = document.getElementById('closeBackdropBtn');
  if (backdropBtn) {
    backdropBtn.addEventListener('click', hideNotice);
  }

  const backdrop = document.getElementById('backdrop');
  if (backdrop) {
    backdrop.addEventListener('click', (event) => {
      if (event.target === event.currentTarget) {
        hideNotice();
      }
    });
  }

  if (createuserBtn && createuserModal) {
    createuserBtn.addEventListener('click', () => {
      createuserModal.classList.remove('hidden');
    });
  }

  if (closeCreateModalBtn && createuserModal && createuserForm) {
    closeCreateModalBtn.addEventListener('click', () => {
      createuserModal.classList.add('hidden');
      createuserForm.reset();
    });
  }

  if (createuserModal) {
    createuserModal.addEventListener('click', (event) => {
      if (event.target === createuserModal) {
        createuserModal.classList.add('hidden');
        if (createuserForm) {
          createuserForm.reset();
        }
      }
    });
  }

  if (createuserForm && roleSelect) {
    createuserForm.addEventListener('submit', async (event) => {
      event.preventDefault();

      const formData = new FormData(createuserForm);
      const payload = {};
      formData.forEach((value, key) => {
        payload[key] = value;
      });

      if (!roleSelect.value) {
        showNotice('Missing role', 'Please select a role before creating the user.', 'error');
        return;
      }

      payload.roleId = roleSelect.value;

      try {
        const response = await fetch('http://127.0.0.1:5000/adduser', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
          body: JSON.stringify(payload),
        });

        const data = await response.json();
        if (data.status) {
          showNotice('Created', 'User created successfully.', 'success');
          createuserModal.classList.add('hidden');
          createuserForm.reset();
          fetchAllusers();
        } else {
          showNotice('Create failed', data.log || 'Unable to create user.', 'error');
        }
      } catch (error) {
        console.error('Error creating user:', error);
        showNotice('Create failed', 'Unable to create user right now.', 'error');
      }
    });
  }

  fetchProfileData();
  fetchAllRoles();
  fetchAllusers();
});

function showNotice(title, message, type = 'error') {
  const backdrop = document.getElementById('backdrop');
  const titleEl = document.getElementById('backdropTitle');
  const messageEl = document.getElementById('backdropMessage');
  const iconEl = document.getElementById('backdropIcon');

  if (!backdrop || !titleEl || !messageEl || !iconEl) {
    return;
  }

  titleEl.textContent = title;
  messageEl.textContent = message;
  backdrop.classList.remove('hidden');

  if (type === 'success') {
    iconEl.textContent = '✓';
    iconEl.style.background = 'rgba(16, 185, 129, 0.12)';
    iconEl.style.color = '#10b981';
  } else {
    iconEl.textContent = '!';
    iconEl.style.background = 'rgba(239, 68, 68, 0.12)';
    iconEl.style.color = '#ef4444';
  }
}

function hideNotice() {
  const backdrop = document.getElementById('backdrop');
  if (backdrop) {
    backdrop.classList.add('hidden');
  }
}

function goHome() {
  window.location.href = '/templates/usersDashboard.html';
}

async function fetchProfileData() {
  const token = localStorage.getItem('token');
  if (!token) {
    showNotice('Not authenticated', 'Please log in again.', 'error');
    window.location.href = '/templates/index.html';
    return;
  }

  try {
    const response = await fetch('http://127.0.0.1:5000/profile', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const result = await response.json();
    if (result.status) {
      const greetingEl = document.getElementById('greeting');
      const userNameEl = document.getElementById('userName');
      const userRoleEl = document.getElementById('userRole');
      const profileNameEl = document.getElementById('profileName');
      const profileRoleEl = document.getElementById('profileRole');

      const hour = new Date().getHours();
      const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

      if (greetingEl) greetingEl.textContent = greeting;
      if (userNameEl) userNameEl.textContent = result.userName;
      if (userRoleEl) userRoleEl.textContent = result.role || 'User';
      if (profileNameEl) profileNameEl.textContent = result.userName;
      if (profileRoleEl) profileRoleEl.textContent = result.role || 'User';
    } else {
      showNotice('Session expired', result.log || 'Please log in again.', 'error');
      window.location.href = '/templates/index.html';
    }
  } catch (error) {
    console.error('Error fetching profile:', error);
    showNotice('Profile error', 'Failed to fetch user profile.', 'error');
    window.location.href = '/templates/index.html';
  }
}

async function fetchAllRoles() {
  try {
    const response = await fetch('http://127.0.0.1:5000/fetchAllRoles', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('token')}`,
      },
    });

    const data = await response.json();
    const roleSelect = document.getElementById('roles');
    if (data.status && roleSelect) {
      roleSelect.innerHTML = '<option value="">Select a role</option>';
      data.log.forEach((role) => {
        const option = document.createElement('option');
        option.value = role.roleId;
        option.textContent = role.role;
        roleSelect.appendChild(option);
      });
    } else if (roleSelect) {
      roleSelect.innerHTML = '<option value="">Select a role</option>';
      showNotice('Roles unavailable', data.log || 'Unable to load roles.', 'error');
    }
  } catch (error) {
    console.error('Error fetching roles:', error);
    showNotice('Roles unavailable', 'Unable to load roles right now.', 'error');
  }
}

async function fetchAllusers() {
  try {
    const response = await fetch('http://127.0.0.1:5000/fetchAllusers', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('token')}`,
      },
    });

    const data = await response.json();
    const userTableBody = document.getElementById('userTableBody');

    if (data.status) {
      displayusers(data.log);
    } else if (userTableBody) {
      userTableBody.innerHTML = '<tr><td colspan="4" class="empty-state">No users found.</td></tr>';
      showNotice('Users unavailable', data.log || 'Unable to fetch user records.', 'error');
    }
  } catch (error) {
    console.error('Error fetching users:', error);
    showNotice('Users unavailable', 'Unable to load users right now.', 'error');
  }
}

function displayusers(users) {
  const userTableBody = document.getElementById('userTableBody');
  if (!userTableBody) {
    return;
  }

  userTableBody.innerHTML = '';

  if (!Array.isArray(users) || users.length === 0) {
    userTableBody.innerHTML = '<tr><td colspan="4" class="empty-state">No users found.</td></tr>';
    return;
  }

  users.forEach((user) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${user.userName}</td>
      <td>${user.phoneNumber}</td>
      <td id="role_${user.userId}">Loading...</td>
      <td>
        <button class="action-btn-danger" type="button" onclick="revokeuser('${user.phoneNumber}')">Revoke</button>
      </td>
    `;
    userTableBody.appendChild(row);

    fetchRoleById(user.roleId)
      .then((role) => {
        const roleCell = document.getElementById(`role_${user.userId}`);
        if (roleCell) {
          roleCell.textContent = role || 'Role not found';
        }
      })
      .catch(() => {
        const roleCell = document.getElementById(`role_${user.userId}`);
        if (roleCell) {
          roleCell.textContent = 'Role error';
        }
      });
  });
}

async function fetchRoleById(roleId) {
  const response = await fetch('http://127.0.0.1:5000/fetchRole', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${localStorage.getItem('token')}`,
    },
    body: JSON.stringify({ roleId: roleId }),
  });

  const data = await response.json();
  if (data.status && Array.isArray(data.log) && data.log.length > 0) {
    return data.log[0].role;
  }
  return null;
}

async function revokeuser(phoneNumber) {
  try {
    const response = await fetch('http://127.0.0.1:5000/revokeuser', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('token')}`,
      },
      body: JSON.stringify({ phoneNumber: phoneNumber }),
    });

    const data = await response.json();
    if (data.status) {
      showNotice('Revoked', 'User access was revoked successfully.', 'success');
      fetchAllusers();
    } else {
      showNotice('Revocation failed', data.log || 'Unable to revoke user access.', 'error');
    }
  } catch (error) {
    console.error('Error revoking user:', error);
    showNotice('Revocation failed', 'Unable to revoke user access right now.', 'error');
  }
}
