/**
 * External File Importer & Exporter for Books and Students
 * Supports: .json, .csv, .tsv, .txt, .xml, and .pdf
 */
(function (root) {
  "use strict";

  const PDFJS_URL = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
  const PDFJS_WORKER_URL = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

  const CATEGORIES = ["Programming", "Computer Science", "Web Tech", "AI & ML", "Database", "Networking"];
  const DEPARTMENTS = ["Computer Science", "Information Tech", "Electronics", "Mechanical", "Civil"];

  function escapeStr(val) {
    if (typeof window !== "undefined" && window.LMS && window.LMS.escapeHtml) {
      return window.LMS.escapeHtml(val);
    }
    return String(val ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function normalizeKey(key) {
    return String(key || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
  }

  function normalizeIsbn(isbn) {
    return String(isbn || "").replace(/[-\s]/g, "").toUpperCase();
  }

  function normalizeCategory(raw) {
    const val = String(raw || "").trim();
    if (!val) return "Programming";
    const lower = val.toLowerCase();
    const exact = CATEGORIES.find((c) => c.toLowerCase() === lower);
    if (exact) return exact;
    if (lower.includes("ai") || lower.includes("ml") || lower.includes("machine")) return "AI & ML";
    if (lower.includes("web") || lower.includes("html") || lower.includes("css") || lower.includes("js")) return "Web Tech";
    if (lower.includes("data") && !lower.includes("struct")) return "Database";
    if (lower.includes("net")) return "Networking";
    if (lower.includes("comp") || lower.includes("cs") || lower.includes("algo")) return "Computer Science";
    if (lower.includes("prog") || lower.includes("code") || lower.includes("python") || lower.includes("java")) return "Programming";
    return val;
  }

  function normalizeDept(raw) {
    const val = String(raw || "").trim();
    if (!val) return "Computer Science";
    const lower = val.toLowerCase();
    const exact = DEPARTMENTS.find((d) => d.toLowerCase() === lower);
    if (exact) return exact;
    if (lower === "cs" || lower === "cse" || lower.includes("comp")) return "Computer Science";
    if (lower === "it" || lower.includes("info")) return "Information Tech";
    if (lower === "ec" || lower === "ece" || lower.includes("elec")) return "Electronics";
    if (lower === "me" || lower.includes("mech")) return "Mechanical";
    if (lower === "ce" || lower.includes("civil")) return "Civil";
    return val;
  }

  // ==========================================
  // PARSING UTILITIES (.json, .csv, .tsv, .txt, .xml, .pdf)
  // ==========================================
  function parseDelimitedLine(line, delimiter) {
    const result = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  }

  function detectDelimiter(lines) {
    const candidates = ["\t", "|", ";", ","];
    let bestDelim = ",";
    let bestScore = 0;

    for (const delim of candidates) {
      const counts = lines.slice(0, 8).map((l) => parseDelimitedLine(l, delim).length);
      const multiCol = counts.filter((c) => c >= 2);
      if (multiCol.length === 0) continue;
      const avg = multiCol.reduce((a, b) => a + b, 0) / multiCol.length;
      const score = multiCol.length * avg;
      if (score > bestScore) {
        bestScore = score;
        bestDelim = delim;
      }
    }

    if (bestScore === 0 && lines.some((l) => l.includes(" - "))) {
      return " - ";
    }
    return bestDelim;
  }

  const BOOK_FIELD_MAP = {
    title: ["title", "booktitle", "name", "bookname"],
    author: ["author", "authorname", "writer", "by"],
    isbn: ["isbn", "isbn13", "isbn10", "bookcode", "code"],
    category: ["category", "genre", "subject", "topic"],
    quantity: ["quantity", "qty", "copies", "stock", "count"],
    description: ["description", "desc", "summary", "notes"]
  };

  const STUDENT_FIELD_MAP = {
    name: ["name", "fullname", "studentname"],
    roll: ["roll", "rollno", "rollnumber", "id", "studentid", "idnumber", "regno"],
    dept: ["dept", "department", "branch", "stream", "course"],
    email: ["email", "emailid", "mail", "emailaddress"]
  };

  function mapObjectFields(obj, fieldMap) {
    const out = {};
    const entries = Object.entries(obj || {});
    for (const [rawKey, rawVal] of entries) {
      const nk = normalizeKey(rawKey);
      for (const [targetField, aliases] of Object.entries(fieldMap)) {
        if (aliases.includes(nk) && out[targetField] === undefined) {
          out[targetField] = typeof rawVal === "string" ? rawVal.trim() : rawVal;
          break;
        }
      }
    }
    return out;
  }

  function tryParseKeyValueBlocks(text, kind) {
    const fieldMap = kind === "books" ? BOOK_FIELD_MAP : STUDENT_FIELD_MAP;
    const allAliases = new Set(Object.values(fieldMap).flat());

    const lines = text.split(/\r?\n/);
    const kvLines = lines.filter((l) => {
      const m = l.match(/^\s*([A-Za-z0-9 _/-]{2,24})\s*[:=]\s*(.+)$/);
      return m && allAliases.has(normalizeKey(m[1]));
    });

    if (kvLines.length < 2) return null;

    const records = [];
    let current = {};
    const primaryKey = kind === "books" ? "title" : "name";

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || /^[-=]{3,}$/.test(line)) {
        if (Object.keys(current).length > 0) {
          records.push(current);
          current = {};
        }
        continue;
      }

      const match = line.match(/^([A-Za-z0-9 _/-]{2,24})\s*[:=]\s*(.+)$/);
      if (!match) continue;

      const nk = normalizeKey(match[1]);
      let matchedField = null;
      for (const [target, aliases] of Object.entries(fieldMap)) {
        if (aliases.includes(nk)) {
          matchedField = target;
          break;
        }
      }
      if (!matchedField) continue;

      if (matchedField === primaryKey && current[primaryKey] !== undefined) {
        records.push(current);
        current = {};
      }
      current[matchedField] = match[2].trim();
    }

    if (Object.keys(current).length > 0) {
      records.push(current);
    }
    return records.length > 0 ? records : null;
  }

  function parseTabularText(text, kind) {
    const kvRecords = tryParseKeyValueBlocks(text, kind);
    if (kvRecords) return kvRecords;

    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith("#") && !/^[-=]{3,}$/.test(l));

    if (lines.length === 0) return [];

    const delimiter = detectDelimiter(lines);
    const splitRow = (line) =>
      delimiter === " - "
        ? line.split(/\s+-\s+/).map((c) => c.trim())
        : parseDelimitedLine(line, delimiter);

    const rows = lines.map(splitRow).filter((r) => r.some((cell) => cell.length > 0));
    if (rows.length === 0) return [];

    const fieldMap = kind === "books" ? BOOK_FIELD_MAP : STUDENT_FIELD_MAP;
    const allAliases = new Set(Object.values(fieldMap).flat());

    const firstRowMatches = rows[0].filter((cell) => allAliases.has(normalizeKey(cell))).length;
    const hasHeader = firstRowMatches >= 2;

    if (hasHeader) {
      const headers = rows[0];
      return rows.slice(1).map((cols) => {
        const obj = {};
        headers.forEach((h, idx) => {
          obj[h] = cols[idx] ?? "";
        });
        return mapObjectFields(obj, fieldMap);
      });
    }

    // Headerless fallback
    return rows.map((cols) => {
      if (kind === "books") {
        return {
          title: cols[0] || "",
          author: cols[1] || "",
          isbn: cols[2] || "",
          category: cols[3] || "Programming",
          quantity: cols[4] || "1",
          description: cols[5] || ""
        };
      }
      // Student positional heuristic: find email column if present
      const emailIdx = cols.findIndex((c) => /@/.test(c));
      if (cols.length >= 4 && emailIdx === 3) {
        // Could be [roll, name, dept, email] or [name, roll, dept, email]
        const firstLooksLikeRoll = /^[A-Z]{1,5}[-_/]?\d/i.test(cols[0]) || /^\d{3,}$/.test(cols[0]);
        return firstLooksLikeRoll
          ? { roll: cols[0], name: cols[1], dept: cols[2], email: cols[3] }
          : { name: cols[0], roll: cols[1], dept: cols[2], email: cols[3] };
      }
      return {
        name: cols[0] || "",
        roll: cols[1] || "",
        dept: cols[2] || "Computer Science",
        email: cols[3] || ""
      };
    });
  }

  function parseJsonText(text, kind) {
    const parsed = JSON.parse(text);
    let arr = [];
    if (Array.isArray(parsed)) {
      arr = parsed;
    } else if (parsed && typeof parsed === "object") {
      if (Array.isArray(parsed[kind])) arr = parsed[kind];
      else if (Array.isArray(parsed.books)) arr = parsed.books;
      else if (Array.isArray(parsed.students)) arr = parsed.students;
      else if (Array.isArray(parsed.data)) arr = parsed.data;
      else if (Array.isArray(parsed.records)) arr = parsed.records;
      else arr = [parsed];
    }
    const fieldMap = kind === "books" ? BOOK_FIELD_MAP : STUDENT_FIELD_MAP;
    return arr.map((item) => mapObjectFields(item, fieldMap));
  }

  function parseXmlText(text, kind) {
    if (typeof DOMParser === "undefined") {
      throw new Error("XML parsing is unavailable in this environment.");
    }
    const parser = new DOMParser();
    const doc = parser.parseFromString(text, "application/xml");
    const parseErr = doc.querySelector("parsererror");
    if (parseErr) {
      throw new Error("Invalid XML file format.");
    }

    const primaryTag = kind === "books" ? "book" : "student";
    let nodes = Array.from(doc.querySelectorAll(primaryTag));
    if (nodes.length === 0) {
      nodes = Array.from(doc.querySelectorAll("record, item, row"));
    }

    const fieldMap = kind === "books" ? BOOK_FIELD_MAP : STUDENT_FIELD_MAP;
    return nodes.map((node) => {
      const rawObj = {};
      Array.from(node.children).forEach((child) => {
        rawObj[child.tagName] = child.textContent.trim();
      });
      Array.from(node.attributes || []).forEach((attr) => {
        rawObj[attr.name] = attr.value.trim();
      });
      return mapObjectFields(rawObj, fieldMap);
    });
  }

  // ==========================================
  // PDF TEXT EXTRACTION (PDF.js + fallback)
  // ==========================================
  function loadPdfJs() {
    if (typeof window === "undefined") {
      return Promise.reject(new Error("Browser environment required for PDF parsing."));
    }
    if (window.pdfjsLib) {
      return Promise.resolve(window.pdfjsLib);
    }
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = PDFJS_URL;
      script.async = true;
      script.onload = () => {
        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;
          resolve(window.pdfjsLib);
        } else {
          reject(new Error("PDF parser failed to initialize."));
        }
      };
      script.onerror = () => reject(new Error("Unable to load PDF.js library. Check your network connection."));
      document.head.appendChild(script);
    });
  }

  function extractBasicPdfTextFallback(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    let ascii = "";
    for (let i = 0; i < bytes.length; i++) {
      const code = bytes[i];
      ascii += code >= 9 && code <= 126 ? String.fromCharCode(code) : " ";
    }
    const matches = [...ascii.matchAll(/\(([^()]{2,200})\)\s*Tj/g)].map((m) => m[1]);
    return matches.join("\n");
  }

  async function extractTextFromPdfBuffer(arrayBuffer) {
    try {
      const pdfjsLib = await loadPdfJs();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      const pageTexts = [];

      for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
        const page = await pdf.getPage(pageNum);
        const content = await page.getTextContent();
        const rowsByY = [];

        for (const item of content.items) {
          const str = (item.str || "").trim();
          if (!str) continue;
          const x = item.transform[4];
          const y = item.transform[5];
          let bucket = rowsByY.find((r) => Math.abs(r.y - y) <= 3.5);
          if (!bucket) {
            bucket = { y, items: [] };
            rowsByY.push(bucket);
          }
          bucket.items.push({ x, str, width: item.width || 0 });
        }

        rowsByY.sort((a, b) => b.y - a.y);
        const lines = rowsByY.map((row) => {
          row.items.sort((a, b) => a.x - b.x);
          let line = "";
          let prevEnd = null;
          for (const part of row.items) {
            if (prevEnd !== null) {
              const gap = part.x - prevEnd;
              line += gap > 14 ? "\t" : " ";
            }
            line += part.str;
            prevEnd = part.x + part.width;
          }
          return line.trim();
        });

        pageTexts.push(lines.filter(Boolean).join("\n"));
      }
      return pageTexts.join("\n");
    } catch (err) {
      const fallbackText = extractBasicPdfTextFallback(arrayBuffer);
      if (fallbackText.trim().length > 10) {
        return fallbackText;
      }
      throw err;
    }
  }

  async function parseExternalFile(file, kind) {
    const ext = (file.name.split(".").pop() || "").toLowerCase();
    let rawRecords = [];

    if (ext === "pdf") {
      const buffer = await file.arrayBuffer();
      const text = await extractTextFromPdfBuffer(buffer);
      if (!text.trim()) {
        throw new Error("No extractable text found in PDF (scanned image PDFs are not supported).");
      }
      rawRecords = parseTabularText(text, kind);
    } else if (ext === "json") {
      const text = await file.text();
      rawRecords = parseJsonText(text, kind);
    } else if (ext === "xml") {
      const text = await file.text();
      rawRecords = parseXmlText(text, kind);
    } else if (["csv", "tsv", "txt"].includes(ext)) {
      const text = await file.text();
      rawRecords = parseTabularText(text, kind);
    } else {
      throw new Error(`Unsupported file extension ".${ext}". Use .pdf, .txt, .json, .csv, .tsv, or .xml.`);
    }

    return rawRecords;
  }

  // ==========================================
  // VALIDATE PARSED ROWS AGAINST EXISTING DATA
  // ==========================================
  function validateParsedRecords(rawRecords, kind, existingItems) {
    const seenKeys = new Set();
    const existingByKey = new Map();

    if (kind === "books") {
      existingItems.forEach((b) => existingByKey.set(normalizeIsbn(b.isbn), b));
    } else {
      existingItems.forEach((s) => existingByKey.set(String(s.roll || "").trim().toLowerCase(), s));
    }

    return rawRecords.map((rec, index) => {
      if (kind === "books") {
        const title = String(rec.title || "").trim();
        const author = String(rec.author || "").trim();
        const isbn = String(rec.isbn || "").trim();
        const normIsbn = normalizeIsbn(isbn);
        const category = normalizeCategory(rec.category);
        const qtyRaw = rec.quantity === undefined || rec.quantity === "" ? 1 : parseInt(rec.quantity, 10);
        const quantity = Number.isNaN(qtyRaw) ? -1 : qtyRaw;
        const description = String(rec.description || "").trim();

        let status = "valid";
        let reason = "";

        if (!title) {
          status = "invalid";
          reason = "Missing title";
        } else if (!author) {
          status = "invalid";
          reason = "Missing author";
        } else if (!normIsbn || normIsbn.length < 10 || normIsbn.length > 13 || !/^[0-9X]+$/.test(normIsbn)) {
          status = "invalid";
          reason = "Invalid ISBN (need 10-13 digits)";
        } else if (quantity < 1) {
          status = "invalid";
          reason = "Quantity must be >= 1";
        } else if (seenKeys.has(normIsbn)) {
          status = "invalid";
          reason = "Duplicate ISBN inside file";
        } else if (existingByKey.has(normIsbn)) {
          status = "duplicate";
          reason = "ISBN already in catalog";
        }

        if (normIsbn) seenKeys.add(normIsbn);

        return {
          rowNum: index + 1,
          status,
          reason,
          data: { title, author, isbn, category, quantity, description }
        };
      }

      // Students
      const name = String(rec.name || "").trim();
      const roll = String(rec.roll || "").trim();
      const rollKey = roll.toLowerCase();
      const dept = normalizeDept(rec.dept);
      const email = String(rec.email || "").trim();

      let status = "valid";
      let reason = "";

      if (!name) {
        status = "invalid";
        reason = "Missing name";
      } else if (!roll) {
        status = "invalid";
        reason = "Missing roll/ID";
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        status = "invalid";
        reason = "Invalid email";
      } else if (seenKeys.has(rollKey)) {
        status = "invalid";
        reason = "Duplicate roll inside file";
      } else if (existingByKey.has(rollKey)) {
        status = "duplicate";
        reason = "Roll number already exists";
      }

      if (rollKey) seenKeys.add(rollKey);

      return {
        rowNum: index + 1,
        status,
        reason,
        data: { name, roll, dept, email }
      };
    });
  }

  // ==========================================
  // SAMPLE TEMPLATES & EXPORTS
  // ==========================================
  function getSampleTemplate(kind, format) {
    if (kind === "books") {
      if (format === "json") {
        return JSON.stringify(
          [
            {
              title: "Designing Data-Intensive Applications",
              author: "Martin Kleppmann",
              isbn: "9781449373320",
              category: "Database",
              quantity: 4,
              description: "The big ideas behind reliable, scalable systems."
            },
            {
              title: "You Don't Know JS",
              author: "Kyle Simpson",
              isbn: "9781491904244",
              category: "Web Tech",
              quantity: 6,
              description: "Deep dive into core JavaScript mechanisms."
            }
          ],
          null,
          2
        );
      }
      if (format === "txt") {
        return [
          "Title: Designing Data-Intensive Applications",
          "Author: Martin Kleppmann",
          "ISBN: 9781449373320",
          "Category: Database",
          "Quantity: 4",
          "Description: Reliable, scalable distributed systems.",
          "---",
          "Title: You Don't Know JS",
          "Author: Kyle Simpson",
          "ISBN: 9781491904244",
          "Category: Web Tech",
          "Quantity: 6",
          "Description: Deep dive into JavaScript."
        ].join("\n");
      }
      return [
        "title,author,isbn,category,quantity,description",
        '"Designing Data-Intensive Applications","Martin Kleppmann","9781449373320","Database",4,"Reliable scalable systems"',
        '"You Don\'t Know JS","Kyle Simpson","9781491904244","Web Tech",6,"Deep dive into JavaScript"'
      ].join("\n");
    }

    // Students
    if (format === "json") {
      return JSON.stringify(
        [
          { name: "Ananya Verma", roll: "CS-2026-12", dept: "Computer Science", email: "ananya@college.edu" },
          { name: "Karan Mehta", roll: "IT-2026-08", dept: "Information Tech", email: "karan@college.edu" }
        ],
        null,
        2
      );
    }
    if (format === "txt") {
      return [
        "Name: Ananya Verma",
        "Roll: CS-2026-12",
        "Department: Computer Science",
        "Email: ananya@college.edu",
        "---",
        "Name: Karan Mehta",
        "Roll: IT-2026-08",
        "Department: Information Tech",
        "Email: karan@college.edu"
      ].join("\n");
    }
    return [
      "roll,name,dept,email",
      '"CS-2026-12","Ananya Verma","Computer Science","ananya@college.edu"',
      '"IT-2026-08","Karan Mehta","Information Tech","karan@college.edu"'
    ].join("\n");
  }

  function downloadTextFile(filename, content, mime = "text/plain") {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportRecords(kind, format) {
    const items = kind === "books" ? LMS.getStoredBooks() : LMS.getStoredStudents();
    const today = LMS.getLocalToday();

    if (format === "json") {
      downloadTextFile(`${kind}-${today}.json`, JSON.stringify(items, null, 2), "application/json");
      LMS.showToast(`Exported ${items.length} ${kind} to JSON.`, "success");
      return;
    }

    const csvEscape = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
    const headers =
      kind === "books"
        ? ["title", "author", "isbn", "category", "quantity", "description"]
        : ["roll", "name", "dept", "email"];
    const lines = [
      headers.join(","),
      ...items.map((item) => headers.map((h) => csvEscape(item[h])).join(","))
    ];
    downloadTextFile(`${kind}-${today}.csv`, lines.join("\n"), "text/csv");
    LMS.showToast(`Exported ${items.length} ${kind} to CSV.`, "success");
  }

  // ==========================================
  // IMPORT PREVIEW MODAL
  // ==========================================
  function openImportModal(kind, onImported) {
    const label = kind === "books" ? "Books" : "Students";
    let parsedRows = [];
    let selectedFilename = "";

    LMS.openCustomModal({
      title: `Import ${label} from External File`,
      iconClass: "fa-file-import",
      wide: true,
      bodyHtml: `
        <div class="import-dropzone" id="importDropzone">
          <i class="fa-solid fa-cloud-arrow-up"></i>
          <div style="font-weight:700; font-size:15px;">Drop a file here or click to browse</div>
          <div style="font-size:12.5px; color:var(--text-muted); margin-top:4px;">
            Extract ${escapeStr(kind)} automatically from structured documents or tables
          </div>
          <div class="import-format-chips">
            <span class="format-chip">.PDF</span>
            <span class="format-chip">.TXT</span>
            <span class="format-chip">.JSON</span>
            <span class="format-chip">.CSV</span>
            <span class="format-chip">.TSV</span>
            <span class="format-chip">.XML</span>
          </div>
          <input type="file" id="externalImportFile" accept=".pdf,.txt,.json,.csv,.tsv,.xml,application/pdf,application/json,text/plain,text/csv,application/xml" style="display:none;">
        </div>

        <div class="template-links">
          <span>Download sample template:</span>
          <button type="button" class="btn btn-secondary btn-sm" data-tpl="csv">CSV</button>
          <button type="button" class="btn btn-secondary btn-sm" data-tpl="txt">TXT</button>
          <button type="button" class="btn btn-secondary btn-sm" data-tpl="json">JSON</button>
        </div>

        <div id="importPreviewArea" style="display:none; margin-top:16px;">
          <div class="import-summary-bar">
            <div id="importSummaryText"></div>
            <label style="display:flex; align-items:center; gap:6px; font-weight:600; cursor:pointer;">
              <input type="checkbox" id="importUpdateDuplicates">
              Update existing duplicates
            </label>
          </div>
          <div class="import-preview-wrap">
            <table class="custom-table">
              <thead id="importPreviewHead"></thead>
              <tbody id="importPreviewBody"></tbody>
            </table>
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" data-action="cancel">Cancel</button>
        <button type="button" class="btn btn-primary" id="confirmImportBtn" disabled>
          <i class="fa-solid fa-file-import"></i> Import Records
        </button>
      `,
      onMount: (el, close) => {
        const dropzone = el.querySelector("#importDropzone");
        const fileInput = el.querySelector("#externalImportFile");
        const previewArea = el.querySelector("#importPreviewArea");
        const summaryText = el.querySelector("#importSummaryText");
        const previewHead = el.querySelector("#importPreviewHead");
        const previewBody = el.querySelector("#importPreviewBody");
        const updateDupCheckbox = el.querySelector("#importUpdateDuplicates");
        const confirmBtn = el.querySelector("#confirmImportBtn");

        el.querySelector('[data-action="cancel"]').addEventListener("click", close);

        el.querySelectorAll("[data-tpl]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const fmt = btn.dataset.tpl;
            const content = getSampleTemplate(kind, fmt);
            downloadTextFile(`sample-${kind}.${fmt}`, content);
          });
        });

        dropzone.addEventListener("click", () => fileInput.click());
        dropzone.addEventListener("dragover", (e) => {
          e.preventDefault();
          dropzone.classList.add("dragover");
        });
        dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
        dropzone.addEventListener("drop", (e) => {
          e.preventDefault();
          dropzone.classList.remove("dragover");
          if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleSelectedFile(e.dataTransfer.files[0]);
          }
        });
        fileInput.addEventListener("change", (e) => {
          if (e.target.files && e.target.files[0]) {
            handleSelectedFile(e.target.files[0]);
          }
        });

        function renderPreview() {
          const allowUpdate = updateDupCheckbox.checked;
          const validCount = parsedRows.filter((r) => r.status === "valid").length;
          const dupCount = parsedRows.filter((r) => r.status === "duplicate").length;
          const invalidCount = parsedRows.filter((r) => r.status === "invalid").length;
          const actionableCount = validCount + (allowUpdate ? dupCount : 0);

          summaryText.innerHTML = `
            <strong>${escapeStr(selectedFilename)}</strong> •
            <span style="color:var(--success-green); font-weight:700;">${validCount} new</span>,
            <span style="color:var(--warning-orange); font-weight:700;">${dupCount} duplicate</span>,
            <span style="color:var(--danger-red); font-weight:700;">${invalidCount} invalid</span>
          `;

          if (kind === "books") {
            previewHead.innerHTML = `<tr><th>#</th><th>Title</th><th>Author</th><th>ISBN</th><th>Category</th><th>Qty</th><th>Status</th></tr>`;
            previewBody.innerHTML = parsedRows
              .map((r) => {
                const badgeClass =
                  r.status === "valid" ? "available" : r.status === "duplicate" ? "issued" : "overdue";
                const statusText =
                  r.status === "valid"
                    ? "Ready"
                    : r.status === "duplicate"
                      ? allowUpdate
                        ? "Will Update"
                        : "Skip (Duplicate)"
                      : r.reason;
                return `
                  <tr>
                    <td>${r.rowNum}</td>
                    <td><strong>${escapeStr(r.data.title || "—")}</strong></td>
                    <td>${escapeStr(r.data.author || "—")}</td>
                    <td>${escapeStr(r.data.isbn || "—")}</td>
                    <td>${escapeStr(r.data.category)}</td>
                    <td>${r.data.quantity > 0 ? r.data.quantity : "—"}</td>
                    <td><span class="status-badge ${badgeClass}">${escapeStr(statusText)}</span></td>
                  </tr>
                `;
              })
              .join("");
          } else {
            previewHead.innerHTML = `<tr><th>#</th><th>Roll No</th><th>Name</th><th>Department</th><th>Email</th><th>Status</th></tr>`;
            previewBody.innerHTML = parsedRows
              .map((r) => {
                const badgeClass =
                  r.status === "valid" ? "available" : r.status === "duplicate" ? "issued" : "overdue";
                const statusText =
                  r.status === "valid"
                    ? "Ready"
                    : r.status === "duplicate"
                      ? allowUpdate
                        ? "Will Update"
                        : "Skip (Duplicate)"
                      : r.reason;
                return `
                  <tr>
                    <td>${r.rowNum}</td>
                    <td><strong>${escapeStr(r.data.roll || "—")}</strong></td>
                    <td>${escapeStr(r.data.name || "—")}</td>
                    <td>${escapeStr(r.data.dept)}</td>
                    <td>${escapeStr(r.data.email || "—")}</td>
                    <td><span class="status-badge ${badgeClass}">${escapeStr(statusText)}</span></td>
                  </tr>
                `;
              })
              .join("");
          }

          confirmBtn.disabled = actionableCount === 0;
          confirmBtn.innerHTML = `<i class="fa-solid fa-file-import"></i> Import ${actionableCount} Record${actionableCount === 1 ? "" : "s"}`;
        }

        async function handleSelectedFile(file) {
          selectedFilename = file.name;
          dropzone.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i><div>Parsing <strong>${escapeStr(file.name)}</strong>...</div>`;
          try {
            const rawRecords = await parseExternalFile(file, kind);
            if (!rawRecords || rawRecords.length === 0) {
              throw new Error(`No ${kind} records detected in ${file.name}.`);
            }
            const existing = kind === "books" ? LMS.getStoredBooks() : LMS.getStoredStudents();
            parsedRows = validateParsedRecords(rawRecords, kind, existing);
            previewArea.style.display = "block";
            renderPreview();
            dropzone.innerHTML = `
              <i class="fa-solid fa-circle-check" style="color:var(--success-green);"></i>
              <div style="font-weight:700;">Loaded ${escapeStr(file.name)} (${parsedRows.length} rows)</div>
              <div style="font-size:12px; color:var(--text-muted); margin-top:4px;">Click or drop another file to replace</div>
            `;
          } catch (err) {
            previewArea.style.display = "none";
            confirmBtn.disabled = true;
            dropzone.innerHTML = `
              <i class="fa-solid fa-triangle-exclamation" style="color:var(--danger-red);"></i>
              <div style="font-weight:700; color:var(--danger-red);">${escapeStr(err.message || "Could not parse file")}</div>
              <div style="font-size:12px; color:var(--text-muted); margin-top:4px;">Try downloading one of the sample templates below or click to pick another file</div>
            `;
            LMS.showToast(err.message || "Failed to parse file.", "error");
          }
        }

        updateDupCheckbox.addEventListener("change", renderPreview);

        confirmBtn.addEventListener("click", () => {
          const allowUpdate = updateDupCheckbox.checked;
          let addedCount = 0;
          let updatedCount = 0;

          if (kind === "books") {
            const books = LMS.getStoredBooks();
            parsedRows.forEach((r, idx) => {
              if (r.status === "valid") {
                books.push({
                  id: Date.now() + idx,
                  title: r.data.title,
                  author: r.data.author,
                  isbn: r.data.isbn,
                  category: r.data.category,
                  quantity: r.data.quantity,
                  checkoutCount: 0,
                  description: r.data.description
                });
                addedCount++;
              } else if (r.status === "duplicate" && allowUpdate) {
                const existing = books.find((b) => normalizeIsbn(b.isbn) === normalizeIsbn(r.data.isbn));
                if (existing) {
                  existing.title = r.data.title;
                  existing.author = r.data.author;
                  existing.category = r.data.category;
                  existing.quantity = r.data.quantity;
                  if (r.data.description) existing.description = r.data.description;
                  updatedCount++;
                }
              }
            });
            LMS.saveBooks(books);
            LMS.logActivity(
              "add_book",
              `Imported ${addedCount} book(s)${updatedCount ? `, updated ${updatedCount}` : ""} from ${selectedFilename}`
            );
          } else {
            const students = LMS.getStoredStudents();
            parsedRows.forEach((r, idx) => {
              if (r.status === "valid") {
                students.push({
                  id: Date.now() + idx,
                  name: r.data.name,
                  roll: r.data.roll,
                  dept: r.data.dept,
                  email: r.data.email
                });
                addedCount++;
              } else if (r.status === "duplicate" && allowUpdate) {
                const existing = students.find(
                  (s) => s.roll.toLowerCase() === r.data.roll.toLowerCase()
                );
                if (existing) {
                  existing.name = r.data.name;
                  existing.dept = r.data.dept;
                  existing.email = r.data.email;
                  updatedCount++;
                }
              }
            });
            LMS.saveStudents(students);
            LMS.logActivity(
              "add_student",
              `Imported ${addedCount} student(s)${updatedCount ? `, updated ${updatedCount}` : ""} from ${selectedFilename}`
            );
          }

          close();
          LMS.showToast(
            `Imported ${addedCount} ${kind}${updatedCount ? ` and updated ${updatedCount}` : ""}.`,
            "success"
          );
          if (typeof onImported === "function") {
            onImported({ addedCount, updatedCount });
          }
        });
      }
    });
  }

  const api = {
    parseTabularText,
    parseJsonText,
    parseXmlText,
    parseExternalFile,
    validateParsedRecords,
    getSampleTemplate,
    openImportModal,
    exportRecords
  };

  if (typeof window !== "undefined") {
    window.LMSImporter = api;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof window !== "undefined" ? window : globalThis);

