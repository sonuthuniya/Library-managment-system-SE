/**
 * MEMBER 2 LOGIC
 * Covers: Student CRUD + Edit Modal, Book Circulation (Issue & Return), Dynamic Overdue/Fine Tracking
 */
(function () {
  "use strict";

  // ==========================================
  // 1. ISSUE BOOKS CONTROLLER (issueBook.html)
  // ==========================================
  function initIssueBooks() {
    const form = document.getElementById("issueBookForm");
    const bookSelect = document.getElementById("issueBookSelect");
    const studentSelect = document.getElementById("issueStudentSelect");
    const issueDateInput = document.getElementById("issueDate");
    const dueDateInput = document.getElementById("dueDate");
    const tbody = document.getElementById("issuedTableBody");
    const searchInput = document.getElementById("issueSearch");
    const statusFilter = document.getElementById("issueStatusFilter");

    if (!form || !bookSelect || !studentSelect || !tbody) return;

    const settings = LMS.getSettings();
    const today = LMS.getLocalToday();
    issueDateInput.value = today;
    dueDateInput.value = LMS.addDays(today, settings.loanDays || 14);
    dueDateInput.min = today;

    issueDateInput.addEventListener("change", () => {
      if (issueDateInput.value) {
        dueDateInput.min = issueDateInput.value;
        if (!dueDateInput.value || dueDateInput.value < issueDateInput.value) {
          dueDateInput.value = LMS.addDays(issueDateInput.value, settings.loanDays || 14);
        }
      }
    });

    function populateSelects() {
      const books = LMS.getStoredBooks();
      const students = LMS.getStoredStudents();

      const prevBook = bookSelect.value;
      const prevStudent = studentSelect.value;

      const availableBooks = books.filter((b) => Number(b.quantity) > 0);
      bookSelect.innerHTML = `<option value="" disabled selected>${availableBooks.length ? "Choose Book" : "No Books In Stock"}</option>`;
      availableBooks.forEach((b) => {
        const opt = document.createElement("option");
        opt.value = String(b.id);
        opt.textContent = `${b.title} (Qty: ${b.quantity})`;
        if (String(b.id) === prevBook) opt.selected = true;
        bookSelect.appendChild(opt);
      });

      studentSelect.innerHTML = `<option value="" disabled selected>${students.length ? "Choose Student" : "No Registered Students"}</option>`;
      students.forEach((s) => {
        const opt = document.createElement("option");
        opt.value = String(s.id);
        opt.textContent = `${s.name} (${s.roll})`;
        if (String(s.id) === prevStudent) opt.selected = true;
        studentSelect.appendChild(opt);
      });
    }

    function renderTable() {
      const issues = LMS.getStoredIssues();
      const currentToday = LMS.getLocalToday();
      const q = searchInput ? searchInput.value.trim().toLowerCase() : "";
      const filter = statusFilter ? statusFilter.value : "All";

      const sorted = [...issues].sort((a, b) => Number(b.id) - Number(a.id));
      const filtered = sorted.filter((item) => {
        const isOverdue = item.status === "Issued" && currentToday > item.dueDate;
        const displayStatus = isOverdue ? "Overdue" : item.status;

        const matchesSearch =
          item.bookTitle.toLowerCase().includes(q) ||
          item.studentName.toLowerCase().includes(q) ||
          (item.studentRoll || "").toLowerCase().includes(q);
        const matchesFilter = filter === "All" || displayStatus === filter;
        return matchesSearch && matchesFilter;
      });

      tbody.innerHTML = "";

      if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:24px; color:var(--text-muted);">No circulation records match your filter.</td></tr>`;
        return;
      }

      filtered.forEach((item, index) => {
        const isOverdue = item.status === "Issued" && currentToday > item.dueDate;
        const badgeClass = isOverdue ? "overdue" : item.status === "Issued" ? "issued" : "returned";
        const badgeLabel = isOverdue ? "Overdue" : item.status;

        const row = document.createElement("tr");
        row.innerHTML = `
          <td>${index + 1}</td>
          <td><strong>${LMS.escapeHtml(item.bookTitle)}</strong></td>
          <td>
            ${LMS.escapeHtml(item.studentName)}
            ${item.studentRoll ? `<div style="font-size:12px; color:var(--text-muted);">${LMS.escapeHtml(item.studentRoll)}</div>` : ""}
          </td>
          <td>${LMS.escapeHtml(item.issueDate)}</td>
          <td>${LMS.escapeHtml(item.dueDate)}</td>
          <td><span class="status-badge ${badgeClass}">${badgeLabel}</span></td>
        `;
        tbody.appendChild(row);
      });
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();

      const bookId = Number(bookSelect.value);
      const studentId = Number(studentSelect.value);
      const issueDate = issueDateInput.value;
      const dueDate = dueDateInput.value;

      if (!bookId || !studentId || !issueDate || !dueDate) {
        LMS.showToast("Please select a book, student, and valid dates.", "error");
        return;
      }

      if (dueDate < issueDate) {
        LMS.showToast("Due date cannot be earlier than issue date.", "error");
        return;
      }

      const books = LMS.getStoredBooks();
      const students = LMS.getStoredStudents();
      const issues = LMS.getStoredIssues();

      const bookObj = books.find((b) => b.id === bookId);
      const studentObj = students.find((s) => s.id === studentId);

      if (!bookObj || Number(bookObj.quantity) <= 0) {
        LMS.showToast("Selected book is currently out of stock.", "error");
        populateSelects();
        return;
      }

      if (!studentObj) {
        LMS.showToast("Selected student record was not found.", "error");
        populateSelects();
        return;
      }

      const alreadyHolding = issues.some(
        (loan) =>
          loan.status === "Issued" &&
          (loan.bookId === bookObj.id || loan.bookTitle === bookObj.title) &&
          (loan.studentId === studentObj.id || loan.studentName === studentObj.name)
      );
      if (alreadyHolding) {
        LMS.showToast(`${studentObj.name} already has an active loan for "${bookObj.title}".`, "warning");
        return;
      }

      issues.push({
        id: Date.now(),
        bookId: bookObj.id,
        bookTitle: bookObj.title,
        studentId: studentObj.id,
        studentName: studentObj.name,
        studentRoll: studentObj.roll,
        issueDate,
        dueDate,
        returnDate: null,
        fineAmount: 0,
        status: "Issued"
      });

      bookObj.quantity = Math.max(0, Number(bookObj.quantity) - 1);
      bookObj.checkoutCount = (Number(bookObj.checkoutCount) || 0) + 1;

      LMS.saveIssues(issues);
      LMS.saveBooks(books);
      LMS.logActivity("issue", `Issued ${bookObj.title} to ${studentObj.name}`);
      LMS.refreshHeaderNotifications();
      LMS.showToast(`Issued "${bookObj.title}" to ${studentObj.name}.`, "success");

      bookSelect.value = "";
      studentSelect.value = "";
      populateSelects();
      renderTable();
    });

    if (searchInput) searchInput.addEventListener("input", renderTable);
    if (statusFilter) statusFilter.addEventListener("change", renderTable);

    populateSelects();
    renderTable();
  }

  // ==========================================
  // 2. RETURN BOOKS CONTROLLER (returnBook.html)
  // ==========================================
  function initReturnBooks() {
    const tbody = document.getElementById("returnTableBody");
    if (!tbody) return;

    const searchInput = document.getElementById("returnSearch");
    const filterSelect = document.getElementById("returnFilter");
    const activeCountEl = document.getElementById("activeLoansCount");
    const overdueCountEl = document.getElementById("overdueLoansCount");
    const pendingFinesEl = document.getElementById("pendingFinesTotal");

    function updateSummaryStrip(issues) {
      const settings = LMS.getSettings();
      const currency = settings.currency || "₹";
      const activeLoans = issues.filter((i) => i.status === "Issued");
      let overdueCount = 0;
      let totalPendingFine = 0;

      activeLoans.forEach((loan) => {
        const fineInfo = LMS.calculateFine(loan.dueDate);
        if (fineInfo.isOverdue) {
          overdueCount++;
          totalPendingFine += fineInfo.fineAmount;
        }
      });

      if (activeCountEl) activeCountEl.textContent = activeLoans.length;
      if (overdueCountEl) overdueCountEl.textContent = overdueCount;
      if (pendingFinesEl) pendingFinesEl.textContent = `${currency}${totalPendingFine}`;
    }

    function renderReturnTable() {
      const issues = LMS.getStoredIssues();
      updateSummaryStrip(issues);

      const q = searchInput ? searchInput.value.trim().toLowerCase() : "";
      const filter = filterSelect ? filterSelect.value : "Active";

      const filtered = [...issues]
        .sort((a, b) => Number(b.id) - Number(a.id))
        .filter((loan) => {
          const fineInfo = LMS.calculateFine(loan.dueDate, loan.returnDate);
          if (filter === "Active" && loan.status !== "Issued") return false;
          if (filter === "Overdue" && (loan.status !== "Issued" || !fineInfo.isOverdue)) return false;
          if (filter === "Returned" && loan.status !== "Returned") return false;

          if (!q) return true;
          return (
            `#ln-${loan.id}`.includes(q) ||
            loan.bookTitle.toLowerCase().includes(q) ||
            loan.studentName.toLowerCase().includes(q) ||
            (loan.studentRoll || "").toLowerCase().includes(q)
          );
        });

      tbody.innerHTML = "";

      if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding: 26px; color: var(--text-muted);">No matching loan records found.</td></tr>`;
        return;
      }

      filtered.forEach((loan) => {
        const isReturned = loan.status === "Returned";
        const fineInfo = LMS.calculateFine(loan.dueDate, loan.returnDate);

        let fineHtml = "";
        if (isReturned) {
          const paid = Number(loan.fineAmount) || 0;
          fineHtml =
            paid > 0
              ? `<span class="status-badge overdue">Paid ${LMS.escapeHtml(fineInfo.currency)}${paid}</span>`
              : `<span class="status-badge available">No Fine</span>`;
        } else if (fineInfo.isOverdue) {
          fineHtml = `<span class="due-fine-badge">Overdue ${fineInfo.overdueDays}d (${LMS.escapeHtml(fineInfo.currency)}${fineInfo.fineAmount} Fine)</span>`;
        } else {
          fineHtml = `<span class="status-badge available">On Time</span>`;
        }

        const actionHtml = isReturned
          ? `<span class="status-badge returned">Returned ${LMS.escapeHtml(loan.returnDate || "")}</span>`
          : `<button type="button" class="btn btn-success btn-sm return-btn" data-loan-id="${loan.id}">
               <i class="fa-solid fa-rotate-left"></i> Mark Returned
             </button>`;

        const row = document.createElement("tr");
        row.innerHTML = `
          <td><strong>#LN-${loan.id}</strong></td>
          <td><strong>${LMS.escapeHtml(loan.bookTitle)}</strong></td>
          <td>
            ${LMS.escapeHtml(loan.studentName)}
            ${loan.studentRoll ? `<div style="font-size:12px; color:var(--text-muted);">${LMS.escapeHtml(loan.studentRoll)}</div>` : ""}
          </td>
          <td>${LMS.escapeHtml(loan.dueDate)}</td>
          <td>${fineHtml}</td>
          <td>${actionHtml}</td>
        `;
        tbody.appendChild(row);
      });
    }

    tbody.addEventListener("click", async (e) => {
      const btn = e.target.closest(".return-btn");
      if (!btn) return;

      const loanId = Number(btn.dataset.loanId);
      const issues = LMS.getStoredIssues();
      const loan = issues.find((i) => i.id === loanId);
      if (!loan || loan.status === "Returned") return;

      const today = LMS.getLocalToday();
      const fineInfo = LMS.calculateFine(loan.dueDate, today);
      const fineNote = fineInfo.isOverdue
        ? ` This book is ${fineInfo.overdueDays} day(s) overdue — collect ${fineInfo.currency}${fineInfo.fineAmount} fine.`
        : "";

      const ok = await LMS.showConfirm({
        title: "Confirm Book Return",
        message: `Accept return of "${loan.bookTitle}" from ${loan.studentName}?${fineNote}`,
        confirmText: fineInfo.isOverdue ? `Collect ${fineInfo.currency}${fineInfo.fineAmount} & Return` : "Mark Returned"
      });
      if (!ok) return;

      loan.status = "Returned";
      loan.returnDate = today;
      loan.fineAmount = fineInfo.fineAmount;
      LMS.saveIssues(issues);

      const allBooks = LMS.getStoredBooks();
      const bookObj = allBooks.find(
        (b) => (loan.bookId && b.id === loan.bookId) || b.title === loan.bookTitle
      );
      if (bookObj) {
        bookObj.quantity = Number(bookObj.quantity) + 1;
        LMS.saveBooks(allBooks);
      }

      LMS.logActivity("return", `Book returned: ${loan.bookTitle} by ${loan.studentName}`);
      LMS.refreshHeaderNotifications();
      LMS.showToast(`Returned "${loan.bookTitle}" successfully.`, "success");
      renderReturnTable();
    });

    if (searchInput) searchInput.addEventListener("input", renderReturnTable);
    if (filterSelect) filterSelect.addEventListener("change", renderReturnTable);

    renderReturnTable();
  }

  // ==========================================
  // 3. STUDENT DIRECTORY CONTROLLER (students.html)
  // ==========================================
  function initStudents() {
    const form = document.getElementById("addStudentForm");
    const tbody = document.getElementById("studentTableBody");
    const searchInput = document.getElementById("studentSearch");
    const deptFilter = document.getElementById("studentDeptFilter");

    if (!form || !tbody) return;

    const params = new URLSearchParams(window.location.search);
    const initialQ = params.get("q");
    if (initialQ && searchInput) {
      searchInput.value = initialQ;
    }

    function getStudentLoanCount(student, activeIssues) {
      return activeIssues.filter(
        (loan) => loan.studentId === student.id || (!loan.studentId && loan.studentName === student.name)
      ).length;
    }

    function openEditStudentModal(studentId) {
      const students = LMS.getStoredStudents();
      const student = students.find((s) => s.id === studentId);
      if (!student) return;

      const deptOptions = LMS.DEPARTMENTS.map(
        (d) =>
          `<option value="${LMS.escapeHtml(d)}" ${student.dept === d ? "selected" : ""}>${LMS.escapeHtml(d)}</option>`
      ).join("");

      LMS.openCustomModal({
        title: "Edit Student",
        iconClass: "fa-user-pen",
        bodyHtml: `
          <form id="editStudentModalForm" style="display:flex; flex-direction:column; gap:14px;">
            <div class="form-group">
              <label>Full Name <span>*</span></label>
              <input type="text" id="editStudentName" value="${LMS.escapeHtml(student.name)}" required>
            </div>
            <div class="form-group">
              <label>Roll / ID Number <span>*</span></label>
              <input type="text" id="editStudentRoll" value="${LMS.escapeHtml(student.roll)}" required>
            </div>
            <div class="form-group">
              <label>Department <span>*</span></label>
              <select id="editStudentDept" required>${deptOptions}</select>
            </div>
            <div class="form-group">
              <label>Email <span>*</span></label>
              <input type="email" id="editStudentEmail" value="${LMS.escapeHtml(student.email)}" required>
            </div>
          </form>
        `,
        footerHtml: `
          <button type="button" class="btn btn-secondary" data-action="cancel">Cancel</button>
          <button type="submit" form="editStudentModalForm" class="btn btn-primary">Save Changes</button>
        `,
        onMount: (el, close) => {
          el.querySelector('[data-action="cancel"]').addEventListener("click", close);
          el.querySelector("#editStudentModalForm").addEventListener("submit", (e) => {
            e.preventDefault();
            const name = el.querySelector("#editStudentName").value.trim();
            const roll = el.querySelector("#editStudentRoll").value.trim();
            const dept = el.querySelector("#editStudentDept").value;
            const email = el.querySelector("#editStudentEmail").value.trim();

            if (!name || !roll || !email) {
              LMS.showToast("All fields are required.", "error");
              return;
            }

            if (students.some((s) => s.id !== studentId && s.roll.toLowerCase() === roll.toLowerCase())) {
              LMS.showToast("Another student already has this Roll / ID number.", "error");
              return;
            }

            if (students.some((s) => s.id !== studentId && s.email.toLowerCase() === email.toLowerCase())) {
              LMS.showToast("Another student already uses this email.", "error");
              return;
            }

            student.name = name;
            student.roll = roll;
            student.dept = dept;
            student.email = email;
            LMS.saveStudents(students);

            // Sync active/past loan display fields for this student
            const issues = LMS.getStoredIssues();
            let touched = false;
            issues.forEach((loan) => {
              if (loan.studentId === studentId) {
                loan.studentName = name;
                loan.studentRoll = roll;
                touched = true;
              }
            });
            if (touched) LMS.saveIssues(issues);

            LMS.logActivity("edit_student", `Updated student profile: ${name} (${roll})`);
            close();
            LMS.showToast("Student updated successfully.", "success");
            renderStudents();
          });
        }
      });
    }

    async function handleDeleteStudent(studentId) {
      const students = LMS.getStoredStudents();
      const student = students.find((s) => s.id === studentId);
      if (!student) return;

      const activeIssues = LMS.getStoredIssues().filter((i) => i.status === "Issued");
      const activeLoans = getStudentLoanCount(student, activeIssues);
      if (activeLoans > 0) {
        LMS.showToast(
          `Cannot remove ${student.name} while they have ${activeLoans} active book loan${activeLoans === 1 ? "" : "s"}.`,
          "warning"
        );
        return;
      }

      const confirmed = await LMS.showConfirm({
        title: "Remove Student",
        message: `Remove ${student.name} (${student.roll}) from the student registry?`,
        confirmText: "Remove",
        danger: true
      });
      if (!confirmed) return;

      LMS.saveStudents(students.filter((s) => s.id !== studentId));
      LMS.logActivity("delete_student", `Removed student: ${student.name} (${student.roll})`);
      LMS.showToast("Student removed from registry.", "info");
      renderStudents();
    }

    function renderStudents() {
      const students = LMS.getStoredStudents();
      const activeIssues = LMS.getStoredIssues().filter((i) => i.status === "Issued");
      const q = searchInput ? searchInput.value.trim().toLowerCase() : "";
      const dept = deptFilter ? deptFilter.value : "All";

      const filtered = students.filter((s) => {
        const matchesSearch =
          s.name.toLowerCase().includes(q) ||
          s.roll.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q);
        const matchesDept = dept === "All" || s.dept === dept;
        return matchesSearch && matchesDept;
      });

      tbody.innerHTML = "";

      if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:24px; color:var(--text-muted);">No students found matching your filter.</td></tr>`;
        return;
      }

      filtered.forEach((s, idx) => {
        const loanCount = getStudentLoanCount(s, activeIssues);
        const row = document.createElement("tr");
        row.innerHTML = `
          <td>${idx + 1}</td>
          <td><strong>${LMS.escapeHtml(s.roll)}</strong></td>
          <td>${LMS.escapeHtml(s.name)}</td>
          <td><span class="category-tag">${LMS.escapeHtml(s.dept)}</span></td>
          <td>${LMS.escapeHtml(s.email)}</td>
          <td>
            <span class="status-badge ${loanCount > 0 ? "issued" : "available"}">
              ${loanCount} active
            </span>
          </td>
          <td>
            <div class="row-actions">
              <button type="button" class="action-btn edit" data-action="edit" data-id="${s.id}" title="Edit Student">
                <i class="fa-solid fa-pen"></i>
              </button>
              <button type="button" class="action-btn delete" data-action="delete" data-id="${s.id}" title="Remove Student">
                <i class="fa-solid fa-trash"></i>
              </button>
            </div>
          </td>
        `;
        tbody.appendChild(row);
      });
    }

    tbody.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action]");
      if (!btn) return;
      const id = Number(btn.dataset.id);
      if (btn.dataset.action === "edit") {
        openEditStudentModal(id);
      } else if (btn.dataset.action === "delete") {
        handleDeleteStudent(id);
      }
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      const students = LMS.getStoredStudents();
      const name = document.getElementById("studentName").value.trim();
      const roll = document.getElementById("studentRoll").value.trim();
      const dept = document.getElementById("studentDept").value;
      const email = document.getElementById("studentEmail").value.trim();

      if (!name || !roll || !email) {
        LMS.showToast("Please fill all required student fields.", "error");
        return;
      }

      if (students.some((s) => s.roll.toLowerCase() === roll.toLowerCase())) {
        LMS.showToast("A student with this Roll / ID number is already registered.", "error");
        return;
      }

      if (students.some((s) => s.email.toLowerCase() === email.toLowerCase())) {
        LMS.showToast("A student with this email is already registered.", "error");
        return;
      }

      students.push({
        id: Date.now(),
        name,
        roll,
        dept,
        email
      });

      LMS.saveStudents(students);
      LMS.logActivity("add_student", `Registered student: ${name} (${roll})`);
      LMS.showToast(`${name} registered successfully!`, "success");
      form.reset();
      renderStudents();
    });

    if (searchInput) searchInput.addEventListener("input", renderStudents);
    if (deptFilter) deptFilter.addEventListener("change", renderStudents);

    const importBtn = document.getElementById("importStudentsBtn");
    if (importBtn && window.LMSImporter) {
      importBtn.addEventListener("click", () => {
        window.LMSImporter.openImportModal("students", renderStudents);
      });
    }

    const exportBtn = document.getElementById("exportStudentsBtn");
    if (exportBtn && window.LMSImporter) {
      exportBtn.addEventListener("click", () => {
        window.LMSImporter.exportRecords("students", "csv");
      });
    }

    renderStudents();
  }

  document.addEventListener("DOMContentLoaded", function () {
    initIssueBooks();
    initReturnBooks();
    initStudents();
  });
})();
