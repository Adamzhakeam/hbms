document.addEventListener("DOMContentLoaded", function () {
    const openBackdropBtn = document.getElementById("open-backdrop");
    const closeBackdropBtn = document.getElementById("close-backdrop");
    const backdrop = document.getElementById("expense-backdrop");
    const expenseForm = document.getElementById("expenseForm");
    const expensesTableBody = document.getElementById("expensesTableBody");
    const totalAmount = document.getElementById("totalAmount");
    const filter = document.getElementById("filter");
    const fetchFilteredBtn = document.getElementById("fetch-filtered");
    const fetchByDateBtn = document.getElementById("fetchByDateBtn");
    const fetchByRangeBtn = document.getElementById("fetchByRangeBtn");
    const alertBackdrop = document.getElementById("backdrop");
    const backdropTitle = document.getElementById("backdropTitle");
    const backdropMessage = document.getElementById("backdropMessage");
    const backdropIcon = document.getElementById("backdropIcon");
    const closeBackdropNoticeBtn = document.getElementById("closeBackdropBtn");

    function showBackdrop(title, message, type = "error") {
        backdropTitle.textContent = title;
        backdropMessage.textContent = message;
        alertBackdrop.classList.remove("hidden");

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
        alertBackdrop.classList.add("hidden");
    }

    closeBackdropNoticeBtn.addEventListener("click", hideBackdrop);
    alertBackdrop.addEventListener("click", (event) => {
        if (event.target === alertBackdrop) {
            hideBackdrop();
        }
    });

    function openExpenseModal() {
        backdrop.classList.remove("hidden");
    }

    function closeExpenseModal() {
        backdrop.classList.add("hidden");
    }

    openBackdropBtn.addEventListener("click", openExpenseModal);
    closeBackdropBtn.addEventListener("click", closeExpenseModal);
    backdrop.addEventListener("click", (event) => {
        if (event.target === backdrop) {
            closeExpenseModal();
        }
    });

    expenseForm.addEventListener("submit", function (e) {
        e.preventDefault();
        const formData = new FormData(expenseForm);
        const data = Object.fromEntries(formData.entries());

        fetch("http://127.0.0.1:5000/createAnExpense", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        })
        .then(response => response.json())
        .then((data) => {
            if (data.status) {
                showBackdrop("Expense added", "The expense was recorded successfully.", "success");
                fetchExpenses();
                closeExpenseModal();
                expenseForm.reset();
            } else {
                showBackdrop("Creation failed", data.log || "Unable to add expense.", "error");
            }
        })
        .catch((error) => {
            console.error("Expense creation error:", error);
            showBackdrop("Creation failed", "Unable to add expense right now.", "error");
        });
    });

    function fetchExpenses() {
        fetch("http://127.0.0.1:5000/fetchAllExpense", {
            method: "POST"
        })
        .then(response => response.json())
        .then((data) => {
            if (data.status) {
                renderExpenses(data.log);
            } else {
                showBackdrop("Load failed", data.log || "Unable to load expenses.", "error");
            }
        })
        .catch((error) => {
            console.error("Expense fetch error:", error);
            showBackdrop("Load failed", "Unable to fetch expenses at the moment.", "error");
        });
    }

    function formatMoney(value) {
        const amount = Number(value || 0);
        return new Intl.NumberFormat("en-UG", {
            style: "currency",
            currency: "UGX",
            maximumFractionDigits: 2
        }).format(amount);
    }

    function renderExpenses(expenses) {
        expensesTableBody.innerHTML = "";
        let total = 0;

        if (!Array.isArray(expenses) || expenses.length === 0) {
            expensesTableBody.innerHTML = '<tr><td colspan="4" class="empty-state">No expenses found.</td></tr>';
            totalAmount.textContent = formatMoney(0);
            return;
        }

        expenses.forEach((expense) => {
            const row = document.createElement("tr");
            row.innerHTML = `
                <td>${expense.dateOfExpense || "—"}</td>
                <td>${expense.description || "—"}</td>
                <td>${formatMoney(expense.amountSpent)}</td>
                <td>${expense.others || "N/A"}</td>
            `;
            expensesTableBody.appendChild(row);
            total += parseFloat(expense.amountSpent || 0);
        });

        totalAmount.textContent = formatMoney(total);
    }

    fetchFilteredBtn.addEventListener("click", function () {
        const selectedFilter = filter.value;
        fetch("http://127.0.0.1:5000/fetchSpecificExpense", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ filter: selectedFilter })
        })
        .then(response => response.json())
        .then((data) => {
            if (data.status) {
                renderExpenses(data.log);
            } else {
                showBackdrop("Fetch failed", data.log || "Unable to fetch filtered expenses.", "error");
            }
        })
        .catch((error) => {
            console.error("Filtered expense fetch error:", error);
            showBackdrop("Fetch failed", "Unable to fetch filtered expenses.", "error");
        });
    });

    fetchByDateBtn.addEventListener("click", function () {
        const specificDate = document.getElementById("specificDate").value;
        if (!specificDate) {
            showBackdrop("Date required", "Please select a specific date.", "error");
            return;
        }

        fetch("http://127.0.0.1:5000/fetchSpecificDateExpenses", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ specificDate })
        })
        .then(response => response.json())
        .then((data) => {
            if (data.status) {
                renderExpenses(data.log);
            } else {
                showBackdrop("Fetch failed", data.log || "Unable to load expenses for that date.", "error");
            }
        })
        .catch((error) => {
            console.error("Date-specific fetch error:", error);
            showBackdrop("Fetch failed", "Unable to fetch expenses for the selected date.", "error");
        });
    });

    fetchByRangeBtn.addEventListener("click", function () {
        const dateFrom = document.getElementById("dateFrom").value;
        const dateTo = document.getElementById("dateTo").value;

        if (!dateFrom || !dateTo) {
            showBackdrop("Date range required", "Please select both start and end dates.", "error");
            return;
        }

        fetch("http://127.0.0.1:5000/fetchExpensesFromTo", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ dateFrom, dateTo })
        })
        .then(response => response.json())
        .then((data) => {
            if (data.status) {
                renderExpenses(data.log);
            } else {
                showBackdrop("Fetch failed", data.log || "Unable to load expenses in that range.", "error");
            }
        })
        .catch((error) => {
            console.error("Range fetch error:", error);
            showBackdrop("Fetch failed", "Unable to fetch expenses for the selected range.", "error");
        });
    });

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
            console.error("Profile fetch error:", error);
            showBackdrop("Profile error", "Unable to load your session.", "error");
        }
    }

    document.getElementById("logoutBtn").addEventListener("click", function () {
        localStorage.removeItem("token");
        window.location.href = "/templates/index.html";
    });

    window.goHome = function () {
        window.location.href = "/templates/usersDashboard.html";
    };

    fetchUserData();
    fetchExpenses();
});
