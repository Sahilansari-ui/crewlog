/* =====================================================================
   HaajriBook v2 — Staff Attendance (P/H/A/O/OT), Kharchi & Clean Slip
   Uses same storage key (crewlog_data_v1) so existing staff stays safe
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
  let advFilterDateOnly = null;
  let deferredInstallPrompt = null;

  /* ---------- LANGUAGE DICTIONARY ---------- */
  const I18N = {
    en: {
      brandSub: "Daily Staff & Wage",
      installApp: "App",
      navStaff: "Staff",
      navToday: "Today",
      navKharchi: "Kharchi",
      navMore: "More",
      heroBalanceLbl: "Net Balance Payable",
      heroDaysLbl: "Work Days",
      heroEarnedLbl: "Total Earned",
      heroAdvLbl: "Kharchi Paid",
      btnAddStaff: "Add Staff",
      secTapStaff: "Tap any staff to open full month",
      secTrend: "Last 7 Days Wage",
      btnClearMo: "Clear Month",
      colDate: "Date",
      colAdv: "Adv",
      btnToday: "Today",
      btnAllP: "All P",
      btnAddKharchi: "Add Kharchi",
      secKharchiLog: "Monthly Kharchi Book",
      secBiz: "Shop / Site Name (For Receipt Slip)",
      lblBizName: "Business / Site Name",
      lblBizPhone: "Mobile (Optional)",
      btnSaveBiz: "Save Details",
      secData: "Backup & Actions",
      secGuide: "How to Use & Legal",
      dockNetLbl: "Net Payable"
    },
    hi: {
      brandSub: "दैनिक हाजिरी व हिसाब",
      installApp: "ऐप",
      navStaff: "स्टाफ",
      navToday: "आज",
      navKharchi: "खर्ची",
      navMore: "अधिक",
      heroBalanceLbl: "बाकी देय रकम",
      heroDaysLbl: "काम के दिन",
      heroEarnedLbl: "कुल कमाई",
      heroAdvLbl: "दी गई खर्ची",
      btnAddStaff: "स्टाफ जोड़ें",
      secTapStaff: "पूरा महीना खोलने के लिए नाम पर टैप करें",
      secTrend: "पिछले 7 दिन की दिहाड़ी",
      btnClearMo: "महीना साफ करें",
      colDate: "तारीख",
      colAdv: "खर्ची",
      btnToday: "आज",
      btnAllP: "सभी P",
      btnAddKharchi: "खर्ची जोड़ें",
      secKharchiLog: "मासिक खर्ची खाता",
      secBiz: "दुकान / साइट नाम (पर्ची के लिए)",
      lblBizName: "व्यापार / साइट का नाम",
      lblBizPhone: "मोबाइल (वैकल्पिक)",
      btnSaveBiz: "सेव करें",
      secData: "बैकअप व अन्य",
      secGuide: "इस्तेमाल व नियम",
      dockNetLbl: "बाकी रकम"
    },
    hinglish: {
      brandSub: "Daily Staff & Hisaab",
      installApp: "App",
      navStaff: "Staff",
      navToday: "Aaj",
      navKharchi: "Kharchi",
      navMore: "More",
      heroBalanceLbl: "Baaki Payable Balance",
      heroDaysLbl: "Kaam Ke Din",
      heroEarnedLbl: "Total Kamai",
      heroAdvLbl: "Kharchi Di",
      btnAddStaff: "Staff Jodo",
      secTapStaff: "Full month kholne ke liye kisi staff par tap karo",
      secTrend: "Pichhle 7 Din Ki Dihadi",
      btnClearMo: "Clear Month",
      colDate: "Date",
      colAdv: "Kharchi",
      btnToday: "Aaj",
      btnAllP: "Sab P",
      btnAddKharchi: "Kharchi Jodo",
      secKharchiLog: "Monthly Kharchi Book",
      secBiz: "Dukaan / Site Name (Slip Ke Liye)",
      lblBizName: "Shop / Site Name",
      lblBizPhone: "Mobile (Optional)",
      btnSaveBiz: "Save Karo",
      secData: "Backup & Actions",
      secGuide: "Kaise Use Karein & Legal",
      dockNetLbl: "Baaki Balance"
    }
  };

  /* ---------- HELPERS ---------- */
  const $ = (id) => document.getElementById(id);
  const on = (el, ev, fn) => { if (el) el.addEventListener(ev, fn); };

  function escHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function makeId(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function fmtINR(val) {
    const n = Math.round(Number(val) || 0);
    return (n < 0 ? "−₹" : "₹") + Math.abs(n).toLocaleString("en-IN");
  }

  function fmtCompact(val) {
    const n = Math.round(Number(val) || 0);
    const abs = Math.abs(n);
    const sign = n < 0 ? "−" : "";
    if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(1)}L`;
    if (abs >= 1000) return `${sign}₹${(abs / 1000).toFixed(abs >= 10000 ? 0 : 1)}k`;
    return `${sign}₹${abs}`;
  }

  function fmtNum(val) {
    const n = Number(val) || 0;
    return Number.isInteger(n) ? String(n) : n.toFixed(1);
  }

  function localDateStr(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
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

  /* ---------- STORAGE (SAME KEY AS v1) ---------- */
  function defaultState() {
    return { meta: { teamName: "", teamPhone: "" }, workers: [], attendance: {}, advances: [] };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(DATA_KEY);
      if (!raw) return defaultState();
      const p = JSON.parse(raw);
      return {
        meta: {
          teamName: String((p && p.meta && p.meta.teamName) || ""),
          teamPhone: String((p && p.meta && p.meta.teamPhone) || "")
        },
        workers: Array.isArray(p && p.workers) ? p.workers : [],
        attendance: p && p.attendance && typeof p.attendance === "object" ? p.attendance : {},
        advances: Array.isArray(p && p.advances) ? p.advances : []
      };
    } catch (_) {
      return defaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(DATA_KEY, JSON.stringify(state));
    } catch (_) {
      showToast("Storage full — export CSV and clear old entries.");
    }
  }

  function getWorker(id) {
    return state.workers.find((w) => w.id === id) || null;
  }

  function getDayRec(dateStr, workerId) {
    const rec = state.attendance[dateStr] && state.attendance[dateStr][workerId];
    return rec
      ? { status: rec.status || "", ot: Math.max(0, Number(rec.ot) || 0) }
      : { status: "", ot: 0 };
  }

  function setDayRec(dateStr, workerId, status, ot) {
    if (!state.attendance[dateStr]) state.attendance[dateStr] = {};
    const cleanOt = Math.max(0, Number(ot) || 0);
    if (!status && cleanOt === 0) {
      delete state.attendance[dateStr][workerId];
      if (!Object.keys(state.attendance[dateStr]).length) delete state.attendance[dateStr];
    } else {
      state.attendance[dateStr][workerId] = { status: status || "", ot: cleanOt };
    }
    saveState();
  }

  function calcDayPay(worker, rec) {
    const wage = Math.max(0, Number(worker.dailyWage) || 0);
    const otRate = Math.max(0, Number(worker.otRate) || 0);
    const base = rec.status === "P" ? wage : rec.status === "H" ? wage * 0.5 : 0;
    const otPay = rec.ot * otRate;
    return { base, otPay, total: base + otPay };
  }

  function workerAdvOnDate(workerId, dateStr) {
    return state.advances
      .filter((a) => a.workerId === workerId && a.date === dateStr)
      .reduce((s, a) => s + (Number(a.amount) || 0), 0);
  }

  function calcWorkerMonth(worker, ym) {
    let pCount = 0, hCount = 0, aCount = 0, oCount = 0;
    let otHours = 0, basePay = 0, otPay = 0;
    const prefix = ym + "-";
    const wage = Math.max(0, Number(worker.dailyWage) || 0);
    const otRate = Math.max(0, Number(worker.otRate) || 0);

    Object.keys(state.attendance).forEach((d) => {
      if (!d.startsWith(prefix)) return;
      const rec = state.attendance[d] && state.attendance[d][worker.id];
      if (!rec) return;
      const st = rec.status || "";
      const ot = Math.max(0, Number(rec.ot) || 0);
      if (st === "P") { pCount += 1; basePay += wage; }
      else if (st === "H") { hCount += 1; basePay += wage * 0.5; }
      else if (st === "A") { aCount += 1; }
      else if (st === "O") { oCount += 1; }
      otHours += ot;
      otPay += ot * otRate;
    });

    const advItems = state.advances
      .filter((a) => a.workerId === worker.id && String(a.date || "").startsWith(prefix))
      .sort((x, y) => String(x.date).localeCompare(String(y.date)));
    const totalAdv = advItems.reduce((s, a) => s + (Number(a.amount) || 0), 0);
    const workDays = pCount + hCount * 0.5;
    const gross = basePay + otPay;
    const net = gross - totalAdv;

    return { worker, ym, pCount, hCount, aCount, oCount, workDays, otHours, basePay, otPay, gross, advItems, totalAdv, net };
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
    if (meta) meta.setAttribute("content", mode === "dark" ? "#0b1211" : "#0f766e");
    try { localStorage.setItem(THEME_KEY, mode); } catch (_) {}
  }

  function applyLanguage(lang) {
    activeLang = I18N[lang] ? lang : "en";
    const dict = I18N[activeLang];
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const k = el.getAttribute("data-i18n");
      if (dict[k]) el.textContent = dict[k];
    });
    if ($("langSelect") && $("langSelect").value !== activeLang) {
      $("langSelect").value = activeLang;
    }
    try { localStorage.setItem(LANG_KEY, activeLang); } catch (_) {}
    renderActiveView();
  }

  /* ---------- VIEW SWITCHER ---------- */
  function switchView(viewName, workerId) {
    const valid = ["home", "worker", "today", "kharchi", "more"];
    activeView = valid.includes(viewName) ? viewName : "home";
    if (activeView === "worker" && workerId) activeWorkerId = workerId;

    document.body.classList.toggle("in-worker-view", activeView === "worker");

    document.querySelectorAll(".view").forEach((v) => {
      v.classList.toggle("active", v.id === `view-${activeView}`);
    });
    document.querySelectorAll(".nav-item").forEach((btn) => {
      const navTarget = activeView === "worker" ? "home" : activeView;
      btn.classList.toggle("active", btn.getAttribute("data-view") === navTarget);
    });

    renderActiveView();
    window.scrollTo({ top: 0, behavior: "instant" });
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
    const totalDays = summaries.reduce((s, m) => s + m.workDays, 0);
    const totalGross = summaries.reduce((s, m) => s + m.gross, 0);
    const totalAdv = summaries.reduce((s, m) => s + m.totalAdv, 0);
    const totalNet = totalGross - totalAdv;

    $("homeNetTotal").textContent = fmtINR(totalNet);
    $("homeWorkDays").textContent = fmtNum(totalDays);
    $("homeGrossTotal").textContent = fmtINR(totalGross);
    $("homeAdvTotal").textContent = fmtINR(totalAdv);

    const grid = $("staffGrid");
    if (!state.workers.length) {
      grid.innerHTML = `
        <div class="card" style="grid-column:1 / -1;">
          <div class="empty-state">
            <strong>No staff added yet</strong>
            <p>Add your staff or labour once, then tap anyone's card to mark the whole month in seconds.</p>
            <div class="empty-actions">
              <button type="button" class="btn btn-brand" id="emptyAddBtn">
                <svg class="ico sm" viewBox="0 0 24 24"><use href="#i-plus"/></svg> Add First Staff
              </button>
              <button type="button" class="btn" id="emptyDemoBtn">Load Demo Team</button>
            </div>
          </div>
        </div>
      `;
      on($("emptyAddBtn"), "click", () => openWorkerModal(null));
      on($("emptyDemoBtn"), "click", loadDemoData);
    } else {
      const q = ($("homeSearch").value || "").trim().toLowerCase();
      const filtered = summaries.filter((m) => {
        if (!q) return true;
        return `${m.worker.name || ""} ${m.worker.role || ""}`.toLowerCase().includes(q);
      });

      if (!filtered.length) {
        grid.innerHTML = `<div class="card" style="grid-column:1 / -1;"><div class="empty-state"><strong>No matching staff</strong><p>Clear your search text to view everyone.</p></div></div>`;
      } else {
        grid.innerHTML = filtered.map((m) => {
          const w = m.worker;
          const chips = [
            `<span class="mini-chip p">${m.pCount}P</span>`,
            m.hCount > 0 ? `<span class="mini-chip h">${m.hCount}H</span>` : "",
            m.aCount > 0 ? `<span class="mini-chip a">${m.aCount}A</span>` : "",
            m.oCount > 0 ? `<span class="mini-chip">${m.oCount}O</span>` : "",
            m.totalAdv > 0 ? `<span class="mini-chip adv">−${fmtINR(m.totalAdv)}</span>` : ""
          ].filter(Boolean).join("");

          return `
            <div class="staff-card" data-open-worker="${escHtml(w.id)}" role="button" tabindex="0">
              <div class="avatar">${escHtml(initials(w.name))}</div>
              <div class="staff-info">
                <strong>${escHtml(w.name)}</strong>
                <span class="staff-role">${escHtml(w.role || "Staff")} &bull; ${fmtINR(w.dailyWage)}/day</span>
                <div class="staff-chips">${chips}</div>
              </div>
              <div class="staff-right">
                <div class="staff-bal${m.net < 0 ? " neg" : ""}">${fmtINR(m.net)}</div>
                <span class="staff-open-hint">Open <svg class="ico sm" viewBox="0 0 24 24"><use href="#i-right"/></svg></span>
              </div>
            </div>
          `;
        }).join("");
      }
    }

    // 7-day mini bars
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const ds = localDateStr(d);
      const lbl = i === 0 ? "Today" : d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }).split(" ")[0];
      let sum = 0;
      state.workers.forEach((w) => { sum += calcDayPay(w, getDayRec(ds, w.id)).total; });
      days.push({ lbl, sum, isToday: i === 0 });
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
    const dockNet = $("wkDockNet");
    dockNet.textContent = fmtINR(m.net);
    dockNet.classList.toggle("neg", m.net < 0);
  }

  function renderWorkerView() {
    const wk = getWorker(activeWorkerId);
    if (!wk) {
      switchView("home");
      return;
    }

    $("wkViewName").textContent = wk.name;
    $("wkViewSub").textContent = `${wk.role || "Staff"} • ${fmtINR(wk.dailyWage)}/day${wk.otRate > 0 ? ` • OT ${fmtINR(wk.otRate)}/hr` : ""}`;
    $("wkMonthLabel").textContent = formatMonthLabel(selectedMonth);
    updateWorkerStatsOnly(wk);

    const todayIso = localDateStr();
    const curYm = todayIso.slice(0, 7);
    const todayNum = Number(todayIso.slice(8, 10));
    const fillBtn = $("wkFillPresentBtn");
    const fillLbl = $("wkFillLabel");

    if (selectedMonth === curYm) {
      fillLbl.textContent = `Fill 1→${todayNum} P`;
      fillBtn.disabled = false;
    } else if (selectedMonth < curYm) {
      fillLbl.textContent = "Fill Full Month P";
      fillBtn.disabled = false;
    } else {
      fillLbl.textContent = "Future Month";
      fillBtn.disabled = true;
    }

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

      const cls = [
        "day-row",
        isToday ? "is-today" : "",
        isFuture ? "is-future" : "",
        isSun ? "is-sun" : ""
      ].filter(Boolean).join(" ");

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
            <button type="button" class="c-btn ot${rec.ot > 0 ? " active" : ""}" data-wk-ot="1" aria-label="Overtime">${rec.ot > 0 ? `${fmtNum(rec.ot)}h` : "OT"}</button>
          </div>

          <button type="button" class="adv-chip-btn${dayAdv > 0 ? " has-adv" : ""}" data-wk-adv="1">
            ${dayAdv > 0 ? fmtINR(dayAdv) : "+ ₹"}
          </button>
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
      wrap.innerHTML = `
        <div class="card">
          <div class="empty-state">
            <strong>No staff to mark</strong>
            <p>Add staff members from the Staff tab first.</p>
            <div class="empty-actions">
              <button type="button" class="btn btn-brand" id="tdAddBtn">Add Staff</button>
            </div>
          </div>
        </div>
      `;
      on($("tdAddBtn"), "click", () => openWorkerModal(null));
      return;
    }

    wrap.innerHTML = state.workers.map((w) => {
      const rec = getDayRec(todayDate, w.id);
      const pay = calcDayPay(w, rec);
      const dayAdv = workerAdvOnDate(w.id, todayDate);

      return `
        <div class="today-card" data-td-worker="${escHtml(w.id)}">
          <div class="today-card-top">
            <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
              <div class="avatar" style="width:38px;height:38px;border-radius:12px;font-size:13px;">${escHtml(initials(w.name))}</div>
              <div style="min-width:0;">
                <strong style="display:block;font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(w.name)}</strong>
                <small style="color:var(--muted);font-size:11.5px;">${fmtINR(w.dailyWage)}/day</small>
              </div>
            </div>
            <div class="circle-group">
              <button type="button" class="c-btn p${rec.status === "P" ? " active" : ""}" data-td-mark="P">P</button>
              <button type="button" class="c-btn h${rec.status === "H" ? " active" : ""}" data-td-mark="H">H</button>
              <button type="button" class="c-btn a${rec.status === "A" ? " active" : ""}" data-td-mark="A">A</button>
              <button type="button" class="c-btn o${rec.status === "O" ? " active" : ""}" data-td-mark="O">O</button>
              <button type="button" class="c-btn ot${rec.ot > 0 ? " active" : ""}" data-td-ot="1">${rec.ot > 0 ? `${fmtNum(rec.ot)}h` : "OT"}</button>
            </div>
          </div>
          <div class="today-card-bottom">
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <span class="mini-chip p">${fmtINR(pay.total)}</span>
              ${dayAdv > 0 ? `<span class="mini-chip adv">Kharchi ${fmtINR(dayAdv)}</span>` : ""}
            </div>
            <div style="display:flex;gap:6px;">
              <button type="button" class="btn btn-amber btn-sm" data-td-adv="1">+ Kharchi</button>
              <button type="button" class="btn btn-sm" data-td-open="1">Full Month</button>
            </div>
          </div>
        </div>
      `;
    }).join("");
  }

  /* ---------- VIEW 4: KHARCHI LEDGER ---------- */
  function renderKharchiView() {
    $("khMonthLabel").textContent = formatMonthLabel(selectedMonth);
    const items = state.advances
      .filter((a) => String(a.date || "").startsWith(selectedMonth + "-"))
      .sort((x, y) => String(y.date).localeCompare(String(x.date)));

    const total = items.reduce((s, a) => s + (Number(a.amount) || 0), 0);
    $("khMonthTotal").textContent = fmtINR(total);

    const wrap = $("kharchiFullList");
    if (!items.length) {
      wrap.innerHTML = `
        <div class="empty-state" style="padding:28px 16px;">
          <strong>No kharchi in ${escHtml(formatMonthLabel(selectedMonth))}</strong>
          <p>Tap "+ Add Kharchi" whenever cash, UPI, or bank advance is given.</p>
        </div>
      `;
      return;
    }

    wrap.innerHTML = items.map((a) => {
      const w = getWorker(a.workerId);
      return `
        <div class="adv-item">
          <div class="adv-item-left">
            <strong>${escHtml(w ? w.name : "Deleted Staff")}</strong>
            <small>${escHtml(formatINDate(a.date))} &bull; ${escHtml(a.mode || "Cash")}${a.note ? ` • ${escHtml(a.note)}` : ""}</small>
          </div>
          <div class="adv-item-right">
            <span class="adv-amt">${fmtINR(a.amount)}</span>
            <button type="button" class="btn btn-danger btn-icon sm" data-del-adv="${escHtml(a.id)}" aria-label="Delete entry">
              <svg class="ico sm" viewBox="0 0 24 24"><use href="#i-trash"/></svg>
            </button>
          </div>
        </div>
      `;
    }).join("");
  }

  /* ---------- VIEW 5: MORE ---------- */
  function renderMoreView() {
    if ($("teamName") && document.activeElement !== $("teamName")) $("teamName").value = state.meta.teamName || "";
    if ($("teamPhone") && document.activeElement !== $("teamPhone")) $("teamPhone").value = state.meta.teamPhone || "";
  }

  /* ---------- MODAL HELPERS ---------- */
  function openModal(id) {
    const el = $(id);
    if (!el) return;
    el.classList.add("open");
    document.body.classList.add("modal-open");
  }

  function closeModal(id) {
    const el = $(id);
    if (!el) return;
    el.classList.remove("open");
    if (!document.querySelector(".modal-backdrop.open")) {
      document.body.classList.remove("modal-open");
    }
  }

  /* ---------- WORKER ADD / EDIT ---------- */
  function openWorkerModal(workerId) {
    const wk = workerId ? getWorker(workerId) : null;
    $("wkModalTitleText").textContent = wk ? "Edit Staff" : "Add Staff";
    $("wkEditId").value = wk ? wk.id : "";
    $("wkName").value = wk ? (wk.name || "") : "";
    $("wkRole").value = wk ? (wk.role || "") : "";
    $("wkPhone").value = wk ? (wk.phone || "") : "";
    $("wkDailyWage").value = wk ? String(wk.dailyWage || "") : "";
    $("wkOtRate").value = wk && wk.otRate ? String(wk.otRate) : "";
    $("wkNote").value = wk ? (wk.note || "") : "";
    $("wkDeleteBtn").style.display = wk ? "inline-flex" : "none";
    openModal("workerModal");
    setTimeout(() => $("wkName").focus(), 80);
  }

  function handleWorkerSave(e) {
    e.preventDefault();
    const editId = $("wkEditId").value.trim();
    const name = $("wkName").value.trim();
    const wage = parseFloat($("wkDailyWage").value);

    if (!name) { showToast("Enter staff name."); $("wkName").focus(); return; }
    if (!Number.isFinite(wage) || wage < 0) { showToast("Enter valid daily wage."); $("wkDailyWage").focus(); return; }

    const rec = {
      id: editId || makeId("w"),
      name,
      role: $("wkRole").value.trim(),
      phone: $("wkPhone").value.trim(),
      dailyWage: Math.round(wage),
      otRate: Math.max(0, Math.round(parseFloat($("wkOtRate").value) || 0)),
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
    saveState();
    closeModal("workerModal");
    if (activeView === "worker" && activeWorkerId === id) {
      activeWorkerId = null;
      switchView("home");
    } else {
      renderActiveView();
    }
    showToast(`${wk.name} deleted.`);
  }

  /* ---------- KHARCHI MODAL ---------- */
  function openAdvModal(workerId, dateStr, filterByDate = false) {
    if (!state.workers.length) {
      showToast("Add staff first.");
      return;
    }
    const sel = $("advWorkerSelect");
    sel.innerHTML = state.workers
      .map((w) => `<option value="${escHtml(w.id)}">${escHtml(w.name)}</option>`)
      .join("");
    if (workerId && getWorker(workerId)) sel.value = workerId;

    $("advDate").value = dateStr || localDateStr();
    $("advAmount").value = "";
    $("advNote").value = "";
    $("advMode").value = "Cash";
    advFilterDateOnly = filterByDate ? $("advDate").value : null;

    renderAdvModalList();
    openModal("advModal");
    setTimeout(() => $("advAmount").focus(), 80);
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
    if (!items.length) {
      wrap.style.display = "none";
      list.innerHTML = "";
      return;
    }
    wrap.style.display = "block";
    list.innerHTML = items.map((a) => `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:10px;background:var(--surface-2);border:1px solid var(--line);">
        <div style="font-size:12.5px;">
          <strong style="color:var(--h-color);">${fmtINR(a.amount)}</strong>
          <span style="color:var(--muted);"> • ${escHtml(formatINDate(a.date))} • ${escHtml(a.mode || "Cash")}${a.note ? ` • ${escHtml(a.note)}` : ""}</span>
        </div>
        <button type="button" class="btn btn-danger btn-icon sm" data-m-del-adv="${escHtml(a.id)}" aria-label="Delete">
          <svg class="ico sm" viewBox="0 0 24 24"><use href="#i-trash"/></svg>
        </button>
      </div>
    `).join("");
  }

  function handleSaveAdv() {
    const wkId = $("advWorkerSelect").value;
    const dateVal = $("advDate").value || localDateStr();
    const amt = parseFloat($("advAmount").value);
    if (!wkId || !getWorker(wkId)) return;
    if (!Number.isFinite(amt) || amt <= 0) {
      showToast("Enter valid amount.");
      $("advAmount").focus();
      return;
    }

    state.advances.push({
      id: makeId("a"),
      workerId: wkId,
      date: dateVal,
      amount: Math.round(amt),
      mode: $("advMode").value || "Cash",
      note: $("advNote").value.trim()
    });
    saveState();
    $("advAmount").value = "";
    $("advNote").value = "";
    renderAdvModalList();
    renderActiveView();
    showToast(`${fmtINR(amt)} kharchi saved!`);
  }

  /* ---------- OVERTIME MODAL ---------- */
  function openOtModal(workerId, dateStr) {
    const wk = getWorker(workerId);
    if (!wk) return;
    const rec = getDayRec(dateStr, workerId);
    $("otWorkerId").value = workerId;
    $("otDate").value = dateStr;
    $("otModalSub").textContent = `${wk.name} • ${formatINDate(dateStr)}${wk.otRate > 0 ? ` (${fmtINR(wk.otRate)}/hr)` : " (Set OT rate in Edit)"}`;
    $("otHoursInput").value = rec.ot > 0 ? String(rec.ot) : "";
    openModal("otModal");
  }

  function saveOtHours(val) {
    const wkId = $("otWorkerId").value;
    const dateStr = $("otDate").value;
    const wk = getWorker(wkId);
    if (!wk || !dateStr) return;
    const hrs = Math.max(0, Math.min(24, parseFloat(val) || 0));
    const cur = getDayRec(dateStr, wkId);
    setDayRec(dateStr, wkId, cur.status, hrs);
    closeModal("otModal");
    renderActiveView();
    showToast(hrs > 0 ? `OT ${fmtNum(hrs)}h saved` : "OT cleared");
  }

  /* ---------- ULTRA-CLEAN RECEIPT SLIP ---------- */
  function openSlipModal(workerId, ymOverride) {
    const wk = getWorker(workerId);
    if (!wk) return;
    activeSlipWorkerId = workerId;
    const ym = ymOverride || selectedMonth;
    $("slipMonthInput").value = ym;
    renderReceiptSlip(wk, ym);
    openModal("slipModal");
  }

  function renderReceiptSlip(wk, ym) {
    const m = calcWorkerMonth(wk, ym);
    const biz = state.meta.teamName.trim() || "HaajriBook";
    const bizPhone = state.meta.teamPhone.trim();
    const monLbl = formatMonthLabel(ym);

    const advChips = m.advItems.length
      ? `<div class="rcp-adv-chips">${m.advItems.map((a) => `<span class="rcp-adv-chip">${escHtml(formatINDate(a.date).slice(0, 5))}: ${fmtINR(a.amount)}</span>`).join("")}</div>`
      : "";

    $("receiptSheet").innerHTML = `
      <div class="rcp-stripe"></div>
      <div class="rcp-body">
        <div class="rcp-top">
          <div class="rcp-biz">
            <strong>${escHtml(biz)}</strong>
            <small>Payment Summary${bizPhone ? ` • ${escHtml(bizPhone)}` : ""}</small>
          </div>
          <span class="rcp-month-tag">${escHtml(monLbl)}</span>
        </div>

        <div class="rcp-person">
          <div>
            <strong>${escHtml(wk.name)}</strong>
            <span>${escHtml(wk.role || "Staff")}${wk.phone ? ` • ${escHtml(wk.phone)}` : ""}</span>
          </div>
          <div class="rcp-rate">
            <strong>${fmtINR(wk.dailyWage)}</strong>
            <span>per day${wk.otRate > 0 ? ` • OT ${fmtINR(wk.otRate)}/h` : ""}</span>
          </div>
        </div>

        <div class="rcp-grid">
          <div class="rcp-cell p"><strong>${m.pCount}</strong><small>Present</small></div>
          <div class="rcp-cell h"><strong>${m.hCount}</strong><small>Half</small></div>
          <div class="rcp-cell a"><strong>${m.aCount}</strong><small>Absent</small></div>
          <div class="rcp-cell o"><strong>${m.oCount}</strong><small>Off</small></div>
        </div>

        <div class="rcp-lines">
          <div class="rcp-line">
            <span>Wage (${fmtNum(m.workDays)} days)</span>
            <strong>${fmtINR(m.basePay)}</strong>
          </div>
          <div class="rcp-line">
            <span>Overtime (${fmtNum(m.otHours)} hrs)</span>
            <strong>${fmtINR(m.otPay)}</strong>
          </div>
          <div class="rcp-line sub">
            <span>Kharchi / Advance</span>
            <strong>−${fmtINR(m.totalAdv)}</strong>
          </div>
          ${advChips}
        </div>

        <div class="rcp-total${m.net < 0 ? " due" : ""}">
          <span>${m.net < 0 ? "Advance Excess" : "Net Payable"}</span>
          <strong>${fmtINR(m.net)}</strong>
        </div>

        <div class="rcp-sign">
          <div>Owner Sign</div>
          <div>Staff Sign</div>
        </div>

        <div class="rcp-foot">
          Informal attendance summary — please verify before payment.<br />
          Date: ${escHtml(formatINDate(localDateStr()))} • HaajriBook
        </div>
      </div>
    `;
  }

  function buildSlipText(wk, ym) {
    const m = calcWorkerMonth(wk, ym);
    const biz = state.meta.teamName.trim() || "HaajriBook";
    const lines = [
      `*${biz} — ${formatMonthLabel(ym)} Slip*`,
      `Name: *${wk.name}* (${wk.role || "Staff"})`,
      `Rate: ${fmtINR(wk.dailyWage)}/day${wk.otRate > 0 ? ` | OT: ${fmtINR(wk.otRate)}/hr` : ""}`,
      `Days: ${m.pCount}P, ${m.hCount}H, ${m.aCount}A, ${m.oCount}O (${fmtNum(m.workDays)} work days)`,
      "----------------",
      `Wage: ${fmtINR(m.basePay)}`,
      `Overtime (${fmtNum(m.otHours)}h): ${fmtINR(m.otPay)}`,
      `Kharchi/Adv: −${fmtINR(m.totalAdv)}`
    ];
    if (m.advItems.length) {
      m.advItems.forEach((a) => {
        lines.push(`  • ${formatINDate(a.date)}: ${fmtINR(a.amount)} (${a.mode || "Cash"})`);
      });
    }
    lines.push("----------------");
    lines.push(`*${m.net < 0 ? "Advance Excess" : "Net Payable"}: ${fmtINR(m.net)}*`);
    lines.push("_Verify entries before payment._");
    return lines.join("\n");
  }

  /* ---------- DEMO / CSV / SHARE ---------- */
  function loadDemoData() {
    if (state.workers.length && !confirm("Add 3 sample workers alongside your existing list?")) return;
    const today = localDateStr();
    const ym = today.slice(0, 7);
    const todayNum = Number(today.slice(8, 10));
    const w1 = makeId("w_demo"), w2 = makeId("w_demo"), w3 = makeId("w_demo");

    state.workers.push(
      { id: w1, name: "Harish Verma", role: "Helper", phone: "", dailyWage: 500, otRate: 70, note: "Sample" },
      { id: w2, name: "Ramesh Pal", role: "Guard", phone: "", dailyWage: 400, otRate: 60, note: "Sample" },
      { id: w3, name: "Imran Khan", role: "Operator", phone: "", dailyWage: 650, otRate: 90, note: "Sample" }
    );
    for (let d = Math.max(1, todayNum - 5); d <= todayNum; d++) {
      const iso = `${ym}-${String(d).padStart(2, "0")}`;
      setDayRec(iso, w1, d === todayNum - 2 ? "A" : "P", d === todayNum ? 1 : 0);
      setDayRec(iso, w2, d === todayNum - 1 ? "O" : "P", 0);
      setDayRec(iso, w3, d === todayNum - 3 ? "H" : "P", 0);
    }
    state.advances.push(
      { id: makeId("a"), workerId: w1, date: today, amount: 500, mode: "Cash", note: "Sample" }
    );
    saveState();
    selectedMonth = ym;
    renderActiveView();
    showToast("Sample team loaded!");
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
      ["Name", "Role", "Daily Wage", "P", "H", "A", "Off", "Work Days", "OT Hrs", "Earned", "Kharchi", "Net Payable"].map(safeCell).join(",")
    ];
    state.workers.forEach((w) => {
      const m = calcWorkerMonth(w, selectedMonth);
      lines.push([w.name, w.role || "", w.dailyWage, m.pCount, m.hCount, m.aCount, m.oCount, fmtNum(m.workDays), fmtNum(m.otHours), Math.round(m.gross), Math.round(m.totalAdv), Math.round(m.net)].map(safeCell).join(","));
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
      title: "HaajriBook — Simple Staff Attendance",
      text: "Track full-month attendance (P/H/A/Off), OT, Kharchi & WhatsApp salary slips — free, offline & private.",
      url: "https://sahilansari-ui.github.io/crewlog/"
    };
    if (navigator.share) navigator.share(data).catch(() => {});
    else copyTextSafe(`${data.text}\n${data.url}`).then(() => showToast("App link copied!"));
  }

  /* ---------- INIT ---------- */
  function init() {
    let savedTheme = "light";
    let savedLang = "en";
    try {
      savedTheme = localStorage.getItem(THEME_KEY) || "light";
      savedLang = localStorage.getItem(LANG_KEY) || "en";
    } catch (_) {}
    applyTheme(savedTheme);
    applyLanguage(savedLang);

    // Topbar
    on($("topBrandBtn"), "click", () => switchView("home"));
    on($("topBrandBtn"), "keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); switchView("home"); } });
    on($("langSelect"), "change", (e) => applyLanguage(e.target.value));
    on($("themeToggleBtn"), "click", () => {
      const cur = document.documentElement.getAttribute("data-theme");
      applyTheme(cur === "dark" ? "light" : "dark");
    });

    // Bottom / Sidebar Navigation
    document.querySelectorAll(".nav-item[data-view]").forEach((btn) => {
      on(btn, "click", () => switchView(btn.getAttribute("data-view")));
    });

    // Home Dashboard
    on($("homePrevMonthBtn"), "click", () => { selectedMonth = shiftMonth(selectedMonth, -1); renderHome(); });
    on($("homeNextMonthBtn"), "click", () => { selectedMonth = shiftMonth(selectedMonth, 1); renderHome(); });
    on($("homeSearch"), "input", renderHome);
    on($("homeAddBtn"), "click", () => openWorkerModal(null));
    on($("staffGrid"), "click", (e) => {
      const card = e.target.closest("[data-open-worker]");
      if (card) switchView("worker", card.getAttribute("data-open-worker"));
    });

    // Worker Full-Month View
    on($("wkBackBtn"), "click", () => switchView("home"));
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
        if (!rec.status) {
          setDayRec(iso, wk.id, "P", rec.ot);
          count += 1;
        }
      }
      renderWorkerView();
      showToast(count > 0 ? `Marked ${count} unmarked days as P!` : "All days up to date are already marked.");
    });

    on($("wkClearMonthBtn"), "click", () => {
      const wk = getWorker(activeWorkerId);
      if (!wk) return;
      if (!confirm(`Clear all attendance marks for ${wk.name} in ${formatMonthLabel(selectedMonth)}? (Kharchi entries stay safe.)`)) return;
      const prefix = selectedMonth + "-";
      Object.keys(state.attendance).forEach((d) => {
        if (d.startsWith(prefix) && state.attendance[d] && state.attendance[d][wk.id]) {
          delete state.attendance[d][wk.id];
          if (!Object.keys(state.attendance[d]).length) delete state.attendance[d];
        }
      });
      saveState();
      renderWorkerView();
      showToast("Month cleared.");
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
        const nextOt = (nextStatus === "A" || nextStatus === "") ? 0 : cur.ot;
        setDayRec(iso, wk.id, nextStatus, nextOt);

        // Update row in-place so mobile scroll doesn't jump
        row.querySelectorAll("[data-wk-mark]").forEach((b) => {
          b.classList.toggle("active", b.getAttribute("data-wk-mark") === nextStatus);
        });
        const rowOtBtn = row.querySelector("[data-wk-ot]");
        if (rowOtBtn) {
          rowOtBtn.classList.toggle("active", nextOt > 0);
          rowOtBtn.textContent = nextOt > 0 ? `${fmtNum(nextOt)}h` : "OT";
        }
        updateWorkerStatsOnly(wk);
      } else if (otBtn) {
        openOtModal(wk.id, iso);
      } else if (advBtn) {
        openAdvModal(wk.id, iso, true);
      }
    });

    on($("wkDockAdvBtn"), "click", () => {
      if (activeWorkerId) {
        const defaultDate = localDateStr().startsWith(selectedMonth + "-") ? localDateStr() : `${selectedMonth}-01`;
        openAdvModal(activeWorkerId, defaultDate, false);
      }
    });
    on($("wkDockSlipBtn"), "click", () => {
      if (activeWorkerId) openSlipModal(activeWorkerId, selectedMonth);
    });

    // Today Roll Call View
    on($("tdPrevBtn"), "click", () => { todayDate = shiftDate(todayDate, -1); renderTodayView(); });
    on($("tdNextBtn"), "click", () => { todayDate = shiftDate(todayDate, 1); renderTodayView(); });
    on($("tdTodayBtn"), "click", () => { todayDate = localDateStr(); renderTodayView(); });
    on($("tdDateInput"), "change", (e) => { if (e.target.value) { todayDate = e.target.value; renderTodayView(); } });
    on($("tdMarkAllBtn"), "click", () => {
      if (!state.workers.length) { showToast("Add staff first."); return; }
      state.workers.forEach((w) => {
        const cur = getDayRec(todayDate, w.id);
        setDayRec(todayDate, w.id, "P", cur.ot);
      });
      renderTodayView();
      showToast(`All marked Present (${formatINDate(todayDate)})`);
    });

    on($("todayList"), "click", (e) => {
      const card = e.target.closest("[data-td-worker]");
      if (!card) return;
      const wId = card.getAttribute("data-td-worker");
      const markBtn = e.target.closest("[data-td-mark]");
      const otBtn = e.target.closest("[data-td-ot]");
      const advBtn = e.target.closest("[data-td-adv]");
      const openBtn = e.target.closest("[data-td-open]");

      if (markBtn) {
        const st = markBtn.getAttribute("data-td-mark");
        const cur = getDayRec(todayDate, wId);
        const nextSt = cur.status === st ? "" : st;
        const nextOt = (nextSt === "A" || nextSt === "") ? 0 : cur.ot;
        setDayRec(todayDate, wId, nextSt, nextOt);
        renderTodayView();
      } else if (otBtn) {
        openOtModal(wId, todayDate);
      } else if (advBtn) {
        openAdvModal(wId, todayDate, false);
      } else if (openBtn) {
        selectedMonth = todayDate.slice(0, 7);
        switchView("worker", wId);
      }
    });

    // Kharchi View
    on($("khPrevMonthBtn"), "click", () => { selectedMonth = shiftMonth(selectedMonth, -1); renderKharchiView(); });
    on($("khNextMonthBtn"), "click", () => { selectedMonth = shiftMonth(selectedMonth, 1); renderKharchiView(); });
    on($("khAddBtn"), "click", () => {
      const defaultDate = localDateStr().startsWith(selectedMonth + "-") ? localDateStr() : `${selectedMonth}-01`;
      openAdvModal(state.workers[0] && state.workers[0].id, defaultDate, false);
    });
    on($("kharchiFullList"), "click", (e) => {
      const del = e.target.closest("[data-del-adv]");
      if (!del) return;
      if (!confirm("Delete this kharchi entry?")) return;
      const id = del.getAttribute("data-del-adv");
      state.advances = state.advances.filter((a) => a.id !== id);
      saveState();
      renderKharchiView();
      showToast("Entry deleted.");
    });

    // More View
    on($("saveSiteBtn"), "click", () => {
      state.meta.teamName = $("teamName").value.trim();
      state.meta.teamPhone = $("teamPhone").value.trim();
      saveState();
      showToast("Details saved!");
    });
    on($("moreExportCsvBtn"), "click", exportCsv);
    on($("moreShareBtn"), "click", shareApp);
    on($("moreDemoBtn"), "click", loadDemoData);
    on($("moreClearAllBtn"), "click", () => {
      if (!state.workers.length && !state.advances.length) { showToast("No saved data."); return; }
      if (confirm("Delete ALL staff, attendance & kharchi data from this device?")) {
        state = defaultState();
        saveState();
        renderActiveView();
        showToast("All data cleared.");
      }
    });

    // Worker Modal
    on($("workerForm"), "submit", handleWorkerSave);
    on($("wkDeleteBtn"), "click", handleWorkerDelete);
    on($("wkCancelBtn"), "click", () => closeModal("workerModal"));
    on($("wkCloseIconBtn"), "click", () => closeModal("workerModal"));

    // Kharchi Modal
    on($("advWorkerSelect"), "change", renderAdvModalList);
    on($("advDate"), "change", renderAdvModalList);
    on($("advSaveBtn"), "click", handleSaveAdv);
    on($("advCloseBtn"), "click", () => closeModal("advModal"));
    on($("advCloseIconBtn"), "click", () => closeModal("advModal"));
    on($("advModalList"), "click", (e) => {
      const del = e.target.closest("[data-m-del-adv]");
      if (!del) return;
      const id = del.getAttribute("data-m-del-adv");
      state.advances = state.advances.filter((a) => a.id !== id);
      saveState();
      renderAdvModalList();
      renderActiveView();
      showToast("Kharchi deleted.");
    });

    // OT Modal
    document.querySelectorAll(".ot-preset[data-ot-val]").forEach((btn) => {
      on(btn, "click", () => {
        $("otHoursInput").value = btn.getAttribute("data-ot-val");
        saveOtHours(btn.getAttribute("data-ot-val"));
      });
    });
    on($("otSaveBtn"), "click", () => saveOtHours($("otHoursInput").value));
    on($("otCancelBtn"), "click", () => closeModal("otModal"));
    on($("otCloseIconBtn"), "click", () => closeModal("otModal"));

    // Slip Modal
    on($("slipMonthInput"), "change", (e) => {
      const wk = getWorker(activeSlipWorkerId);
      if (wk && e.target.value) renderReceiptSlip(wk, e.target.value);
    });
    on($("slipCloseIconBtn"), "click", () => closeModal("slipModal"));
    on($("slipCopyBtn"), "click", () => {
      const wk = getWorker(activeSlipWorkerId);
      if (!wk) return;
      copyTextSafe(buildSlipText(wk, $("slipMonthInput").value || selectedMonth)).then(() => showToast("Slip copied!"));
    });
    on($("slipWaBtn"), "click", () => {
      const wk = getWorker(activeSlipWorkerId);
      if (!wk) return;
      const txt = buildSlipText(wk, $("slipMonthInput").value || selectedMonth);
      copyTextSafe(txt);
      window.open(waUrl(wk.phone, txt), "_blank", "noopener");
    });
    on($("slipPrintBtn"), "click", () => {
      document.body.classList.add("printing-slip");
      window.print();
    });
    window.addEventListener("afterprint", () => document.body.classList.remove("printing-slip"));

    // Close modals on backdrop / Escape
    document.querySelectorAll(".modal-backdrop").forEach((bd) => {
      on(bd, "click", (e) => { if (e.target === bd) closeModal(bd.id); });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        document.querySelectorAll(".modal-backdrop.open").forEach((m) => closeModal(m.id));
      }
    });

    // PWA Install
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      if ($("installAppBtn")) $("installAppBtn").style.display = "inline-flex";
    });
    on($("installAppBtn"), "click", async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      if ($("installAppBtn")) $("installAppBtn").style.display = "none";
    });

    // Service Worker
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
