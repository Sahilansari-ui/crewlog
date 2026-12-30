/* =====================================================================
   HaajriBook v5 — Extra Piece / Target Bonus + Custom Daily Rate
   Highlighted Slip Boxes • Digital Sign Pad • Full A4 Print • Same Storage Key
   ===================================================================== */
(function () {
  "use strict";

  const DATA_KEY = "crewlog_data_v1";
  const THEME_KEY = "crewlog_theme_v1";
  const LANG_KEY = "crewlog_lang_v1";

  let state = loadState();
  let activeView = "home";
  let activeLang = "en";
  let selectedMonth = localDateStr().slice(0, 7);
  let todayDate = localDateStr();
  let activeWorkerId = null;
  let activeSlipWorkerId = null;
  let khLedgerTab = "adv"; // "adv" | "pay"
  let advFilterDateOnly = null;
  let deferredInstallPrompt = null;

  // Signature pad state
  let activeSignRole = "owner"; // "owner" | "staff"
  let signDrawing = false;
  let signHasInk = false;
  let signCanvasW = 360;
  let signCanvasH = 190;

  // Navigation / modal history tracking (Android Back button safe)
  const modalStack = [];
  let ignoreNextPop = false;

  /* ---------- LANGUAGE DICTIONARY ---------- */
  const I18N = {
    en: {
      brandSub: "Daily Staff & Wage",
      installApp: "App",
      navStaff: "Staff",
      navToday: "Today",
      navKharchi: "Payments",
      navMore: "More",
      heroBalanceLbl: "Balance Pending",
      heroDaysLbl: "Days",
      heroEarnedLbl: "Earned",
      heroAdvLbl: "Kharchi",
      heroPaidLbl: "Salary Paid",
      btnAddStaff: "Add Staff",
      secTapStaff: "Tap any staff to open full month",
      secTrend: "Last 7 Days Wage",
      btnClearMo: "Clear Month",
      colDate: "Date",
      colAdv: "Adv",
      btnToday: "Today",
      btnAllP: "All P",
      secBiz: "Shop / Site Name (For Receipt Slip)",
      lblBizName: "Business / Site Name",
      lblBizPhone: "Mobile (Optional)",
      btnSaveBiz: "Save Details",
      secData: "Backup & Restore",
      secGuide: "How to Use & Legal"
    },
    hi: {
      brandSub: "दैनिक हाजिरी व हिसाब",
      installApp: "ऐप",
      navStaff: "स्टाफ",
      navToday: "आज",
      navKharchi: "भुगतान",
      navMore: "अधिक",
      heroBalanceLbl: "बाकी देय रकम",
      heroDaysLbl: "दिन",
      heroEarnedLbl: "कुल कमाई",
      heroAdvLbl: "खर्ची",
      heroPaidLbl: "सैलरी दी",
      btnAddStaff: "स्टाफ जोड़ें",
      secTapStaff: "पूरा महीना खोलने के लिए नाम पर टैप करें",
      secTrend: "पिछले 7 दिन की दिहाड़ी",
      btnClearMo: "महीना साफ करें",
      colDate: "तारीख",
      colAdv: "खर्ची",
      btnToday: "आज",
      btnAllP: "सभी P",
      secBiz: "दुकान / साइट नाम (पर्ची के लिए)",
      lblBizName: "व्यापार / साइट का नाम",
      lblBizPhone: "मोबाइल (वैकल्पिक)",
      btnSaveBiz: "सेव करें",
      secData: "बैकअप व रीस्टोर",
      secGuide: "इस्तेमाल व नियम"
    },
    hinglish: {
      brandSub: "Daily Staff & Hisaab",
      installApp: "App",
      navStaff: "Staff",
      navToday: "Aaj",
      navKharchi: "Payment",
      navMore: "More",
      heroBalanceLbl: "Baaki Payment",
      heroDaysLbl: "Din",
      heroEarnedLbl: "Kamai",
      heroAdvLbl: "Kharchi",
      heroPaidLbl: "Salary Di",
      btnAddStaff: "Staff Jodo",
      secTapStaff: "Full month kholne ke liye staff par tap karo",
      secTrend: "Pichhle 7 Din Ki Dihadi",
      btnClearMo: "Clear Month",
      colDate: "Date",
      colAdv: "Kharchi",
      btnToday: "Aaj",
      btnAllP: "Sab P",
      secBiz: "Dukaan / Site Name (Slip Ke Liye)",
      lblBizName: "Shop / Site Name",
      lblBizPhone: "Mobile (Optional)",
      btnSaveBiz: "Save Karo",
      secData: "Backup & Restore",
      secGuide: "Kaise Use Karein & Legal"
    }
  };

  /* ---------- HELPERS ---------- */
  const $ = (id) => document.getElementById(id);
  const on = (el, ev, fn) => { if (el) el.addEventListener(ev, fn); };

  function round2(val) {
    const n = Number(val) || 0;
    const res = Math.sign(n) * Math.round((Math.abs(n) + 1e-9) * 100) / 100;
    return Math.abs(res) < 0.004 ? 0 : res;
  }

  function escHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safePngDataUrl(val) {
    const s = String(val || "");
    return /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(s) ? s : "";
  }

  function makeId(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function fmtINR(val) {
    const n = round2(val);
    const abs = Math.abs(n);
    const isWhole = Math.abs(abs - Math.round(abs)) < 0.005;
    const str = isWhole
      ? Math.round(abs).toLocaleString("en-IN")
      : abs.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return (n < -0.004 ? "−₹" : "₹") + str;
  }

  function fmtCompact(val) {
    const n = round2(val);
    const abs = Math.abs(n);
    const sign = n < -0.004 ? "−" : "";
    if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(1)}L`;
    if (abs >= 1000) return `${sign}₹${(abs / 1000).toFixed(abs >= 10000 ? 0 : 1)}k`;
    return `${sign}₹${Math.round(abs)}`;
  }

  function fmtNum(val) {
    const n = round2(val);
    return Number.isInteger(n) ? String(n) : String(n).replace(/\.?0+$/, "");
  }

  function getUnitName(wk) {
    const u = String((wk && wk.pieceUnit) || "").trim();
    return u || "Piece";
  }

  function getUnitShort(wk) {
    const u = String((wk && wk.pieceUnit) || "").trim();
    if (!u) return "pc";
    return u.length <= 5 ? u : u.slice(0, 4);
  }

  function formatOtPcBtnText(rec) {
    const hasOt = rec.ot > 0;
    const hasPc = rec.pieces > 0;
    if (hasOt && hasPc) return `${fmtNum(rec.ot)}h·${fmtNum(rec.pieces)}p`;
    if (hasOt) return `${fmtNum(rec.ot)}h`;
    if (hasPc) return `${fmtNum(rec.pieces)}p`;
    return "OT+";
  }

  function localDateStr(d = new Date()) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function shiftDate(iso, deltaDays) {
    const [y, m, day] = String(iso || localDateStr()).split("-").map(Number);
    const d = new Date(y, (m || 1) - 1, day || 1);
    d.setDate(d.getDate() + deltaDays);
    return localDateStr(d);
  }

  function shiftMonth(ym, delta) {
    const [y, m] = String(ym || localDateStr().slice(0, 7)).split("-").map(Number);
    const d = new Date(y, (m || 1) - 1 + delta, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  }

  function daysInMonth(ym) {
    const [y, m] = ym.split("-").map(Number);
    return new Date(y, m, 0).getDate();
  }

  function formatINDate(iso) {
    if (!iso || typeof iso !== "string") return "";
    const parts = iso.split("-");
    return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : iso;
  }

  function formatMonthLabel(ym, shortMon = false) {
    if (!ym || !/^\d{4}-\d{2}$/.test(ym)) return ym || "";
    const [y, m] = ym.split("-").map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString("en-IN", {
      month: shortMon ? "short" : "long",
      year: "numeric"
    });
  }

  function initials(name) {
    const parts = String(name || "S").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "S";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function showToast(msg) {
    const el = $("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => el.classList.remove("show"), 2500);
  }

  function copyTextSafe(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try { document.execCommand("copy"); } catch (_) {}
    document.body.removeChild(ta);
  }

  function waUrl(phone, text) {
    const digits = String(phone || "").replace(/\D/g, "");
    let target = "";
    if (digits.length === 10) target = "91" + digits;
    else if (digits.length >= 11 && digits.length <= 13) target = digits;
    return target
      ? `https://wa.me/${target}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
  }

  /* ---------- STORAGE (BACKWARD-COMPATIBLE WITH crewlog_data_v1) ---------- */
  function defaultState() {
    return {
      meta: { teamName: "", teamPhone: "", defaultOwnerSign: "" },
      workers: [],
      attendance: {},
      advances: [],
      payments: [],
      slipSigns: {}
    };
  }

  function normalizeState(p) {
    const rawSigns = p && p.slipSigns && typeof p.slipSigns === "object" ? p.slipSigns : {};
    const slipSigns = {};
    Object.keys(rawSigns).forEach((k) => {
      const entry = rawSigns[k] || {};
      const own = safePngDataUrl(entry.owner);
      const stf = safePngDataUrl(entry.staff);
      if (own || stf) slipSigns[k] = { owner: own, staff: stf };
    });

    return {
      meta: {
        teamName: String((p && p.meta && p.meta.teamName) || ""),
        teamPhone: String((p && p.meta && p.meta.teamPhone) || ""),
        defaultOwnerSign: safePngDataUrl(p && p.meta && p.meta.defaultOwnerSign)
      },
      workers: Array.isArray(p && p.workers) ? p.workers.map((w) => ({
        ...w,
        dailyWage: round2(w.dailyWage),
        otRate: round2(w.otRate),
        pieceRate: Math.max(0, round2(w.pieceRate || 0)),
        pieceUnit: String(w.pieceUnit || "").trim()
      })) : [],
      attendance: p && p.attendance && typeof p.attendance === "object" ? p.attendance : {},
      advances: Array.isArray(p && p.advances) ? p.advances : [],
      payments: Array.isArray(p && p.payments) ? p.payments : [],
      slipSigns
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(DATA_KEY);
      if (!raw) return defaultState();
      return normalizeState(JSON.parse(raw));
    } catch (_) {
      return defaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(DATA_KEY, JSON.stringify(state));
    } catch (_) {
      showToast("Storage full — save JSON backup and clear old logs.");
    }
  }

  function signKey(workerId, ym) {
    return `${workerId}_${ym}`;
  }

  function getSlipSign(workerId, ym, role) {
    const rec = state.slipSigns[signKey(workerId, ym)];
    return rec ? safePngDataUrl(rec[role]) : "";
  }

  function setSlipSign(workerId, ym, role, dataUrl) {
    const key = signKey(workerId, ym);
    if (!state.slipSigns[key]) state.slipSigns[key] = { owner: "", staff: "" };
    state.slipSigns[key][role] = safePngDataUrl(dataUrl);
    if (!state.slipSigns[key].owner && !state.slipSigns[key].staff) {
      delete state.slipSigns[key];
    }
    saveState();
  }

  function getWorker(id) {
    return state.workers.find((w) => w.id === id) || null;
  }

  function getDayRec(dateStr, workerId) {
    const rec = state.attendance[dateStr] && state.attendance[dateStr][workerId];
    if (!rec) return { status: "", ot: 0, pieces: 0, pieceRate: null };
    return {
      status: rec.status || "",
      ot: Math.max(0, round2(rec.ot)),
      pieces: Math.max(0, round2(rec.pieces || 0)),
      pieceRate: rec.pieceRate !== undefined && rec.pieceRate !== null && rec.pieceRate !== ""
        ? Math.max(0, round2(rec.pieceRate))
        : null
    };
  }

  function setDayRec(dateStr, workerId, status, ot, pieces = 0, pieceRate = null) {
    if (!state.attendance[dateStr]) state.attendance[dateStr] = {};
    const cleanOt = Math.max(0, round2(ot));
    const cleanPc = Math.max(0, round2(pieces));
    const cleanPcRate = cleanPc > 0 && pieceRate !== null && pieceRate !== undefined && pieceRate !== ""
      ? Math.max(0, round2(pieceRate))
      : null;

    if (!status && cleanOt === 0 && cleanPc === 0) {
      delete state.attendance[dateStr][workerId];
      if (!Object.keys(state.attendance[dateStr]).length) delete state.attendance[dateStr];
    } else {
      const obj = { status: status || "", ot: cleanOt };
      if (cleanPc > 0) {
        obj.pieces = cleanPc;
        if (cleanPcRate !== null) obj.pieceRate = cleanPcRate;
      }
      state.attendance[dateStr][workerId] = obj;
    }
    saveState();
  }

  function calcDayPay(worker, rec) {
    const wage = Math.max(0, round2(worker.dailyWage));
    const otRate = Math.max(0, round2(worker.otRate));
    const pcRate = rec.pieceRate !== null && rec.pieceRate !== undefined
      ? Math.max(0, round2(rec.pieceRate))
      : Math.max(0, round2(worker.pieceRate || 0));
    const base = rec.status === "P" ? wage : rec.status === "H" ? round2(wage * 0.5) : 0;
    const otPay = round2(rec.ot * otRate);
    const piecePay = round2((rec.pieces || 0) * pcRate);
    return { base, otPay, piecePay, total: round2(base + otPay + piecePay) };
  }

  function workerAdvOnDate(workerId, dateStr) {
    return round2(
      state.advances
        .filter((a) => a.workerId === workerId && a.date === dateStr)
        .reduce((s, a) => s + (Number(a.amount) || 0), 0)
    );
  }

  function calcWorkerMonth(worker, ym) {
    let pCount = 0, hCount = 0, aCount = 0, oCount = 0;
    let otHours = 0, basePay = 0, otPay = 0;
    let totalPieces = 0, piecePay = 0;
    const pieceItems = [];
    const prefix = ym + "-";
    const wage = Math.max(0, round2(worker.dailyWage));
    const otRate = Math.max(0, round2(worker.otRate));
    const defPcRate = Math.max(0, round2(worker.pieceRate || 0));

    Object.keys(state.attendance)
      .filter((d) => d.startsWith(prefix))
      .sort()
      .forEach((d) => {
        const rec = state.attendance[d] && state.attendance[d][worker.id];
        if (!rec) return;
        const st = rec.status || "";
        const ot = Math.max(0, round2(rec.ot));
        const pc = Math.max(0, round2(rec.pieces || 0));
        const pcRate = rec.pieceRate !== undefined && rec.pieceRate !== null && rec.pieceRate !== ""
          ? Math.max(0, round2(rec.pieceRate))
          : defPcRate;

        if (st === "P") { pCount += 1; basePay += wage; }
        else if (st === "H") { hCount += 1; basePay += wage * 0.5; }
        else if (st === "A") { aCount += 1; }
        else if (st === "O") { oCount += 1; }

        otHours += ot;
        otPay += ot * otRate;

        if (pc > 0) {
          const amt = round2(pc * pcRate);
          totalPieces += pc;
          piecePay += amt;
          pieceItems.push({ date: d, qty: pc, rate: pcRate, amount: amt });
        }
      });

    basePay = round2(basePay);
    otHours = round2(otHours);
    otPay = round2(otPay);
    totalPieces = round2(totalPieces);
    piecePay = round2(piecePay);
    const gross = round2(basePay + otPay + piecePay);

    const advItems = state.advances
      .filter((a) => a.workerId === worker.id && String(a.date || "").startsWith(prefix))
      .sort((x, y) => String(x.date).localeCompare(String(y.date)));
    const totalAdv = round2(advItems.reduce((s, a) => s + (Number(a.amount) || 0), 0));

    const payItems = state.payments
      .filter((p) => p.workerId === worker.id && (p.month === ym || (!p.month && String(p.date || "").startsWith(prefix))))
      .sort((x, y) => String(x.date).localeCompare(String(y.date)));
    const totalPaid = round2(payItems.reduce((s, p) => s + (Number(p.amount) || 0), 0));

    const dueBeforePay = round2(gross - totalAdv);
    const balance = round2(dueBeforePay - totalPaid);
    const workDays = round2(pCount + hCount * 0.5);

    let payState = "due";
    if (totalPaid > 0 && balance <= 0.009) payState = "paid";
    else if (totalPaid > 0 && balance > 0.009) payState = "partial";
    else if (gross > 0 && dueBeforePay <= 0.009) payState = "paid";

    return {
      worker, ym, pCount, hCount, aCount, oCount,
      workDays, otHours, basePay, otPay,
      totalPieces, piecePay, pieceItems,
      gross, advItems, totalAdv, dueBeforePay,
      payItems, totalPaid, balance, payState
    };
  }

  /* ---------- THEME & LANGUAGE ---------- */
  function applyTheme(theme) {
    const mode = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", mode);
    const btn = $("themeToggleBtn");
    if (btn) {
      btn.innerHTML = `<svg class="ico" viewBox="0 0 24 24"><use href="${mode === "dark" ? "#i-sun" : "#i-moon"}"/></svg>`;
      btn.title = mode === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode";
    }
    const meta = $("metaThemeColor");
    if (meta) meta.setAttribute("content", mode === "dark" ? "#08100f" : "#0f766e");
    try { localStorage.setItem(THEME_KEY, mode); } catch (_) {}
  }

  function applyLanguage(lang) {
    activeLang = I18N[lang] ? lang : "en";
    const dict = I18N[activeLang];
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const k = el.getAttribute("data-i18n");
      if (dict[k]) el.textContent = dict[k];
    });
    if ($("langSelect") && $("langSelect").value !== activeLang) $("langSelect").value = activeLang;
    try { localStorage.setItem(LANG_KEY, activeLang); } catch (_) {}
    renderActiveView();
  }

  /* ---------- HISTORY-AWARE VIEW & MODAL NAVIGATION ---------- */
  function switchView(viewName, workerId, fromPop = false) {
    const valid = ["home", "worker", "today", "kharchi", "more"];
    const nextView = valid.includes(viewName) ? viewName : "home";
    const nextWorker = nextView === "worker" && workerId ? workerId : activeWorkerId;

    if (!fromPop && nextView !== activeView) {
      try {
        if (nextView === "home") history.replaceState({ app: "hb", view: "home" }, "");
        else if (nextView === "worker") history.pushState({ app: "hb", view: "worker", workerId: nextWorker }, "");
        else if (activeView === "home") history.pushState({ app: "hb", view: nextView }, "");
        else history.replaceState({ app: "hb", view: nextView }, "");
      } catch (_) {}
    }

    activeView = nextView;
    if (nextView === "worker" && workerId) activeWorkerId = workerId;

    document.body.classList.toggle("in-worker-view", activeView === "worker");
    document.querySelectorAll(".view").forEach((v) => v.classList.toggle("active", v.id === `view-${activeView}`));
    document.querySelectorAll(".nav-item").forEach((btn) => {
      const navTarget = activeView === "worker" ? "home" : activeView;
      btn.classList.toggle("active", btn.getAttribute("data-view") === navTarget);
    });

    renderActiveView();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function openModal(id) {
    const el = $(id);
    if (!el || el.classList.contains("open")) return;
    el.classList.add("open");
    modalStack.push(id);
    document.body.classList.add("modal-open");
    try { history.pushState({ app: "hb", modal: id, view: activeView, workerId: activeWorkerId }, ""); } catch (_) {}
  }

  function closeModal(id, fromPop = false) {
    const el = $(id);
    if (!el) return;
    el.classList.remove("open");
    const idx = modalStack.indexOf(id);
    if (idx >= 0) modalStack.splice(idx, 1);
    if (!modalStack.length) document.body.classList.remove("modal-open");

    if (!fromPop && history.state && history.state.modal === id) {
      ignoreNextPop = true;
      try { history.back(); } catch (_) { ignoreNextPop = false; }
    }
  }

  function renderActiveView() {
    if (activeView === "home") renderHome();
    else if (activeView === "worker") renderWorkerView();
    else if (activeView === "today") renderTodayView();
    else if (activeView === "kharchi") renderKharchiView();
    else if (activeView === "more") renderMoreView();
  }

  /* ---------- VIEW 1: STAFF DASHBOARD ---------- */
  function renderHome() {
    $("homeMonthLabel").textContent = formatMonthLabel(selectedMonth);
    $("homeMonthTag").textContent = formatMonthLabel(selectedMonth, true);
    $("homeStaffBadge").textContent = `${state.workers.length} Staff`;

    const summaries = state.workers.map((w) => calcWorkerMonth(w, selectedMonth));
    const totalDays = round2(summaries.reduce((s, m) => s + m.workDays, 0));
    const totalGross = round2(summaries.reduce((s, m) => s + m.gross, 0));
    const totalAdv = round2(summaries.reduce((s, m) => s + m.totalAdv, 0));
    const totalPaid = round2(summaries.reduce((s, m) => s + m.totalPaid, 0));
    const totalBal = round2(totalGross - totalAdv - totalPaid);

    $("homeNetTotal").textContent = fmtINR(totalBal);
    $("homeWorkDays").textContent = fmtNum(totalDays);
    $("homeGrossTotal").textContent = fmtINR(totalGross);
    $("homeAdvTotal").textContent = fmtINR(totalAdv);
    $("homePaidTotal").textContent = fmtINR(totalPaid);

    const grid = $("staffGrid");
    if (!state.workers.length) {
      grid.innerHTML = `
        <div class="card" style="grid-column:1 / -1;">
          <div class="empty-state">
            <strong>No staff added yet</strong>
            <p>Add your staff or labour once, then tap anyone's card to mark the whole month, log extra pieces or settle salary.</p>
            <div class="empty-actions">
              <button type="button" class="btn btn-brand" id="emptyAddBtn"><svg class="ico sm" viewBox="0 0 24 24"><use href="#i-plus"/></svg> Add First Staff</button>
              <button type="button" class="btn" id="emptyDemoBtn">Load Demo Team</button>
            </div>
          </div>
        </div>
      `;
      on($("emptyAddBtn"), "click", () => openWorkerModal(null));
      on($("emptyDemoBtn"), "click", loadDemoData);
    } else {
      const q = ($("homeSearch").value || "").trim().toLowerCase();
      const filtered = summaries.filter((m) => !q || `${m.worker.name || ""} ${m.worker.role || ""}`.toLowerCase().includes(q));
      if (!filtered.length) {
        grid.innerHTML = `<div class="card" style="grid-column:1 / -1;"><div class="empty-state"><strong>No matching staff</strong><p>Clear your search box to see everyone.</p></div></div>`;
      } else {
        grid.innerHTML = filtered.map((m) => {
          const w = m.worker;
          const unitShort = getUnitShort(w);
          const chips = [
            `<span class="mini-chip p">${m.pCount}P</span>`,
            m.hCount > 0 ? `<span class="mini-chip h">${m.hCount}H</span>` : "",
            m.aCount > 0 ? `<span class="mini-chip a">${m.aCount}A</span>` : "",
            m.oCount > 0 ? `<span class="mini-chip">${m.oCount}O</span>` : "",
            m.totalPieces > 0 ? `<span class="mini-chip pc">+${fmtNum(m.totalPieces)} ${escHtml(unitShort)} (${fmtINR(m.piecePay)})</span>` : "",
            m.totalAdv > 0 ? `<span class="mini-chip adv">Adv ${fmtINR(m.totalAdv)}</span>` : "",
            m.totalPaid > 0 ? `<span class="mini-chip paid">Paid ${fmtINR(m.totalPaid)}</span>` : ""
          ].filter(Boolean).join("");
          const statusTag = m.payState === "paid" && m.gross > 0
            ? `<span class="pay-status paid">PAID</span>`
            : m.payState === "partial"
              ? `<span class="pay-status partial">PARTIAL</span>`
              : `<span class="pay-status due">DUE</span>`;
          const balCls = m.balance < -0.004 ? " neg" : m.payState === "paid" && m.gross > 0 ? " settled" : "";
          return `
            <div class="staff-card" data-open-worker="${escHtml(w.id)}" role="button" tabindex="0">
              <div class="avatar">${escHtml(initials(w.name))}</div>
              <div class="staff-info">
                <strong>${escHtml(w.name)}</strong>
                <div class="staff-hl-row">
                  <span class="role-tag">${escHtml(w.role || "Staff")}</span>
                  <span class="wage-tag">${fmtINR(w.dailyWage)}/day</span>
                  ${w.pieceRate > 0 ? `<span class="pc-tag">+${fmtINR(w.pieceRate)}/${escHtml(unitShort)}</span>` : ""}
                </div>
                <div class="staff-chips">${chips}</div>
              </div>
              <div class="staff-right">
                ${statusTag}
                <div class="staff-bal${balCls}">${fmtINR(m.balance)}</div>
                <span class="staff-open-hint">Open <svg class="ico sm" viewBox="0 0 24 24"><use href="#i-right"/></svg></span>
              </div>
            </div>
          `;
        }).join("");
      }
    }

    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const ds = localDateStr(d);
      const lbl = i === 0 ? "Today" : d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }).split(" ")[0];
      let sum = 0;
      state.workers.forEach((w) => { sum += calcDayPay(w, getDayRec(ds, w.id)).total; });
      days.push({ lbl, sum: round2(sum), isToday: i === 0 });
    }
    const maxSum = Math.max(1, ...days.map((d) => d.sum));
    $("trendTodayNote").textContent = `Today: ${fmtINR(days[days.length - 1].sum)}`;
    $("miniBars").innerHTML = days.map((d) => {
      const pct = d.sum > 0 ? Math.max(8, Math.round((d.sum / maxSum) * 100)) : 4;
      return `
        <div class="m-bar-col${d.isToday ? " today" : ""}">
          <span class="m-bar-val">${d.sum > 0 ? fmtCompact(d.sum) : "—"}</span>
          <div class="m-bar-track"><div class="m-bar-fill" style="height:${pct}%;"></div></div>
          <span class="m-bar-day">${escHtml(d.lbl)}</span>
        </div>
      `;
    }).join("");
  }

  /* ---------- VIEW 2: SINGLE WORKER FULL-MONTH ---------- */
  function updateWorkerStatsOnly(wk) {
    const m = calcWorkerMonth(wk, selectedMonth);
    $("wkStatP").textContent = String(m.pCount);
    $("wkStatH").textContent = String(m.hCount);
    $("wkStatA").textContent = String(m.aCount);
    $("wkStatO").textContent = String(m.oCount);
    $("wkStatOT").textContent = `${fmtNum(m.otHours)}h`;
    $("wkStatPc").textContent = fmtNum(m.totalPieces);
    $("wkStatPcLbl").textContent = getUnitShort(wk);

    const dockLbl = $("wkDockNetLbl");
    const dockNet = $("wkDockNet");
    dockLbl.textContent = m.payState === "paid" && m.gross > 0 ? "Settled" : m.balance < -0.004 ? "Excess Paid" : "Remaining Due";
    dockNet.textContent = fmtINR(m.balance);
    dockNet.classList.toggle("neg", m.balance < -0.004);
    dockNet.classList.toggle("settled", m.payState === "paid" && m.gross > 0);
  }

  function renderWorkerView() {
    const wk = getWorker(activeWorkerId);
    if (!wk) { switchView("home", null, true); return; }

    $("wkViewName").textContent = wk.name;
    $("wkViewRoleChip").textContent = wk.role || "Staff";
    $("wkViewWageChip").textContent = `${fmtINR(wk.dailyWage)}/day`;
    if (wk.otRate > 0) { $("wkViewOtChip").style.display = "inline-block"; $("wkViewOtChip").textContent = `OT ${fmtINR(wk.otRate)}/hr`; }
    else $("wkViewOtChip").style.display = "none";
    if (wk.pieceRate > 0) { $("wkViewPieceChip").style.display = "inline-block"; $("wkViewPieceChip").textContent = `Extra ${fmtINR(wk.pieceRate)}/${getUnitShort(wk)}`; }
    else $("wkViewPieceChip").style.display = "none";

    $("wkMonthLabel").textContent = formatMonthLabel(selectedMonth);
    updateWorkerStatsOnly(wk);

    const todayIso = localDateStr();
    const curYm = todayIso.slice(0, 7);
    const todayNum = Number(todayIso.slice(8, 10));
    const fillBtn = $("wkFillPresentBtn");
    const fillLbl = $("wkFillLabel");
    if (selectedMonth === curYm) { fillLbl.textContent = `Fill 1→${todayNum} P`; fillBtn.disabled = false; }
    else if (selectedMonth < curYm) { fillLbl.textContent = "Fill Full Month P"; fillBtn.disabled = false; }
    else { fillLbl.textContent = "Future Month"; fillBtn.disabled = true; }

    const totalDays = daysInMonth(selectedMonth);
    const [yr, mo] = selectedMonth.split("-").map(Number);
    const rows = [];
    for (let day = 1; day <= totalDays; day++) {
      const dd = String(day).padStart(2, "0");
      const iso = `${selectedMonth}-${dd}`;
      const dt = new Date(yr, mo - 1, day);
      const dayName = dt.toLocaleDateString("en-IN", { weekday: "short" });
      const isToday = iso === todayIso;
      const isFuture = iso > todayIso;
      const isSun = dt.getDay() === 0;
      const rec = getDayRec(iso, wk.id);
      const dayAdv = workerAdvOnDate(wk.id, iso);

      const otCls = rec.ot > 0 && rec.pieces > 0
        ? " active has-both"
        : rec.ot > 0
          ? " active"
          : rec.pieces > 0
            ? " active has-pc"
            : "";

      const cls = ["day-row", isToday ? "is-today" : "", isFuture ? "is-future" : "", isSun ? "is-sun" : ""].filter(Boolean).join(" ");
      rows.push(`
        <div class="${cls}" data-date="${iso}">
          <div class="d-date">
            <span class="d-num">${dd}${isToday ? '<span class="today-tag">T</span>' : ""}</span>
            <span class="d-day">${escHtml(dayName)}</span>
          </div>
          <div class="circle-group">
            <button type="button" class="c-btn p${rec.status === "P" ? " active" : ""}" data-wk-mark="P" aria-label="Present">P</button>
            <button type="button" class="c-btn h${rec.status === "H" ? " active" : ""}" data-wk-mark="H" aria-label="Half Day">H</button>
            <button type="button" class="c-btn a${rec.status === "A" ? " active" : ""}" data-wk-mark="A" aria-label="Absent">A</button>
            <button type="button" class="c-btn o${rec.status === "O" ? " active" : ""}" data-wk-mark="O" aria-label="Week Off">O</button>
            <button type="button" class="c-btn ot${otCls}" data-wk-ot="1" aria-label="Overtime and Extra Pieces">${escHtml(formatOtPcBtnText(rec))}</button>
          </div>
          <button type="button" class="adv-chip-btn${dayAdv > 0 ? " has-adv" : ""}" data-wk-adv="1">${dayAdv > 0 ? fmtINR(dayAdv) : "+ ₹"}</button>
        </div>
      `);
    }
    $("workerDaysList").innerHTML = rows.join("");
  }

  /* ---------- VIEW 3: TODAY QUICK ROLL CALL ---------- */
  function renderTodayView() {
    $("tdDateInput").value = todayDate;
    let p = 0, h = 0, a = 0, o = 0, totalPay = 0;
    state.workers.forEach((w) => {
      const rec = getDayRec(todayDate, w.id);
      if (rec.status === "P") p += 1;
      else if (rec.status === "H") h += 1;
      else if (rec.status === "A") a += 1;
      else if (rec.status === "O") o += 1;
      totalPay += calcDayPay(w, rec).total;
    });
    $("tdSummaryText").textContent = `${p}P • ${h}H • ${a}A • ${o}O`;
    $("tdWageTotal").textContent = fmtINR(totalPay);

    const wrap = $("todayList");
    if (!state.workers.length) {
      wrap.innerHTML = `<div class="card"><div class="empty-state"><strong>No staff to mark</strong><p>Add staff from the Staff tab first.</p><div class="empty-actions"><button type="button" class="btn btn-brand" id="tdAddBtn">Add Staff</button></div></div></div>`;
      on($("tdAddBtn"), "click", () => openWorkerModal(null));
      return;
    }

    wrap.innerHTML = state.workers.map((w) => {
      const rec = getDayRec(todayDate, w.id);
      const pay = calcDayPay(w, rec);
      const dayAdv = workerAdvOnDate(w.id, todayDate);
      const otCls = rec.ot > 0 && rec.pieces > 0
        ? " active has-both"
        : rec.ot > 0
          ? " active"
          : rec.pieces > 0
            ? " active has-pc"
            : "";

      return `
        <div class="today-card" data-td-worker="${escHtml(w.id)}">
          <div class="today-card-head">
            <div class="today-card-user">
              <div class="avatar" style="width:40px;height:40px;border-radius:12px;font-size:13.5px;">${escHtml(initials(w.name))}</div>
              <div style="min-width:0;">
                <strong>${escHtml(w.name)}</strong>
                <div class="staff-hl-row" style="margin-top:3px;">
                  <span class="role-tag">${escHtml(w.role || "Staff")}</span>
                  <span class="wage-tag">${fmtINR(w.dailyWage)}/day</span>
                </div>
              </div>
            </div>
            <span class="mini-chip p" style="font-size:12px;padding:4px 9px;">${fmtINR(pay.total)}</span>
          </div>
          <div class="circle-group" style="justify-content:space-between;flex-wrap:wrap;">
            <div style="display:flex;gap:6px;align-items:center;">
              <button type="button" class="c-btn p${rec.status === "P" ? " active" : ""}" data-td-mark="P">P</button>
              <button type="button" class="c-btn h${rec.status === "H" ? " active" : ""}" data-td-mark="H">H</button>
              <button type="button" class="c-btn a${rec.status === "A" ? " active" : ""}" data-td-mark="A">A</button>
              <button type="button" class="c-btn o${rec.status === "O" ? " active" : ""}" data-td-mark="O">O</button>
              <button type="button" class="c-btn ot${otCls}" data-td-ot="1">${escHtml(formatOtPcBtnText(rec))}</button>
            </div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              ${rec.pieces > 0 ? `<span class="mini-chip pc">+${fmtNum(rec.pieces)} ${escHtml(getUnitShort(w))} (${fmtINR(pay.piecePay)})</span>` : ""}
              ${dayAdv > 0 ? `<span class="mini-chip adv">Kharchi ${fmtINR(dayAdv)}</span>` : ""}
            </div>
          </div>
          <div class="today-card-actions-row">
            <button type="button" class="btn btn-amber btn-sm" data-td-adv="1">+ Kharchi</button>
            <button type="button" class="btn btn-sm" data-td-open="1">Open Full Month &rarr;</button>
          </div>
        </div>
      `;
    }).join("");
  }

  /* ---------- VIEW 4: KHARCHI & SALARY PAID LEDGER ---------- */
  function renderKharchiView() {
    $("khMonthLabel").textContent = formatMonthLabel(selectedMonth);
    $("khTabAdv").classList.toggle("active", khLedgerTab === "adv");
    $("khTabPay").classList.toggle("active", khLedgerTab === "pay");

    const wrap = $("kharchiFullList");
    if (khLedgerTab === "adv") {
      $("khSecTitle").textContent = "Monthly Kharchi / Advance";
      $("khAddLabel").textContent = "Add Kharchi";
      $("khMonthTotal").style.color = "var(--h-color)";

      const items = state.advances
        .filter((a) => String(a.date || "").startsWith(selectedMonth + "-"))
        .sort((x, y) => String(y.date).localeCompare(String(x.date)));
      $("khMonthTotal").textContent = fmtINR(round2(items.reduce((s, a) => s + (Number(a.amount) || 0), 0)));
      if (!items.length) {
        wrap.innerHTML = `<div class="empty-state" style="padding:28px 16px;"><strong>No kharchi in ${escHtml(formatMonthLabel(selectedMonth))}</strong><p>Tap "+ Add Kharchi" whenever mid-month advance is given.</p></div>`;
        return;
      }
      wrap.innerHTML = items.map((a) => {
        const w = getWorker(a.workerId);
        return `
          <div class="adv-item">
            <div class="adv-item-left">
              <strong>${escHtml(w ? w.name : "Deleted Staff")}</strong>
              <small>${escHtml(formatINDate(a.date))} • ${escHtml(a.mode || "Cash")}${a.note ? ` • ${escHtml(a.note)}` : ""}</small>
            </div>
            <div class="adv-item-right">
              <span class="adv-amt">${fmtINR(a.amount)}</span>
              <button type="button" class="btn btn-danger btn-icon sm" data-del-adv="${escHtml(a.id)}" aria-label="Delete"><svg class="ico sm" viewBox="0 0 24 24"><use href="#i-trash"/></svg></button>
            </div>
          </div>
        `;
      }).join("");
    } else {
      $("khSecTitle").textContent = "Salary Payments Recorded";
      $("khAddLabel").textContent = "Pay Salary";
      $("khMonthTotal").style.color = "var(--pay-color)";

      const items = state.payments
        .filter((p) => p.month === selectedMonth || (!p.month && String(p.date || "").startsWith(selectedMonth + "-")))
        .sort((x, y) => String(y.date).localeCompare(String(x.date)));
      $("khMonthTotal").textContent = fmtINR(round2(items.reduce((s, p) => s + (Number(p.amount) || 0), 0)));
      if (!items.length) {
        wrap.innerHTML = `<div class="empty-state" style="padding:28px 16px;"><strong>No salary paid for ${escHtml(formatMonthLabel(selectedMonth))}</strong><p>Tap "+ Pay Salary" to mark partial or full salary settlement.</p></div>`;
        return;
      }
      wrap.innerHTML = items.map((p) => {
        const w = getWorker(p.workerId);
        return `
          <div class="adv-item">
            <div class="adv-item-left">
              <strong>${escHtml(w ? w.name : "Deleted Staff")}</strong>
              <small>Paid ${escHtml(formatINDate(p.date))} • ${escHtml(p.mode || "Cash")}${p.note ? ` • ${escHtml(p.note)}` : ""}</small>
            </div>
            <div class="adv-item-right">
              <span class="adv-amt pay">${fmtINR(p.amount)}</span>
              <button type="button" class="btn btn-danger btn-icon sm" data-del-pay="${escHtml(p.id)}" aria-label="Delete"><svg class="ico sm" viewBox="0 0 24 24"><use href="#i-trash"/></svg></button>
            </div>
          </div>
        `;
      }).join("");
    }
  }

  /* ---------- VIEW 5: MORE ---------- */
  function renderMoreView() {
    if ($("teamName") && document.activeElement !== $("teamName")) $("teamName").value = state.meta.teamName || "";
    if ($("teamPhone") && document.activeElement !== $("teamPhone")) $("teamPhone").value = state.meta.teamPhone || "";
  }

  /* ---------- WORKER ADD / EDIT MODAL ---------- */
  function openWorkerModal(workerId) {
    const wk = workerId ? getWorker(workerId) : null;
    $("wkModalTitleText").textContent = wk ? "Edit Staff" : "Add Staff";
    $("wkEditId").value = wk ? wk.id : "";
    $("wkName").value = wk ? (wk.name || "") : "";
    $("wkRole").value = wk ? (wk.role || "") : "";
    $("wkPhone").value = wk ? (wk.phone || "") : "";
    $("wkDailyWage").value = wk && wk.dailyWage !== undefined ? String(wk.dailyWage) : "";
    $("wkOtRate").value = wk && wk.otRate ? String(wk.otRate) : "";
    $("wkPieceRate").value = wk && wk.pieceRate ? String(wk.pieceRate) : "";
    $("wkPieceUnit").value = wk && wk.pieceUnit ? wk.pieceUnit : "";
    $("wkNote").value = wk ? (wk.note || "") : "";
    $("wkCalcMonthly").value = "";
    $("wkCalcDays").value = "30";
    $("wkDeleteBtn").style.display = wk ? "inline-flex" : "none";
    openModal("workerModal");
    setTimeout(() => $("wkName").focus(), 90);
  }

  function handleWorkerSave(e) {
    e.preventDefault();
    const editId = $("wkEditId").value.trim();
    const name = $("wkName").value.trim();
    const wageRaw = parseFloat($("wkDailyWage").value);
    if (!name) { showToast("Enter staff name."); $("wkName").focus(); return; }
    if (!Number.isFinite(wageRaw) || wageRaw < 0) { showToast("Enter valid daily wage."); $("wkDailyWage").focus(); return; }

    const rec = {
      id: editId || makeId("w"),
      name,
      role: $("wkRole").value.trim(),
      phone: $("wkPhone").value.trim(),
      dailyWage: round2(wageRaw),
      otRate: Math.max(0, round2(parseFloat($("wkOtRate").value) || 0)),
      pieceRate: Math.max(0, round2(parseFloat($("wkPieceRate").value) || 0)),
      pieceUnit: $("wkPieceUnit").value.trim(),
      note: $("wkNote").value.trim()
    };

    if (editId) {
      const idx = state.workers.findIndex((w) => w.id === editId);
      if (idx >= 0) state.workers[idx] = rec;
      showToast("Staff updated!");
    } else {
      state.workers.push(rec);
      showToast(`${name} added!`);
    }
    saveState();
    closeModal("workerModal");
    renderActiveView();
  }

  function handleWorkerDelete() {
    const id = $("wkEditId").value.trim();
    const wk = getWorker(id);
    if (!wk) return;
    if (!confirm(`Delete "${wk.name}" and all their records?`)) return;

    state.workers = state.workers.filter((w) => w.id !== id);
    Object.keys(state.attendance).forEach((d) => {
      if (state.attendance[d]) {
        delete state.attendance[d][id];
        if (!Object.keys(state.attendance[d]).length) delete state.attendance[d];
      }
    });
    state.advances = state.advances.filter((a) => a.workerId !== id);
    state.payments = state.payments.filter((p) => p.workerId !== id);
    Object.keys(state.slipSigns).forEach((k) => { if (k.startsWith(id + "_")) delete state.slipSigns[k]; });
    saveState();
    closeModal("workerModal", true);
    if (activeView === "worker" && activeWorkerId === id) {
      activeWorkerId = null;
      try { history.replaceState({ app: "hb", view: "home" }, ""); } catch (_) {}
      switchView("home", null, true);
    } else {
      renderActiveView();
    }
    showToast(`${wk.name} deleted.`);
  }

  /* ---------- KHARCHI MODAL ---------- */
  function openAdvModal(workerId, dateStr, filterByDate = false) {
    if (!state.workers.length) { showToast("Add staff first."); return; }
    const sel = $("advWorkerSelect");
    sel.innerHTML = state.workers.map((w) => `<option value="${escHtml(w.id)}">${escHtml(w.name)}</option>`).join("");
    if (workerId && getWorker(workerId)) sel.value = workerId;

    $("advDate").value = dateStr || localDateStr();
    $("advAmount").value = "";
    $("advNote").value = "";
    $("advMode").value = "Cash";
    advFilterDateOnly = filterByDate ? $("advDate").value : null;

    renderAdvModalList();
    openModal("advModal");
    setTimeout(() => $("advAmount").focus(), 90);
  }

  function renderAdvModalList() {
    const wkId = $("advWorkerSelect").value;
    const dFilter = advFilterDateOnly ? $("advDate").value : null;
    const items = state.advances
      .filter((a) => a.workerId === wkId && (!dFilter || a.date === dFilter))
      .sort((x, y) => String(y.date).localeCompare(String(x.date)))
      .slice(0, 12);
    const wrap = $("advModalListWrap");
    const list = $("advModalList");
    if (!items.length) { wrap.style.display = "none"; list.innerHTML = ""; return; }
    wrap.style.display = "block";
    list.innerHTML = items.map((a) => `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:10px;background:var(--surface-2);border:1px solid var(--line);">
        <div style="font-size:12.5px;">
          <strong style="color:var(--h-color);">${fmtINR(a.amount)}</strong>
          <span style="color:var(--muted);"> • ${escHtml(formatINDate(a.date))} • ${escHtml(a.mode || "Cash")}${a.note ? ` • ${escHtml(a.note)}` : ""}</span>
        </div>
        <button type="button" class="btn btn-danger btn-icon sm" data-m-del-adv="${escHtml(a.id)}" aria-label="Delete"><svg class="ico sm" viewBox="0 0 24 24"><use href="#i-trash"/></svg></button>
      </div>
    `).join("");
  }

  function handleSaveAdv() {
    const wkId = $("advWorkerSelect").value;
    const dateVal = $("advDate").value || localDateStr();
    const amt = parseFloat($("advAmount").value);
    if (!wkId || !getWorker(wkId)) return;
    if (!Number.isFinite(amt) || amt <= 0) { showToast("Enter valid amount."); $("advAmount").focus(); return; }

    state.advances.push({
      id: makeId("a"), workerId: wkId, date: dateVal, amount: round2(amt),
      mode: $("advMode").value || "Cash", note: $("advNote").value.trim()
    });
    saveState();
    $("advAmount").value = "";
    $("advNote").value = "";
    renderAdvModalList();
    renderActiveView();
    refreshOpenSlip();
    showToast(`${fmtINR(amt)} kharchi saved!`);
  }

  /* ---------- SALARY PAYMENT / SETTLEMENT MODAL ---------- */
  function openPayModal(workerId, ymOverride) {
    if (!state.workers.length) { showToast("Add staff first."); return; }
    const sel = $("payWorkerSelect");
    sel.innerHTML = state.workers.map((w) => `<option value="${escHtml(w.id)}">${escHtml(w.name)}</option>`).join("");
    if (workerId && getWorker(workerId)) sel.value = workerId;

    $("payMonth").value = ymOverride || selectedMonth;
    $("payDate").value = localDateStr();
    $("payAmount").value = "";
    $("payNote").value = "";
    $("payMode").value = "Cash";
    renderPayModalInfo();
    openModal("payModal");
  }

  function renderPayModalInfo() {
    const wk = getWorker($("payWorkerSelect").value);
    const ym = $("payMonth").value || selectedMonth;
    if (!wk) return;
    const m = calcWorkerMonth(wk, ym);
    const extraLbl = m.totalPieces > 0 ? ` + ${fmtNum(m.totalPieces)} ${getUnitShort(wk)}` : "";

    $("payDueInfo").innerHTML = `
      <div><small>Gross Earned (${fmtNum(m.workDays)}d + ${fmtNum(m.otHours)}h${escHtml(extraLbl)})</small><strong>${fmtINR(m.gross)}</strong></div>
      <div><small>Kharchi / Advance</small><strong style="color:var(--h-color);">−${fmtINR(m.totalAdv)}</strong></div>
      <div><small>Already Paid (Salary)</small><strong style="color:var(--pay-color);">−${fmtINR(m.totalPaid)}</strong></div>
      <div><small>Remaining Balance</small><strong style="color:${m.balance <= 0.009 ? "var(--pay-color)" : "var(--brand)"};">${fmtINR(m.balance)}</strong></div>
    `;

    const fillBtn = $("payFillFullBtn");
    if (m.balance > 0.009) {
      fillBtn.disabled = false;
      fillBtn.textContent = `Fill Full Remaining Balance (${fmtINR(m.balance)})`;
      fillBtn.setAttribute("data-fill-amt", String(m.balance));
    } else {
      fillBtn.disabled = true;
      fillBtn.textContent = m.gross > 0 ? "Salary Already Settled in Full ✓" : "No pending salary for this month";
      fillBtn.removeAttribute("data-fill-amt");
    }

    const wrap = $("payModalListWrap");
    const list = $("payModalList");
    if (!m.payItems.length) { wrap.style.display = "none"; list.innerHTML = ""; return; }
    wrap.style.display = "block";
    list.innerHTML = m.payItems.map((p) => `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:10px;background:var(--pay-soft);border:1px solid var(--pay-border);">
        <div style="font-size:12.5px;">
          <strong style="color:var(--pay-color);">${fmtINR(p.amount)}</strong>
          <span style="color:var(--text-soft);"> • ${escHtml(formatINDate(p.date))} • ${escHtml(p.mode || "Cash")}${p.note ? ` • ${escHtml(p.note)}` : ""}</span>
        </div>
        <button type="button" class="btn btn-danger btn-icon sm" data-m-del-pay="${escHtml(p.id)}" aria-label="Delete"><svg class="ico sm" viewBox="0 0 24 24"><use href="#i-trash"/></svg></button>
      </div>
    `).join("");
  }

  function handleSavePay() {
    const wkId = $("payWorkerSelect").value;
    const wk = getWorker(wkId);
    const ym = $("payMonth").value || selectedMonth;
    const dateVal = $("payDate").value || localDateStr();
    const amt = parseFloat($("payAmount").value);
    if (!wk) return;
    if (!Number.isFinite(amt) || amt <= 0) { showToast("Enter payment amount."); $("payAmount").focus(); return; }

    const mBefore = calcWorkerMonth(wk, ym);
    const defaultNote = amt >= mBefore.balance - 0.01 && mBefore.balance > 0 ? "Full salary paid" : "Part payment";

    state.payments.push({
      id: makeId("p"), workerId: wkId, month: ym, date: dateVal, amount: round2(amt),
      mode: $("payMode").value || "Cash", note: $("payNote").value.trim() || defaultNote
    });
    saveState();
    $("payAmount").value = "";
    $("payNote").value = "";
    renderPayModalInfo();
    renderActiveView();
    refreshOpenSlip();
    showToast(`${fmtINR(amt)} salary payment saved!`);
  }

  /* ---------- OVERTIME + EXTRA PIECE MODAL ---------- */
  function updateOtPcPreview() {
    const wk = getWorker($("otWorkerId").value);
    if (!wk) return;
    const hrs = Math.max(0, Math.min(24, round2(parseFloat($("otHoursInput").value) || 0)));
    const qty = Math.max(0, round2(parseFloat($("pcQtyInput").value) || 0));
    const rate = Math.max(0, round2(parseFloat($("pcRateInput").value) || 0));
    const otPay = round2(hrs * (wk.otRate || 0));
    const pcPay = round2(qty * rate);
    const total = round2(otPay + pcPay);
    const unit = getUnitName(wk);

    $("otPcPreview").innerHTML = `
      <div><span>OT (${fmtNum(hrs)}h &times; ${fmtINR(wk.otRate || 0)})</span><strong>${fmtINR(otPay)}</strong></div>
      <div><span>Extra (${fmtNum(qty)} ${escHtml(unit)} &times; ${fmtINR(rate)})</span><strong>${fmtINR(pcPay)}</strong></div>
      <div class="tot"><span>Total Extra for Day</span><strong>${fmtINR(total)}</strong></div>
    `;
  }

  function openOtModal(workerId, dateStr) {
    const wk = getWorker(workerId);
    if (!wk) return;
    const rec = getDayRec(dateStr, workerId);
    const unit = getUnitName(wk);
    const activeRate = rec.pieceRate !== null && rec.pieceRate !== undefined
      ? rec.pieceRate
      : (wk.pieceRate || 0);

    $("otWorkerId").value = workerId;
    $("otDate").value = dateStr;
    $("otModalSub").textContent = `${wk.name} • ${formatINDate(dateStr)}`;
    $("otRateBadge").textContent = wk.otRate > 0 ? `${fmtINR(wk.otRate)}/hr` : "Set in Edit";
    $("pcUnitBadge").textContent = unit;
    $("pcQtyLabel").textContent = `Extra ${unit} Qty`;

    $("otHoursInput").value = rec.ot > 0 ? String(rec.ot) : "";
    $("pcQtyInput").value = rec.pieces > 0 ? String(rec.pieces) : "";
    $("pcRateInput").value = activeRate > 0 ? String(activeRate) : "";

    updateOtPcPreview();
    openModal("otModal");
  }

  function saveOtAndPieces() {
    const wkId = $("otWorkerId").value;
    const dateStr = $("otDate").value;
    const wk = getWorker(wkId);
    if (!wk || !dateStr) return;

    const hrs = Math.max(0, Math.min(24, round2(parseFloat($("otHoursInput").value) || 0)));
    const qty = Math.max(0, round2(parseFloat($("pcQtyInput").value) || 0));
    const rateVal = parseFloat($("pcRateInput").value);
    const cleanRate = Number.isFinite(rateVal) && rateVal >= 0 ? round2(rateVal) : (wk.pieceRate || 0);

    const cur = getDayRec(dateStr, wkId);
    setDayRec(dateStr, wkId, cur.status, hrs, qty, qty > 0 ? cleanRate : null);
    closeModal("otModal");
    renderActiveView();
    refreshOpenSlip();

    const parts = [];
    if (hrs > 0) parts.push(`OT ${fmtNum(hrs)}h`);
    if (qty > 0) parts.push(`+${fmtNum(qty)} ${getUnitShort(wk)} (${fmtINR(round2(qty * cleanRate))})`);
    showToast(parts.length ? `${parts.join(" • ")} saved` : "OT & Extra cleared");
  }

  /* ---------- RECEIPT SLIP (HIGHLIGHTED EMPLOYER/STAFF + TAP TO SIGN) ---------- */
  function openSlipModal(workerId, ymOverride) {
    const wk = getWorker(workerId);
    if (!wk) return;
    activeSlipWorkerId = workerId;
    const ym = ymOverride || selectedMonth;
    $("slipMonthInput").value = ym;
    renderReceiptSlip(wk, ym);
    openModal("slipModal");
  }

  function refreshOpenSlip() {
    if ($("slipModal").classList.contains("open") && activeSlipWorkerId) {
      const wk = getWorker(activeSlipWorkerId);
      if (wk) renderReceiptSlip(wk, $("slipMonthInput").value || selectedMonth);
    }
  }

  function renderReceiptSlip(wk, ym) {
    const m = calcWorkerMonth(wk, ym);
    const biz = state.meta.teamName.trim() || "Owner / Employer";
    const bizPhone = state.meta.teamPhone.trim();
    const monLbl = formatMonthLabel(ym);
    const unitName = getUnitName(wk);
    const unitShort = getUnitShort(wk);

    const badgeHtml = m.payState === "paid" && m.gross > 0
      ? `<span class="rcp-badge paid">PAID IN FULL</span>`
      : m.payState === "partial"
        ? `<span class="rcp-badge partial">PARTIAL PAID</span>`
        : `<span class="rcp-badge due">PENDING</span>`;

    const pieceLineHtml = (m.totalPieces > 0 || wk.pieceRate > 0)
      ? `<div class="rcp-line pc"><span>Extra Work (${fmtNum(m.totalPieces)} ${escHtml(unitName)})</span><strong>${fmtINR(m.piecePay)}</strong></div>`
      : "";

    const pieceChips = m.pieceItems.length
      ? `<div class="rcp-chips">${m.pieceItems.map((it) => `<span class="rcp-chip pc">${escHtml(formatINDate(it.date).slice(0, 5))}: ${fmtNum(it.qty)}&times;${fmtINR(it.rate)} = ${fmtINR(it.amount)}</span>`).join("")}</div>`
      : "";

    const advChips = m.advItems.length
      ? `<div class="rcp-chips">${m.advItems.map((a) => `<span class="rcp-chip">Adv ${escHtml(formatINDate(a.date).slice(0, 5))}: ${fmtINR(a.amount)}</span>`).join("")}</div>`
      : "";

    const payChips = m.payItems.length
      ? `<div class="rcp-chips">${m.payItems.map((p) => `<span class="rcp-chip pay">Paid ${escHtml(formatINDate(p.date).slice(0, 5))} (${escHtml(p.mode || "Cash")}): ${fmtINR(p.amount)}${p.note ? ` — ${escHtml(p.note)}` : ""}</span>`).join("")}</div>`
      : "";

    const ownerSign = getSlipSign(wk.id, ym, "owner");
    const staffSign = getSlipSign(wk.id, ym, "staff");

    const totalClass = m.balance < -0.004 ? " due" : (m.payState === "paid" && m.gross > 0 ? " settled" : "");
    const totalLabel = m.balance < -0.004 ? "Excess Paid" : (m.payState === "paid" && m.gross > 0 ? "Balance Due (Settled)" : "Remaining Payable");

    $("receiptSheet").innerHTML = `
      <div class="rcp-stripe"></div>
      <div class="rcp-body">
        <div class="rcp-top">
          <div class="rcp-biz">
            <strong>HaajriBook</strong>
            <small>Attendance &amp; Salary Summary</small>
          </div>
          <div class="rcp-top-right">
            <span class="rcp-month-tag">${escHtml(monLbl)}</span>
            ${badgeHtml}
          </div>
        </div>

        <div class="rcp-parties-grid">
          <div class="rcp-owner-box">
            <span class="rcp-party-kicker">From / Employer</span>
            <strong class="rcp-owner-name">${escHtml(biz)}</strong>
            ${bizPhone ? `<span class="rcp-party-phone">Mob: ${escHtml(bizPhone)}</span>` : ""}
          </div>
          <div class="rcp-staff-box">
            <span class="rcp-party-kicker">To / Staff Member</span>
            <strong class="rcp-name">${escHtml(wk.name)}</strong>
            <div class="rcp-hl-row">
              <span class="rcp-hl role">${escHtml(wk.role || "Staff")}</span>
              <span class="rcp-hl wage">${fmtINR(wk.dailyWage)}/day${wk.otRate > 0 ? ` • OT ${fmtINR(wk.otRate)}/h` : ""}${wk.pieceRate > 0 ? ` • +${fmtINR(wk.pieceRate)}/${escHtml(unitShort)}` : ""}</span>
              ${wk.phone ? `<span class="rcp-hl phone">${escHtml(wk.phone)}</span>` : ""}
            </div>
          </div>
        </div>

        <div class="rcp-grid">
          <div class="rcp-cell p"><strong>${m.pCount}</strong><small>Present</small></div>
          <div class="rcp-cell h"><strong>${m.hCount}</strong><small>Half</small></div>
          <div class="rcp-cell a"><strong>${m.aCount}</strong><small>Absent</small></div>
          <div class="rcp-cell o"><strong>${m.oCount}</strong><small>Off</small></div>
        </div>

        <div class="rcp-lines">
          <div class="rcp-line"><span>Wage (${fmtNum(m.workDays)} days &times; ${fmtINR(wk.dailyWage)})</span><strong>${fmtINR(m.basePay)}</strong></div>
          <div class="rcp-line"><span>Overtime (${fmtNum(m.otHours)} hrs)</span><strong>${fmtINR(m.otPay)}</strong></div>
          ${pieceLineHtml}
          ${pieceChips}
          <div class="rcp-line gross"><span>Total Salary Earned</span><strong>${fmtINR(m.gross)}</strong></div>
          <div class="rcp-line adv"><span>Kharchi / Advance</span><strong>−${fmtINR(m.totalAdv)}</strong></div>
          ${advChips}
          <div class="rcp-line paid"><span>Salary Paid</span><strong>−${fmtINR(m.totalPaid)}</strong></div>
          ${payChips}
        </div>

        <div class="rcp-total${totalClass}">
          <span>${totalLabel}</span>
          <strong>${fmtINR(m.balance)}</strong>
        </div>

        <div class="rcp-sign-grid">
          <button type="button" class="rcp-sign-btn" data-sign-role="owner" aria-label="Add or edit Owner signature">
            <span class="rcp-sign-pad-preview${ownerSign ? " signed" : ""}">
              ${ownerSign ? `<img class="rcp-sign-img" src="${ownerSign}" alt="Owner signature" />` : `<span class="rcp-sign-hint">Tap to sign (optional)</span>`}
            </span>
            <span class="rcp-sign-label">Owner Sign</span>
            <span class="rcp-sign-sub">${ownerSign ? "Tap to edit / remove" : (state.meta.teamName.trim() ? escHtml(state.meta.teamName.trim()) : "Optional digital sign")}</span>
          </button>

          <button type="button" class="rcp-sign-btn" data-sign-role="staff" aria-label="Add or edit Staff signature">
            <span class="rcp-sign-pad-preview${staffSign ? " signed" : ""}">
              ${staffSign ? `<img class="rcp-sign-img" src="${staffSign}" alt="Staff signature" />` : `<span class="rcp-sign-hint">Tap to sign (optional)</span>`}
            </span>
            <span class="rcp-sign-label">Staff Sign</span>
            <span class="rcp-sign-sub">${staffSign ? "Tap to edit / remove" : escHtml(wk.name)}</span>
          </button>
        </div>

        <div class="rcp-foot">
          Informal attendance &amp; payment summary — please verify before settlement.<br />
          Generated: ${escHtml(formatINDate(localDateStr()))} • HaajriBook
        </div>
      </div>
    `;
  }

  /* ---------- OPTIONAL ON-SCREEN SIGNATURE PAD ---------- */
  function setupSignCanvas(existingUrl) {
    const canvas = $("signCanvas");
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rectW = Math.max(240, Math.floor(canvas.getBoundingClientRect().width) || 380);
    signCanvasW = rectW;
    signCanvasH = 190;
    canvas.width = Math.round(signCanvasW * dpr);
    canvas.height = Math.round(signCanvasH * dpr);

    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, signCanvasW, signCanvasH);
    ctx.strokeStyle = "#0c1b18";
    ctx.fillStyle = "#0c1b18";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    signHasInk = false;

    if (existingUrl) drawImageOnSignCanvas(existingUrl);
  }

  function drawImageOnSignCanvas(dataUrl) {
    const canvas = $("signCanvas");
    if (!canvas || !dataUrl) return;
    const img = new Image();
    img.onload = () => {
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, signCanvasW, signCanvasH);
      const scale = Math.min(signCanvasW / img.width, signCanvasH / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      ctx.drawImage(img, (signCanvasW - w) / 2, (signCanvasH - h) / 2, w, h);
      signHasInk = true;
    };
    img.src = dataUrl;
  }

  function openSignModal(role) {
    if (!activeSlipWorkerId) return;
    const ym = $("slipMonthInput").value || selectedMonth;
    activeSignRole = role === "staff" ? "staff" : "owner";
    const existing = getSlipSign(activeSlipWorkerId, ym, activeSignRole);

    $("signModalTitleText").textContent = activeSignRole === "owner" ? "Owner / Employer Signature" : "Staff Signature";
    $("signRemoveBtn").style.display = existing ? "inline-flex" : "none";

    const isOwner = activeSignRole === "owner";
    $("signDefaultWrap").style.display = isOwner ? "flex" : "none";
    $("signSaveDefaultChk").checked = false;
    $("signUseSavedBtn").style.display = isOwner && state.meta.defaultOwnerSign ? "inline-flex" : "none";

    openModal("signModal");
    requestAnimationFrame(() => setupSignCanvas(existing));
  }

  function clearSignPad() {
    const canvas = $("signCanvas");
    if (!canvas) return;
    canvas.getContext("2d").clearRect(0, 0, signCanvasW, signCanvasH);
    signHasInk = false;
  }

  function getCanvasPoint(canvas, e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function handleSaveSign() {
    if (!activeSlipWorkerId) return;
    if (!signHasInk) { showToast("Draw a signature first, or press Cancel."); return; }
    const ym = $("slipMonthInput").value || selectedMonth;
    const dataUrl = $("signCanvas").toDataURL("image/png");

    setSlipSign(activeSlipWorkerId, ym, activeSignRole, dataUrl);
    if (activeSignRole === "owner" && $("signSaveDefaultChk").checked) {
      state.meta.defaultOwnerSign = dataUrl;
      saveState();
    }
    closeModal("signModal");
    refreshOpenSlip();
    showToast(`${activeSignRole === "owner" ? "Owner" : "Staff"} sign added!`);
  }

  function buildSlipText(wk, ym) {
    const m = calcWorkerMonth(wk, ym);
    const biz = state.meta.teamName.trim() || "HaajriBook";
    const unitName = getUnitName(wk);
    const unitShort = getUnitShort(wk);
    const statusText = m.payState === "paid" && m.gross > 0 ? "PAID IN FULL" : m.payState === "partial" ? "PARTIAL PAID" : "PENDING";

    const lines = [
      `*${biz} — ${formatMonthLabel(ym)} Slip* [${statusText}]`,
      `Name: *${wk.name}* (${wk.role || "Staff"})`,
      `Rate: ${fmtINR(wk.dailyWage)}/day${wk.otRate > 0 ? ` | OT: ${fmtINR(wk.otRate)}/hr` : ""}${wk.pieceRate > 0 ? ` | Extra: ${fmtINR(wk.pieceRate)}/${unitShort}` : ""}`,
      `Days: ${m.pCount}P, ${m.hCount}H, ${m.aCount}A, ${m.oCount}O (${fmtNum(m.workDays)} work days)`,
      "----------------",
      `Wage: ${fmtINR(m.basePay)}`,
      `Overtime (${fmtNum(m.otHours)}h): ${fmtINR(m.otPay)}`
    ];
    if (m.totalPieces > 0 || wk.pieceRate > 0) {
      lines.push(`Extra Work (${fmtNum(m.totalPieces)} ${unitName}): ${fmtINR(m.piecePay)}`);
      m.pieceItems.forEach((it) => lines.push(`  • ${formatINDate(it.date)}: ${fmtNum(it.qty)} × ${fmtINR(it.rate)} = ${fmtINR(it.amount)}`));
    }
    lines.push(`*Total Salary Earned: ${fmtINR(m.gross)}*`);
    lines.push(`Kharchi/Adv: −${fmtINR(m.totalAdv)}`);
    m.advItems.forEach((a) => lines.push(`  • Adv ${formatINDate(a.date)}: ${fmtINR(a.amount)} (${a.mode || "Cash"})`));
    lines.push(`Salary Paid: −${fmtINR(m.totalPaid)}`);
    m.payItems.forEach((p) => lines.push(`  • Paid ${formatINDate(p.date)}: ${fmtINR(p.amount)} (${p.mode || "Cash"}${p.note ? `, ${p.note}` : ""})`));
    lines.push("----------------");
    lines.push(`*${m.balance < -0.004 ? "Excess Paid" : m.payState === "paid" && m.gross > 0 ? "Balance Due (Settled)" : "Remaining Payable"}: ${fmtINR(m.balance)}*`);
    lines.push("_Verify entries before payment._");
    return lines.join("\n");
  }

  /* ---------- DEMO / BACKUP / RESTORE / CSV / SHARE ---------- */
  function loadDemoData() {
    if (state.workers.length && !confirm("Add 3 sample staff alongside your existing list?")) return;
    const today = localDateStr();
    const ym = today.slice(0, 7);
    const todayNum = Number(today.slice(8, 10));
    const w1 = makeId("w_demo"), w2 = makeId("w_demo"), w3 = makeId("w_demo");

    state.workers.push(
      { id: w1, name: "Harish Verma", role: "Seat Cover Karigar", phone: "", dailyWage: 500, otRate: 70, pieceRate: 60, pieceUnit: "Gaadi", note: "Sample" },
      { id: w2, name: "Ramesh Pal", role: "Guard", phone: "", dailyWage: 400, otRate: 60, pieceRate: 0, pieceUnit: "", note: "Sample" },
      { id: w3, name: "Imran Khan", role: "Operator", phone: "", dailyWage: 466.67, otRate: 62.5, pieceRate: 50, pieceUnit: "Piece", note: "Sample" }
    );
    for (let d = Math.max(1, todayNum - 5); d <= todayNum; d++) {
      const iso = `${ym}-${String(d).padStart(2, "0")}`;
      setDayRec(iso, w1, d === todayNum - 2 ? "A" : "P", d === todayNum ? 1 : 0, d === todayNum ? 2 : 0, d === todayNum ? 60 : null);
      setDayRec(iso, w2, d === todayNum - 1 ? "O" : "P", 0, 0, null);
      setDayRec(iso, w3, d === todayNum - 3 ? "H" : "P", 0, 0, null);
    }
    state.advances.push({ id: makeId("a"), workerId: w1, date: today, amount: 500, mode: "Cash", note: "Sample" });
    saveState();
    selectedMonth = ym;
    renderActiveView();
    showToast("Sample team loaded!");
  }

  function exportJsonBackup() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `haajribook-backup-${localDateStr()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("Full JSON backup saved!");
  }

  function handleRestoreFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""));
        if (!parsed || !Array.isArray(parsed.workers)) throw new Error("Invalid file");
        if (!confirm(`Restore ${parsed.workers.length} staff and all saved records? This replaces current device data.`)) return;
        state = normalizeState(parsed);
        saveState();
        switchView("home", null, true);
        showToast("Backup restored successfully!");
      } catch (_) {
        showToast("Invalid backup JSON file.");
      }
    };
    reader.readAsText(file);
  }

  function exportCsv() {
    if (!state.workers.length) { showToast("No data to export."); return; }
    const safeCell = (val) => {
      let s = String(val == null ? "" : val).replace(/\r?\n/g, " ");
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
      return `"${s.replace(/"/g, '""')}"`;
    };
    const lines = [
      ["HaajriBook Summary", formatMonthLabel(selectedMonth)].map(safeCell).join(","),
      ["Name", "Role", "Daily Wage", "P", "H", "A", "Off", "Work Days", "OT Hrs", "Extra Qty", "Extra Pay", "Earned", "Kharchi", "Salary Paid", "Balance Due"].map(safeCell).join(",")
    ];
    state.workers.forEach((w) => {
      const m = calcWorkerMonth(w, selectedMonth);
      lines.push([w.name, w.role || "", m.worker.dailyWage, m.pCount, m.hCount, m.aCount, m.oCount, fmtNum(m.workDays), fmtNum(m.otHours), fmtNum(m.totalPieces), m.piecePay, m.gross, m.totalAdv, m.totalPaid, m.balance].map(safeCell).join(","));
    });

    const csv = "\uFEFF" + lines.join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `haajribook-${selectedMonth}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("CSV downloaded!");
  }

  function shareApp() {
    const data = {
      title: "HaajriBook — Staff Attendance & Salary",
      text: "Track full-month attendance (P/H/A/Off), OT, Extra Pieces, Kharchi, Salary Paid & clean A4/WhatsApp slips — free & offline.",
      url: "https://sahilansari-ui.github.io/crewlog/"
    };
    if (navigator.share) navigator.share(data).catch(() => {});
    else copyTextSafe(`${data.text}\n${data.url}`).then(() => showToast("App link copied!"));
  }

  /* ---------- INIT ---------- */
  function init() {
    const splash = $("appSplash");
    if (splash) {
      setTimeout(() => splash.classList.add("hide"), 720);
      setTimeout(() => { if (splash.parentNode) splash.parentNode.removeChild(splash); }, 1300);
    }

    try { history.replaceState({ app: "hb", view: "home" }, ""); } catch (_) {}
    window.addEventListener("popstate", (e) => {
      if (ignoreNextPop) { ignoreNextPop = false; return; }
      if (modalStack.length > 0) { closeModal(modalStack[modalStack.length - 1], true); return; }
      if (e.state && e.state.view) switchView(e.state.view, e.state.workerId || null, true);
      else if (activeView !== "home") switchView("home", null, true);
    });

    let savedTheme = "light", savedLang = "en";
    try { savedTheme = localStorage.getItem(THEME_KEY) || "light"; savedLang = localStorage.getItem(LANG_KEY) || "en"; } catch (_) {}
    applyTheme(savedTheme);
    applyLanguage(savedLang);

    on($("topBrandBtn"), "click", () => switchView("home"));
    on($("topBrandBtn"), "keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); switchView("home"); } });
    on($("langSelect"), "change", (e) => applyLanguage(e.target.value));
    on($("themeToggleBtn"), "click", () => applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark"));

    document.querySelectorAll(".nav-item[data-view]").forEach((btn) => {
      on(btn, "click", () => switchView(btn.getAttribute("data-view")));
    });

    on($("homePrevMonthBtn"), "click", () => { selectedMonth = shiftMonth(selectedMonth, -1); renderHome(); });
    on($("homeNextMonthBtn"), "click", () => { selectedMonth = shiftMonth(selectedMonth, 1); renderHome(); });
    on($("homeSearch"), "input", renderHome);
    on($("homeAddBtn"), "click", () => openWorkerModal(null));
    on($("staffGrid"), "click", (e) => {
      const card = e.target.closest("[data-open-worker]");
      if (card) switchView("worker", card.getAttribute("data-open-worker"));
    });

    on($("wkBackBtn"), "click", () => {
      if (history.state && history.state.view === "worker" && !history.state.modal) {
        try { history.back(); return; } catch (_) {}
      }
      switchView("home", null, true);
    });
    on($("wkEditBtn"), "click", () => { if (activeWorkerId) openWorkerModal(activeWorkerId); });
    on($("wkPrevMonthBtn"), "click", () => { selectedMonth = shiftMonth(selectedMonth, -1); renderWorkerView(); });
    on($("wkNextMonthBtn"), "click", () => { selectedMonth = shiftMonth(selectedMonth, 1); renderWorkerView(); });

    on($("wkFillPresentBtn"), "click", () => {
      const wk = getWorker(activeWorkerId);
      if (!wk) return;
      const todayIso = localDateStr();
      const curYm = todayIso.slice(0, 7);
      if (selectedMonth > curYm) { showToast("Future month cannot be auto-filled."); return; }
      const maxDay = selectedMonth === curYm ? Number(todayIso.slice(8, 10)) : daysInMonth(selectedMonth);
      let count = 0;
      for (let d = 1; d <= maxDay; d++) {
        const iso = `${selectedMonth}-${String(d).padStart(2, "0")}`;
        const rec = getDayRec(iso, wk.id);
        if (!rec.status) { setDayRec(iso, wk.id, "P", rec.ot, rec.pieces, rec.pieceRate); count += 1; }
      }
      renderWorkerView();
      showToast(count > 0 ? `Marked ${count} unmarked days as P!` : "All days up to date are marked.");
    });

    on($("wkClearMonthBtn"), "click", () => {
      const wk = getWorker(activeWorkerId);
      if (!wk) return;
      if (!confirm(`Clear attendance, OT & piece marks for ${wk.name} in ${formatMonthLabel(selectedMonth)}? (Kharchi & Salary Paid stay safe.)`)) return;
      const prefix = selectedMonth + "-";
      Object.keys(state.attendance).forEach((d) => {
        if (d.startsWith(prefix) && state.attendance[d] && state.attendance[d][wk.id]) {
          delete state.attendance[d][wk.id];
          if (!Object.keys(state.attendance[d]).length) delete state.attendance[d];
        }
      });
      saveState(); renderWorkerView(); showToast("Month marks cleared.");
    });

    on($("workerDaysList"), "click", (e) => {
      const row = e.target.closest(".day-row");
      if (!row || !activeWorkerId) return;
      const iso = row.getAttribute("data-date");
      const wk = getWorker(activeWorkerId);
      if (!wk || !iso) return;

      const markBtn = e.target.closest("[data-wk-mark]");
      const otBtn = e.target.closest("[data-wk-ot]");
      const advBtn = e.target.closest("[data-wk-adv]");
      if (markBtn) {
        const targetStatus = markBtn.getAttribute("data-wk-mark");
        const cur = getDayRec(iso, wk.id);
        const nextStatus = cur.status === targetStatus ? "" : targetStatus;
        const nextOt = nextStatus === "A" ? 0 : cur.ot;
        const nextPc = nextStatus === "A" ? 0 : cur.pieces;
        const nextPcRate = nextStatus === "A" ? null : cur.pieceRate;
        setDayRec(iso, wk.id, nextStatus, nextOt, nextPc, nextPcRate);

        row.querySelectorAll("[data-wk-mark]").forEach((b) => b.classList.toggle("active", b.getAttribute("data-wk-mark") === nextStatus));
        const rowOtBtn = row.querySelector("[data-wk-ot]");
        if (rowOtBtn) {
          const updated = { ot: nextOt, pieces: nextPc };
          rowOtBtn.classList.toggle("active", nextOt > 0 || nextPc > 0);
          rowOtBtn.classList.toggle("has-pc", nextOt === 0 && nextPc > 0);
          rowOtBtn.classList.toggle("has-both", nextOt > 0 && nextPc > 0);
          rowOtBtn.textContent = formatOtPcBtnText(updated);
        }
        updateWorkerStatsOnly(wk);
      } else if (otBtn) openOtModal(wk.id, iso);
      else if (advBtn) openAdvModal(wk.id, iso, true);
    });

    on($("wkDockAdvBtn"), "click", () => {
      if (activeWorkerId) {
        const d = localDateStr().startsWith(selectedMonth + "-") ? localDateStr() : `${selectedMonth}-01`;
        openAdvModal(activeWorkerId, d, false);
      }
    });
    on($("wkDockPayBtn"), "click", () => { if (activeWorkerId) openPayModal(activeWorkerId, selectedMonth); });
    on($("wkDockSlipBtn"), "click", () => { if (activeWorkerId) openSlipModal(activeWorkerId, selectedMonth); });

    on($("tdPrevBtn"), "click", () => { todayDate = shiftDate(todayDate, -1); renderTodayView(); });
    on($("tdNextBtn"), "click", () => { todayDate = shiftDate(todayDate, 1); renderTodayView(); });
    on($("tdTodayBtn"), "click", () => { todayDate = localDateStr(); renderTodayView(); });
    on($("tdDateInput"), "change", (e) => { if (e.target.value) { todayDate = e.target.value; renderTodayView(); } });
    on($("tdMarkAllBtn"), "click", () => {
      if (!state.workers.length) { showToast("Add staff first."); return; }
      state.workers.forEach((w) => { const cur = getDayRec(todayDate, w.id); setDayRec(todayDate, w.id, "P", cur.ot, cur.pieces, cur.pieceRate); });
      renderTodayView(); showToast(`All marked Present (${formatINDate(todayDate)})`);
    });

    on($("todayList"), "click", (e) => {
      const card = e.target.closest("[data-td-worker]"); if (!card) return;
      const wId = card.getAttribute("data-td-worker");
      const markBtn = e.target.closest("[data-td-mark]");
      const otBtn = e.target.closest("[data-td-ot]");
      const advBtn = e.target.closest("[data-td-adv]");
      const openBtn = e.target.closest("[data-td-open]");
      if (markBtn) {
        const st = markBtn.getAttribute("data-td-mark");
        const cur = getDayRec(todayDate, wId);
        const nextSt = cur.status === st ? "" : st;
        const nextOt = nextSt === "A" ? 0 : cur.ot;
        const nextPc = nextSt === "A" ? 0 : cur.pieces;
        const nextPcRate = nextSt === "A" ? null : cur.pieceRate;
        setDayRec(todayDate, wId, nextSt, nextOt, nextPc, nextPcRate); renderTodayView();
      } else if (otBtn) openOtModal(wId, todayDate);
      else if (advBtn) openAdvModal(wId, todayDate, false);
      else if (openBtn) { selectedMonth = todayDate.slice(0, 7); switchView("worker", wId); }
    });

    on($("khPrevMonthBtn"), "click", () => { selectedMonth = shiftMonth(selectedMonth, -1); renderKharchiView(); });
    on($("khNextMonthBtn"), "click", () => { selectedMonth = shiftMonth(selectedMonth, 1); renderKharchiView(); });
    on($("khTabAdv"), "click", () => { khLedgerTab = "adv"; renderKharchiView(); });
    on($("khTabPay"), "click", () => { khLedgerTab = "pay"; renderKharchiView(); });
    on($("khAddBtn"), "click", () => {
      const firstId = state.workers[0] && state.workers[0].id;
      if (khLedgerTab === "pay") openPayModal(firstId, selectedMonth);
      else {
        const d = localDateStr().startsWith(selectedMonth + "-") ? localDateStr() : `${selectedMonth}-01`;
        openAdvModal(firstId, d, false);
      }
    });
    on($("kharchiFullList"), "click", (e) => {
      const delAdv = e.target.closest("[data-del-adv]");
      const delPay = e.target.closest("[data-del-pay]");
      if (delAdv && confirm("Delete this kharchi entry?")) {
        state.advances = state.advances.filter((a) => a.id !== delAdv.getAttribute("data-del-adv"));
        saveState(); renderKharchiView(); showToast("Kharchi deleted.");
      } else if (delPay && confirm("Delete this salary payment entry?")) {
        state.payments = state.payments.filter((p) => p.id !== delPay.getAttribute("data-del-pay"));
        saveState(); renderKharchiView(); showToast("Payment deleted.");
      }
    });

    on($("saveSiteBtn"), "click", () => {
      state.meta.teamName = $("teamName").value.trim();
      state.meta.teamPhone = $("teamPhone").value.trim();
      saveState(); showToast("Details saved!");
    });
    on($("moreBackupJsonBtn"), "click", exportJsonBackup);
    on($("moreRestoreJsonBtn"), "click", () => $("restoreFileInput").click());
    on($("restoreFileInput"), "change", (e) => {
      const f = e.target.files && e.target.files[0];
      if (f) handleRestoreFile(f);
      e.target.value = "";
    });
    on($("moreExportCsvBtn"), "click", exportCsv);
    on($("moreShareBtn"), "click", shareApp);
    on($("moreDemoBtn"), "click", loadDemoData);
    on($("moreClearAllBtn"), "click", () => {
      if (!state.workers.length && !state.advances.length && !state.payments.length) { showToast("No saved data."); return; }
      if (confirm("Delete ALL staff, attendance, kharchi, salary payments & signs from this device?")) {
        state = defaultState(); saveState(); renderActiveView(); showToast("All data cleared.");
      }
    });

    on($("workerForm"), "submit", handleWorkerSave);
    on($("wkDeleteBtn"), "click", handleWorkerDelete);
    on($("wkCancelBtn"), "click", () => closeModal("workerModal"));
    on($("wkCloseIconBtn"), "click", () => closeModal("workerModal"));
    on($("wkApplyMonthlyBtn"), "click", () => {
      const m = parseFloat($("wkCalcMonthly").value);
      const d = Math.max(1, parseFloat($("wkCalcDays").value) || 30);
      if (!Number.isFinite(m) || m <= 0) { showToast("Enter monthly salary."); return; }
      $("wkDailyWage").value = String(round2(m / d));
      showToast(`Daily rate set to ₹${round2(m / d)}`);
    });

    on($("advWorkerSelect"), "change", renderAdvModalList);
    on($("advDate"), "change", renderAdvModalList);
    on($("advSaveBtn"), "click", handleSaveAdv);
    on($("advCloseBtn"), "click", () => closeModal("advModal"));
    on($("advCloseIconBtn"), "click", () => closeModal("advModal"));
    on($("advModalList"), "click", (e) => {
      const del = e.target.closest("[data-m-del-adv]"); if (!del) return;
      state.advances = state.advances.filter((a) => a.id !== del.getAttribute("data-m-del-adv"));
      saveState(); renderAdvModalList(); renderActiveView(); refreshOpenSlip(); showToast("Kharchi deleted.");
    });

    on($("payWorkerSelect"), "change", renderPayModalInfo);
    on($("payMonth"), "change", renderPayModalInfo);
    on($("payFillFullBtn"), "click", () => { const val = $("payFillFullBtn").getAttribute("data-fill-amt"); if (val) $("payAmount").value = val; });
    on($("paySaveBtn"), "click", handleSavePay);
    on($("payCloseBtn"), "click", () => closeModal("payModal"));
    on($("payCloseIconBtn"), "click", () => closeModal("payModal"));
    on($("payModalList"), "click", (e) => {
      const del = e.target.closest("[data-m-del-pay]"); if (!del) return;
      state.payments = state.payments.filter((p) => p.id !== del.getAttribute("data-m-del-pay"));
      saveState(); renderPayModalInfo(); renderActiveView(); refreshOpenSlip(); showToast("Payment removed.");
    });

    // OT + Extra Piece modal presets & live preview
    document.querySelectorAll(".ot-preset[data-ot-val]").forEach((btn) => {
      on(btn, "click", () => { $("otHoursInput").value = btn.getAttribute("data-ot-val"); updateOtPcPreview(); });
    });
    document.querySelectorAll(".ot-preset[data-pc-val]").forEach((btn) => {
      on(btn, "click", () => { $("pcQtyInput").value = btn.getAttribute("data-pc-val"); updateOtPcPreview(); });
    });
    on($("otHoursInput"), "input", updateOtPcPreview);
    on($("pcQtyInput"), "input", updateOtPcPreview);
    on($("pcRateInput"), "input", updateOtPcPreview);
    on($("otSaveBtn"), "click", saveOtAndPieces);
    on($("otCancelBtn"), "click", () => closeModal("otModal"));
    on($("otCloseIconBtn"), "click", () => closeModal("otModal"));

    // Receipt Slip + Tap-to-Sign wiring
    on($("slipMonthInput"), "change", (e) => { const wk = getWorker(activeSlipWorkerId); if (wk && e.target.value) renderReceiptSlip(wk, e.target.value); });
    on($("slipCloseIconBtn"), "click", () => closeModal("slipModal"));
    on($("slipPayBtn"), "click", () => { if (activeSlipWorkerId) openPayModal(activeSlipWorkerId, $("slipMonthInput").value || selectedMonth); });
    on($("receiptSheet"), "click", (e) => {
      const signBtn = e.target.closest("[data-sign-role]");
      if (signBtn) openSignModal(signBtn.getAttribute("data-sign-role"));
    });
    on($("slipCopyBtn"), "click", () => {
      const wk = getWorker(activeSlipWorkerId); if (!wk) return;
      copyTextSafe(buildSlipText(wk, $("slipMonthInput").value || selectedMonth)).then(() => showToast("Slip copied!"));
    });
    on($("slipWaBtn"), "click", () => {
      const wk = getWorker(activeSlipWorkerId); if (!wk) return;
      const txt = buildSlipText(wk, $("slipMonthInput").value || selectedMonth);
      copyTextSafe(txt); window.open(waUrl(wk.phone, txt), "_blank", "noopener");
    });
    on($("slipPrintBtn"), "click", () => { document.body.classList.add("printing-slip"); window.print(); });
    window.addEventListener("afterprint", () => document.body.classList.remove("printing-slip"));

    // Signature Pad pointer events (finger & mouse)
    const signCanvas = $("signCanvas");
    if (signCanvas) {
      on(signCanvas, "pointerdown", (e) => {
        e.preventDefault();
        signDrawing = true;
        signHasInk = true;
        try { signCanvas.setPointerCapture(e.pointerId); } catch (_) {}
        const pt = getCanvasPoint(signCanvas, e);
        const ctx = signCanvas.getContext("2d");
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 1.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
      });
      on(signCanvas, "pointermove", (e) => {
        if (!signDrawing) return;
        e.preventDefault();
        const pt = getCanvasPoint(signCanvas, e);
        const ctx = signCanvas.getContext("2d");
        ctx.lineTo(pt.x, pt.y);
        ctx.stroke();
      });
      const stopDraw = () => { signDrawing = false; };
      on(signCanvas, "pointerup", stopDraw);
      on(signCanvas, "pointercancel", stopDraw);
      on(signCanvas, "pointerleave", stopDraw);
    }

    on($("signClearPadBtn"), "click", clearSignPad);
    on($("signUseSavedBtn"), "click", () => {
      if (state.meta.defaultOwnerSign) drawImageOnSignCanvas(state.meta.defaultOwnerSign);
    });
    on($("signRemoveBtn"), "click", () => {
      if (!activeSlipWorkerId) return;
      const ym = $("slipMonthInput").value || selectedMonth;
      setSlipSign(activeSlipWorkerId, ym, activeSignRole, "");
      closeModal("signModal");
      refreshOpenSlip();
      showToast("Signature removed.");
    });
    on($("signSaveBtn"), "click", handleSaveSign);
    on($("signCancelBtn"), "click", () => closeModal("signModal"));
    on($("signCloseBtn"), "click", () => closeModal("signModal"));

    document.querySelectorAll(".modal-backdrop").forEach((bd) => {
      on(bd, "click", (e) => { if (e.target === bd) closeModal(bd.id); });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modalStack.length > 0) closeModal(modalStack[modalStack.length - 1]);
    });

    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault(); deferredInstallPrompt = e;
      if ($("installAppBtn")) $("installAppBtn").style.display = "inline-flex";
    });
    on($("installAppBtn"), "click", async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      if ($("installAppBtn")) $("installAppBtn").style.display = "none";
    });

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js")
        .then((reg) => { if (reg && reg.update) reg.update().catch(() => {}); })
        .catch(() => {});
    }

    renderHome();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
