/**
 * MEMBER 1 LOGIC
 * Covers: Add Books Validation, Manage Books Search & Filter, Dashboard KPI Sync
 */

// Initial seed data matching the UI mockup
const defaultBooks = [
  { id: 1, title: "Clean Code", author: "Robert C. Martin", isbn: "9780132350884", category: "Programming", quantity: 5, status: "Available" },
  { id: 2, title: "Data Structures & Algorithms", author: "GeeksforGeeks", isbn: "9788194732631", category: "Computer Science", quantity: 8, status: "Available" },
  { id: 3, title: "Python Programming", author: "Guido van Rossum", isbn: "9789355421144", category: "Programming", quantity: 10, status: "Available" },
  { id: 4, title: "Web Development", author: "Jon Duckett", isbn: "9781118907440", category: "Web Tech", quantity: 7, status: "Issued" },
  { id: 5, title: "Machine Learning", author: "Andrew Ng", isbn: "9789389209970", category: "AI & ML", quantity: 6, status: "Available" }
];

// Helper: Read books array from localStorage
function getStoredBooks() {
  const books = localStorage.getItem("lms_books");
  if (!books) {
    localStorage.setItem("lms_books", JSON.stringify(defaultBooks));
    return defaultBooks;
  }
  return JSON.parse(books);
}

// Helper: Save books array to localStorage
function saveBooks(books) {
  localStorage.setItem("lms_books", JSON.stringify(books));
}

// ==========================================
// 1. DASHBOARD LOGIC (dashboard.html)
// ==========================================
function initDashboard() {
  const totalCountEl = document.getElementById("total-books-count");
  const availCountEl = document.getElementById("available-books-count");
  const issuedCountEl = document.getElementById("issued-books-count");
  const donutTotalEl = document.getElementById("donut-total");

  if (!totalCountEl) return;

  const books = getStoredBooks();
  const totalBooks = books.reduce((acc, b) => acc + Number(b.quantity), 0);
  const issuedBooks = books.filter(b => b.status === "Issued").reduce((acc, b) => acc + Number(b.quantity), 0);
  const availableBooks = totalBooks - issuedBooks;

  totalCountEl.textContent = totalBooks;
  availCountEl.textContent = availableBooks;
  issuedCountEl.textContent = issuedBooks;
  if (donutTotalEl) donutTotalEl.textContent = totalBooks;

  // Donut Chart: Library Overview
  const donutCanvas = document.getElementById("overviewChart");
  if (donutCanvas) {
    new Chart(donutCanvas.getContext("2d"), {
      type: "doughnut",
      data: {
        labels: ["Available", "Issued"],
        datasets: [{
          data: [availableBooks, issuedBooks],
          backgroundColor: ["#10b981", "#f59e0b"],
          borderWidth: 0
        }]
      },
      options: {
        cutout: "75%",
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: "bottom" } }
      }
    });
  }

  // Line Chart: Monthly Book Statistics
  const statsCanvas = document.getElementById("statisticsChart");
  if (statsCanvas) {
    new Chart(statsCanvas.getContext("2d"), {
      type: "line",
      data: {
        labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
        datasets: [
          {
            label: "Available",
            data: [65, 70, 80, 85, 90, 95],
            borderColor: "#2563eb",
            backgroundColor: "#2563eb",
            tension: 0.3
          },
          {
            label: "Issued",
            data: [15, 20, 25, 28, 22, 25],
            borderColor: "#f59e0b",
            backgroundColor: "#f59e0b",
            tension: 0.3
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: "top" } }
      }
    });
  }
}

// ==========================================
// 2. ADD BOOK FORM LOGIC (add-books.html)
// ==========================================
function initAddBook() {
  const form = document.getElementById("addBookForm");
  if (!form) return;

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    const title = document.getElementById("bookTitle").value.trim();
    const author = document.getElementById("bookAuthor").value.trim();
    const isbn = document.getElementById("bookISBN").value.trim();
    const category = document.getElementById("bookCategory").value;
    const quantity = parseInt(document.getElementById("bookQuantity").value, 10);
    const description = document.getElementById("bookDescription").value.trim();

    // Validation checks
    if (!title || !author || !isbn || !category || isNaN(quantity) || quantity <= 0) {
      alert("Please fill all required fields correctly.");
      return;
    }

    const books = getStoredBooks();

    // Prevent duplicate ISBN entries
    const exists = books.some(b => b.isbn === isbn);
    if (exists) {
      alert("A book with this ISBN already exists.");
      return;
    }

    const newBook = {
      id: Date.now(),
      title,
      author,
      isbn,
      category,
      quantity,
      status: "Available",
      description
    };

    books.push(newBook);
    saveBooks(books);

    alert("Book added successfully!");
    form.reset();
    window.location.href = "manage-books.html";
  });
}

// ==========================================
// 3. MANAGE BOOKS LOGIC (manage-books.html)
// ==========================================
function initManageBooks() {
  const tableBody = document.getElementById("booksTableBody");
  const searchInput = document.getElementById("tableSearch");
  const categoryFilter = document.getElementById("categoryFilter");
  const availFilter = document.getElementById("availabilityFilter");
  const showingText = document.getElementById("showingEntriesText");

  if (!tableBody) return;

  function renderTable() {
    const books = getStoredBooks();
    const searchTerm = searchInput ? searchInput.value.toLowerCase() : "";
    const selectedCategory = categoryFilter ? categoryFilter.value : "All";
    const selectedAvail = availFilter ? availFilter.value : "All";

    tableBody.innerHTML = "";

    const filtered = books.filter(book => {
      const matchesSearch = book.title.toLowerCase().includes(searchTerm) ||
                            book.author.toLowerCase().includes(searchTerm);
      const matchesCategory = (selectedCategory === "All") || (book.category === selectedCategory);
      const matchesAvail = (selectedAvail === "All") || (book.status === selectedAvail);

      return matchesSearch && matchesCategory && matchesAvail;
    });

    if (filtered.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="9" style="text-align:center; padding: 20px;">No books found matching criteria.</td></tr>`;
      if (showingText) showingText.textContent = "Showing 0 books";
      return;
    }

    filtered.forEach((book, index) => {
      const row = document.createElement("tr");

      row.innerHTML = `
        <td>${index + 1}</td>
        <td>
          <div class="mini-book-cover blue-book">
            <i class="fa-solid fa-book"></i>
          </div>
        </td>
        <td><strong>${book.title}</strong></td>
        <td>${book.author}</td>
        <td>${book.isbn}</td>
        <td><span class="category-tag">${book.category}</span></td>
        <td>${book.quantity}</td>
        <td>
          <span class="status-badge ${book.status.toLowerCase()}">${book.status}</span>
        </td>
        <td>
          <div class="row-actions">
            <button class="action-btn edit" onclick="editBook(${book.id})" title="Edit"><i class="fa-solid fa-pen"></i></button>
            <button class="action-btn delete" onclick="deleteBook(${book.id})" title="Delete"><i class="fa-solid fa-trash"></i></button>
          </div>
        </td>
      `;
      tableBody.appendChild(row);
    });

    if (showingText) {
      showingText.textContent = `Showing 1 to ${filtered.length} of ${filtered.length} books`;
    }
  }

  // Delete Action
  window.deleteBook = function (id) {
    if (confirm("Are you sure you want to delete this book?")) {
      let books = getStoredBooks();
      books = books.filter(b => b.id !== id);
      saveBooks(books);
      renderTable();
    }
  };

  // Edit Action (Prompt-based for client-side vanilla demo)
  window.editBook = function (id) {
    const books = getStoredBooks();
    const book = books.find(b => b.id === id);
    if (!book) return;

    const newQuantity = prompt(`Update quantity for "${book.title}":`, book.quantity);
    if (newQuantity !== null && !isNaN(newQuantity) && Number(newQuantity) >= 0) {
      book.quantity = parseInt(newQuantity, 10);
      saveBooks(books);
      renderTable();
    }
  };

  if (searchInput) searchInput.addEventListener("input", renderTable);
  if (categoryFilter) categoryFilter.addEventListener("change", renderTable);
  if (availFilter) availFilter.addEventListener("change", renderTable);

  renderTable();
}

// Bootstrap on DOM ready
document.addEventListener("DOMContentLoaded", function () {
  initDashboard();
  initAddBook();
  initManageBooks();
});