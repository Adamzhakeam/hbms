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
  const productSearchContainer = document.getElementById("productSearchContainer");
  const productSuggestions = document.getElementById("productSuggestions");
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
  let suggestionProducts = [];
  let highlightedSuggestion = -1;
  let suggestionTimer;
  let suggestionRequestId = 0;
  let suggestionController;
  let enterAfterSuggestionsLoad = false;
  const PRODUCT_SEARCH_MIN_CHARS = Math.max(1, Number(productSearch.dataset.minChars) || 2);
  const PRODUCT_SEARCH_DEBOUNCE_MS = 250;
  const LOW_STOCK_THRESHOLD = 5;

  function normalizeProductSearch(value) {
    return String(value || '').toLocaleLowerCase().replace(/\s+/g, '');
  }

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
          mergeProducts(data.log);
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

  function closeProductSuggestions() {
    clearTimeout(suggestionTimer);
    suggestionRequestId += 1;
    if (suggestionController) suggestionController.abort();
    suggestionController = null;
    enterAfterSuggestionsLoad = false;
    productSuggestions.hidden = true;
    productSuggestions.innerHTML = "";
    productSearch.setAttribute("aria-expanded", "false");
    productSearch.removeAttribute("aria-activedescendant");
    highlightedSuggestion = -1;
  }

  function showSuggestionMessage(message, loading = false) {
    productSuggestions.innerHTML = "";
    const status = document.createElement("div");
    status.className = loading
      ? "suggestion-message suggestion-loading"
      : "suggestion-message";
    if (loading) {
      const spinner = document.createElement("span");
      spinner.className = "suggestion-spinner";
      spinner.setAttribute("aria-hidden", "true");
      status.appendChild(spinner);
    }
    status.appendChild(document.createTextNode(message));
    productSuggestions.appendChild(status);
    productSuggestions.hidden = false;
    productSearch.setAttribute("aria-expanded", "true");
  }

  function appendHighlightedName(target, name, query) {
    const originalName = String(name);
    const terms = String(query || '').trim().split(/\s+/).filter(Boolean);
    if (!terms.length) {
      target.textContent = originalName;
      return;
    }
    const expression = new RegExp(
      terms.map(term => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+'),
      'ig'
    );
    const match = expression.exec(originalName);
    if (match) {
      target.appendChild(document.createTextNode(originalName.slice(0, match.index)));
      const highlight = document.createElement("mark");
      highlight.textContent = match[0];
      target.appendChild(highlight);
      target.appendChild(document.createTextNode(originalName.slice(match.index + match[0].length)));
      return;
    }

    const normalizedName = originalName.toLocaleLowerCase().replace(/\s+/g, '');
    const normalizedQuery = normalizeProductSearch(query);
    const normalizedStart = normalizedName.indexOf(normalizedQuery);
    if (normalizedStart === -1) {
      target.textContent = originalName;
      return;
    }
    const characterPositions = [];
    let originalIndex = 0;
    for (const character of originalName) {
      if (!/\s/.test(character)) {
        for (let offset = 0; offset < character.length; offset += 1) {
          characterPositions.push(originalIndex + offset);
        }
      }
      originalIndex += character.length;
    }
    const start = characterPositions[normalizedStart];
    const end = characterPositions[normalizedStart + normalizedQuery.length - 1] + 1;
    target.appendChild(document.createTextNode(originalName.slice(0, start)));
    const highlight = document.createElement("mark");
    highlight.textContent = originalName.slice(start, end);
    target.appendChild(highlight);
    target.appendChild(document.createTextNode(originalName.slice(end)));
  }

  function suggestionStock(product) {
    const quantity = Math.max(0, Number(product.productQuantity) || 0);
    if (isSplittable(product) && Number(product.tabletsPerStrip) > 0) {
      const perStrip = Number(product.tabletsPerStrip);
      return `${Math.floor(quantity / perStrip)} strips + ${quantity % perStrip} tablets`;
    }
    return `${quantity} available`;
  }

  function renderProductSuggestions(items, query) {
    suggestionProducts = items;
    highlightedSuggestion = items.length ? 0 : -1;
    productSuggestions.innerHTML = "";

    if (!items.length) {
      showSuggestionMessage("No products found");
      return;
    }

    items.forEach((product, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "product-suggestion";
      button.id = `product-suggestion-${index}`;
      button.setAttribute("role", "option");
      button.setAttribute("aria-selected", index === highlightedSuggestion ? "true" : "false");
      button.dataset.productId = product.productId;

      const quantity = Math.max(0, Number(product.productQuantity) || 0);
      const isOutOfStock = quantity <= 0;
      if (isOutOfStock) button.classList.add("out-of-stock");

      const heading = document.createElement("span");
      heading.className = "suggestion-heading";
      const name = document.createElement("span");
      name.className = "suggestion-name";
      appendHighlightedName(name, product.productName || '', query);
      const price = document.createElement("span");
      price.className = "suggestion-price";
      price.textContent = isSplittable(product)
        ? `Strip UGX ${formatNumber(product.stripPrice)} · Tablet UGX ${formatNumber(product.tabletPrice)}`
        : `UGX ${formatNumber(product.productSalePrice)}`;
      heading.append(name, price);

      const details = document.createElement("span");
      details.className = "suggestion-details";
      const formDetails = [product.productCategory, product.units].filter(Boolean).join(" · ");
      if (formDetails) {
        const form = document.createElement("span");
        form.textContent = formDetails;
        details.appendChild(form);
      }
      const stock = document.createElement("span");
      stock.textContent = suggestionStock(product);
      details.appendChild(stock);

      if (isOutOfStock || quantity <= LOW_STOCK_THRESHOLD) {
        const status = document.createElement("span");
        status.className = `suggestion-status ${isOutOfStock ? "out" : "low"}`;
        status.textContent = isOutOfStock ? "Out of stock" : "Low stock";
        details.appendChild(status);
      }

      button.append(heading, details);
      productSuggestions.appendChild(button);
    });

    productSuggestions.hidden = false;
    productSearch.setAttribute("aria-expanded", "true");
    productSearch.setAttribute("aria-activedescendant", "product-suggestion-0");
  }

  function setHighlightedSuggestion(index) {
    if (!suggestionProducts.length) return;
    highlightedSuggestion = (index + suggestionProducts.length) % suggestionProducts.length;
    Array.from(productSuggestions.querySelectorAll(".product-suggestion")).forEach((item, itemIndex) => {
      const selected = itemIndex === highlightedSuggestion;
      item.setAttribute("aria-selected", selected ? "true" : "false");
      if (selected) {
        productSearch.setAttribute("aria-activedescendant", item.id);
        item.scrollIntoView({ block: "nearest" });
      }
    });
  }

  function mergeProducts(items) {
    items.forEach(item => {
      const index = products.findIndex(product => product.productId === item.productId);
      if (index === -1) products.push(item);
      else products[index] = item;
    });
  }

  function ensureProductOption(product) {
    let option = Array.from(productDropdown.options)
      .find(item => item.value === product.productId);
    if (!option) {
      option = document.createElement("option");
      option.value = product.productId;
      productDropdown.appendChild(option);
    }
    const price = isSplittable(product)
      ? `${formatNumber(product.stripPrice)} / strip`
      : formatNumber(product.productSalePrice);
    option.textContent = `${product.productName} - ${price} - ${product.productCategory}`;
    productDropdown.value = product.productId;
  }

  function selectProductSuggestion(product, barcodeScan = false) {
    mergeProducts([product]);
    ensureProductOption(product);
    saleUnitGroup.hidden = !isSplittable(product);
    quantityInput.value = "1";
    if (isSplittable(product)) {
      stockAvailable.textContent = `${formatAvailableStock(product, remainingStock(product))} in stock`;
    } else {
      stockAvailable.textContent = `${remainingStock(product)} available`;
    }

    if (!isSplittable(product) || barcodeScan) {
      addProductToCart(product, 1, saleUnitTypeInput.value);
    }

    productSearch.value = "";
    closeProductSuggestions();
    productSearch.focus();
  }

  function requestProductSuggestions(query) {
    const requestId = ++suggestionRequestId;
    if (suggestionController) suggestionController.abort();
    suggestionController = new AbortController();
    const controller = suggestionController;
    suggestionProducts = [];
    highlightedSuggestion = -1;
    showSuggestionMessage("Searching products...", true);

    fetch("http://127.0.0.1:5000/searchProducts", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({ query }),
      signal: controller.signal
    })
      .then(response => {
        if (response.status === 401) {
          showNotice("Session expired", "Your session has expired. Please log in again.", "error");
          setTimeout(() => {
            window.location.href = "../templates/index.html";
          }, 1200);
          return null;
        }
        if (!response.ok) throw new Error(`Product search failed (${response.status}).`);
        return response.json();
      })
      .then(data => {
        if (requestId !== suggestionRequestId || normalizeProductSearch(productSearch.value) !== normalizeProductSearch(query)) return;
        if (!data) return;
        if (!data.status) throw new Error(data.log || "Unable to search products.");

        const results = Array.isArray(data.log) ? data.log : [];
        mergeProducts(results);
        populateProductDropdown(results);

        // A scanner sends the full barcode in one burst; an exact barcode match bypasses manual selection.
        const exactBarcode = results.find(product =>
          normalizeProductSearch(product.barcode) === normalizeProductSearch(query)
        );
        if (exactBarcode) {
          selectProductSuggestion(exactBarcode, true);
          return;
        }

        renderProductSuggestions(results, query);
        if (enterAfterSuggestionsLoad) {
          enterAfterSuggestionsLoad = false;
          if (suggestionProducts.length) {
            selectProductSuggestion(suggestionProducts[0]);
          }
        }
      })
      .catch(error => {
        if (error.name === "AbortError" || requestId !== suggestionRequestId) return;
        console.error("Product search error:", error);
        showSuggestionMessage("Unable to load product suggestions.");
      });
  }

  productSearch.addEventListener("input", () => {
    const query = productSearch.value.trim();
    clearTimeout(suggestionTimer);
    suggestionRequestId += 1;
    if (suggestionController) suggestionController.abort();
    suggestionProducts = [];
    highlightedSuggestion = -1;
    productSuggestions.hidden = true;
    productSearch.setAttribute("aria-expanded", "false");
    productSearch.removeAttribute("aria-activedescendant");

    if (normalizeProductSearch(query).length < PRODUCT_SEARCH_MIN_CHARS) {
      populateProductDropdown(products);
      closeProductSuggestions();
      return;
    }

    // Debounce network searches, then discard any response whose request ID or query is no longer current.
    suggestionTimer = setTimeout(() => requestProductSuggestions(query), PRODUCT_SEARCH_DEBOUNCE_MS);
  });

  productSearch.addEventListener("keydown", event => {
    if (event.key === "ArrowDown" && !productSuggestions.hidden) {
      event.preventDefault();
      setHighlightedSuggestion(highlightedSuggestion + 1);
    } else if (event.key === "ArrowUp" && !productSuggestions.hidden) {
      event.preventDefault();
      setHighlightedSuggestion(highlightedSuggestion - 1);
    } else if (event.key === "Escape") {
      closeProductSuggestions();
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (!productSuggestions.hidden && highlightedSuggestion >= 0) {
        selectProductSuggestion(suggestionProducts[highlightedSuggestion]);
      } else if (normalizeProductSearch(productSearch.value).length >= PRODUCT_SEARCH_MIN_CHARS) {
        enterAfterSuggestionsLoad = true;
        clearTimeout(suggestionTimer);
        requestProductSuggestions(productSearch.value.trim());
      }
    }
  });

  productSuggestions.addEventListener("pointerdown", event => {
    event.preventDefault();
  });

  productSuggestions.addEventListener("click", event => {
    const button = event.target.closest(".product-suggestion");
    if (!button) return;
    const product = suggestionProducts.find(item => item.productId === button.dataset.productId);
    if (product) selectProductSuggestion(product);
  });

  document.addEventListener("pointerdown", event => {
    if (!productSearchContainer.contains(event.target)) closeProductSuggestions();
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
    addProductToCart(selectedProduct, Number(quantityInput.value), saleUnitTypeInput.value);
  });

  function addProductToCart(selectedProduct, quantity, selectedSaleUnitType = "single") {
    if (!selectedProduct || !Number.isInteger(quantity) || quantity <= 0) {
      showNotice("Invalid product", "Please select a valid product and quantity.", "error");
      return;
    }

    const saleUnitType = isSplittable(selectedProduct) ? selectedSaleUnitType : "single";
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
  }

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