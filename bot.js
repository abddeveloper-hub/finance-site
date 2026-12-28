(() => {
  "use strict";

  const api = () => window.DaybookBotAPI || null;

  const fab = document.getElementById("botFabBtn");
  const modal = document.getElementById("botModal");
  const messagesEl = document.getElementById("botMessages");
  const clearBtn = document.getElementById("botClearChatBtn");
  const form = document.getElementById("botChatForm");
  const input = document.getElementById("botChatInput");
  const micBtn = document.getElementById("botMicBtn");
  const chipsBar = document.getElementById("botChipsBar");
  const statusSubtitle = document.getElementById("botStatusSubtitle");
  const peekWrap = document.getElementById("botPeekWrap");
  const peekText = document.getElementById("botPeekText");
  const peekActionBtn = document.getElementById("botPeekActionBtn");
  const peekDismissBtn = document.getElementById("botPeekDismissBtn");
  const headerAvatar = document.getElementById("botHeaderAvatar");
  const tourBtn = document.getElementById("botTourBtn");
  const roamerLayer = document.getElementById("botRoamerLayer");
  const roamerActor = document.getElementById("botRoamerActor");
  const roamerCard = document.getElementById("botRoamerCard");
  const roamerStep = document.getElementById("botRoamerStep");
  const roamerTitle = document.getElementById("botRoamerTitle");
  const roamerText = document.getElementById("botRoamerText");
  const roamerOptions = document.getElementById("botRoamerOptions");
  const roamerAskForm = document.getElementById("botRoamerAskForm");
  const roamerAskInput = document.getElementById("botRoamerAskInput");
  const roamerFooter = document.getElementById("botRoamerFooter");
  const roamerCloseBtn = document.getElementById("botRoamerCloseBtn");

  const WELCOME_KEY = "daybook_bot_welcomed_v1";
  let tourActive = false;
  let tourStepIdx = 0;
  let spotlightEl = null;

  if (!fab || !modal || !messagesEl || !form || !input) return;

  let initialized = false;
  let recognition = null;
  let isListening = false;
  let peekTimer = null;
  let peekHideTimer = null;
  let peekSnoozeUntil = 0;
  let pendingPeekPrompt = null;
  let tipCursor = 0;

  const AUTO_CATEGORY_RULES = [
    { type: "income", cat: "Salary", words: ["salary", "payroll", "paycheck", "wage", "stipend"] },
    { type: "income", cat: "Freelance", words: ["freelance", "client", "project", "gig", "commission", "design"] },
    { type: "income", cat: "Gift", words: ["gift", "bonus", "pocket money", "prize", "cashback"] },
    { type: "income", cat: "Refund", words: ["refund", "return", "reimbursement", "cash back"] },
    { type: "expense", cat: "Food", words: ["food", "lunch", "dinner", "breakfast", "tea", "coffee", "snack", "snacks", "swiggy", "zomato", "milk", "bread", "groceries", "grocery", "vegetable", "vegetables", "fruit", "fruits", "restaurant", "cafe", "pizza", "burger", "biryani", "chai", "meal", "water"] },
    { type: "expense", cat: "Transport", words: ["auto", "cab", "uber", "ola", "rapido", "taxi", "bus", "metro", "train", "flight", "fuel", "petrol", "diesel", "parking", "toll", "ride", "commute", "ticket"] },
    { type: "expense", cat: "Bills", words: ["bill", "electricity", "power", "water bill", "internet", "wifi", "broadband", "recharge", "mobile", "phone bill", "gas", "subscription", "netflix", "spotify", "emi", "insurance"] },
    { type: "expense", cat: "Home", words: ["rent", "repair", "cleaning", "laundry", "maid", "furniture", "appliance", "kitchen", "household", "home"] },
    { type: "expense", cat: "Shopping", words: ["shop", "shopping", "clothes", "shirt", "shoes", "amazon", "flipkart", "myntra", "bag", "watch", "book", "books", "electronics", "charger", "phone", "laptop", "mall"] },
    { type: "expense", cat: "Health", words: ["medicine", "medicines", "pharmacy", "doctor", "hospital", "clinic", "checkup", "dentist", "gym", "fitness", "health", "tablet"] },
    { type: "expense", cat: "Fun", words: ["movie", "cinema", "game", "gaming", "party", "trip", "travel", "hotel", "concert", "outing", "fun", "netflix", "hangout"] },
  ];

  /* ---------------- Safe DOM Helpers ---------------- */
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function createMiniAvatar() {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 28 28");
    svg.setAttribute("width", "26");
    svg.setAttribute("height", "26");
    svg.setAttribute("class", "bot-msg-avatar");
    svg.setAttribute("aria-hidden", "true");

    const bg = document.createElementNS(ns, "circle");
    bg.setAttribute("cx", "14");
    bg.setAttribute("cy", "14");
    bg.setAttribute("r", "13.5");
    bg.setAttribute("fill", "var(--accent)");

    const e1 = document.createElementNS(ns, "circle");
    e1.setAttribute("cx", "10");
    e1.setAttribute("cy", "14");
    e1.setAttribute("r", "2.2");
    e1.setAttribute("fill", "#ffffff");

    const e2 = document.createElementNS(ns, "circle");
    e2.setAttribute("cx", "18");
    e2.setAttribute("cy", "14");
    e2.setAttribute("r", "2.2");
    e2.setAttribute("fill", "#10b981");

    svg.appendChild(bg);
    svg.appendChild(e1);
    svg.appendChild(e2);
    return svg;
  }

  function scrollBottom() {
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function appendUserBubble(text) {
    const row = el("div", "bot-msg-row is-user");
    const bubble = el("div", "bot-bubble is-user", text);
    row.appendChild(bubble);
    messagesEl.appendChild(row);
    scrollBottom();
  }

  function appendBotText(text) {
    const row = el("div", "bot-msg-row");
    row.appendChild(createMiniAvatar());
    row.appendChild(el("div", "bot-bubble", text));
    messagesEl.appendChild(row);
    scrollBottom();
  }

  function appendBotCard(cardNode) {
    const row = el("div", "bot-msg-row");
    row.appendChild(createMiniAvatar());
    cardNode.classList.add("bot-bubble", "is-card");
    row.appendChild(cardNode);
    messagesEl.appendChild(row);
    scrollBottom();
    nodHeaderAvatar();
  }

  function nodHeaderAvatar() {
    if (!headerAvatar) return;
    headerAvatar.classList.remove("is-nodding");
    void headerAvatar.offsetWidth;
    headerAvatar.classList.add("is-nodding");
  }

  function hopFab() {
    fab.classList.remove("is-happy");
    void fab.offsetWidth;
    fab.classList.add("is-happy");
    setTimeout(() => fab.classList.remove("is-happy"), 680);
  }

  function isPeekAllowed() {
    const a = api();
    const ctx = a ? a.getContext() : null;
    if (ctx && ctx.state && ctx.state.settings && ctx.state.settings.botPeekEnabled === false) {
      return false;
    }
    if (typeof document !== "undefined" && document.hidden) return false;
    if (!modal.hidden || tourActive) return false;
    // Pause while any other modal is open
    const otherIds = ["editModal", "settingsModal", "walletModal", "historyModal"];
    for (const id of otherIds) {
      const m = document.getElementById(id);
      if (m && !m.hidden) return false;
    }
    return true;
  }

  function hidePeekBubble() {
    if (peekHideTimer) {
      clearTimeout(peekHideTimer);
      peekHideTimer = null;
    }
    if (peekWrap) {
      peekWrap.classList.remove("is-visible");
      peekWrap.setAttribute("aria-hidden", "true");
    }
    fab.classList.remove("is-peeking");
  }

  function pickSmartPeek() {
    const a = api();
    if (!a) return { text: "Need any help logging today?", prompt: null };
    const ctx = a.getContext();
    const view = ctx.view || "log";
    if (view === "summary") {
      return { text: "Want a quick monthly recap?", prompt: "compare last month" };
    }
    if (view === "plans") {
      if (ctx.dueRecurring.length > 0) {
        return {
          text: `${ctx.dueRecurring.length} bill${ctx.dueRecurring.length === 1 ? "" : "s"} due — log now?`,
          prompt: "bills due",
        };
      }
      return { text: "Want to check bills or savings?", prompt: "bills due" };
    }

    const todaySpent = ctx.monthEntries
      .filter((e) => e.type === "expense" && e.date === ctx.today)
      .reduce((s, e) => s + e.amountCents, 0);

    const pool = [
      { text: "Need any help logging today?", prompt: null },
      { text: "Tip: say 'spent 150 lunch cash'", prompt: "help" },
      { text: "ATM visit? Try 'withdrew 2000'", prompt: "wallet split" },
      { text: "See your Cash vs. UPI split?", prompt: "wallet split" },
    ];
    if (ctx.dueRecurring.length > 0) {
      pool.unshift({
        text: `${ctx.dueRecurring.length} bill${ctx.dueRecurring.length === 1 ? "" : "s"} due — want to log?`,
        prompt: "bills due",
      });
    } else if (todaySpent === 0) {
      pool.unshift({ text: "No spending today — nice!", prompt: "spent today" });
    }
    const chosen = pool[tipCursor % pool.length];
    tipCursor += 1;
    return chosen;
  }

  function triggerPeek(customText = null, customPrompt = null, durationMs = 6200) {
    if (!peekWrap || !peekText || !isPeekAllowed()) return;
    if (!customText && Date.now() < peekSnoozeUntil) return;

    const chosen = customText ? { text: customText, prompt: customPrompt } : pickSmartPeek();
    pendingPeekPrompt = chosen.prompt || null;
    peekText.textContent = chosen.text;

    peekWrap.classList.add("is-visible");
    peekWrap.setAttribute("aria-hidden", "false");
    fab.classList.add("is-peeking");

    if (peekHideTimer) clearTimeout(peekHideTimer);
    peekHideTimer = setTimeout(hidePeekBubble, durationMs);
  }

  function scheduleNextPeek(delayMs = 42000) {
    if (peekTimer) clearTimeout(peekTimer);
    peekTimer = setTimeout(() => {
      triggerPeek();
      scheduleNextPeek(42000);
    }, delayMs);
  }

  window.DaybookBotNotify = (eventName, message = "") => {
    if (eventName === "saved") {
      hopFab();
      if (isPeekAllowed() && Date.now() >= peekSnoozeUntil) {
        triggerPeek(message || "Saved! Need anything else?", null, 4200);
      }
    } else if (eventName === "peek_now") {
      peekSnoozeUntil = 0;
      triggerPeek("Tips are back on! Need any help?", null, 4500);
    } else if (eventName === "hide_peek") {
      hidePeekBubble();
    }
  };

  function showTypingThen(fn) {
    const reduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      fn();
      return;
    }
    const row = el("div", "bot-msg-row");
    row.appendChild(createMiniAvatar());
    const t = el("div", "bot-bubble bot-typing");
    t.appendChild(el("span"));
    t.appendChild(el("span"));
    t.appendChild(el("span"));
    row.appendChild(t);
    messagesEl.appendChild(row);
    scrollBottom();
    setTimeout(() => {
      row.remove();
      fn();
    }, 170);
  }

  /* ---------------- Rich Bot Card Builders ---------------- */
  function greetingText() {
    const hr = new Date().getHours();
    if (hr < 12) return "Good morning";
    if (hr < 17) return "Good afternoon";
    return "Good evening";
  }

  function buildGreetingCard() {
    const a = api();
    if (!a) return el("div", "", "Hi! Ask me about your entries.");
    const ctx = a.getContext();
    const card = el("div");
    card.appendChild(el("div", "bot-card-eyebrow", "Live Snapshot"));
    card.appendChild(el("div", "bot-card-heading", `${greetingText()}! Here is your daybook.`));

    const grid = el("div", "bot-pulse-grid");
    const addStat = (label, value, cls = "") => {
      const box = el("div", "bot-stat-box");
      box.appendChild(el("span", "bot-stat-label", label));
      box.appendChild(el("span", `bot-stat-val bot-sensitive ${cls}`, value));
      grid.appendChild(box);
    };
    addStat("Balance", a.formatMoney(ctx.wallet.totalCents), ctx.wallet.totalCents < 0 ? "is-out" : "");
    addStat("Cash", a.formatMoney(ctx.wallet.cashCents), ctx.wallet.cashCents < 0 ? "is-out" : "");
    addStat("UPI", a.formatMoney(ctx.wallet.upiCents), ctx.wallet.upiCents < 0 ? "is-out" : "");
    card.appendChild(grid);

    const todaySpent = ctx.monthEntries
      .filter((e) => e.type === "expense" && e.date === ctx.today)
      .reduce((s, e) => s + e.amountCents, 0);
    const dueCount = ctx.dueRecurring.length;

    const tips = [];
    if (todaySpent === 0) tips.push("No spending logged yet today.");
    else tips.push(`Spent ${a.formatMoney(todaySpent)} so far today.`);
    if (dueCount > 0) tips.push(`${dueCount} recurring ${dueCount === 1 ? "bill is" : "bills are"} due.`);
    else tips.push('Try typing "spent 150 lunch cash" or "withdrew 2000 atm".');
    card.appendChild(el("div", "bot-card-sub bot-sensitive", tips.join(" ")));

    return card;
  }

  function buildReceiptCard(entry, walletAfter) {
    const a = api();
    const card = el("div");
    card.appendChild(el("div", "bot-card-eyebrow is-saved", "Saved"));

    const top = el("div", "bot-receipt-top");
    top.appendChild(el("div", "bot-card-heading", entry.note || entry.category));
    const amt = el(
      "div",
      `bot-receipt-amt bot-sensitive ${entry.type === "income" ? "is-in" : "is-out"}`,
      entry.type === "income"
        ? a.formatMoney(entry.amountCents, { showPlus: true })
        : a.formatMoney(entry.amountCents, { showMinus: true })
    );
    top.appendChild(amt);
    card.appendChild(top);

    const methodLbl = entry.method === "Cash" ? "Cash in hand" : entry.method;
    const balanceHint =
      entry.method === "Cash"
        ? `Cash left: ${a.formatMoney(walletAfter.cashCents)}`
        : entry.method === "UPI / Bank"
          ? `UPI left: ${a.formatMoney(walletAfter.upiCents)}`
          : `Balance: ${a.formatMoney(walletAfter.totalCents)}`;
    card.appendChild(el("div", "bot-card-sub bot-sensitive", `${entry.category} · ${methodLbl} · ${entry.date} · ${balanceHint}`));

    const actions = el("div", "bot-card-actions");
    const undoBtn = el("button", "bot-action-link", "Undo entry");
    undoBtn.type = "button";
    undoBtn.addEventListener("click", () => {
      if (a.deleteEntryById(entry.id)) {
        undoBtn.disabled = true;
        undoBtn.textContent = "Undone";
        editBtn.disabled = true;
      }
    });
    const editBtn = el("button", "bot-action-link is-muted", "Edit details");
    editBtn.type = "button";
    editBtn.addEventListener("click", () => a.openEdit(entry.id));

    actions.appendChild(undoBtn);
    actions.appendChild(editBtn);
    card.appendChild(actions);
    return card;
  }

  function buildTransferCard(direction, amountCents, walletAfter) {
    const a = api();
    const card = el("div");
    card.appendChild(el("div", "bot-card-eyebrow is-transfer", "Transfer · Not counted as spent"));

    const label = direction === "withdraw" ? "UPI / Bank  →  Cash in hand" : "Cash in hand  →  UPI / Bank";
    const row = el("div", "bot-transfer-row");
    row.appendChild(el("span", "", label));
    row.appendChild(el("span", "bot-sensitive", a.formatMoney(amountCents)));
    card.appendChild(row);

    card.appendChild(
      el(
        "div",
        "bot-card-sub bot-sensitive",
        `Now Cash: ${a.formatMoney(walletAfter.cashCents)} · UPI: ${a.formatMoney(walletAfter.upiCents)} · Total balance unchanged.`
      )
    );

    const actions = el("div", "bot-card-actions");
    const undoBtn = el("button", "bot-action-link", "Undo transfer");
    undoBtn.type = "button";
    undoBtn.addEventListener("click", () => {
      a.transferCashUpi(direction === "withdraw" ? "deposit" : "withdraw", amountCents);
      undoBtn.disabled = true;
      undoBtn.textContent = "Undone";
    });
    actions.appendChild(undoBtn);
    card.appendChild(actions);
    return card;
  }

  function buildWalletCard() {
    const a = api();
    const ctx = a.getContext();
    const w = ctx.wallet;
    const card = el("div");
    card.appendChild(el("div", "bot-card-eyebrow", "Live Wallet Split"));
    card.appendChild(el("div", "bot-card-heading bot-sensitive", `Total balance: ${a.formatMoney(w.totalCents)}`));

    const grid = el("div", "bot-pulse-grid");
    grid.style.gridTemplateColumns = w.otherCents !== 0 ? "repeat(3, minmax(0, 1fr))" : "repeat(2, minmax(0, 1fr))";
    const addBox = (lbl, val) => {
      const box = el("div", "bot-stat-box");
      box.appendChild(el("span", "bot-stat-label", lbl));
      box.appendChild(el("span", `bot-stat-val bot-sensitive ${val < 0 ? "is-out" : ""}`, a.formatMoney(val)));
      grid.appendChild(box);
    };
    addBox("Cash in hand", w.cashCents);
    addBox("UPI / Bank", w.upiCents);
    if (w.otherCents !== 0) addBox("Card / Other", w.otherCents);
    card.appendChild(grid);

    const actions = el("div", "bot-card-actions");
    const btn = el("button", "bot-action-link", "Open Daily Log");
    btn.type = "button";
    btn.addEventListener("click", () => a.goToView("log"));
    actions.appendChild(btn);
    card.appendChild(actions);
    return card;
  }

  function buildCategoryCard(focusCat = null) {
    const a = api();
    const ctx = a.getContext();
    const expenses = ctx.periodEntries.filter((e) => e.type === "expense");
    const card = el("div");
    card.appendChild(el("div", "bot-card-eyebrow", a.formatMonthTitle(ctx.period)));

    if (expenses.length === 0) {
      card.appendChild(el("div", "bot-card-sub", "No expenses logged in this period yet."));
      return card;
    }

    if (focusCat) {
      const match = expenses.filter((e) => e.category.toLowerCase() === focusCat.toLowerCase());
      const sum = match.reduce((s, e) => s + e.amountCents, 0);
      card.appendChild(el("div", "bot-card-heading bot-sensitive", `${focusCat}: ${a.formatMoney(sum)}`));
      card.appendChild(el("div", "bot-card-sub", `${match.length} ${match.length === 1 ? "entry" : "entries"} in ${a.formatMonthTitle(ctx.period)}.`));
      const actions = el("div", "bot-card-actions");
      const btn = el("button", "bot-action-link", `Filter log to ${focusCat} →`);
      btn.type = "button";
      btn.addEventListener("click", () => a.goToView("log", focusCat));
      actions.appendChild(btn);
      card.appendChild(actions);
      return card;
    }

    const total = expenses.reduce((s, e) => s + e.amountCents, 0);
    const byCat = new Map();
    for (const e of expenses) {
      byCat.set(e.category, (byCat.get(e.category) || 0) + e.amountCents);
    }
    const sorted = [...byCat.entries()].sort((x, y) => y[1] - x[1]).slice(0, 4);

    card.appendChild(el("div", "bot-card-heading bot-sensitive", `Spent ${a.formatMoney(total)} total`));

    const bars = el("div", "bot-mini-bars");
    for (const [cat, cents] of sorted) {
      const pct = Math.round((cents / total) * 100);
      const item = el("div", "bot-bar-item");
      const top = el("div", "bot-bar-top");
      top.appendChild(el("span", "", cat));
      top.appendChild(el("span", "bot-sensitive", `${a.formatMoney(cents)} (${pct}%)`));
      const track = el("div", "bot-bar-track");
      const fill = el("div", "bot-bar-fill");
      fill.style.width = `${Math.max(4, pct)}%`;
      fill.style.background = a.getCategoryColor(cat, "expense");
      track.appendChild(fill);
      item.appendChild(top);
      item.appendChild(track);
      bars.appendChild(item);
    }
    card.appendChild(bars);

    const actions = el("div", "bot-card-actions");
    const btn = el("button", "bot-action-link", "Open full charts →");
    btn.type = "button";
    btn.addEventListener("click", () => a.goToView("summary"));
    actions.appendChild(btn);
    card.appendChild(actions);
    return card;
  }

  function buildPeriodSummaryCard(label, entries) {
    const a = api();
    const totals = a.computeTotals(entries);
    const card = el("div");
    card.appendChild(el("div", "bot-card-eyebrow", label));
    card.appendChild(el("div", "bot-card-heading bot-sensitive", `Spent ${a.formatMoney(totals.expenseCents)}`));

    const grid = el("div", "bot-pulse-grid");
    grid.style.gridTemplateColumns = "repeat(2, minmax(0, 1fr))";
    const b1 = el("div", "bot-stat-box");
    b1.appendChild(el("span", "bot-stat-label", "Received"));
    b1.appendChild(el("span", "bot-stat-val is-in bot-sensitive", a.formatMoney(totals.incomeCents)));
    const b2 = el("div", "bot-stat-box");
    b2.appendChild(el("span", "bot-stat-label", "Entries"));
    b2.appendChild(el("span", "bot-stat-val", String(entries.length)));
    grid.appendChild(b1);
    grid.appendChild(b2);
    card.appendChild(grid);

    if (entries.length > 0) {
      const top = [...entries].sort((x, y) => y.amountCents - x.amountCents)[0];
      card.appendChild(el("div", "bot-card-sub bot-sensitive", `Biggest: ${top.note || top.category} (${a.formatMoney(top.amountCents)})`));
    } else {
      card.appendChild(el("div", "bot-card-sub", "No entries recorded for this window."));
    }
    return card;
  }

  function buildCompareCard() {
    const a = api();
    const ctx = a.getContext();
    const cur = a.computeTotals(ctx.monthEntries);
    const prev = a.computeTotals(ctx.prevMonthEntries);
    const card = el("div");
    card.appendChild(el("div", "bot-card-eyebrow", "Month Comparison"));

    if (ctx.prevMonthEntries.length === 0) {
      card.appendChild(el("div", "bot-card-sub", "No previous month data yet to compare against."));
      return card;
    }

    const diff = cur.expenseCents - prev.expenseCents;
    const headline =
      diff === 0
        ? "Spending is identical to last month."
        : diff < 0
          ? `Spent ${a.formatMoney(Math.abs(diff))} less than last month`
          : `Spent ${a.formatMoney(diff)} more than last month`;
    card.appendChild(el("div", "bot-card-heading bot-sensitive", headline));

    const grid = el("div", "bot-pulse-grid");
    grid.style.gridTemplateColumns = "repeat(2, minmax(0, 1fr))";
    const b1 = el("div", "bot-stat-box");
    b1.appendChild(el("span", "bot-stat-label", a.formatMonthTitle(ctx.monthStr)));
    b1.appendChild(el("span", "bot-stat-val is-out bot-sensitive", a.formatMoney(cur.expenseCents)));
    const b2 = el("div", "bot-stat-box");
    b2.appendChild(el("span", "bot-stat-label", a.formatMonthTitle(ctx.prevMonthStr)));
    b2.appendChild(el("span", "bot-stat-val bot-sensitive", a.formatMoney(prev.expenseCents)));
    grid.appendChild(b1);
    grid.appendChild(b2);
    card.appendChild(grid);
    return card;
  }

  function buildBillsCard() {
    const a = api();
    const ctx = a.getContext();
    const card = el("div");
    card.appendChild(el("div", "bot-card-eyebrow", "Recurring Bills & Salary"));

    if (ctx.dueRecurring.length === 0) {
      card.appendChild(el("div", "bot-card-heading", "Nothing due right now"));
      card.appendChild(el("div", "bot-card-sub", "Add monthly bills or salary inside Plans to get reminders here."));
    } else {
      card.appendChild(el("div", "bot-card-heading", `${ctx.dueRecurring.length} item${ctx.dueRecurring.length === 1 ? "" : "s"} due now`));
      for (const r of ctx.dueRecurring) {
        const row = el("div", "bot-transfer-row");
        row.appendChild(el("span", "bot-sensitive", `${r.note} · ${a.formatMoney(r.amountCents)}`));
        const logBtn = el("button", "bot-action-link", "Log now");
        logBtn.type = "button";
        logBtn.addEventListener("click", () => {
          a.logRecurring(r.id);
          logBtn.disabled = true;
          logBtn.textContent = "Logged";
        });
        row.appendChild(logBtn);
        card.appendChild(row);
      }
    }

    const actions = el("div", "bot-card-actions");
    const btn = el("button", "bot-action-link is-muted", "Open Plans →");
    btn.type = "button";
    btn.addEventListener("click", () => a.goToView("plans"));
    actions.appendChild(btn);
    card.appendChild(actions);
    return card;
  }

  function buildDebtsCard() {
    const a = api();
    const ctx = a.getContext();
    const pending = ctx.state.debts.filter((d) => !d.settled);
    let owedToMe = 0;
    let iOwe = 0;
    for (const d of pending) {
      if (d.direction === "lent") owedToMe += d.amountCents;
      else iOwe += d.amountCents;
    }

    const card = el("div");
    card.appendChild(el("div", "bot-card-eyebrow", "Lent & Borrowed"));
    if (pending.length === 0) {
      card.appendChild(el("div", "bot-card-heading", "All settled up"));
      card.appendChild(el("div", "bot-card-sub", "No pending IOUs right now."));
    } else {
      const grid = el("div", "bot-pulse-grid");
      grid.style.gridTemplateColumns = "repeat(2, minmax(0, 1fr))";
      const b1 = el("div", "bot-stat-box");
      b1.appendChild(el("span", "bot-stat-label", "Owed to you"));
      b1.appendChild(el("span", "bot-stat-val is-in bot-sensitive", a.formatMoney(owedToMe)));
      const b2 = el("div", "bot-stat-box");
      b2.appendChild(el("span", "bot-stat-label", "You owe"));
      b2.appendChild(el("span", "bot-stat-val is-out bot-sensitive", a.formatMoney(iOwe)));
      grid.appendChild(b1);
      grid.appendChild(b2);
      card.appendChild(grid);
    }

    const actions = el("div", "bot-card-actions");
    const btn = el("button", "bot-action-link", "Manage in Plans →");
    btn.type = "button";
    btn.addEventListener("click", () => a.goToView("plans"));
    actions.appendChild(btn);
    card.appendChild(actions);
    return card;
  }

  function buildHelpCard() {
    const card = el("div");
    card.appendChild(el("div", "bot-card-eyebrow", "Commands"));
    card.appendChild(el("div", "bot-card-heading", "Things you can say or type"));
    const lines = [
      '• "spent 150 lunch cash"',
      '• "got 5000 salary upi"',
      '• "120+45 groceries" (does math!)',
      '• "withdrew 2000 atm" (UPI → Cash)',
      '• "deposited 500 cash" (Cash → UPI)',
      '• "cash balance?" or "wallet split"',
      '• "spent today" / "yesterday" / "this month"',
      '• "how much on food?" / "top categories"',
      '• "compare last month" / "bills due" / "who owes me"',
    ];
    for (const l of lines) {
      card.appendChild(el("div", "bot-card-sub", l));
    }
    return card;
  }

  /* ---------------- Smart Safe Math Parser ---------------- */
  function parseAmountOrSum(text) {
    // Supports single amounts (e.g. 250, 125.50, 1,500) and simple additions (e.g. 120+45+30)
    const match = text.match(/(?:₹|rs\.?|\$|€|£)?\s*(\d[\d,]*(?:\.\d{1,2})?(?:\s*\+\s*\d[\d,]*(?:\.\d{1,2})?)*)/i);
    if (!match) return null;
    const rawExpr = match[1];
    const parts = rawExpr.split("+").map((p) => Number(p.replace(/,/g, "").trim()));
    if (parts.some((n) => !Number.isFinite(n) || n <= 0)) return null;
    const sum = parts.reduce((acc, n) => acc + n, 0);
    if (sum <= 0 || sum > 999999999) return null;
    return {
      cents: Math.round(sum * 100),
      token: match[0],
    };
  }

  function detectCategory(lowerText, preferredType) {
    for (const rule of AUTO_CATEGORY_RULES) {
      if (preferredType && rule.type !== preferredType) continue;
      if (rule.words.some((w) => new RegExp(`\\b${w.replace(/\s+/g, "\\s+")}\\b`, "i").test(lowerText))) {
        return rule.cat;
      }
    }
    return "Other";
  }

  function detectMethod(lowerText) {
    if (/\b(cash|wallet|pocket|hand)\b/.test(lowerText)) return "Cash";
    if (/\b(card|credit|debit|visa|mastercard)\b/.test(lowerText)) return "Card";
    if (/\b(upi|gpay|phonepe|paytm|bank|neft|imps|online)\b/.test(lowerText)) return "UPI / Bank";
    return "UPI / Bank";
  }

  function handleUserMessage(rawText) {
    const text = String(rawText || "").trim();
    if (!text) return;
    const a = api();
    if (!a) return;

    appendUserBubble(text);
    const lower = text.toLowerCase();

    showTypingThen(() => {
      const ctx = a.getContext();

      // 1. Help
      if (/^(help|commands|what can you do|hi|hello|hey)\b/.test(lower) && !/\d/.test(lower)) {
        appendBotCard(buildHelpCard());
        return;
      }

      // 2. Cash <-> UPI Transfers ("withdrew 2000", "atm 1000", "deposited 500", "upi to cash 500", "cash to upi 500")
      const isWithdraw = /\b(withdraw|withdrew|atm|upi\s+to\s+cash)\b/.test(lower);
      const isDeposit = /\b(deposit|deposited|cash\s+to\s+(upi|bank))\b/.test(lower);
      if (isWithdraw || isDeposit) {
        const parsedAmt = parseAmountOrSum(text);
        if (!parsedAmt) {
          appendBotText('Include an amount — for example: "withdrew 2000 atm" or "deposited 500 cash".');
          return;
        }
        const direction = isWithdraw ? "withdraw" : "deposit";
        const walletAfter = a.transferCashUpi(direction, parsedAmt.cents);
        appendBotCard(buildTransferCard(direction, parsedAmt.cents, walletAfter));
        return;
      }

      // 3. Questions (no logging!)
      const looksLikeQuestion =
        text.endsWith("?") ||
        /\b(how much|balance|wallet|split|compare|bills?|due|recurring|who owes|owed|lent|borrowed|debts?|where did|top categor|summary|total)\b/.test(lower) ||
        (/^(spent|today|yesterday|this week|this month)\b/.test(lower) && !/\d/.test(lower));

      if (looksLikeQuestion && !/^(spent|paid|bought|got|received|earned|add)\s+[\d₹$€£]/i.test(lower)) {
        if (/\b(who owes|owed|lent|borrowed|debts?|iou)\b/.test(lower)) {
          appendBotCard(buildDebtsCard());
          return;
        }
        if (/\b(bills?|due|recurring)\b/.test(lower)) {
          appendBotCard(buildBillsCard());
          return;
        }
        if (/\b(compare|last month|vs)\b/.test(lower)) {
          appendBotCard(buildCompareCard());
          return;
        }
        if (/\b(where did|top categor|breakdown|chart)\b/.test(lower)) {
          appendBotCard(buildCategoryCard(null));
          return;
        }
        if (/\byesterday\b/.test(lower)) {
          const items = ctx.state.entries.filter((e) => e.date === ctx.yesterday);
          appendBotCard(buildPeriodSummaryCard("Yesterday", items));
          return;
        }
        if (/\btoday\b/.test(lower)) {
          const items = ctx.state.entries.filter((e) => e.date === ctx.today);
          appendBotCard(buildPeriodSummaryCard("Today", items));
          return;
        }
        if (/\b(this week|week)\b/.test(lower)) {
          const d = new Date();
          d.setDate(d.getDate() - 6);
          const start = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
          const items = ctx.state.entries.filter((e) => e.date >= start && e.date <= ctx.today);
          appendBotCard(buildPeriodSummaryCard("Last 7 days", items));
          return;
        }
        if (/\b(this month|month|summary)\b/.test(lower)) {
          appendBotCard(buildPeriodSummaryCard(a.formatMonthTitle(ctx.monthStr), ctx.monthEntries));
          return;
        }
        // Specific category lookup?
        const knownCats = [...a.getCategories("expense"), ...a.getCategories("income")];
        const catHit = knownCats.find((c) => lower.includes(c.toLowerCase()));
        if (catHit) {
          appendBotCard(buildCategoryCard(catHit));
          return;
        }
        // Default wallet / balance answer
        if (/\b(cash|upi|bank|balance|wallet|split|how much)\b/.test(lower)) {
          appendBotCard(buildWalletCard());
          return;
        }
      }

      // 4. Quick Log Entry ("spent 150 lunch cash", "got 5000 salary upi", "120+45 groceries")
      const parsedAmt = parseAmountOrSum(text);
      if (parsedAmt) {
        const isIncome = /\b(received|got|earned|salary|income|refund|bonus|credited|won|freelance)\b/.test(lower);
        const type = isIncome ? "income" : "expense";
        const method = detectMethod(lower);
        const date = /\byesterday\b/.test(lower) ? ctx.yesterday : ctx.today;
        const category = detectCategory(lower, type);

        // Build clean note by stripping amount and command filler words
        let note = text
          .replace(parsedAmt.token, " ")
          .replace(/\b(spent|spend|paid|pay|bought|buy|got|received|earned|add|log|record|today|yesterday|cash|in hand|upi|bank|gpay|phonepe|paytm|card|by|via|using|on|for|from|in)\b/gi, " ")
          .replace(/\s+/g, " ")
          .trim();
        if (note.length > 0) {
          note = note.charAt(0).toUpperCase() + note.slice(1);
        } else {
          note = category;
        }

        const entry = a.addEntry({
          type,
          amountCents: parsedAmt.cents,
          note,
          category,
          method,
          date,
        });
        const walletAfter = a.getContext().wallet;
        appendBotCard(buildReceiptCard(entry, walletAfter));
        return;
      }

      // 5. Fallback helper
      appendBotCard(buildHelpCard());
    });
  }

  /* ---------------- Roaming Guided Bot Choreography ---------------- */
  function clearSpotlight() {
    if (spotlightEl && spotlightEl.classList) {
      spotlightEl.classList.remove("bot-spotlight");
    }
    spotlightEl = null;
  }

  function getViewportSize() {
    return {
      w: typeof window !== "undefined" && window.innerWidth ? window.innerWidth : 390,
      h: typeof window !== "undefined" && window.innerHeight ? window.innerHeight : 760,
    };
  }

  function positionActorAndCard(actorX, actorY, cardX, cardY) {
    if (roamerActor) {
      roamerActor.style.transform = `translate(${Math.round(actorX)}px, ${Math.round(actorY)}px) scale(1)`;
    }
    if (roamerCard) {
      roamerCard.style.transform = `translate(${Math.round(cardX)}px, ${Math.round(cardY)}px) scale(1)`;
      roamerCard.classList.add("is-visible");
    }
  }

  function getSafeBounds() {
    const { w, h } = getViewportSize();
    const isMobile = w <= 720;
    return {
      w,
      h,
      isMobile,
      topMin: isMobile ? 64 : 74,
      bottomSafe: isMobile ? h - 88 : h - 24,
      cardW: isMobile ? Math.max(260, w - 24) : Math.min(336, w - 28),
    };
  }

  function placeNearElement(targetEl, preferCenter = false) {
    const b = getSafeBounds();
    const estCardH = preferCenter ? 250 : 180;
    let cardX = b.isMobile ? 12 : Math.max(16, (b.w - b.cardW) / 2);
    let cardY = Math.max(b.topMin, Math.min(b.bottomSafe - estCardH, b.h * 0.34));

    if (!preferCenter && targetEl && typeof targetEl.getBoundingClientRect === "function") {
      if (typeof targetEl.scrollIntoView === "function") {
        targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      const rect = targetEl.getBoundingClientRect();
      if (!b.isMobile) {
        // Sit nicely beside the card or below it
        if (rect.right + b.cardW + 24 < b.w) {
          cardX = rect.right + 16;
          cardY = Math.max(b.topMin, Math.min(b.bottomSafe - estCardH, rect.top + 8));
        } else {
          cardX = Math.max(16, Math.min(b.w - b.cardW - 16, rect.left + (rect.width - b.cardW) / 2));
          cardY =
            rect.bottom + estCardH + 18 < b.bottomSafe
              ? rect.bottom + 14
              : Math.max(b.topMin, rect.top - estCardH - 14);
        }
      } else {
        cardX = 12;
        cardY =
          rect.bottom + estCardH + 14 < b.bottomSafe
            ? rect.bottom + 12
            : Math.max(b.topMin, b.bottomSafe - estCardH - 12);
      }
    }

    const actorX = b.isMobile
      ? Math.max(12, Math.min(b.w - 64, cardX + b.cardW - 58))
      : Math.max(14, Math.min(b.w - 64, cardX - 24));
    const actorY = Math.max(b.topMin - 24, cardY - 34);
    positionActorAndCard(actorX, actorY, cardX, cardY);
  }

  const TOUR_STOPS = [
    {
      step: "1 / 3 · Welcome",
      selector: ".summary-grid",
      title: "Hi! I'm right behind you",
      text: "This is your live Balance, split clearly between Cash in hand and UPI / Bank — always up to date.",
      options: [{ label: "Show my wallet", prompt: "wallet split" }],
    },
    {
      step: "2 / 3 · Quick Log",
      selector: "#quickAddSection",
      title: "Log anything in seconds",
      text: "Use the form here, tap a quick template, or just talk/type to me like \"spent 150 lunch cash\".",
      options: [{ label: "See top categories", prompt: "where did my money go" }],
    },
    {
      step: "3 / 3 · Ask Me",
      center: true,
      title: "What do you need right now?",
      text: "Tap any option below or ask your own question — when you're done, I'll head right back to my corner.",
      askBox: true,
      options: [
        { label: "Wallet split", prompt: "wallet split" },
        { label: "Spent today", prompt: "spent today" },
        { label: "Top categories", prompt: "where did my money go" },
        { label: "Compare month", prompt: "compare last month" },
        { label: "Bills due", prompt: "bills due" },
        { label: "Who owes me?", prompt: "who owes me" },
      ],
    },
  ];

  function renderTourStop(idx) {
    if (!roamerLayer || !roamerCard) return;
    clearSpotlight();
    const stop = TOUR_STOPS[idx];
    if (!stop) {
      dockRoamerHome();
      return;
    }

    tourStepIdx = idx;
    roamerStep.textContent = stop.step;
    roamerTitle.textContent = stop.title;
    roamerText.textContent = stop.text;

    roamerOptions.textContent = "";
    for (const opt of stop.options || []) {
      const btn = el("button", "bot-roamer-opt-btn", opt.label);
      btn.type = "button";
      btn.addEventListener("click", () => {
        dockRoamerHome(() => openBot(opt.prompt));
      });
      roamerOptions.appendChild(btn);
    }

    roamerAskForm.hidden = !stop.askBox;
    if (stop.askBox) roamerAskInput.value = "";

    roamerFooter.textContent = "";
    const skipBtn = el("button", "btn btn-link btn-sm", idx === TOUR_STOPS.length - 1 ? "Done" : "Skip");
    skipBtn.type = "button";
    skipBtn.addEventListener("click", () => dockRoamerHome());
    roamerFooter.appendChild(skipBtn);

    if (idx < TOUR_STOPS.length - 1) {
      const nextBtn = el("button", "btn btn-primary btn-sm", "Next →");
      nextBtn.type = "button";
      nextBtn.addEventListener("click", () => renderTourStop(idx + 1));
      roamerFooter.appendChild(nextBtn);
    }

    const target =
      stop.selector && typeof document.querySelector === "function"
        ? document.querySelector(stop.selector)
        : null;
    if (target && target.classList) {
      target.classList.add("bot-spotlight");
      spotlightEl = target;
    }

    if (roamerActor) {
      roamerActor.classList.toggle("is-curious", idx === 0);
    }

    // Small delay lets smooth scroll settle slightly on mobile
    setTimeout(() => {
      if (tourActive) placeNearElement(target, Boolean(stop.center));
    }, stop.center ? 60 : 180);
  }

  function startRoamerTour() {
    if (!roamerLayer || !roamerActor || !roamerCard) return;
    hidePeekBubble();
    modal.hidden = true;
    const a = api();
    if (a && a.getContext().view !== "log") {
      a.goToView("log");
    }

    tourActive = true;
    roamerLayer.hidden = false;
    roamerActor.classList.remove("is-docking");
    roamerCard.classList.remove("is-visible");
    fab.classList.add("is-dock-hidden");

    const { w, h } = getViewportSize();
    // Stage 1: start hidden just behind the right edge of the screen
    roamerActor.style.transform = `translate(${Math.round(w + 60)}px, ${Math.round(h * 0.42)}px) scale(0.85)`;
    roamerCard.style.transform = `translate(${Math.round(w + 20)}px, ${Math.round(h * 0.45)}px) scale(0.95)`;

    // Smoothly emerge from behind the right edge, then move to stop 1
    setTimeout(() => {
      if (!tourActive) return;
      roamerActor.style.transform = `translate(${Math.round(w - 74)}px, ${Math.round(h * 0.36)}px) scale(1.05)`;
      roamerActor.classList.add("is-curious");
      setTimeout(() => {
        if (tourActive) renderTourStop(0);
      }, 420);
    }, 60);
  }

  function dockRoamerHome(afterDockFn = null) {
    if (!tourActive || !roamerLayer || !roamerActor || !roamerCard) {
      if (afterDockFn) afterDockFn();
      return;
    }
    tourActive = false;
    clearSpotlight();
    roamerCard.classList.remove("is-visible");
    roamerActor.classList.add("is-docking");

    // Glide straight back to the exact resting corner point of #botFabBtn
    let targetX = getViewportSize().w - 72;
    let targetY = getViewportSize().h - 110;
    if (typeof fab.getBoundingClientRect === "function") {
      const r = fab.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        targetX = r.left + r.width / 2 - 25;
        targetY = r.top + r.height / 2 - 25;
      }
    }
    roamerActor.style.transform = `translate(${Math.round(targetX)}px, ${Math.round(targetY)}px) scale(0.65)`;

    setTimeout(() => {
      roamerLayer.hidden = true;
      roamerActor.classList.remove("is-docking", "is-curious");
      fab.classList.remove("is-dock-hidden");
      hopFab();
      if (typeof afterDockFn === "function") afterDockFn();
    }, 620);
  }

  window.DaybookBotTour = {
    start: startRoamerTour,
    stop: dockRoamerHome,
  };

  /* ---------------- Open / Close / Reset ---------------- */
  function openBot(autoPrompt = null) {
    hidePeekBubble();
    modal.hidden = false;
    if (!initialized) {
      messagesEl.textContent = "";
      appendBotCard(buildGreetingCard());
      initialized = true;
    } else {
      // Refresh live snapshot silently if chat only has greeting
      if (messagesEl.children.length === 1) {
        messagesEl.textContent = "";
        appendBotCard(buildGreetingCard());
      }
    }
    if (autoPrompt) {
      handleUserMessage(autoPrompt);
    }
    setTimeout(() => input.focus(), 60);
  }

  function clearChat() {
    messagesEl.textContent = "";
    appendBotCard(buildGreetingCard());
  }

  /* ---------------- Optional Voice Mic Input ---------------- */
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SpeechRec && micBtn) {
    micBtn.hidden = false;
    recognition = new SpeechRec();
    recognition.lang = "en-IN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      isListening = true;
      micBtn.classList.add("is-listening");
      if (statusSubtitle) statusSubtitle.textContent = "Listening… speak your entry";
    };
    recognition.onend = () => {
      isListening = false;
      micBtn.classList.remove("is-listening");
      if (statusSubtitle) statusSubtitle.textContent = "Offline assistant · instant replies";
    };
    recognition.onerror = () => {
      isListening = false;
      micBtn.classList.remove("is-listening");
      if (statusSubtitle) statusSubtitle.textContent = "Offline assistant · instant replies";
    };
    recognition.onresult = (ev) => {
      const transcript = ev.results?.[0]?.[0]?.transcript || "";
      if (transcript.trim()) {
        input.value = transcript.trim();
        handleUserMessage(transcript.trim());
        input.value = "";
      }
    };

    micBtn.addEventListener("click", () => {
      try {
        if (isListening) recognition.stop();
        else recognition.start();
      } catch {
        // Ignore rapid toggle errors
      }
    });
  }

  /* ---------------- Events ---------------- */
  fab.addEventListener("click", () => openBot());
  clearBtn.addEventListener("click", clearChat);
  if (tourBtn) {
    tourBtn.addEventListener("click", () => startRoamerTour());
  }
  if (roamerCloseBtn) {
    roamerCloseBtn.addEventListener("click", () => dockRoamerHome());
  }
  if (roamerAskForm) {
    roamerAskForm.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const q = roamerAskInput.value.trim();
      if (!q) return;
      roamerAskInput.value = "";
      dockRoamerHome(() => openBot(q));
    });
  }

  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && tourActive) {
      dockRoamerHome();
    }
  });

  if (peekActionBtn) {
    peekActionBtn.addEventListener("click", () => {
      const prompt = pendingPeekPrompt;
      pendingPeekPrompt = null;
      openBot(prompt);
    });
  }

  if (peekDismissBtn) {
    peekDismissBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      peekSnoozeUntil = Date.now() + 120000; // quiet for 2 minutes
      hidePeekBubble();
    });
  }

  // First-time charming entrance from behind → moves to spots → asks → docks back to corner
  let hasWelcomed = false;
  try {
    hasWelcomed = localStorage.getItem(WELCOME_KEY) === "1";
  } catch {
    hasWelcomed = true;
  }

  if (!hasWelcomed) {
    setTimeout(() => {
      const a = api();
      const enabled = !a || a.getContext().state.settings.botPeekEnabled !== false;
      if (enabled && modal.hidden && !tourActive) {
        try {
          localStorage.setItem(WELCOME_KEY, "1");
        } catch {}
        startRoamerTour();
      }
    }, 1200);
    scheduleNextPeek(48000);
  } else {
    scheduleNextPeek(3500);
  }

  modal.addEventListener("click", (ev) => {
    if (ev.target === modal) modal.hidden = true;
  });

  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const val = input.value.trim();
    if (!val) return;
    input.value = "";
    handleUserMessage(val);
  });

  if (chipsBar) {
    chipsBar.querySelectorAll("[data-bot-prompt]").forEach((chip) => {
      chip.addEventListener("click", () => {
        const prompt = chip.dataset.botPrompt;
        if (prompt) handleUserMessage(prompt);
      });
    });
  }
})();
