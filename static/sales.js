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
  const saleUnitGroup = document.getElementById("saleUnitGroup");
  const saleUnitTypeInput = document.getElementById("saleUnitType");
  const stockAvailable = document.getElementById("stockAvailable");
  const addProductButton = document.getElementById("addProduct");
  const selectedProductsTable = document.getElementById("selectedProducts").querySelector("tbody");
  const grandTotalElement = document.getElementById("grandTotal");
  const salesForm = document.getElementById("salesForm");
  const soldToDropdown = document.getElementById("soldTo");
  const paymentStatusDropdown = document.getElementById("paymentStatus");
  const amountPaidInput = document.getElementById("amountPaid");
  const walkInCustomerId = "walk-in-customer";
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

  function isSplittable(product) {
    return Boolean(Number(product && product.isSplittable));
  }

  function formatAvailableStock(product, quantity) {
    const stock = Math.max(0, Number(quantity) || 0);
    if (!isSplittable(product) || !Number(product.tabletsPerStrip)) {
      return `${stock} available`;
    }
    const perStrip = Number(product.tabletsPerStrip);
    return `${stock} tablets (${Math.floor(stock / perStrip)} strips + ${stock % perStrip} tablets)`;
  }

  function remainingStock(product) {
    const reserved = selectedProducts
      .filter(line => line.productId === product.productId)
      .reduce((sum, line) => sum + line.stockQuantityDeduction, 0);
    return Math.max(0, Number(product.productQuantity) - reserved);
  }

  function unitPriceFor(product, saleUnitType) {
    if (!isSplittable(product)) return Number(product.productSalePrice);
    return Number(saleUnitType === "strip" ? product.stripPrice : product.tabletPrice);
  }

  function stockDeductionFor(product, quantity, saleUnitType) {
    if (!isSplittable(product) || saleUnitType === "single") return quantity;
    return saleUnitType === "strip" ? quantity * Number(product.tabletsPerStrip) : quantity;
  }

  function unitLabelFor(product, saleUnitType, quantity) {
    if (!isSplittable(product)) return product.units || "units";
    if (saleUnitType === "strip") return quantity === 1 ? "strip" : "strips";
    return quantity === 1 ? "tablet" : "tablets";
  }

  function updateAvailableStockText() {
    const product = products.find(item => item.productId === productDropdown.value);
    if (!product) {
      stockAvailable.textContent = "";
      saleUnitGroup.hidden = true;
      return;
    }
    saleUnitGroup.hidden = !isSplittable(product);
    stockAvailable.textContent = isSplittable(product)
      ? `${formatAvailableStock(product, remainingStock(product))} remaining`
      : `${remainingStock(product)} available`;
  }

  function populateCustomerDropdown(customers) {
    soldToDropdown.innerHTML = '';
    const walkInOption = document.createElement("option");
    walkInOption.value = walkInCustomerId;
    walkInOption.textContent = "Walk-in Customer";
    walkInOption.dataset.customerName = "Walk-in Customer";
    soldToDropdown.appendChild(walkInOption);
    customers.forEach(customer => {
      const option = document.createElement("option");
      option.value = customer.customerId;
      option.textContent = `${customer.customerName} - ${customer.customerPhoneNumber}`;
      option.dataset.customerName = customer.customerName;
      soldToDropdown.appendChild(option);
    });
    soldToDropdown.value = walkInCustomerId;
    updateWalkInPaymentOptions();
  }

  function updateWalkInPaymentOptions() {
    const partialPaymentOption = Array.from(paymentStatusDropdown.options)
      .find(option => option.value === "partialPayment");
    const isWalkIn = soldToDropdown.value === walkInCustomerId;
    partialPaymentOption.disabled = isWalkIn;
    if (isWalkIn && paymentStatusDropdown.value === "partialPayment") {
      paymentStatusDropdown.value = "cleared";
    }
  }

  function populateProductDropdown(productList) {
    productDropdown.innerHTML = '<option value="">Select a product</option>';
    productList.forEach(product => {
      const option = document.createElement("option");
      option.value = product.productId;
      const price = isSplittable(product)
        ? `${formatNumber(product.stripPrice)} / strip`
        : formatNumber(product.productSalePrice);
      option.textContent = `${product.productName} - ${price} - ${product.productCategory}`;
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
        } else if (data && String(data.log).includes("haven`t registered any customers")) {
          populateCustomerDropdown([]);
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
    saleUnitGroup.hidden = !selectedProduct || !isSplittable(selectedProduct);
    if (selectedProduct && isSplittable(selectedProduct)) {
      quantityInput.value = "";
      stockAvailable.textContent = `${formatAvailableStock(selectedProduct, remainingStock(selectedProduct))} in stock`;
    } else {
      quantityInput.value = selectedProduct ? selectedProduct.productQuantity : "";
      stockAvailable.textContent = selectedProduct ? `${remainingStock(selectedProduct)} available` : "";
    }
  });
  saleUnitTypeInput.addEventListener("change", updateAvailableStockText);

  addProductButton.addEventListener("click", () => {
    const selectedProductId = productDropdown.value;
    const selectedProduct = products.find(product => product.productId === selectedProductId);
    const quantity = Number(quantityInput.value);

    if (!selectedProduct || !Number.isInteger(quantity) || quantity <= 0) {
      showNotice("Invalid product", "Please select a valid product and quantity.", "error");
      return;
    }

    const saleUnitType = isSplittable(selectedProduct) ? saleUnitTypeInput.value : "single";
    const stockQuantityDeduction = stockDeductionFor(selectedProduct, quantity, saleUnitType);
    const availableStock = remainingStock(selectedProduct);
    if (stockQuantityDeduction > availableStock) {
      showNotice("Quantity exceeded", `Only ${formatAvailableStock(selectedProduct, availableStock)} left.`, "error");
      return;
    }

    const unitPrice = unitPriceFor(selectedProduct, saleUnitType);
    const unitCostPrice = isSplittable(selectedProduct)
      ? (saleUnitType === "strip"
        ? Number(selectedProduct.stripCostPrice)
        : Number(selectedProduct.stripCostPrice) / Number(selectedProduct.tabletsPerStrip))
      : Number(selectedProduct.productCostPrice);
    const line = {
      ...selectedProduct,
      quantity,
      saleUnitType,
      saleUnitLabel: unitLabelFor(selectedProduct, saleUnitType, quantity),
      unitPrice,
      unitCostPrice,
      productSalePrice: unitPrice,
      stockQuantityDeduction,
      total: unitPrice * quantity
    };
    selectedProducts.push(line);

    updateSelectedProductsTable();
    updateGrandTotal();
    quantityInput.value = "";
    updateAvailableStockText();
  });

  function updateSelectedProductsTable() {
    selectedProductsTable.innerHTML = "";

    if (selectedProducts.length === 0) {
      selectedProductsTable.innerHTML = '<tr><td colspan="6" class="empty-state">No products selected yet.</td></tr>';
      return;
    }

    selectedProducts.forEach((product, index) => {
      const row = document.createElement("tr");
      const unitCell = isSplittable(product)
        ? `<select class="cart-unit-select" data-index="${index}" aria-label="Unit for ${product.productName}">
             <option value="strip" ${product.saleUnitType === "strip" ? "selected" : ""}>Strip</option>
             <option value="tablet" ${product.saleUnitType === "tablet" ? "selected" : ""}>Tablet</option>
           </select>`
        : product.units || "units";
      row.innerHTML = `
        <td>${product.productName}</td>
        <td>${formatNumber(product.unitPrice)}</td>
        <td>${unitCell}</td>
        <td>${product.quantity}</td>
        <td>${formatNumber(product.total)}</td>
        <td><button type="button" class="remove-btn" data-index="${index}">Remove</button></td>
      `;
      selectedProductsTable.appendChild(row);
    });

    document.querySelectorAll(".remove-btn").forEach(button => {
      button.addEventListener("click", removeProduct);
    });
    document.querySelectorAll(".cart-unit-select").forEach(select => {
      select.addEventListener("change", changeCartUnit);
    });
  }

  function changeCartUnit(event) {
    const select = event.currentTarget;
    const index = Number(select.dataset.index);
    const line = selectedProducts[index];
    const product = products.find(item => item.productId === line.productId) || line;
    const newUnitType = select.value;
    const otherReserved = selectedProducts
      .filter((item, itemIndex) => item.productId === line.productId && itemIndex !== index)
      .reduce((sum, item) => sum + item.stockQuantityDeduction, 0);
    const available = Number(product.productQuantity) - otherReserved;
    const requested = stockDeductionFor(product, line.quantity, newUnitType);

    if (requested > available) {
      showNotice("Quantity exceeded", `Only ${formatAvailableStock(product, available)} left.`, "error");
      select.value = line.saleUnitType;
      return;
    }

    line.saleUnitType = newUnitType;
    line.saleUnitLabel = unitLabelFor(product, newUnitType, line.quantity);
    line.stockQuantityDeduction = requested;
    line.unitPrice = unitPriceFor(product, newUnitType);
    line.productSalePrice = line.unitPrice;
    line.unitCostPrice = newUnitType === "strip"
      ? Number(product.stripCostPrice)
      : Number(product.stripCostPrice) / Number(product.tabletsPerStrip);
    line.total = line.unitPrice * line.quantity;
    updateSelectedProductsTable();
    updateGrandTotal();
    updateAvailableStockText();
  }

  function removeProduct(event) {
    const index = Number(event.target.getAttribute("data-index"));
    selectedProducts.splice(index, 1);
    if (selectedProducts.length === 0) {
      soldToDropdown.value = walkInCustomerId;
      updateWalkInPaymentOptions();
    }
    updateSelectedProductsTable();
    updateGrandTotal();
    updateAvailableStockText();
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
    const paymentStatus = paymentStatusDropdown.value;
    const grandTotal = parseFloat(String(grandTotalElement.textContent).replace(/[^\d.-]/g, '')) || 0;
    const customerName = soldToDropdown.selectedOptions[0]?.dataset.customerName || "Walk-in Customer";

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
    if (soldTo === walkInCustomerId && (paymentStatus !== "cleared" || amountPaid < grandTotal)) {
      showNotice("Full payment required", "Walk-in sales must be paid in full at the time of sale.", "error");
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
            unitPrice: product.unitPrice,
            units: product.saleUnitLabel || product.units || product.productUnit || 'units',
            saleUnitType: product.saleUnitType,
            productQuantity: product.quantity,
            total: product.total,
            others: { unitCost: product.unitCostPrice }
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
          generateReceipt(grandTotal, amountPaid, change, customerName);
          selectedProducts = [];
          updateSelectedProductsTable();
          updateGrandTotal();
          salesForm.reset();
          soldToDropdown.value = walkInCustomerId;
          updateWalkInPaymentOptions();
          saleUnitGroup.hidden = true;
          stockAvailable.textContent = "";
        } else {
          showNotice("Save failed", data ? data.log : 'Unable to save sale items.', 'error');
        }
      })
      .catch(error => {
        console.error(error);
        showNotice("Save failed", error.message || 'An error occurred while saving the sale.', 'error');
      });
  });

  function generateReceipt(grandTotal, amountPaid, change, customerName) {
    const receiptContent = `
      <h2>Receipt</h2>
      <p><strong>Customer:</strong> ${escapeHtml(customerName)}</p>
      <p><strong>Grand Total:</strong> UGX ${formatNumber(grandTotal)}</p>
      <p><strong>Amount Paid:</strong> UGX ${formatNumber(amountPaid)}</p>
      ${Number(change) > 0 ? `<p><strong>Change:</strong> UGX ${formatNumber(change)}</p>` : ''}
      <h3>Products Sold:</h3>
      <ul>
        ${selectedProducts.map(product => `
          <li>${product.productName} - ${product.quantity} ${product.saleUnitLabel} x UGX ${formatNumber(product.unitPrice)} = UGX ${formatNumber(product.total)}</li>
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

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[character]);
  }

  amountPaidInput.addEventListener("input", () => {
    const value = amountPaidInput.value.replace(/[^\d.]/g, '');
    const [whole, decimal] = value.split('.');
    const sanitized = decimal !== undefined
      ? `${whole || ''}.${decimal.slice(0, 2)}`
      : whole || '';
    amountPaidInput.value = sanitized;
  });

  soldToDropdown.addEventListener("change", updateWalkInPaymentOptions);
  updateWalkInPaymentOptions();
  fetchCustomers();
  fetchProducts();
  updateSelectedProductsTable();
  updateGrandTotal();
});