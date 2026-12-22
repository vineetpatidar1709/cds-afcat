import './styles.css';
import Chart from 'chart.js/auto';
import { TABS, META } from './data.js';
import { initExtras } from './extras.js';
import { initCbt } from './cbt.js';

(function () {
  var KEY = "cds-afcat-subtopic-passbook-v1";
  var X = { row: function () { return ""; }, view: function () {}, cbtView: function () {}, refresh: function () {} };
  var CBT = {};
  var L = { B: "CDS + AFCAT", C: "CDS only", A: "AFCAT only" };
  // Weightage stars depend on the exam filter: CDS stars, AFCAT stars, or the blended value.
  // In the Deadline-first view each phase uses its own exam's stars.
  function R(s) {
    if (ex == "C") return s.rC;
    if (ex == "A") return s.rA;
    if (view == "ddl") return s.tag == "C" ? s.rC : s.rA;
    return s.r;
  }
  function starTitle() {
    return "Weightage stars for " + (ex == "C" ? "CDS" : ex == "A" ? "AFCAT" : view == "ddl" ? "AFCAT (Phase 1) or CDS (Phase 2)" : "CDS + AFCAT combined");
  }
  var byRG = function (a, b) { return R(b) - R(a) || a.g - b.g; };
  var V = {
    sub: { n: "By subject", d: "One tab per paper. Easiest to track against the syllabus." },
    wt: {
      n: "By weightage", d: "Most marks per hour first. Good when time is short.", s: byRG,
      g: [
        ["Very high yield (★5)", function (s) { return R(s) == 5; }],
        ["High yield (★4)", function (s) { return R(s) == 4; }],
        ["Medium and lower (★1–3)", function (s) { return R(s) < 4; }]
      ]
    },
    seq: {
      n: "Learning sequence", d: "Foundation, then core practice, then current affairs and polish.",
      s: function (a, b) { return R(b) - R(a); },
      g: [
        ["Stage 1 · Foundation", function (s) { return s.g == 1; }],
        ["Stage 2 · Core practice", function (s) { return s.g == 2; }],
        ["Stage 3 · Current, defence and polish", function (s) { return s.g == 3; }]
      ]
    },
    ovl: {
      n: "Overlap-first", d: "Study once, score twice: shared topics first, exam-specific add-ons after.", s: byRG,
      g: [
        ["Shared by CDS and AFCAT", function (s) { return s.tag == "B"; }],
        ["CDS-only add-ons", function (s) { return s.tag == "C"; }],
        ["AFCAT-only add-ons", function (s) { return s.tag == "A"; }]
      ]
    },
    ddl: {
      n: "Deadline-first", d: "AFCAT 01/2027 (31 Jan) comes before CDS I 2027 (11 Apr), so cover AFCAT core first, then CDS-only maths. Stars follow AFCAT in Phase 1 and CDS in Phase 2.",
      s: function (a, b) { return a.g - b.g || R(b) - R(a); },
      g: [
        ["Phase 1 · AFCAT core (includes shared topics)", function (s) { return s.tag != "C"; }],
        ["Phase 2 · CDS-only maths and extras", function (s) { return s.tag == "C"; }]
      ]
    }
  };

  TABS.forEach(function (t) {
    t.secs = t.s.map(function (s, si) {
      var m = META[t.id + si] || [3, 3];
      return {
        id: t.id + si, tabId: t.id, name: s[0], tag: s[1], sub: t.label, r: m[0], g: m[1], rC: m[2] == null ? m[0] : m[2], rA: m[3] == null ? m[0] : m[3],
        items: s[2].split("|").map(function (x, i) {
          return { id: t.id + si + "-" + i, t: x, n: i, hy: (s[3] || []).indexOf(i) > -1 };
        })
      };
    });
  });

  var CK = '<svg viewBox="0 0 24 24" fill="none"><path d="M5 13l4 4L19 7" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var DEF_AFCAT = "2027-01-31", DEF_CDS = "2027-04-11";
  var st = { c: {}, d: {}, name: "", opened: null, goal: 5, examDate: DEF_AFCAT, examA: DEF_AFCAT, examC: DEF_CDS, ota: false, showEkt: false };
  var active = "E", open = {}, view = "sub", ex = "all", snap = null, part = "W", query = "", untickedOnly = false, mainView = "list";
  var subChartInst = null, wtChartInst = null;
  open[TABS[0].secs[0].id] = 1;
  open.S0 = 1;

  try {
    var raw = JSON.parse(localStorage.getItem(KEY) || "null");
    if (raw && typeof raw === "object") st = Object.assign(st, raw);
  } catch (e) {}
  if (!st.c) st.c = {};
  if (!st.d) st.d = {};
  if (!st.goal || st.goal < 1) st.goal = 5;
  if (!st.examA) st.examA = (st.examDate && st.examDate !== "2027-02-15") ? st.examDate : DEF_AFCAT;
  if (!st.examC) st.examC = (st.examDate && st.examDate !== "2027-02-15") ? st.examDate : DEF_CDS;
  if (!st.examDate) st.examDate = DEF_AFCAT;
  if (!st.opened) { st.opened = new Date().toISOString(); save(); }

  ex = st.x || "all";
  part = st.p == "S" ? "S" : "W";
  active = PT()[0].id;

  function $(id) { return document.getElementById(id); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (m) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m];
    });
  }
  function fd(d) {
    return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
  }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(st));
      $("sv").textContent = "Saved locally · " + Object.keys(st.c).length + " total credited";
    } catch (e) {
      $("sv").textContent = "Session-only mode (storage unavailable)";
    }
  }

  function applyTheme(t) {
    if (t === "dark" || t === "light") {
      document.documentElement.setAttribute("data-theme", t);
      $("themeLbl").textContent = t === "dark" ? "Light" : "Dark";
    } else {
      document.documentElement.removeAttribute("data-theme");
      var isSysDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
      $("themeLbl").textContent = isSysDark ? "Light" : "Dark";
    }
    if (mainView === "stats") renderCharts();
  }
  applyTheme(st.theme);

  $("themeBtn").addEventListener("click", function () {
    var curTheme = document.documentElement.getAttribute("data-theme");
    if (!curTheme) {
      var isSysDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
      curTheme = isSysDark ? "dark" : "light";
    }
    var next = curTheme === "dark" ? "light" : "dark";
    st.theme = next;
    applyTheme(next);
    save();
  });

  function cnt(secs) {
    secs = secs.filter(vis);
    var d = 0, t = 0;
    secs.forEach(function (s) {
      s.items.forEach(function (i) {
        t++;
        if (st.c[i.id]) d++;
      });
    });
    return [d, t];
  }
  function PT(pOverride) {
    var p = pOverride || part;
    return TABS.filter(function (t) { return (p == "S" ? t.id == "S" : t.id != "S") && t.secs.some(vis); });
  }
  function allSecs() { return [].concat.apply([], PT().map(function (t) { return t.secs; })).filter(vis); }
  function cur() { return TABS.filter(function (t) { return t.id == active; })[0] || PT()[0]; }

  function renderHeader() {
    var slot = $("nameSlot");
    var displayName = (st.name || "").trim();
    slot.innerHTML = '<button type="button" class="name-btn" id="editNameBtn">' +
      (displayName ? esc(displayName) : "+ Candidate name") + '</button>';
    $("editNameBtn").onclick = function () {
      slot.innerHTML = '<input type="text" class="name-input" id="nameInput" maxlength="40" placeholder="Your name" value="' + esc(displayName) + '">';
      var inp = $("nameInput");
      inp.focus();
      inp.select();
      function commit() { st.name = inp.value.trim(); save(); renderHeader(); }
      inp.onblur = commit;
      inp.onkeydown = function (ev) {
        if (ev.key === "Enter") { ev.preventDefault(); commit(); }
        if (ev.key === "Escape") renderHeader();
      };
    };

    var wCnt = cnt([].concat.apply([], PT("W").map(function (t) { return t.secs; })));
    var sCnt = cnt([].concat.apply([], PT("S").map(function (t) { return t.secs; })));
    $("cntW").textContent = wCnt[0] + "/" + wCnt[1];
    $("cntS").textContent = sCnt[0] + "/" + sCnt[1];
  }

  function bal() {
    var a = cnt(allSecs());
    var p = a[1] ? Math.round(a[0] / a[1] * 100) : 0;
    var examTag = ex == "C" ? (st.ota ? " · CDS (OTA)" : " · CDS") : ex == "A" ? " · AFCAT" : (st.ota ? " · OTA + AFCAT" : "");
    $("balTitle").textContent = (part == "S" ? "SSB Progress" : "Written Progress") + examTag;
    $("bn").innerHTML = pad(a[0]) + " <small>/ " + a[1] + "</small>";
    $("bp").textContent = p + "%";
    $("bf").style.width = p + "%";
    $("openedLbl").textContent = "Opened " + fd(st.opened);

    // Daily Target
    var todayStr = new Date().toDateString();
    var todayCount = 0;
    Object.keys(st.d).forEach(function (k) {
      if (st.c[k] && new Date(st.d[k]).toDateString() === todayStr) todayCount++;
    });
    var gp = Math.min(100, Math.round(todayCount / st.goal * 100));
    $("goalLbl").textContent = st.goal + "/day";
    $("todayVal").innerHTML = todayCount + ' <small>/ ' + st.goal + ' today</small>';
    $("todayStatus").textContent = todayCount >= st.goal ? "Goal met" : (st.goal - todayCount) + " left";
    $("todayBar").style.width = gp + "%";

    // Exam Countdown
    var dA = st.examA || st.examDate, dC = st.examC || st.examDate;
    $("examA").value = dA; $("examC").value = dC;
    var target = new Date((ex == "A" ? dA : ex == "C" ? dC : (dA < dC ? dA : dC)) + "T00:00:00");
    var dl = function (d) { return Math.ceil((new Date(d + "T00:00:00") - new Date().setHours(0, 0, 0, 0)) / 86400000); };
    $("examHint").textContent = "AFCAT " + dl(dA) + "d · CDS " + dl(dC) + "d";
    var now = new Date();
    now.setHours(0, 0, 0, 0);
    var diffDays = Math.ceil((target - now) / 86400000);
    var rem = a[1] - a[0];
    if (isNaN(diffDays)) {
      $("daysLeft").textContent = "—";
      $("reqPace").textContent = "";
    } else if (diffDays <= 0) {
      $("daysLeft").textContent = "0d";
      $("reqPace").textContent = rem + " left";
    } else {
      $("daysLeft").textContent = diffDays + "d left";
      var pace = rem === 0 ? "0/day" : (rem / diffDays).toFixed(1) + "/day needed";
      $("reqPace").textContent = pace;
    }

    renderHeader();
    if (mainView === "stats") renderAnalytics();
    X.refresh();
  }

  $("goalDec").onclick = function () {
    if (st.goal > 1) { st.goal--; save(); bal(); }
  };
  $("goalInc").onclick = function () {
    if (st.goal < 50) { st.goal++; save(); bal(); }
  };
  $("examA").onchange = function () { if (this.value) { st.examA = this.value; save(); bal(); } };
  $("examC").onchange = function () { if (this.value) { st.examC = this.value; save(); bal(); } };

  function tabs() {
    $("tabs").innerHTML = PT().map(function (t) {
      var c = cnt(t.secs);
      return '<button type="button" class="tb' + (t.id == active ? " on" : "") + '" data-t="' + t.id + '">' +
        t.label + ' <span class="tb-cnt mono">' + c[0] + '/' + c[1] + '</span></button>';
    }).join("");
  }

  function highlight(text, qText) {
    var safe = esc(text);
    if (!qText) return safe;
    var re = new RegExp("(" + qText.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig");
    return safe.replace(re, "<mark>$1</mark>");
  }

  function rows(s) {
    var a = s.items.slice();
    var qLower = query.trim().toLowerCase();
    if (qLower) {
      a = a.filter(function (x) {
        return x.t.toLowerCase().indexOf(qLower) !== -1 || s.name.toLowerCase().indexOf(qLower) !== -1;
      });
    }
    if (untickedOnly) a = a.filter(function (x) { return !st.c[x.id]; });
    var m = st.o || "syl", qSnap = snap || st.c;
    if (m == "un") a.sort(function (x, y) { return (qSnap[x.id] ? 1 : 0) - (qSnap[y.id] ? 1 : 0) || x.n - y.n; });
    else if (m == "tk") a.sort(function (x, y) { return (qSnap[y.id] ? 1 : 0) - (qSnap[x.id] ? 1 : 0) || x.n - y.n; });
    else if (m == "az") a.sort(function (x, y) { return x.t.localeCompare(y.t); });
    return a;
  }

  function fresh() { snap = Object.assign({}, st.c); panel(); }

  function secHtml(s) {
    var visibleItems = rows(s);
    if ((query.trim() || untickedOnly) && !visibleItems.length) return "";
    var c = cnt([s]);
    var sp = c[1] ? Math.round(c[0] / c[1] * 100) : 0;
    var isOpen = query.trim() ? true : !!open[s.id];
    var qTrim = query.trim();
    return '<div class="sec' + (c[0] === c[1] ? " done" : "") + (isOpen ? " open" : "") + '" data-s="' + s.id + '">' +
      '<button type="button" class="sh" data-tg="' + s.id + '">' +
      '<span class="st"><span class="st-title">' + highlight(s.name, qTrim) + '</span>' +
      '<span class="tg"><span class="tag ' + s.tag + '">' + L[s.tag] + '</span>' +
      '<span class="mt mono" title="' + starTitle() + '">' + (view == "sub" ? "" : s.sub + " · ") + "★".repeat(R(s)) + " · Stage " + s.g + '</span></span></span>' +
      '<span class="sm"><span class="sec-bar"><span style="width:' + sp + '%"></span></span>' +
      '<span class="sf' + (c[0] == c[1] ? " full" : "") + ' mono">' + c[0] + "/" + c[1] + '</span>' +
      '<span class="cv"></span></span></button>' +
      '<div class="sb">' +
      '<div class="sb-head mono"><span>' + sp + '% complete</span><div>' +
      '<button type="button" data-bulk="all" data-sid="' + s.id + '">Tick all</button>' +
      '<button type="button" data-bulk="none" data-sid="' + s.id + '">Clear</button>' +
      '</div></div>' +
      visibleItems.map(function (i) {
        return '<label class="row"><input type="checkbox" class="chk" data-i="' + i.id + '"' + (st.c[i.id] ? " checked" : "") + '>' +
          '<span class="box">' + CK + '</span>' +
          '<span class="rn mono">' + pad(i.n + 1) + '</span>' +
          '<span class="rm"><span class="rt">' + highlight(i.t, qTrim) + (i.hy ? ' <span class="hy mono" title="High-yield topic in your weightage PDFs">HY</span>' : "") + '</span>' +
          '<span class="rd mono">' + (st.d[i.id] ? "Credited " + fd(st.d[i.id]) : "") + '</span></span>' + X.row(i.id) + '</label>';
      }).join("") +
      '</div></div>';
  }

  function vis(s) {
    if (s.tabId === "K" && !st.showEkt) return false;
    if (st.ota && s.tabId === "M" && (ex === "C" || s.tag === "C")) return false;
    return ex == "all" || s.tag == "B" || s.tag == ex;
  }
  function shown() {
    if (query.trim()) return allSecs().filter(vis);
    return view == "sub" ? cur().secs.filter(vis) : allSecs().filter(vis);
  }

  function panel() {
    var v = V[view], h = "";
    var isSearching = !!query.trim();
    $("tabs").style.display = (view == "sub" && part == "W" && !isSearching) ? "flex" : "none";
    $("pn").textContent = isSearching
      ? 'Showing matches for "' + query.trim() + '" across ' + (part == "S" ? "SSB" : "Written exam") + "."
      : (view == "sub" ? cur().note : v.d);

    if (isSearching || view == "sub") {
      h = shown().map(secHtml).join("");
    } else {
      v.g.forEach(function (g) {
        var it = allSecs().filter(function (s) { return g[1](s) && vis(s); }).sort(v.s);
        if (!it.length) return;
        var inner = it.map(secHtml).join("");
        if (!inner) return;
        var c = cnt(it);
        h += '<div class="gh"><span>' + g[0] + '</span><small class="mono">' + c[0] + "/" + c[1] + "</small></div>" + inner;
      });
    }
    $("secs").innerHTML = h || '<p class="pnote">No matching subtopics for the current filter.</p>';
  }

  /* Analytics */
  function renderAnalytics() {
    var secs = allSecs();
    var a = cnt(secs);
    var rem = a[1] - a[0];
    var now = new Date().getTime();
    var last7 = 0;
    secs.forEach(function (s) {
      s.items.forEach(function (i) {
        if (st.c[i.id] && st.d[i.id] && (now - new Date(st.d[i.id]).getTime()) <= 7 * 86400000) last7++;
      });
    });

    $("kDone").textContent = a[0];
    $("kLeft").textContent = rem;
    $("k7d").textContent = "+" + last7;
    $("kEst").textContent = rem === 0 ? "Done" : Math.ceil(rem / st.goal) + "d";

    // Priority unticked list
    var weak = secs.filter(function (s) {
      var c = cnt([s]);
      return c[0] < c[1];
    }).sort(function (x, y) {
      return R(y) - R(x) || (cnt([x])[0] / cnt([x])[1]) - (cnt([y])[0] / cnt([y])[1]);
    }).slice(0, 6);

    $("weakList").innerHTML = weak.length ? weak.map(function (s) {
      var c = cnt([s]);
      var p = Math.round(c[0] / c[1] * 100);
      return '<button type="button" class="weak-row" data-jump-tab="' + s.tabId + '" data-jump-sec="' + s.id + '">' +
        '<div><div class="weak-name">' + esc(s.name) + '</div><div class="weak-meta mono">' + s.sub + ' · ★' + R(s) + ' · Stage ' + s.g + '</div></div>' +
        '<div class="weak-right mono"><span style="font-size:12px;color:var(--ink-soft)">' + c[0] + '/' + c[1] + '</span><span style="font-size:12px;font-weight:600;color:var(--accent)">' + p + '%</span></div>' +
        '</button>';
    }).join("") : '<p class="pnote" style="padding:14px">Every section is 100% cleared.</p>';

    renderCharts();
  }

  function renderCharts() {
    if (typeof Chart === "undefined") return;
    var cs = getComputedStyle(document.documentElement);
    var inkSoft = cs.getPropertyValue("--ink-soft").trim() || "#6B7280";
    var border = cs.getPropertyValue("--border").trim() || "#E5E7EB";
    var accent = cs.getPropertyValue("--accent").trim() || "#4F46E5";
    var ok = cs.getPropertyValue("--ok").trim() || "#10B981";

    var pts = PT();
    var subLabels = pts.map(function (t) { return t.label; });
    var subPcts = pts.map(function (t) {
      var c = cnt(t.secs);
      return c[1] ? Math.round(c[0] / c[1] * 100) : 0;
    });

    if (subChartInst) subChartInst.destroy();
    subChartInst = new Chart($("subChart"), {
      type: "bar",
      data: {
        labels: subLabels,
        datasets: [{ data: subPcts, backgroundColor: accent, borderRadius: 5, barThickness: 18 }]
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { min: 0, max: 100, ticks: { color: inkSoft, callback: function (v) { return v + "%"; } }, grid: { color: border } },
          y: { ticks: { color: inkSoft }, grid: { display: false } }
        }
      }
    });

    var wtBuckets = [5, 4, 3, 2].map(function (r) {
      var list = allSecs().filter(function (s) { return r === 2 ? R(s) <= 2 : R(s) === r; });
      var c = cnt(list);
      return c[1] ? Math.round(c[0] / c[1] * 100) : 0;
    });

    if (wtChartInst) wtChartInst.destroy();
    wtChartInst = new Chart($("wtChart"), {
      type: "bar",
      data: {
        labels: ["★5", "★4", "★3", "★1–2"],
        datasets: [{ data: wtBuckets, backgroundColor: ok, borderRadius: 5, barThickness: 28 }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { min: 0, max: 100, ticks: { color: inkSoft, callback: function (v) { return v + "%"; } }, grid: { color: border } },
          x: { ticks: { color: inkSoft }, grid: { display: false } }
        }
      }
    });
  }

  $("weakList").addEventListener("click", function (e) {
    var row = e.target.closest("[data-jump-sec]");
    if (!row) return;
    active = row.dataset.jumpTab;
    view = "sub";
    st.v = "sub";
    $("ar").value = "sub";
    open[row.dataset.jumpSec] = 1;
    setMainView("list");
    save();
    bal();
    tabs();
    fresh();
  });

  function setMainView(mv) {
    mainView = mv;
    [].forEach.call($("mainView").children, function (x) { x.classList.toggle("on", x.dataset.mv === mv); });
    $("checklistView").style.display = mv === "list" ? "block" : "none";
    $("analyticsView").classList.toggle("show", mv === "stats");
    if (mv === "stats") renderAnalytics();
    X.view(mv);
    X.cbtView(mv);
  }

  $("mainView").addEventListener("click", function (e) {
    var b = e.target.closest("[data-mv]");
    if (b) setMainView(b.dataset.mv);
  });

  $("tabs").addEventListener("click", function (e) {
    var b = e.target.closest("[data-t]");
    if (!b) return;
    active = b.dataset.t;
    view = "sub";
    st.v = "sub";
    $("ar").value = "sub";
    save();
    tabs();
    fresh();
  });

  $("secs").addEventListener("click", function (e) {
    var bulk = e.target.closest("[data-bulk]");
    if (bulk) {
      var sid = bulk.dataset.sid;
      var mode = bulk.dataset.bulk;
      var sec = allSecs().filter(function (x) { return x.id === sid; })[0];
      if (!sec) return;
      var now = new Date().toISOString();
      sec.items.forEach(function (item) {
        if (mode === "all") {
          if (!st.c[item.id]) { st.c[item.id] = 1; st.d[item.id] = now; }
        } else {
          delete st.c[item.id];
          delete st.d[item.id];
        }
      });
      save();
      bal();
      tabs();
      panel();
      return;
    }

    var b = e.target.closest("[data-tg]");
    if (!b) return;
    var id = b.dataset.tg;
    open[id] = !open[id];
    b.parentNode.classList.toggle("open", !!open[id]);
  });

  $("secs").addEventListener("change", function (e) {
    var k = e.target;
    if (!k.dataset.i) return;
    var id = k.dataset.i;
    if (k.checked) {
      st.c[id] = 1;
      st.d[id] = new Date().toISOString();
    } else {
      delete st.c[id];
      delete st.d[id];
    }
    save();
    bal();
    tabs();

    var se = k.closest(".sec");
    var s = allSecs().filter(function (x) { return x.id == se.dataset.s; })[0];
    var c = cnt([s]);
    var sp = c[1] ? Math.round(c[0] / c[1] * 100) : 0;
    se.classList.toggle("done", c[0] === c[1]);
    var f = se.querySelector(".sf");
    f.textContent = c[0] + "/" + c[1];
    f.classList.toggle("full", c[0] == c[1]);
    var mini = se.querySelector(".sec-bar > span");
    if (mini) mini.style.width = sp + "%";
    var act = se.querySelector(".sb-head > span");
    if (act) act.textContent = sp + "% complete";
    k.closest(".row").querySelector(".rd").textContent = k.checked ? "Credited " + fd(st.d[id]) : "";

    if (view != "sub" || untickedOnly) panel();
  });

  $("q").addEventListener("input", function () {
    query = this.value;
    $("qClear").classList.toggle("show", !!query.trim());
    panel();
  });
  $("qClear").addEventListener("click", function () {
    query = "";
    $("q").value = "";
    $("qClear").classList.remove("show");
    panel();
  });

  document.addEventListener("keydown", function (e) {
    var tag = document.activeElement && document.activeElement.tagName;
    if (e.key === "/" && tag !== "INPUT" && tag !== "SELECT" && tag !== "TEXTAREA") {
      e.preventDefault();
      if (mainView !== "list") setMainView("list");
      $("q").focus();
    }
  });

  $("hideTicked").addEventListener("click", function () {
    untickedOnly = !untickedOnly;
    this.classList.toggle("on", untickedOnly);
    panel();
  });

  $("ea").onclick = function () { shown().forEach(function (s) { open[s.id] = 1; }); panel(); };
  $("ca").onclick = function () { shown().forEach(function (s) { delete open[s.id]; }); panel(); };

  $("rs").onclick = function () { $("cf").classList.add("show"); };
  $("cn").onclick = function () { $("cf").classList.remove("show"); };
  $("cy").onclick = function () {
    st.c = {};
    st.d = {};
    $("cf").classList.remove("show");
    save();
    bal();
    tabs();
    fresh();
  };

  /* Backup & Restore Modal */
  $("backupBtn").onclick = function () {
    $("backupMsg").textContent = "";
    $("backupMsg").className = "modal-msg mono";
    $("backupModal").classList.add("show");
  };
  $("closeModal").onclick = function () { $("backupModal").classList.remove("show"); };
  $("backupModal").onclick = function (e) {
    if (e.target === $("backupModal")) $("backupModal").classList.remove("show");
  };
  $("exportBtn").onclick = function () {
    var blob = new Blob([JSON.stringify(st, null, 2)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "cds-afcat-passbook-backup.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    $("backupMsg").textContent = "Backup downloaded.";
    $("backupMsg").className = "modal-msg mono";
  };
  $("importBtn").onclick = function () { $("importFile").click(); };
  $("importFile").onchange = function (e) {
    var file = e.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(reader.result);
        if (!parsed || typeof parsed !== "object" || !parsed.c) throw new Error("Invalid format");
        st = Object.assign({ c: {}, d: {}, name: "", opened: st.opened, goal: 5, examDate: DEF_AFCAT, examA: DEF_AFCAT, examC: DEF_CDS, ota: false, showEkt: false }, parsed);
        applyTheme(st.theme);
        syncExamPills();
        save();
        bal();
        tabs();
        fresh();
        $("backupMsg").textContent = "Progress restored (" + Object.keys(st.c).length + " subtopics).";
        $("backupMsg").className = "modal-msg mono";
      } catch (err) {
        $("backupMsg").textContent = "Could not read backup file.";
        $("backupMsg").className = "modal-msg mono err";
      }
      e.target.value = "";
    };
    reader.readAsText(file);
  };
  $("printBtn").onclick = function () {
    $("backupModal").classList.remove("show");
    window.print();
  };

  $("ar").innerHTML = Object.keys(V).map(function (k) {
    return '<option value="' + k + '">' + V[k].n + "</option>";
  }).join("");
  view = part == "S" || !V[st.v] ? "sub" : st.v;
  ex = st.x || "all";
  $("ar").value = view;
  [].forEach.call($("ex").children, function (x) {
    x.className = x.dataset.e == ex ? "on" : "";
  });

  function syncExamPills() {
    var ob = $("otaBtn"), eb = $("ektBtn");
    if (ob) {
      ob.style.display = (part === "W" && ex !== "A") ? "" : "none";
      ob.classList.toggle("on", !!st.ota);
    }
    if (eb) {
      eb.style.display = (part === "W" && ex !== "C") ? "" : "none";
      eb.classList.toggle("on", !!st.showEkt);
    }
  }

  $("ar").onchange = function () { view = this.value; st.v = view; save(); bal(); fresh(); };
  $("ex").onclick = function (e) {
    var b = e.target.closest("[data-e]");
    if (!b) return;
    ex = b.dataset.e;
    st.x = ex;
    save();
    [].forEach.call($("ex").children, function (x) { x.className = x === b ? "on" : ""; });
    syncExamPills();
    if (!PT().some(function (t) { return t.id == active; })) active = PT()[0].id;
    bal();
    tabs();
    fresh();
  };
  $("otaBtn").onclick = function () {
    st.ota = !st.ota;
    save();
    syncExamPills();
    if (!PT().some(function (t) { return t.id == active; })) active = PT()[0].id;
    bal();
    tabs();
    fresh();
  };
  $("ektBtn").onclick = function () {
    st.showEkt = !st.showEkt;
    save();
    syncExamPills();
    if (!PT().some(function (t) { return t.id == active; })) active = PT()[0].id;
    bal();
    tabs();
    fresh();
  };
  $("so").value = st.o || "syl";
  $("so").onchange = function () { st.o = this.value; save(); fresh(); };

  function setPart(p) {
    part = p;
    st.p = p;
    active = PT()[0].id;
    view = "sub";
    st.v = view;
    $("ar").value = "sub";
    document.body.classList.toggle("ssb", p == "S");
    [].forEach.call($("pt").children, function (x) { x.classList.toggle("on", x.dataset.p == p); });
    syncExamPills();
    save();
    bal();
    tabs();
    fresh();
  }
  $("pt").onclick = function (e) {
    var b = e.target.closest("[data-p]");
    if (b && b.dataset.p != part) setPart(b.dataset.p);
  };

  document.body.classList.toggle("ssb", part == "S");
  [].forEach.call($("pt").children, function (x) { x.classList.toggle("on", x.dataset.p == part); });
  syncExamPills();

  save();
  bal();
  tabs();
  fresh();
  var api = { get st() { return st; }, save: save, bal: bal, fresh: fresh, TABS: TABS, X: X, CBT: CBT, $: $, esc: esc, pad: pad, Chart: Chart };
  initCbt(api);
  initExtras(api);
})();

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("./sw.js").catch(function () {});
  });
}
