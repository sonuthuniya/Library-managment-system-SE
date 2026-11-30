/**
 * MEMBER 1 LOGIC
 * Covers: Dashboard Analytics & Feeds, Add Book Validation, Manage Books Search, Filter, Pagination & Edit Modal
 */
(function () {
  "use strict";

  const COVER_CLASS_BY_CATEGORY = {
    "Programming": "blue-book",
    "Computer Science": "green-book",
    "Web Tech": "brown-book",
    "AI & ML": "purple-book",
    "Database": "slate-book",
    "Networking": "blue-book"
  };

  function normalizeIsbn(isbn) {
    return String(isbn || "").replace(/[-\s]/g, "").toUpperCase();
  }

  function getActiveLoanCountForBook(book, activeIssues) {
    return activeIssues.filter(
      (loan) => loan.bookId === book.id || (!loan.bookId && loan.bookTitle === book.title)
    ).length;
  }

  // ==========================================
  // 1. DASHBOARD LOGIC (dashboard.html)
  // ==========================================
  function initDashboard() {
    const totalCountEl = document.getElementById("total-books-count");
    const availCountEl = document.getElementById("available-books-count");
    const issuedCountEl = document.getElementById("issued-books-count");
    const studentsCountEl = document.getElementById("students-count");
    const totalTitlesSubEl = document.getElementById("total-titles-sub");
    const overdueSubEl = document.getElementById("overdue-loans-sub");
    const donutTotalEl = document.getElementById("donut-total");

    if (!totalCountEl) return;

    const books = LMS.getStoredBooks();
    const issues = LMS.getStoredIssues();
    const students = LMS.getStoredStudents();
    const today = LMS.getLocalToday();

    const availableCopies = books.reduce((sum, b) => sum + Math.max(0, Number(b.quantity) || 0), 0);
    const activeLoans = issues.filter((i) => i.status === "Issued");
    const issuedCopies = activeLoans.length;
    const totalCopies = availableCopies + issuedCopies;
    const overdueLoans = activeLoans.filter((i) => today > i.dueDate).length;

    totalCountEl.textContent = totalCopies;
    availCountEl.textContent = availableCopies;
    issuedCountEl.textContent = issuedCopies;
    if (studentsCountEl) studentsCountEl.textContent = students.length;
    if (totalTitlesSubEl) totalTitlesSubEl.textContent = `${books.length} unique title${books.length === 1 ? "" : "s"}`;
    if (overdueSubEl) {
      overdueSubEl.textContent = `${overdueLoans} overdue`;
      overdueSubEl.style.color = overdueLoans > 0 ? "var(--danger-red)" : "var(--text-muted)";
    }
    if (donutTotalEl) donutTotalEl.textContent = totalCopies;

    // Donut Chart: Circulation Overview
    const donutCanvas = document.getElementById("overviewChart");
    if (donutCanvas && typeof Chart !== "undefined") {
      new Chart(donutCanvas.getContext("2d"), {
        type: "doughnut",
        data: {
          labels: ["Available", "Issued"],
          datasets: [
            {
              data: totalCopies > 0 ? [availableCopies, issuedCopies] : [1, 0],
              backgroundColor: totalCopies > 0 ? ["#10b981", "#f59e0b"] : ["#cbd5e1", "#e2e8f0"],
              borderWidth: 0
            }
          ]
        },
        options: {
          cutout: "74%",
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: "bottom" }
          }
        }
      });
    }

    // Bar Chart: Catalog Stock by Category
    const statsCanvas = document.getElementById("statisticsChart");
    if (statsCanvas && typeof Chart !== "undefined") {
      const categoryLabels = LMS.CATEGORIES;
      const availableByCat = categoryLabels.map((cat) =>
        books
          .filter((b) => b.category === cat)
          .reduce((sum, b) => sum + Math.max(0, Number(b.quantity) || 0), 0)
      );
      const issuedByCat = categoryLabels.map((cat) => {
        const catBooks = books.filter((b) => b.category === cat);
        return catBooks.reduce((sum, b) => sum + getActiveLoanCountForBook(b, activeLoans), 0);
      });

      new Chart(statsCanvas.getContext("2d"), {
        type: "bar",
        data: {
          labels: categoryLabels,
          datasets: [
            {
              label: "Available",
              data: availableByCat,
              backgroundColor: "#2563eb",
              borderRadius: 6
            },
            {
              label: "Issued",
              data: issuedByCat,
              backgroundColor: "#f59e0b",
              borderRadius: 6
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: "top" }
          },
          scales: {
            y: {
              beginAtZero: true,
              ticks: { precision: 0 }
            }
          }
        }
      });
    }

    // Recent Activities Feed
    const activityList = document.getElementById("activity-list");
    if (activityList) {
      const activities = LMS.getStoredActivities().slice(0, 5);
      const iconByType = {
        add_book: { icon: "fa-book-medical", bg: "green-bg" },
        edit_book: { icon: "fa-pen", bg: "blue-bg" },
        delete_book: { icon: "fa-trash", bg: "red-bg" },
        issue: { icon: "fa-hand-holding-hand", bg: "orange-bg" },
        return: { icon: "fa-rotate-left", bg: "green-bg" },
        add_student: { icon: "fa-user-plus", bg: "blue-bg" },
        edit_student: { icon: "fa-user-pen", bg: "blue-bg" },
        delete_student: { icon: "fa-user-minus", bg: "red-bg" },
        profile: { icon: "fa-id-card", bg: "blue-bg" }
      };

      if (activities.length === 0) {
        activityList.innerHTML = `<li style="color:var(--text-muted); font-size:13.5px;">No recent activities yet.</li>`;
      } else {
        activityList.innerHTML = activities
          .map((act) => {
            const meta = iconByType[act.type] || { icon: "fa-circle-info", bg: "blue-bg" };
            return `
              <li>
                <div class="icon-wrap ${meta.bg}"><i class="fa-solid ${meta.icon}"></i></div>
                <div class="activity-text">
                  <p>${LMS.escapeHtml(act.message)}</p>
                  <small>${LMS.escapeHtml(LMS.formatRelativeTime(act.timestamp))}</small>
                </div>
              </li>
            `;
          })
          .join("");
      }
    }

    // Most Borrowed Books Feed
    const topBooksList = document.getElementById("top-books-list");
    if (topBooksList) {
      const ranked = [...books]
        .sort((a, b) => (Number(b.checkoutCount) || 0) - (Number(a.checkoutCount) || 0))
        .slice(0, 4);

      if (ranked.length === 0) {
        topBooksList.innerHTML = `<li style="color:var(--text-muted); font-size:13.5px;">No books in catalog yet.</li>`;
      } else {
        topBooksList.innerHTML = ranked
          .map((book, idx) => {
            const coverClass = COVER_CLASS_BY_CATEGORY[book.category] || "blue-book";
            const shortTag = book.title
              .split(/\s+/)
              .slice(0, 2)
              .map((w) => w[0] || "")
              .join("")
              .toUpperCase();
            const count = Number(book.checkoutCount) || 0;
            return `
              <li>
                <span class="rank-num">${idx + 1}</span>
                <div class="mini-book-cover ${coverClass}">${LMS.escapeHtml(shortTag || "BK")}</div>
                <div class="book-info">
                  <strong>${LMS.escapeHtml(book.title)}</strong>
                  <small>${LMS.escapeHtml(book.author)}</small>
                </div>
                <span class="checkout-count">${count} loan${count === 1 ? "" : "s"}</span>
              </li>
            `;
          })
          .join("");
      }
    }
  }

  // ==========================================
  // 2. ADD BOOK FORM LOGIC (addBook.html)
  // ==========================================
  function initAddBook() {
    const form = document.getElementById("addBookForm");
    if (!form) return;

    const importBtn = document.getElementById("importBooksFromAddBtn");
    if (importBtn && window.LMSImporter) {
      importBtn.addEventListener("click", () => {
        window.LMSImporter.openImportModal("books", () => {
          setTimeout(() => {
            window.location.href = "manageBook.html";
          }, 500);
        });
      });
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();

      const title = document.getElementById("bookTitle").value.trim();
      const author = document.getElementById("bookAuthor").value.trim();
      const isbn = document.getElementById("bookISBN").value.trim();
      const category = document.getElementById("bookCategory").value;
      const quantity = parseInt(document.getElementById("bookQuantity").value, 10);
      const description = document.getElementById("bookDescription").value.trim();

      if (!title || !author || !isbn || !category || Number.isNaN(quantity) || quantity <= 0) {
        LMS.showToast("Please fill all required fields with valid values.", "error");
        return;
      }

      const normIsbn = normalizeIsbn(isbn);
      if (normIsbn.length < 10 || normIsbn.length > 13 || !/^[0-9X]+$/.test(normIsbn)) {
        LMS.showToast("Please enter a valid 10 or 13 digit ISBN.", "error");
        return;
      }

      const books = LMS.getStoredBooks();
      if (books.some((b) => normalizeIsbn(b.isbn) === normIsbn)) {
        LMS.showToast("A book with this ISBN already exists in the catalog.", "error");
        return;
      }

      const newBook = {
        id: Date.now(),
        title,
        author,
        isbn,
        category,
        quantity,
        checkoutCount: 0,
        description
      };

      books.push(newBook);
      LMS.saveBooks(books);
      LMS.logActivity("add_book", `New book added: ${title}`);
      LMS.showToast(`"${title}" added to catalog!`, "success");
      form.reset();

      setTimeout(() => {
        window.location.href = "manageBook.html";
      }, 650);
    });
  }

  // ==========================================
  // 3. MANAGE BOOKS LOGIC (manageBook.html)
  // ==========================================
  function initManageBooks() {
    const tableBody = document.getElementById("booksTableBody");
    const searchInput = document.getElementById("tableSearch");
    const categoryFilter = document.getElementById("categoryFilter");
    const availFilter = document.getElementById("availabilityFilter");
    const showingText = document.getElementById("showingEntriesText");
    const paginationContainer = document.getElementById("paginationButtons");

    if (!tableBody) return;

    const PAGE_SIZE = 6;
    let currentPage = 1;

    // Pre-populate search from ?q= query param
    const params = new URLSearchParams(window.location.search);
    const initialQ = params.get("q");
    if (initialQ && searchInput) {
      searchInput.value = initialQ;
    }

    function openEditBookModal(bookId) {
      const books = LMS.getStoredBooks();
      const book = books.find((b) => b.id === bookId);
      if (!book) return;

      const categoryOptions = LMS.CATEGORIES.map(
        (cat) =>
          `<option value="${LMS.escapeHtml(cat)}" ${book.category === cat ? "selected" : ""}>${LMS.escapeHtml(cat)}</option>`
      ).join("");

      LMS.openCustomModal({
        title: "Edit Book Details",
        iconClass: "fa-pen-to-square",
        bodyHtml: `
          <form id="editBookModalForm" style="display:flex; flex-direction:column; gap:14px;">
            <div class="form-group">
              <label>Book Title <span>*</span></label>
              <input type="text" id="editBookTitle" value="${LMS.escapeHtml(book.title)}" required>
            </div>
            <div class="form-group">
              <label>Author <span>*</span></label>
              <input type="text" id="editBookAuthor" value="${LMS.escapeHtml(book.author)}" required>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
              <div class="form-group">
                <label>ISBN <span>*</span></label>
                <input type="text" id="editBookIsbn" value="${LMS.escapeHtml(book.isbn)}" required>
              </div>
              <div class="form-group">
                <label>Stock Quantity <span>*</span></label>
                <input type="number" id="editBookQuantity" min="0" value="${Number(book.quantity)}" required>
              </div>
            </div>
            <div class="form-group">
              <label>Category <span>*</span></label>
              <select id="editBookCategory" required>${categoryOptions}</select>
            </div>
            <div class="form-group">
              <label>Description</label>
              <textarea id="editBookDescription" rows="3">${LMS.escapeHtml(book.description || "")}</textarea>
            </div>
          </form>
        `,
        footerHtml: `
          <button type="button" class="btn btn-secondary" data-action="cancel">Cancel</button>
          <button type="submit" form="editBookModalForm" class="btn btn-primary">Save Changes</button>
        `,
        onMount: (el, close) => {
          el.querySelector('[data-action="cancel"]').addEventListener("click", close);
          el.querySelector("#editBookModalForm").addEventListener("submit", (e) => {
            e.preventDefault();
            const title = el.querySelector("#editBookTitle").value.trim();
            const author = el.querySelector("#editBookAuthor").value.trim();
            const isbn = el.querySelector("#editBookIsbn").value.trim();
            const quantity = parseInt(el.querySelector("#editBookQuantity").value, 10);
            const category = el.querySelector("#editBookCategory").value;
            const description = el.querySelector("#editBookDescription").value.trim();

            if (!title || !author || !isbn || Number.isNaN(quantity) || quantity < 0) {
              LMS.showToast("Please enter valid book details.", "error");
              return;
            }

            const normIsbn = normalizeIsbn(isbn);
            const duplicate = books.some(
              (b) => b.id !== bookId && normalizeIsbn(b.isbn) === normIsbn
            );
            if (duplicate) {
              LMS.showToast("Another book already uses this ISBN.", "error");
              return;
            }

            book.title = title;
            book.author = author;
            book.isbn = isbn;
            book.quantity = quantity;
            book.category = category;
            book.description = description;

            LMS.saveBooks(books);
            LMS.logActivity("edit_book", `Updated book details: ${title}`);
            close();
            LMS.showToast("Book updated successfully.", "success");
            renderTable();
          });
        }
      });
    }

    async function handleDeleteBook(bookId) {
      const books = LMS.getStoredBooks();
      const book = books.find((b) => b.id === bookId);
      if (!book) return;

      const activeLoans = LMS.getStoredIssues().filter((i) => i.status === "Issued");
      const activeCount = getActiveLoanCountForBook(book, activeLoans);
      if (activeCount > 0) {
        LMS.showToast(
          `Cannot delete "${book.title}" while ${activeCount} cop${activeCount === 1 ? "y is" : "ies are"} still issued.`,
          "warning"
        );
        return;
      }

      const confirmed = await LMS.showConfirm({
        title: "Delete Book",
        message: `Are you sure you want to remove "${book.title}" from the catalog?`,
        confirmText: "Delete",
        danger: true
      });
      if (!confirmed) return;

      const updated = books.filter((b) => b.id !== bookId);
      LMS.saveBooks(updated);
      LMS.logActivity("delete_book", `Removed book from catalog: ${book.title}`);
      LMS.showToast(`"${book.title}" removed.`, "info");
      renderTable();
    }

    function renderPagination(totalItems, totalPages) {
      if (!paginationContainer) return;
      paginationContainer.innerHTML = "";

      if (totalItems === 0) return;

      const prevBtn = document.createElement("button");
      prevBtn.className = "page-btn";
      prevBtn.textContent = "Previous";
      prevBtn.disabled = currentPage <= 1;
      prevBtn.addEventListener("click", () => {
        if (currentPage > 1) {
          currentPage--;
          renderTable();
        }
      });
      paginationContainer.appendChild(prevBtn);

      for (let p = 1; p <= totalPages; p++) {
        const pageBtn = document.createElement("button");
        pageBtn.className = `page-btn ${p === currentPage ? "active" : ""}`;
        pageBtn.textContent = String(p);
        pageBtn.addEventListener("click", () => {
          currentPage = p;
          renderTable();
        });
        paginationContainer.appendChild(pageBtn);
      }

      const nextBtn = document.createElement("button");
      nextBtn.className = "page-btn";
      nextBtn.textContent = "Next";
      nextBtn.disabled = currentPage >= totalPages;
      nextBtn.addEventListener("click", () => {
        if (currentPage < totalPages) {
          currentPage++;
          renderTable();
        }
      });
      paginationContainer.appendChild(nextBtn);
    }

    function renderTable() {
      const books = LMS.getStoredBooks();
      const activeLoans = LMS.getStoredIssues().filter((i) => i.status === "Issued");
      const searchTerm = searchInput ? searchInput.value.trim().toLowerCase() : "";
      const selectedCategory = categoryFilter ? categoryFilter.value : "All";
      const selectedAvail = availFilter ? availFilter.value : "All";

      const filtered = books.filter((book) => {
        const matchesSearch =
          book.title.toLowerCase().includes(searchTerm) ||
          book.author.toLowerCase().includes(searchTerm) ||
          book.isbn.toLowerCase().includes(searchTerm);
        const matchesCategory = selectedCategory === "All" || book.category === selectedCategory;
        const statusText = Number(book.quantity) > 0 ? "Available" : "Out of Stock";
        const matchesAvail = selectedAvail === "All" || statusText === selectedAvail;
        return matchesSearch && matchesCategory && matchesAvail;
      });

      const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
      if (currentPage > totalPages) currentPage = totalPages;

      tableBody.innerHTML = "";

      if (filtered.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="10" style="text-align:center; padding: 28px; color: var(--text-muted);">No books found matching your criteria.</td></tr>`;
        if (showingText) showingText.textContent = "Showing 0 books";
        renderPagination(0, 1);
        return;
      }

      const startIdx = (currentPage - 1) * PAGE_SIZE;
      const pageItems = filtered.slice(startIdx, startIdx + PAGE_SIZE);

      pageItems.forEach((book, idx) => {
        const issuedCount = getActiveLoanCountForBook(book, activeLoans);
        const isAvailable = Number(book.quantity) > 0;
        const statusLabel = isAvailable ? "Available" : "Out of Stock";
        const statusClass = isAvailable ? "available" : "out-of-stock";
        const coverClass = COVER_CLASS_BY_CATEGORY[book.category] || "blue-book";

        const row = document.createElement("tr");
        row.innerHTML = `
          <td>${startIdx + idx + 1}</td>
          <td>
            <div class="mini-book-cover ${coverClass}">
              <i class="fa-solid fa-book"></i>
            </div>
          </td>
          <td>
            <strong>${LMS.escapeHtml(book.title)}</strong>
            ${book.description ? `<div style="font-size:12px; color:var(--text-muted); max-width:240px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${LMS.escapeHtml(book.description)}</div>` : ""}
          </td>
          <td>${LMS.escapeHtml(book.author)}</td>
          <td>${LMS.escapeHtml(book.isbn)}</td>
          <td><span class="category-tag">${LMS.escapeHtml(book.category)}</span></td>
          <td><strong>${Number(book.quantity)}</strong></td>
          <td>${issuedCount}</td>
          <td><span class="status-badge ${statusClass}">${statusLabel}</span></td>
          <td>
            <div class="row-actions">
              <button type="button" class="action-btn edit" data-action="edit" data-id="${book.id}" title="Edit Book">
                <i class="fa-solid fa-pen"></i>
              </button>
              <button type="button" class="action-btn delete" data-action="delete" data-id="${book.id}" title="Delete Book">
                <i class="fa-solid fa-trash"></i>
              </button>
            </div>
          </td>
        `;
        tableBody.appendChild(row);
      });

      if (showingText) {
        const endNum = startIdx + pageItems.length;
        showingText.textContent = `Showing ${startIdx + 1} to ${endNum} of ${filtered.length} book${filtered.length === 1 ? "" : "s"}`;
      }
      renderPagination(filtered.length, totalPages);
    }

    tableBody.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action]");
      if (!btn) return;
      const id = Number(btn.dataset.id);
      if (btn.dataset.action === "edit") {
        openEditBookModal(id);
      } else if (btn.dataset.action === "delete") {
        handleDeleteBook(id);
      }
    });

    if (searchInput) {
      searchInput.addEventListener("input", () => {
        currentPage = 1;
        renderTable();
      });
    }
    if (categoryFilter) {
      categoryFilter.addEventListener("change", () => {
        currentPage = 1;
        renderTable();
      });
    }
    if (availFilter) {
      availFilter.addEventListener("change", () => {
        currentPage = 1;
        renderTable();
      });
    }

    const importBtn = document.getElementById("importBooksBtn");
    if (importBtn && window.LMSImporter) {
      importBtn.addEventListener("click", () => {
        window.LMSImporter.openImportModal("books", () => {
          currentPage = 1;
          renderTable();
        });
      });
    }

    const exportBtn = document.getElementById("exportBooksBtn");
    if (exportBtn && window.LMSImporter) {
      exportBtn.addEventListener("click", () => {
        window.LMSImporter.exportRecords("books", "csv");
      });
    }

    renderTable();
  }

  document.addEventListener("DOMContentLoaded", function () {
    initDashboard();
    initAddBook();
    initManageBooks();
  });
})();
