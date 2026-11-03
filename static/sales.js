document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem('token');
  if (!token) {
    showNotice("Authentication required", "You are not authenticated. Please log in.", "error");
    setTimeout(() => {
      window.location.href = "../templates/index.html";
    }, 1200);
    return;
  }

  const homeButton = document.getElementById("homeButton");
  const logoutButton = document.getElementById("logoutButton");
  const productSearch = document.getElementById("productSearch");
  const productDropdown = document.getElementById("productDropdown");
  const quantityInput = document.getElementById("quantity");
  const addProductButton = document.getElementById("addProduct");
  const selectedProductsTable = document.getElementById("selectedProducts").querySelector("tbody");
  const grandTotalElement = document.getElementById("grandTotal");
  const salesForm = document.getElementById("salesForm");
  const soldToDropdown = document.getElementById("soldTo");
  const amountPaidInput = document.getElementById("amountPaid");
  const backdrop = document.getElementById("backdrop");
  const backdropTitle = document.getElementById("backdropTitle");
  const backdropMessage = document.getElementById("backdropMessage");
  const backdropIcon = document.getElementById("backdropIcon");
  const closeBackdropBtn = document.getElementById("closeBackdropBtn");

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

  homeButton.addEventListener("click", () => {
    window.location.href = "../templates/usersDashboard.html";
  });

  logoutButton.addEventListener("click", () => {
    localStorage.removeItem('token');
    window.location.href = "../templates/index.html";
  });

  let products = [];
  let selectedProducts = [];

  function populateCustomerDropdown(customers) {
    soldToDropdown.innerHTML = '<option value="" disabled selected>Select a customer</option>';
    customers.forEach(customer => {
      const option = document.createElement("option");
      option.value = customer.customerId;
      option.textContent = `${customer.customerName} - ${customer.customerPhoneNumber}`;
      soldToDropdown.appendChild(option);
    });
  }

  function populateProductDropdown(productList) {
    productDropdown.innerHTML = '<option value="">Select a product</option>';
    productList.forEach(product => {
      const option = document.createElement("option");
      option.value = product.productId;
      option.textContent = `${product.productName} - ${formatNumber(product.productSalePrice)} - ${product.productCategory}`;
      productDropdown.appendChild(option);
    });
  }

  function fetchCustomers() {
    fetch("http://127.0.0.1:5000/fetchAllCustomers", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({}),
    })
      .then(response => {
        if (response.status === 401) {
          showNotice("Session expired", "Your session has expired. Please log in again.", "error");
          setTimeout(() => {
            window.location.href = "../templates/index.html";
          }, 1200);
          return;
        }
        return response.json();
      })
      .then(data => {
        if (data && data.status) {
          populateCustomerDropdown(data.log);
        } else {
          showNotice("Customer load failed", data ? data.log : 'Unable to load customers.', 'error');
        }
      })
      .catch(error => {
        console.error("Error:", error);
        showNotice("Customer load failed", "Unable to load customers.", "error");
      });
  }

  function fetchProducts() {
    fetch("http://127.0.0.1:5000/fetchAllProducts", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({}),
    })
      .then(response => {
        if (response.status === 401) {
          showNotice("Session expired", "Your session has expired. Please log in again.", "error");
          setTimeout(() => {
            window.location.href = "../templates/index.html";
          }, 1200);
          return;
        }
        return response.json();
      })
      .then(data => {
        if (data && data.status) {
          products = data.log;
          populateProductDropdown(products);
        } else {
          showNotice("Product load failed", data ? data.log : 'Unable to load products.', 'error');
        }
      })
      .catch(error => {
        console.error("Error:", error);
        showNotice("Product load failed", "Unable to load products.", "error");
      });
  }

  productSearch.addEventListener("input", () => {
    const searchTerm = productSearch.value.toLowerCase();
    const filteredProducts = products.filter(product =>
      product.productName.toLowerCase().includes(searchTerm)
    );
    populateProductDropdown(filteredProducts);
  });

  productDropdown.addEventListener("change", () => {
    const selectedProductId = productDropdown.value;
    const selectedProduct = products.find(product => product.productId === selectedProductId);
    quantityInput.value = selectedProduct ? selectedProduct.productQuantity : "";
  });

  addProductButton.addEventListener("click", () => {
    const selectedProductId = productDropdown.value;
    const selectedProduct = products.find(product => product.productId === selectedProductId);
    const quantity = parseInt(quantityInput.value, 10);

    if (!selectedProduct || isNaN(quantity) || quantity <= 0) {
      showNotice("Invalid product", "Please select a valid product and quantity.", "error");
      return;
    }

    if (quantity > selectedProduct.productQuantity) {
      showNotice("Quantity exceeded", "You cannot select more than the available quantity.", "error");
      return;
    }

    const total = selectedProduct.productSalePrice * quantity;
    selectedProducts.push({ ...selectedProduct, quantity, total });

    updateSelectedProductsTable();
    updateGrandTotal();
    quantityInput.value = "";
  });

  function updateSelectedProductsTable() {
    selectedProductsTable.innerHTML = "";

    if (selectedProducts.length === 0) {
      selectedProductsTable.innerHTML = '<tr><td colspan="5" class="empty-state">No products selected yet.</td></tr>';
      return;
    }

    selectedProducts.forEach((product, index) => {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td>${product.productName}</td>
        <td>${formatNumber(product.productSalePrice)}</td>
        <td>${product.quantity}</td>
        <td>${formatNumber(product.total)}</td>
        <td><button type="button" class="remove-btn" data-index="${index}">Remove</button></td>
      `;
      selectedProductsTable.appendChild(row);
    });

    document.querySelectorAll(".remove-btn").forEach(button => {
      button.addEventListener("click", removeProduct);
    });
  }

  function removeProduct(event) {
    const index = Number(event.target.getAttribute("data-index"));
    selectedProducts.splice(index, 1);
    updateSelectedProductsTable();
    updateGrandTotal();
  }

  function updateGrandTotal() {
    const grandTotal = selectedProducts.reduce((total, product) => total + product.total, 0);
    grandTotalElement.textContent = `UGX ${formatNumber(grandTotal)}`;
  }

  function formatNumber(number) {
    return Number(number || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  salesForm.addEventListener("submit", event => {
    event.preventDefault();
    const soldTo = soldToDropdown.value;
    const rawAmountPaid = String(amountPaidInput.value || '').replace(/,/g, '').trim();
    const amountPaid = Number(rawAmountPaid);
    const paymentType = document.getElementById("paymentType").value;
    const paymentStatus = document.getElementById("paymentStatus").value;
    const grandTotal = parseFloat(String(grandTotalElement.textContent).replace(/[^\d.-]/g, '')) || 0;

    if (!soldTo) {
      showNotice("Customer required", "Please select a customer before submitting the sale.", "error");
      return;
    }

    if (selectedProducts.length === 0) {
      showNotice("No products selected", "Please add at least one product before submitting the sale.", "error");
      return;
    }

    if (isNaN(amountPaid)) {
      showNotice("Amount required", "Please enter a valid amount paid.", "error");
      return;
    }

    if (amountPaid < grandTotal && paymentStatus === "cleared") {
      showNotice("Payment mismatch", "Amount paid is less than the grand total for a cleared payment.", "error");
      return;
    }

    const change = amountPaid > grandTotal ? (amountPaid - grandTotal).toFixed(2) : 0;

    const salePayload = {
      grandTotal: grandTotal,
      numberOfItemsSold: selectedProducts.length,
      soldBy: "brownthighs",
      soldTo: soldTo,
      paymentType: paymentType,
      paymentStatus: paymentStatus,
      amountPaid: amountPaid,
      others: { userName: "nakanjako" }
    };

    fetch("http://127.0.0.1:5000/addSale", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify(salePayload),
    })
      .then(response => {
        if (response.status === 401) {
          showNotice("Session expired", "Your session has expired. Please log in again.", "error");
          setTimeout(() => {
            window.location.href = "../templates/index.html";
          }, 1200);
          return;
        }
        return response.json();
      })
      .then(data => {
        if (data && data.status) {
          const saleId = data.saleId;
          const productSalesPayload = selectedProducts.map(product => ({
            saleId: saleId,
            productId: product.productId,
            unitPrice: product.productSalePrice,
            units: product.units || product.productUnit || 'units',
            productQuantity: product.quantity,
            total: product.total,
            others: { name: "thickthighs" }
          }));

          return fetch("http://127.0.0.1:5000/addSingleProductSale", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify(productSalesPayload),
          });
        }

        throw new Error(data ? data.log : 'Unable to save sale.');
      })
      .then(response => {
        if (response.status === 401) {
          showNotice("Session expired", "Your session has expired. Please log in again.", "error");
          setTimeout(() => {
            window.location.href = "../templates/index.html";
          }, 1200);
          return;
        }
        return response.json();
      })
      .then(data => {
        if (data && data.status) {
          showNotice("Sale added", "The sale was recorded successfully.", "success");
          generateReceipt(grandTotal, amountPaid, change);
          selectedProducts = [];
          updateSelectedProductsTable();
          updateGrandTotal();
          salesForm.reset();
        } else {
          showNotice("Save failed", data ? data.log : 'Unable to save sale items.', 'error');
        }
      })
      .catch(error => {
        console.error(error);
        showNotice("Save failed", error.message || 'An error occurred while saving the sale.', 'error');
      });
  });

  function generateReceipt(grandTotal, amountPaid, change) {
    const receiptContent = `
      <h2>Receipt</h2>
      <p><strong>Grand Total:</strong> UGX ${formatNumber(grandTotal)}</p>
      <p><strong>Amount Paid:</strong> UGX ${formatNumber(amountPaid)}</p>
      ${Number(change) > 0 ? `<p><strong>Change:</strong> UGX ${formatNumber(change)}</p>` : ''}
      <h3>Products Sold:</h3>
      <ul>
        ${selectedProducts.map(product => `
          <li>${product.productName} - ${product.quantity} x UGX ${formatNumber(product.productSalePrice)} = UGX ${formatNumber(product.total)}</li>
        `).join('')}
      </ul>
    `;

    const receiptWindow = window.open('', 'Receipt', 'width=600,height=420');
    receiptWindow.document.write(`
      <html>
        <head>
          <title>Receipt</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            h2 { color: #4f46e5; }
            ul { list-style-type: none; padding: 0; }
            li { margin-bottom: 10px; }
          </style>
        </head>
        <body>
          ${receiptContent}
          <button onclick="window.print()">Print Receipt</button>
        </body>
      </html>
    `);
    receiptWindow.document.close();
  }

  amountPaidInput.addEventListener("input", () => {
    const value = amountPaidInput.value.replace(/[^\d.]/g, '');
    const [whole, decimal] = value.split('.');
    const sanitized = decimal !== undefined
      ? `${whole || ''}.${decimal.slice(0, 2)}`
      : whole || '';
    amountPaidInput.value = sanitized;
  });

  fetchCustomers();
  fetchProducts();
  updateSelectedProductsTable();
  updateGrandTotal();
});