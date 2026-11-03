const token = localStorage.getItem('token');

if (!token) {
    window.location.href = '../templates/index.html';
}

function showNotice(title, message, type = 'error') {
    const backdrop = document.getElementById('backdrop');
    const titleEl = document.getElementById('backdropTitle');
    const messageEl = document.getElementById('backdropMessage');
    const iconEl = document.getElementById('backdropIcon');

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
    document.getElementById('backdrop').classList.add('hidden');
}

function fetchUserProfile() {
    $.ajax({
        url: 'http://127.0.0.1:5000/profile',
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`
        },
        success: function(response) {
            if (response.status) {
                $('#userName').text(`${response.userName || 'User'}`);
                $('#userRole').text(`Role: ${response.role || 'User'}`);
            } else {
                showNotice('Session expired', response.log || 'Please sign in again.', 'error');
                setTimeout(() => {
                    window.location.href = '../templates/index.html';
                }, 1200);
            }
        },
        error: function(jqXHR, textStatus, errorThrown) {
            console.error('Error fetching user profile:', textStatus, errorThrown);
            showNotice('Profile error', 'Unable to load your session right now.', 'error');
        }
    });
}

$(document).ready(function () {
    fetchUserProfile();

    $('.searchable-dropdown').select2({
        placeholder: 'Search or select',
        allowClear: true
    });

    fetchCustomers();
    fetchProducts();

    $('#customer').on('change', function () {
        const hasCustomer = !!$(this).val();
        $('#manualCustomer').toggleClass('hidden', hasCustomer);

        if (hasCustomer) {
            $('#customerName, #customerPhone').val('');
        }
    });

    document.getElementById('closeBackdropBtn').addEventListener('click', hideNotice);
    document.getElementById('backdrop').addEventListener('click', function (event) {
        if (event.target === this) {
            hideNotice();
        }
    });

    document.getElementById('logoutBtn').addEventListener('click', function () {
        localStorage.removeItem('token');
        window.location.href = '../templates/index.html';
    });
});

let invoiceItems = [];

function fetchCustomers() {
    $.post('http://127.0.0.1:5000/fetchAllCustomers', function(response) {
        if (response.status && Array.isArray(response.log)) {
            const customerDropdown = $('#customer');
            customerDropdown.empty().append('<option value="">Select customer or add new</option>');
            response.log.forEach(customer => {
                customerDropdown.append(`<option value="${customer.customerId}">${customer.customerName} - ${customer.customerPhoneNumber}</option>`);
            });
            customerDropdown.trigger('change');
        } else {
            console.error('Invalid response format from fetchAllCustomers:', response);
        }
    }).fail(function(jqXHR, textStatus, errorThrown) {
        console.error('Error fetching customers:', textStatus, errorThrown);
        showNotice('Customer load failed', 'Unable to load customer list.', 'error');
    });
}

function fetchProducts() {
    $.post('http://127.0.0.1:5000/fetchAllProducts', function(response) {
        if (response.status && Array.isArray(response.log)) {
            const productDropdown = $('#product');
            productDropdown.empty().append('<option value="">Select product</option>');
            response.log.forEach(product => {
                productDropdown.append(`<option value="${product.productId}" data-price="${product.productSalePrice}">${product.productName}</option>`);
            });
        } else {
            console.error('Invalid response format from fetchAllProducts:', response);
        }
    }).fail(function(jqXHR, textStatus, errorThrown) {
        console.error('Error fetching products:', textStatus, errorThrown);
        showNotice('Product load failed', 'Unable to load product list.', 'error');
    });
}

function updateInvoiceTable() {
    const tbody = $('#invoiceTable tbody');
    tbody.empty();
    let totalAmount = 0;

    if (invoiceItems.length === 0) {
        tbody.append('<tr><td colspan="5" class="empty-state">No products added yet.</td></tr>');
        $('#totalAmount').text('UGX 0.00');
        $('#summaryItems').text('0');
        return;
    }

    invoiceItems.forEach((item, index) => {
        totalAmount += item.total;
        tbody.append(`
            <tr>
                <td>${item.productName}</td>
                <td>${item.quantity}</td>
                <td>${formatMoney(item.price)}</td>
                <td>${formatMoney(item.total)}</td>
                <td><button class="remove-btn" type="button" onclick="removeItem(${index})">Remove</button></td>
            </tr>
        `);
    });

    $('#summaryItems').text(invoiceItems.length);
    $('#totalAmount').text(formatMoney(totalAmount));
}

function formatMoney(value) {
    const amount = Number(value || 0);
    return new Intl.NumberFormat('en-UG', {
        style: 'currency',
        currency: 'UGX',
        maximumFractionDigits: 2
    }).format(amount);
}

function addProduct() {
    const productId = $('#product').val();
    const productName = $('#product option:selected').text();
    const price = parseFloat($('#product option:selected').attr('data-price')) || 0;
    const quantity = parseInt($('#quantity').val()) || 1;

    if (!productId) {
        showNotice('Select a product', 'Please choose a product to add to the invoice.', 'error');
        return;
    }

    const total = price * quantity;
    invoiceItems.push({ productId, productName, quantity, price, total });
    updateInvoiceTable();
    $('#quantity').val(1);
    $('#product').val('').trigger('change');
}

function removeItem(index) {
    invoiceItems.splice(index, 1);
    updateInvoiceTable();
}

function generateInvoice() {
    const customer = $('#customer').val();
    const customerName = $('#customerName').val().trim();
    const customerPhone = $('#customerPhone').val().trim();

    if (!customer && (!customerName || !customerPhone)) {
        showNotice('Customer required', 'Please select an existing customer or enter a new customer name and phone number.', 'error');
        return;
    }

    if (invoiceItems.length === 0) {
        showNotice('No items', 'Please add at least one product to the invoice.', 'error');
        return;
    }

    const invoiceData = {
        customer: {
            name: customer ? $('#customer option:selected').text().split(' - ')[0].trim() : customerName,
            phone: customer ? $('#customer option:selected').text().split(' - ')[1]?.trim() || '' : customerPhone
        },
        items: invoiceItems,
        totalAmount: parseFloat($('#totalAmount').text().replace(/[^\d.-]/g, '')) || 0
    };

    $('#summaryCustomer').text(invoiceData.customer.name || 'Manual');

    try {
        const wb = XLSX.utils.book_new();
        const data = [
            ['Invoice for:', invoiceData.customer.name || 'N/A'],
            ['Customer Phone:', invoiceData.customer.phone || 'N/A'],
            [],
            ['Product', 'Quantity', 'Price', 'Total']
        ];

        invoiceData.items.forEach(item => {
            data.push([item.productName, item.quantity, item.price, item.total]);
        });

        data.push([], ['Total Amount', invoiceData.totalAmount]);

        const ws = XLSX.utils.aoa_to_sheet(data);
        XLSX.utils.book_append_sheet(wb, ws, 'Invoice');

        const fileName = `Invoice_${(invoiceData.customer.name || 'Customer').replace(/\s+/g, '_')}_${invoiceData.customer.phone || 'NoPhone'}.xlsx`;
        XLSX.writeFile(wb, fileName);

        showNotice('Invoice ready', 'The Excel invoice file was generated successfully.', 'success');
    } catch (error) {
        console.error('Error generating invoice:', error);
        showNotice('Generation failed', 'Error generating invoice. Check the console for details.', 'error');
    }
}