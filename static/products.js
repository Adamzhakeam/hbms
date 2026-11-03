document.addEventListener("DOMContentLoaded", function () {
  const productForm = document.getElementById("productForm");
  const backdrop = document.getElementById("backdrop");
  const backdropTitle = document.getElementById("backdropTitle");
  const backdropMessage = document.getElementById("backdropMessage");
  const backdropIcon = document.getElementById("backdropIcon");
  const closeBackdropBtn = document.getElementById("closeBackdropBtn");
  const categoryCount = document.getElementById("categoryCount");
  const unitCount = document.getElementById("unitCount");

  function showBackdrop(title, message, type = "error") {
    backdropTitle.textContent = title;
    backdropMessage.textContent = message;
    backdrop.classList.remove("hidden");

    if (type === "success") {
      backdropIcon.textContent = "✓";
      backdropIcon.style.background = "rgba(16, 185, 129, 0.12)";
      backdropIcon.style.color = "#10b981";
    } else {
      backdropIcon.textContent = "!";
      backdropIcon.style.background = "rgba(239, 68, 68, 0.12)";
      backdropIcon.style.color = "#ef4444";
    }
  }

  function hideBackdrop() {
    backdrop.classList.add("hidden");
  }

  closeBackdropBtn.addEventListener("click", hideBackdrop);
  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop) {
      hideBackdrop();
    }
  });

  function extractOptionValue(option, keys) {
    for (const key of keys) {
      if (option && option[key] !== undefined && option[key] !== null && option[key] !== "") {
        return option[key];
      }
    }
    return "";
  }

  function populateDropdown(elementId, options, candidateKeys) {
    const select = document.getElementById(elementId);
    if (!select) return;

    select.innerHTML = "";

    if (!Array.isArray(options) || options.length === 0) {
      const fallbackOption = document.createElement("option");
      fallbackOption.value = "";
      fallbackOption.textContent = "No options available";
      select.appendChild(fallbackOption);
      return;
    }

    options.forEach((option) => {
      const value = extractOptionValue(option, candidateKeys);
      if (!value) return;

      const optionElement = document.createElement("option");
      optionElement.value = value;
      optionElement.textContent = value;
      select.appendChild(optionElement);
    });

    if (elementId === "productCategory") {
      categoryCount.textContent = String(select.options.length || 0);
    }

    if (elementId === "units") {
      unitCount.textContent = String(select.options.length || 0);
    }
  }

  function fetchUnits() {
    fetch("http://127.0.0.1:5000/fetchAllUnits", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
    })
      .then((response) => response.json())
      .then((data) => {
        if (data.status) {
          populateDropdown("units", data.log, ["unitName", "unit", "name", "unit_name"]);
        } else {
          console.error("Failed to fetch units:", data.log);
          showBackdrop("Units unavailable", data.log || "Unable to load units.", "error");
        }
      })
      .catch((error) => {
        console.error("Error fetching units:", error);
        showBackdrop("Units unavailable", "Could not load units.", "error");
      });
  }

  function fetchCategories() {
    fetch("http://127.0.0.1:5000/fetchAllCategories", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
    })
      .then((response) => response.json())
      .then((data) => {
        if (data.status) {
          populateDropdown("productCategory", data.log, ["category", "categoryName", "name", "category_name"]);
        } else {
          console.error("Failed to fetch categories:", data.log);
          showBackdrop("Categories unavailable", data.log || "Unable to load categories.", "error");
        }
      })
      .catch((error) => {
        console.error("Error fetching categories:", error);
        showBackdrop("Categories unavailable", "Could not load categories.", "error");
      });
  }

  function getUserIdFromToken(token) {
    if (!token) return null;

    try {
      const base64Url = token.split(".")[1];
      if (!base64Url) return null;

      const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
      const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
      const decodedPayload = JSON.parse(atob(padded));
      return decodedPayload.user_id || decodedPayload.userId || null;
    } catch (error) {
      console.error("Failed to decode token:", error);
      return null;
    }
  }

  async function registerProduct(event) {
    event.preventDefault();

    const token = localStorage.getItem("token");
    if (!token) {
      showBackdrop("Authentication required", "Please log in to register a product.", "error");
      setTimeout(() => {
        window.location.href = "/templates/index.html";
      }, 1200);
      return;
    }

    let userName = "System";
    try {
      const profileResponse = await fetch("http://127.0.0.1:5000/profile", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const profileResult = await profileResponse.json();
      if (profileResult.status) {
        userName = profileResult.userName || userName;
      }
    } catch (error) {
      console.error("Profile check failed:", error);
    }

    const productName = document.getElementById("productName").value.trim();
    const productCostPrice = document.getElementById("productCostPrice").value;
    const productSalePrice = document.getElementById("productSalePrice").value;
    const productSerialNumber = document.getElementById("productSerialNumber").value.trim();
    const productCategory = document.getElementById("productCategory").value;
    const productQuantity = document.getElementById("productQuantity").value;
    const units = document.getElementById("units").value;
    const productImage = document.getElementById("productImage").value.trim();

    if (!productName || !productCostPrice || !productSalePrice || !productSerialNumber || !productCategory || !productQuantity || !units || !productImage) {
      showBackdrop("Missing fields", "Please complete all product fields before submitting.", "error");
      return;
    }

    const userId = getUserIdFromToken(token);
    if (!userId) {
      showBackdrop("Authentication required", "Your session is invalid. Please log in again.", "error");
      setTimeout(() => {
        window.location.href = "/templates/index.html";
      }, 1200);
      return;
    }

    const payload = {
      userId,
      productName,
      productCostPrice: parseFloat(productCostPrice),
      productSalePrice: parseFloat(productSalePrice),
      productSerialNumber,
      productCategory,
      productQuantity: parseInt(productQuantity, 10),
      units,
      productImage,
      others: { userName },
    };

    try {
      const response = await fetch("http://127.0.0.1:5000/registerProduct", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (data.status) {
        showBackdrop("Success", "Product registered successfully.", "success");
        productForm.reset();
      } else {
        showBackdrop("Registration failed", data.log || "Unable to register the product.", "error");
      }
    } catch (error) {
      console.error("Error registering product:", error);
      showBackdrop("Registration failed", "Network error while registering the product.", "error");
    }
  }

  document.getElementById("logoutBtn").addEventListener("click", () => {
    localStorage.removeItem("token");
    window.location.href = "/templates/index.html";
  });

  productForm.addEventListener("submit", registerProduct);
  fetchUnits();
  fetchCategories();
});
