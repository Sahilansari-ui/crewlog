/* =====================================================================
   CrewLog v1 — Attendance (P/H/A/OT), Kharchi/Advance & Salary Slip Engine
   Zero login • Private localStorage • DD/MM/YYYY • EN / HI / Hinglish
   ===================================================================== */
(function () {
  "use strict";

  const DATA_KEY = "crewlog_data_v1";
  const THEME_KEY = "crewlog_theme_v1";
  const LANG_KEY = "crewlog_lang_v1";

  let state = loadState();
  let activePage = "attendance";
  let activeLang = "en";
  let selectedDate = localDateStr();
  let selectedMonth = selectedDate.slice(0, 7);
  let activeSlipWorkerId = null;
  let deferredInstallPrompt = null;

  /* ---------- LANGUAGE DICTIONARY (EN / HI / HINGLISH) ---------- */
  const I18N = {
    en: {
      brandSub: "Attendance, Advance & Slip",
      installApp: "Install",
      allTools: "Tools",
      navAtt: "Attendance",
      navDash: "Dashboard",
      navGuide: "Guide",
      navLegal: "Legal",
      heroTitle: "Simple Worker Attendance & Advance Register",
      heroSub: "Mark Present (P), Half-Day (H), Absent (A), add Overtime hours or Kharchi/Advance in seconds, and share clean monthly salary slips on WhatsApp.",
      btnToday: "Today",
      btnMarkAll: "All Present",
      btnShareApp: "Share",
      btnAddWorker: "Add Worker",
      kpiPresentLbl: "Present (Full)",
      kpiHalfLbl: "Half-Day",
      kpiAbsentLbl: "Absent",
      kpiPayLbl: "Day Wage",
      teamListHead: "Team / Staff Register",
      siteHead: "Optional: Shop / Contractor Name (Shown on Slips)",
      btnSaveDetails: "Save Name",
      lblTeamName: "Shop / Site / Contractor Name",
      lblTeamPhone: "Contact Mobile (Optional)",
      dashTitle: "Monthly Hisaab Dashboard",
      dashSub: "Check working days, overtime, kharchi/advance given, and net payable balance for each worker.",
      dKpiDays: "Total Work Days",
      dKpiEarned: "Total Earned",
      dKpiAdv: "Kharchi / Advance",
      dKpiNet: "Net Balance Payable"
    },
    hi: {
      brandSub: "हाजिरी, खर्ची व सैलरी स्लिप",
      installApp: "इंस्टॉल",
      allTools: "टूल्स",
      navAtt: "हाजिरी",
      navDash: "डैशबोर्ड",
      navGuide: "गाइड",
      navLegal: "नियम",
      heroTitle: "आसान मिस्त्री / लेबर हाजिरी और खर्ची रजिस्टर",
      heroSub: "एक टैप में Present (P), Half-Day (H), Absent (A), ओवरटाइम और एडवांस/खर्ची लिखें, और व्हाट्सएप पर साफ मासिक पर्ची भेजें।",
      btnToday: "आज",
      btnMarkAll: "सभी Present",
      btnShareApp: "शेयर",
      btnAddWorker: "वर्कर जोड़ें",
      kpiPresentLbl: "Present (पूरा दिन)",
      kpiHalfLbl: "Half-Day (आधा दिन)",
      kpiAbsentLbl: "Absent (छुट्टी)",
      kpiPayLbl: "आज की दिहाड़ी",
      teamListHead: "टीम / स्टाफ हाजिरी लिस्ट",
      siteHead: "वैकल्पिक: दुकान / साइट / ठेकेदार का नाम (स्लिप पर दिखेगा)",
      btnSaveDetails: "नाम सेव करें",
      lblTeamName: "दुकान / साइट / ठेकेदार का नाम",
      lblTeamPhone: "संपर्क मोबाइल (वैकल्पिक)",
      dashTitle: "मासिक हिसाब डैशबोर्ड",
      dashSub: "हर वर्कर के काम के दिन, ओवरटाइम, दी गई खर्ची और बाकी बकाया रकम देखें।",
      dKpiDays: "कुल काम के दिन",
      dKpiEarned: "कुल कमाई",
      dKpiAdv: "खर्ची / एडवांस",
      dKpiNet: "बाकी देय रकम"
    },
    hinglish: {
      brandSub: "Haajri, Kharchi & Slip",
      installApp: "Install",
      allTools: "Tools",
      navAtt: "Haajri",
      navDash: "Dashboard",
      navGuide: "Guide",
      navLegal: "Legal",
      heroTitle: "Aasaan Mistri / Staff Haajri & Kharchi Register",
      heroSub: "1-tap mein Present (P), Half-Day (H), Absent (A), Overtime aur Advance/Kharchi likho, aur WhatsApp par saaf monthly hisaab slip bhejo.",
      btnToday: "Aaj",
      btnMarkAll: "Sab Present",
      btnShareApp: "Share",
      btnAddWorker: "Worker Jodo",
      kpiPresentLbl: "Present (Full)",
      kpiHalfLbl: "Half-Day",
      kpiAbsentLbl: "Absent",
      kpiPayLbl: "Din Ki Dihadi",
      teamListHead: "Team / Staff Haajri List",
      siteHead: "Optional: Dukaan / Site / Contractor Name (Slip par dikhega)",
      btnSaveDetails: "Name Save",
      lblTeamName: "Dukaan / Site / Contractor Name",
      lblTeamPhone: "Contact Mobile (Optional)",
      dashTitle: "Monthly Hisaab Dashboard",
      dashSub: "Har worker ke kaam ke din, overtime, kharchi/advance aur baaki payable balance dekho.",
      dKpiDays: "Total Kaam Ke Din",
      dKpiEarned: "Total Kamai",
      dKpiAdv: "Kharchi / Advance",
      dKpiNet: "Baaki Balance"
    }
  };

  /* ---------- SAFE HELPERS ---------- */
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

  function fmtDays(val) {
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
    const parts = String(iso || localDateStr()).split("-").map(Number);
    const d = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
    d.setDate(d.getDate() + deltaDays);
    return localDateStr(d);
  }

  function formatINDate(iso) {
    if (!iso || typeof iso !== "string") return "";
    const parts = iso.split("-");
    if (parts.length !== 3) return iso;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }

  function formatMonthLabel(ym) {
    if (!ym || !/^\d{4}-\d{2}$/.test(ym)) return ym || "";
    const [y, m] = ym.split("-").map(Number);
    const d = new Date(y, m - 1, 1);
    return d.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  }

  function initials(name) {
    const words = String(name || "W").trim().split(/\s+/).filter(Boolean);
    if (!words.length) return "W";
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0][0] + words[words.length - 1][0]).toUpperCase();
  }

  function showToast(msg) {
    const el = $("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => el.classList.remove("show"), 2600);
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

  /* ---------- STATE LOAD / SAVE ---------- */
  function defaultState() {
    return {
      meta: { teamName: "", teamPhone: "" },
      workers: [],
      attendance: {},
      advances: []
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(DATA_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return {
        meta: parsed && parsed.meta ? {
          teamName: String(parsed.meta.teamName || ""),
          teamPhone: String(parsed.meta.teamPhone || "")
        } : { teamName: "", teamPhone: "" },
        workers: Array.isArray(parsed && parsed.workers) ? parsed.workers : [],
        attendance: (parsed && parsed.attendance && typeof parsed.attendance === "object") ? parsed.attendance : {},
        advances: Array.isArray(parsed && parsed.advances) ? parsed.advances : []
      };
    } catch (_) {
      return defaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(DATA_KEY, JSON.stringify(state));
    } catch (_) {
      showToast("Storage full — please export CSV and clear old logs.");
    }
    if ($("navWorkerCount")) $("navWorkerCount").textContent = String(state.workers.length);
  }

  function getWorkerById(id) {
    return state.workers.find((w) => w.id === id) || null;
  }

  function getDayRecord(dateStr, workerId) {
    const day = state.attendance[dateStr];
    if (!day || !day[workerId]) return { status: "", ot: 0 };
    return {
      status: day[workerId].status || "",
      ot: Math.max(0, Number(day[workerId].ot) || 0)
    };
  }

  function setDayRecord(dateStr, workerId, status, ot) {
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

  function calcWorkerMonth(worker, ym) {
    let pCount = 0;
    let hCount = 0;
    let aCount = 0;
    let otHours = 0;
    let basePay = 0;
    let otPay = 0;
    const dayEntries = [];

    const prefix = ym + "-";
    const wage = Math.max(0, Number(worker.dailyWage) || 0);
    const otRate = Math.max(0, Number(worker.otRate) || 0);

    Object.keys(state.attendance)
      .filter((d) => d.startsWith(prefix))
      .sort()
      .forEach((d) => {
        const rec = state.attendance[d] && state.attendance[d][worker.id];
        if (!rec) return;
        const st = rec.status || "";
        const ot = Math.max(0, Number(rec.ot) || 0);
        if (!st && ot === 0) return;

        if (st === "P") pCount += 1;
        else if (st === "H") hCount += 1;
        else if (st === "A") aCount += 1;
        otHours += ot;

        const dBase = st === "P" ? wage : st === "H" ? wage * 0.5 : 0;
        const dOt = ot * otRate;
        basePay += dBase;
        otPay += dOt;
        dayEntries.push({ date: d, status: st, ot, earned: dBase + dOt });
      });

    const advItems = state.advances
      .filter((a) => a.workerId === worker.id && String(a.date || "").startsWith(prefix))
      .sort((x, y) => String(x.date).localeCompare(String(y.date)));

    const totalAdv = advItems.reduce((s, a) => s + (Number(a.amount) || 0), 0);
    const workDays = pCount + hCount * 0.5;
    const gross = basePay + otPay;
    const net = gross - totalAdv;

    return {
      worker,
      ym,
      pCount,
      hCount,
      aCount,
      workDays,
      otHours,
      basePay,
      otPay,
      gross,
      advItems,
      totalAdv,
      net,
      dayEntries
    };
  }

  function workerAdvForDate(workerId, dateStr) {
    return state.advances
      .filter((a) => a.workerId === workerId && a.date === dateStr)
      .reduce((s, a) => s + (Number(a.amount) || 0), 0);
  }

  /* ---------- THEME & LANGUAGE ---------- */
  function applyTheme(theme) {
    const mode = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", mode);
    const btn = $("themeToggleBtn");
    if (btn) {
      btn.innerHTML = `<svg class="ico-svg" viewBox="0 0 24 24"><use href="${mode === "dark" ? "#i-sun" : "#i-moon"}"/></svg>`;
      btn.setAttribute("title", mode === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode");
    }
    const meta = $("metaThemeColor");
    if (meta) meta.setAttribute("content", mode === "dark" ? "#0f172a" : "#1d4ed8");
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
    renderAttendancePage();
    if (activePage === "dashboard") renderDashboard();
  }

  /* ---------- PAGE NAVIGATION ---------- */
  function switchPage(pageName) {
    const valid = ["attendance", "dashboard", "guide", "legal"];
    activePage = valid.includes(pageName) ? pageName : "attendance";

    document.querySelectorAll(".app-page").forEach((sec) => {
      sec.classList.toggle("active", sec.id === `page-${activePage}`);
    });
    document.querySelectorAll(".page-tab").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-page") === activePage);
    });

    if (activePage === "dashboard") renderDashboard();
    else if (activePage === "attendance") renderAttendancePage();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ---------- RENDER PAGE 1: ATTENDANCE ---------- */
  function updateDaySummaryKPIs() {
    let p = 0, h = 0, a = 0, unmarked = 0, totalPay = 0, totalOt = 0;

    state.workers.forEach((w) => {
      const rec = getDayRecord(selectedDate, w.id);
      if (rec.status === "P") p += 1;
      else if (rec.status === "H") h += 1;
      else if (rec.status === "A") a += 1;
      else unmarked += 1;

      totalOt += rec.ot;
      totalPay += calcDayPay(w, rec).total;
    });

    const todayAdv = state.advances
      .filter((ad) => ad.date === selectedDate)
      .reduce((s, ad) => s + (Number(ad.amount) || 0), 0);

    $("kpiPresent").textContent = String(p);
    $("kpiHalf").textContent = String(h);
    $("kpiAbsent").textContent = String(a);
    $("kpiTodayPay").textContent = fmtINR(totalPay);
    $("kpiTodayPaySub").textContent = totalOt > 0 ? `Incl. ${fmtDays(totalOt)}h OT` : "Incl. overtime";

    const todayStr = localDateStr();
    let realTodayP = 0, realTodayWage = 0;
    state.workers.forEach((w) => {
      const r = getDayRecord(todayStr, w.id);
      if (r.status === "P" || r.status === "H") realTodayP += r.status === "P" ? 1 : 0.5;
      realTodayWage += calcDayPay(w, r).total;
    });

    if ($("miniTodayDate")) $("miniTodayDate").textContent = `Today (${formatINDate(todayStr)})`;
    if ($("miniTodayPresent")) $("miniTodayPresent").textContent = `${fmtDays(realTodayP)} Work Days`;
    if ($("miniTodayWage")) $("miniTodayWage").textContent = `${fmtINR(realTodayWage)} earned today`;
    if ($("navWorkerCount")) $("navWorkerCount").textContent = String(state.workers.length);

    const disp = formatINDate(selectedDate);
    let summary = "";
    if (!state.workers.length) {
      summary = activeLang === "hi"
        ? `<strong>सरल जानकारी:</strong> ऊपर <strong>वर्कर जोड़ें</strong> दबाकर अपनी टीम जोड़ें — फिर रोज़ <strong>P</strong>, <strong>H</strong>, या <strong>A</strong> दबाकर हाजिरी व खर्ची लिखें।`
        : activeLang === "hinglish"
          ? `<strong>Seedhi Baat:</strong> Upar <strong>Worker Jodo</strong> dabao ya demo team load karo — fir roz <strong>P / H / A</strong> dabakar haajri aur kharchi track karo.`
          : `<strong>Simple Summary:</strong> Add your workers once, then tap <strong>P</strong>, <strong>H</strong>, or <strong>A</strong> daily to track attendance, overtime, and kharchi automatically.`;
    } else if (activeLang === "hi") {
      summary = `<strong>${escHtml(disp)} का सार:</strong> <strong>${p} Present</strong>, <strong>${h} Half-Day</strong>, <strong>${a} Absent</strong>${unmarked ? `, ${unmarked} बाकी` : ""}। आज की कुल दिहाड़ी करीब <strong>${fmtINR(totalPay)}</strong>${todayAdv ? ` और खर्ची/एडवांस <strong>${fmtINR(todayAdv)}</strong>` : ""}।`;
    } else if (activeLang === "hinglish") {
      summary = `<strong>${escHtml(disp)} ka Hisaab:</strong> <strong>${p} Present</strong>, <strong>${h} Half-Day</strong>, <strong>${a} Absent</strong>${unmarked ? `, ${unmarked} unmarked` : ""}. Total dihadi <strong>${fmtINR(totalPay)}</strong>${todayAdv ? ` aur aaj kharchi <strong>${fmtINR(todayAdv)}</strong>` : ""}.`;
    } else {
      summary = `<strong>Summary for ${escHtml(disp)}:</strong> <strong>${p} Present</strong>, <strong>${h} Half-Day</strong>, <strong>${a} Absent</strong>${unmarked ? `, ${unmarked} unmarked` : ""}. Total wage earned is <strong>${fmtINR(totalPay)}</strong>${todayAdv ? ` with <strong>${fmtINR(todayAdv)}</strong> kharchi/advance given` : ""}.`;
    }
    if ($("plainExplainText")) $("plainExplainText").innerHTML = summary;
  }

  function renderAttendancePage() {
    if ($("attDateInput")) $("attDateInput").value = selectedDate;
    if ($("attDateLabel")) $("attDateLabel").textContent = formatINDate(selectedDate);
    if ($("teamName") && document.activeElement !== $("teamName")) $("teamName").value = state.meta.teamName || "";
    if ($("teamPhone") && document.activeElement !== $("teamPhone")) $("teamPhone").value = state.meta.teamPhone || "";

    updateDaySummaryKPIs();

    const wrap = $("workerList");
    if (!wrap) return;

    if (!state.workers.length) {
      wrap.innerHTML = `
        <div class="empty-state">
          <strong>No workers added yet</strong>
          <p>Add your first worker (Mistri, Helper, Staff) with daily wage rate, or load 3 sample workers to test how CrewLog works.</p>
          <div class="empty-actions">
            <button type="button" class="btn btn-primary" id="emptyAddWorkerBtn">
              <svg class="ico-svg sm" viewBox="0 0 24 24"><use href="#i-plus"/></svg> Add First Worker
            </button>
            <button type="button" class="btn" id="emptyDemoBtn">
              Load Demo Team (3 Workers)
            </button>
          </div>
        </div>
      `;
      on($("emptyAddWorkerBtn"), "click", () => openWorkerModal(null));
      on($("emptyDemoBtn"), "click", loadDemoData);
      return;
    }

    const q = ($("attSearch").value || "").trim().toLowerCase();
    const filterSt = $("attFilterStatus").value || "all";

    const list = state.workers.filter((w) => {
      if (q) {
        const hay = `${w.name || ""} ${w.role || ""} ${w.phone || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filterSt !== "all") {
        const st = getDayRecord(selectedDate, w.id).status;
        if (filterSt === "unmarked" && st !== "") return false;
        if (filterSt !== "unmarked" && st !== filterSt) return false;
      }
      return true;
    });

    if (!list.length) {
      wrap.innerHTML = `
        <div class="empty-state">
          <strong>No workers match this filter</strong>
          <p>Clear your search box or switch the status dropdown back to All Status.</p>
        </div>
      `;
      return;
    }

    const curMonth = selectedDate.slice(0, 7);
    wrap.innerHTML = list.map((w) => {
      const rec = getDayRecord(selectedDate, w.id);
      const pay = calcDayPay(w, rec);
      const dayAdv = workerAdvForDate(w.id, selectedDate);
      const mSummary = calcWorkerMonth(w, curMonth);
      const netCls = mSummary.net < 0 ? "color:var(--absent);" : "color:var(--present);";

      return `
        <div class="worker-row" data-worker-id="${escHtml(w.id)}" data-status="${escHtml(rec.status)}">
          <div class="worker-top">
            <div class="worker-identity">
              <div class="worker-avatar">${escHtml(initials(w.name))}</div>
              <div class="worker-meta">
                <strong>${escHtml(w.name)}</strong>
                <small>
                  ${escHtml(w.role || "Worker")} &bull; ${fmtINR(w.dailyWage)}/day${w.otRate > 0 ? ` &bull; OT ${fmtINR(w.otRate)}/hr` : ""}
                </small>
              </div>
            </div>

            <div class="att-group" role="group" aria-label="Attendance for ${escHtml(w.name)}">
              <button type="button" class="att-btn p${rec.status === "P" ? " active" : ""}" data-act="mark" data-status="P" title="Present (Full Day)">P</button>
              <button type="button" class="att-btn h${rec.status === "H" ? " active" : ""}" data-act="mark" data-status="H" title="Half-Day">H</button>
              <button type="button" class="att-btn a${rec.status === "A" ? " active" : ""}" data-act="mark" data-status="A" title="Absent">A</button>
              <button type="button" class="att-btn clear" data-act="mark" data-status="" title="Clear mark">&times;</button>
            </div>
          </div>

          <div class="worker-bottom">
            <div class="worker-metrics">
              <div class="ot-box" title="Overtime hours for this date">
                <span>OT hrs</span>
                <input type="number" min="0" max="24" step="0.5" class="ot-input" data-worker-id="${escHtml(w.id)}" value="${rec.ot ? String(rec.ot) : ""}" placeholder="0" aria-label="Overtime hours for ${escHtml(w.name)}" />
              </div>
              <span class="mini-pill earned" data-role="day-earned">${fmtINR(pay.total)} today</span>
              ${dayAdv > 0 ? `<span class="mini-pill adv">Kharchi: ${fmtINR(dayAdv)}</span>` : ""}
              <span class="mini-pill" style="${netCls}">Bal: ${fmtINR(mSummary.net)}</span>
            </div>

            <div class="worker-actions">
              <button type="button" class="btn btn-amber btn-sm" data-act="advance" data-id="${escHtml(w.id)}">
                <svg class="ico-svg sm" viewBox="0 0 24 24"><use href="#i-wallet"/></svg> Kharchi
              </button>
              <button type="button" class="btn btn-sm" data-act="slip" data-id="${escHtml(w.id)}">
                <svg class="ico-svg sm" viewBox="0 0 24 24"><use href="#i-doc"/></svg> Slip
              </button>
              <button type="button" class="btn btn-icon btn-sm" data-act="edit" data-id="${escHtml(w.id)}" title="Edit Worker" aria-label="Edit ${escHtml(w.name)}">
                <svg class="ico-svg sm" viewBox="0 0 24 24"><use href="#i-edit"/></svg>
              </button>
            </div>
          </div>
        </div>
      `;
    }).join("");
  }

  /* ---------- RENDER PAGE 2: MONTHLY DASHBOARD ---------- */
  function renderDashboard() {
    if ($("dashMonthInput")) $("dashMonthInput").value = selectedMonth;
    if ($("dashMonthLabel")) $("dashMonthLabel").textContent = formatMonthLabel(selectedMonth);

    const summaries = state.workers.map((w) => calcWorkerMonth(w, selectedMonth));
    const totalDays = summaries.reduce((s, x) => s + x.workDays, 0);
    const totalOt = summaries.reduce((s, x) => s + x.otHours, 0);
    const totalGross = summaries.reduce((s, x) => s + x.gross, 0);
    const totalAdv = summaries.reduce((s, x) => s + x.totalAdv, 0);
    const totalAdvEntries = summaries.reduce((s, x) => s + x.advItems.length, 0);
    const totalNet = totalGross - totalAdv;

    $("dashManDays").textContent = fmtDays(totalDays);
    $("dashWorkersSub").textContent = `${state.workers.length} worker${state.workers.length === 1 ? "" : "s"}`;
    $("dashGrossEarned").textContent = fmtINR(totalGross);
    $("dashOtSub").textContent = `${fmtDays(totalOt)} hrs overtime`;
    $("dashTotalAdv").textContent = fmtINR(totalAdv);
    $("dashAdvCountSub").textContent = `${totalAdvEntries} entr${totalAdvEntries === 1 ? "y" : "ies"}`;
    $("dashNetPayable").textContent = fmtINR(totalNet);
    $("dashNetSub").textContent = totalNet < 0 ? "Overpaid / advance exceeds" : "Earned minus advance";

    // 7-day bar chart (ending on today)
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const ds = localDateStr(d);
      const lbl = d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
      let wageSum = 0;
      state.workers.forEach((w) => {
        wageSum += calcDayPay(w, getDayRecord(ds, w.id)).total;
      });
      days.push({ ds, lbl, val: wageSum, isToday: i === 0 });
    }
    const maxDay = Math.max(1, ...days.map((d) => d.val));

    $("dailyBarChart").innerHTML = days.map((d) => {
      const pct = d.val > 0 ? Math.max(6, Math.round((d.val / maxDay) * 100)) : 2;
      return `
        <div class="bar-col${d.isToday ? " today" : ""}">
          <span class="bar-val">${d.val > 0 ? fmtCompact(d.val) : "—"}</span>
          <div class="bar-track"><div class="bar-fill" style="height:${pct}%;"></div></div>
          <span class="bar-day">${escHtml(d.isToday ? "Today" : d.lbl)}</span>
        </div>
      `;
    }).join("");

    // Attendance breakdown bars for selectedMonth
    const pSum = summaries.reduce((s, x) => s + x.pCount, 0);
    const hSum = summaries.reduce((s, x) => s + x.hCount, 0);
    const aSum = summaries.reduce((s, x) => s + x.aCount, 0);
    const totMarks = Math.max(1, pSum + hSum + aSum);

    $("attBreakdown").innerHTML = `
      <div class="cat-row">
        <div class="cat-meta"><span>Present (Full Days)</span><span>${pSum} (${Math.round((pSum / totMarks) * 100)}%)</span></div>
        <div class="cat-track"><div class="cat-fill p" style="width:${(pSum / totMarks) * 100}%;"></div></div>
      </div>
      <div class="cat-row">
        <div class="cat-meta"><span>Half-Days (0.5 Day)</span><span>${hSum} (${Math.round((hSum / totMarks) * 100)}%)</span></div>
        <div class="cat-track"><div class="cat-fill h" style="width:${(hSum / totMarks) * 100}%;"></div></div>
      </div>
      <div class="cat-row">
        <div class="cat-meta"><span>Absent</span><span>${aSum} (${Math.round((aSum / totMarks) * 100)}%)</span></div>
        <div class="cat-track"><div class="cat-fill a" style="width:${(aSum / totMarks) * 100}%;"></div></div>
      </div>
    `;

    // Monthly worker settlement table
    const q = ($("dashSearch").value || "").trim().toLowerCase();
    const filtered = summaries.filter((s) => {
      if (!q) return true;
      return `${s.worker.name || ""} ${s.worker.role || ""}`.toLowerCase().includes(q);
    });

    const tableWrap = $("monthlyTableWrap");
    if (!state.workers.length) {
      tableWrap.innerHTML = `
        <div class="empty-state">
          <strong>No workers yet</strong>
          <p>Add workers in the Attendance tab to see monthly balances and printable salary slips here.</p>
        </div>
      `;
    } else if (!filtered.length) {
      tableWrap.innerHTML = `
        <div class="empty-state">
          <strong>No matching worker</strong>
          <p>Try clearing the search box above.</p>
        </div>
      `;
    } else {
      const rowsHtml = filtered.map((s) => `
        <tr>
          <td>
            <strong>${escHtml(s.worker.name)}</strong>
            <div style="font-size:11.5px;color:var(--muted);">${escHtml(s.worker.role || "Worker")} &bull; ${fmtINR(s.worker.dailyWage)}/day</div>
          </td>
          <td>${fmtDays(s.workDays)} <span style="font-size:11px;color:var(--muted);">(${s.pCount}P ${s.hCount}H ${s.aCount}A)</span></td>
          <td class="num">${fmtDays(s.otHours)} hr</td>
          <td class="num">${fmtINR(s.gross)}</td>
          <td class="num">${fmtINR(s.totalAdv)}</td>
          <td class="num ${s.net < 0 ? "net-neg" : "net-pos"}">${fmtINR(s.net)}</td>
          <td class="no-print" style="white-space:nowrap;">
            <div style="display:flex;gap:6px;justify-content:flex-end;">
              <button type="button" class="btn btn-amber btn-sm" data-dash-adv="${escHtml(s.worker.id)}">Kharchi</button>
              <button type="button" class="btn btn-primary btn-sm" data-dash-slip="${escHtml(s.worker.id)}">Slip</button>
            </div>
          </td>
        </tr>
      `).join("");

      tableWrap.innerHTML = `
        <table class="data-table">
          <thead>
            <tr>
              <th>Worker</th>
              <th>Days Worked</th>
              <th style="text-align:right;">OT</th>
              <th style="text-align:right;">Earned</th>
              <th style="text-align:right;">Kharchi</th>
              <th style="text-align:right;">Net Bal</th>
              <th class="no-print" style="text-align:right;">Actions</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      `;
    }

    // Monthly Kharchi / Advance Log
    const monthAdvs = state.advances
      .filter((a) => String(a.date || "").startsWith(selectedMonth + "-"))
      .sort((x, y) => String(y.date).localeCompare(String(x.date)));

    $("advMonthCountTag").textContent = `${monthAdvs.length} Entr${monthAdvs.length === 1 ? "y" : "ies"}`;
    const advWrap = $("advanceHistoryWrap");
    if (!monthAdvs.length) {
      advWrap.innerHTML = `
        <div class="empty-state" style="padding:26px 16px;">
          <strong>No kharchi / advance recorded in ${escHtml(formatMonthLabel(selectedMonth))}</strong>
          <span>Use the Kharchi button on any worker row to add cash, UPI, or bank advances.</span>
        </div>
      `;
    } else {
      const advRows = monthAdvs.map((a) => {
        const w = getWorkerById(a.workerId);
        return `
          <tr>
            <td style="white-space:nowrap;">${escHtml(formatINDate(a.date))}</td>
            <td><strong>${escHtml(w ? w.name : "Deleted Worker")}</strong></td>
            <td>${escHtml(a.mode || "Cash")}</td>
            <td>${escHtml(a.note || "—")}</td>
            <td class="num" style="font-weight:800;color:var(--half);">${fmtINR(a.amount)}</td>
            <td class="no-print" style="text-align:right;">
              <button type="button" class="btn btn-danger btn-sm" data-del-adv="${escHtml(a.id)}">Delete</button>
            </td>
          </tr>
        `;
      }).join("");

      advWrap.innerHTML = `
        <table class="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Worker</th>
              <th>Mode</th>
              <th>Note</th>
              <th style="text-align:right;">Amount</th>
              <th class="no-print" style="text-align:right;">Action</th>
            </tr>
          </thead>
          <tbody>${advRows}</tbody>
        </table>
      `;
    }
  }

  /* ---------- MODALS HELPERS ---------- */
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

  /* ---------- WORKER ADD / EDIT MODAL ---------- */
  function openWorkerModal(workerId) {
    const wk = workerId ? getWorkerById(workerId) : null;
    $("workerModalTitleText").textContent = wk ? "Edit Worker" : "Add Worker";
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

  function handleWorkerSubmit(e) {
    e.preventDefault();
    const editId = $("wkEditId").value.trim();
    const name = $("wkName").value.trim();
    const wage = parseFloat($("wkDailyWage").value);

    if (!name) {
      showToast("Please enter worker name.");
      $("wkName").focus();
      return;
    }
    if (!Number.isFinite(wage) || wage < 0) {
      showToast("Please enter valid daily wage.");
      $("wkDailyWage").focus();
      return;
    }

    const record = {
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
      if (idx >= 0) state.workers[idx] = record;
      showToast("Worker updated!");
    } else {
      state.workers.push(record);
      showToast(`${name} added!`);
    }

    saveState();
    closeModal("workerModal");
    renderAttendancePage();
    if (activePage === "dashboard") renderDashboard();
  }

  function handleWorkerDelete() {
    const id = $("wkEditId").value.trim();
    const wk = getWorkerById(id);
    if (!wk) return;
    if (!confirm(`Delete "${wk.name}" and all their attendance & kharchi records?`)) return;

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
    renderAttendancePage();
    if (activePage === "dashboard") renderDashboard();
    showToast(`${wk.name} deleted.`);
  }

  /* ---------- KHARCHI / ADVANCE MODAL ---------- */
  function openAdvanceModal(workerId) {
    const wk = getWorkerById(workerId);
    if (!wk) return;
    $("advWorkerId").value = wk.id;
    $("advModalTitleText").textContent = `Kharchi / Advance — ${wk.name}`;
    $("advDate").value = selectedDate;
    $("advAmount").value = "";
    $("advNote").value = "";
    $("advMode").value = "Cash";
    renderAdvanceModalList(wk.id);
    openModal("advanceModal");
    setTimeout(() => $("advAmount").focus(), 80);
  }

  function renderAdvanceModalList(workerId) {
    const items = state.advances
      .filter((a) => a.workerId === workerId)
      .sort((x, y) => String(y.date).localeCompare(String(x.date)));

    const listEl = $("advHistoryList");
    if (!items.length) {
      listEl.innerHTML = `<div style="font-size:12.5px;color:var(--muted);padding:10px;background:var(--surface-2);border-radius:9px;text-align:center;">No advance entries yet for this worker.</div>`;
      return;
    }

    listEl.innerHTML = items.map((a) => `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 11px;border-radius:10px;background:var(--surface-2);border:1px solid var(--line);">
        <div>
          <strong style="font-size:13.5px;color:var(--half);">${fmtINR(a.amount)}</strong>
          <span style="font-size:12px;color:var(--text-soft);"> &bull; ${escHtml(a.mode || "Cash")}</span>
          <div style="font-size:11.5px;color:var(--muted);">${escHtml(formatINDate(a.date))}${a.note ? ` • ${escHtml(a.note)}` : ""}</div>
        </div>
        <button type="button" class="btn btn-danger btn-sm" data-modal-del-adv="${escHtml(a.id)}">Delete</button>
      </div>
    `).join("");
  }

  function handleSaveAdvance() {
    const workerId = $("advWorkerId").value.trim();
    const dateVal = $("advDate").value || selectedDate;
    const amt = parseFloat($("advAmount").value);
    if (!workerId || !getWorkerById(workerId)) return;
    if (!Number.isFinite(amt) || amt <= 0) {
      showToast("Enter a valid advance amount.");
      $("advAmount").focus();
      return;
    }

    state.advances.push({
      id: makeId("a"),
      workerId,
      date: dateVal,
      amount: Math.round(amt),
      mode: $("advMode").value || "Cash",
      note: $("advNote").value.trim()
    });
    saveState();
    $("advAmount").value = "";
    $("advNote").value = "";
    renderAdvanceModalList(workerId);
    renderAttendancePage();
    if (activePage === "dashboard") renderDashboard();
    showToast(`${fmtINR(amt)} kharchi saved!`);
  }

  /* ---------- SALARY / HISAAB SLIP MODAL ---------- */
  function openSlipModal(workerId, ymOverride) {
    const wk = getWorkerById(workerId);
    if (!wk) return;
    activeSlipWorkerId = workerId;
    const ym = ymOverride || (activePage === "dashboard" ? selectedMonth : selectedDate.slice(0, 7));
    $("slipMonthInput").value = ym;
    renderSlipSheet(wk, ym);
    openModal("slipModal");
  }

  function renderSlipSheet(wk, ym) {
    const m = calcWorkerMonth(wk, ym);
    const bizName = state.meta.teamName.trim() || "CrewLog Informal Register";
    const bizPhone = state.meta.teamPhone.trim();
    const monthLbl = formatMonthLabel(ym);
    const todayLbl = formatINDate(localDateStr());

    const advHtml = m.advItems.length
      ? m.advItems.map((a) => `
          <tr>
            <td>Kharchi / Advance (${escHtml(formatINDate(a.date))})</td>
            <td>${escHtml(a.mode || "Cash")}${a.note ? ` — ${escHtml(a.note)}` : ""}</td>
            <td class="num">−${fmtINR(a.amount)}</td>
          </tr>
        `).join("")
      : `<tr><td colspan="2" style="color:#64748b;">No kharchi / advance recorded this month</td><td class="num">₹0</td></tr>`;

    $("slipSheet").innerHTML = `
      <div class="slip-legal-banner">
        Informal Work &amp; Advance Summary Only &mdash; Not an Official PF / ESI / Statutory Wage Slip
      </div>
      <div class="slip-head">
        <div>
          <strong>${escHtml(bizName)}</strong>
          <span>Monthly Hisaab Slip &bull; ${escHtml(monthLbl)}</span>
        </div>
        <div class="slip-meta">
          <div><strong>Date:</strong> ${escHtml(todayLbl)}</div>
          ${bizPhone ? `<div><strong>Contact:</strong> ${escHtml(bizPhone)}</div>` : ""}
        </div>
      </div>

      <div class="slip-worker-box">
        <strong>Worker:</strong> ${escHtml(wk.name)} &bull; <strong>Role:</strong> ${escHtml(wk.role || "Worker")}<br />
        <strong>Daily Wage:</strong> ${fmtINR(wk.dailyWage)}/day${wk.otRate > 0 ? ` &bull; <strong>OT Rate:</strong> ${fmtINR(wk.otRate)}/hr` : ""}
        ${wk.phone ? ` &bull; <strong>Phone:</strong> ${escHtml(wk.phone)}` : ""}
      </div>

      <table class="slip-table">
        <thead>
          <tr>
            <th>Item</th>
            <th>Details</th>
            <th style="text-align:right;">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Attendance Pay</td>
            <td>${fmtDays(m.workDays)} work days (${m.pCount} Full, ${m.hCount} Half, ${m.aCount} Absent)</td>
            <td class="num">${fmtINR(m.basePay)}</td>
          </tr>
          <tr>
            <td>Overtime (OT)</td>
            <td>${fmtDays(m.otHours)} hrs @ ${fmtINR(wk.otRate || 0)}/hr</td>
            <td class="num">${fmtINR(m.otPay)}</td>
          </tr>
          <tr style="background:#f8fafc;font-weight:700;">
            <td colspan="2">Gross Total Earned</td>
            <td class="num">${fmtINR(m.gross)}</td>
          </tr>
          ${advHtml}
          <tr class="${m.net < 0 ? "due-row" : "total-row"}">
            <td colspan="2">${m.net < 0 ? "Advance Excess (Pending Adjustment)" : "Net Balance Payable"}</td>
            <td class="num">${fmtINR(m.net)}</td>
          </tr>
        </tbody>
      </table>

      <div class="slip-sign-row">
        <div>Employer / Contractor Sign</div>
        <div>Worker Sign / Received</div>
      </div>

      <div class="slip-foot">
        Please verify dates, overtime hours, and advance entries before final payment.<br />
        Generated free at <strong>sahilansari-ui.github.io/crewlog/</strong> (Reb ToolBox)
      </div>
    `;
  }

  function buildSlipText(wk, ym) {
    const m = calcWorkerMonth(wk, ym);
    const bizName = state.meta.teamName.trim() || "CrewLog";
    const lines = [
      `*${bizName} — Monthly Hisaab Slip*`,
      `_(Informal summary only — verify before final payment)_`,
      `Month: ${formatMonthLabel(ym)}`,
      `Worker: *${wk.name}* (${wk.role || "Worker"})`,
      `Wage Rate: ${fmtINR(wk.dailyWage)}/day${wk.otRate > 0 ? ` | OT: ${fmtINR(wk.otRate)}/hr` : ""}`,
      "------------------------",
      `• Days Worked: ${fmtDays(m.workDays)} (${m.pCount}P, ${m.hCount}H, ${m.aCount}A) = ${fmtINR(m.basePay)}`,
      `• Overtime: ${fmtDays(m.otHours)} hrs = ${fmtINR(m.otPay)}`,
      `• Gross Earned: ${fmtINR(m.gross)}`,
      `• Total Kharchi/Advance: −${fmtINR(m.totalAdv)}`
    ];
    if (m.advItems.length) {
      m.advItems.forEach((a) => {
        lines.push(`  - ${formatINDate(a.date)}: ${fmtINR(a.amount)} (${a.mode || "Cash"}${a.note ? `, ${a.note}` : ""})`);
      });
    }
    lines.push("------------------------");
    lines.push(`*${m.net < 0 ? "Advance Excess" : "Net Payable"}: ${fmtINR(m.net)}*`);
    lines.push("Track free at https://sahilansari-ui.github.io/crewlog/");
    return lines.join("\n");
  }

  /* ---------- DEMO DATA (INSTANT TEST) ---------- */
  function loadDemoData() {
    const today = localDateStr();
    const yest = shiftDate(today, -1);
    const day2 = shiftDate(today, -2);
    const w1 = "w_demo_1", w2 = "w_demo_2", w3 = "w_demo_3";

    state.meta.teamName = state.meta.teamName || "Demo Construction Site";
    state.workers = [
      { id: w1, name: "Rajesh Kumar", role: "Mistri", phone: "", dailyWage: 800, otRate: 100, note: "Sample worker" },
      { id: w2, name: "Deepak Yadav", role: "Helper", phone: "", dailyWage: 500, otRate: 70, note: "Sample worker" },
      { id: w3, name: "Imran Khan", role: "Electrician", phone: "", dailyWage: 750, otRate: 100, note: "Sample worker" }
    ];
    state.attendance[today] = {
      [w1]: { status: "P", ot: 1 },
      [w2]: { status: "P", ot: 0 },
      [w3]: { status: "H", ot: 0 }
    };
    state.attendance[yest] = {
      [w1]: { status: "P", ot: 0 },
      [w2]: { status: "H", ot: 0 },
      [w3]: { status: "P", ot: 2 }
    };
    state.attendance[day2] = {
      [w1]: { status: "P", ot: 0 },
      [w2]: { status: "A", ot: 0 },
      [w3]: { status: "P", ot: 0 }
    };
    state.advances = [
      { id: makeId("a"), workerId: w1, date: yest, amount: 500, mode: "Cash", note: "Sample kharchi" },
      { id: makeId("a"), workerId: w2, date: today, amount: 200, mode: "UPI", note: "Sample ration" }
    ];
    saveState();
    renderAttendancePage();
    if (activePage === "dashboard") renderDashboard();
    showToast("Demo team loaded! Try tapping P/H/A or Slip.");
  }

  /* ---------- CSV EXPORT (EXCEL SAFE + FORMULA SAFE) ---------- */
  function exportCsv() {
    if (!state.workers.length) {
      showToast("No workers or entries to export.");
      return;
    }
    const safeCell = (val) => {
      let s = String(val == null ? "" : val).replace(/\r?\n/g, " ");
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
      return `"${s.replace(/"/g, '""')}"`;
    };

    const lines = [];
    lines.push(["CrewLog Monthly Summary", formatMonthLabel(selectedMonth)].map(safeCell).join(","));
    lines.push(["Worker", "Role", "Daily Wage (INR)", "Full (P)", "Half (H)", "Absent (A)", "Work Days", "OT Hrs", "Gross Earned (INR)", "Kharchi/Advance (INR)", "Net Payable (INR)"].map(safeCell).join(","));

    state.workers.forEach((w) => {
      const m = calcWorkerMonth(w, selectedMonth);
      lines.push([
        w.name, w.role || "", w.dailyWage, m.pCount, m.hCount, m.aCount,
        fmtDays(m.workDays), fmtDays(m.otHours), Math.round(m.gross), Math.round(m.totalAdv), Math.round(m.net)
      ].map(safeCell).join(","));
    });

    const monthAdvs = state.advances
      .filter((a) => String(a.date || "").startsWith(selectedMonth + "-"))
      .sort((x, y) => String(x.date).localeCompare(String(y.date)));

    if (monthAdvs.length) {
      lines.push("");
      lines.push(["Kharchi / Advance Entries", formatMonthLabel(selectedMonth)].map(safeCell).join(","));
      lines.push(["Date", "Worker", "Mode", "Amount (INR)", "Note"].map(safeCell).join(","));
      monthAdvs.forEach((a) => {
        const w = getWorkerById(a.workerId);
        lines.push([formatINDate(a.date), w ? w.name : "Deleted", a.mode || "Cash", a.amount, a.note || ""].map(safeCell).join(","));
      });
    }

    const csv = "\uFEFF" + lines.join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `crewlog-${selectedMonth}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("CSV backup downloaded!");
  }

  /* ---------- SHARE APP ---------- */
  function shareApp() {
    const shareData = {
      title: "CrewLog — Free Worker Attendance & Advance Tracker",
      text: "Track daily Present/Half/Absent, Overtime, Kharchi/Advance & WhatsApp salary slips — free, offline & no login.",
      url: "https://sahilansari-ui.github.io/crewlog/"
    };
    if (navigator.share) {
      navigator.share(shareData).catch(() => {});
    } else {
      copyTextSafe(`${shareData.text}\n${shareData.url}`).then(() => {
        showToast("App link copied — paste on WhatsApp!");
      });
    }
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

    // Theme & Language
    on($("themeToggleBtn"), "click", () => {
      const cur = document.documentElement.getAttribute("data-theme");
      applyTheme(cur === "dark" ? "light" : "dark");
    });
    on($("langSelect"), "change", (e) => applyLanguage(e.target.value));

    // Tools Dropdown
    const eco = $("ecoDropdown");
    on($("ecoBtn"), "click", (e) => {
      e.stopPropagation();
      eco.classList.toggle("open");
    });
    document.addEventListener("click", () => { if (eco) eco.classList.remove("open"); });
    on(eco, "click", (e) => e.stopPropagation());

    // Page Navigation
    document.querySelectorAll(".page-tab").forEach((btn) => {
      on(btn, "click", () => switchPage(btn.getAttribute("data-page")));
    });
    document.querySelectorAll("[data-goto-page]").forEach((el) => {
      on(el, "click", (e) => {
        e.preventDefault();
        switchPage(el.getAttribute("data-goto-page"));
      });
    });

    // Date navigation
    on($("prevDayBtn"), "click", () => {
      selectedDate = shiftDate(selectedDate, -1);
      renderAttendancePage();
    });
    on($("nextDayBtn"), "click", () => {
      selectedDate = shiftDate(selectedDate, 1);
      renderAttendancePage();
    });
    on($("todayBtn"), "click", () => {
      selectedDate = localDateStr();
      renderAttendancePage();
    });
    on($("attDateInput"), "change", (e) => {
      if (e.target.value) {
        selectedDate = e.target.value;
        renderAttendancePage();
      }
    });

    // Toolbar Buttons
    on($("addWorkerBtn"), "click", () => openWorkerModal(null));
    on($("dashAddWorkerBtn"), "click", () => openWorkerModal(null));
    on($("shareAppBtn"), "click", shareApp);

    on($("markAllPBtn"), "click", () => {
      if (!state.workers.length) {
        showToast("Add workers first.");
        return;
      }
      state.workers.forEach((w) => {
        const rec = getDayRecord(selectedDate, w.id);
        setDayRecord(selectedDate, w.id, "P", rec.ot);
      });
      renderAttendancePage();
      showToast(`All workers marked Present for ${formatINDate(selectedDate)}.`);
    });

    // Search & Filters on Attendance
    on($("attSearch"), "input", renderAttendancePage);
    on($("attFilterStatus"), "change", renderAttendancePage);

    // Delegated Clicks inside Worker List
    on($("workerList"), "click", (e) => {
      const btn = e.target.closest("[data-act]");
      if (!btn) return;
      const act = btn.getAttribute("data-act");
      const row = btn.closest(".worker-row");
      const wId = btn.getAttribute("data-id") || (row && row.getAttribute("data-worker-id"));
      if (!wId) return;

      if (act === "mark") {
        const status = btn.getAttribute("data-status") || "";
        const cur = getDayRecord(selectedDate, wId);
        // Reset OT to 0 when marking Absent or Clearing so no accidental OT pay
        const nextOt = (status === "A" || status === "") ? 0 : cur.ot;
        setDayRecord(selectedDate, wId, status, nextOt);
        renderAttendancePage();
      } else if (act === "advance") {
        openAdvanceModal(wId);
      } else if (act === "slip") {
        openSlipModal(wId, selectedDate.slice(0, 7));
      } else if (act === "edit") {
        openWorkerModal(wId);
      }
    });

    // Live OT Input without losing focus
    on($("workerList"), "input", (e) => {
      const inp = e.target.closest(".ot-input");
      if (!inp) return;
      const wId = inp.getAttribute("data-worker-id");
      const wk = getWorkerById(wId);
      if (!wk) return;
      const rec = getDayRecord(selectedDate, wId);
      const val = Math.max(0, Math.min(24, parseFloat(inp.value) || 0));
      setDayRecord(selectedDate, wId, rec.status, val);

      const row = inp.closest(".worker-row");
      const earnedEl = row && row.querySelector('[data-role="day-earned"]');
      if (earnedEl) earnedEl.textContent = `${fmtINR(calcDayPay(wk, { status: rec.status, ot: val }).total)} today`;
      updateDaySummaryKPIs();
    });

    on($("workerList"), "change", (e) => {
      if (e.target.closest(".ot-input")) renderAttendancePage();
    });

    // Save Shop / Site Name
    on($("saveSiteBtn"), "click", () => {
      state.meta.teamName = $("teamName").value.trim();
      state.meta.teamPhone = $("teamPhone").value.trim();
      saveState();
      showToast("Shop / Site name saved!");
    });

    // Dashboard Controls
    on($("dashMonthInput"), "change", (e) => {
      if (e.target.value) {
        selectedMonth = e.target.value;
        renderDashboard();
      }
    });
    on($("dashSearch"), "input", renderDashboard);
    on($("exportCsvBtn"), "click", exportCsv);

    on($("printDashBtn"), "click", () => {
      document.body.classList.remove("printing-slip");
      document.body.classList.add("printing-dash");
      window.print();
    });

    on($("clearAllDataBtn"), "click", () => {
      if (!state.workers.length && !state.advances.length) {
        showToast("No saved data to clear.");
        return;
      }
      if (confirm("Delete ALL workers, attendance, and kharchi records from this device? Export CSV first if needed.")) {
        state = defaultState();
        saveState();
        renderDashboard();
        renderAttendancePage();
        showToast("All records cleared.");
      }
    });

    on($("monthlyTableWrap"), "click", (e) => {
      const advBtn = e.target.closest("[data-dash-adv]");
      const slipBtn = e.target.closest("[data-dash-slip]");
      if (advBtn) openAdvanceModal(advBtn.getAttribute("data-dash-adv"));
      else if (slipBtn) openSlipModal(slipBtn.getAttribute("data-dash-slip"), selectedMonth);
    });

    on($("advanceHistoryWrap"), "click", (e) => {
      const delBtn = e.target.closest("[data-del-adv]");
      if (!delBtn) return;
      const id = delBtn.getAttribute("data-del-adv");
      if (!confirm("Delete this kharchi / advance entry?")) return;
      state.advances = state.advances.filter((a) => a.id !== id);
      saveState();
      renderDashboard();
      renderAttendancePage();
      showToast("Advance entry deleted.");
    });

    // Worker Modal Events
    on($("workerForm"), "submit", handleWorkerSubmit);
    on($("wkDeleteBtn"), "click", handleWorkerDelete);
    on($("wkCancelBtn"), "click", () => closeModal("workerModal"));
    on($("wkCloseIconBtn"), "click", () => closeModal("workerModal"));

    // Advance Modal Events
    on($("advSaveBtn"), "click", handleSaveAdvance);
    on($("advCloseBtn"), "click", () => closeModal("advanceModal"));
    on($("advCloseIconBtn"), "click", () => closeModal("advanceModal"));
    on($("advHistoryList"), "click", (e) => {
      const delBtn = e.target.closest("[data-modal-del-adv]");
      if (!delBtn) return;
      const id = delBtn.getAttribute("data-modal-del-adv");
      state.advances = state.advances.filter((a) => a.id !== id);
      saveState();
      renderAdvanceModalList($("advWorkerId").value);
      renderAttendancePage();
      if (activePage === "dashboard") renderDashboard();
      showToast("Advance entry removed.");
    });

    // Slip Modal Events
    on($("slipMonthInput"), "change", (e) => {
      const wk = getWorkerById(activeSlipWorkerId);
      if (wk && e.target.value) renderSlipSheet(wk, e.target.value);
    });
    on($("slipCloseBtn"), "click", () => closeModal("slipModal"));
    on($("slipCloseIconBtn"), "click", () => closeModal("slipModal"));

    on($("slipCopyBtn"), "click", () => {
      const wk = getWorkerById(activeSlipWorkerId);
      if (!wk) return;
      const ym = $("slipMonthInput").value || selectedMonth;
      copyTextSafe(buildSlipText(wk, ym)).then(() => showToast("Slip text copied!"));
    });
    on($("slipWaBtn"), "click", () => {
      const wk = getWorkerById(activeSlipWorkerId);
      if (!wk) return;
      const ym = $("slipMonthInput").value || selectedMonth;
      const txt = buildSlipText(wk, ym);
      copyTextSafe(txt);
      window.open(waUrl(wk.phone, txt), "_blank", "noopener");
      showToast("WhatsApp slip ready!");
    });
    on($("slipPrintBtn"), "click", () => {
      document.body.classList.remove("printing-dash");
      document.body.classList.add("printing-slip");
      window.print();
    });

    // Clean print flags after print finishes
    window.addEventListener("afterprint", () => {
      document.body.classList.remove("printing-slip", "printing-dash");
    });

    // Backdrop & Escape close for modals
    document.querySelectorAll(".modal-backdrop").forEach((bd) => {
      on(bd, "click", (e) => {
        if (e.target === bd) closeModal(bd.id);
      });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        document.querySelectorAll(".modal-backdrop.open").forEach((m) => closeModal(m.id));
      }
    });

    // PWA Install Prompt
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

    // Initial render
    renderAttendancePage();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
