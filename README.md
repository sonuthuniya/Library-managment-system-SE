# Library Management System

A client-side web application for managing a college/institutional library catalog, student directory, book circulation (issuing & returning), overdue fines, and analytics.

## Features

- **Authentication Guard**: Session-backed login screen (`html/index.html`) with password visibility toggle and logout handling.
- **Real-Time Dashboard (`html/dashboard.html`)**:
  - Live KPI cards for Total Catalog Copies, Available Copies, Active Loans (with overdue count), and Registered Students.
  - Interactive Chart.js Doughnut chart (Circulation Overview) and grouped Bar chart (Catalog by Category).
  - Live Recent Activities feed and Most Borrowed Books ranking.
- **Book Catalog Management (`html/addBook.html`, `html/manageBook.html`)**:
  - Add books with ISBN format & duplicate validation.
  - Search by title/author/ISBN, filter by category and stock status, paginate results.
  - Full Edit Book modal and safe Delete confirmation (blocks deleting books with active loans).
- **Book Circulation & Fine Tracking (`html/issueBook.html`, `html/returnBook.html`)**:
  - Issue books to registered students with automatic due date calculation, duplicate-loan prevention, and live inventory updates.
  - Process book returns with dynamic overdue day & fine calculation, return history, and automatic stock restoration.
- **Student Directory (`html/students.html`)**:
  - Register, search, filter by department, edit, and remove students (with active loan protection).
- **Global Utilities**:
  - Header quick-search across books & students, live overdue/due-soon notification popover, collapsible/responsive sidebar, dark mode, and a Settings modal supporting configurable loan duration, daily fine rate, JSON export/import backup, and demo data reset.

## Project Structure

```text
Library_Management_system/
├── index.html              # Redirects to html/index.html
├── README.md
├── css/
│   ├── style.css           # Global layout, theme variables, modals, toasts, responsive styles
│   ├── sonu.css            # Dashboard, Add Book, and Manage Books styles
│   └── manvendra.css       # Issue, Return, and Student directory styles
├── js/
│   ├── common.js           # Storage layer, seed data, auth guard, modals, toasts, header UI
│   ├── sonu.js             # Dashboard charts/feeds, Add Book, Manage Books controller
│   └── manvendra.js        # Issue Books, Return Books, Students controller
└── html/
    ├── index.html          # Login page (demo credentials: admin / admin123)
    ├── dashboard.html      # Analytics & overview
    ├── addBook.html        # Add new book form
    ├── manageBook.html     # Catalog table, filters, pagination, edit modal
    ├── issueBook.html      # Issue book form & circulation log
    ├── returnBook.html     # Return processing & fine calculation
    └── students.html       # Student directory & management
```

## Running Locally

Serve the project root with any static file server (for example):

```bash
python -m http.server 8000
```

Then open `http://localhost:8000/` in your browser and sign in with `admin` / `admin123`.

