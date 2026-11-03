document.addEventListener('DOMContentLoaded', () => {
    fetchAllProducts(1);
    const searchInput = document.getElementById('searchInput');
    searchInput.addEventListener('input', debounce(searchProducts, 300));

    document.getElementById('closeBackdropBtn').addEventListener('click', hideNotice);
    document.getElementById('backdrop').addEventListener('click', (event) => {
        if (event.target === event.currentTarget) {
            hideNotice();
        }
    });

    const logoutBtn = document.getElementById('logout');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('token');
            window.location.href = '../templates/index.html';
        });
    }
});

let currentPage = 1;
let selectedProducts = [];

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

async function fetchAllProducts(page) {
    try {
        const response = await fetch('http://127.0.0.1:5000/fetchAllProducts', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ page: page, limit: 4 })
        });
        const data = await response.json();

        if (data.status) {
            populateTable(data.log);
            currentPage = page;
        } else {
            showNotice('Load failed', data.log || 'Unable to load products.', 'error');
        }
    } catch (error) {
        console.error('Error fetching products:', error);
        showNotice('Load failed', 'Unable to load products at the moment.', 'error');
    }
}

function populateTable(products) {
    const tableBody = document.getElementById('productTableBody');
    tableBody.innerHTML = '';

    if (!Array.isArray(products) || products.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="6" class="empty-state">No products found.</td></tr>';
        return;
    }

    products.forEach(product => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${product.productName}</td>
            <td>${product.productSerialNumber}</td>
            <td>${product.productCategory}</td>
            <td>${product.productQuantity}</td>
            <td>${product.productSalePrice}</td>
            <td>
                <button class="action-btn" type="button" onclick="openEditModal('${product.productId}')">Edit</button>
                <button class="select-btn" type="button" onclick="selectProduct('${product.productId}', '${product.productName}', '${product.productCategory}', '${product.units}')">Select</button>
            </td>
        `;
        tableBody.appendChild(row);
    });
}

function fetchNextPage() {
    fetchAllProducts(currentPage + 1);
}

async function searchProducts() {
    const query = document.getElementById('searchInput').value.trim().toLowerCase();
    const searchType = document.querySelector('input[name="searchType"]:checked').value;

    if (!query) {
        showNotice('Search required', 'Please enter a search term.', 'error');
        return;
    }

    let endpoint, payload;
    if (searchType === 'name') {
        endpoint = 'http://127.0.0.1:5000/fetchSpecificProduct';
        payload = { productName: query };
    } else if (searchType === 'serialNumber') {
        endpoint = 'http://127.0.0.1:5000/fetchSpecificProductByPertNumber';
        payload = { productSerialNumber: query };
    } else if (searchType === 'category') {
        endpoint = 'http://127.0.0.1:5000/fetchSpecificProductByCategory';
        payload = { productCategory: query };
    }

    try {
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        const data = await response.json();
        if (data.status) {
            populateTable(data.log);
        } else {
            showNotice('Search failed', data.log || 'No matches found.', 'error');
        }
    } catch (error) {
        console.error('Error searching products:', error);
        showNotice('Search failed', 'Unable to complete the search.', 'error');
    }
}

function selectProduct(productId, productName, productCategory, units) {
    const product = { productId, productName, productCategory, units };
    if (!selectedProducts.some(p => p.productId === productId)) {
        selectedProducts.push(product);
        showNotice('Added', `${productName} was added to selection.`, 'success');
    } else {
        showNotice('Already selected', `${productName} is already selected.`, 'error');
    }
}

function generatePurchaseOrder() {
    if (selectedProducts.length === 0) {
        showNotice('No products', 'Please select at least one product before generating a purchase order.', 'error');
        return;
    }

    const purchaseOrder = {
        products: selectedProducts,
        timestamp: new Date().toISOString()
    };

    console.log('Purchase Order:', purchaseOrder);

    const worksheetData = [
        ['Product ID', 'Product Name', 'Category', 'Units']
    ];

    selectedProducts.forEach(product => {
        worksheetData.push([product.productId, product.productName, product.productCategory, product.units]);
    });

    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Purchase Order');

    const fileName = `Purchase_Order_${new Date().toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(workbook, fileName);

    showNotice('Generated', 'Purchase order generated and downloaded successfully.', 'success');
}

async function openEditModal(productId) {
    try {
        const response = await fetch('http://127.0.0.1:5000/fetchSpecificProductById', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ productId: productId })
        });

        const data = await response.json();
        if (data.status) {
            const product = data.log[0];
            document.getElementById('editProductName').value = product.productName;
            document.getElementById('editProductSerialNumber').value = product.productSerialNumber;
            document.getElementById('editProductCategory').value = product.productCategory;
            document.getElementById('editProductCostPrice').value = product.productCostPrice;
            document.getElementById('editProductSalePrice').value = product.productSalePrice;
            document.getElementById('editProductQuantity').value = product.productQuantity;
            document.getElementById('editUnits').value = product.units;
            document.getElementById('editForm').setAttribute('data-product-id', product.productId);
            document.getElementById('editModal').classList.remove('hidden');
        } else {
            showNotice('Lookup failed', data.log || 'Unable to fetch product details.', 'error');
        }
    } catch (error) {
        console.error('Error opening edit modal:', error);
        showNotice('Lookup failed', 'Unable to open the product editor.', 'error');
    }
}

function closeModal() {
    document.getElementById('editModal').classList.add('hidden');
    document.getElementById('editForm').removeAttribute('data-product-id');
}

async function updateProduct(event) {
    event.preventDefault();
    const productId = document.getElementById('editForm').getAttribute('data-product-id');
    const productDetails = {
        productId: productId,
        productName: document.getElementById('editProductName').value,
        productSerialNumber: document.getElementById('editProductSerialNumber').value,
        productCategory: document.getElementById('editProductCategory').value,
        productCostPrice: parseInt(document.getElementById('editProductCostPrice').value),
        productSalePrice: parseInt(document.getElementById('editProductSalePrice').value),
        productQuantity: parseInt(document.getElementById('editProductQuantity').value),
        units: document.getElementById('editUnits').value
    };

    try {
        const response = await fetch('http://127.0.0.1:5000/editProduct', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(productDetails)
        });

        const data = await response.json();
        if (data.status) {
            showNotice('Updated', 'Product updated successfully.', 'success');
            closeModal();
            fetchAllProducts(currentPage);
        } else {
            showNotice('Update failed', data.log || 'Unable to update product.', 'error');
        }
    } catch (error) {
        console.error('Error updating product:', error);
        showNotice('Update failed', 'Unable to update product.', 'error');
    }
}

function debounce(func, delay) {
    let timeout;
    return function () {
        const context = this;
        const args = arguments;
        clearTimeout(timeout);
        timeout = setTimeout(() => {
            timeout = null;
            func.apply(context, args);
        }, delay);
    };
}