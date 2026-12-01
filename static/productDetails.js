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
let editingTabletPriceManuallyEdited = true;

function updateEditTabletPriceSuggestion() {
    const tabletsPerStrip = Number(document.getElementById('editTabletsPerStrip').value);
    const stripPrice = Number(document.getElementById('editStripPrice').value);
    const stripCostPrice = Number(document.getElementById('editStripCostPrice').value);
    const tabletPrice = document.getElementById('editTabletPrice');
    const warning = document.getElementById('editTabletPriceWarning');

    if (!editingTabletPriceManuallyEdited && tabletsPerStrip > 0 && stripPrice > 0) {
        tabletPrice.value = (Math.round((stripPrice / tabletsPerStrip) * 100) / 100).toFixed(2);
    }

    const costPerTablet = tabletsPerStrip > 0 ? stripCostPrice / tabletsPerStrip : 0;
    warning.hidden = !(Number(tabletPrice.value) > 0 && costPerTablet > 0 && Number(tabletPrice.value) < costPerTablet);
    warning.textContent = warning.hidden ? '' : `Warning: tablet price is below cost per tablet (${costPerTablet.toFixed(2)}).`;
}

function updateEditSplitFields() {
    const enabled = document.getElementById('editIsSplittable').checked;
    document.getElementById('editSplittableFields').hidden = !enabled;
    document.getElementById('editNormalQuantityGroup').hidden = enabled;
    document.getElementById('editStandardCostPriceGroup').hidden = enabled;
    document.getElementById('editStandardSalePriceGroup').hidden = enabled;
    document.getElementById('editProductQuantity').required = !enabled;
    document.getElementById('editProductCostPrice').required = !enabled;
    document.getElementById('editProductSalePrice').required = !enabled;
    ['editTabletsPerStrip', 'editStripPrice', 'editTabletPrice', 'editStripCostPrice'].forEach(id => {
        document.getElementById(id).required = enabled;
    });
    updateEditTabletPriceSuggestion();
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
            <td>${formatProductStock(product)}</td>
            <td>${product.productSalePrice}</td>
            <td>
                <button class="action-btn" type="button" onclick="openEditModal('${product.productId}')">Edit</button>
                <button class="select-btn" type="button" onclick="selectProduct('${product.productId}', '${product.productName}', '${product.productCategory}', '${product.units}')">Select</button>
            </td>
        `;
        tableBody.appendChild(row);
    });
}

function formatProductStock(product) {
    if (!Boolean(Number(product.isSplittable)) || !Number(product.tabletsPerStrip)) {
        return product.productQuantity;
    }
    const stock = Number(product.productQuantity) || 0;
    const perStrip = Number(product.tabletsPerStrip);
    return `${Math.floor(stock / perStrip)} strips + ${stock % perStrip} tablets`;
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
            document.getElementById('editGenericName').value = product.genericName || '';
            document.getElementById('editBarcode').value = product.barcode || '';
            document.getElementById('editProductSerialNumber').value = product.productSerialNumber;
            document.getElementById('editProductCategory').value = product.productCategory;
            document.getElementById('editProductCostPrice').value = product.productCostPrice;
            document.getElementById('editProductSalePrice').value = product.productSalePrice;
            document.getElementById('editProductQuantity').value = product.productQuantity;
            document.getElementById('editUnits').value = product.units;
            const isSplittable = Boolean(Number(product.isSplittable));
            const perStrip = Number(product.tabletsPerStrip) || 0;
            document.getElementById('editIsSplittable').checked = isSplittable;
            document.getElementById('editTabletsPerStrip').value = perStrip || '';
            document.getElementById('editStripPrice').value = product.stripPrice || '';
            document.getElementById('editTabletPrice').value = product.tabletPrice || '';
            document.getElementById('editStripCostPrice').value = product.stripCostPrice || '';
            document.getElementById('editStockStrips').value = perStrip ? Math.floor(Number(product.productQuantity) / perStrip) : 0;
            document.getElementById('editLooseTablets').value = perStrip ? Number(product.productQuantity) % perStrip : 0;
            editingTabletPriceManuallyEdited = true;
            updateEditSplitFields();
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
    const isSplittable = document.getElementById('editIsSplittable').checked;
    const tabletsPerStrip = isSplittable ? Number(document.getElementById('editTabletsPerStrip').value) : 0;
    const stripPrice = isSplittable ? Number(document.getElementById('editStripPrice').value) : 0;
    const tabletPrice = isSplittable ? Number(document.getElementById('editTabletPrice').value) : 0;
    const stripCostPrice = isSplittable ? Number(document.getElementById('editStripCostPrice').value) : 0;
    const stockQuantity = isSplittable
        ? Number(document.getElementById('editStockStrips').value) * tabletsPerStrip + Number(document.getElementById('editLooseTablets').value)
        : parseInt(document.getElementById('editProductQuantity').value, 10);

    if (isSplittable && (!Number.isInteger(tabletsPerStrip) || tabletsPerStrip <= 0 ||
        stripPrice <= 0 || tabletPrice <= 0 || stripCostPrice <= 0 ||
        !Number.isInteger(stockQuantity) || stockQuantity < 0 ||
        !Number.isInteger(Number(document.getElementById('editStockStrips').value)) ||
        !Number.isInteger(Number(document.getElementById('editLooseTablets').value)) ||
        Number(document.getElementById('editStockStrips').value) < 0 ||
        Number(document.getElementById('editLooseTablets').value) < 0)) {
        showNotice('Invalid split-product details', 'Enter a positive tablet count and prices, plus valid strip and loose-tablet stock.', 'error');
        return;
    }

    const productDetails = {
        productId: productId,
        productName: document.getElementById('editProductName').value,
        genericName: document.getElementById('editGenericName').value.trim(),
        barcode: document.getElementById('editBarcode').value.trim(),
        productSerialNumber: document.getElementById('editProductSerialNumber').value,
        productCategory: document.getElementById('editProductCategory').value,
        productCostPrice: isSplittable ? stripCostPrice : Number(document.getElementById('editProductCostPrice').value),
        productSalePrice: isSplittable ? stripPrice : Number(document.getElementById('editProductSalePrice').value),
        productQuantity: stockQuantity,
        units: document.getElementById('editUnits').value,
        unitType: isSplittable ? 'strip' : 'single',
        isSplittable,
        tabletsPerStrip,
        stripPrice,
        tabletPrice,
        stripCostPrice,
        stockStrips: isSplittable ? Number(document.getElementById('editStockStrips').value) : 0,
        looseTablets: isSplittable ? Number(document.getElementById('editLooseTablets').value) : 0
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

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('editIsSplittable').addEventListener('change', updateEditSplitFields);
    ['editTabletsPerStrip', 'editStripPrice'].forEach(id => {
        document.getElementById(id).addEventListener('input', () => {
            editingTabletPriceManuallyEdited = false;
            updateEditTabletPriceSuggestion();
        });
    });
    document.getElementById('editStripCostPrice').addEventListener('input', updateEditTabletPriceSuggestion);
    document.getElementById('editTabletPrice').addEventListener('input', () => {
        editingTabletPriceManuallyEdited = true;
        updateEditTabletPriceSuggestion();
    });
    updateEditSplitFields();
});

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