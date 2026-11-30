/**
 * Shared System Utilities, Storage Layer, Auth Guard, and Global UI Chrome
 */
(function () {
  "use strict";

  const STORAGE_KEYS = {
    BOOKS: "lms_books",
    STUDENTS: "lms_students",
    ISSUES: "lms_issues",
    ACTIVITIES: "lms_activities",
    SETTINGS: "lms_settings",
    PROFILE: "lms_admin_profile",
    SIDEBAR: "lms_sidebar_collapsed"
  };

  const CATEGORIES = [
    "Programming",
    "Computer Science",
    "Web Tech",
    "AI & ML",
    "Database",
    "Networking"
  ];

  const DEPARTMENTS = [
    "Computer Science",
    "Information Tech",
    "Electronics",
    "Mechanical",
    "Civil"
  ];

  // ==========================================
  // DATE & ESCAPING HELPERS
  // ==========================================
  function getLocalToday() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function addDays(dateStr, days) {
    const parts = String(dateStr).split("-").map(Number);
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    dt.setDate(dt.getDate() + Number(days));
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, "0");
    const d = String(dt.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function daysBetween(fromDateStr, toDateStr) {
    if (!fromDateStr || !toDateStr) return 0;
    const p1 = String(fromDateStr).split("-").map(Number);
    const p2 = String(toDateStr).split("-").map(Number);
    const d1 = new Date(p1[0], p1[1] - 1, p1[2]);
    const d2 = new Date(p2[0], p2[1] - 1, p2[2]);
    return Math.round((d2 - d1) / (1000 * 60 * 60 * 24));
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatRelativeTime(isoString) {
    const ts = new Date(isoString).getTime();
    if (Number.isNaN(ts)) return "Recently";
    const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 60) return "Just now";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin} min${diffMin === 1 ? "" : "s"} ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr} hour${diffHr === 1 ? "" : "s"} ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 30) return `${diffDay} day${diffDay === 1 ? "" : "s"} ago`;
    return new Date(ts).toLocaleDateString();
  }

  // ==========================================
  // SEED DATA & STORAGE HELPERS
  // ==========================================
  function getDefaultSettings() {
    return {
      libraryName: "Library Management System",
      loanDays: 14,
      finePerDay: 10,
      currency: "₹",
      darkMode: false
    };
  }

  function getSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (!raw) {
        const defaults = getDefaultSettings();
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(defaults));
        return defaults;
      }
      return Object.assign(getDefaultSettings(), JSON.parse(raw));
    } catch {
      return getDefaultSettings();
    }
  }

  function saveSettings(next) {
    const merged = Object.assign(getDefaultSettings(), next);
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(merged));
    return merged;
  }

  function getDefaultBooks() {
    return [
      {
        id: 1,
        title: "Clean Code",
        author: "Robert C. Martin",
        isbn: "9780132350884",
        category: "Programming",
        quantity: 5,
        checkoutCount: 24,
        description: "A handbook of agile software craftsmanship."
      },
      {
        id: 2,
        title: "Data Structures & Algorithms",
        author: "GeeksforGeeks",
        isbn: "9788194732631",
        category: "Computer Science",
        quantity: 8,
        checkoutCount: 38,
        description: "Core algorithmic patterns and complexity analysis."
      },
      {
        id: 3,
        title: "Python Programming",
        author: "Guido van Rossum",
        isbn: "9789355421144",
        category: "Programming",
        quantity: 9,
        checkoutCount: 45,
        description: "Comprehensive guide to Python fundamentals and standard library."
      },
      {
        id: 4,
        title: "Web Development",
        author: "Jon Duckett",
        isbn: "9781118907440",
        category: "Web Tech",
        quantity: 6,
        checkoutCount: 32,
        description: "Modern HTML, CSS, and interactive JavaScript design."
      },
      {
        id: 5,
        title: "Machine Learning",
        author: "Andrew Ng",
        isbn: "9789389209970",
        category: "AI & ML",
        quantity: 6,
        checkoutCount: 19,
        description: "Supervised, unsupervised, and practical ML workflows."
      },
      {
        id: 6,
        title: "Database System Concepts",
        author: "Abraham Silberschatz",
        isbn: "9780078022159",
        category: "Database",
        quantity: 4,
        checkoutCount: 27,
        description: "Relational modeling, SQL, transactions, and storage engines."
      }
    ];
  }

  function getDefaultStudents() {
    return [
      { id: 101, roll: "CS-2024-01", name: "Ravi Kumar", dept: "Computer Science", email: "ravi@college.edu" },
      { id: 102, roll: "IT-2024-05", name: "Priya Patel", dept: "Information Tech", email: "priya@college.edu" },
      { id: 103, roll: "EC-2024-11", name: "Amit Verma", dept: "Electronics", email: "amit@college.edu" },
      { id: 104, roll: "CS-2024-18", name: "Sneha Gupta", dept: "Computer Science", email: "sneha@college.edu" }
    ];
  }

  function getDefaultIssues() {
    const today = getLocalToday();
    return [
      {
        id: 1,
        bookId: 4,
        bookTitle: "Web Development",
        studentId: 101,
        studentName: "Ravi Kumar",
        studentRoll: "CS-2024-01",
        issueDate: addDays(today, -19),
        dueDate: addDays(today, -5),
        returnDate: null,
        fineAmount: 0,
        status: "Issued"
      },
      {
        id: 2,
        bookId: 3,
        bookTitle: "Python Programming",
        studentId: 102,
        studentName: "Priya Patel",
        studentRoll: "IT-2024-05",
        issueDate: addDays(today, -4),
        dueDate: addDays(today, 10),
        returnDate: null,
        fineAmount: 0,
        status: "Issued"
      },
      {
        id: 3,
        bookId: 1,
        bookTitle: "Clean Code",
        studentId: 103,
        studentName: "Amit Verma",
        studentRoll: "EC-2024-11",
        issueDate: addDays(today, -16),
        dueDate: addDays(today, -2),
        returnDate: addDays(today, -3),
        fineAmount: 0,
        status: "Returned"
      }
    ];
  }

  function getDefaultActivities() {
    const now = Date.now();
    return [
      {
        id: 1,
        type: "add_book",
        message: "New book added: Database System Concepts",
        timestamp: new Date(now - 2 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 2,
        type: "issue",
        message: "Issued Python Programming to Priya Patel",
        timestamp: new Date(now - 4 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 3,
        type: "return",
        message: "Book returned: Clean Code by Amit Verma",
        timestamp: new Date(now - 24 * 60 * 60 * 1000).toISOString()
      }
    ];
  }

  function readCollection(key, defaultFactory) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) {
        const seeded = defaultFactory();
        localStorage.setItem(key, JSON.stringify(seeded));
        return seeded;
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : defaultFactory();
    } catch {
      const seeded = defaultFactory();
      localStorage.setItem(key, JSON.stringify(seeded));
      return seeded;
    }
  }

  function getStoredBooks() {
    return readCollection(STORAGE_KEYS.BOOKS, getDefaultBooks);
  }

  function saveBooks(books) {
    localStorage.setItem(STORAGE_KEYS.BOOKS, JSON.stringify(books));
  }

  function getStoredStudents() {
    return readCollection(STORAGE_KEYS.STUDENTS, getDefaultStudents);
  }

  function saveStudents(students) {
    localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(students));
  }

  function getStoredIssues() {
    return readCollection(STORAGE_KEYS.ISSUES, getDefaultIssues);
  }

  function saveIssues(issues) {
    localStorage.setItem(STORAGE_KEYS.ISSUES, JSON.stringify(issues));
  }

  function getStoredActivities() {
    return readCollection(STORAGE_KEYS.ACTIVITIES, getDefaultActivities);
  }

  function logActivity(type, message) {
    const activities = getStoredActivities();
    activities.unshift({
      id: Date.now(),
      type,
      message,
      timestamp: new Date().toISOString()
    });
    localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(activities.slice(0, 30)));
  }

  function calculateFine(dueDateStr, returnDateStr) {
    const settings = getSettings();
    const compareDate = returnDateStr || getLocalToday();
    const overdueDays = Math.max(0, daysBetween(dueDateStr, compareDate));
    const fineAmount = overdueDays * Number(settings.finePerDay || 0);
    return {
      isOverdue: overdueDays > 0,
      overdueDays,
      fineAmount,
      currency: settings.currency || "₹"
    };
  }

  // ==========================================
  // TOASTS & MODALS
  // ==========================================
  function ensureToastContainer() {
    let container = document.getElementById("lms-toast-container");
    if (!container) {
      container = document.createElement("div");
      container.id = "lms-toast-container";
      container.className = "toast-container";
      document.body.appendChild(container);
    }
    return container;
  }

  function showToast(message, type = "info") {
    const container = ensureToastContainer();
    const iconMap = {
      success: "fa-circle-check",
      error: "fa-circle-exclamation",
      warning: "fa-triangle-exclamation",
      info: "fa-circle-info"
    };
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <i class="fa-solid ${iconMap[type] || iconMap.info}"></i>
      <span>${escapeHtml(message)}</span>
    `;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateX(16px)";
      toast.style.transition = "opacity 0.2s, transform 0.2s";
      setTimeout(() => toast.remove(), 220);
    }, 3200);
  }

  function closeActiveModal() {
    const existing = document.getElementById("lms-modal-backdrop");
    if (existing) existing.remove();
  }

  function openCustomModal({ title, iconClass = "fa-circle-info", bodyHtml, footerHtml = "", wide = false, onMount }) {
    closeActiveModal();
    const backdrop = document.createElement("div");
    backdrop.id = "lms-modal-backdrop";
    backdrop.className = "modal-backdrop open";
    backdrop.innerHTML = `
      <div class="modal-dialog ${wide ? "modal-lg" : ""}" role="dialog" aria-modal="true">
        <div class="modal-header">
          <h3><i class="fa-solid ${escapeHtml(iconClass)}"></i> ${escapeHtml(title)}</h3>
          <button type="button" class="modal-close" aria-label="Close">&times;</button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ""}
      </div>
    `;
    document.body.appendChild(backdrop);

    const closeBtn = backdrop.querySelector(".modal-close");
    closeBtn.addEventListener("click", closeActiveModal);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeActiveModal();
    });

    const onEsc = (e) => {
      if (e.key === "Escape") {
        closeActiveModal();
        document.removeEventListener("keydown", onEsc);
      }
    };
    document.addEventListener("keydown", onEsc);

    if (typeof onMount === "function") {
      onMount(backdrop, closeActiveModal);
    }
    return backdrop;
  }

  function showConfirm({ title = "Confirm Action", message, confirmText = "Confirm", danger = false }) {
    return new Promise((resolve) => {
      let settled = false;
      const finish = (val) => {
        if (settled) return;
        settled = true;
        closeActiveModal();
        resolve(val);
      };

      const backdrop = openCustomModal({
        title,
        iconClass: danger ? "fa-triangle-exclamation" : "fa-circle-question",
        bodyHtml: `<p style="line-height: 1.5; font-size: 14.5px;">${escapeHtml(message)}</p>`,
        footerHtml: `
          <button type="button" class="btn btn-secondary" data-action="cancel">Cancel</button>
          <button type="button" class="btn ${danger ? "btn-danger" : "btn-primary"}" data-action="confirm">${escapeHtml(confirmText)}</button>
        `,
        onMount: (el) => {
          el.querySelector('[data-action="cancel"]').addEventListener("click", () => finish(false));
          el.querySelector('[data-action="confirm"]').addEventListener("click", () => finish(true));
          el.querySelector(".modal-close").addEventListener("click", () => finish(false));
          el.addEventListener("click", (e) => {
            if (e.target === el) finish(false);
          });
        }
      });

      const confirmBtn = backdrop.querySelector('[data-action="confirm"]');
      if (confirmBtn) confirmBtn.focus();
    });
  }

  // ==========================================
  // ADMIN PROFILE MANAGEMENT
  // ==========================================
  const AVATAR_SWATCHES = ["#2563eb", "#059669", "#7c3aed", "#d97706", "#dc2626", "#0f172a"];

  function getDefaultAdminProfile() {
    return {
      username: "admin",
      password: "admin123",
      displayName: "Admin",
      role: "Chief Librarian",
      email: "admin@library.edu",
      phone: "+91 98765 43210",
      avatarColor: "#2563eb",
      avatarImage: "",
      lastLogin: null
    };
  }

  function getAdminProfile() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.PROFILE);
      if (!raw) {
        const defaults = getDefaultAdminProfile();
        localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(defaults));
        return defaults;
      }
      return Object.assign(getDefaultAdminProfile(), JSON.parse(raw));
    } catch {
      return getDefaultAdminProfile();
    }
  }

  function saveAdminProfile(next) {
    const merged = Object.assign(getDefaultAdminProfile(), next);
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(merged));
    return merged;
  }

  function getInitials(name) {
    const parts = String(name || "AD").trim().split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function renderAvatarHtml(profile, sizeClass = "profile-avatar-badge") {
    if (profile.avatarImage) {
      return `<span class="${sizeClass}" style="background:${escapeHtml(profile.avatarColor)};"><img src="${escapeHtml(profile.avatarImage)}" alt="${escapeHtml(profile.displayName)}"></span>`;
    }
    return `<span class="${sizeClass}" style="background:${escapeHtml(profile.avatarColor)};">${escapeHtml(getInitials(profile.displayName))}</span>`;
  }

  function authenticateAdmin(username, password) {
    const profile = getAdminProfile();
    if (username === profile.username && password === profile.password) {
      profile.lastLogin = new Date().toISOString();
      saveAdminProfile(profile);
      sessionStorage.setItem("lms_auth", "true");
      sessionStorage.setItem("lms_user", profile.displayName);
      return { ok: true, profile };
    }
    return { ok: false };
  }

  function syncProfileUI() {
    const profile = getAdminProfile();
    const profileEl = document.querySelector(".user-profile");
    if (profileEl) {
      profileEl.innerHTML = `
        ${renderAvatarHtml(profile, "profile-avatar-badge")}
        <div class="profile-meta">
          <span class="profile-name">${escapeHtml(profile.displayName)}</span>
          <span class="profile-role">${escapeHtml(profile.role)}</span>
        </div>
        <i class="fa-solid fa-chevron-down" style="font-size:11px; color:var(--text-muted);"></i>
      `;
    }

    const dropdownHeader = document.querySelector(".profile-dropdown-header");
    if (dropdownHeader) {
      dropdownHeader.innerHTML = `
        ${renderAvatarHtml(profile, "profile-avatar-badge")}
        <div style="min-width:0;">
          <strong style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(profile.displayName)}</strong>
          <small>${escapeHtml(profile.role)}</small>
          <small style="font-size:11px;">${escapeHtml(profile.email)}</small>
        </div>
      `;
    }

    const welcomeEl = document.getElementById("welcomeAdminName");
    if (welcomeEl) {
      welcomeEl.textContent = profile.displayName;
    }
  }

  function openAdminProfileModal(initialTab = "profile") {
    const profile = getAdminProfile();
    const booksCount = getStoredBooks().length;
    const studentsCount = getStoredStudents().length;
    const activeLoansCount = getStoredIssues().filter((i) => i.status === "Issued").length;
    const lastLoginText = profile.lastLogin ? formatRelativeTime(profile.lastLogin) : "Current session";

    openCustomModal({
      title: "Admin Profile",
      iconClass: "fa-id-card",
      wide: true,
      bodyHtml: `
        <div class="profile-modal-hero">
          <div id="modalAvatarPreview">${renderAvatarHtml(profile, "profile-avatar-lg")}</div>
          <div style="flex:1; min-width:200px;">
            <div style="font-size:18px; font-weight:700;" id="modalHeroName">${escapeHtml(profile.displayName)}</div>
            <div style="font-size:13px; color:var(--text-muted);" id="modalHeroSub">${escapeHtml(profile.role)} • ${escapeHtml(profile.email)}</div>
            <div style="font-size:11.5px; color:var(--text-muted); margin-top:2px;">Last sign-in: ${escapeHtml(lastLoginText)}</div>
            <div class="avatar-color-row">
              ${AVATAR_SWATCHES.map(
                (hex) =>
                  `<button type="button" class="avatar-swatch ${profile.avatarColor === hex ? "active" : ""}" data-swatch="${hex}" style="background:${hex};" title="Avatar color"></button>`
              ).join("")}
              <label class="btn btn-secondary btn-sm" style="cursor:pointer; margin-left:6px;">
                <i class="fa-solid fa-camera"></i> Photo
                <input type="file" id="profilePhotoInput" accept="image/*" style="display:none;">
              </label>
              <button type="button" class="btn btn-secondary btn-sm" id="removePhotoBtn" ${profile.avatarImage ? "" : 'style="display:none;"'}>
                <i class="fa-solid fa-xmark"></i> Clear
              </button>
            </div>
          </div>
        </div>

        <div class="profile-stats-grid">
          <div class="profile-stat-chip">
            <strong>${booksCount}</strong>
            <span>Catalog Titles</span>
          </div>
          <div class="profile-stat-chip">
            <strong>${studentsCount}</strong>
            <span>Students</span>
          </div>
          <div class="profile-stat-chip">
            <strong>${activeLoansCount}</strong>
            <span>Active Loans</span>
          </div>
        </div>

        <div class="modal-tabs">
          <button type="button" class="modal-tab-btn ${initialTab === "profile" ? "active" : ""}" data-tab="profile">
            <i class="fa-solid fa-user-pen"></i> Profile Details
          </button>
          <button type="button" class="modal-tab-btn ${initialTab === "security" ? "active" : ""}" data-tab="security">
            <i class="fa-solid fa-shield-halved"></i> Security &amp; Password
          </button>
        </div>

        <div id="tabPanelProfile" style="${initialTab === "profile" ? "" : "display:none;"}">
          <form id="adminProfileForm" style="display:flex; flex-direction:column; gap:14px;">
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
              <div class="form-group">
                <label>Display Name <span>*</span></label>
                <input type="text" id="profDisplayName" value="${escapeHtml(profile.displayName)}" required>
              </div>
              <div class="form-group">
                <label>Username (for Login) <span>*</span></label>
                <input type="text" id="profUsername" value="${escapeHtml(profile.username)}" required>
              </div>
              <div class="form-group">
                <label>Role / Designation <span>*</span></label>
                <input type="text" id="profRole" value="${escapeHtml(profile.role)}" required>
              </div>
              <div class="form-group">
                <label>Phone Number</label>
                <input type="text" id="profPhone" value="${escapeHtml(profile.phone || "")}" placeholder="+91 ...">
              </div>
            </div>
            <div class="form-group">
              <label>Email Address <span>*</span></label>
              <input type="email" id="profEmail" value="${escapeHtml(profile.email)}" required>
            </div>
            <div style="display:flex; justify-content:flex-end;">
              <button type="submit" class="btn btn-primary"><i class="fa-solid fa-floppy-disk"></i> Save Profile</button>
            </div>
          </form>
        </div>

        <div id="tabPanelSecurity" style="${initialTab === "security" ? "" : "display:none;"}">
          <form id="adminPasswordForm" style="display:flex; flex-direction:column; gap:14px;">
            <div class="form-group">
              <label>Current Password <span>*</span></label>
              <input type="password" id="profCurrentPwd" placeholder="Enter current password" required>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
              <div class="form-group">
                <label>New Password <span>*</span></label>
                <input type="password" id="profNewPwd" minlength="6" placeholder="Min 6 characters" required>
              </div>
              <div class="form-group">
                <label>Confirm New Password <span>*</span></label>
                <input type="password" id="profConfirmPwd" minlength="6" placeholder="Repeat new password" required>
              </div>
            </div>
            <div style="display:flex; justify-content:flex-end;">
              <button type="submit" class="btn btn-primary"><i class="fa-solid fa-key"></i> Update Password</button>
            </div>
          </form>
        </div>
      `,
      footerHtml: `<button type="button" class="btn btn-secondary" data-action="close">Close</button>`,
      onMount: (el, close) => {
        el.querySelector('[data-action="close"]').addEventListener("click", close);

        let workingAvatarColor = profile.avatarColor;
        let workingAvatarImage = profile.avatarImage;

        function refreshPreview() {
          const preview = el.querySelector("#modalAvatarPreview");
          const tempProfile = Object.assign({}, getAdminProfile(), {
            displayName: el.querySelector("#profDisplayName").value.trim() || profile.displayName,
            avatarColor: workingAvatarColor,
            avatarImage: workingAvatarImage
          });
          preview.innerHTML = renderAvatarHtml(tempProfile, "profile-avatar-lg");
          el.querySelector("#removePhotoBtn").style.display = workingAvatarImage ? "inline-flex" : "none";
        }

        el.querySelectorAll(".modal-tab-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            el.querySelectorAll(".modal-tab-btn").forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            const tab = btn.dataset.tab;
            el.querySelector("#tabPanelProfile").style.display = tab === "profile" ? "" : "none";
            el.querySelector("#tabPanelSecurity").style.display = tab === "security" ? "" : "none";
          });
        });

        el.querySelectorAll(".avatar-swatch").forEach((swatch) => {
          swatch.addEventListener("click", () => {
            el.querySelectorAll(".avatar-swatch").forEach((s) => s.classList.remove("active"));
            swatch.classList.add("active");
            workingAvatarColor = swatch.dataset.swatch;
            const current = getAdminProfile();
            current.avatarColor = workingAvatarColor;
            saveAdminProfile(current);
            refreshPreview();
            syncProfileUI();
          });
        });

        el.querySelector("#profilePhotoInput").addEventListener("change", (e) => {
          const file = e.target.files[0];
          if (!file) return;
          if (file.size > 600 * 1024) {
            showToast("Please choose an image smaller than 600 KB.", "warning");
            return;
          }
          const reader = new FileReader();
          reader.onload = () => {
            workingAvatarImage = String(reader.result || "");
            const current = getAdminProfile();
            current.avatarImage = workingAvatarImage;
            saveAdminProfile(current);
            refreshPreview();
            syncProfileUI();
            showToast("Profile photo updated.", "success");
          };
          reader.readAsDataURL(file);
        });

        el.querySelector("#removePhotoBtn").addEventListener("click", () => {
          workingAvatarImage = "";
          const current = getAdminProfile();
          current.avatarImage = "";
          saveAdminProfile(current);
          refreshPreview();
          syncProfileUI();
          showToast("Profile photo removed.", "info");
        });

        el.querySelector("#adminProfileForm").addEventListener("submit", (e) => {
          e.preventDefault();
          const displayName = el.querySelector("#profDisplayName").value.trim();
          const username = el.querySelector("#profUsername").value.trim();
          const role = el.querySelector("#profRole").value.trim();
          const phone = el.querySelector("#profPhone").value.trim();
          const email = el.querySelector("#profEmail").value.trim();

          if (!displayName || !username || !role || !email) {
            showToast("Please fill all required profile fields.", "error");
            return;
          }

          const current = getAdminProfile();
          const updated = saveAdminProfile(
            Object.assign(current, {
              displayName,
              username,
              role,
              phone,
              email,
              avatarColor: workingAvatarColor,
              avatarImage: workingAvatarImage
            })
          );

          sessionStorage.setItem("lms_user", updated.displayName);
          el.querySelector("#modalHeroName").textContent = updated.displayName;
          el.querySelector("#modalHeroSub").textContent = `${updated.role} • ${updated.email}`;
          refreshPreview();
          syncProfileUI();
          logActivity("profile", `Updated admin profile (${updated.displayName})`);
          showToast("Admin profile saved.", "success");
        });

        el.querySelector("#adminPasswordForm").addEventListener("submit", (e) => {
          e.preventDefault();
          const cur = el.querySelector("#profCurrentPwd").value;
          const next = el.querySelector("#profNewPwd").value;
          const conf = el.querySelector("#profConfirmPwd").value;

          const current = getAdminProfile();
          if (cur !== current.password) {
            showToast("Current password is incorrect.", "error");
            return;
          }
          if (next.length < 6) {
            showToast("New password must be at least 6 characters.", "error");
            return;
          }
          if (next !== conf) {
            showToast("New password and confirmation do not match.", "error");
            return;
          }

          current.password = next;
          saveAdminProfile(current);
          el.querySelector("#adminPasswordForm").reset();
          logActivity("profile", "Admin password updated");
          showToast("Password updated successfully.", "success");
        });
      }
    });
  }

  // ==========================================
  // SETTINGS MODAL & THEME
  // ==========================================
  function applyThemeAndBrand() {
    const settings = getSettings();
    document.body.classList.toggle("dark-mode", Boolean(settings.darkMode));
    const brandHeading = document.querySelector(".sidebar .brand h2");
    if (brandHeading && settings.libraryName && settings.libraryName !== "Library Management System") {
      brandHeading.textContent = settings.libraryName;
    }
  }

  function openSettingsModal() {
    const s = getSettings();
    openCustomModal({
      title: "Library Settings",
      iconClass: "fa-gear",
      bodyHtml: `
        <form id="lmsSettingsForm" style="display:flex; flex-direction:column; gap:14px;">
          <div class="form-group">
            <label>Library Name</label>
            <input type="text" id="settingLibraryName" value="${escapeHtml(s.libraryName)}" required>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
            <div class="form-group">
              <label>Default Loan Duration (Days)</label>
              <input type="number" id="settingLoanDays" min="1" max="90" value="${Number(s.loanDays)}" required>
            </div>
            <div class="form-group">
              <label>Overdue Fine Per Day (${escapeHtml(s.currency)})</label>
              <input type="number" id="settingFinePerDay" min="0" max="500" value="${Number(s.finePerDay)}" required>
            </div>
          </div>
          <label style="display:flex; align-items:center; gap:10px; font-size:14px; font-weight:600; cursor:pointer; margin-top:4px;">
            <input type="checkbox" id="settingDarkMode" ${s.darkMode ? "checked" : ""}>
            Enable Dark Mode
          </label>
          <div style="border-top:1px solid var(--border-color); padding-top:14px; margin-top:4px;">
            <p style="font-size:12.5px; font-weight:700; color:var(--text-muted); margin-bottom:10px; text-transform:uppercase;">Data Management</p>
            <div style="display:flex; flex-wrap:wrap; gap:8px;">
              <button type="button" class="btn btn-secondary btn-sm" id="exportDataBtn">
                <i class="fa-solid fa-download"></i> Export JSON
              </button>
              <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
                <i class="fa-solid fa-upload"></i> Import JSON
                <input type="file" id="importDataInput" accept="application/json" style="display:none;">
              </label>
              <button type="button" class="btn btn-danger btn-sm" id="resetDemoBtn">
                <i class="fa-solid fa-rotate-left"></i> Reset Demo Data
              </button>
            </div>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" data-action="close">Close</button>
        <button type="submit" form="lmsSettingsForm" class="btn btn-primary">Save Settings</button>
      `,
      onMount: (el, close) => {
        el.querySelector('[data-action="close"]').addEventListener("click", close);

        el.querySelector("#settingDarkMode").addEventListener("change", (e) => {
          document.body.classList.toggle("dark-mode", e.target.checked);
        });

        el.querySelector("#exportDataBtn").addEventListener("click", () => {
          const payload = {
            exportedAt: new Date().toISOString(),
            settings: getSettings(),
            books: getStoredBooks(),
            students: getStoredStudents(),
            issues: getStoredIssues(),
            activities: getStoredActivities()
          };
          const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `library-backup-${getLocalToday()}.json`;
          a.click();
          URL.revokeObjectURL(url);
          showToast("Library backup exported.", "success");
        });

        el.querySelector("#importDataInput").addEventListener("change", (e) => {
          const file = e.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            try {
              const parsed = JSON.parse(reader.result);
              if (Array.isArray(parsed.books)) saveBooks(parsed.books);
              if (Array.isArray(parsed.students)) saveStudents(parsed.students);
              if (Array.isArray(parsed.issues)) saveIssues(parsed.issues);
              if (Array.isArray(parsed.activities)) {
                localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(parsed.activities));
              }
              if (parsed.settings) saveSettings(parsed.settings);
              showToast("Backup imported! Reloading...", "success");
              setTimeout(() => window.location.reload(), 650);
            } catch {
              showToast("Invalid JSON backup file.", "error");
            }
          };
          reader.readAsText(file);
        });

        el.querySelector("#resetDemoBtn").addEventListener("click", async () => {
          const ok = await showConfirm({
            title: "Reset Demo Data",
            message: "This will restore default books, students, loans, and settings. Any custom records will be replaced.",
            confirmText: "Reset Data",
            danger: true
          });
          if (!ok) return;
          localStorage.removeItem(STORAGE_KEYS.BOOKS);
          localStorage.removeItem(STORAGE_KEYS.STUDENTS);
          localStorage.removeItem(STORAGE_KEYS.ISSUES);
          localStorage.removeItem(STORAGE_KEYS.ACTIVITIES);
          localStorage.removeItem(STORAGE_KEYS.SETTINGS);
          showToast("Demo data restored. Reloading...", "success");
          setTimeout(() => window.location.reload(), 650);
        });

        el.querySelector("#lmsSettingsForm").addEventListener("submit", (e) => {
          e.preventDefault();
          const libraryName = el.querySelector("#settingLibraryName").value.trim() || "Library Management System";
          const loanDays = Math.max(1, parseInt(el.querySelector("#settingLoanDays").value, 10) || 14);
          const finePerDay = Math.max(0, parseInt(el.querySelector("#settingFinePerDay").value, 10) || 0);
          const darkMode = el.querySelector("#settingDarkMode").checked;

          saveSettings({ libraryName, loanDays, finePerDay, darkMode });
          applyThemeAndBrand();
          close();
          showToast("Settings saved.", "success");
          setTimeout(() => window.location.reload(), 450);
        });
      }
    });
  }

  // ==========================================
  // NOTIFICATIONS & GLOBAL SEARCH
  // ==========================================
  function refreshHeaderNotifications() {
    const badgeEl = document.querySelector(".notification-badge .badge");
    const popoverList = document.querySelector(".notification-popover .popover-list");
    if (!badgeEl) return;

    const today = getLocalToday();
    const activeIssues = getStoredIssues().filter((i) => i.status === "Issued");
    const alerts = [];

    activeIssues.forEach((loan) => {
      const diff = daysBetween(today, loan.dueDate);
      if (diff < 0) {
        const fineInfo = calculateFine(loan.dueDate);
        alerts.push({
          kind: "overdue",
          title: `${loan.bookTitle} is overdue (${Math.abs(diff)}d)`,
          sub: `${loan.studentName} • Fine: ${fineInfo.currency}${fineInfo.fineAmount}`
        });
      } else if (diff <= 2) {
        alerts.push({
          kind: "due-soon",
          title: `${loan.bookTitle} due ${diff === 0 ? "today" : `in ${diff}d`}`,
          sub: `Borrowed by ${loan.studentName}`
        });
      }
    });

    badgeEl.textContent = alerts.length;
    badgeEl.classList.toggle("hidden", alerts.length === 0);

    if (popoverList) {
      if (alerts.length === 0) {
        popoverList.innerHTML = `<div class="popover-empty">All loans are on track. No alerts!</div>`;
      } else {
        popoverList.innerHTML = alerts
          .map(
            (a) => `
            <a href="returnBook.html" class="popover-item">
              <i class="fa-solid ${a.kind === "overdue" ? "fa-circle-exclamation" : "fa-clock"}" style="color:${a.kind === "overdue" ? "var(--danger-red)" : "var(--warning-orange)"};"></i>
              <div>
                <div style="font-weight:600;">${escapeHtml(a.title)}</div>
                <small style="color:var(--text-muted);">${escapeHtml(a.sub)}</small>
              </div>
            </a>
          `
          )
          .join("");
      }
    }
  }

  function initHeaderChrome() {
    // 1. Sidebar toggle (desktop collapse + mobile drawer)
    const toggle = document.querySelector(".menu-toggle");
    const sidebar = document.querySelector(".sidebar");
    if (toggle && sidebar) {
      let backdrop = document.querySelector(".sidebar-backdrop");
      if (!backdrop) {
        backdrop = document.createElement("div");
        backdrop.className = "sidebar-backdrop";
        document.body.appendChild(backdrop);
      }

      if (window.innerWidth > 992 && localStorage.getItem(STORAGE_KEYS.SIDEBAR) === "true") {
        sidebar.classList.add("collapsed");
      }

      toggle.addEventListener("click", () => {
        if (window.innerWidth <= 992) {
          sidebar.classList.toggle("mobile-open");
          backdrop.classList.toggle("open");
        } else {
          const isCollapsed = sidebar.classList.toggle("collapsed");
          localStorage.setItem(STORAGE_KEYS.SIDEBAR, String(isCollapsed));
        }
      });

      backdrop.addEventListener("click", () => {
        sidebar.classList.remove("mobile-open");
        backdrop.classList.remove("open");
      });
    }

    // 2. Active navigation highlight
    const currentPage = window.location.pathname.split("/").pop() || "dashboard.html";
    document.querySelectorAll(".nav-menu .nav-item").forEach((link) => {
      const href = link.getAttribute("href");
      if (href === currentPage) {
        link.classList.add("active");
      } else if (href && href !== "#settings") {
        link.classList.remove("active");
      }
    });

    // 3. Settings & Logout wiring
    document.querySelectorAll('a[href="#settings"]').forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        openSettingsModal();
      });
    });

    document.querySelectorAll('a[href="index.html"]').forEach((el) => {
      el.addEventListener("click", () => {
        sessionStorage.removeItem("lms_auth");
        sessionStorage.removeItem("lms_user");
      });
    });

    // 4. Notification Popover
    const notifBadge = document.querySelector(".notification-badge");
    if (notifBadge && !notifBadge.closest(".notification-wrapper")) {
      const wrapper = document.createElement("div");
      wrapper.className = "notification-wrapper";
      notifBadge.parentNode.insertBefore(wrapper, notifBadge);
      wrapper.appendChild(notifBadge);

      const popover = document.createElement("div");
      popover.className = "popover-menu notification-popover";
      popover.innerHTML = `
        <div class="popover-header">
          <span>Alerts &amp; Due Dates</span>
          <a href="returnBook.html" style="font-size:12px; color:var(--secondary-blue); text-decoration:none;">View Returns</a>
        </div>
        <div class="popover-list"></div>
      `;
      wrapper.appendChild(popover);

      notifBadge.addEventListener("click", (e) => {
        e.stopPropagation();
        document.querySelectorAll(".popover-menu.open").forEach((m) => {
          if (m !== popover) m.classList.remove("open");
        });
        popover.classList.toggle("open");
      });
    }

    // 5. User Profile Dropdown
    const profileEl = document.querySelector(".user-profile");
    if (profileEl && !profileEl.closest(".profile-wrapper")) {
      const wrapper = document.createElement("div");
      wrapper.className = "profile-wrapper";
      profileEl.parentNode.insertBefore(wrapper, profileEl);
      wrapper.appendChild(profileEl);

      const menu = document.createElement("div");
      menu.className = "popover-menu profile-dropdown";
      menu.innerHTML = `
        <div class="profile-dropdown-header"></div>
        <button type="button" class="profile-dropdown-item" data-profile-action="profile">
          <i class="fa-solid fa-id-card"></i> My Profile
        </button>
        <button type="button" class="profile-dropdown-item" data-profile-action="security">
          <i class="fa-solid fa-shield-halved"></i> Change Password
        </button>
        <button type="button" class="profile-dropdown-item" data-profile-action="settings">
          <i class="fa-solid fa-gear"></i> Library Settings
        </button>
        <a href="index.html" class="profile-dropdown-item danger" data-profile-action="logout">
          <i class="fa-solid fa-arrow-right-from-bracket"></i> Logout
        </a>
      `;
      wrapper.appendChild(menu);

      syncProfileUI();

      menu.querySelector('[data-profile-action="profile"]').addEventListener("click", () => {
        menu.classList.remove("open");
        openAdminProfileModal("profile");
      });

      menu.querySelector('[data-profile-action="security"]').addEventListener("click", () => {
        menu.classList.remove("open");
        openAdminProfileModal("security");
      });

      menu.querySelector('[data-profile-action="settings"]').addEventListener("click", () => {
        menu.classList.remove("open");
        openSettingsModal();
      });

      menu.querySelector('[data-profile-action="logout"]').addEventListener("click", () => {
        sessionStorage.removeItem("lms_auth");
        sessionStorage.removeItem("lms_user");
      });

      profileEl.addEventListener("click", (e) => {
        e.stopPropagation();
        document.querySelectorAll(".popover-menu.open").forEach((m) => {
          if (m !== menu) m.classList.remove("open");
        });
        menu.classList.toggle("open");
      });
    }

    document.addEventListener("click", () => {
      document.querySelectorAll(".popover-menu.open").forEach((m) => m.classList.remove("open"));
    });

    // 6. Global Header Search
    const searchBox = document.querySelector(".header-search");
    if (searchBox && !searchBox.closest(".header-search-wrap")) {
      const wrap = document.createElement("div");
      wrap.className = "header-search-wrap";
      searchBox.parentNode.insertBefore(wrap, searchBox);
      wrap.appendChild(searchBox);

      const dropdown = document.createElement("div");
      dropdown.className = "search-dropdown";
      wrap.appendChild(dropdown);

      const input = searchBox.querySelector("input");
      if (input) {
        input.addEventListener("input", () => {
          const q = input.value.trim().toLowerCase();
          if (!q) {
            dropdown.classList.remove("open");
            dropdown.innerHTML = "";
            return;
          }

          const books = getStoredBooks()
            .filter(
              (b) =>
                b.title.toLowerCase().includes(q) ||
                b.author.toLowerCase().includes(q) ||
                b.isbn.toLowerCase().includes(q)
            )
            .slice(0, 4);

          const students = getStoredStudents()
            .filter(
              (s) =>
                s.name.toLowerCase().includes(q) ||
                s.roll.toLowerCase().includes(q) ||
                s.dept.toLowerCase().includes(q)
            )
            .slice(0, 4);

          if (books.length === 0 && students.length === 0) {
            dropdown.innerHTML = `<div class="popover-empty">No matching books or students found.</div>`;
            dropdown.classList.add("open");
            return;
          }

          let html = "";
          if (books.length > 0) {
            html += `<div class="search-result-group">Books</div>`;
            html += books
              .map(
                (b) => `
              <a href="manageBook.html?q=${encodeURIComponent(b.title)}" class="search-result-item">
                <div>
                  <strong>${escapeHtml(b.title)}</strong>
                  <small>${escapeHtml(b.author)} • ISBN ${escapeHtml(b.isbn)}</small>
                </div>
                <span class="status-badge ${b.quantity > 0 ? "available" : "out-of-stock"}">${b.quantity} left</span>
              </a>
            `
              )
              .join("");
          }

          if (students.length > 0) {
            html += `<div class="search-result-group">Students</div>`;
            html += students
              .map(
                (s) => `
              <a href="students.html?q=${encodeURIComponent(s.roll)}" class="search-result-item">
                <div>
                  <strong>${escapeHtml(s.name)}</strong>
                  <small>${escapeHtml(s.roll)} • ${escapeHtml(s.dept)}</small>
                </div>
                <i class="fa-solid fa-arrow-right" style="color:var(--text-muted);"></i>
              </a>
            `
              )
              .join("");
          }

          dropdown.innerHTML = html;
          dropdown.classList.add("open");
        });

        document.addEventListener("click", (e) => {
          if (!wrap.contains(e.target)) {
            dropdown.classList.remove("open");
          }
        });
      }
    }

    refreshHeaderNotifications();
  }

  // ==========================================
  // AUTH GUARD
  // ==========================================
  function enforceAuth() {
    const page = window.location.pathname.split("/").pop();
    const isLoginPage = page === "index.html" || page === "";
    if (!isLoginPage && sessionStorage.getItem("lms_auth") !== "true") {
      window.location.replace("index.html");
      return false;
    }
    return true;
  }

  // Expose public API
  window.LMS = {
    CATEGORIES,
    DEPARTMENTS,
    getLocalToday,
    addDays,
    daysBetween,
    escapeHtml,
    formatRelativeTime,
    getSettings,
    saveSettings,
    getAdminProfile,
    saveAdminProfile,
    authenticateAdmin,
    openAdminProfileModal,
    syncProfileUI,
    getStoredBooks,
    saveBooks,
    getStoredStudents,
    saveStudents,
    getStoredIssues,
    saveIssues,
    getStoredActivities,
    logActivity,
    calculateFine,
    showToast,
    showConfirm,
    openCustomModal,
    closeActiveModal,
    openSettingsModal,
    refreshHeaderNotifications
  };

  // Global aliases for existing callers
  window.getStoredBooks = getStoredBooks;
  window.saveBooks = saveBooks;
  window.getStoredStudents = getStoredStudents;
  window.saveStudents = saveStudents;
  window.getStoredIssues = getStoredIssues;
  window.saveIssues = saveIssues;

  // Run auth guard immediately
  if (!enforceAuth()) return;

  document.addEventListener("DOMContentLoaded", () => {
    applyThemeAndBrand();
    const page = window.location.pathname.split("/").pop();
    if (page !== "index.html" && page !== "") {
      initHeaderChrome();
    }
  });
})();

