document.addEventListener("DOMContentLoaded", () => {
  const createUnitForm = document.getElementById("createUnitForm");
  const unitsTableBody = document.getElementById("unitsTableBody");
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

  fetchUserData();
  fetchAllUnits();

  createUnitForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const formData = new FormData(createUnitForm);
      const payload = {};

      formData.forEach((value, key) => {
          payload[key] = value;
      });

      try {
          const response = await fetch("http://127.0.0.1:5000/createUnit", {
              method: "POST",
              headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${localStorage.getItem("token")}`
              },
              body: JSON.stringify(payload)
          });

          const data = await response.json();
          if (data.status) {
              showBackdrop("Unit created", "The unit was added successfully.", "success");
              createUnitForm.reset();
              fetchAllUnits();
          } else {
              showBackdrop("Creation failed", data.log || "Unable to create unit.", "error");
          }
      } catch (error) {
          console.error("Error creating unit:", error);
          showBackdrop("Creation failed", "Unable to create unit right now.", "error");
      }
  });

  async function fetchAllUnits() {
      try {
          const response = await fetch("http://127.0.0.1:5000/fetchAllUnits", {
              method: "POST",
              headers: {
                  Authorization: `Bearer ${localStorage.getItem("token")}`
              }
          });

          const data = await response.json();
          if (data.status) {
              displayUnits(data.log);
          } else {
              showBackdrop("Load failed", data.log || "Unable to load units.", "error");
          }
      } catch (error) {
          console.error("Error fetching units:", error);
          showBackdrop("Load failed", "Unable to fetch units at the moment.", "error");
      }
  }

  function displayUnits(units) {
      unitsTableBody.innerHTML = "";

      if (!Array.isArray(units) || units.length === 0) {
          unitsTableBody.innerHTML = '<tr><td colspan="3" class="empty-state">No units found.</td></tr>';
          return;
      }

      units.forEach((unit) => {
          const row = document.createElement("tr");
          row.innerHTML = `
              <td>${unit.unitId || "—"}</td>
              <td>${unit.unit || "—"}</td>
              <td>${unit.others || "N/A"}</td>
          `;
          unitsTableBody.appendChild(row);
      });
  }

  async function fetchUserData() {
      const token = localStorage.getItem("token");
      if (!token) {
          showBackdrop("Authentication required", "Please sign in again.", "error");
          setTimeout(() => {
              window.location.href = "/templates/index.html";
          }, 1200);
          return;
      }

      try {
          const response = await fetch("http://127.0.0.1:5000/profile", {
              method: "POST",
              headers: {
                  Authorization: `Bearer ${token}`
              }
          });

          const result = await response.json();
          if (result.status) {
              const currentHour = new Date().getHours();
              const greeting = currentHour < 12 ? "Good Morning" : currentHour < 18 ? "Good Afternoon" : "Good Evening";
              document.getElementById("greeting").textContent = `${greeting}, ${result.userName || "Admin"}`;
              document.getElementById("user-info").textContent = `Logged in as: ${result.userName || "User"}`;
          } else {
              showBackdrop("Session expired", result.log || "Your session has expired.", "error");
              setTimeout(() => {
                  window.location.href = "/templates/index.html";
              }, 1200);
          }
      } catch (error) {
          console.error("Error fetching user data:", error);
          showBackdrop("Profile error", "Unable to load your session.", "error");
      }
  }

  document.getElementById("logout").onclick = function() {
      localStorage.removeItem("token");
      window.location.href = "/templates/index.html";
  };

  window.goHome = function() {
      window.location.href = "/templates/usersDashboard.html";
  };
});
