document.addEventListener("DOMContentLoaded", function () {
  const productForm = document.getElementById("productForm");
  const backdrop = document.getElementById("backdrop");
  const backdropTitle = document.getElementById("backdropTitle");
  const backdropMessage = document.getElementById("backdropMessage");
  const backdropIcon = document.getElementById("backdropIcon");
  const closeBackdropBtn = document.getElementById("closeBackdropBtn");
  const categoryCount = document.getElementById("categoryCount");
  const unitCount = document.getElementById("unitCount");
  const splitToggle = document.getElementById("isSplittable");
  const splitFields = document.getElementById("splittableFields");
  const tabletPriceInput = document.getElementById("tabletPrice");
  const tabletPriceWarning = document.getElementById("tabletPriceWarning");
  let tabletPriceManuallyEdited = false;

  function updateTabletPriceSuggestion() {
    const tabletsPerStrip = Number(document.getElementById("tabletsPerStrip").value);
    const stripPrice = Number(document.getElementById("stripPrice").value);
    const stripCostPrice = Number(document.getElementById("stripCostPrice").value);

    if (!tabletPriceManuallyEdited && tabletsPerStrip > 0 && stripPrice > 0) {
      tabletPriceInput.value = (Math.round((stripPrice / tabletsPerStrip) * 100) / 100).toFixed(2);
    }

    const tabletPrice = Number(tabletPriceInput.value);
    const costPerTablet = tabletsPerStrip > 0 ? stripCostPrice / tabletsPerStrip : 0;
    tabletPriceWarning.hidden = !(tabletPrice > 0 && costPerTablet > 0 && tabletPrice < costPerTablet);
    tabletPriceWarning.textContent = tabletPriceWarning.hidden
      ? ""
      : `Warning: tablet price is below cost per tablet (${costPerTablet.toFixed(2)}).`;
  }

  function updateSplitFields() {
    const enabled = splitToggle.checked;
    splitFields.hidden = !enabled;
    document.getElementById("normalQuantityGroup").hidden = enabled;
    document.getElementById("standardCostPriceGroup").hidden = enabled;
    document.getElementById("standardSalePriceGroup").hidden = enabled;
    document.getElementById("productQuantity").required = !enabled;
    document.getElementById("productCostPrice").required = !enabled;
    document.getElementById("productSalePrice").required = !enabled;
    ["tabletsPerStrip", "stripPrice", "tabletPrice", "stripCostPrice"].forEach((id) => {
      document.getElementById(id).required = enabled;
    });
    updateTabletPriceSuggestion();
  }

  splitToggle.addEventListener("change", updateSplitFields);
  ["tabletsPerStrip", "stripPrice", "stripCostPrice"].forEach((id) => {
    document.getElementById(id).addEventListener("input", updateTabletPriceSuggestion);
  });
  tabletPriceInput.addEventListener("input", () => {
    tabletPriceManuallyEdited = true;
    updateTabletPriceSuggestion();
  });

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
    const genericName = document.getElementById("genericName").value.trim();
    const barcode = document.getElementById("barcode").value.trim();
    const isSplittable = splitToggle.checked;
    const productCostPrice = document.getElementById("productCostPrice").value;
    const productSalePrice = document.getElementById("productSalePrice").value;
    const productSerialNumber = document.getElementById("productSerialNumber").value.trim();
    const productCategory = document.getElementById("productCategory").value;
    const productQuantity = document.getElementById("productQuantity").value;
    const units = document.getElementById("units").value;
    const productImage = document.getElementById("productImage").value.trim();

    if (!productName || !productSerialNumber || !productCategory || !units || !productImage ||
        (!isSplittable && (!productCostPrice || !productSalePrice || productQuantity === ""))) {
      showBackdrop("Missing fields", "Please complete all product fields before submitting.", "error");
      return;
    }

    let tabletsPerStrip = 0;
    let stripPrice = 0;
    let tabletPrice = 0;
    let stripCostPrice = 0;
    let stockQuantity = parseInt(productQuantity, 10);
    if (isSplittable) {
      tabletsPerStrip = Number(document.getElementById("tabletsPerStrip").value);
      stripPrice = Number(document.getElementById("stripPrice").value);
      tabletPrice = Number(tabletPriceInput.value);
      stripCostPrice = Number(document.getElementById("stripCostPrice").value);
      const strips = Number(document.getElementById("stockStrips").value || "0");
      const looseTablets = Number(document.getElementById("looseTablets").value || "0");
      if (!Number.isInteger(tabletsPerStrip) || tabletsPerStrip <= 0 ||
          !Number.isInteger(strips) || strips < 0 ||
          !Number.isInteger(looseTablets) || looseTablets < 0 ||
          stripPrice <= 0 || tabletPrice <= 0 || stripCostPrice <= 0) {
        showBackdrop("Invalid split-product details", "Enter a positive tablet count and prices, plus valid strip and loose-tablet stock.", "error");
        return;
      }
      stockQuantity = strips * tabletsPerStrip + looseTablets;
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
      genericName,
      barcode,
      productCostPrice: isSplittable ? stripCostPrice : Number(productCostPrice),
      productSalePrice: isSplittable ? stripPrice : Number(productSalePrice),
      productSerialNumber,
      productCategory,
      productQuantity: stockQuantity,
      units,
      productImage,
      unitType: isSplittable ? "strip" : "single",
      isSplittable,
      tabletsPerStrip,
      stripPrice,
      tabletPrice,
      stripCostPrice,
      stockStrips: isSplittable ? parseInt(document.getElementById("stockStrips").value || "0", 10) : 0,
      looseTablets: isSplittable ? parseInt(document.getElementById("looseTablets").value || "0", 10) : 0,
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
        tabletPriceManuallyEdited = false;
        updateSplitFields();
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
  updateSplitFields();
  fetchUnits();
  fetchCategories();
});
