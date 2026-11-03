document.addEventListener("DOMContentLoaded", () => {
  const createCategoryBtn = document.getElementById("createCategoryBtn");
  const createCategoryModal = document.getElementById("createCategoryModal");
  const closeModalBtn = document.querySelector(".close-modal-btn");
  const createCategoryForm = document.getElementById("createCategoryForm");
  const categoryTableBody = document.getElementById("categoryTableBody");
  const backdrop = document.getElementById("backdrop");
  const backdropTitle = document.getElementById("backdropTitle");
  const backdropMessage = document.getElementById("backdropMessage");
  const backdropIcon = document.getElementById("backdropIcon");
  const closeBackdropBtn = document.getElementById("closeBackdropBtn");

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

  function showCategoryModal() {
    createCategoryModal.classList.remove("hidden");
  }

  function hideCategoryModal() {
    createCategoryModal.classList.add("hidden");
  }

  createCategoryBtn.addEventListener("click", showCategoryModal);
  closeModalBtn.addEventListener("click", hideCategoryModal);

  createCategoryModal.addEventListener("click", (event) => {
    if (event.target === createCategoryModal) {
      hideCategoryModal();
    }
  });

  createCategoryForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(createCategoryForm);
    const payload = {};

    formData.forEach((value, key) => {
      payload[key] = value;
    });

    payload["others"] = { createdBy: "parrot" };

    try {
      const response = await fetch("http://127.0.0.1:5000/createCategory", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (data.status) {
        showBackdrop("Category created", "The new category was added successfully.", "success");
        fetchAllCategories();
        hideCategoryModal();
        createCategoryForm.reset();
      } else {
        showBackdrop("Creation failed", data.log || "Unable to create category.", "error");
      }
    } catch (error) {
      console.error("Error creating category:", error);
      showBackdrop("Creation failed", "Unable to create category at the moment.", "error");
    }
  });

  function fetchAllCategories() {
    fetch("http://127.0.0.1:5000/fetchAllCategories", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
    })
      .then((response) => response.json())
      .then((data) => {
        if (data.status) {
          displayCategories(data.log);
        } else {
          showBackdrop("Load failed", data.log || "Unable to load categories.", "error");
        }
      })
      .catch((error) => {
        console.error("Error fetching categories:", error);
        showBackdrop("Load failed", "Unable to fetch categories right now.", "error");
      });
  }

  function displayCategories(categories) {
    categoryTableBody.innerHTML = "";

    if (!Array.isArray(categories) || categories.length === 0) {
      categoryTableBody.innerHTML = '<tr><td colspan="1" class="empty-state">No categories found.</td></tr>';
      return;
    }

    categories.forEach((category) => {
      const row = document.createElement("tr");
      row.innerHTML = `<td>${category.category || "—"}</td>`;
      categoryTableBody.appendChild(row);
    });
  }

  fetchAllCategories();
  document.getElementById("logout").addEventListener("click", function() {
    localStorage.removeItem("token");
    window.location.href = "/templates/index.html";
  });

  window.goHome = function() {
    window.location.href = "/templates/usersDashboard.html";
  };
});
