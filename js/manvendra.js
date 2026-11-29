/**
 * MEMBER 2 LOGIC
 * Covers: Student CRUD, Book Circulation (Issue & Return), Overdue/Fine Tracking
 */

// Default Students
const defaultStudents = [
  { id: 101, roll: "CS-2024-01", name: "Ravi Kumar", dept: "Computer Science", email: "ravi@example.com" },
  { id: 102, roll: "CS-2024-05", name: "Priya Patel", dept: "Information Tech", email: "priya@example.com" },
  { id: 103, roll: "EC-2024-11", name: "Amit Verma", dept: "Electronics", email: "amit@example.com" }
];

// Default Issues
const defaultIssues = [
  { id: 1, bookTitle: "Web Development", studentName: "Ravi Kumar", issueDate: "2026-11-01", dueDate: "2026-11-15", status: "Issued" }
];

function getStoredStudents() {
  const s = localStorage.getItem("lms_students");
  if (!s) {
    localStorage.setItem("lms_students", JSON.stringify(defaultStudents));
    return defaultStudents;
  }
  return JSON.parse(s);
}

function saveStudents(s) {
  localStorage.setItem("lms_students", JSON.stringify(s));
}

function getStoredIssues() {
  const i = localStorage.getItem("lms_issues");
  if (!i) {
    localStorage.setItem("lms_issues", JSON.stringify(defaultIssues));
    return defaultIssues;
  }
  return JSON.parse(i);
}

function saveIssues(i) {
  localStorage.setItem("lms_issues", JSON.stringify(i));
}

// ==========================================
// ISSUE BOOKS CONTROLLER
// ==========================================
function initIssueBooks() {
  const form = document.getElementById("issueBookForm");
  const bookSelect = document.getElementById("issueBookSelect");
  const studentSelect = document.getElementById("issueStudentSelect");
  const tbody = document.getElementById("issuedTableBody");

  if (!form) return;

  // Populate Selects
  const books = JSON.parse(localStorage.getItem("lms_books") || "[]");
  const students = getStoredStudents();

  bookSelect.innerHTML = `<option value="" disabled selected>Choose Book</option>`;
  books.forEach(b => {
    if (b.quantity > 0) {
      bookSelect.innerHTML += `<option value="${b.title}">${b.title} (Qty: ${b.quantity})</option>`;
    }
  });

  studentSelect.innerHTML = `<option value="" disabled selected>Choose Student</option>`;
  students.forEach(s => {
    studentSelect.innerHTML += `<option value="${s.name}">${s.name} (${s.roll})</option>`;
  });

  // Set today as default issue date
  const today = new Date().toISOString().split("T")[0];
  document.getElementById("issueDate").value = today;

  function renderTable() {
    const issues = getStoredIssues();
    tbody.innerHTML = "";
    issues.forEach((item, index) => {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td>${index + 1}</td>
        <td><strong>${item.bookTitle}</strong></td>
        <td>${item.studentName}</td>
        <td>${item.issueDate}</td>
        <td>${item.dueDate}</td>
        <td><span class="status-badge ${item.status === 'Issued' ? 'issued' : 'available'}">${item.status}</span></td>
      `;
      tbody.appendChild(row);
    });
  }

  form.addEventListener("submit", function(e) {
    e.preventDefault();
    const bookTitle = bookSelect.value;
    const studentName = studentSelect.value;
    const issueDate = document.getElementById("issueDate").value;
    const dueDate = document.getElementById("dueDate").value;

    const issues = getStoredIssues();
    issues.push({
      id: Date.now(),
      bookTitle,
      studentName,
      issueDate,
      dueDate,
      status: "Issued"
    });
    saveIssues(issues);

    // Decrement available book quantity
    let allBooks = JSON.parse(localStorage.getItem("lms_books") || "[]");
    const bookObj = allBooks.find(b => b.title === bookTitle);
    if (bookObj && bookObj.quantity > 0) {
      bookObj.quantity = Number(bookObj.quantity) - 1;
      localStorage.setItem("lms_books", JSON.stringify(allBooks));
    }

    alert(`Issued "${bookTitle}" to ${studentName}!`);
    renderTable();
  });

  renderTable();
}

// ==========================================
// RETURN BOOKS CONTROLLER
// ==========================================
function initReturnBooks() {
  const tbody = document.getElementById("returnTableBody");
  if (!tbody) return;

  function renderReturnTable() {
    const issues = getStoredIssues();
    tbody.innerHTML = "";
    const activeLoans = issues.filter(i => i.status === "Issued");

    if (activeLoans.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding: 20px;">No books currently awaiting return.</td></tr>`;
      return;
    }

    activeLoans.forEach(loan => {
      const today = new Date().toISOString().split("T")[0];
      const isOverdue = today > loan.dueDate;

      const row = document.createElement("tr");
      row.innerHTML = `
        <td>#LN-${loan.id}</td>
        <td><strong>${loan.bookTitle}</strong></td>
        <td>${loan.studentName}</td>
        <td>${loan.dueDate}</td>
        <td><span class="${isOverdue ? 'due-fine-badge' : ''}">${isOverdue ? 'Overdue (₹50 Fine)' : 'No Fine'}</span></td>
        <td>
          <button class="btn btn-success" style="padding: 6px 12px; font-size: 12px;" onclick="processReturn(${loan.id}, '${loan.bookTitle}')">
            <i class="fa-solid fa-rotate-left"></i> Mark Returned
          </button>
        </td>
      `;
      tbody.appendChild(row);
    });
  }

  window.processReturn = function(loanId, bookTitle) {
    let issues = getStoredIssues();
    const loan = issues.find(i => i.id === loanId);
    if (loan) {
      loan.status = "Returned";
      saveIssues(issues);

      // Increment back stock in books collection
      let allBooks = JSON.parse(localStorage.getItem("lms_books") || "[]");
      const bookObj = allBooks.find(b => b.title === bookTitle);
      if (bookObj) {
        bookObj.quantity = Number(bookObj.quantity) + 1;
        localStorage.setItem("lms_books", JSON.stringify(allBooks));
      }

      alert(`Successfully returned "${bookTitle}"!`);
      renderReturnTable();
    }
  };

  renderReturnTable();
}

// ==========================================
// STUDENT DIRECTORY CONTROLLER
// ==========================================
function initStudents() {
  const form = document.getElementById("addStudentForm");
  const tbody = document.getElementById("studentTableBody");
  if (!form || !tbody) return;

  function renderStudents() {
    const students = getStoredStudents();
    tbody.innerHTML = "";

    students.forEach((s, idx) => {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td>${idx + 1}</td>
        <td><strong>${s.roll}</strong></td>
        <td>${s.name}</td>
        <td>${s.dept}</td>
        <td>${s.email}</td>
        <td>
          <button class="action-btn delete" onclick="deleteStudent(${s.id})" title="Remove"><i class="fa-solid fa-trash"></i></button>
        </td>
      `;
      tbody.appendChild(row);
    });
  }

  form.addEventListener("submit", function(e) {
    e.preventDefault();
    const students = getStoredStudents();
    const newStudent = {
      id: Date.now(),
      name: document.getElementById("studentName").value.trim(),
      roll: document.getElementById("studentRoll").value.trim(),
      dept: document.getElementById("studentDept").value,
      email: document.getElementById("studentEmail").value.trim()
    };
    students.push(newStudent);
    saveStudents(students);
    alert("Student registered successfully!");
    form.reset();
    renderStudents();
  });

  window.deleteStudent = function(id) {
    if (confirm("Remove student from registry?")) {
      let students = getStoredStudents();
      students = students.filter(s => s.id !== id);
      saveStudents(students);
      renderStudents();
    }
  };

  renderStudents();
}

// Bootstrap
document.addEventListener("DOMContentLoaded", function() {
  initIssueBooks();
  initReturnBooks();
  initStudents();
});