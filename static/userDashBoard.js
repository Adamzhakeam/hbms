const modules = [
  {
    title: 'Customers',
    description: 'Manage customer records, contacts, and account details.',
    icon: 'people',
    href: '/templates/customer.html',
    type: 'Sales'
  },
  {
    title: 'Products',
    description: 'Monitor stock levels, product info, and inventory updates.',
    icon: 'inventory_2',
    href: '/templates/products.html',
    type: 'Inventory'
  },
  {
    title: 'Categories',
    description: 'Organize inventory by category and product grouping.',
    icon: 'category',
    href: '/templates/category.html',
    type: 'Inventory'
  },
  {
    title: 'Units',
    description: 'Track unit types and product measurements.',
    icon: 'straighten',
    href: '/templates/units.html',
    type: 'Inventory'
  },
  {
    title: 'Roles',
    description: 'Define role permissions and user access groups.',
    icon: 'admin_panel_settings',
    href: '/templates/roles.html',
    type: 'Access'
  },
  {
    title: 'Users',
    description: 'Create and manage staff profiles, accounts, and roles.',
    icon: 'group',
    href: '/templates/users.html',
    type: 'Access'
  },
  {
    title: 'Sales',
    description: 'Create new sales and capture customer transactions.',
    icon: 'point_of_sale',
    href: '/templates/sales.html',
    type: 'Sales'
  },
  {
    title: 'Cash drawer',
    description: 'Record opening and closing cash amounts within the configured time windows.',
    icon: 'local_atm',
    href: '/templates/cashDrawer.html',
    type: 'Finance'
  },
  {
    title: 'Sales details',
    description: 'View revenue details, transaction logs, and records.',
    icon: 'receipt_long',
    href: '/templates/salesDetails.html',
    type: 'Sales'
  },
  {
    title: 'Product sales',
    description: 'Track product-level sales performance and summaries.',
    icon: 'analytics',
    href: '/templates/productSales.html',
    type: 'Sales'
  },
  {
    title: 'Generate invoice',
    description: 'Create and issue professional customer invoices.',
    icon: 'description',
    href: '/templates/generateInvoice.html',
    type: 'Finance'
  },
  {
    title: 'Expenses',
    description: 'Record and monitor business operating costs.',
    icon: 'payments',
    href: '/templates/expenses.html',
    type: 'Finance'
  },
  {
    title: 'Reports',
    description: 'Review business insights and summary reports.',
    icon: 'bar_chart',
    href: '/templates/reports.html',
    type: 'Reports'
  },
  {
    title: 'Credits',
    description: 'Manage customer credits and payment plans.',
    icon: 'credit_score',
    href: '/templates/credits.html',
    type: 'Finance'
  },
  {
    title: 'Debtors',
    description: 'Track outstanding balances and debtor follow-up.',
    icon: 'account_balance',
    href: '/templates/debtors.html',
    type: 'Finance'
  },
  {
    title: 'Tickets',
    description: 'Track customer or internal support issues and requests.',
    icon: 'confirmation_number',
    href: '/templates/tickets.html',
    type: 'Support'
  },
  {
    title: 'Profile',
    description: 'Update account details and view your profile status.',
    icon: 'person',
    href: '/templates/profile.html',
    type: 'Account'
  },
  {
    title: 'Password reset',
    description: 'Reset or recover access credentials securely.',
    icon: 'lock_reset',
    href: '/templates/passwordReset.html',
    type: 'Account'
  },
  {
    title: 'Reset password',
    description: 'Open the password reset flow for user self-service.',
    icon: 'vpn_key',
    href: '/templates/resetPassword.html',
    type: 'Account'
  },
  {
    title: 'Admin dashboard',
    description: 'View overall system performance and administration tools.',
    icon: 'speed',
    href: '/templates/adminDashboard.html',
    type: 'Overview'
  },
  {
    title: 'Product details',
    description: 'Inspect detailed product records and product actions.',
    icon: 'info',
    href: '/templates/productDetails.html',
    type: 'Inventory'
  }
];

function renderModules() {
  const grid = document.getElementById('moduleGrid');
  if (!grid) return;

  grid.innerHTML = modules.map((module) => `
    <article class="module-card">
      <div class="module-card-top">
        <span class="module-icon">${module.icon}</span>
        <span class="module-type">${module.type}</span>
      </div>
      <div>
        <h4>${module.title}</h4>
      </div>
      <p>${module.description}</p>
      <a href="${module.href}">Open</a>
    </article>
  `).join('');
}

async function fetchProfile() {
  const token = localStorage.getItem('token');
  if (!token) {
    window.location.href = '/templates/index.html';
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
    if (!result || !result.status) {
      window.location.href = '/templates/index.html';
      return;
    }

    const userName = result.userName || 'User';
    const role = result.role || 'Administrator';
    const hour = new Date().getHours();

    const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

    const userNameEl = document.getElementById('userName');
    const userRoleEl = document.getElementById('userRole');
    const greetingTextEl = document.getElementById('greetingText');
    const roleBadgeEl = document.getElementById('roleBadge');

    if (userNameEl) userNameEl.textContent = userName;
    if (userRoleEl) userRoleEl.textContent = role;
    if (greetingTextEl) greetingTextEl.textContent = greeting;
    if (roleBadgeEl) roleBadgeEl.textContent = role;
  } catch (error) {
    console.error('Error fetching profile:', error);
    window.location.href = '/templates/index.html';
  }
}

function bindLogout() {
  const logoutButtons = [
    document.getElementById('logoutBtn'),
    document.getElementById('logoutTopBtn')
  ];

  logoutButtons.forEach((button) => {
    if (!button) return;
    button.addEventListener('click', () => {
      localStorage.removeItem('token');
      window.location.href = '/templates/index.html';
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  renderModules();
  bindLogout();
  fetchProfile();
});


