// ----------the section below is responsible for sales route handling---------
// Fetch products and populate dropdown on page load
document.addEventListener("DOMContentLoaded", () => {
  // Elements
  const productSearch = document.getElementById("productSearch");
  const productDropdown = document.getElementById("productDropdown");
  const quantityInput = document.getElementById("quantity");
  const addProductButton = document.getElementById("addProduct");
  const selectedProductsTable = document
    .getElementById("selectedProducts")
    .querySelector("tbody");
  const grandTotalElement = document.getElementById("grandTotal");
  const salesForm = document.getElementById("salesForm");

  let products = []; // This will store the fetched products
  let selectedProducts = []; // This will store the selected products for the sale

  // Fetch products from the backend
  fetch("http://127.0.0.1:5000/fetchAllProducts", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({}),
  })
    .then((response) => response.json())
    .then((data) => {
      if (data.status) {
        products = data.log;
        populateProductDropdown(products);
      } else {
        alert("Error fetching products: " + data.log);
      }
    })
    .catch((error) => console.error("Error:", error));

  // Populate product dropdown
  function populateProductDropdown(products) {
    productDropdown.innerHTML = "";
    products.forEach((product) => {
      const option = document.createElement("option");
      option.value = product.productId;
      option.textContent = `${product.productName} - ${product.productSalePrice} - ${product.productCategory}`;
      productDropdown.appendChild(option);
    });
  }

  // Filter products based on search input
  productSearch.addEventListener("input", () => {
    const searchTerm = productSearch.value.toLowerCase();
    const filteredProducts = products.filter((product) =>
      product.productName.toLowerCase().includes(searchTerm)
    );
    populateProductDropdown(filteredProducts);
  });

  // Populate quantity field based on selected product
  productDropdown.addEventListener("change", () => {
    const selectedProductId = productDropdown.value;
    const selectedProduct = products.find(
      (product) => product.productId === selectedProductId
    );

    if (selectedProduct) {
      quantityInput.value = selectedProduct.productQuantity;
    } else {
      quantityInput.value = "";
    }
  });

  // Add product to the selected products table
  addProductButton.addEventListener("click", () => {
    const selectedProductId = productDropdown.value;
    const selectedProduct = products.find(
      (product) => product.productId === selectedProductId
    );
    const quantity = parseInt(quantityInput.value, 10);

    if (!selectedProduct || isNaN(quantity) || quantity <= 0) {
      alert("Please select a valid product and quantity.");
      return;
    }

    if (quantity > selectedProduct.productQuantity) {
      alert("You cannot select more than the available quantity.");
      return;
    }

    const total = selectedProduct.productSalePrice * quantity;
    selectedProducts.push({ ...selectedProduct, quantity, total });

    updateSelectedProductsTable();
    updateGrandTotal();
    quantityInput.value = "";
  });

  // Update the selected products table
  function updateSelectedProductsTable() {
    selectedProductsTable.innerHTML = "";
    selectedProducts.forEach((product, index) => {
      const row = document.createElement("tr");
      row.innerHTML = `
                <td>${product.productName}</td>
                <td>${product.productSalePrice}</td>
                <td>${product.quantity}</td>
                <td>${product.total}</td>
                <td><button type="button" class="remove" data-index="${index}">Remove</button></td>
            `;
      selectedProductsTable.appendChild(row);
    });

    // Add event listeners for remove buttons
    document.querySelectorAll(".remove").forEach((button) => {
      button.addEventListener("click", removeProduct);
    });
  }

  // Remove product from the selected products table
  function removeProduct(event) {
    const index = event.target.getAttribute("data-index");
    selectedProducts.splice(index, 1);
    updateSelectedProductsTable();
    updateGrandTotal();
  }

  // Update the grand total
  function updateGrandTotal() {
    const grandTotal = selectedProducts.reduce(
      (total, product) => total + product.total,
      0
    );
    grandTotalElement.textContent = grandTotal;
  }

  // Handle form submission
  salesForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const soldTo = document.getElementById("soldTo").value;
    const amountPaid = parseInt(
      document.getElementById("amountPaid").value,
      10
    );
    const paymentType = document.getElementById("paymentType").value;
    const paymentStatus = document.getElementById("paymentStatus").value;

    const salePayload = {
      grandTotal: selectedProducts.reduce(
        (total, product) => total + product.total,
        0
      ),
      numberOfItemsSold: selectedProducts.length,
      soldBy: "brownthighs", // Replace with actual data
      soldTo: soldTo,
      paymentType: paymentType,
      paymentStatus: paymentStatus,
      amountPaid: amountPaid,
      others: { userName: "nakanjako" }, // Replace with actual data
    };

    fetch("http://127.0.0.1:5000/addSale", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(salePayload),
    })
      .then((response) => response.json())
      .then((data) => {
        if (data.status) {
          alert("Sale added successfully!");
          const saleId = data.saleId; // Capture the saleId from the response

          // Now add individual product sales
          const productSalesPayload = selectedProducts.map((product) => ({
            saleId: saleId, // Use the captured saleId
            productId: product.productId,
            unitPrice: product.productSalePrice,
            units: product.units,
            productQuantity: product.quantity,
            total: product.total,
            others: { name: "thickthighs" }, // Replace with actual data
          }));

          fetch("http://127.0.0.1:5000/addSingleProductSale", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(productSalesPayload),
          })
            .then((response) => response.json())
            .then((data) => {
              if (data.status) {
                alert("Products added successfully!");
              } else {
                alert("Error adding products: " + data.log);
                // ----------the section below is responsible for sales route handling---------
                // Fetch products and populate dropdown on page load
                document.addEventListener("DOMContentLoaded", () => {
                  // Elements
                  const productSearch =
                    document.getElementById("productSearch");
                  const productDropdown =
                    document.getElementById("productDropdown");
                  const quantityInput = document.getElementById("quantity");
                  const addProductButton =
                    document.getElementById("addProduct");
                  const selectedProductsTable = document
                    .getElementById("selectedProducts")
                    .querySelector("tbody");
                  const grandTotalElement =
                    document.getElementById("grandTotal");
                  const salesForm = document.getElementById("salesForm");

                  let products = []; // This will store the fetched products
                  let selectedProducts = []; // This will store the selected products for the sale

                  // Fetch products from the backend
                  fetch("http://127.0.0.1:5000/fetchAllProducts", {
                    method: "POST",
                    headers: {
                      "Content-Type": "application/json",
                    },
                    body: JSON.stringify({}),
                  })
                    .then((response) => response.json())
                    .then((data) => {
                      if (data.status) {
                        products = data.log;
                        populateProductDropdown(products);
                      } else {
                        alert("Error fetching products: " + data.log);
                      }
                    })
                    .catch((error) => console.error("Error:", error));

                  // Populate product dropdown
                  function populateProductDropdown(products) {
                    productDropdown.innerHTML = "";
                    products.forEach((product) => {
                      const option = document.createElement("option");
                      option.value = product.productId;
                      option.textContent = `${product.productName} - ${product.productSalePrice} - ${product.productCategory}`;
                      productDropdown.appendChild(option);
                    });
                  }

                  // Filter products based on search input
                  productSearch.addEventListener("input", () => {
                    const searchTerm = productSearch.value.toLowerCase();
                    const filteredProducts = products.filter((product) =>
                      product.productName.toLowerCase().includes(searchTerm)
                    );
                    populateProductDropdown(filteredProducts);
                  });

                  // Populate quantity field based on selected product
                  productDropdown.addEventListener("change", () => {
                    const selectedProductId = productDropdown.value;
                    const selectedProduct = products.find(
                      (product) => product.productId === selectedProductId
                    );

                    if (selectedProduct) {
                      quantityInput.value = selectedProduct.productQuantity;
                    } else {
                      quantityInput.value = "";
                    }
                  });

                  // Add product to the selected products table
                  addProductButton.addEventListener("click", () => {
                    const selectedProductId = productDropdown.value;
                    const selectedProduct = products.find(
                      (product) => product.productId === selectedProductId
                    );
                    const quantity = parseInt(quantityInput.value, 10);

                    if (!selectedProduct || isNaN(quantity) || quantity <= 0) {
                      alert("Please select a valid product and quantity.");
                      return;
                    }

                    if (quantity > selectedProduct.productQuantity) {
                      alert(
                        "You cannot select more than the available quantity."
                      );
                      return;
                    }

                    const total = selectedProduct.productSalePrice * quantity;
                    selectedProducts.push({
                      ...selectedProduct,
                      quantity,
                      total,
                    });

                    updateSelectedProductsTable();
                    updateGrandTotal();
                    quantityInput.value = "";
                  });

                  // Update the selected products table
                  function updateSelectedProductsTable() {
                    selectedProductsTable.innerHTML = "";
                    selectedProducts.forEach((product, index) => {
                      const row = document.createElement("tr");
                      row.innerHTML = `
                                        <td>${product.productName}</td>
                                        <td>${product.productSalePrice}</td>
                                        <td>${product.quantity}</td>
                                        <td>${product.total}</td>
                                        <td><button type="button" class="remove" data-index="${index}">Remove</button></td>
                                    `;
                      selectedProductsTable.appendChild(row);
                    });

                    // Add event listeners for remove buttons
                    document.querySelectorAll(".remove").forEach((button) => {
                      button.addEventListener("click", removeProduct);
                    });
                  }

                  // Remove product from the selected products table
                  function removeProduct(event) {
                    const index = event.target.getAttribute("data-index");
                    selectedProducts.splice(index, 1);
                    updateSelectedProductsTable();
                    updateGrandTotal();
                  }

                  // Update the grand total
                  function updateGrandTotal() {
                    const grandTotal = selectedProducts.reduce(
                      (total, product) => total + product.total,
                      0
                    );
                    grandTotalElement.textContent = grandTotal;
                  }

                  // Handle form submission
                  salesForm.addEventListener("submit", (event) => {
                    event.preventDefault();
                    const soldTo = document.getElementById("soldTo").value;
                    const amountPaid = parseInt(
                      document.getElementById("amountPaid").value,
                      10
                    );
                    const paymentType =
                      document.getElementById("paymentType").value;
                    const paymentStatus =
                      document.getElementById("paymentStatus").value;

                    const salePayload = {
                      grandTotal: selectedProducts.reduce(
                        (total, product) => total + product.total,
                        0
                      ),
                      numberOfItemsSold: selectedProducts.length,
                      soldBy: "brownthighs", // Replace with actual data
                      soldTo: soldTo,
                      paymentType: paymentType,
                      paymentStatus: paymentStatus,
                      amountPaid: amountPaid,
                      others: { userName: "nakanjako" }, // Replace with actual data
                    };

                    fetch("http://127.0.0.1:5000/addSale", {
                      method: "POST",
                      headers: {
                        "Content-Type": "application/json",
                      },
                      body: JSON.stringify(salePayload),
                    })
                      .then((response) => response.json())
                      .then((data) => {
                        if (data.status) {
                          alert("Sale added successfully!");
                          const saleId = data.saleId; // Capture the saleId from the response

                          // Now add individual product sales
                          const productSalesPayload = selectedProducts.map(
                            (product) => ({
                              saleId: saleId, // Use the captured saleId
                              productId: product.productId,
                              unitPrice: product.productSalePrice,
                              units: product.units,
                              productQuantity: product.quantity,
                              total: product.total,
                              others: { name: "thickthighs" }, // Replace with actual data
                            })
                          );

                          fetch("http://127.0.0.1:5000/addSingleProductSale", {
                            method: "POST",
                            headers: {
                              "Content-Type": "application/json",
                            },
                            body: JSON.stringify(productSalesPayload),
                          })
                            .then((response) => response.json())
                            .then((data) => {
                              if (data.status) {
                                alert("Products added successfully!");
                              } else {
                                alert("Error adding products: " + data.log);
                              }
                            })
                            .catch((error) => console.error("Error:", error));
                        } else {
                          alert("Error adding sale: " + data.log);
                        }
                      })
                      .catch((error) => console.error("Error:", error));
                  });
                });
              }
            })
            .catch((error) => console.error("Error:", error));
        } else {
          alert("Error adding sale: " + data.log);
        }
      })
      .catch((error) => console.error("Error:", error));
  });
});

// ---log in aka index.hmtl page java script
const noticeBackdrop = document.getElementById("noticeBackdrop");
const noticeDialog = document.querySelector(".notice-dialog");
const noticeTitle = document.getElementById("noticeTitle");
const noticeMessage = document.getElementById("noticeMessage");
const noticeIcon = document.getElementById("noticeIcon");
const closeNoticeBtn = document.getElementById("closeNotice");
const phoneInput = document.getElementById("phone");
const passwordInput = document.getElementById("password");

function setLoginErrorState() {
  [phoneInput, passwordInput].forEach((input) => {
    if (!input) return;
    input.classList.add("invalid");
  });
}

function clearLoginErrorState() {
  [phoneInput, passwordInput].forEach((input) => {
    if (!input) return;
    input.classList.remove("invalid");
  });
}

phoneInput?.addEventListener("input", clearLoginErrorState);
passwordInput?.addEventListener("input", clearLoginErrorState);

function showNotice(message, type = "error") {
  if (!noticeBackdrop || !noticeTitle || !noticeMessage || !noticeDialog) return;

  noticeMessage.textContent = message;
  noticeTitle.textContent = type === "success" ? "Success" : type === "error" ? "Login failed" : "Notice";
  noticeIcon.textContent = type === "success" ? "check_circle" : "error";

  noticeDialog.classList.remove("success", "error");
  if (type === "success") noticeDialog.classList.add("success");
  if (type === "error") noticeDialog.classList.add("error");

  noticeBackdrop.classList.remove("hidden");
  noticeBackdrop.setAttribute("aria-hidden", "false");
}

function hideNotice() {
  if (!noticeBackdrop) return;
  noticeBackdrop.classList.add("hidden");
  noticeBackdrop.setAttribute("aria-hidden", "true");
}

closeNoticeBtn?.addEventListener("click", hideNotice);
noticeBackdrop?.addEventListener("click", (event) => {
  if (event.target === noticeBackdrop) hideNotice();
});

document.getElementById("loginForm").onsubmit = async function (event) {
  event.preventDefault();

  const input = document.getElementById("phone").value.trim();
  const password = document.getElementById("password").value.trim();

  if (!input || !password) {
    setLoginErrorState();
    showNotice("Please enter both your phone number/email and password.", "error");
    return;
  }

  clearLoginErrorState();

  const hasLetters = /[a-zA-Z]/.test(input);
  const phoneNumber = hasLetters ? "" : input;
  const email = hasLetters ? input : "";
  const submitButton = document.querySelector("#loginForm .primary-btn");

  if (submitButton) {
    submitButton.disabled = true;
    submitButton.querySelector(".btn-label").textContent = "Logging in...";
  }

  try {
    const response = await fetch("http://127.0.0.1:5000/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ phoneNumber, email, password }),
    });

    const result = await response.json();

    if (result.status) {
      localStorage.setItem("token", result.token);
      window.location.href = "/templates/usersDashboard.html";
      return;
    }

    setLoginErrorState();
    showNotice(result.log || "Your login details are incorrect. Please try again.", "error");
  } catch (error) {
    console.error("Error:", error);
    setLoginErrorState();
    showNotice("An error occurred while attempting to log in. Please try again.", "error");
  } finally {
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.querySelector(".btn-label").textContent = "Login";
    }
  }
};
