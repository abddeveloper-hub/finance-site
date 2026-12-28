(() => {
  "use strict";

  const STORAGE_KEY = "daybook_finance_v1";
  const UPDATED_AT_KEY = "daybook_updated_at_v1";

  const CURRENCIES = {
    INR: { symbol: "₹", locale: "en-IN", wide: false },
    USD: { symbol: "$", locale: "en-US", wide: false },
    EUR: { symbol: "€", locale: "de-DE", wide: false },
    GBP: { symbol: "£", locale: "en-GB", wide: false },
    AED: { symbol: "AED", locale: "en-AE", wide: true },
    SAR: { symbol: "SAR", locale: "en-SA", wide: true },
    PKR: { symbol: "Rs", locale: "en-PK", wide: true },
    BDT: { symbol: "৳", locale: "en-BD", wide: false },
    CAD: { symbol: "$", locale: "en-CA", wide: false },
    AUD: { symbol: "$", locale: "en-AU", wide: false },
    SGD: { symbol: "$", locale: "en-SG", wide: false },
  };

  const DEFAULT_CATEGORIES = {
    expense: ["Food", "Transport", "Bills", "Shopping", "Home", "Health", "Fun", "Other"],
    income: ["Salary", "Freelance", "Gift", "Refund", "Other"],
  };

  const PAYMENT_METHODS = ["UPI / Bank", "Cash", "Card", "Other"];

  // Calm, high-contrast color palettes for diagrams on pure white
  const EXPENSE_COLOR_MAP = {
    Food: "#2563eb",
    Transport: "#0d9488",
    Bills: "#d97706",
    Shopping: "#e11d48",
    Home: "#7c3aed",
    Health: "#0284c7",
    Fun: "#ea580c",
    Other: "#64748b",
  };

  const EXPENSE_FALLBACK_COLORS = [
    "#2563eb", "#0d9488", "#d97706", "#e11d48", "#7c3aed", "#0284c7", "#ea580c", "#65a30d", "#4f46e5", "#64748b",
  ];

  const INCOME_COLOR_MAP = {
    Salary: "#059669",
    Freelance: "#0d9488",
    Gift: "#2563eb",
    Refund: "#65a30d",
    Other: "#64748b",
  };

  const INCOME_FALLBACK_COLORS = [
    "#059669", "#0d9488", "#0284c7", "#65a30d", "#2563eb", "#64748b",
  ];

  const METHOD_COLOR_MAP = {
    "UPI / Bank": "#111827",
    Cash: "#0d9488",
    Card: "#2563eb",
    Other: "#94a3b8",
  };

  function getCategoryColor(category, type) {
    const map = type === "income" ? INCOME_COLOR_MAP : EXPENSE_COLOR_MAP;
    if (map[category]) return map[category];
    const palette = type === "income" ? INCOME_FALLBACK_COLORS : EXPENSE_FALLBACK_COLORS;
    let hash = 0;
    for (let i = 0; i < category.length; i += 1) {
      hash = (hash * 31 + category.charCodeAt(i)) >>> 0;
    }
    return palette[hash % palette.length];
  }

  // Clean inline SVG path sets for each category (safe static literals)
  const ICON_PATHS = {
    Food: '<path d="M7 3v7a2.5 2.5 0 005 0V3M9.5 3v18M17 3c-1.5 2-2 4.5-2 7h2v11" />',
    Transport: '<rect x="5" y="4" width="14" height="12" rx="2" /><path d="M5 11h14M8 16l-1.5 3M16 16l1.5 3M8.5 13.5h.01M15.5 13.5h.01" />',
    Bills: '<path d="M7 3h10a1 1 0 011 1v17l-2.5-1.5L13 21l-2.5-1.5L8 21l-2-1.5V4a1 1 0 011-1z" /><path d="M9 8h6M9 12h6M9 16h3" />',
    Shopping: '<path d="M6 7h12l1 13H5L6 7z" /><path d="M9 7a3 3 0 016 0" />',
    Home: '<path d="M4 11l8-7 8 7" /><path d="M6 10v9a1 1 0 001 1h10a1 1 0 001-1v-9" /><path d="M10 20v-5h4v5" />',
    Health: '<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" /><path d="M12 9v4M10 11h4" />',
    Fun: '<circle cx="12" cy="12" r="8" /><path d="M9 10h.01M15 10h.01M8.5 14.5c1 1.3 2.2 2 3.5 2s2.5-.7 3.5-2" />',
    Salary: '<rect x="3" y="6" width="18" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" />',
    Freelance: '<rect x="4" y="5" width="16" height="11" rx="1.5" /><path d="M2 19h20" />',
    Gift: '<rect x="4" y="10" width="16" height="10" rx="1" /><path d="M12 10v10M4 14h16M12 10H8.5a2 2 0 110-4c2.2 0 3.5 4 3.5 4zm0 0h3.5a2 2 0 100-4c-2.2 0-3.5 4-3.5 4z" />',
    Refund: '<path d="M9 14L4 9l5-5" /><path d="M20 20v-7a4 4 0 00-4-4H4" />',
    Other: '<circle cx="12" cy="12" r="7" /><path d="M12 9v6M9 12h6" />',
  };

  /* ---------------- Date helpers (always local time) ---------------- */
  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function toDateStr(date) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
  }

  function toMonthStr(date) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;
  }

  function parseLocalDate(dateStr) {
    const [y, m, d] = dateStr.split("-").map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
  }

  function parseMonthStr(monthStr) {
    const [y, m] = monthStr.split("-").map(Number);
    return { year: y, month: (m || 1) - 1 };
  }

  function shiftMonth(monthStr, delta) {
    const { year, month } = parseMonthStr(monthStr);
    return toMonthStr(new Date(year, month + delta, 1));
  }

  function getTodayStr() {
    return toDateStr(new Date());
  }

  function getOffsetDateStr(offsetDays) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return toDateStr(d);
  }

  function clampDayToCurrentMonth(offsetDaysBack) {
    const today = new Date();
    const targetDay = Math.max(1, today.getDate() - offsetDaysBack);
    return toDateStr(new Date(today.getFullYear(), today.getMonth(), targetDay));
  }

  function formatMonthTitle(monthStr) {
    if (monthStr === "all") return "All time";
    const { year, month } = parseMonthStr(monthStr);
    return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(
      new Date(year, month, 1)
    );
  }

  function formatShortMonth(monthStr) {
    const { year, month } = parseMonthStr(monthStr);
    return new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric" }).format(
      new Date(year, month, 1)
    );
  }

  function formatDayHeading(dateStr) {
    const today = getTodayStr();
    const yesterday = getOffsetDateStr(-1);
    const d = parseLocalDate(dateStr);
    const full = new Intl.DateTimeFormat("en-US", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(d);

    if (dateStr === today) return { primary: "Today", secondary: full };
    if (dateStr === yesterday) return { primary: "Yesterday", secondary: full };
    return { primary: full, secondary: "" };
  }

  function formatShortDay(dateStr) {
    const d = parseLocalDate(dateStr);
    return new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short" }).format(d);
  }

  /* ---------------- Currency & Number helpers ---------------- */
  function parseAmountToCents(raw) {
    const cleaned = String(raw || "")
      .replace(/,/g, "")
      .trim();
    if (!cleaned || !/^\d+(\.\d{1,2})?$/.test(cleaned)) {
      return null;
    }
    const num = Number(cleaned);
    if (!Number.isFinite(num) || num <= 0 || num > 999999999) {
      return null;
    }
    return Math.round(num * 100);
  }

  function centsToInput(cents) {
    const val = cents / 100;
    return Number.isInteger(val) ? String(val) : val.toFixed(2);
  }

  function formatMoney(cents, options = {}) {
    const curCode = state.settings.currency in CURRENCIES ? state.settings.currency : "INR";
    const meta = CURRENCIES[curCode];
    const absVal = Math.abs(cents) / 100;
    const hasFraction = Math.abs(cents) % 100 !== 0;

    let formatted;
    try {
      formatted = new Intl.NumberFormat(meta.locale, {
        style: "currency",
        currency: curCode,
        minimumFractionDigits: hasFraction ? 2 : 0,
        maximumFractionDigits: hasFraction ? 2 : 0,
      }).format(absVal);
    } catch {
      formatted = `${meta.symbol}${absVal.toFixed(hasFraction ? 2 : 0)}`;
    }

    if (options.showPlus && cents > 0) return `+ ${formatted}`;
    if (options.showMinus && cents > 0) return `− ${formatted}`;
    if (cents < 0) return `− ${formatted}`;
    return formatted;
  }

  function generateId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return `id_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  }

  /* ---------------- Seeded Sample Data (easy one-click clear) ---------------- */
  function buildSampleEntries() {
    const today = new Date();
    const y = today.getFullYear();
    const m = today.getMonth();
    const prevMonthDate = new Date(y, m - 1, 15);
    const prevMonthStr = (day) =>
      toDateStr(new Date(prevMonthDate.getFullYear(), prevMonthDate.getMonth(), day));

    const samples = [
      {
        type: "expense",
        amountCents: 38000,
        note: "Groceries & vegetables",
        category: "Food",
        date: clampDayToCurrentMonth(0),
        method: "UPI / Bank",
      },
      {
        type: "expense",
        amountCents: 14000,
        note: "Coffee & snacks",
        category: "Food",
        date: clampDayToCurrentMonth(0),
        method: "Cash",
      },
      {
        type: "expense",
        amountCents: 26000,
        note: "Cab ride home",
        category: "Transport",
        date: clampDayToCurrentMonth(1),
        method: "UPI / Bank",
      },
      {
        type: "income",
        amountCents: 450000,
        note: "Weekend design project",
        category: "Freelance",
        date: clampDayToCurrentMonth(1),
        method: "UPI / Bank",
      },
      {
        type: "expense",
        amountCents: 89000,
        note: "Electricity bill",
        category: "Bills",
        date: clampDayToCurrentMonth(3),
        method: "UPI / Bank",
      },
      {
        type: "expense",
        amountCents: 42000,
        note: "Pharmacy medicines",
        category: "Health",
        date: clampDayToCurrentMonth(5),
        method: "Card",
      },
      {
        type: "expense",
        amountCents: 65000,
        note: "Dinner with family",
        category: "Food",
        date: clampDayToCurrentMonth(7),
        method: "Card",
      },
      {
        type: "income",
        amountCents: 4200000,
        note: "Monthly salary",
        category: "Salary",
        date: clampDayToCurrentMonth(26),
        method: "UPI / Bank",
      },
      // Previous month sample entries so Monthly History feels useful right away
      {
        type: "income",
        amountCents: 4200000,
        note: "Monthly salary",
        category: "Salary",
        date: prevMonthStr(1),
        method: "UPI / Bank",
      },
      {
        type: "expense",
        amountCents: 95000,
        note: "Internet & phone bill",
        category: "Bills",
        date: prevMonthStr(6),
        method: "UPI / Bank",
      },
      {
        type: "expense",
        amountCents: 215000,
        note: "Monthly groceries",
        category: "Food",
        date: prevMonthStr(12),
        method: "Card",
      },
      {
        type: "expense",
        amountCents: 120000,
        note: "Train tickets",
        category: "Transport",
        date: prevMonthStr(19),
        method: "UPI / Bank",
      },
    ];

    return samples.map((s) => ({
      id: generateId(),
      type: s.type,
      amountCents: s.amountCents,
      note: s.note,
      category: s.category,
      date: s.date,
      method: s.method,
      createdAt: Date.now(),
      isSample: true,
    }));
  }

  /* ---------------- Sample Starters for Templates / Recurring / Goals ---------------- */
  function buildSampleTemplates() {
    return [
      { id: generateId(), type: "expense", amountCents: 3000, note: "Tea / coffee", category: "Food", method: "Cash", isSample: true },
      { id: generateId(), type: "expense", amountCents: 15000, note: "Lunch", category: "Food", method: "UPI / Bank", isSample: true },
      { id: generateId(), type: "expense", amountCents: 8000, note: "Auto / cab", category: "Transport", method: "UPI / Bank", isSample: true },
    ];
  }

  function buildSampleGoals() {
    return [
      { id: generateId(), name: "Emergency fund", targetCents: 5000000, savedCents: 1850000, isSample: true },
    ];
  }

  /* ---------------- Persistence ---------------- */
  function createDefaultState() {
    return {
      entries: buildSampleEntries(),
      templates: buildSampleTemplates(),
      recurring: [],
      categoryLimits: {},
      goals: buildSampleGoals(),
      debts: [],
      activityLog: [],
      customCategories: { expense: [], income: [] },
      settings: {
        currency: "INR",
        monthlyLimitCents: null,
        openingCashCents: 0,
        openingUpiCents: 0,
        accent: "ink",
        lastBackupAt: Date.now(),
        backupReminderSnoozeUntil: 0,
        botPeekEnabled: true,
        sampleBannerDismissed: false,
        hideAmounts: false,
      },
    };
  }

  function sanitizeTemplate(raw) {
    if (!raw || typeof raw !== "object") return null;
    const type = raw.type === "income" ? "income" : raw.type === "expense" ? "expense" : null;
    const amountCents = Number.isFinite(raw.amountCents) ? Math.round(raw.amountCents) : null;
    const note = typeof raw.note === "string" ? raw.note.trim().slice(0, 40) : "";
    if (!type || !amountCents || amountCents <= 0) return null;
    return {
      id: typeof raw.id === "string" && raw.id.trim() ? raw.id : generateId(),
      type,
      amountCents,
      note: note || (typeof raw.category === "string" ? raw.category : "Entry"),
      category: typeof raw.category === "string" && raw.category.trim() ? raw.category.trim().slice(0, 30) : "Other",
      method: PAYMENT_METHODS.includes(raw.method) ? raw.method : "UPI / Bank",
      isSample: Boolean(raw.isSample),
    };
  }

  function sanitizeRecurring(raw) {
    if (!raw || typeof raw !== "object") return null;
    const type = raw.type === "income" ? "income" : raw.type === "expense" ? "expense" : null;
    const amountCents = Number.isFinite(raw.amountCents) ? Math.round(raw.amountCents) : null;
    const note = typeof raw.note === "string" ? raw.note.trim().slice(0, 60) : "";
    const frequency = raw.frequency === "weekly" ? "weekly" : "monthly";
    const day = Number.isInteger(raw.day)
      ? Math.max(frequency === "weekly" ? 0 : 1, Math.min(frequency === "weekly" ? 6 : 28, raw.day))
      : frequency === "weekly"
        ? 1
        : 1;
    if (!type || !amountCents || amountCents <= 0 || !note) return null;
    return {
      id: typeof raw.id === "string" && raw.id.trim() ? raw.id : generateId(),
      type,
      amountCents,
      note,
      category: typeof raw.category === "string" && raw.category.trim() ? raw.category.trim().slice(0, 30) : "Other",
      method: PAYMENT_METHODS.includes(raw.method) ? raw.method : "UPI / Bank",
      frequency,
      day,
      lastCycleKey: typeof raw.lastCycleKey === "string" ? raw.lastCycleKey : "",
    };
  }

  function sanitizeGoal(raw) {
    if (!raw || typeof raw !== "object") return null;
    const name = typeof raw.name === "string" ? raw.name.trim().slice(0, 50) : "";
    const targetCents = Number.isFinite(raw.targetCents) ? Math.round(raw.targetCents) : null;
    const savedCents = Number.isFinite(raw.savedCents) ? Math.max(0, Math.round(raw.savedCents)) : 0;
    if (!name || !targetCents || targetCents <= 0) return null;
    return {
      id: typeof raw.id === "string" && raw.id.trim() ? raw.id : generateId(),
      name,
      targetCents,
      savedCents,
      isSample: Boolean(raw.isSample),
    };
  }

  function sanitizeDebt(raw) {
    if (!raw || typeof raw !== "object") return null;
    const direction = raw.direction === "borrowed" ? "borrowed" : raw.direction === "lent" ? "lent" : null;
    const person = typeof raw.person === "string" ? raw.person.trim().slice(0, 50) : "";
    const amountCents = Number.isFinite(raw.amountCents) ? Math.round(raw.amountCents) : null;
    if (!direction || !person || !amountCents || amountCents <= 0) return null;
    const date = typeof raw.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.date) ? raw.date : getTodayStr();
    return {
      id: typeof raw.id === "string" && raw.id.trim() ? raw.id : generateId(),
      direction,
      person,
      amountCents,
      note: typeof raw.note === "string" ? raw.note.trim().slice(0, 60) : "",
      date,
      settled: Boolean(raw.settled),
    };
  }

  function sanitizeCategoryLimits(raw) {
    const out = {};
    if (!raw || typeof raw !== "object") return out;
    for (const [k, v] of Object.entries(raw)) {
      if (typeof k === "string" && k.trim() && Number.isFinite(v) && v > 0) {
        out[k.trim().slice(0, 30)] = Math.round(v);
      }
    }
    return out;
  }

  function sanitizeEntry(raw) {
    if (!raw || typeof raw !== "object") return null;
    const type = raw.type === "income" ? "income" : raw.type === "expense" ? "expense" : null;
    const amountCents = Number.isFinite(raw.amountCents)
      ? Math.round(raw.amountCents)
      : Number.isFinite(raw.amount)
        ? Math.round(raw.amount * 100)
        : null;
    const date = typeof raw.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.date) ? raw.date : null;
    if (!type || !amountCents || amountCents <= 0 || !date) return null;

    return {
      id: typeof raw.id === "string" && raw.id.trim() ? raw.id : generateId(),
      type,
      amountCents,
      note: typeof raw.note === "string" ? raw.note.trim().slice(0, 100) : "",
      category: typeof raw.category === "string" && raw.category.trim() ? raw.category.trim().slice(0, 30) : "Other",
      date,
      method: PAYMENT_METHODS.includes(raw.method) ? raw.method : "Other",
      createdAt: Number.isFinite(raw.createdAt) ? raw.createdAt : Date.now(),
      isSample: Boolean(raw.isSample),
    };
  }

  /* ---------------- IndexedDB Safety Mirror (Offline Durability) ---------------- */
  const IDB_NAME = "daybook_offline_db";
  const IDB_STORE = "snapshots";
  const IDB_KEY = "latest";
  let hadLocalStorage = false;
  let idbSupported = typeof indexedDB !== "undefined";
  let offlineCacheMode = "direct"; // "active" | "installing" | "direct"
  let persistStatus = "Standard";

  function openIdb() {
    return new Promise((resolve, reject) => {
      if (!idbSupported) {
        reject(new Error("IndexedDB unavailable"));
        return;
      }
      try {
        const req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error("IndexedDB open failed"));
      } catch (err) {
        reject(err);
      }
    });
  }

  function writeIdbSnapshot(data) {
    if (!idbSupported) return;
    openIdb()
      .then((db) => {
        try {
          const tx = db.transaction(IDB_STORE, "readwrite");
          tx.objectStore(IDB_STORE).put(JSON.stringify(data), IDB_KEY);
          tx.oncomplete = () => db.close();
          tx.onerror = () => db.close();
        } catch {
          db.close();
        }
      })
      .catch(() => {});
  }

  function readIdbSnapshot() {
    return openIdb().then(
      (db) =>
        new Promise((resolve) => {
          try {
            const tx = db.transaction(IDB_STORE, "readonly");
            const getReq = tx.objectStore(IDB_STORE).get(IDB_KEY);
            getReq.onsuccess = () => {
              db.close();
              resolve(typeof getReq.result === "string" ? getReq.result : null);
            };
            getReq.onerror = () => {
              db.close();
              resolve(null);
            };
          } catch {
            db.close();
            resolve(null);
          }
        })
    );
  }

  function sanitizeActivityItem(raw) {
    if (!raw || typeof raw !== "object") return null;
    const text = typeof raw.text === "string" ? raw.text.trim().slice(0, 140) : "";
    if (!text) return null;
    const kind = raw.kind === "add" || raw.kind === "edit" || raw.kind === "delete" ? raw.kind : "info";
    const entrySnapshot = raw.entrySnapshot ? sanitizeEntry(raw.entrySnapshot) : null;
    return {
      id: typeof raw.id === "string" && raw.id.trim() ? raw.id : generateId(),
      kind,
      text,
      at: Number.isFinite(raw.at) ? raw.at : Date.now(),
      ...(entrySnapshot ? { entrySnapshot } : {}),
    };
  }

  function recordActivity(kind, text, entrySnapshot = null) {
    if (!Array.isArray(state.activityLog)) state.activityLog = [];
    const item = {
      id: generateId(),
      kind,
      text: String(text || "").slice(0, 140),
      at: Date.now(),
    };
    if (entrySnapshot) {
      const cleaned = sanitizeEntry(entrySnapshot);
      if (cleaned) item.entrySnapshot = cleaned;
    }
    state.activityLog.unshift(item);
    if (state.activityLog.length > 200) {
      state.activityLog.length = 200;
    }
  }

  function normalizeStateObject(parsed) {
    if (!parsed || typeof parsed !== "object") return createDefaultState();

    const entries = Array.isArray(parsed.entries)
      ? parsed.entries.map(sanitizeEntry).filter(Boolean)
      : [];
    const templates = Array.isArray(parsed.templates)
      ? parsed.templates.map(sanitizeTemplate).filter(Boolean)
      : buildSampleTemplates();
    const recurring = Array.isArray(parsed.recurring)
      ? parsed.recurring.map(sanitizeRecurring).filter(Boolean)
      : [];
    const categoryLimits = sanitizeCategoryLimits(parsed.categoryLimits);
    const goals = Array.isArray(parsed.goals)
      ? parsed.goals.map(sanitizeGoal).filter(Boolean)
      : [];
    const debts = Array.isArray(parsed.debts)
      ? parsed.debts.map(sanitizeDebt).filter(Boolean)
      : [];
    const activityLog = Array.isArray(parsed.activityLog)
      ? parsed.activityLog.map(sanitizeActivityItem).filter(Boolean).slice(0, 200)
      : [];
    const customExp = Array.isArray(parsed.customCategories?.expense)
      ? parsed.customCategories.expense.filter((c) => typeof c === "string" && c.trim()).slice(0, 20)
      : [];
    const customInc = Array.isArray(parsed.customCategories?.income)
      ? parsed.customCategories.income.filter((c) => typeof c === "string" && c.trim()).slice(0, 20)
      : [];
    const currency =
      parsed.settings && parsed.settings.currency in CURRENCIES ? parsed.settings.currency : "INR";
    const monthlyLimitCents =
      Number.isFinite(parsed.settings?.monthlyLimitCents) && parsed.settings.monthlyLimitCents > 0
        ? Math.round(parsed.settings.monthlyLimitCents)
        : null;
    const openingCashCents = Number.isFinite(parsed.settings?.openingCashCents)
      ? Math.round(parsed.settings.openingCashCents)
      : 0;
    const openingUpiCents = Number.isFinite(parsed.settings?.openingUpiCents)
      ? Math.round(parsed.settings.openingUpiCents)
      : 0;
    const validAccents = ["ink", "blue", "emerald", "slate"];
    const accent = validAccents.includes(parsed.settings?.accent) ? parsed.settings.accent : "ink";
    const lastBackupAt =
      Number.isFinite(parsed.settings?.lastBackupAt) && parsed.settings.lastBackupAt > 0
        ? Math.round(parsed.settings.lastBackupAt)
        : 0;
    const backupReminderSnoozeUntil = Number.isFinite(parsed.settings?.backupReminderSnoozeUntil)
      ? Math.round(parsed.settings.backupReminderSnoozeUntil)
      : 0;

    return {
      entries,
      templates,
      recurring,
      categoryLimits,
      goals,
      debts,
      activityLog,
      customCategories: { expense: customExp, income: customInc },
      settings: {
        currency,
        monthlyLimitCents,
        openingCashCents,
        openingUpiCents,
        accent,
        lastBackupAt,
        backupReminderSnoozeUntil,
        botPeekEnabled: parsed.settings?.botPeekEnabled !== false,
        sampleBannerDismissed: Boolean(parsed.settings?.sampleBannerDismissed),
        hideAmounts: Boolean(parsed.settings?.hideAmounts),
      },
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        hadLocalStorage = false;
        return createDefaultState();
      }
      hadLocalStorage = true;
      return normalizeStateObject(JSON.parse(raw));
    } catch {
      hadLocalStorage = false;
      return createDefaultState();
    }
  }

  let localUpdatedAt = (() => {
    try {
      const n = Number(localStorage.getItem(UPDATED_AT_KEY));
      return Number.isFinite(n) && n > 0 ? n : Date.now();
    } catch {
      return Date.now();
    }
  })();

  function saveState(skipIdb = false, fromCloud = false) {
    if (!fromCloud) {
      localUpdatedAt = Date.now();
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      localStorage.setItem(UPDATED_AT_KEY, String(localUpdatedAt));
    } catch {
      showToast("Could not save to browser storage. Please export a backup.");
    }
    if (!skipIdb) {
      writeIdbSnapshot(state);
    }
    if (!fromCloud && window.DaybookCloud && typeof window.DaybookCloud.schedulePush === "function") {
      window.DaybookCloud.schedulePush(state, localUpdatedAt);
    }
  }

  /* ---------------- App State ---------------- */
  let state = loadState();
  // Wait to mirror to IndexedDB until init checks for an existing IndexedDB recovery copy
  if (hadLocalStorage) {
    saveState();
  }

  const ui = {
    view: "log", // "log" | "summary" | "plans"
    period: toMonthStr(new Date()), // "YYYY-MM" | "all"
    chartMode: "spent", // "spent" | "cashflow"
    quickType: "expense",
    editType: "expense",
    filterType: "all", // "all" | "expense" | "income"
    filterCategory: "all",
    searchQuery: "",
    undoAction: null,
    toastTimer: null,
  };

  /* ---------------- Element References ---------------- */
  const el = {
    brandHome: document.getElementById("brandHome"),
    tabLog: document.getElementById("tabLog"),
    tabSummary: document.getElementById("tabSummary"),
    tabPlans: document.getElementById("tabPlans"),
    viewLog: document.getElementById("viewLog"),
    viewSummary: document.getElementById("viewSummary"),
    viewPlans: document.getElementById("viewPlans"),
    mobileNavPlans: document.getElementById("mobileNavPlans"),
    mobileNavHistory: document.getElementById("mobileNavHistory"),

    periodControl: document.getElementById("periodControl"),
    prevPeriodBtn: document.getElementById("prevPeriodBtn"),
    nextPeriodBtn: document.getElementById("nextPeriodBtn"),
    periodLabelBtn: document.getElementById("periodLabelBtn"),
    periodLabel: document.getElementById("periodLabel"),
    periodPopover: document.getElementById("periodPopover"),
    monthJumpInput: document.getElementById("monthJumpInput"),
    thisMonthBtn: document.getElementById("thisMonthBtn"),
    allTimeBtn: document.getElementById("allTimeBtn"),

    privacyToggleBtn: document.getElementById("privacyToggleBtn"),
    openSettingsBtn: document.getElementById("openSettingsBtn"),
    footerSettingsBtn: document.getElementById("footerSettingsBtn"),
    footerExportBtn: document.getElementById("footerExportBtn"),
    footerHistoryBtn: document.getElementById("footerHistoryBtn"),
    footerPrintBtn: document.getElementById("footerPrintBtn"),
    footerCloudBtn: document.getElementById("footerCloudBtn"),

    historyModal: document.getElementById("historyModal"),
    histTabEntriesBtn: document.getElementById("histTabEntriesBtn"),
    histTabActivityBtn: document.getElementById("histTabActivityBtn"),
    clearActivityLogBtn: document.getElementById("clearActivityLogBtn"),
    histEntriesPanel: document.getElementById("histEntriesPanel"),
    histActivityPanel: document.getElementById("histActivityPanel"),
    histSearchInput: document.getElementById("histSearchInput"),
    histEntriesList: document.getElementById("histEntriesList"),
    histActivityList: document.getElementById("histActivityList"),

    cloudBadge: document.getElementById("cloudBadge"),
    cloudAuthForm: document.getElementById("cloudAuthForm"),
    cloudEmail: document.getElementById("cloudEmail"),
    cloudPassword: document.getElementById("cloudPassword"),
    cloudSignInBtn: document.getElementById("cloudSignInBtn"),
    cloudSignUpBtn: document.getElementById("cloudSignUpBtn"),
    cloudResetBtn: document.getElementById("cloudResetBtn"),
    cloudSignedInBox: document.getElementById("cloudSignedInBox"),
    cloudUserEmail: document.getElementById("cloudUserEmail"),
    cloudSignOutBtn: document.getElementById("cloudSignOutBtn"),
    cloudUploadBtn: document.getElementById("cloudUploadBtn"),
    cloudPullBtn: document.getElementById("cloudPullBtn"),
    cloudStatusText: document.getElementById("cloudStatusText"),

    offlineStatusPill: document.getElementById("offlineStatusPill"),
    offlineStatusText: document.getElementById("offlineStatusText"),
    offlineConnState: document.getElementById("offlineConnState"),
    offlineCacheState: document.getElementById("offlineCacheState"),
    offlinePersistState: document.getElementById("offlinePersistState"),
    refreshCacheBtn: document.getElementById("refreshCacheBtn"),
    installAppBtn: document.getElementById("installAppBtn"),
    installBanner: document.getElementById("installBanner"),
    installBannerBtn: document.getElementById("installBannerBtn"),
    dismissInstallBannerBtn: document.getElementById("dismissInstallBannerBtn"),

    printReportPeriod: document.getElementById("printReportPeriod"),
    printReportDate: document.getElementById("printReportDate"),
    printEntriesBody: document.getElementById("printEntriesBody"),
    summaryReportHeading: document.getElementById("summaryReportHeading"),
    printReportBtn: document.getElementById("printReportBtn"),

    comparisonStrip: document.getElementById("comparisonStrip"),
    recurringBanner: document.getElementById("recurringBanner"),
    templatesBar: document.getElementById("templatesBar"),

    recurringForm: document.getElementById("recurringForm"),
    recType: document.getElementById("recType"),
    recAmount: document.getElementById("recAmount"),
    recNote: document.getElementById("recNote"),
    recCategory: document.getElementById("recCategory"),
    recFrequency: document.getElementById("recFrequency"),
    recDay: document.getElementById("recDay"),
    recError: document.getElementById("recError"),
    recurringList: document.getElementById("recurringList"),

    catLimitForm: document.getElementById("catLimitForm"),
    catLimitCategory: document.getElementById("catLimitCategory"),
    catLimitAmount: document.getElementById("catLimitAmount"),
    catLimitError: document.getElementById("catLimitError"),
    catLimitsList: document.getElementById("catLimitsList"),

    goalForm: document.getElementById("goalForm"),
    goalName: document.getElementById("goalName"),
    goalTarget: document.getElementById("goalTarget"),
    goalInitial: document.getElementById("goalInitial"),
    goalError: document.getElementById("goalError"),
    goalsList: document.getElementById("goalsList"),

    debtTotalsSummary: document.getElementById("debtTotalsSummary"),
    debtForm: document.getElementById("debtForm"),
    debtDirection: document.getElementById("debtDirection"),
    debtPerson: document.getElementById("debtPerson"),
    debtAmount: document.getElementById("debtAmount"),
    debtNote: document.getElementById("debtNote"),
    debtDate: document.getElementById("debtDate"),
    debtError: document.getElementById("debtError"),
    debtsList: document.getElementById("debtsList"),

    sampleBanner: document.getElementById("sampleBanner"),
    clearSamplesBannerBtn: document.getElementById("clearSamplesBannerBtn"),
    dismissSampleBannerBtn: document.getElementById("dismissSampleBannerBtn"),
    backupReminderBanner: document.getElementById("backupReminderBanner"),
    backupReminderText: document.getElementById("backupReminderText"),
    backupReminderSaveBtn: document.getElementById("backupReminderSaveBtn"),
    backupReminderSnoozeBtn: document.getElementById("backupReminderSnoozeBtn"),
    lastBackupStatus: document.getElementById("lastBackupStatus"),
    botPeekToggle: document.getElementById("botPeekToggle"),
    shareSummaryImgBtn: document.getElementById("shareSummaryImgBtn"),
    weekdayTopBadge: document.getElementById("weekdayTopBadge"),
    weekdayChartWrap: document.getElementById("weekdayChartWrap"),
    weekdayChartNote: document.getElementById("weekdayChartNote"),
    balanceGrowthBadge: document.getElementById("balanceGrowthBadge"),
    balanceLineWrap: document.getElementById("balanceLineWrap"),
    balanceLineNote: document.getElementById("balanceLineNote"),

    balanceValue: document.getElementById("balanceValue"),
    balanceMeta: document.getElementById("balanceMeta"),
    receivedValue: document.getElementById("receivedValue"),
    receivedMeta: document.getElementById("receivedMeta"),
    spentValue: document.getElementById("spentValue"),
    spentMeta: document.getElementById("spentMeta"),
    openWalletModalBtn: document.getElementById("openWalletModalBtn"),
    balanceSplitWrap: document.getElementById("balanceSplitWrap"),
    receivedSplitLine: document.getElementById("receivedSplitLine"),
    spentSplitLine: document.getElementById("spentSplitLine"),
    walletModal: document.getElementById("walletModal"),
    walletModalTotal: document.getElementById("walletModalTotal"),
    walletCashNowVal: document.getElementById("walletCashNowVal"),
    walletUpiNowVal: document.getElementById("walletUpiNowVal"),
    walletOtherRow: document.getElementById("walletOtherRow"),
    walletOtherNowVal: document.getElementById("walletOtherNowVal"),
    walletAdjustForm: document.getElementById("walletAdjustForm"),
    walletCashPrefix: document.getElementById("walletCashPrefix"),
    walletUpiPrefix: document.getElementById("walletUpiPrefix"),
    walletCashInput: document.getElementById("walletCashInput"),
    walletUpiInput: document.getElementById("walletUpiInput"),
    walletAdjustError: document.getElementById("walletAdjustError"),
    budgetWrap: document.getElementById("budgetWrap"),
    budgetProgress: document.getElementById("budgetProgress"),
    budgetFill: document.getElementById("budgetFill"),
    budgetCaption: document.getElementById("budgetCaption"),

    quickAddSection: document.getElementById("quickAddSection"),
    quickAddForm: document.getElementById("quickAddForm"),
    typeExpenseBtn: document.getElementById("typeExpenseBtn"),
    typeIncomeBtn: document.getElementById("typeIncomeBtn"),
    quickCurrencyPrefix: document.getElementById("quickCurrencyPrefix"),
    entryAmount: document.getElementById("entryAmount"),
    entryNote: document.getElementById("entryNote"),
    noteSuggestions: document.getElementById("noteSuggestions"),
    entryCategory: document.getElementById("entryCategory"),
    entryDate: document.getElementById("entryDate"),
    setTodayBtn: document.getElementById("setTodayBtn"),
    setYesterdayBtn: document.getElementById("setYesterdayBtn"),
    entryMethod: document.getElementById("entryMethod"),
    quickAddError: document.getElementById("quickAddError"),

    searchInput: document.getElementById("searchInput"),
    filterCategory: document.getElementById("filterCategory"),
    resetFiltersBtn: document.getElementById("resetFiltersBtn"),
    logHeading: document.getElementById("logHeading"),
    logCount: document.getElementById("logCount"),
    entriesContainer: document.getElementById("entriesContainer"),
    miniSplitCard: document.getElementById("miniSplitCard"),
    miniSplitBar: document.getElementById("miniSplitBar"),
    miniSplitLegend: document.getElementById("miniSplitLegend"),
    goToSummaryBtn: document.getElementById("goToSummaryBtn"),
    mobileNavLog: document.getElementById("mobileNavLog"),
    mobileNavAdd: document.getElementById("mobileNavAdd"),
    mobileNavSummary: document.getElementById("mobileNavSummary"),

    factAvgLabel: document.getElementById("factAvgLabel"),
    factAvgValue: document.getElementById("factAvgValue"),
    factTopDayLabel: document.getElementById("factTopDayLabel"),
    factTopDayValue: document.getElementById("factTopDayValue"),
    factTopCategoryValue: document.getElementById("factTopCategoryValue"),
    factSavedRateValue: document.getElementById("factSavedRateValue"),
    cashflowBadge: document.getElementById("cashflowBadge"),
    cashflowBars: document.getElementById("cashflowBars"),
    expenseDonutBody: document.getElementById("expenseDonutBody"),
    incomeDonutBody: document.getElementById("incomeDonutBody"),
    chartTitle: document.getElementById("chartTitle"),
    chartSubtitle: document.getElementById("chartSubtitle"),
    chartModeSpentBtn: document.getElementById("chartModeSpentBtn"),
    chartModeFlowBtn: document.getElementById("chartModeFlowBtn"),
    legendInItem: document.getElementById("legendInItem"),
    chartContainer: document.getElementById("chartContainer"),
    chartTooltip: document.getElementById("chartTooltip"),
    heatmapTitle: document.getElementById("heatmapTitle"),
    heatmapBadge: document.getElementById("heatmapBadge"),
    heatmapGrid: document.getElementById("heatmapGrid"),
    heatmapDetailText: document.getElementById("heatmapDetailText"),
    heatmapViewDayBtn: document.getElementById("heatmapViewDayBtn"),
    paymentSplitCard: document.getElementById("paymentSplitCard"),
    paymentSplitBar: document.getElementById("paymentSplitBar"),
    paymentSplitGrid: document.getElementById("paymentSplitGrid"),
    expenseBreakdownList: document.getElementById("expenseBreakdownList"),
    incomeBreakdownList: document.getElementById("incomeBreakdownList"),
    historyTableBody: document.getElementById("historyTableBody"),

    editModal: document.getElementById("editModal"),
    editEntryForm: document.getElementById("editEntryForm"),
    editEntryId: document.getElementById("editEntryId"),
    editTypeExpenseBtn: document.getElementById("editTypeExpenseBtn"),
    editTypeIncomeBtn: document.getElementById("editTypeIncomeBtn"),
    editCurrencyPrefix: document.getElementById("editCurrencyPrefix"),
    editAmount: document.getElementById("editAmount"),
    editNote: document.getElementById("editNote"),
    editCategory: document.getElementById("editCategory"),
    editDate: document.getElementById("editDate"),
    editMethod: document.getElementById("editMethod"),
    editEntryError: document.getElementById("editEntryError"),
    deleteInModalBtn: document.getElementById("deleteInModalBtn"),

    settingsModal: document.getElementById("settingsModal"),
    currencySelect: document.getElementById("currencySelect"),
    monthlyLimitInput: document.getElementById("monthlyLimitInput"),
    addCategoryForm: document.getElementById("addCategoryForm"),
    newCatType: document.getElementById("newCatType"),
    newCatName: document.getElementById("newCatName"),
    addCategoryError: document.getElementById("addCategoryError"),
    customCatsList: document.getElementById("customCatsList"),
    exportCsvBtn: document.getElementById("exportCsvBtn"),
    importCsvTriggerBtn: document.getElementById("importCsvTriggerBtn"),
    importCsvInput: document.getElementById("importCsvInput"),
    exportJsonBtn: document.getElementById("exportJsonBtn"),
    importJsonTriggerBtn: document.getElementById("importJsonTriggerBtn"),
    importJsonInput: document.getElementById("importJsonInput"),
    settingsStatus: document.getElementById("settingsStatus"),
    clearSamplesSettingsBtn: document.getElementById("clearSamplesSettingsBtn"),
    clearAllBtn: document.getElementById("clearAllBtn"),
    confirmClearAllBox: document.getElementById("confirmClearAllBox"),
    cancelClearAllBtn: document.getElementById("cancelClearAllBtn"),
    confirmClearAllBtn: document.getElementById("confirmClearAllBtn"),

    toast: document.getElementById("toast"),
    toastMessage: document.getElementById("toastMessage"),
    toastUndoBtn: document.getElementById("toastUndoBtn"),
  };

  /* ---------------- Category Helpers ---------------- */
  function getCategories(type) {
    const base = DEFAULT_CATEGORIES[type] || [];
    const custom = state.customCategories[type] || [];
    const merged = [...base];
    for (const c of custom) {
      if (!merged.some((x) => x.toLowerCase() === c.toLowerCase())) {
        merged.push(c);
      }
    }
    return merged;
  }

  function getAllUniqueCategories() {
    const seen = new Set();
    const out = [];
    for (const list of [getCategories("expense"), getCategories("income")]) {
      for (const c of list) {
        const key = c.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          out.push(c);
        }
      }
    }
    // Include any categories present on existing entries (e.g., from restored backup)
    for (const e of state.entries) {
      const key = e.category.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        out.push(e.category);
      }
    }
    return out;
  }

  function populateSelectOptions(selectEl, items, selectedValue) {
    selectEl.textContent = "";
    for (const item of items) {
      const opt = document.createElement("option");
      opt.value = item;
      opt.textContent = item;
      selectEl.appendChild(opt);
    }
    if (selectedValue && items.includes(selectedValue)) {
      selectEl.value = selectedValue;
    } else if (items.length > 0) {
      selectEl.value = items[0];
    }
  }

  function createSvgIcon(pathMarkup, size = 17) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.8");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = pathMarkup;
    return svg;
  }

  function getCategoryIconMarkup(category, type) {
    if (ICON_PATHS[category]) return ICON_PATHS[category];
    if (type === "income") {
      return '<path d="M12 19V5M6 11l6-6 6 6" />';
    }
    return ICON_PATHS.Other;
  }

  /* ---------------- Data Queries ---------------- */
  function getPeriodEntries() {
    if (ui.period === "all") return state.entries;
    return state.entries.filter((e) => e.date.startsWith(ui.period));
  }

  function getFilteredEntries(periodEntries) {
    const q = ui.searchQuery.trim().toLowerCase();
    return periodEntries
      .filter((e) => {
        if (ui.filterType !== "all" && e.type !== ui.filterType) return false;
        if (ui.filterCategory !== "all" && e.category !== ui.filterCategory) return false;
        if (q) {
          const hay = `${e.note} ${e.category} ${e.method} ${e.date}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return (b.createdAt || 0) - (a.createdAt || 0);
      });
  }

  function computeTotals(entries) {
    let incomeCents = 0;
    let expenseCents = 0;
    let incomeCount = 0;
    let expenseCount = 0;
    for (const e of entries) {
      if (e.type === "income") {
        incomeCents += e.amountCents;
        incomeCount += 1;
      } else {
        expenseCents += e.amountCents;
        expenseCount += 1;
      }
    }
    return {
      incomeCents,
      expenseCents,
      balanceCents: incomeCents - expenseCents,
      incomeCount,
      expenseCount,
    };
  }

  function hasSampleEntries() {
    return (
      state.entries.some((e) => e.isSample) ||
      state.templates.some((t) => t.isSample) ||
      state.goals.some((g) => g.isSample)
    );
  }

  /* ---------------- Recurring Cycle Helpers ---------------- */
  const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  function getCurrentCycleKey(rec, now = new Date()) {
    if (rec.frequency === "weekly") {
      // ISO-like Monday-anchored week start string
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const diff = (d.getDay() + 6) % 7;
      d.setDate(d.getDate() - diff);
      return `w_${toDateStr(d)}`;
    }
    return `m_${toMonthStr(now)}`;
  }

  function isRecurringDue(rec, now = new Date()) {
    const cycleKey = getCurrentCycleKey(rec, now);
    if (rec.lastCycleKey === cycleKey) return false;
    if (rec.frequency === "weekly") {
      // Convert Sunday=0..Saturday=6 into Monday=0..Sunday=6 order inside current week
      const todayOrder = (now.getDay() + 6) % 7;
      const dueOrder = (rec.day + 6) % 7;
      return todayOrder >= dueOrder;
    }
    const maxDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    return now.getDate() >= Math.min(rec.day, maxDay);
  }

  function formatRecurringSchedule(rec) {
    if (rec.frequency === "weekly") return `Every ${WEEKDAYS[rec.day] || "Monday"}`;
    const d = rec.day;
    const suffix = d === 1 || d === 21 ? "st" : d === 2 || d === 22 ? "nd" : d === 3 || d === 23 ? "rd" : "th";
    return `Every month on the ${d}${suffix}`;
  }

  /* ---------------- Privacy Mode ---------------- */
  function applyPrivacyMode() {
    const hidden = Boolean(state.settings.hideAmounts);
    if (document.body.classList) {
      document.body.classList.toggle("is-privacy-hidden", hidden);
    }
    el.privacyToggleBtn.setAttribute("aria-pressed", String(hidden));
    el.privacyToggleBtn.setAttribute("aria-label", hidden ? "Show amounts" : "Hide amounts");
    el.privacyToggleBtn.title = hidden ? "Show amounts" : "Hide amounts";
  }

  const ACCENT_HEX = {
    ink: "#111827",
    blue: "#2563eb",
    emerald: "#059669",
    slate: "#334155",
  };

  function getActiveAccentHex() {
    return ACCENT_HEX[state.settings.accent] || ACCENT_HEX.ink;
  }

  function applyAccentTheme() {
    const accent = state.settings.accent in ACCENT_HEX ? state.settings.accent : "ink";
    if (document.documentElement && typeof document.documentElement.setAttribute === "function") {
      document.documentElement.setAttribute("data-accent", accent);
    }
    document.querySelectorAll("[data-accent-pick]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.accentPick === accent);
    });
  }

  function renderBackupReminder() {
    const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
    const now = Date.now();
    const last = Number(state.settings.lastBackupAt) || 0;
    const snoozedUntil = Number(state.settings.backupReminderSnoozeUntil) || 0;
    const hasRealEntry = state.entries.some((e) => !e.isSample);

    if (el.lastBackupStatus) {
      if (last > 0) {
        const daysAgo = Math.max(0, Math.floor((now - last) / (24 * 60 * 60 * 1000)));
        el.lastBackupStatus.textContent =
          daysAgo === 0
            ? "Last backup: today. Your entries stay inside this browser."
            : `Last backup: ${daysAgo} ${daysAgo === 1 ? "day" : "days"} ago. Download a copy anytime for safekeeping.`;
      } else {
        el.lastBackupStatus.textContent = "No backup downloaded yet. Save a copy anytime for Excel or safekeeping.";
      }
    }

    const overdue = last === 0 ? hasRealEntry : now - last >= THIRTY_DAYS_MS;
    const show = hasRealEntry && overdue && now >= snoozedUntil;
    el.backupReminderBanner.hidden = !show;
    if (show) {
      const days = last > 0 ? Math.floor((now - last) / (24 * 60 * 60 * 1000)) : 30;
      el.backupReminderText.textContent =
        last > 0
          ? `It's been ${days} days since your last backup. Download a copy for safekeeping?`
          : "You haven't downloaded a backup yet. Save a copy for safekeeping?";
    }
  }

  /* ---------------- Rendering ---------------- */
  function renderAll() {
    applyAccentTheme();
    applyPrivacyMode();
    renderHeader();
    renderCurrencyPrefixes();
    renderSampleBanner();
    renderBackupReminder();
    renderNoteSuggestions();
    renderFilterCategorySelect();

    const periodEntries = getPeriodEntries();
    renderSummaryCards(periodEntries);
    renderComparisonStrip(periodEntries);

    const isLog = ui.view === "log";
    const isSummary = ui.view === "summary";
    const isPlans = ui.view === "plans";

    el.viewLog.hidden = !isLog;
    el.viewSummary.hidden = !isSummary;
    el.viewPlans.hidden = !isPlans;

    el.tabLog.classList.toggle("is-active", isLog);
    el.tabSummary.classList.toggle("is-active", isSummary);
    el.tabPlans.classList.toggle("is-active", isPlans);
    el.mobileNavLog.classList.toggle("is-active", isLog);
    el.mobileNavSummary.classList.toggle("is-active", isSummary);
    el.mobileNavPlans.classList.toggle("is-active", isPlans);

    const navPairs = [
      [el.tabLog, isLog],
      [el.tabSummary, isSummary],
      [el.tabPlans, isPlans],
      [el.mobileNavLog, isLog],
      [el.mobileNavSummary, isSummary],
      [el.mobileNavPlans, isPlans],
    ];
    for (const [node, active] of navPairs) {
      if (active) node.setAttribute("aria-current", "page");
      else node.removeAttribute("aria-current");
    }

    if (isLog) {
      renderRecurringBanner();
      renderMiniSplit(periodEntries);
      renderTemplatesBar();
      renderDailyLog(periodEntries);
    } else if (isSummary) {
      renderSummaryView(periodEntries);
    } else {
      renderPlansView();
    }
  }

  function renderComparisonStrip(periodEntries) {
    el.comparisonStrip.textContent = "";
    if (ui.period === "all") {
      el.comparisonStrip.hidden = true;
      return;
    }

    const prevMonth = shiftMonth(ui.period, -1);
    const prevEntries = state.entries.filter((e) => e.date.startsWith(prevMonth));
    if (prevEntries.length === 0) {
      el.comparisonStrip.hidden = true;
      return;
    }

    const curTotals = computeTotals(periodEntries);
    const prevTotals = computeTotals(prevEntries);
    const prevName = formatShortMonth(prevMonth).split(" ")[0];
    const diffExp = curTotals.expenseCents - prevTotals.expenseCents;
    const diffInc = curTotals.incomeCents - prevTotals.incomeCents;

    el.comparisonStrip.hidden = false;
    el.comparisonStrip.appendChild(document.createTextNode(`Compared to ${prevName}: `));

    const expSpan = document.createElement("span");
    if (diffExp === 0) {
      expSpan.textContent = "same spending";
    } else if (diffExp < 0) {
      expSpan.className = "cmp-good";
      expSpan.textContent = `spent ${formatMoney(Math.abs(diffExp))} less`;
    } else {
      expSpan.className = "cmp-warn";
      expSpan.textContent = `spent ${formatMoney(diffExp)} more`;
    }
    el.comparisonStrip.appendChild(expSpan);

    if (diffInc !== 0) {
      el.comparisonStrip.appendChild(document.createTextNode(" · "));
      const incSpan = document.createElement("span");
      incSpan.className = diffInc > 0 ? "cmp-good" : "cmp-warn";
      incSpan.textContent =
        diffInc > 0
          ? `received ${formatMoney(diffInc)} more`
          : `received ${formatMoney(Math.abs(diffInc))} less`;
      el.comparisonStrip.appendChild(incSpan);
    }
  }

  function renderRecurringBanner() {
    el.recurringBanner.textContent = "";
    const dueItems = state.recurring.filter((r) => isRecurringDue(r));
    if (dueItems.length === 0) {
      el.recurringBanner.hidden = true;
      return;
    }
    el.recurringBanner.hidden = false;

    for (const rec of dueItems) {
      const box = document.createElement("div");
      box.className = "recurring-due-item";

      const info = document.createElement("div");
      const text = document.createElement("div");
      text.className = "recurring-banner-text";
      text.textContent = `Due: ${rec.note} · ${formatMoney(rec.amountCents)}`;
      const sub = document.createElement("div");
      sub.className = "recurring-banner-sub";
      sub.textContent = `${rec.type === "income" ? "Received" : "Spent"} · ${rec.category} · ${formatRecurringSchedule(rec)}`;
      info.appendChild(text);
      info.appendChild(sub);

      const actions = document.createElement("div");
      actions.className = "recurring-due-actions";

      const skipBtn = document.createElement("button");
      skipBtn.type = "button";
      skipBtn.className = "btn btn-subtle btn-sm";
      skipBtn.textContent = "Skip";
      skipBtn.addEventListener("click", () => {
        rec.lastCycleKey = getCurrentCycleKey(rec);
        saveState();
        renderAll();
        showToast(`Skipped ${rec.note} for now`);
      });

      const logBtn = document.createElement("button");
      logBtn.type = "button";
      logBtn.className = "btn btn-primary btn-sm";
      logBtn.textContent = "Log now";
      logBtn.addEventListener("click", () => logRecurringNow(rec.id));

      actions.appendChild(skipBtn);
      actions.appendChild(logBtn);
      box.appendChild(info);
      box.appendChild(actions);
      el.recurringBanner.appendChild(box);
    }
  }

  function logRecurringNow(recId) {
    const rec = state.recurring.find((r) => r.id === recId);
    if (!rec) return;
    const prevCycle = rec.lastCycleKey;
    const newEntry = {
      id: generateId(),
      type: rec.type,
      amountCents: rec.amountCents,
      note: rec.note,
      category: rec.category,
      date: getTodayStr(),
      method: rec.method || "UPI / Bank",
      createdAt: Date.now(),
      isSample: false,
    };
    state.entries.push(newEntry);
    rec.lastCycleKey = getCurrentCycleKey(rec);
    recordActivity("add", `Logged recurring ${rec.type === "income" ? "+" : "−"}${formatMoney(rec.amountCents)} · ${rec.note}`);
    saveState();
    ui.period = newEntry.date.slice(0, 7);
    renderAll();

    showToast(`Logged ${rec.note} · ${formatMoney(rec.amountCents)}`, () => {
      state.entries = state.entries.filter((e) => e.id !== newEntry.id);
      rec.lastCycleKey = prevCycle;
      saveState();
      renderAll();
      showToast("Recurring log undone");
    });
  }

  function renderTemplatesBar() {
    el.templatesBar.textContent = "";

    const lbl = document.createElement("span");
    lbl.className = "templates-label";
    lbl.textContent = "Quick tap:";
    el.templatesBar.appendChild(lbl);

    for (const tpl of state.templates) {
      const chip = document.createElement("div");
      chip.className = "template-chip";

      const mainBtn = document.createElement("button");
      mainBtn.type = "button";
      mainBtn.className = "template-chip-main";
      mainBtn.title = `Tap to log ${tpl.note} (${formatMoney(tpl.amountCents)}) for today`;
      mainBtn.addEventListener("click", () => {
        const entry = {
          id: generateId(),
          type: tpl.type,
          amountCents: tpl.amountCents,
          note: tpl.note,
          category: tpl.category,
          date: getTodayStr(),
          method: tpl.method || "UPI / Bank",
          createdAt: Date.now(),
          isSample: false,
        };
        state.entries.push(entry);
        saveState();
        const entryMonth = entry.date.slice(0, 7);
        if (ui.period !== "all" && ui.period !== entryMonth) ui.period = entryMonth;
        renderAll();
        showToast(`Logged ${tpl.note} · ${formatMoney(tpl.amountCents)}`, () => {
          state.entries = state.entries.filter((x) => x.id !== entry.id);
          saveState();
          renderAll();
          showToast("Entry removed");
        });
      });

      const nameSpan = document.createElement("span");
      nameSpan.textContent = tpl.note;
      const amtSpan = document.createElement("span");
      amtSpan.className = `template-chip-amt ${tpl.type === "income" ? "is-income" : ""}`;
      amtSpan.textContent = formatMoney(tpl.amountCents);
      mainBtn.appendChild(nameSpan);
      mainBtn.appendChild(amtSpan);

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "template-chip-del";
      delBtn.setAttribute("aria-label", `Remove template ${tpl.note}`);
      delBtn.textContent = "×";
      delBtn.addEventListener("click", () => {
        state.templates = state.templates.filter((t) => t.id !== tpl.id);
        saveState();
        renderTemplatesBar();
        showToast("Template removed");
      });

      chip.appendChild(mainBtn);
      chip.appendChild(delBtn);
      el.templatesBar.appendChild(chip);
    }

    const saveTplBtn = document.createElement("button");
    saveTplBtn.type = "button";
    saveTplBtn.className = "template-save-btn";
    saveTplBtn.id = "saveAsTemplateBtn";
    saveTplBtn.textContent = "+ Save as template";
    saveTplBtn.title = "Save the amount and note you typed below as a 1-tap button";
    saveTplBtn.addEventListener("click", handleSaveAsTemplate);
    el.templatesBar.appendChild(saveTplBtn);
  }

  function handleSaveAsTemplate() {
    el.quickAddError.hidden = true;
    const amountCents = parseAmountToCents(el.entryAmount.value);
    if (!amountCents) {
      el.quickAddError.textContent = "Type an amount first, then tap '+ Save as template'.";
      el.quickAddError.hidden = false;
      el.entryAmount.focus();
      return;
    }
    const tpl = {
      id: generateId(),
      type: ui.quickType,
      amountCents,
      note: (el.entryNote.value.trim() || el.entryCategory.value || "Quick entry").slice(0, 40),
      category: el.entryCategory.value || "Other",
      method: el.entryMethod.value || "UPI / Bank",
      isSample: false,
    };
    state.templates.push(tpl);
    saveState();
    renderTemplatesBar();
    showToast(`Saved quick template "${tpl.note}"`);
  }

  function jumpToCategoryFilter(type, category) {
    ui.view = "log";
    ui.filterType = type;
    ui.filterCategory = category;
    ui.searchQuery = "";
    el.searchInput.value = "";
    syncFilterTypeButtons();
    renderAll();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderMiniSplit(periodEntries) {
    const expenses = periodEntries.filter((e) => e.type === "expense");
    el.miniSplitBar.textContent = "";
    el.miniSplitLegend.textContent = "";

    if (expenses.length === 0) {
      el.miniSplitCard.hidden = true;
      return;
    }

    el.miniSplitCard.hidden = false;
    const totalCents = expenses.reduce((s, e) => s + e.amountCents, 0);
    const byCat = new Map();
    for (const e of expenses) {
      byCat.set(e.category, (byCat.get(e.category) || 0) + e.amountCents);
    }
    const sorted = [...byCat.entries()].sort((a, b) => b[1] - a[1]);

    for (const [cat, cents] of sorted) {
      const pct = totalCents > 0 ? (cents / totalCents) * 100 : 0;
      const color = getCategoryColor(cat, "expense");
      const seg = document.createElement("button");
      seg.type = "button";
      seg.className = "mini-split-seg";
      seg.style.width = `${Math.max(1.5, pct)}%`;
      seg.style.background = color;
      seg.title = `${cat}: ${formatMoney(cents)} (${Math.round(pct)}%)`;
      seg.setAttribute("aria-label", `Filter by ${cat}, ${Math.round(pct)} percent`);
      seg.addEventListener("click", () => jumpToCategoryFilter("expense", cat));
      el.miniSplitBar.appendChild(seg);
    }

    for (const [cat, cents] of sorted.slice(0, 4)) {
      const pct = totalCents > 0 ? Math.round((cents / totalCents) * 100) : 0;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mini-legend-btn";
      btn.addEventListener("click", () => jumpToCategoryFilter("expense", cat));

      const dot = document.createElement("span");
      dot.className = "color-dot";
      dot.style.background = getCategoryColor(cat, "expense");
      const txt = document.createElement("span");
      txt.textContent = `${cat} ${pct}%`;

      btn.appendChild(dot);
      btn.appendChild(txt);
      el.miniSplitLegend.appendChild(btn);
    }
  }

  function renderHeader() {
    el.periodLabel.textContent = formatMonthTitle(ui.period);
    const isAll = ui.period === "all";
    el.prevPeriodBtn.disabled = isAll;
    el.nextPeriodBtn.disabled = isAll;
    if (!isAll) {
      el.monthJumpInput.value = ui.period;
    }
  }

  function renderCurrencyPrefixes() {
    const curCode = state.settings.currency in CURRENCIES ? state.settings.currency : "INR";
    const meta = CURRENCIES[curCode];
    el.quickCurrencyPrefix.textContent = meta.symbol;
    el.editCurrencyPrefix.textContent = meta.symbol;
    el.walletCashPrefix.textContent = meta.symbol;
    el.walletUpiPrefix.textContent = meta.symbol;
    el.entryAmount.classList.toggle("has-wide-prefix", meta.wide);
    el.editAmount.classList.toggle("has-wide-prefix", meta.wide);
    el.walletCashInput.classList.toggle("has-wide-prefix", meta.wide);
    el.walletUpiInput.classList.toggle("has-wide-prefix", meta.wide);
  }

  function renderSampleBanner() {
    const show = hasSampleEntries() && !state.settings.sampleBannerDismissed;
    el.sampleBanner.hidden = !show;
  }

  function renderNoteSuggestions() {
    const counts = new Map();
    for (const e of state.entries) {
      if (e.note) counts.set(e.note, (counts.get(e.note) || 0) + 1);
    }
    const topNotes = [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([note]) => note);

    el.noteSuggestions.textContent = "";
    for (const note of topNotes) {
      const opt = document.createElement("option");
      opt.value = note;
      el.noteSuggestions.appendChild(opt);
    }
  }

  function renderFilterCategorySelect() {
    const prev = ui.filterCategory;
    const allCats = getAllUniqueCategories();
    el.filterCategory.textContent = "";

    const allOpt = document.createElement("option");
    allOpt.value = "all";
    allOpt.textContent = "All categories";
    el.filterCategory.appendChild(allOpt);

    for (const cat of allCats) {
      const opt = document.createElement("option");
      opt.value = cat;
      opt.textContent = cat;
      el.filterCategory.appendChild(opt);
    }

    if (prev !== "all" && allCats.includes(prev)) {
      el.filterCategory.value = prev;
    } else {
      ui.filterCategory = "all";
      el.filterCategory.value = "all";
    }
  }

  function computeMethodSplits(entries) {
    const out = {
      cashIn: 0, cashOut: 0,
      upiIn: 0, upiOut: 0,
      otherIn: 0, otherOut: 0,
    };
    for (const e of entries) {
      if (e.method === "Cash") {
        if (e.type === "income") out.cashIn += e.amountCents;
        else out.cashOut += e.amountCents;
      } else if (e.method === "UPI / Bank") {
        if (e.type === "income") out.upiIn += e.amountCents;
        else out.upiOut += e.amountCents;
      } else {
        if (e.type === "income") out.otherIn += e.amountCents;
        else out.otherOut += e.amountCents;
      }
    }
    return out;
  }

  function computeWalletBalances() {
    const openingCashCents = Number.isFinite(state.settings.openingCashCents)
      ? state.settings.openingCashCents
      : 0;
    const openingUpiCents = Number.isFinite(state.settings.openingUpiCents)
      ? state.settings.openingUpiCents
      : 0;
    const all = computeMethodSplits(state.entries);
    const cashCents = openingCashCents + all.cashIn - all.cashOut;
    const upiCents = openingUpiCents + all.upiIn - all.upiOut;
    const otherCents = all.otherIn - all.otherOut;
    return {
      openingCashCents,
      openingUpiCents,
      all,
      cashCents,
      upiCents,
      otherCents,
      totalCents: cashCents + upiCents + otherCents,
    };
  }

  function jumpToMethodFilter(methodLabel) {
    ui.view = "log";
    ui.filterType = "all";
    ui.filterCategory = "all";
    ui.searchQuery = methodLabel;
    el.searchInput.value = methodLabel;
    syncFilterTypeButtons();
    renderAll();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderSummaryCards(periodEntries) {
    const { incomeCents, expenseCents, balanceCents, incomeCount, expenseCount } =
      computeTotals(periodEntries);
    const periodSplit = computeMethodSplits(periodEntries);
    const wallet = computeWalletBalances();
    const hasOpening = wallet.openingCashCents !== 0 || wallet.openingUpiCents !== 0;

    // Show combined Cash in hand + UPI / Bank (+ Card/Other) so Balance always equals the exact split
    const displayBalance = ui.period === "all" || hasOpening ? wallet.totalCents : balanceCents;
    const displayCash = ui.period === "all" || hasOpening ? wallet.cashCents : periodSplit.cashIn - periodSplit.cashOut;
    const displayUpi = ui.period === "all" || hasOpening ? wallet.upiCents : periodSplit.upiIn - periodSplit.upiOut;
    const displayOther = ui.period === "all" || hasOpening ? wallet.otherCents : periodSplit.otherIn - periodSplit.otherOut;

    el.balanceValue.textContent = formatMoney(displayBalance);
    el.balanceValue.classList.toggle("is-out", displayBalance < 0);
    el.balanceMeta.textContent =
      displayBalance < 0
        ? "Spent more than available"
        : ui.period === "all" || hasOpening
          ? "Total Cash in hand + UPI"
          : "This month · Cash + UPI";

    // Clickable split chips directly under Balance differentiating Cash in hand vs UPI
    el.balanceSplitWrap.textContent = "";
    const chipDefs = [
      { label: "Cash in hand", cents: displayCash, color: "#0d9488", query: "Cash" },
      { label: "UPI / Bank", cents: displayUpi, color: "#111827", query: "UPI / Bank" },
    ];
    if (displayOther !== 0) {
      chipDefs.push({ label: "Card / Other", cents: displayOther, color: "#2563eb", query: "Card" });
    }
    for (const c of chipDefs) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `wallet-chip ${c.cents < 0 ? "is-out" : ""}`;
      btn.title = `Filter entries by ${c.label}`;
      btn.addEventListener("click", () => jumpToMethodFilter(c.query));
      const dot = document.createElement("span");
      dot.className = "color-dot";
      dot.style.background = c.color;
      btn.appendChild(dot);
      btn.appendChild(document.createTextNode(`${c.label}: ${formatMoney(c.cents)}`));
      el.balanceSplitWrap.appendChild(btn);
    }

    el.receivedValue.textContent = formatMoney(incomeCents);
    el.receivedMeta.textContent = `${incomeCount} ${incomeCount === 1 ? "entry" : "entries"}`;
    const recParts = [`Cash ${formatMoney(periodSplit.cashIn)}`, `UPI ${formatMoney(periodSplit.upiIn)}`];
    if (periodSplit.otherIn > 0) recParts.push(`Other ${formatMoney(periodSplit.otherIn)}`);
    el.receivedSplitLine.textContent = recParts.join(" · ");

    el.spentValue.textContent = formatMoney(expenseCents);
    el.spentMeta.textContent = `${expenseCount} ${expenseCount === 1 ? "entry" : "entries"}`;
    const spParts = [`Cash ${formatMoney(periodSplit.cashOut)}`, `UPI ${formatMoney(periodSplit.upiOut)}`];
    if (periodSplit.otherOut > 0) spParts.push(`Other ${formatMoney(periodSplit.otherOut)}`);
    el.spentSplitLine.textContent = spParts.join(" · ");

    // Optional spending limit bar (monthly view only)
    const limit = state.settings.monthlyLimitCents;
    if (limit && limit > 0 && ui.period !== "all") {
      const pct = Math.round((expenseCents / limit) * 100);
      const clamped = Math.min(100, Math.max(0, pct));
      el.budgetWrap.hidden = false;
      el.budgetProgress.setAttribute("aria-valuenow", String(clamped));
      el.budgetFill.style.width = `${clamped}%`;
      el.budgetFill.classList.toggle("is-warning", pct >= 80 && pct < 100);
      el.budgetFill.classList.toggle("is-over", pct >= 100);
      el.budgetCaption.classList.toggle("is-over", pct > 100);
      el.budgetCaption.textContent =
        pct > 100
          ? `${formatMoney(expenseCents - limit)} over ${formatMoney(limit)} limit`
          : `${pct}% of ${formatMoney(limit)} limit used`;
    } else {
      el.budgetWrap.hidden = true;
    }
  }

  function openWalletModal() {
    const w = computeWalletBalances();
    el.walletModalTotal.textContent = formatMoney(w.totalCents);
    el.walletModalTotal.classList.toggle("is-out", w.totalCents < 0);
    el.walletCashNowVal.textContent = formatMoney(w.cashCents);
    el.walletCashNowVal.classList.toggle("is-out", w.cashCents < 0);
    el.walletUpiNowVal.textContent = formatMoney(w.upiCents);
    el.walletUpiNowVal.classList.toggle("is-out", w.upiCents < 0);
    el.walletOtherRow.hidden = w.otherCents === 0;
    el.walletOtherNowVal.textContent = formatMoney(w.otherCents);
    el.walletCashInput.value = w.cashCents >= 0 ? centsToInput(w.cashCents) : "";
    el.walletUpiInput.value = w.upiCents >= 0 ? centsToInput(w.upiCents) : "";
    el.walletAdjustError.hidden = true;
    el.walletModal.hidden = false;
    setTimeout(() => el.walletCashInput.focus(), 40);
  }

  function parseZeroOrPositiveCents(rawInput) {
    const cleaned = String(rawInput || "").replace(/,/g, "").trim();
    if (!cleaned || /^0+(\.0{1,2})?$/.test(cleaned)) return 0;
    return parseAmountToCents(cleaned);
  }

  function handleWalletAdjustSubmit(ev) {
    ev.preventDefault();
    el.walletAdjustError.hidden = true;
    const cashTarget = parseZeroOrPositiveCents(el.walletCashInput.value);
    const upiTarget = parseZeroOrPositiveCents(el.walletUpiInput.value);
    if (cashTarget === null || upiTarget === null) {
      el.walletAdjustError.textContent = "Enter 0 or a valid positive number for Cash and UPI.";
      el.walletAdjustError.hidden = false;
      return;
    }
    const w = computeWalletBalances();
    state.settings.openingCashCents = cashTarget - w.all.cashIn + w.all.cashOut;
    state.settings.openingUpiCents = upiTarget - w.all.upiIn + w.all.upiOut;
    recordActivity(
      "edit",
      `Set balances — Cash in hand ${formatMoney(cashTarget)}, UPI / Bank ${formatMoney(upiTarget)}`
    );
    saveState();
    renderAll();
    closeModal(el.walletModal);
    showToast(`Balances updated · Cash ${formatMoney(cashTarget)}, UPI ${formatMoney(upiTarget)}`);
  }

  /* ---------------- Log History Modal ---------------- */
  let histMode = "entries"; // "entries" | "activity"

  function formatActivityTime(ms) {
    const d = new Date(ms);
    const today = getTodayStr();
    const yesterday = getOffsetDateStr(-1);
    const ds = toDateStr(d);
    const timeStr = new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
    }).format(d);
    if (ds === today) return `Today, ${timeStr}`;
    if (ds === yesterday) return `Yesterday, ${timeStr}`;
    return `${formatShortDay(ds)}, ${timeStr}`;
  }

  function setHistoryMode(mode) {
    histMode = mode;
    const isEntries = mode === "entries";
    el.histTabEntriesBtn.classList.toggle("is-active", isEntries);
    el.histTabActivityBtn.classList.toggle("is-active", !isEntries);
    el.histEntriesPanel.hidden = !isEntries;
    el.histActivityPanel.hidden = isEntries;
    el.clearActivityLogBtn.hidden = isEntries || !Array.isArray(state.activityLog) || state.activityLog.length === 0;
    if (isEntries) renderHistoryEntriesList();
    else renderHistoryActivityList();
  }

  function openHistoryModal() {
    el.histSearchInput.value = "";
    setHistoryMode(histMode);
    el.historyModal.hidden = false;
  }

  function renderHistoryEntriesList() {
    el.histEntriesList.textContent = "";
    const q = el.histSearchInput.value.trim().toLowerCase();
    const items = state.entries
      .filter((e) => {
        if (!q) return true;
        const hay = `${e.date} ${e.note} ${e.category} ${e.method} ${e.type}`.toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return (b.createdAt || 0) - (a.createdAt || 0);
      });

    if (items.length === 0) {
      const empty = document.createElement("div");
      empty.className = "history-empty-box";
      empty.textContent = q ? "No matching logs found." : "No logs yet.";
      el.histEntriesList.appendChild(empty);
      return;
    }

    for (const e of items) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "hist-log-row";
      btn.addEventListener("click", () => {
        closeModal(el.historyModal);
        openEditModal(e.id);
      });

      const left = document.createElement("div");
      left.className = "hist-log-left";
      const title = document.createElement("div");
      title.className = "hist-log-title";
      title.textContent = e.note || e.category;
      const meta = document.createElement("div");
      meta.className = "hist-log-meta";
      meta.textContent = `${e.date} · ${e.category} · ${e.method}`;
      left.appendChild(title);
      left.appendChild(meta);

      const amt = document.createElement("span");
      amt.className = `hist-log-amt ${e.type === "income" ? "is-in" : "is-out"}`;
      amt.textContent =
        e.type === "income"
          ? formatMoney(e.amountCents, { showPlus: true })
          : formatMoney(e.amountCents, { showMinus: true });

      btn.appendChild(left);
      btn.appendChild(amt);
      el.histEntriesList.appendChild(btn);
    }
  }

  function renderHistoryActivityList() {
    el.histActivityList.textContent = "";
    const list = Array.isArray(state.activityLog) ? state.activityLog : [];
    el.clearActivityLogBtn.hidden = histMode !== "activity" || list.length === 0;

    if (list.length === 0) {
      const empty = document.createElement("div");
      empty.className = "history-empty-box";
      empty.textContent = "Changes you make (add, edit, delete) will appear here.";
      el.histActivityList.appendChild(empty);
      return;
    }

    for (const item of list) {
      const row = document.createElement("div");
      row.className = "activity-row";
      const dot = document.createElement("span");
      dot.className = `activity-dot is-${item.kind}`;
      const main = document.createElement("div");
      main.className = "activity-main";
      const txt = document.createElement("div");
      txt.className = "activity-text";
      txt.textContent = item.text;
      const tm = document.createElement("div");
      tm.className = "activity-time";
      tm.textContent = formatActivityTime(item.at);
      main.appendChild(txt);
      main.appendChild(tm);
      row.appendChild(dot);
      row.appendChild(main);

      // Allow restoring deleted entries directly from Activity log
      if (
        item.kind === "delete" &&
        item.entrySnapshot &&
        !state.entries.some((e) => e.id === item.entrySnapshot.id)
      ) {
        const restoreBtn = document.createElement("button");
        restoreBtn.type = "button";
        restoreBtn.className = "btn btn-subtle btn-sm activity-restore-btn";
        restoreBtn.textContent = "Restore";
        restoreBtn.addEventListener("click", () => {
          const snap = sanitizeEntry(item.entrySnapshot);
          if (!snap) return;
          if (!state.entries.some((e) => e.id === snap.id)) {
            state.entries.push(snap);
            recordActivity("add", `Restored ${formatMoney(snap.amountCents)} · ${snap.note || snap.category}`);
            saveState();
            renderAll();
            renderHistoryActivityList();
            showToast("Entry restored");
          }
        });
        row.appendChild(restoreBtn);
      }

      el.histActivityList.appendChild(row);
    }
  }

  function renderDailyLog(periodEntries) {
    const filtered = getFilteredEntries(periodEntries);
    const hasFilters =
      ui.filterType !== "all" || ui.filterCategory !== "all" || ui.searchQuery.trim() !== "";

    el.resetFiltersBtn.hidden = !hasFilters;
    el.logHeading.textContent =
      ui.period === "all" ? "All entries" : `Daily entries · ${formatMonthTitle(ui.period)}`;
    el.logCount.textContent = `${filtered.length} ${filtered.length === 1 ? "entry" : "entries"}`;

    el.entriesContainer.textContent = "";

    if (filtered.length === 0) {
      el.entriesContainer.appendChild(buildEmptyState(hasFilters, periodEntries.length === 0));
      return;
    }

    // Group entries by date (already sorted newest-first)
    const groups = new Map();
    for (const entry of filtered) {
      if (!groups.has(entry.date)) groups.set(entry.date, []);
      groups.get(entry.date).push(entry);
    }

    for (const [dateStr, items] of groups.entries()) {
      const groupEl = document.createElement("section");
      groupEl.className = "day-group";

      const { primary, secondary } = formatDayHeading(dateStr);
      const totals = computeTotals(items);

      const header = document.createElement("div");
      header.className = "day-header";

      const titleWrap = document.createElement("div");
      titleWrap.className = "day-title-wrap";
      const h3 = document.createElement("h3");
      h3.className = "day-title";
      h3.textContent = primary;
      titleWrap.appendChild(h3);
      if (secondary) {
        const sub = document.createElement("span");
        sub.className = "day-subtitle";
        sub.textContent = secondary;
        titleWrap.appendChild(sub);
      }
      header.appendChild(titleWrap);

      const totalsWrap = document.createElement("div");
      totalsWrap.className = "day-totals";
      if (totals.incomeCents > 0) {
        const inSpan = document.createElement("span");
        inSpan.className = "day-total-in";
        inSpan.textContent = formatMoney(totals.incomeCents, { showPlus: true });
        totalsWrap.appendChild(inSpan);
      }
      if (totals.expenseCents > 0) {
        const outSpan = document.createElement("span");
        outSpan.className = "day-total-out";
        outSpan.textContent = formatMoney(totals.expenseCents, { showMinus: true });
        totalsWrap.appendChild(outSpan);
      }
      header.appendChild(totalsWrap);
      groupEl.appendChild(header);

      const list = document.createElement("ul");
      list.className = "day-list";

      for (const entry of items) {
        list.appendChild(buildEntryRow(entry));
      }

      groupEl.appendChild(list);
      el.entriesContainer.appendChild(groupEl);
    }
  }

  function buildEntryRow(entry) {
    const li = document.createElement("li");
    li.className = "entry-row";

    const iconWrap = document.createElement("div");
    iconWrap.className = `entry-icon ${entry.type === "income" ? "is-income" : ""}`;
    iconWrap.appendChild(createSvgIcon(getCategoryIconMarkup(entry.category, entry.type), 17));
    li.appendChild(iconWrap);

    const main = document.createElement("div");
    main.className = "entry-main";
    main.setAttribute("role", "button");
    main.setAttribute("tabindex", "0");
    main.setAttribute("aria-label", `Edit ${entry.note || entry.category}`);
    main.addEventListener("click", () => openEditModal(entry.id));
    main.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        openEditModal(entry.id);
      }
    });

    const title = document.createElement("div");
    title.className = "entry-title";
    title.textContent = entry.note || entry.category;
    main.appendChild(title);

    const meta = document.createElement("div");
    meta.className = "entry-meta";
    const metaParts = [entry.category, entry.method];
    if (entry.isSample) metaParts.push("Sample");
    meta.textContent = metaParts.join(" · ");
    main.appendChild(meta);

    li.appendChild(main);

    const amount = document.createElement("div");
    amount.className = `entry-amount ${entry.type === "income" ? "is-income" : "is-expense"}`;
    amount.textContent =
      entry.type === "income"
        ? formatMoney(entry.amountCents, { showPlus: true })
        : formatMoney(entry.amountCents, { showMinus: true });
    li.appendChild(amount);

    const actions = document.createElement("div");
    actions.className = "entry-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "row-action-btn";
    editBtn.title = "Edit entry";
    editBtn.setAttribute("aria-label", "Edit entry");
    editBtn.appendChild(
      createSvgIcon('<path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4L16.5 3.5z" />', 15)
    );
    editBtn.addEventListener("click", () => openEditModal(entry.id));

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "row-action-btn is-delete";
    delBtn.title = "Delete entry";
    delBtn.setAttribute("aria-label", "Delete entry");
    delBtn.appendChild(
      createSvgIcon('<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6" />', 15)
    );
    delBtn.addEventListener("click", () => deleteEntryWithUndo(entry.id));

    actions.appendChild(editBtn);
    actions.appendChild(delBtn);
    li.appendChild(actions);

    return li;
  }

  function buildEmptyState(hasFilters, isEmptyPeriod) {
    const box = document.createElement("div");
    box.className = "empty-state";

    const icon = document.createElement("div");
    icon.className = "empty-icon";
    icon.appendChild(
      createSvgIcon('<path d="M5 7h14M5 12h10M5 17h6" /><circle cx="18" cy="17" r="2" />', 20)
    );
    box.appendChild(icon);

    const title = document.createElement("h3");
    title.className = "empty-title";
    const desc = document.createElement("p");
    desc.className = "empty-desc";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-subtle btn-sm";

    if (hasFilters) {
      title.textContent = "No entries match your filters";
      desc.textContent = "Try clearing your search or picking a different category.";
      btn.textContent = "Clear filters";
      btn.addEventListener("click", resetFilters);
    } else if (isEmptyPeriod && ui.period !== "all") {
      title.textContent = `No entries in ${formatMonthTitle(ui.period)}`;
      desc.textContent = "Add a new entry above, or jump back to see another month.";
      btn.textContent = "Add an entry";
      btn.addEventListener("click", focusQuickAdd);
    } else {
      title.textContent = "No entries yet";
      desc.textContent = "Use the form above to record what you spent or received today.";
      btn.textContent = "Add your first entry";
      btn.addEventListener("click", focusQuickAdd);
    }

    box.appendChild(title);
    box.appendChild(desc);
    box.appendChild(btn);
    return box;
  }

  /* ---------------- Summary View ---------------- */
  function renderSummaryView(periodEntries) {
    const { incomeCents, expenseCents, balanceCents } = computeTotals(periodEntries);
    const expenses = periodEntries.filter((e) => e.type === "expense");
    const incomes = periodEntries.filter((e) => e.type === "income");

    // Plain-English facts
    const isAll = ui.period === "all";
    if (expenses.length === 0) {
      el.factAvgLabel.textContent = isAll ? "Average spent / month" : "Average spent / day";
      el.factAvgValue.textContent = "—";
      el.factTopDayLabel.textContent = isAll ? "Biggest spending month" : "Biggest spending day";
      el.factTopDayValue.textContent = "—";
      el.factTopCategoryValue.textContent = "—";
    } else if (isAll) {
      const byMonth = new Map();
      for (const e of expenses) {
        const key = e.date.slice(0, 7);
        byMonth.set(key, (byMonth.get(key) || 0) + e.amountCents);
      }
      const avg = Math.round(expenseCents / byMonth.size);
      const top = [...byMonth.entries()].sort((a, b) => b[1] - a[1])[0];
      el.factAvgLabel.textContent = "Average spent / month";
      el.factAvgValue.textContent = formatMoney(avg);
      el.factTopDayLabel.textContent = "Biggest spending month";
      el.factTopDayValue.textContent = `${formatShortMonth(top[0])} (${formatMoney(top[1])})`;
    } else {
      const { year, month } = parseMonthStr(ui.period);
      const now = new Date();
      const isCurrentMonth = year === now.getFullYear() && month === now.getMonth();
      const daysElapsed = isCurrentMonth
        ? now.getDate()
        : new Date(year, month + 1, 0).getDate();
      const avg = Math.round(expenseCents / Math.max(1, daysElapsed));

      const byDay = new Map();
      for (const e of expenses) {
        byDay.set(e.date, (byDay.get(e.date) || 0) + e.amountCents);
      }
      const top = [...byDay.entries()].sort((a, b) => b[1] - a[1])[0];
      el.factAvgLabel.textContent = "Average spent / day";
      el.factAvgValue.textContent = formatMoney(avg);
      el.factTopDayLabel.textContent = "Biggest spending day";
      el.factTopDayValue.textContent = `${formatShortDay(top[0])} (${formatMoney(top[1])})`;
    }

    if (expenses.length > 0) {
      const byCat = new Map();
      for (const e of expenses) {
        byCat.set(e.category, (byCat.get(e.category) || 0) + e.amountCents);
      }
      const topCat = [...byCat.entries()].sort((a, b) => b[1] - a[1])[0];
      el.factTopCategoryValue.textContent = topCat[0];
    }

    if (incomeCents > 0) {
      const savedPct = Math.round((balanceCents / incomeCents) * 100);
      el.factSavedRateValue.textContent =
        savedPct >= 0 ? `${savedPct}% of received` : "Overspent";
    } else {
      el.factSavedRateValue.textContent = "—";
    }

    renderCashflowDiagram(periodEntries);
    renderDonutChart(el.expenseDonutBody, expenses, "expense");
    renderDonutChart(el.incomeDonutBody, incomes, "income");
    renderChart(periodEntries);
    renderWeekdayChart(periodEntries);
    renderBalanceGrowthChart();
    renderNoSpendHeatmap();
    renderPaymentMethodSplit(periodEntries);
    renderBreakdownList(el.expenseBreakdownList, expenses, "expense");
    renderBreakdownList(el.incomeBreakdownList, incomes, "income");
    renderHistoryTable();
  }

  function renderCashflowDiagram(periodEntries) {
    const { incomeCents, expenseCents, balanceCents } = computeTotals(periodEntries);
    el.cashflowBars.textContent = "";

    el.cashflowBadge.classList.remove("is-positive", "is-negative");
    if (incomeCents === 0 && expenseCents === 0) {
      el.cashflowBadge.textContent = "No entries yet";
      const empty = document.createElement("div");
      empty.className = "chart-empty";
      empty.textContent = "Add income or expenses to compare them here.";
      el.cashflowBars.appendChild(empty);
      return;
    }

    if (balanceCents > 0) {
      el.cashflowBadge.textContent = `Saved ${formatMoney(balanceCents)}`;
      el.cashflowBadge.classList.add("is-positive");
    } else if (balanceCents < 0) {
      el.cashflowBadge.textContent = `Over by ${formatMoney(Math.abs(balanceCents))}`;
      el.cashflowBadge.classList.add("is-negative");
    } else {
      el.cashflowBadge.textContent = "Break even";
    }

    const base = Math.max(incomeCents, expenseCents, 100);
    const rows = [
      { label: "Received (money in)", value: incomeCents, dot: "#059669", fillClass: "is-in", valueClass: "is-in" },
      { label: "Spent (money out)", value: expenseCents, dot: "#111827", fillClass: "is-out", valueClass: "is-out" },
      {
        label: balanceCents >= 0 ? "Left over (saved)" : "Overspent gap",
        value: Math.abs(balanceCents),
        dot: balanceCents >= 0 ? "#0d9488" : "#dc2626",
        fillClass: balanceCents >= 0 ? "is-saved" : "is-over",
        valueClass: balanceCents >= 0 ? "is-in" : "is-out",
      },
    ];

    for (const r of rows) {
      const pct = base > 0 ? Math.round((r.value / base) * 100) : 0;
      const rowEl = document.createElement("div");
      rowEl.className = "cf-row";

      const top = document.createElement("div");
      top.className = "cf-row-top";
      const lbl = document.createElement("span");
      lbl.className = "cf-label";
      const dot = document.createElement("span");
      dot.className = "color-dot";
      dot.style.background = r.dot;
      lbl.appendChild(dot);
      lbl.appendChild(document.createTextNode(r.label));

      const val = document.createElement("span");
      val.className = `cf-value ${r.valueClass}`;
      val.textContent = formatMoney(r.value);

      top.appendChild(lbl);
      top.appendChild(val);

      const track = document.createElement("div");
      track.className = "cf-track";
      const fill = document.createElement("div");
      fill.className = `cf-fill ${r.fillClass}`;
      fill.style.width = `${r.value > 0 ? Math.max(2, pct) : 0}%`;
      track.appendChild(fill);

      rowEl.appendChild(top);
      rowEl.appendChild(track);
      el.cashflowBars.appendChild(rowEl);
    }
  }

  function renderDonutChart(container, items, type) {
    container.textContent = "";
    if (items.length === 0) {
      const empty = document.createElement("div");
      empty.className = "chart-empty";
      empty.style.width = "100%";
      empty.textContent =
        type === "expense" ? "No expenses to chart yet." : "No income to chart yet.";
      container.appendChild(empty);
      return;
    }

    const totalCents = items.reduce((sum, e) => sum + e.amountCents, 0);
    const byCat = new Map();
    for (const e of items) {
      byCat.set(e.category, (byCat.get(e.category) || 0) + e.amountCents);
    }
    const sorted = [...byCat.entries()].sort((a, b) => b[1] - a[1]);

    const visual = document.createElement("div");
    visual.className = "donut-visual";

    const svgNS = "http://www.w3.org/2000/svg";
    const size = 180;
    const cx = 90;
    const cy = 90;
    const r = 68;
    const strokeW = 24;
    const circumference = 2 * Math.PI * r;

    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
    svg.setAttribute("class", "donut-svg");
    svg.setAttribute("role", "img");
    svg.setAttribute(
      "aria-label",
      type === "expense" ? "Expense categories donut chart" : "Income categories donut chart"
    );

    // Subtle track ring
    const track = document.createElementNS(svgNS, "circle");
    track.setAttribute("cx", String(cx));
    track.setAttribute("cy", String(cy));
    track.setAttribute("r", String(r));
    track.setAttribute("fill", "none");
    track.setAttribute("stroke", "#f1f3f5");
    track.setAttribute("stroke-width", String(strokeW));
    svg.appendChild(track);

    const center = document.createElement("div");
    center.className = "donut-center";
    const centerLabel = document.createElement("span");
    centerLabel.className = "donut-center-label";
    centerLabel.textContent = type === "expense" ? "Total spent" : "Total received";
    const centerVal = document.createElement("span");
    centerVal.className = "donut-center-value";
    centerVal.textContent = formatMoney(totalCents);
    const centerPct = document.createElement("span");
    centerPct.className = "donut-center-pct";
    centerPct.textContent = `${sorted.length} ${sorted.length === 1 ? "category" : "categories"}`;
    center.appendChild(centerLabel);
    center.appendChild(centerVal);
    center.appendChild(centerPct);

    const segEls = [];
    const legendEls = [];

    const setHighlight = (activeIdx) => {
      if (activeIdx === null || activeIdx === undefined) {
        centerLabel.textContent = type === "expense" ? "Total spent" : "Total received";
        centerVal.textContent = formatMoney(totalCents);
        centerPct.textContent = `${sorted.length} ${sorted.length === 1 ? "category" : "categories"}`;
        segEls.forEach((s) => s.classList.remove("is-dimmed"));
        legendEls.forEach((l) => l.classList.remove("is-active"));
        return;
      }
      const [cat, cents] = sorted[activeIdx];
      const pct = Math.round((cents / totalCents) * 100);
      centerLabel.textContent = cat;
      centerVal.textContent = formatMoney(cents);
      centerPct.textContent = `${pct}% of total`;
      segEls.forEach((s, i) => s.classList.toggle("is-dimmed", i !== activeIdx));
      legendEls.forEach((l, i) => l.classList.toggle("is-active", i === activeIdx));
    };

    const legend = document.createElement("div");
    legend.className = "donut-legend";

    const gapPx = sorted.length > 1 ? 2.5 : 0;
    let offset = 0;

    sorted.forEach(([cat, cents], idx) => {
      const share = cents / totalCents;
      const pct = Math.round(share * 100);
      const rawLen = share * circumference;
      const drawLen = Math.max(2, rawLen - gapPx);
      const color = getCategoryColor(cat, type);

      const seg = document.createElementNS(svgNS, "circle");
      seg.setAttribute("cx", String(cx));
      seg.setAttribute("cy", String(cy));
      seg.setAttribute("r", String(r));
      seg.setAttribute("fill", "none");
      seg.setAttribute("stroke", color);
      seg.setAttribute("stroke-width", String(strokeW));
      seg.setAttribute("stroke-dasharray", `${drawLen} ${circumference}`);
      seg.setAttribute("stroke-dashoffset", String(-offset));
      seg.setAttribute("transform", `rotate(-90 ${cx} ${cy})`);
      seg.setAttribute("class", "donut-segment");
      seg.setAttribute("tabindex", "0");
      seg.setAttribute("aria-label", `${cat}: ${formatMoney(cents)} (${pct}%)`);

      seg.addEventListener("mouseenter", () => setHighlight(idx));
      seg.addEventListener("focus", () => setHighlight(idx));
      seg.addEventListener("mouseleave", () => setHighlight(null));
      seg.addEventListener("blur", () => setHighlight(null));
      seg.addEventListener("click", (ev) => {
        ev.stopPropagation();
        setHighlight(idx);
      });

      svg.appendChild(seg);
      segEls.push(seg);
      offset += rawLen;

      // Legend row (clickable to jump to Daily Log filtered to category)
      const row = document.createElement("button");
      row.type = "button";
      row.className = "donut-legend-row";
      row.addEventListener("mouseenter", () => setHighlight(idx));
      row.addEventListener("focus", () => setHighlight(idx));
      row.addEventListener("mouseleave", () => setHighlight(null));
      row.addEventListener("blur", () => setHighlight(null));
      row.addEventListener("click", () => jumpToCategoryFilter(type, cat));

      const left = document.createElement("span");
      left.className = "donut-legend-left";
      const dot = document.createElement("span");
      dot.className = "color-dot";
      dot.style.background = color;
      const name = document.createElement("span");
      name.className = "donut-legend-name";
      name.textContent = cat;
      left.appendChild(dot);
      left.appendChild(name);

      const right = document.createElement("span");
      right.className = "donut-legend-right";
      right.textContent = formatMoney(cents);
      const pctSpan = document.createElement("span");
      pctSpan.className = "donut-legend-pct";
      pctSpan.textContent = `${pct}%`;
      right.appendChild(pctSpan);

      row.appendChild(left);
      row.appendChild(right);
      legend.appendChild(row);
      legendEls.push(row);
    });

    svg.addEventListener("click", () => setHighlight(null));

    visual.appendChild(svg);
    visual.appendChild(center);
    container.appendChild(visual);
    container.appendChild(legend);
  }

  function renderWeekdayChart(periodEntries) {
    el.weekdayChartWrap.textContent = "";
    const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const fullNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    const totals = Array(7).fill(0);
    const counts = Array(7).fill(0);

    for (const e of periodEntries) {
      if (e.type !== "expense") continue;
      const d = parseLocalDate(e.date);
      const idx = (d.getDay() + 6) % 7; // Mon=0..Sun=6
      totals[idx] += e.amountCents;
      counts[idx] += 1;
    }

    const maxVal = Math.max(...totals, 0);
    if (maxVal === 0) {
      el.weekdayTopBadge.textContent = "—";
      el.weekdayChartNote.textContent = "Add expenses to see your busiest spending day.";
      const empty = document.createElement("div");
      empty.className = "chart-empty";
      empty.textContent = "No expenses in this period.";
      el.weekdayChartWrap.appendChild(empty);
      return;
    }

    const topIdx = totals.indexOf(maxVal);
    const accent = getActiveAccentHex();
    el.weekdayTopBadge.textContent = `Highest: ${labels[topIdx]}`;
    el.weekdayChartNote.textContent = `${fullNames[topIdx]} · Spent ${formatMoney(totals[topIdx])} (${counts[topIdx]} ${counts[topIdx] === 1 ? "entry" : "entries"})`;

    const svgNS = "http://www.w3.org/2000/svg";
    const svgW = 360;
    const svgH = 164;
    const padX = 18;
    const padT = 16;
    const padB = 28;
    const plotW = svgW - padX * 2;
    const plotH = svgH - padT - padB;
    const slotW = plotW / 7;

    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", `0 0 ${svgW} ${svgH}`);
    svg.setAttribute("class", "compact-svg");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Spending by day of week bar chart");

    const baseLine = document.createElementNS(svgNS, "line");
    baseLine.setAttribute("x1", String(padX));
    baseLine.setAttribute("x2", String(svgW - padX));
    baseLine.setAttribute("y1", String(padT + plotH));
    baseLine.setAttribute("y2", String(padT + plotH));
    baseLine.setAttribute("stroke", "#d4d8df");
    baseLine.setAttribute("stroke-width", "1");
    svg.appendChild(baseLine);

    totals.forEach((cents, idx) => {
      const cx = padX + idx * slotW + slotW / 2;
      const bw = Math.min(28, slotW * 0.58);
      const h = cents > 0 ? Math.max(4, (cents / maxVal) * plotH) : 3;
      const rect = document.createElementNS(svgNS, "rect");
      rect.setAttribute("x", String(cx - bw / 2));
      rect.setAttribute("y", String(padT + plotH - h));
      rect.setAttribute("width", String(bw));
      rect.setAttribute("height", String(h));
      rect.setAttribute("rx", "4");
      rect.setAttribute("fill", cents === 0 ? "#eceef2" : idx === topIdx ? accent : "#cbd5e1");
      rect.setAttribute("class", "chart-bar");
      rect.setAttribute("tabindex", "0");

      const updateNote = () => {
        el.weekdayChartNote.textContent = `${fullNames[idx]} · Spent ${formatMoney(cents)} (${counts[idx]} ${counts[idx] === 1 ? "entry" : "entries"})`;
      };
      rect.addEventListener("mouseenter", updateNote);
      rect.addEventListener("focus", updateNote);
      rect.addEventListener("click", updateNote);
      svg.appendChild(rect);

      const lbl = document.createElementNS(svgNS, "text");
      lbl.setAttribute("x", String(cx));
      lbl.setAttribute("y", String(svgH - 8));
      lbl.setAttribute("text-anchor", "middle");
      lbl.setAttribute("fill", idx === topIdx ? "#111827" : "#6b7280");
      lbl.setAttribute("font-size", "10.5");
      lbl.setAttribute("font-weight", idx === topIdx ? "600" : "400");
      lbl.textContent = labels[idx];
      svg.appendChild(lbl);
    });

    el.weekdayChartWrap.appendChild(svg);
  }

  function renderBalanceGrowthChart() {
    el.balanceLineWrap.textContent = "";
    const byMonth = new Map();
    for (const e of state.entries) {
      const m = e.date.slice(0, 7);
      byMonth.set(m, (byMonth.get(m) || 0) + (e.type === "income" ? e.amountCents : -e.amountCents));
    }

    const months = [...byMonth.keys()].sort((a, b) => a.localeCompare(b)).slice(-12);
    if (months.length === 0) {
      el.balanceGrowthBadge.textContent = "—";
      el.balanceLineNote.textContent = "Your balance trend will appear once you add entries.";
      const empty = document.createElement("div");
      empty.className = "chart-empty";
      empty.textContent = "No history yet.";
      el.balanceLineWrap.appendChild(empty);
      return;
    }

    const startOpening =
      (Number.isFinite(state.settings.openingCashCents) ? state.settings.openingCashCents : 0) +
      (Number.isFinite(state.settings.openingUpiCents) ? state.settings.openingUpiCents : 0);

    // Include any earlier months outside the 12-month display window in running baseline
    let running = startOpening;
    const allSorted = [...byMonth.keys()].sort((a, b) => a.localeCompare(b));
    const cutoff = months[0];
    for (const m of allSorted) {
      if (m < cutoff) running += byMonth.get(m);
    }

    const points = months.map((m) => {
      running += byMonth.get(m);
      return { month: m, label: formatShortMonth(m).split(" ")[0], fullLabel: formatShortMonth(m), value: running };
    });

    const latest = points[points.length - 1];
    const first = points[0];
    const delta = latest.value - first.value;
    const accent = getActiveAccentHex();

    el.balanceGrowthBadge.classList.remove("is-positive", "is-negative");
    if (points.length > 1) {
      el.balanceGrowthBadge.textContent = delta >= 0 ? `+ ${formatMoney(delta)}` : formatMoney(delta);
      el.balanceGrowthBadge.classList.add(delta >= 0 ? "is-positive" : "is-negative");
    } else {
      el.balanceGrowthBadge.textContent = formatMoney(latest.value);
    }
    el.balanceLineNote.textContent = `${latest.fullLabel} · Balance ${formatMoney(latest.value)}`;

    const minV = Math.min(0, ...points.map((p) => p.value));
    const maxV = Math.max(100, ...points.map((p) => p.value));
    const span = Math.max(100, maxV - minV);

    const svgNS = "http://www.w3.org/2000/svg";
    const svgW = 360;
    const svgH = 164;
    const padL = 18;
    const padR = 18;
    const padT = 18;
    const padB = 28;
    const plotW = svgW - padL - padR;
    const plotH = svgH - padT - padB;

    const getX = (i) =>
      points.length === 1 ? padL + plotW / 2 : padL + (i / (points.length - 1)) * plotW;
    const getY = (val) => padT + plotH - ((val - minV) / span) * plotH;

    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", `0 0 ${svgW} ${svgH}`);
    svg.setAttribute("class", "compact-svg");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Cumulative balance growth line chart");

    // Zero baseline
    const zeroY = getY(0);
    const zeroLine = document.createElementNS(svgNS, "line");
    zeroLine.setAttribute("x1", String(padL));
    zeroLine.setAttribute("x2", String(svgW - padR));
    zeroLine.setAttribute("y1", String(zeroY));
    zeroLine.setAttribute("y2", String(zeroY));
    zeroLine.setAttribute("stroke", "#d4d8df");
    zeroLine.setAttribute("stroke-dasharray", "3 3");
    zeroLine.setAttribute("stroke-width", "1");
    svg.appendChild(zeroLine);

    if (points.length > 1) {
      const coords = points.map((p, i) => `${getX(i).toFixed(1)},${getY(p.value).toFixed(1)}`);
      const areaPath = `M ${getX(0).toFixed(1)},${zeroY.toFixed(1)} L ${coords.join(" L ")} L ${getX(points.length - 1).toFixed(1)},${zeroY.toFixed(1)} Z`;
      const area = document.createElementNS(svgNS, "path");
      area.setAttribute("d", areaPath);
      area.setAttribute("fill", accent);
      area.setAttribute("opacity", "0.09");
      svg.appendChild(area);

      const poly = document.createElementNS(svgNS, "polyline");
      poly.setAttribute("points", coords.join(" "));
      poly.setAttribute("fill", "none");
      poly.setAttribute("stroke", accent);
      poly.setAttribute("stroke-width", "2.4");
      poly.setAttribute("stroke-linejoin", "round");
      poly.setAttribute("stroke-linecap", "round");
      svg.appendChild(poly);
    }

    points.forEach((p, i) => {
      const x = getX(i);
      const y = getY(p.value);
      const dot = document.createElementNS(svgNS, "circle");
      dot.setAttribute("cx", String(x));
      dot.setAttribute("cy", String(y));
      dot.setAttribute("r", "4.5");
      dot.setAttribute("fill", "#ffffff");
      dot.setAttribute("stroke", accent);
      dot.setAttribute("stroke-width", "2.2");
      dot.setAttribute("class", "chart-bar");
      dot.setAttribute("tabindex", "0");
      const updateNote = () => {
        el.balanceLineNote.textContent = `${p.fullLabel} · Balance ${formatMoney(p.value)}`;
      };
      dot.addEventListener("mouseenter", updateNote);
      dot.addEventListener("focus", updateNote);
      dot.addEventListener("click", updateNote);
      svg.appendChild(dot);

      if (points.length <= 6 || i === 0 || i === points.length - 1 || i % 2 === 0) {
        const lbl = document.createElementNS(svgNS, "text");
        lbl.setAttribute("x", String(x));
        lbl.setAttribute("y", String(svgH - 8));
        lbl.setAttribute("text-anchor", "middle");
        lbl.setAttribute("fill", "#6b7280");
        lbl.setAttribute("font-size", "10.5");
        lbl.textContent = p.label;
        svg.appendChild(lbl);
      }
    });

    el.balanceLineWrap.appendChild(svg);
  }

  /* ---------------- Shareable Summary Image (PNG) ---------------- */
  function drawRoundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(x, y, w, h, r);
      return;
    }
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function shareSummaryImage() {
    if (typeof document.createElement !== "function") return;
    const canvas = document.createElement("canvas");
    if (!canvas || typeof canvas.getContext !== "function") {
      showToast("Summary image export is not supported in this browser");
      return;
    }
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext("2d");
    const accent = getActiveAccentHex();
    const periodEntries = getPeriodEntries();
    const totals = computeTotals(periodEntries);
    const wallet = computeWalletBalances();
    const hasOpening = wallet.openingCashCents !== 0 || wallet.openingUpiCents !== 0;
    const bal = ui.period === "all" || hasOpening ? wallet.totalCents : totals.balanceCents;
    const split = computeMethodSplits(periodEntries);
    const cashNow = ui.period === "all" || hasOpening ? wallet.cashCents : split.cashIn - split.cashOut;
    const upiNow = ui.period === "all" || hasOpening ? wallet.upiCents : split.upiIn - split.upiOut;

    // Pure white canvas
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 1080, 1350);

    // Top accent bar
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 1080, 14);

    // Header
    ctx.fillStyle = "#111827";
    ctx.font = "700 54px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
    ctx.fillText("Daybook", 76, 130);
    ctx.fillStyle = "#6b7280";
    ctx.font = "500 32px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
    ctx.fillText(`Summary · ${formatMonthTitle(ui.period)}`, 76, 178);

    // Balance card
    drawRoundRectPath(ctx, 76, 232, 928, 224, 28);
    ctx.fillStyle = "#f8f9fb";
    ctx.fill();
    ctx.strokeStyle = "#e6e8ec";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#6b7280";
    ctx.font = "500 28px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
    ctx.fillText("Balance", 120, 294);
    ctx.fillStyle = bal < 0 ? "#b91c1c" : "#111827";
    ctx.font = "700 72px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
    ctx.fillText(formatMoney(bal), 120, 376);
    ctx.fillStyle = "#4b5563";
    ctx.font = "500 26px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
    ctx.fillText(`Cash in hand: ${formatMoney(cashNow)}   ·   UPI / Bank: ${formatMoney(upiNow)}`, 120, 424);

    // Received & Spent cards
    const drawHalf = (x, label, value, color) => {
      drawRoundRectPath(ctx, x, 488, 448, 172, 24);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.strokeStyle = "#e6e8ec";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#6b7280";
      ctx.font = "500 26px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
      ctx.fillText(label, x + 36, 546);
      ctx.fillStyle = color;
      ctx.font = "700 50px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
      ctx.fillText(value, x + 36, 616);
    };
    drawHalf(76, "Received", formatMoney(totals.incomeCents), "#047857");
    drawHalf(556, "Spent", formatMoney(totals.expenseCents), "#b91c1c");

    // Top Categories
    ctx.fillStyle = "#111827";
    ctx.font = "700 36px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
    ctx.fillText("Top spending categories", 76, 742);

    const expenses = periodEntries.filter((e) => e.type === "expense");
    const byCat = new Map();
    for (const e of expenses) {
      byCat.set(e.category, (byCat.get(e.category) || 0) + e.amountCents);
    }
    const topCats = [...byCat.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
    const expTotal = totals.expenseCents || 1;

    if (topCats.length === 0) {
      ctx.fillStyle = "#6b7280";
      ctx.font = "400 28px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
      ctx.fillText("No expenses recorded in this period.", 76, 816);
    } else {
      let y = 804;
      for (const [cat, cents] of topCats) {
        const pct = Math.round((cents / expTotal) * 100);
        const col = getCategoryColor(cat, "expense");
        ctx.fillStyle = "#111827";
        ctx.font = "600 30px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
        ctx.fillText(cat, 76, y);
        const amtLabel = `${formatMoney(cents)} (${pct}%)`;
        ctx.textAlign = "right";
        ctx.fillStyle = "#4b5563";
        ctx.fillText(amtLabel, 1004, y);
        ctx.textAlign = "left";

        drawRoundRectPath(ctx, 76, y + 18, 928, 22, 11);
        ctx.fillStyle = "#f1f3f5";
        ctx.fill();
        drawRoundRectPath(ctx, 76, y + 18, Math.max(22, Math.round((928 * pct) / 100)), 22, 11);
        ctx.fillStyle = col;
        ctx.fill();
        y += 90;
      }
    }

    // Footer watermark
    ctx.strokeStyle = "#e6e8ec";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(76, 1246);
    ctx.lineTo(1004, 1246);
    ctx.stroke();
    ctx.fillStyle = "#9ca3af";
    ctx.font = "500 24px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
    ctx.fillText(`Daybook · Generated ${getTodayStr()}`, 76, 1296);

    const filename = `daybook-summary-${ui.period === "all" ? getTodayStr() : ui.period}.png`;
    if (typeof canvas.toBlob === "function") {
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        try {
          if (typeof File !== "undefined" && navigator.canShare && navigator.share) {
            const file = new File([blob], filename, { type: "image/png" });
            if (navigator.canShare({ files: [file] })) {
              await navigator.share({ title: `Daybook Summary · ${formatMonthTitle(ui.period)}`, files: [file] });
              return;
            }
          }
        } catch {
          // User cancelled share or unsupported — fall back silently to download
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast("Summary image saved");
      }, "image/png");
    }
  }

  let selectedHeatmapDate = "";

  function renderNoSpendHeatmap() {
    el.heatmapGrid.textContent = "";
    const targetMonth = ui.period === "all" ? toMonthStr(new Date()) : ui.period;
    const { year, month } = parseMonthStr(targetMonth);
    const totalDays = new Date(year, month + 1, 0).getDate();
    const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7; // Mon=0..Sun=6
    const todayStr = getTodayStr();

    el.heatmapTitle.textContent =
      ui.period === "all"
        ? `No-spend calendar · ${formatMonthTitle(targetMonth)}`
        : "No-spend calendar";

    const spentByDay = new Map();
    const incByDay = new Map();
    for (const e of state.entries) {
      if (!e.date.startsWith(targetMonth)) continue;
      if (e.type === "expense") {
        spentByDay.set(e.date, (spentByDay.get(e.date) || 0) + e.amountCents);
      } else {
        incByDay.set(e.date, (incByDay.get(e.date) || 0) + e.amountCents);
      }
    }

    const spentValues = [...spentByDay.values()].filter((v) => v > 0);
    const maxSpent = spentValues.length ? Math.max(...spentValues) : 0;

    let noSpendCount = 0;
    let countedDays = 0;

    // Leading blank spacer cells before day 1
    for (let i = 0; i < firstWeekday; i += 1) {
      const blank = document.createElement("div");
      blank.className = "hm-cell is-empty";
      blank.setAttribute("aria-hidden", "true");
      el.heatmapGrid.appendChild(blank);
    }

    const cellBtns = [];
    const showDetail = (ds) => {
      selectedHeatmapDate = ds;
      const spent = spentByDay.get(ds) || 0;
      const inc = incByDay.get(ds) || 0;
      const isFuture = ds > todayStr;
      el.heatmapDetailText.className = isFuture ? "" : "heatmap-detail-text";
      if (isFuture) {
        el.heatmapDetailText.textContent = `${formatShortDay(ds)} · Upcoming`;
        el.heatmapViewDayBtn.hidden = true;
      } else {
        const parts = [formatShortDay(ds)];
        if (spent === 0) parts.push("No spend");
        else parts.push(`Spent ${formatMoney(spent)}`);
        if (inc > 0) parts.push(`Received ${formatMoney(inc)}`);
        el.heatmapDetailText.textContent = parts.join(" · ");
        el.heatmapViewDayBtn.hidden = false;
      }
      cellBtns.forEach((b) => b.classList.toggle("is-selected", b.dataset.date === ds));
    };

    for (let d = 1; d <= totalDays; d += 1) {
      const ds = toDateStr(new Date(year, month, d));
      const spent = spentByDay.get(ds) || 0;
      const isFuture = ds > todayStr;
      const isToday = ds === todayStr;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.date = ds;
      btn.className = "hm-cell";
      btn.textContent = String(d);

      if (isFuture) {
        btn.classList.add("is-future");
        btn.setAttribute("aria-label", `${formatShortDay(ds)}: upcoming`);
      } else {
        countedDays += 1;
        if (spent === 0) {
          noSpendCount += 1;
          btn.classList.add("is-nospend");
          btn.setAttribute("aria-label", `${formatShortDay(ds)}: no spend`);
        } else {
          const ratio = maxSpent > 0 ? spent / maxSpent : 0;
          if (ratio >= 0.65) btn.classList.add("is-lvl3");
          else if (ratio >= 0.3) btn.classList.add("is-lvl2");
          else btn.classList.add("is-lvl1");
          btn.setAttribute("aria-label", `${formatShortDay(ds)}: spent ${formatMoney(spent)}`);
        }
      }

      if (isToday) btn.classList.add("is-today");
      btn.addEventListener("mouseenter", () => showDetail(ds));
      btn.addEventListener("focus", () => showDetail(ds));
      btn.addEventListener("click", () => showDetail(ds));

      cellBtns.push(btn);
      el.heatmapGrid.appendChild(btn);
    }

    el.heatmapBadge.textContent =
      countedDays === 0
        ? "Upcoming month"
        : `${noSpendCount} no-spend ${noSpendCount === 1 ? "day" : "days"}`;

    // Reset default detail prompt or keep selected date if in this month
    if (selectedHeatmapDate && selectedHeatmapDate.startsWith(targetMonth)) {
      showDetail(selectedHeatmapDate);
    } else if (targetMonth === toMonthStr(new Date())) {
      showDetail(todayStr);
    } else {
      selectedHeatmapDate = "";
      el.heatmapDetailText.className = "";
      el.heatmapDetailText.textContent = "Tap a day to inspect spending";
      el.heatmapViewDayBtn.hidden = true;
    }
  }

  function renderPaymentMethodSplit(periodEntries) {
    const expenses = periodEntries.filter((e) => e.type === "expense");
    el.paymentSplitBar.textContent = "";
    el.paymentSplitGrid.textContent = "";

    if (expenses.length === 0) {
      el.paymentSplitCard.hidden = true;
      return;
    }

    el.paymentSplitCard.hidden = false;
    const totalCents = expenses.reduce((s, e) => s + e.amountCents, 0);
    const byMethod = new Map();
    for (const e of expenses) {
      const m = e.method || "Other";
      if (!byMethod.has(m)) byMethod.set(m, { cents: 0, count: 0 });
      const slot = byMethod.get(m);
      slot.cents += e.amountCents;
      slot.count += 1;
    }

    const sorted = [...byMethod.entries()].sort((a, b) => b[1].cents - a[1].cents);

    for (const [method, data] of sorted) {
      const pct = totalCents > 0 ? (data.cents / totalCents) * 100 : 0;
      const pctRound = Math.round(pct);
      const color = METHOD_COLOR_MAP[method] || "#64748b";

      const seg = document.createElement("button");
      seg.type = "button";
      seg.className = "method-split-seg";
      seg.style.width = `${Math.max(2, pct)}%`;
      seg.style.background = color;
      seg.title = `${method}: ${formatMoney(data.cents)} (${pctRound}%)`;
      seg.setAttribute("aria-label", `${method}, ${pctRound} percent`);
      seg.addEventListener("click", () => {
        ui.view = "log";
        ui.filterType = "expense";
        ui.filterCategory = "all";
        ui.searchQuery = method;
        el.searchInput.value = method;
        syncFilterTypeButtons();
        renderAll();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
      el.paymentSplitBar.appendChild(seg);

      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "method-tile";
      tile.addEventListener("click", () => {
        ui.view = "log";
        ui.filterType = "expense";
        ui.filterCategory = "all";
        ui.searchQuery = method;
        el.searchInput.value = method;
        syncFilterTypeButtons();
        renderAll();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });

      const top = document.createElement("div");
      top.className = "method-tile-top";
      const name = document.createElement("span");
      name.className = "method-tile-name";
      const dot = document.createElement("span");
      dot.className = "color-dot";
      dot.style.background = color;
      name.appendChild(dot);
      name.appendChild(document.createTextNode(method));

      const pctSpan = document.createElement("span");
      pctSpan.className = "method-tile-pct";
      pctSpan.textContent = `${pctRound}%`;
      top.appendChild(name);
      top.appendChild(pctSpan);

      const val = document.createElement("div");
      val.className = "method-tile-value";
      val.textContent = formatMoney(data.cents);

      const count = document.createElement("div");
      count.className = "method-tile-count";
      count.textContent = `${data.count} ${data.count === 1 ? "entry" : "entries"}`;

      tile.appendChild(top);
      tile.appendChild(val);
      tile.appendChild(count);
      el.paymentSplitGrid.appendChild(tile);
    }
  }

  function renderChart(periodEntries) {
    el.chartContainer.textContent = "";
    el.chartTooltip.hidden = true;

    const isAll = ui.period === "all";
    const showBoth = isAll || ui.chartMode === "cashflow";

    el.chartModeSpentBtn.classList.toggle("is-active", !isAll && ui.chartMode === "spent");
    el.chartModeFlowBtn.classList.toggle("is-active", showBoth);
    el.chartModeSpentBtn.disabled = isAll;

    el.chartTitle.textContent = isAll
      ? "Monthly received vs spent"
      : showBoth
        ? "Daily received vs spent"
        : "Daily spending";
    el.chartSubtitle.textContent = "Hover or tap any bar to see exact amounts.";
    el.legendInItem.hidden = !showBoth;

    if (periodEntries.length === 0) {
      const empty = document.createElement("div");
      empty.className = "chart-empty";
      empty.textContent = "Add a few entries to see your chart here.";
      el.chartContainer.appendChild(empty);
      return;
    }

    const svgW = 760;
    const svgH = 224;
    const padL = 58;
    const padR = 16;
    const padT = 16;
    const padB = 34;
    const plotW = svgW - padL - padR;
    const plotH = svgH - padT - padB;

    let bars = [];
    if (isAll) {
      const map = new Map();
      for (const e of periodEntries) {
        const m = e.date.slice(0, 7);
        if (!map.has(m)) map.set(m, { label: formatShortMonth(m), fullLabel: formatShortMonth(m), expense: 0, income: 0 });
        const slot = map.get(m);
        if (e.type === "income") slot.income += e.amountCents;
        else slot.expense += e.amountCents;
      }
      bars = [...map.entries()]
        .sort((a, b) => a[0].localeCompare(b[0]))
        .slice(-12)
        .map(([key, val]) => ({ key, ...val }));
    } else {
      const { year, month } = parseMonthStr(ui.period);
      const totalDays = new Date(year, month + 1, 0).getDate();
      const map = new Map();
      for (let d = 1; d <= totalDays; d += 1) {
        const ds = toDateStr(new Date(year, month, d));
        map.set(ds, { label: String(d), fullLabel: formatShortDay(ds), expense: 0, income: 0 });
      }
      for (const e of periodEntries) {
        if (map.has(e.date)) {
          const slot = map.get(e.date);
          if (e.type === "income") slot.income += e.amountCents;
          else slot.expense += e.amountCents;
        }
      }
      bars = [...map.entries()].map(([key, val]) => ({ key, ...val }));
    }

    const maxVal = Math.max(
      100,
      ...bars.map((b) => (showBoth ? Math.max(b.expense, b.income) : b.expense))
    );

    const niceMax = Math.ceil(maxVal / 100 / 10) * 10 * 100 || 1000;

    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", `0 0 ${svgW} ${svgH}`);
    svg.setAttribute("class", "chart-svg");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", showBoth ? "Received and spent bar chart" : "Daily spending bar chart");

    for (const t of [0, 0.5, 1]) {
      const y = padT + plotH * (1 - t);
      const line = document.createElementNS(svgNS, "line");
      line.setAttribute("x1", String(padL));
      line.setAttribute("x2", String(svgW - padR));
      line.setAttribute("y1", String(y));
      line.setAttribute("y2", String(y));
      line.setAttribute("stroke", t === 0 ? "#d4d8df" : "#f0f2f5");
      line.setAttribute("stroke-width", "1");
      svg.appendChild(line);

      const label = document.createElementNS(svgNS, "text");
      label.setAttribute("x", String(padL - 8));
      label.setAttribute("y", String(y + 4));
      label.setAttribute("text-anchor", "end");
      label.setAttribute("fill", "#9ca3af");
      label.setAttribute("font-size", "10.5");
      label.textContent = formatCompactTick(Math.round(niceMax * t));
      svg.appendChild(label);
    }

    const slotW = plotW / bars.length;

    const showTip = (targetRect, text) => {
      const cardRect = el.chartContainer.closest(".chart-card").getBoundingClientRect();
      el.chartTooltip.textContent = text;
      el.chartTooltip.hidden = false;
      const left = targetRect.left - cardRect.left + targetRect.width / 2;
      const top = targetRect.top - cardRect.top - 8;
      el.chartTooltip.style.left = `${Math.min(cardRect.width - 78, Math.max(78, left))}px`;
      el.chartTooltip.style.top = `${Math.max(40, top)}px`;
    };

    const hideTip = () => {
      el.chartTooltip.hidden = true;
    };

    const wireBar = (rect, msg) => {
      rect.addEventListener("mouseenter", () => showTip(rect.getBoundingClientRect(), msg));
      rect.addEventListener("focus", () => showTip(rect.getBoundingClientRect(), msg));
      rect.addEventListener("click", (ev) => {
        ev.stopPropagation();
        showTip(rect.getBoundingClientRect(), msg);
      });
      rect.addEventListener("mouseleave", hideTip);
      rect.addEventListener("blur", hideTip);
    };

    bars.forEach((b, idx) => {
      const cx = padL + idx * slotW + slotW / 2;

      if (showBoth) {
        const pairW = isAll ? Math.min(28, slotW * 0.68) : Math.min(18, slotW * 0.78);
        const bw = Math.max(3, pairW / 2 - 1);
        const inH = b.income > 0 ? Math.max(3, (b.income / niceMax) * plotH) : 0;
        const outH = b.expense > 0 ? Math.max(3, (b.expense / niceMax) * plotH) : 0;

        if (inH > 0) {
          const r = document.createElementNS(svgNS, "rect");
          r.setAttribute("x", String(cx - bw - 1));
          r.setAttribute("y", String(padT + plotH - inH));
          r.setAttribute("width", String(bw));
          r.setAttribute("height", String(inH));
          r.setAttribute("rx", "2.5");
          r.setAttribute("fill", "#059669");
          r.setAttribute("class", "chart-bar");
          r.setAttribute("tabindex", "0");
          wireBar(r, `${b.fullLabel} · Received ${formatMoney(b.income)}`);
          svg.appendChild(r);
        }
        if (outH > 0) {
          const r = document.createElementNS(svgNS, "rect");
          r.setAttribute("x", String(cx + 1));
          r.setAttribute("y", String(padT + plotH - outH));
          r.setAttribute("width", String(bw));
          r.setAttribute("height", String(outH));
          r.setAttribute("rx", "2.5");
          r.setAttribute("fill", "#111827");
          r.setAttribute("class", "chart-bar");
          r.setAttribute("tabindex", "0");
          wireBar(r, `${b.fullLabel} · Spent ${formatMoney(b.expense)}`);
          svg.appendChild(r);
        }
        if (!isAll && inH === 0 && outH === 0) {
          const r = document.createElementNS(svgNS, "rect");
          r.setAttribute("x", String(cx - 2));
          r.setAttribute("y", String(padT + plotH - 2));
          r.setAttribute("width", "4");
          r.setAttribute("height", "2");
          r.setAttribute("rx", "1");
          r.setAttribute("fill", "#eceef2");
          svg.appendChild(r);
        }
      } else {
        const bw = Math.max(5, Math.min(18, slotW * 0.62));
        const h = b.expense > 0 ? Math.max(3, (b.expense / niceMax) * plotH) : 2;
        const r = document.createElementNS(svgNS, "rect");
        r.setAttribute("x", String(cx - bw / 2));
        r.setAttribute("y", String(padT + plotH - h));
        r.setAttribute("width", String(bw));
        r.setAttribute("height", String(h));
        r.setAttribute("rx", "3");
        r.setAttribute("fill", b.expense > 0 ? "#111827" : "#eceef2");
        r.setAttribute("class", "chart-bar");
        r.setAttribute("tabindex", "0");
        wireBar(r, `${b.fullLabel} · Spent ${formatMoney(b.expense)}`);
        svg.appendChild(r);
      }

      if (isAll) {
        const xLbl = document.createElementNS(svgNS, "text");
        xLbl.setAttribute("x", String(cx));
        xLbl.setAttribute("y", String(svgH - 12));
        xLbl.setAttribute("text-anchor", "middle");
        xLbl.setAttribute("fill", "#6b7280");
        xLbl.setAttribute("font-size", "10.5");
        xLbl.textContent = b.label.split(" ")[0];
        svg.appendChild(xLbl);
      } else {
        const dayNum = idx + 1;
        if (dayNum === 1 || dayNum % 5 === 0 || dayNum === bars.length) {
          const xLbl = document.createElementNS(svgNS, "text");
          xLbl.setAttribute("x", String(cx));
          xLbl.setAttribute("y", String(svgH - 12));
          xLbl.setAttribute("text-anchor", "middle");
          xLbl.setAttribute("fill", "#6b7280");
          xLbl.setAttribute("font-size", "10.5");
          xLbl.textContent = String(dayNum);
          svg.appendChild(xLbl);
        }
      }
    });

    svg.addEventListener("click", hideTip);
    el.chartContainer.appendChild(svg);
  }

  function formatCompactTick(cents) {
    const val = cents / 100;
    const cur = state.settings.currency in CURRENCIES ? state.settings.currency : "INR";
    const sym = CURRENCIES[cur].wide ? "" : CURRENCIES[cur].symbol;
    if (val >= 1000000) return `${sym}${(val / 1000000).toFixed(1)}M`;
    if (val >= 1000) return `${sym}${Math.round(val / 1000)}k`;
    return `${sym}${Math.round(val)}`;
  }

  function renderBreakdownList(container, items, type) {
    container.textContent = "";
    if (items.length === 0) {
      const empty = document.createElement("p");
      empty.className = "breakdown-empty";
      empty.textContent =
        type === "expense" ? "No expenses in this period." : "No income recorded in this period.";
      container.appendChild(empty);
      return;
    }

    const totalCents = items.reduce((sum, e) => sum + e.amountCents, 0);
    const byCat = new Map();
    for (const e of items) {
      byCat.set(e.category, (byCat.get(e.category) || 0) + e.amountCents);
    }

    const sorted = [...byCat.entries()].sort((a, b) => b[1] - a[1]);

    for (const [category, cents] of sorted) {
      const pct = totalCents > 0 ? Math.round((cents / totalCents) * 100) : 0;
      const color = getCategoryColor(category, type);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "breakdown-row";
      btn.addEventListener("click", () => jumpToCategoryFilter(type, category));

      const top = document.createElement("div");
      top.className = "breakdown-top";

      const nameWrap = document.createElement("span");
      nameWrap.className = "breakdown-name-wrap";
      const dot = document.createElement("span");
      dot.className = "color-dot";
      dot.style.background = color;
      const name = document.createElement("span");
      name.className = "breakdown-name";
      name.textContent = category;
      nameWrap.appendChild(dot);
      nameWrap.appendChild(name);

      const amtWrap = document.createElement("span");
      amtWrap.className = "breakdown-amount";
      amtWrap.textContent = formatMoney(cents);
      const pctSpan = document.createElement("span");
      pctSpan.className = "breakdown-pct";
      pctSpan.textContent = `${pct}%`;
      amtWrap.appendChild(pctSpan);

      top.appendChild(nameWrap);
      top.appendChild(amtWrap);

      const track = document.createElement("div");
      track.className = "breakdown-track";
      const fill = document.createElement("div");
      fill.className = "breakdown-fill";
      fill.style.background = color;
      fill.style.width = `${Math.max(2, pct)}%`;
      track.appendChild(fill);

      btn.appendChild(top);
      btn.appendChild(track);

      // Show optional category monthly limit note right inside expense breakdown
      if (type === "expense" && ui.period !== "all" && state.categoryLimits[category]) {
        const cap = state.categoryLimits[category];
        const note = document.createElement("div");
        const isOver = cents > cap;
        note.className = `breakdown-limit-note ${isOver ? "is-over" : ""}`;
        note.textContent = isOver
          ? `${formatMoney(cents - cap)} over ${formatMoney(cap)} monthly limit`
          : `${Math.round((cents / cap) * 100)}% of ${formatMoney(cap)} limit`;
        btn.appendChild(note);
      }

      container.appendChild(btn);
    }
  }

  /* ---------------- Printable Report ---------------- */
  function prepareAndPrintReport() {
    if (ui.view !== "summary") {
      ui.view = "summary";
      renderAll();
    }
    const periodEntries = getPeriodEntries().slice().sort((a, b) => b.date.localeCompare(a.date));
    el.printReportPeriod.textContent = formatMonthTitle(ui.period);
    el.printReportDate.textContent = `Printed ${formatDayHeading(getTodayStr()).secondary || getTodayStr()}`;
    el.summaryReportHeading.textContent =
      ui.period === "all" ? "All-time overview" : `${formatMonthTitle(ui.period)} overview`;

    el.printEntriesBody.textContent = "";
    if (periodEntries.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 5;
      td.className = "history-empty";
      td.textContent = "No entries in this period.";
      tr.appendChild(td);
      el.printEntriesBody.appendChild(tr);
    } else {
      for (const e of periodEntries) {
        const tr = document.createElement("tr");
        const c1 = document.createElement("td");
        c1.textContent = e.date;
        const c2 = document.createElement("td");
        c2.textContent = e.note || e.category;
        const c3 = document.createElement("td");
        c3.textContent = e.category;
        const c4 = document.createElement("td");
        c4.textContent = e.method;
        const c5 = document.createElement("td");
        c5.className = `num ${e.type === "income" ? "history-in" : "history-out"}`;
        c5.textContent =
          e.type === "income"
            ? formatMoney(e.amountCents, { showPlus: true })
            : formatMoney(e.amountCents, { showMinus: true });
        tr.appendChild(c1);
        tr.appendChild(c2);
        tr.appendChild(c3);
        tr.appendChild(c4);
        tr.appendChild(c5);
        el.printEntriesBody.appendChild(tr);
      }
    }

    if (typeof window.print === "function") {
      window.print();
    }
  }

  /* ---------------- Plans View ---------------- */
  function populateRecDayOptions() {
    const isWeekly = el.recFrequency.value === "weekly";
    el.recDay.textContent = "";
    if (isWeekly) {
      WEEKDAYS.forEach((dayName, idx) => {
        const opt = document.createElement("option");
        opt.value = String(idx);
        opt.textContent = dayName;
        el.recDay.appendChild(opt);
      });
      el.recDay.value = "1";
    } else {
      for (let d = 1; d <= 28; d += 1) {
        const opt = document.createElement("option");
        opt.value = String(d);
        opt.textContent = `Day ${d}`;
        el.recDay.appendChild(opt);
      }
      el.recDay.value = "1";
    }
  }

  function renderPlansView() {
    populateSelectOptions(el.recCategory, getCategories(el.recType.value), el.recCategory.value);
    populateSelectOptions(el.catLimitCategory, getCategories("expense"), el.catLimitCategory.value);
    if (!el.debtDate.value) el.debtDate.value = getTodayStr();

    renderRecurringList();
    renderCategoryLimitsList();
    renderGoalsList();
    renderDebtsList();
  }

  function renderRecurringList() {
    el.recurringList.textContent = "";
    if (state.recurring.length === 0) {
      const empty = document.createElement("p");
      empty.className = "plan-empty";
      empty.textContent = "No recurring bills or salary added yet.";
      el.recurringList.appendChild(empty);
      return;
    }

    for (const rec of state.recurring) {
      const due = isRecurringDue(rec);
      const row = document.createElement("div");
      row.className = "plan-row";

      const main = document.createElement("div");
      main.className = "plan-main";
      const title = document.createElement("div");
      title.className = "plan-title";
      title.textContent = rec.note;
      const meta = document.createElement("div");
      meta.className = "plan-meta";
      meta.textContent = `${rec.category} · ${formatRecurringSchedule(rec)} · ${due ? "Due now" : "Logged for this cycle"}`;
      main.appendChild(title);
      main.appendChild(meta);

      const right = document.createElement("div");
      right.className = "plan-right";
      const amt = document.createElement("span");
      amt.className = `plan-amount ${rec.type === "income" ? "is-in" : "is-out"}`;
      amt.textContent =
        rec.type === "income"
          ? formatMoney(rec.amountCents, { showPlus: true })
          : formatMoney(rec.amountCents, { showMinus: true });
      right.appendChild(amt);

      if (due) {
        const logBtn = document.createElement("button");
        logBtn.type = "button";
        logBtn.className = "btn btn-primary btn-sm";
        logBtn.textContent = "Log now";
        logBtn.addEventListener("click", () => logRecurringNow(rec.id));
        right.appendChild(logBtn);
      }

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "row-action-btn is-delete";
      delBtn.setAttribute("aria-label", `Remove ${rec.note}`);
      delBtn.appendChild(
        createSvgIcon('<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6" />', 15)
      );
      delBtn.addEventListener("click", () => {
        state.recurring = state.recurring.filter((x) => x.id !== rec.id);
        saveState();
        renderRecurringList();
        renderRecurringBanner();
        showToast("Recurring item removed");
      });
      right.appendChild(delBtn);

      row.appendChild(main);
      row.appendChild(right);
      el.recurringList.appendChild(row);
    }
  }

  function renderCategoryLimitsList() {
    el.catLimitsList.textContent = "";
    const entries = Object.entries(state.categoryLimits);
    if (entries.length === 0) {
      const empty = document.createElement("p");
      empty.className = "plan-empty";
      empty.textContent = "No category limits set yet.";
      el.catLimitsList.appendChild(empty);
      return;
    }

    const activeMonth = ui.period === "all" ? toMonthStr(new Date()) : ui.period;
    const spentByCat = new Map();
    for (const e of state.entries) {
      if (e.type === "expense" && e.date.startsWith(activeMonth)) {
        spentByCat.set(e.category, (spentByCat.get(e.category) || 0) + e.amountCents);
      }
    }

    for (const [cat, limitCents] of entries) {
      const spent = spentByCat.get(cat) || 0;
      const pct = Math.round((spent / limitCents) * 100);
      const clamped = Math.min(100, Math.max(0, pct));

      const card = document.createElement("div");
      card.className = "cat-limit-row";

      const top = document.createElement("div");
      top.className = "cat-limit-top";
      const nameWrap = document.createElement("span");
      nameWrap.className = "cat-limit-name";
      const dot = document.createElement("span");
      dot.className = "color-dot";
      dot.style.background = getCategoryColor(cat, "expense");
      nameWrap.appendChild(dot);
      nameWrap.appendChild(document.createTextNode(cat));

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "row-action-btn is-delete";
      delBtn.setAttribute("aria-label", `Remove limit for ${cat}`);
      delBtn.appendChild(
        createSvgIcon('<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6" />', 15)
      );
      delBtn.addEventListener("click", () => {
        delete state.categoryLimits[cat];
        saveState();
        renderCategoryLimitsList();
        showToast(`Removed limit for ${cat}`);
      });

      top.appendChild(nameWrap);
      top.appendChild(delBtn);

      const track = document.createElement("div");
      track.className = "budget-track";
      const fill = document.createElement("div");
      fill.className = "budget-fill";
      fill.style.width = `${clamped}%`;
      fill.classList.toggle("is-warning", pct >= 80 && pct < 100);
      fill.classList.toggle("is-over", pct >= 100);
      track.appendChild(fill);

      const cap = document.createElement("div");
      cap.className = `cat-limit-caption ${spent > limitCents ? "is-over" : ""}`;
      cap.textContent =
        spent > limitCents
          ? `${formatMoney(spent)} of ${formatMoney(limitCents)} (${formatMoney(spent - limitCents)} over in ${formatShortMonth(activeMonth)})`
          : `${formatMoney(spent)} of ${formatMoney(limitCents)} used (${pct}% in ${formatShortMonth(activeMonth)})`;

      card.appendChild(top);
      card.appendChild(track);
      card.appendChild(cap);
      el.catLimitsList.appendChild(card);
    }
  }

  function renderGoalsList() {
    el.goalsList.textContent = "";
    if (state.goals.length === 0) {
      const empty = document.createElement("p");
      empty.className = "plan-empty";
      empty.textContent = "No savings goals yet. Add one above to track progress.";
      el.goalsList.appendChild(empty);
      return;
    }

    for (const g of state.goals) {
      const pct = Math.min(100, Math.round((g.savedCents / g.targetCents) * 100));
      const card = document.createElement("div");
      card.className = "goal-card";

      const top = document.createElement("div");
      top.className = "goal-top";
      const info = document.createElement("div");
      const name = document.createElement("div");
      name.className = "goal-name";
      name.textContent = g.name + (g.isSample ? " (Sample)" : "");
      const amt = document.createElement("div");
      amt.className = "goal-amounts";
      amt.textContent = `${formatMoney(g.savedCents)} of ${formatMoney(g.targetCents)}`;
      info.appendChild(name);
      info.appendChild(amt);

      const right = document.createElement("div");
      right.style.display = "flex";
      right.style.alignItems = "center";
      right.style.gap = "4px";
      const pctSpan = document.createElement("span");
      pctSpan.className = "goal-pct";
      pctSpan.textContent = `${pct}%`;
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "row-action-btn is-delete";
      delBtn.setAttribute("aria-label", `Delete goal ${g.name}`);
      delBtn.appendChild(
        createSvgIcon('<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6" />', 15)
      );
      delBtn.addEventListener("click", () => {
        state.goals = state.goals.filter((x) => x.id !== g.id);
        saveState();
        renderGoalsList();
        showToast("Goal deleted");
      });
      right.appendChild(pctSpan);
      right.appendChild(delBtn);

      top.appendChild(info);
      top.appendChild(right);

      const track = document.createElement("div");
      track.className = "budget-track";
      const fill = document.createElement("div");
      fill.className = "budget-fill";
      fill.style.background = "#059669";
      fill.style.width = `${pct}%`;
      track.appendChild(fill);

      const actRow = document.createElement("div");
      actRow.className = "goal-actions-row";
      const addInput = document.createElement("input");
      addInput.type = "text";
      addInput.inputMode = "decimal";
      addInput.className = "input goal-add-input";
      addInput.placeholder = "Add amount";
      addInput.setAttribute("aria-label", `Amount to add to ${g.name}`);
      const addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "btn btn-subtle btn-sm";
      addBtn.textContent = "+ Add";
      addBtn.addEventListener("click", () => {
        const delta = parseAmountToCents(addInput.value);
        if (!delta) {
          addInput.focus();
          return;
        }
        g.savedCents += delta;
        g.isSample = false;
        saveState();
        renderGoalsList();
        showToast(`Added ${formatMoney(delta)} to ${g.name}`);
      });
      actRow.appendChild(addInput);
      actRow.appendChild(addBtn);

      card.appendChild(top);
      card.appendChild(track);
      card.appendChild(actRow);
      el.goalsList.appendChild(card);
    }
  }

  function renderDebtsList() {
    el.debtsList.textContent = "";
    el.debtTotalsSummary.textContent = "";

    let owedToMe = 0;
    let iOwe = 0;
    for (const d of state.debts) {
      if (d.settled) continue;
      if (d.direction === "lent") owedToMe += d.amountCents;
      else iOwe += d.amountCents;
    }

    if (owedToMe > 0 || iOwe > 0) {
      const p1 = document.createElement("span");
      p1.className = "debt-pill is-in";
      p1.textContent = `Owed to you: ${formatMoney(owedToMe)}`;
      const p2 = document.createElement("span");
      p2.className = "debt-pill is-out";
      p2.textContent = `You owe: ${formatMoney(iOwe)}`;
      el.debtTotalsSummary.appendChild(p1);
      el.debtTotalsSummary.appendChild(p2);
    }

    if (state.debts.length === 0) {
      const empty = document.createElement("p");
      empty.className = "plan-empty";
      empty.textContent = "Nothing pending right now.";
      el.debtsList.appendChild(empty);
      return;
    }

    const sorted = [...state.debts].sort((a, b) => {
      if (a.settled !== b.settled) return a.settled ? 1 : -1;
      return b.date.localeCompare(a.date);
    });

    for (const d of sorted) {
      const row = document.createElement("div");
      row.className = `plan-row ${d.settled ? "is-settled" : ""}`;

      const main = document.createElement("div");
      main.className = "plan-main";
      const title = document.createElement("div");
      title.className = "plan-title";
      title.textContent = `${d.direction === "lent" ? `${d.person} owes you` : `You owe ${d.person}`}`;
      const meta = document.createElement("div");
      meta.className = "plan-meta";
      const parts = [d.date];
      if (d.note) parts.push(d.note);
      if (d.settled) parts.push("Paid");
      meta.textContent = parts.join(" · ");
      main.appendChild(title);
      main.appendChild(meta);

      const right = document.createElement("div");
      right.className = "plan-right";
      const amt = document.createElement("span");
      amt.className = `plan-amount ${d.direction === "lent" ? "is-in" : "is-out"}`;
      amt.textContent = formatMoney(d.amountCents);
      right.appendChild(amt);

      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "btn btn-subtle btn-sm";
      toggleBtn.textContent = d.settled ? "Reopen" : "Mark paid";
      toggleBtn.addEventListener("click", () => {
        d.settled = !d.settled;
        saveState();
        renderDebtsList();
        showToast(d.settled ? "Marked as paid" : "Reopened item");
      });
      right.appendChild(toggleBtn);

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "row-action-btn is-delete";
      delBtn.setAttribute("aria-label", `Delete ${d.person}`);
      delBtn.appendChild(
        createSvgIcon('<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6" />', 15)
      );
      delBtn.addEventListener("click", () => {
        state.debts = state.debts.filter((x) => x.id !== d.id);
        saveState();
        renderDebtsList();
        showToast("Removed item");
      });
      right.appendChild(delBtn);

      row.appendChild(main);
      row.appendChild(right);
      el.debtsList.appendChild(row);
    }
  }

  function renderHistoryTable() {
    el.historyTableBody.textContent = "";

    const byMonth = new Map();
    for (const e of state.entries) {
      const m = e.date.slice(0, 7);
      if (!byMonth.has(m)) byMonth.set(m, { income: 0, expense: 0 });
      const slot = byMonth.get(m);
      if (e.type === "income") slot.income += e.amountCents;
      else slot.expense += e.amountCents;
    }

    const months = [...byMonth.keys()].sort((a, b) => b.localeCompare(a)).slice(0, 12);

    if (months.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 4;
      td.className = "history-empty";
      td.textContent = "No monthly history yet.";
      tr.appendChild(td);
      el.historyTableBody.appendChild(tr);
      return;
    }

    const maxMonthAmt = Math.max(
      100,
      ...months.map((m) => Math.max(byMonth.get(m).income, byMonth.get(m).expense))
    );

    for (const m of months) {
      const data = byMonth.get(m);
      const bal = data.income - data.expense;
      const tr = document.createElement("tr");
      if (m === ui.period) tr.classList.add("is-current-period");
      tr.addEventListener("click", () => {
        ui.period = m;
        ui.view = "log";
        renderAll();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });

      const tdMonth = document.createElement("td");
      const monthWrap = document.createElement("div");
      monthWrap.className = "history-month-wrap";
      const monthLbl = document.createElement("span");
      monthLbl.textContent = formatMonthTitle(m);
      const miniBars = document.createElement("div");
      miniBars.className = "history-mini-bars";
      if (data.income > 0) {
        const bIn = document.createElement("div");
        bIn.className = "history-mini-bar is-in";
        bIn.style.width = `${Math.max(4, Math.round((data.income / maxMonthAmt) * 100))}%`;
        miniBars.appendChild(bIn);
      }
      if (data.expense > 0) {
        const bOut = document.createElement("div");
        bOut.className = "history-mini-bar is-out";
        bOut.style.width = `${Math.max(4, Math.round((data.expense / maxMonthAmt) * 100))}%`;
        miniBars.appendChild(bOut);
      }
      monthWrap.appendChild(monthLbl);
      monthWrap.appendChild(miniBars);
      tdMonth.appendChild(monthWrap);

      const tdIn = document.createElement("td");
      tdIn.className = "num history-in";
      tdIn.textContent = formatMoney(data.income);

      const tdOut = document.createElement("td");
      tdOut.className = "num history-out";
      tdOut.textContent = formatMoney(data.expense);

      const tdBal = document.createElement("td");
      tdBal.className = "num";
      tdBal.textContent = formatMoney(bal);

      tr.appendChild(tdMonth);
      tr.appendChild(tdIn);
      tr.appendChild(tdOut);
      tr.appendChild(tdBal);
      el.historyTableBody.appendChild(tr);
    }
  }

  /* ---------------- Quick Add Logic ---------------- */
  function setQuickType(type) {
    ui.quickType = type;
    el.typeExpenseBtn.classList.toggle("is-active", type === "expense");
    el.typeIncomeBtn.classList.toggle("is-active", type === "income");
    populateSelectOptions(el.entryCategory, getCategories(type));
    el.entryNote.placeholder =
      type === "expense" ? "e.g. Groceries, bus fare, bill" : "e.g. Salary, freelance, refund";
    el.quickAddError.hidden = true;
  }

  function focusQuickAdd() {
    if (ui.view !== "log") {
      ui.view = "log";
      renderAll();
    }
    el.quickAddSection.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => el.entryAmount.focus(), 180);
  }

  function handleQuickAddSubmit(ev) {
    ev.preventDefault();
    el.quickAddError.hidden = true;

    const amountCents = parseAmountToCents(el.entryAmount.value);
    if (!amountCents) {
      el.quickAddError.textContent = "Please enter an amount greater than 0.";
      el.quickAddError.hidden = false;
      el.entryAmount.focus();
      return;
    }

    const date = el.entryDate.value;
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      el.quickAddError.textContent = "Please pick a valid date.";
      el.quickAddError.hidden = false;
      el.entryDate.focus();
      return;
    }

    const entry = {
      id: generateId(),
      type: ui.quickType,
      amountCents,
      note: el.entryNote.value.trim().slice(0, 100),
      category: el.entryCategory.value || "Other",
      date,
      method: el.entryMethod.value || "UPI / Bank",
      createdAt: Date.now(),
      isSample: false,
    };

    state.entries.push(entry);
    recordActivity(
      "add",
      `Added ${entry.type === "income" ? "+" : "−"}${formatMoney(entry.amountCents)} · ${entry.note || entry.category} (${entry.method})`
    );
    saveState();

    // If user logs an entry for another month while viewing a specific month, jump there so they see it immediately
    const entryMonth = entry.date.slice(0, 7);
    if (ui.period !== "all" && ui.period !== entryMonth) {
      ui.period = entryMonth;
    }

    // Clear amount and note for fast next entry; keep date & payment method sticky
    el.entryAmount.value = "";
    el.entryNote.value = "";
    el.entryAmount.focus();

    renderAll();

    if (typeof window.DaybookBotNotify === "function") {
      window.DaybookBotNotify("saved", `Saved ${formatMoney(entry.amountCents)}! Need anything else?`);
    }

    showToast(`Saved ${formatMoney(entry.amountCents)} · ${entry.note || entry.category}`, () => {
      state.entries = state.entries.filter((x) => x.id !== entry.id);
      saveState();
      renderAll();
      showToast("Entry removed");
    });
  }

  /* ---------------- Edit & Delete Logic ---------------- */
  function setEditType(type, selectedCategory) {
    ui.editType = type;
    el.editTypeExpenseBtn.classList.toggle("is-active", type === "expense");
    el.editTypeIncomeBtn.classList.toggle("is-active", type === "income");
    const cats = getCategories(type);
    if (selectedCategory && !cats.includes(selectedCategory)) {
      cats.push(selectedCategory);
    }
    populateSelectOptions(el.editCategory, cats, selectedCategory);
  }

  function openEditModal(id) {
    const entry = state.entries.find((e) => e.id === id);
    if (!entry) return;
    el.editEntryId.value = entry.id;
    el.editAmount.value = centsToInput(entry.amountCents);
    el.editNote.value = entry.note;
    el.editDate.value = entry.date;
    el.editMethod.value = PAYMENT_METHODS.includes(entry.method) ? entry.method : "Other";
    setEditType(entry.type, entry.category);
    el.editEntryError.hidden = true;
    el.editModal.hidden = false;
    setTimeout(() => el.editAmount.focus(), 40);
  }

  function closeModal(modalEl) {
    modalEl.hidden = true;
  }

  function handleEditSubmit(ev) {
    ev.preventDefault();
    el.editEntryError.hidden = true;
    const id = el.editEntryId.value;
    const idx = state.entries.findIndex((e) => e.id === id);
    if (idx === -1) return;

    const amountCents = parseAmountToCents(el.editAmount.value);
    if (!amountCents) {
      el.editEntryError.textContent = "Please enter an amount greater than 0.";
      el.editEntryError.hidden = false;
      el.editAmount.focus();
      return;
    }

    const date = el.editDate.value;
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      el.editEntryError.textContent = "Please pick a valid date.";
      el.editEntryError.hidden = false;
      el.editDate.focus();
      return;
    }

    state.entries[idx] = {
      ...state.entries[idx],
      type: ui.editType,
      amountCents,
      note: el.editNote.value.trim().slice(0, 100),
      category: el.editCategory.value || "Other",
      date,
      method: el.editMethod.value || "UPI / Bank",
      isSample: false,
    };

    recordActivity(
      "edit",
      `Edited ${entryMonthLabel(state.entries[idx])} → ${formatMoney(amountCents)} · ${state.entries[idx].note || state.entries[idx].category}`
    );
    saveState();
    closeModal(el.editModal);
    renderAll();
    showToast("Changes saved");
  }

  function entryMonthLabel(entry) {
    return entry && entry.date ? entry.date : "entry";
  }

  function deleteEntryWithUndo(id) {
    const idx = state.entries.findIndex((e) => e.id === id);
    if (idx === -1) return;
    const removed = state.entries[idx];
    state.entries.splice(idx, 1);
    recordActivity("delete", `Deleted ${formatMoney(removed.amountCents)} · ${removed.note || removed.category}`, removed);
    saveState();
    renderAll();

    showToast(`Deleted ${formatMoney(removed.amountCents)}`, () => {
      state.entries.splice(Math.min(idx, state.entries.length), 0, removed);
      recordActivity("add", `Restored ${formatMoney(removed.amountCents)} · ${removed.note || removed.category}`);
      saveState();
      renderAll();
      showToast("Entry restored");
    });
  }

  /* ---------------- Filters ---------------- */
  function syncFilterTypeButtons() {
    document.querySelectorAll("[data-filter-type]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.filterType === ui.filterType);
    });
  }

  function resetFilters() {
    ui.filterType = "all";
    ui.filterCategory = "all";
    ui.searchQuery = "";
    el.searchInput.value = "";
    el.filterCategory.value = "all";
    syncFilterTypeButtons();
    renderAll();
  }

  /* ---------------- Settings Modal ---------------- */
  function openSettingsModal() {
    el.currencySelect.value = state.settings.currency;
    el.monthlyLimitInput.value = state.settings.monthlyLimitCents
      ? centsToInput(state.settings.monthlyLimitCents)
      : "";
    if (el.botPeekToggle) {
      el.botPeekToggle.checked = state.settings.botPeekEnabled !== false;
    }
    el.settingsStatus.hidden = true;
    el.addCategoryError.hidden = true;
    el.confirmClearAllBox.hidden = true;
    el.clearSamplesSettingsBtn.hidden = !hasSampleEntries();
    renderCustomCategories();
    el.settingsModal.hidden = false;
  }

  function setSettingsStatus(message, isError = false) {
    el.settingsStatus.textContent = message;
    el.settingsStatus.classList.toggle("is-error", isError);
    el.settingsStatus.hidden = false;
  }

  function renderCustomCategories() {
    el.customCatsList.textContent = "";
    const all = [
      ...state.customCategories.expense.map((name) => ({ type: "expense", name })),
      ...state.customCategories.income.map((name) => ({ type: "income", name })),
    ];
    if (all.length === 0) return;

    for (const item of all) {
      const chip = document.createElement("span");
      chip.className = "cat-chip";
      const nameSpan = document.createElement("span");
      nameSpan.textContent = item.name;
      const typeSpan = document.createElement("span");
      typeSpan.className = "cat-chip-type";
      typeSpan.textContent = item.type === "income" ? "In" : "Out";

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "cat-chip-remove";
      removeBtn.setAttribute("aria-label", `Remove ${item.name}`);
      removeBtn.textContent = "×";
      removeBtn.addEventListener("click", () => {
        state.customCategories[item.type] = state.customCategories[item.type].filter(
          (c) => c !== item.name
        );
        saveState();
        renderCustomCategories();
        populateSelectOptions(el.entryCategory, getCategories(ui.quickType), el.entryCategory.value);
        renderFilterCategorySelect();
      });

      chip.appendChild(nameSpan);
      chip.appendChild(typeSpan);
      chip.appendChild(removeBtn);
      el.customCatsList.appendChild(chip);
    }
  }

  function handleAddCategory(ev) {
    ev.preventDefault();
    el.addCategoryError.hidden = true;
    const type = el.newCatType.value === "income" ? "income" : "expense";
    const name = el.newCatName.value.trim().slice(0, 24);
    if (!name) {
      el.addCategoryError.textContent = "Enter a category name first.";
      el.addCategoryError.hidden = false;
      return;
    }
    const existing = getCategories(type);
    if (existing.some((c) => c.toLowerCase() === name.toLowerCase())) {
      el.addCategoryError.textContent = "That category already exists.";
      el.addCategoryError.hidden = false;
      return;
    }
    state.customCategories[type].push(name);
    saveState();
    el.newCatName.value = "";
    renderCustomCategories();
    populateSelectOptions(
      el.entryCategory,
      getCategories(ui.quickType),
      ui.quickType === type ? name : el.entryCategory.value
    );
    renderFilterCategorySelect();
    setSettingsStatus(`Added category "${name}".`);
  }

  /* ---------------- Sample Clear / Clear All ---------------- */
  function clearSampleEntries() {
    const hadAny = hasSampleEntries();
    if (!hadAny) return;
    state.entries = state.entries.filter((e) => !e.isSample);
    state.templates = state.templates.filter((t) => !t.isSample);
    state.goals = state.goals.filter((g) => !g.isSample);
    state.settings.sampleBannerDismissed = true;
    recordActivity("delete", "Cleared sample entries");
    saveState();
    el.clearSamplesSettingsBtn.hidden = true;
    renderAll();
    showToast("Sample entries cleared");
  }

  /* ---------------- Export / Import ---------------- */
  function escapeCsvCell(value) {
    let str = String(value ?? "");
    // Guard against spreadsheet formula injection
    if (/^[=+\-@\t\r]/.test(str)) {
      str = `'${str}`;
    }
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportCsv() {
    if (state.entries.length === 0) {
      showToast("No entries to export yet");
      return;
    }
    const sorted = [...state.entries].sort((a, b) => a.date.localeCompare(b.date));
    const header = ["Date", "Type", "Amount", "Currency", "Category", "What For", "Paid By"];
    const rows = sorted.map((e) => [
      e.date,
      e.type === "income" ? "Received" : "Spent",
      (e.amountCents / 100).toFixed(2),
      state.settings.currency,
      e.category,
      e.note,
      e.method,
    ]);
    const csv =
      "\uFEFF" +
      [header, ...rows].map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");

    downloadFile(`daybook-entries-${getTodayStr()}.csv`, csv, "text/csv;charset=utf-8");
    state.settings.lastBackupAt = Date.now();
    state.settings.backupReminderSnoozeUntil = 0;
    saveState();
    renderBackupReminder();
    showToast("CSV downloaded");
  }

  function exportJson() {
    const payload = {
      app: "Daybook",
      version: 2,
      exportedAt: new Date().toISOString(),
      data: state,
    };
    downloadFile(
      `daybook-backup-${getTodayStr()}.json`,
      JSON.stringify(payload, null, 2),
      "application/json"
    );
    state.settings.lastBackupAt = Date.now();
    state.settings.backupReminderSnoozeUntil = 0;
    saveState();
    renderBackupReminder();
    setSettingsStatus("Backup file downloaded.");
  }

  /* ---------------- CSV Import (Excel / Google Sheets) ---------------- */
  function parseCsvRows(text) {
    const clean = String(text || "").replace(/^\uFEFF/, "");
    const rows = [];
    let row = [];
    let field = "";
    let inQuotes = false;

    for (let i = 0; i < clean.length; i += 1) {
      const ch = clean[i];
      if (inQuotes) {
        if (ch === '"') {
          if (clean[i + 1] === '"') {
            field += '"';
            i += 1;
          } else {
            inQuotes = false;
          }
        } else {
          field += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(field.trim());
        field = "";
      } else if (ch === "\n") {
        row.push(field.trim());
        if (row.some((c) => c !== "")) rows.push(row);
        row = [];
        field = "";
      } else if (ch !== "\r") {
        field += ch;
      }
    }
    row.push(field.trim());
    if (row.some((c) => c !== "")) rows.push(row);
    return rows;
  }

  function normalizeCsvDate(raw) {
    const s = String(raw || "").replace(/^'/, "").trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (m) {
      let p1 = Number(m[1]);
      let p2 = Number(m[2]);
      const yr = Number(m[3]);
      // Prefer day-first (DD/MM/YYYY) unless the second part exceeds 12
      let day = p1;
      let mon = p2;
      if (p2 > 12 && p1 <= 12) {
        mon = p1;
        day = p2;
      }
      if (mon >= 1 && mon <= 12 && day >= 1 && day <= 31 && yr >= 1970 && yr <= 2100) {
        return `${yr}-${pad2(mon)}-${pad2(day)}`;
      }
    }
    return null;
  }

  function normalizeCsvMethod(raw) {
    const s = String(raw || "").trim().toLowerCase();
    if (!s) return "UPI / Bank";
    if (s.includes("cash")) return "Cash";
    if (s.includes("upi") || s.includes("bank") || s.includes("gpay") || s.includes("phonepe") || s.includes("paytm")) {
      return "UPI / Bank";
    }
    if (s.includes("card") || s.includes("credit") || s.includes("debit")) return "Card";
    return "Other";
  }

  function importEntriesFromCsvText(text) {
    const rows = parseCsvRows(text);
    if (rows.length < 2) {
      return { ok: false, error: "CSV needs a header row and at least one entry row." };
    }

    const headers = rows[0].map((h) => h.replace(/^'/, "").trim().toLowerCase());
    const findCol = (names) => headers.findIndex((h) => names.some((n) => h === n || h.includes(n)));

    const iDate = findCol(["date"]);
    const iAmount = findCol(["amount", "value", "total", "price"]);
    const iType = findCol(["type", "kind"]);
    const iCategory = findCol(["category", "group"]);
    const iNote = findCol(["what for", "note", "description", "item", "detail"]);
    const iMethod = findCol(["paid by", "method", "payment", "account"]);

    if (iDate === -1 || iAmount === -1) {
      return { ok: false, error: "CSV must include at least Date and Amount columns." };
    }

    let imported = 0;
    let skipped = 0;
    for (let r = 1; r < rows.length; r += 1) {
      const cols = rows[r];
      const date = normalizeCsvDate(cols[iDate]);
      const rawAmt = String(cols[iAmount] || "")
        .replace(/^'/, "")
        .replace(/[₹$€£৳,\s]/g, "")
        .trim();
      const isNeg = rawAmt.startsWith("-");
      const amountCents = parseAmountToCents(rawAmt.replace(/^[+-]/, ""));
      if (!date || !amountCents) {
        skipped += 1;
        continue;
      }

      let type = "expense";
      if (iType !== -1) {
        const tv = String(cols[iType] || "").trim().toLowerCase();
        if (tv === "received" || tv === "income" || tv === "credit" || tv === "in" || tv === "+") {
          type = "income";
        } else {
          type = "expense";
        }
      } else {
        type = isNeg ? "expense" : "expense";
      }

      const category =
        (iCategory !== -1 ? String(cols[iCategory] || "").replace(/^'/, "").trim() : "") || "Other";
      const note =
        iNote !== -1 ? String(cols[iNote] || "").replace(/^'/, "").trim().slice(0, 100) : "";
      const method = iMethod !== -1 ? normalizeCsvMethod(cols[iMethod]) : "UPI / Bank";

      state.entries.push({
        id: generateId(),
        type,
        amountCents,
        note,
        category: category.slice(0, 30),
        date,
        method,
        createdAt: Date.now() + r,
        isSample: false,
      });
      imported += 1;
    }

    if (imported === 0) {
      return { ok: false, error: "No valid rows found in that CSV file." };
    }

    recordActivity("add", `Imported ${imported} ${imported === 1 ? "entry" : "entries"} from CSV`);
    saveState();
    renderAll();
    return { ok: true, imported, skipped };
  }

  function handleImportCsv(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const res = importEntriesFromCsvText(String(reader.result || ""));
        if (!res.ok) {
          setSettingsStatus(res.error, true);
        } else {
          const skipMsg = res.skipped > 0 ? ` (${res.skipped} skipped)` : "";
          setSettingsStatus(`Imported ${res.imported} ${res.imported === 1 ? "entry" : "entries"} from CSV${skipMsg}.`);
          showToast(`Imported ${res.imported} entries`);
        }
      } catch {
        setSettingsStatus("Could not read that CSV file.", true);
      } finally {
        el.importCsvInput.value = "";
      }
    };
    reader.readAsText(file);
  }

  function handleImportJson(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""));
        const source = parsed && parsed.data ? parsed.data : parsed;
        if (!source || !Array.isArray(source.entries)) {
          setSettingsStatus("That file does not look like a Daybook backup.", true);
          return;
        }
        const cleanedEntries = source.entries.map(sanitizeEntry).filter(Boolean);
        state.entries = cleanedEntries;
        if (Array.isArray(source.templates)) {
          state.templates = source.templates.map(sanitizeTemplate).filter(Boolean);
        }
        if (Array.isArray(source.recurring)) {
          state.recurring = source.recurring.map(sanitizeRecurring).filter(Boolean);
        }
        if (source.categoryLimits && typeof source.categoryLimits === "object") {
          state.categoryLimits = sanitizeCategoryLimits(source.categoryLimits);
        }
        if (Array.isArray(source.goals)) {
          state.goals = source.goals.map(sanitizeGoal).filter(Boolean);
        }
        if (Array.isArray(source.debts)) {
          state.debts = source.debts.map(sanitizeDebt).filter(Boolean);
        }
        if (Array.isArray(source.activityLog)) {
          state.activityLog = source.activityLog.map(sanitizeActivityItem).filter(Boolean).slice(0, 200);
        }
        if (source.customCategories && typeof source.customCategories === "object") {
          state.customCategories.expense = Array.isArray(source.customCategories.expense)
            ? source.customCategories.expense.filter((c) => typeof c === "string" && c.trim()).slice(0, 20)
            : [];
          state.customCategories.income = Array.isArray(source.customCategories.income)
            ? source.customCategories.income.filter((c) => typeof c === "string" && c.trim()).slice(0, 20)
            : [];
        }
        if (source.settings && typeof source.settings === "object") {
          if (source.settings.currency in CURRENCIES) {
            state.settings.currency = source.settings.currency;
          }
          if (Number.isFinite(source.settings.monthlyLimitCents) && source.settings.monthlyLimitCents > 0) {
            state.settings.monthlyLimitCents = Math.round(source.settings.monthlyLimitCents);
          } else {
            state.settings.monthlyLimitCents = null;
          }
          if (Number.isFinite(source.settings.openingCashCents)) {
            state.settings.openingCashCents = Math.round(source.settings.openingCashCents);
          }
          if (Number.isFinite(source.settings.openingUpiCents)) {
            state.settings.openingUpiCents = Math.round(source.settings.openingUpiCents);
          }
          if (source.settings.accent && source.settings.accent in ACCENT_HEX) {
            state.settings.accent = source.settings.accent;
          }
          if (Number.isFinite(source.settings.lastBackupAt) && source.settings.lastBackupAt > 0) {
            state.settings.lastBackupAt = Math.round(source.settings.lastBackupAt);
          }
          if (Number.isFinite(source.settings.backupReminderSnoozeUntil)) {
            state.settings.backupReminderSnoozeUntil = Math.round(source.settings.backupReminderSnoozeUntil);
          }
          if (typeof source.settings.botPeekEnabled === "boolean") {
            state.settings.botPeekEnabled = source.settings.botPeekEnabled;
          }
          state.settings.sampleBannerDismissed = Boolean(source.settings.sampleBannerDismissed);
          state.settings.hideAmounts = Boolean(source.settings.hideAmounts);
        }
        saveState();
        el.currencySelect.value = state.settings.currency;
        el.monthlyLimitInput.value = state.settings.monthlyLimitCents
          ? centsToInput(state.settings.monthlyLimitCents)
          : "";
        el.clearSamplesSettingsBtn.hidden = !hasSampleEntries();
        renderCustomCategories();
        populateSelectOptions(el.entryCategory, getCategories(ui.quickType));
        renderAll();
        setSettingsStatus(`Restored ${cleanedEntries.length} entries successfully.`);
      } catch {
        setSettingsStatus("Could not read that backup file.", true);
      } finally {
        el.importJsonInput.value = "";
      }
    };
    reader.readAsText(file);
  }

  /* ---------------- Toast ---------------- */
  function showToast(message, undoFn = null, actionLabel = "Undo") {
    if (ui.toastTimer) clearTimeout(ui.toastTimer);
    el.toastMessage.textContent = message;
    ui.undoAction = undoFn;
    el.toastUndoBtn.textContent = actionLabel;
    el.toastUndoBtn.hidden = !undoFn;
    el.toast.hidden = false;

    ui.toastTimer = setTimeout(() => {
      el.toast.hidden = true;
      ui.undoAction = null;
    }, undoFn ? 6000 : 3200);
  }

  /* ---------------- Period Popover ---------------- */
  function togglePeriodPopover(forceOpen) {
    const isOpen = forceOpen !== undefined ? forceOpen : el.periodPopover.hidden;
    el.periodPopover.hidden = !isOpen;
    el.periodLabelBtn.setAttribute("aria-expanded", String(isOpen));
  }

  /* ---------------- Event Binding ---------------- */
  function bindEvents() {
    el.brandHome.addEventListener("click", (ev) => {
      ev.preventDefault();
      ui.view = "log";
      ui.period = toMonthStr(new Date());
      renderAll();
    });

    el.tabLog.addEventListener("click", () => {
      ui.view = "log";
      renderAll();
    });

    el.tabSummary.addEventListener("click", () => {
      ui.view = "summary";
      renderAll();
    });

    el.tabPlans.addEventListener("click", () => {
      ui.view = "plans";
      renderAll();
    });

    el.goToSummaryBtn.addEventListener("click", () => {
      ui.view = "summary";
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    // Mobile bottom navigation
    el.mobileNavLog.addEventListener("click", () => {
      ui.view = "log";
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    el.mobileNavSummary.addEventListener("click", () => {
      ui.view = "summary";
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    el.mobileNavPlans.addEventListener("click", () => {
      ui.view = "plans";
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    el.mobileNavAdd.addEventListener("click", focusQuickAdd);

    // Privacy hide toggle
    el.privacyToggleBtn.addEventListener("click", () => {
      state.settings.hideAmounts = !state.settings.hideAmounts;
      saveState();
      applyPrivacyMode();
    });

    // Printable report / PDF & shareable summary image
    el.printReportBtn.addEventListener("click", prepareAndPrintReport);
    el.footerPrintBtn.addEventListener("click", prepareAndPrintReport);
    el.shareSummaryImgBtn.addEventListener("click", shareSummaryImage);

    // Monthly backup reminder actions
    el.backupReminderSaveBtn.addEventListener("click", exportJson);
    el.backupReminderSnoozeBtn.addEventListener("click", () => {
      state.settings.backupReminderSnoozeUntil = Date.now() + 30 * 24 * 60 * 60 * 1000;
      saveState();
      renderBackupReminder();
      showToast("We'll remind you again next month");
    });

    // Bot peeking tips toggle in Settings
    if (el.botPeekToggle) {
      el.botPeekToggle.addEventListener("change", () => {
        state.settings.botPeekEnabled = Boolean(el.botPeekToggle.checked);
        saveState();
        if (typeof window.DaybookBotNotify === "function") {
          window.DaybookBotNotify(state.settings.botPeekEnabled ? "peek_now" : "hide_peek");
        }
      });
    }

    // Accent color picker
    document.querySelectorAll("[data-accent-pick]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pick = btn.dataset.accentPick;
        if (pick && pick in ACCENT_HEX) {
          state.settings.accent = pick;
          saveState();
          applyAccentTheme();
          if (ui.view === "summary") {
            renderWeekdayChart(getPeriodEntries());
            renderBalanceGrowthChart();
          }
        }
      });
    });

    // Plans: Recurring entries
    el.recType.addEventListener("change", () => {
      populateSelectOptions(el.recCategory, getCategories(el.recType.value));
    });
    el.recFrequency.addEventListener("change", populateRecDayOptions);
    el.recurringForm.addEventListener("submit", (ev) => {
      ev.preventDefault();
      el.recError.hidden = true;
      const amountCents = parseAmountToCents(el.recAmount.value);
      const note = el.recNote.value.trim().slice(0, 60);
      if (!amountCents) {
        el.recError.textContent = "Enter a valid amount greater than 0.";
        el.recError.hidden = false;
        return;
      }
      if (!note) {
        el.recError.textContent = "Give this recurring entry a short name.";
        el.recError.hidden = false;
        return;
      }
      const rec = {
        id: generateId(),
        type: el.recType.value === "income" ? "income" : "expense",
        amountCents,
        note,
        category: el.recCategory.value || "Other",
        method: "UPI / Bank",
        frequency: el.recFrequency.value === "weekly" ? "weekly" : "monthly",
        day: Number(el.recDay.value) || 1,
        lastCycleKey: "",
      };
      state.recurring.push(rec);
      saveState();
      el.recAmount.value = "";
      el.recNote.value = "";
      renderRecurringList();
      renderRecurringBanner();
      showToast(`Added recurring "${rec.note}"`);
    });

    // Plans: Category spending limits
    el.catLimitForm.addEventListener("submit", (ev) => {
      ev.preventDefault();
      el.catLimitError.hidden = true;
      const cat = el.catLimitCategory.value;
      const limitCents = parseAmountToCents(el.catLimitAmount.value);
      if (!cat || !limitCents) {
        el.catLimitError.textContent = "Choose a category and enter a positive monthly limit.";
        el.catLimitError.hidden = false;
        return;
      }
      state.categoryLimits[cat] = limitCents;
      saveState();
      el.catLimitAmount.value = "";
      renderCategoryLimitsList();
      showToast(`Limit set for ${cat}`);
    });

    // Plans: Savings goals
    el.goalForm.addEventListener("submit", (ev) => {
      ev.preventDefault();
      el.goalError.hidden = true;
      const name = el.goalName.value.trim().slice(0, 50);
      const targetCents = parseAmountToCents(el.goalTarget.value);
      const rawInit = el.goalInitial.value.trim();
      const savedCents =
        !rawInit || /^0+(\.0{1,2})?$/.test(rawInit) ? 0 : parseAmountToCents(rawInit);
      if (!name || !targetCents) {
        el.goalError.textContent = "Enter a goal name and a positive target amount.";
        el.goalError.hidden = false;
        return;
      }
      if (savedCents === null) {
        el.goalError.textContent = "Saved-so-far amount must be 0 or a positive number.";
        el.goalError.hidden = false;
        return;
      }
      state.goals.push({
        id: generateId(),
        name,
        targetCents,
        savedCents: savedCents || 0,
        isSample: false,
      });
      saveState();
      el.goalName.value = "";
      el.goalTarget.value = "";
      el.goalInitial.value = "";
      renderGoalsList();
      showToast(`Added goal "${name}"`);
    });

    // Plans: Lent & borrowed
    el.debtForm.addEventListener("submit", (ev) => {
      ev.preventDefault();
      el.debtError.hidden = true;
      const person = el.debtPerson.value.trim().slice(0, 50);
      const amountCents = parseAmountToCents(el.debtAmount.value);
      if (!person || !amountCents) {
        el.debtError.textContent = "Enter a name and a positive amount.";
        el.debtError.hidden = false;
        return;
      }
      state.debts.push({
        id: generateId(),
        direction: el.debtDirection.value === "borrowed" ? "borrowed" : "lent",
        person,
        amountCents,
        note: el.debtNote.value.trim().slice(0, 60),
        date: el.debtDate.value || getTodayStr(),
        settled: false,
      });
      saveState();
      el.debtPerson.value = "";
      el.debtAmount.value = "";
      el.debtNote.value = "";
      renderDebtsList();
      showToast(`Saved entry for ${person}`);
    });

    // Chart mode toggle (Spent vs Cash Flow)
    el.chartModeSpentBtn.addEventListener("click", () => {
      ui.chartMode = "spent";
      renderChart(getPeriodEntries());
    });

    el.chartModeFlowBtn.addEventListener("click", () => {
      ui.chartMode = "cashflow";
      renderChart(getPeriodEntries());
    });

    // Period controls
    el.prevPeriodBtn.addEventListener("click", () => {
      if (ui.period === "all") return;
      ui.period = shiftMonth(ui.period, -1);
      renderAll();
    });

    el.nextPeriodBtn.addEventListener("click", () => {
      if (ui.period === "all") return;
      ui.period = shiftMonth(ui.period, 1);
      renderAll();
    });

    el.periodLabelBtn.addEventListener("click", () => togglePeriodPopover());

    el.monthJumpInput.addEventListener("change", () => {
      if (/^\d{4}-\d{2}$/.test(el.monthJumpInput.value)) {
        ui.period = el.monthJumpInput.value;
        togglePeriodPopover(false);
        renderAll();
      }
    });

    el.thisMonthBtn.addEventListener("click", () => {
      ui.period = toMonthStr(new Date());
      togglePeriodPopover(false);
      renderAll();
    });

    el.allTimeBtn.addEventListener("click", () => {
      ui.period = "all";
      togglePeriodPopover(false);
      renderAll();
    });

    document.addEventListener("click", (ev) => {
      if (!el.periodControl.contains(ev.target)) {
        togglePeriodPopover(false);
      }
    });

    // Sample banner
    el.clearSamplesBannerBtn.addEventListener("click", clearSampleEntries);
    el.dismissSampleBannerBtn.addEventListener("click", () => {
      state.settings.sampleBannerDismissed = true;
      saveState();
      renderSampleBanner();
    });

    // Quick add form
    el.typeExpenseBtn.addEventListener("click", () => setQuickType("expense"));
    el.typeIncomeBtn.addEventListener("click", () => setQuickType("income"));
    el.setTodayBtn.addEventListener("click", () => {
      el.entryDate.value = getTodayStr();
    });
    el.setYesterdayBtn.addEventListener("click", () => {
      el.entryDate.value = getOffsetDateStr(-1);
    });
    el.quickAddForm.addEventListener("submit", handleQuickAddSubmit);

    // Filters
    el.searchInput.addEventListener("input", () => {
      ui.searchQuery = el.searchInput.value;
      renderDailyLog(getPeriodEntries());
    });

    document.querySelectorAll("[data-filter-type]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.filterType = btn.dataset.filterType;
        syncFilterTypeButtons();
        renderDailyLog(getPeriodEntries());
      });
    });

    el.filterCategory.addEventListener("change", () => {
      ui.filterCategory = el.filterCategory.value;
      renderDailyLog(getPeriodEntries());
    });

    el.resetFiltersBtn.addEventListener("click", resetFilters);

    // Edit modal
    el.editTypeExpenseBtn.addEventListener("click", () => setEditType("expense"));
    el.editTypeIncomeBtn.addEventListener("click", () => setEditType("income"));
    el.editEntryForm.addEventListener("submit", handleEditSubmit);
    el.deleteInModalBtn.addEventListener("click", () => {
      const id = el.editEntryId.value;
      closeModal(el.editModal);
      deleteEntryWithUndo(id);
    });

    // Settings & footer buttons
    el.openSettingsBtn.addEventListener("click", openSettingsModal);
    el.footerSettingsBtn.addEventListener("click", openSettingsModal);
    el.footerExportBtn.addEventListener("click", exportCsv);

    el.currencySelect.addEventListener("change", () => {
      if (el.currencySelect.value in CURRENCIES) {
        state.settings.currency = el.currencySelect.value;
        saveState();
        renderAll();
        setSettingsStatus(`Currency switched to ${state.settings.currency}.`);
      }
    });

    el.monthlyLimitInput.addEventListener("change", () => {
      const raw = el.monthlyLimitInput.value.trim();
      if (!raw) {
        state.settings.monthlyLimitCents = null;
        saveState();
        renderAll();
        setSettingsStatus("Monthly spending limit cleared.");
        return;
      }
      const cents = parseAmountToCents(raw);
      if (!cents) {
        setSettingsStatus("Enter a valid positive amount for the monthly limit.", true);
        return;
      }
      state.settings.monthlyLimitCents = cents;
      saveState();
      renderAll();
      setSettingsStatus(`Monthly limit set to ${formatMoney(cents)}.`);
    });

    el.addCategoryForm.addEventListener("submit", handleAddCategory);
    el.exportCsvBtn.addEventListener("click", exportCsv);
    el.importCsvTriggerBtn.addEventListener("click", () => el.importCsvInput.click());
    el.importCsvInput.addEventListener("change", () => {
      handleImportCsv(el.importCsvInput.files?.[0]);
    });
    el.exportJsonBtn.addEventListener("click", exportJson);
    el.importJsonTriggerBtn.addEventListener("click", () => el.importJsonInput.click());
    el.importJsonInput.addEventListener("change", () => {
      handleImportJson(el.importJsonInput.files?.[0]);
    });

    el.clearSamplesSettingsBtn.addEventListener("click", () => {
      clearSampleEntries();
      setSettingsStatus("Sample entries cleared.");
    });

    el.clearAllBtn.addEventListener("click", () => {
      el.confirmClearAllBox.hidden = false;
    });
    el.cancelClearAllBtn.addEventListener("click", () => {
      el.confirmClearAllBox.hidden = true;
    });
    el.confirmClearAllBtn.addEventListener("click", () => {
      state.entries = [];
      state.settings.sampleBannerDismissed = true;
      recordActivity("delete", "Deleted all entries");
      saveState();
      el.confirmClearAllBox.hidden = true;
      el.clearSamplesSettingsBtn.hidden = true;
      closeModal(el.settingsModal);
      renderAll();
      showToast("All entries deleted");
    });

    // Close modals via close button or backdrop click
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const modal = document.getElementById(btn.dataset.closeModal);
        if (modal) closeModal(modal);
      });
    });

    // Starting balances modal (Cash in hand & UPI / Bank)
    el.openWalletModalBtn.addEventListener("click", openWalletModal);
    el.walletAdjustForm.addEventListener("submit", handleWalletAdjustSubmit);

    // No-spend calendar "View day" jump
    el.heatmapViewDayBtn.addEventListener("click", () => {
      if (!selectedHeatmapDate) return;
      ui.period = selectedHeatmapDate.slice(0, 7);
      ui.view = "log";
      ui.filterType = "all";
      ui.filterCategory = "all";
      ui.searchQuery = selectedHeatmapDate;
      el.searchInput.value = selectedHeatmapDate;
      syncFilterTypeButtons();
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    // Footer & mobile bottom-bar History modal
    el.footerHistoryBtn.addEventListener("click", openHistoryModal);
    el.mobileNavHistory.addEventListener("click", openHistoryModal);
    el.histTabEntriesBtn.addEventListener("click", () => setHistoryMode("entries"));
    el.histTabActivityBtn.addEventListener("click", () => setHistoryMode("activity"));
    el.histSearchInput.addEventListener("input", renderHistoryEntriesList);
    el.clearActivityLogBtn.addEventListener("click", () => {
      state.activityLog = [];
      saveState();
      renderHistoryActivityList();
      showToast("Activity log cleared");
    });

    [el.editModal, el.settingsModal, el.walletModal, el.historyModal].forEach((backdrop) => {
      backdrop.addEventListener("click", (ev) => {
        if (ev.target === backdrop) closeModal(backdrop);
      });
    });

    // Toast undo
    el.toastUndoBtn.addEventListener("click", () => {
      if (typeof ui.undoAction === "function") {
        const fn = ui.undoAction;
        ui.undoAction = null;
        if (ui.toastTimer) clearTimeout(ui.toastTimer);
        el.toast.hidden = true;
        fn();
      }
    });

    // Cloud sync UI controls (Firebase)
    el.footerCloudBtn.addEventListener("click", openSettingsModal);

    const setCloudStatusText = (msg, isError = false) => {
      if (!msg) {
        el.cloudStatusText.hidden = true;
        return;
      }
      el.cloudStatusText.textContent = msg;
      el.cloudStatusText.classList.toggle("is-error", isError);
      el.cloudStatusText.hidden = false;
    };

    const getCloudCreds = () => {
      const email = el.cloudEmail.value.trim();
      const password = el.cloudPassword.value;
      if (!email) {
        setCloudStatusText("Please enter your email address.", true);
        el.cloudEmail.focus();
        return null;
      }
      if (!password || password.length < 6) {
        setCloudStatusText("Password must be at least 6 characters.", true);
        el.cloudPassword.focus();
        return null;
      }
      return { email, password };
    };

    el.cloudAuthForm.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      if (!window.DaybookCloud) {
        setCloudStatusText("Cloud sync is unavailable right now. Use offline mode.", true);
        return;
      }
      const creds = getCloudCreds();
      if (!creds) return;
      el.cloudSignInBtn.disabled = true;
      setCloudStatusText("Signing in…");
      const res = await window.DaybookCloud.signIn(creds.email, creds.password);
      el.cloudSignInBtn.disabled = false;
      if (res.ok) {
        el.cloudPassword.value = "";
      } else {
        setCloudStatusText(res.error, true);
      }
    });

    el.cloudSignUpBtn.addEventListener("click", async () => {
      if (!window.DaybookCloud) {
        setCloudStatusText("Cloud sync is unavailable right now. Use offline mode.", true);
        return;
      }
      const creds = getCloudCreds();
      if (!creds) return;
      el.cloudSignUpBtn.disabled = true;
      setCloudStatusText("Creating account…");
      const res = await window.DaybookCloud.signUp(creds.email, creds.password);
      el.cloudSignUpBtn.disabled = false;
      if (res.ok) {
        el.cloudPassword.value = "";
        showToast("Account created — cloud sync enabled");
      } else {
        setCloudStatusText(res.error, true);
      }
    });

    el.cloudResetBtn.addEventListener("click", async () => {
      const email = el.cloudEmail.value.trim();
      if (!email) {
        setCloudStatusText("Type your email first, then tap Forgot password.", true);
        el.cloudEmail.focus();
        return;
      }
      if (!window.DaybookCloud) return;
      const res = await window.DaybookCloud.resetPassword(email);
      setCloudStatusText(res.ok ? res.message : res.error, !res.ok);
    });

    el.cloudSignOutBtn.addEventListener("click", async () => {
      if (!window.DaybookCloud) return;
      await window.DaybookCloud.signOut();
      showToast("Signed out — local entries remain on this device");
    });

    el.cloudUploadBtn.addEventListener("click", async () => {
      if (!window.DaybookCloud) return;
      await window.DaybookCloud.syncNow();
    });

    el.cloudPullBtn.addEventListener("click", async () => {
      if (!window.DaybookCloud) return;
      await window.DaybookCloud.pullCloud();
    });

    // Offline status & cache refresh
    el.refreshCacheBtn.addEventListener("click", () => {
      if (typeof navigator !== "undefined" && navigator.serviceWorker && navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({ type: "REFRESH_CACHE" });
        setSettingsStatus("Offline cache refreshed.");
      } else if (offlineCacheMode === "direct") {
        setSettingsStatus("Running directly from your folder — already works offline.");
      } else {
        setSettingsStatus("Offline cache is preparing. Try again in a moment.");
      }
    });

    if (typeof window.addEventListener === "function") {
      window.addEventListener("online", () => {
        updateOfflineStatusUI();
        showToast("Back online");
      });
      window.addEventListener("offline", () => {
        updateOfflineStatusUI();
        showToast("Offline mode — entries still save on this device");
      });
    }

    // PWA install prompt & Android launcher shortcuts
    el.installBannerBtn.addEventListener("click", triggerInstallPrompt);
    el.installAppBtn.addEventListener("click", triggerInstallPrompt);
    el.dismissInstallBannerBtn.addEventListener("click", () => {
      installBannerDismissed = true;
      el.installBanner.hidden = true;
    });

    if (typeof window.addEventListener === "function") {
      window.addEventListener("beforeinstallprompt", (ev) => {
        ev.preventDefault();
        deferredInstallPrompt = ev;
        el.installAppBtn.hidden = false;
        if (!installBannerDismissed) {
          el.installBanner.hidden = false;
        }
      });

      window.addEventListener("appinstalled", () => {
        deferredInstallPrompt = null;
        el.installAppBtn.hidden = true;
        el.installBanner.hidden = true;
        showToast("Daybook installed");
      });

      window.addEventListener("hashchange", applyHashRoute);
    }

    // Gentle keyboard shortcuts
    document.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") {
        const botModalEl = document.getElementById("botModal");
        if (botModalEl && !botModalEl.hidden) closeModal(botModalEl);
        else if (!el.historyModal.hidden) closeModal(el.historyModal);
        else if (!el.walletModal.hidden) closeModal(el.walletModal);
        else if (!el.editModal.hidden) closeModal(el.editModal);
        else if (!el.settingsModal.hidden) closeModal(el.settingsModal);
        else if (!el.periodPopover.hidden) togglePeriodPopover(false);
        return;
      }

      const tag = document.activeElement?.tagName;
      const isTyping = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      const botOpen = (() => {
        const bm = document.getElementById("botModal");
        return bm ? !bm.hidden : false;
      })();
      const modalOpen = !el.editModal.hidden || !el.settingsModal.hidden || !el.walletModal.hidden || !el.historyModal.hidden || botOpen;
      if (isTyping || modalOpen || ev.ctrlKey || ev.metaKey || ev.altKey) return;

      if (ev.key === "n" || ev.key === "N") {
        ev.preventDefault();
        focusQuickAdd();
      } else if (ev.key === "/") {
        ev.preventDefault();
        if (ui.view !== "log") {
          ui.view = "log";
          renderAll();
        }
        el.searchInput.focus();
      }
    });
  }

  /* ---------------- Offline Status & Init ---------------- */
  function updateOfflineStatusUI() {
    const online = typeof navigator === "undefined" || navigator.onLine !== false;
    el.offlineStatusPill.classList.toggle("is-offline", !online);
    if (!online) {
      el.offlineStatusText.textContent = "Offline · Saved on device";
      el.offlineConnState.textContent = "Offline";
    } else if (offlineCacheMode === "active") {
      el.offlineStatusText.textContent = "Ready offline · Saved locally";
      el.offlineConnState.textContent = "Online";
    } else {
      el.offlineStatusText.textContent = "Saved locally · Works offline";
      el.offlineConnState.textContent = "Online";
    }

    if (offlineCacheMode === "active") {
      el.offlineCacheState.textContent = "Active";
    } else if (offlineCacheMode === "installing") {
      el.offlineCacheState.textContent = "Preparing…";
    } else {
      el.offlineCacheState.textContent = "Local folder";
    }

    el.offlinePersistState.textContent = persistStatus;
  }

  function requestPersistentStorage() {
    if (typeof navigator === "undefined" || !navigator.storage || !navigator.storage.persist) {
      return;
    }
    navigator.storage
      .persisted()
      .then((already) => (already ? true : navigator.storage.persist()))
      .then((granted) => {
        persistStatus = granted ? "Protected" : "Standard";
        updateOfflineStatusUI();
      })
      .catch(() => {});
  }

  function registerServiceWorker() {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
      offlineCacheMode = "direct";
      updateOfflineStatusUI();
      return;
    }
    const isSecureLocal =
      window.location &&
      (window.location.protocol === "https:" ||
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1");
    if (!isSecureLocal) {
      offlineCacheMode = "direct";
      updateOfflineStatusUI();
      return;
    }

    offlineCacheMode = navigator.serviceWorker.controller ? "active" : "installing";
    updateOfflineStatusUI();

    let waitingWorker = null;
    let refreshing = false;

    const showUpdateToast = (worker) => {
      waitingWorker = worker;
      showToast(
        "App update ready",
        () => {
          if (waitingWorker) {
            waitingWorker.postMessage({ type: "SKIP_WAITING" });
          }
        },
        "Update"
      );
    };

    navigator.serviceWorker
      .register("./sw.js")
      .then((reg) => {
        if (reg.active) {
          offlineCacheMode = "active";
          updateOfflineStatusUI();
        }
        if (reg.waiting && navigator.serviceWorker.controller) {
          showUpdateToast(reg.waiting);
        }
        reg.addEventListener("updatefound", () => {
          const worker = reg.installing;
          if (!worker) return;
          worker.addEventListener("statechange", () => {
            if (worker.state === "installed" && navigator.serviceWorker.controller) {
              showUpdateToast(worker);
            } else if (worker.state === "activated") {
              offlineCacheMode = "active";
              updateOfflineStatusUI();
            }
          });
        });
      })
      .catch(() => {
        offlineCacheMode = "direct";
        updateOfflineStatusUI();
      });

    navigator.serviceWorker.addEventListener("controllerchange", () => {
      offlineCacheMode = "active";
      updateOfflineStatusUI();
      if (waitingWorker && !refreshing) {
        refreshing = true;
        window.location.reload();
      }
    });
  }

  /* ---------------- Install Prompt & Hash Shortcuts ---------------- */
  let deferredInstallPrompt = null;
  let installBannerDismissed = false;

  function triggerInstallPrompt() {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    deferredInstallPrompt.userChoice
      .then((choice) => {
        if (choice && choice.outcome === "accepted") {
          el.installBanner.hidden = true;
          el.installAppBtn.hidden = true;
        }
        deferredInstallPrompt = null;
      })
      .catch(() => {});
  }

  function applyHashRoute() {
    const hash = (window.location && window.location.hash ? window.location.hash : "").toLowerCase();
    if (hash === "#summary") {
      ui.view = "summary";
      renderAll();
    } else if (hash === "#plans") {
      ui.view = "plans";
      renderAll();
    } else if (hash === "#add") {
      ui.view = "log";
      renderAll();
      setTimeout(() => focusQuickAdd(), 120);
    } else if (hash === "#log") {
      ui.view = "log";
      renderAll();
    }
  }

  function recoverFromIdbIfNeeded() {
    if (hadLocalStorage) return;
    if (!idbSupported) {
      saveState(true);
      return;
    }
    readIdbSnapshot()
      .then((raw) => {
        if (raw) {
          try {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === "object" && Array.isArray(parsed.entries)) {
              state = normalizeStateObject(parsed);
              saveState(true);
              renderAll();
              showToast("Restored your offline data");
              return;
            }
          } catch {
            // Fall through to persisting initial default state
          }
        }
        saveState();
      })
      .catch(() => {
        saveState(true);
      });
  }

  /* ---------------- Bridge for Optional Firebase Cloud Sync ---------------- */
  window.DaybookBridge = {
    getStateSnapshot() {
      return { state, updatedAt: localUpdatedAt };
    },
    applyRemoteState(remoteState, remoteUpdatedAt) {
      state = normalizeStateObject(remoteState);
      if (Number.isFinite(remoteUpdatedAt) && remoteUpdatedAt > 0) {
        localUpdatedAt = remoteUpdatedAt;
      }
      saveState(false, true);
      renderAll();
    },
    setCloudUser(user) {
      const signedIn = Boolean(user);
      el.cloudAuthForm.hidden = signedIn;
      el.cloudSignedInBox.hidden = !signedIn;
      if (signedIn) {
        el.cloudUserEmail.textContent = user.email || "Account";
      } else {
        el.cloudBadge.textContent = "Local only";
        el.cloudBadge.className = "cloud-badge";
        el.footerCloudBtn.textContent = "Cloud: Off";
      }
    },
    notifyCloudStatus(statusKey, message, isError = false) {
      if (message) {
        el.cloudStatusText.textContent = message;
        el.cloudStatusText.classList.toggle("is-error", Boolean(isError));
        el.cloudStatusText.hidden = false;
      }
      el.cloudBadge.classList.remove("is-synced", "is-error");
      if (statusKey === "synced") {
        el.cloudBadge.textContent = "Synced";
        el.cloudBadge.classList.add("is-synced");
        el.footerCloudBtn.textContent = "Cloud: Synced";
      } else if (statusKey === "syncing" || statusKey === "connecting") {
        el.cloudBadge.textContent = "Syncing…";
        el.footerCloudBtn.textContent = "Cloud: Syncing…";
      } else if (statusKey === "error") {
        el.cloudBadge.textContent = "Sync issue";
        el.cloudBadge.classList.add("is-error");
        el.footerCloudBtn.textContent = "Cloud: Issue";
      } else if (statusKey === "offline") {
        el.cloudBadge.textContent = "Offline";
        el.footerCloudBtn.textContent = "Cloud: Offline";
      } else {
        el.cloudBadge.textContent = "Local only";
        el.footerCloudBtn.textContent = "Cloud: Off";
      }
    },
  };

  /* ---------------- Bridge for Daybook Bot (Option A) ---------------- */
  window.DaybookBotAPI = {
    getContext() {
      const today = getTodayStr();
      const monthStr = toMonthStr(new Date());
      const prevMonthStr = shiftMonth(monthStr, -1);
      const wallet = computeWalletBalances();
      const dueRecurring = state.recurring.filter((r) => isRecurringDue(r));
      return {
        state,
        view: ui.view,
        period: ui.period,
        today,
        yesterday: getOffsetDateStr(-1),
        monthStr,
        prevMonthStr,
        currency: state.settings.currency,
        wallet,
        dueRecurring,
        monthEntries: state.entries.filter((e) => e.date.startsWith(monthStr)),
        prevMonthEntries: state.entries.filter((e) => e.date.startsWith(prevMonthStr)),
        periodEntries: getPeriodEntries(),
      };
    },
    formatMoney,
    formatMonthTitle,
    formatShortDay,
    getCategoryColor,
    getCategories,
    computeTotals,
    addEntry({ type, amountCents, note, category, method, date }) {
      const entry = {
        id: generateId(),
        type: type === "income" ? "income" : "expense",
        amountCents: Math.round(amountCents),
        note: String(note || "").trim().slice(0, 100),
        category: String(category || "Other").trim().slice(0, 30),
        date: date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : getTodayStr(),
        method: PAYMENT_METHODS.includes(method) ? method : "UPI / Bank",
        createdAt: Date.now(),
        isSample: false,
      };
      state.entries.push(entry);
      recordActivity(
        "add",
        `Bot added ${entry.type === "income" ? "+" : "−"}${formatMoney(entry.amountCents)} · ${entry.note || entry.category} (${entry.method})`
      );
      saveState();
      const m = entry.date.slice(0, 7);
      if (ui.period !== "all" && ui.period !== m) ui.period = m;
      renderAll();
      return entry;
    },
    deleteEntryById(id) {
      const idx = state.entries.findIndex((e) => e.id === id);
      if (idx === -1) return false;
      const removed = state.entries[idx];
      state.entries.splice(idx, 1);
      recordActivity("delete", `Undid ${formatMoney(removed.amountCents)} · ${removed.note || removed.category}`, removed);
      saveState();
      renderAll();
      return true;
    },
    transferCashUpi(direction, amountCents) {
      // direction: "withdraw" (UPI -> Cash) | "deposit" (Cash -> UPI)
      const amt = Math.round(amountCents);
      if (!amt || amt <= 0) return null;
      if (direction === "withdraw") {
        state.settings.openingCashCents = (state.settings.openingCashCents || 0) + amt;
        state.settings.openingUpiCents = (state.settings.openingUpiCents || 0) - amt;
        recordActivity("edit", `Transfer UPI / Bank → Cash in hand · ${formatMoney(amt)}`);
      } else {
        state.settings.openingCashCents = (state.settings.openingCashCents || 0) - amt;
        state.settings.openingUpiCents = (state.settings.openingUpiCents || 0) + amt;
        recordActivity("edit", `Transfer Cash in hand → UPI / Bank · ${formatMoney(amt)}`);
      }
      saveState();
      renderAll();
      return computeWalletBalances();
    },
    logRecurring(recId) {
      logRecurringNow(recId);
    },
    openEdit(id) {
      const bm = document.getElementById("botModal");
      if (bm) bm.hidden = true;
      openEditModal(id);
    },
    goToView(viewName, filterCategory = null) {
      const bm = document.getElementById("botModal");
      if (bm) bm.hidden = true;
      ui.view = viewName === "summary" || viewName === "plans" ? viewName : "log";
      if (filterCategory) {
        ui.filterType = "expense";
        ui.filterCategory = filterCategory;
        ui.searchQuery = "";
        el.searchInput.value = "";
        syncFilterTypeButtons();
      }
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
  };

  function init() {
    el.entryDate.value = getTodayStr();
    el.debtDate.value = getTodayStr();
    populateRecDayOptions();
    populateSelectOptions(el.recCategory, getCategories("expense"));
    setQuickType("expense");
    bindEvents();
    renderAll();
    applyHashRoute();
    updateOfflineStatusUI();
    recoverFromIdbIfNeeded();
    requestPersistentStorage();
    registerServiceWorker();
  }

  init();
})();
