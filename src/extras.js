export function initExtras(A) {
  var $ = A.$, esc = A.esc, pad = A.pad, DAY = 864e5, SCH = [3, 7, 21];
  var view = null, tc = null, idx = {}, testFilter = "all", testSubFilter = "all", testSourceFilter = "all", testMode = "cbt", timerMode = "sw", delConfirm = null, activeNoteId = null;
  var toastTimer = null;

  var KINDS = ["PPDT", "TAT", "WAT", "SRT", "GD", "Interview", "OIR", "GPE", "Lecturette", "CPSS"];
  var TEST_SUBS = ["Full", "Sectional"];

  var PAPERS = {
    afcat:     { label: "AFCAT Full (100 Qs · 300M · +3/−1)",       exam: "AFCAT", sub: "Full",      qs: 100, max: 300, pos: 3,      neg: 1,      minPct: 0,  calc: true },
    afcat_sec: { label: "AFCAT Sectional (+3/−1 · custom Qs)",     exam: "AFCAT", sub: "Sectional", qs: 25,  max: 75,  pos: 3,      neg: 1,      minPct: 0,  calc: true, customQs: true },
    cds_eng:   { label: "CDS English (120 Qs · 100M · 1/3rd)",     exam: "CDS",   sub: "Sectional", qs: 120, max: 100, pos: 5 / 6,  neg: 5 / 18, minPct: 20, calc: true },
    cds_gk:    { label: "CDS GK (120 Qs · 100M · 1/3rd)",          exam: "CDS",   sub: "Sectional", qs: 120, max: 100, pos: 5 / 6,  neg: 5 / 18, minPct: 20, calc: true },
    cds_math:  { label: "CDS Maths (100 Qs · 100M · +1/−0.33)",    exam: "CDS",   sub: "Sectional", qs: 100, max: 100, pos: 1,      neg: 1 / 3,  minPct: 20, calc: true },
    cds_sec:   { label: "CDS Sectional (+1/−0.33 · custom Qs)",    exam: "CDS",   sub: "Sectional", qs: 30,  max: 30,  pos: 1,      neg: 1 / 3,  minPct: 0,  calc: true, customQs: true },
    cds_ima:   { label: "CDS Full · IMA/INA/AFA (300M)",           exam: "CDS",   sub: "Full",      qs: 340, max: 300, pos: 0,      neg: 0,      minPct: 0,  calc: false },
    cds_ota:   { label: "CDS Full · OTA (200M)",                   exam: "CDS",   sub: "Full",      qs: 240, max: 200, pos: 0,      neg: 0,      minPct: 0,  calc: false }
  };

  A.TABS.forEach(function (t) {
    t.secs.forEach(function (s) {
      s.items.forEach(function (i) {
        idx[i.id] = { t: i.t, sub: t.label, sec: s.name };
      });
    });
  });

  function S() {
    var s = A.st;
    ["cf", "rv", "rd", "nt", "sp"].forEach(function (k) { if (!s[k]) s[k] = {}; });
    ["tests", "tl", "fit"].forEach(function (k) { if (!s[k]) s[k] = []; });
    return s;
  }
  function dk(d) { var x = new Date(d); return x.getFullYear() + "-" + pad(x.getMonth() + 1) + "-" + pad(x.getDate()); }
  function today() { return dk(new Date()); }
  function within(d, days) { return Date.now() - new Date(d).getTime() <= days * DAY; }

  function toast(msg, isErr) {
    var el = $("xToast");
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle("err", !!isErr);
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 3000);
  }

  function chime() {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      var ctx = new Ctx(), osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.14);
      g.gain.setValueAtTime(0.08, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.45);
    } catch (e) {}
  }

  /* Revision schedule: 3, 7, 21 days */
  function dueAt(id) {
    var s = S(), n = s.rv[id] || 0;
    if (n >= 3 || !s.c[id]) return null;
    return new Date(new Date(n ? s.rd[id] : (s.d[id] || Date.now())).getTime() + SCH[n] * DAY);
  }
  function isDue(id) { var d = dueAt(id); return !!d && dk(d) <= today(); }
  function logRev(id) {
    var s = S(), n = s.rv[id] || 0;
    if (n >= 3) return;
    s.rv[id] = n + 1;
    s.rd[id] = new Date().toISOString();
  }

  /* Note Modal (replaces prompt) */
  function openNoteModal(id) {
    if (!idx[id]) return;
    activeNoteId = id;
    var s = S(), existing = s.nt[id] || "";
    $("noteTitle").textContent = idx[id].t;
    $("noteSub").textContent = idx[id].sub + " · " + idx[id].sec;
    $("noteText").value = existing;
    $("delNoteBtn").style.display = existing ? "" : "none";
    $("noteModal").classList.add("show");
    setTimeout(function () { $("noteText").focus(); }, 20);
  }
  function closeNoteModal() {
    activeNoteId = null;
    $("noteModal").classList.remove("show");
  }
  if ($("saveNoteBtn")) {
    $("saveNoteBtn").onclick = function () {
      if (!activeNoteId) return;
      var s = S(), v = $("noteText").value.trim();
      if (v) { s.nt[activeNoteId] = v; toast("Note saved."); }
      else { delete s.nt[activeNoteId]; toast("Note cleared."); }
      closeNoteModal();
      A.save(); A.fresh(); render();
    };
    $("delNoteBtn").onclick = function () {
      if (!activeNoteId) return;
      delete S().nt[activeNoteId];
      closeNoteModal();
      toast("Note deleted.");
      A.save(); A.fresh(); render();
    };
    $("closeNoteModal").onclick = closeNoteModal;
    $("noteModal").onclick = function (e) { if (e.target === $("noteModal")) closeNoteModal(); };
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && $("noteModal").classList.contains("show")) closeNoteModal();
    });
  }

  /* Per-subtopic controls: confidence, revision, note */
  A.X.row = function (id) {
    var s = S(), cf = s.cf[id] || 0, n = s.rv[id] || 0, nt = s.nt[id];
    var cfTitles = ["Unrated (tap to mark Red)", "Weak / Red (tap for Amber)", "Okay / Amber (tap for Green)", "Strong / Green (tap to clear)"];
    return '<span class="xc"><button type="button" class="xb xcf c' + cf + '" data-cf="' + id + '" title="' + cfTitles[cf] + '">●</button>' +
      '<button type="button" class="xb' + (isDue(id) ? " due" : "") + (n >= 3 ? " ok" : "") + '" data-rv="' + id + '" title="' + (n >= 3 ? "All 3 revisions done" : "Log revision " + (n + 1) + "/3 (3, 7, 21 day cycle)") + '">' + (n >= 3 ? "✓" : "↻" + (n || "")) + '</button>' +
      '<button type="button" class="xb' + (nt ? " on" : "") + '" data-nt="' + id + '" title="' + esc(nt || "Add note") + '">✎</button></span>';
  };
  $("secs").addEventListener("click", function (e) {
    var b = e.target.closest("[data-cf],[data-rv],[data-nt]");
    if (!b) return;
    e.preventDefault();
    var s = S(), id = b.dataset.cf || b.dataset.rv || b.dataset.nt;
    if (b.dataset.cf) s.cf[id] = ((s.cf[id] || 0) + 1) % 4;
    else if (b.dataset.rv) {
      if (!s.c[id]) { toast("Tick the topic first, then log revisions.", true); return; }
      if ((s.rv[id] || 0) >= 3) { toast("All 3 revisions already completed."); return; }
      logRev(id);
      toast("Revision " + s.rv[id] + "/3 logged.");
    } else {
      openNoteModal(id);
      return;
    }
    A.save(); A.fresh();
  });

  function li(id, right) {
    return '<div class="xr"><div>' + esc(idx[id].t) + '<small class="mono">' + esc(idx[id].sub + " · " + idx[id].sec) + '</small></div>' + (right || "") + '</div>';
  }

  /* Revise View */
  function revView() {
    var s = S(), due = [], weak = [], up = 0, mastered = 0;
    var notes = Object.keys(s.nt).filter(function (id) { return idx[id]; });
    Object.keys(s.c).forEach(function (id) {
      if (!idx[id]) return;
      if ((s.rv[id] || 0) >= 3) { mastered++; return; }
      var d = dueAt(id);
      if (!d) return;
      if (isDue(id)) due.push([id, d]);
      else if (d.getTime() - Date.now() < 7 * DAY) up++;
    });
    due.sort(function (a, b) { return a[1] - b[1]; });
    Object.keys(s.cf).forEach(function (id) { if (s.cf[id] == 1 && idx[id]) weak.push(id); });

    return '<div class="xcard"><div class="xkpi"><div>Due now<b>' + due.length + '</b></div><div>Next 7 days<b>' + up + '</b></div><div>Cycle complete<b>' + mastered + '</b></div><div>Weak (red)<b>' + weak.length + '</b></div></div></div>' +
      '<div class="xcard"><h3>Due for revision <span class="mono">' + due.length + '</span></h3>' +
      (due.length ? due.map(function (x) {
        var step = (s.rv[x[0]] || 0) + 1;
        return li(x[0], '<button type="button" class="xbtn" data-a="rev" data-v="' + x[0] + '">Rev ' + step + '/3</button>');
      }).join("") : '<p class="xm">Nothing due today. Ticked topics enter a 3, 7 and 21 day revision cycle.</p>') +
      '<p class="xm">' + up + ' more due within 7 days · ' + mastered + ' completed all 3 cycles.</p></div>' +
      '<div class="xcard"><h3>Marked weak (red) <span class="mono">' + weak.length + '</span></h3>' +
      (weak.length ? weak.map(function (id) {
        return li(id, '<span class="xrow-btns"><button type="button" class="xbtn ghost" data-a="cfUp" data-v="' + id + '" title="Promote to Amber">→ Amber</button><button type="button" class="xbtn ghost" data-a="editNote" data-v="' + id + '">Note</button></span>');
      }).join("") : '<p class="xm">Tap the ● dot on any subtopic to rate confidence: red, amber, green.</p>') + '</div>' +
      '<div class="xcard"><h3>Notes <span class="mono">' + notes.length + '</span></h3>' +
      (notes.length ? notes.map(function (id) {
        return li(id, '<span class="xrow-btns"><span class="xm note-preview">' + esc(s.nt[id]) + '</span><button type="button" class="xbtn ghost" data-a="editNote" data-v="' + id + '">Edit</button></span>');
      }).join("") : '<p class="xm">Tap ✎ on a subtopic to save a formula, mistake or source.</p>') + '</div>';
  }

  /* Mock Tests View */
  function testSubject(t) {
    if (t.sub) return t.sub;
    if (t.p && PAPERS[t.p] && PAPERS[t.p].sub) return PAPERS[t.p].sub;
    return "Full";
  }

  function paperCalcScore(paperKey, c, w) {
    var p = PAPERS[paperKey] || PAPERS.afcat;
    var raw = c * p.pos - w * p.neg;
    return Math.round(raw * 100) / 100;
  }

  function paperMaxAndQs(paperKey) {
    var p = PAPERS[paperKey] || PAPERS.afcat;
    var qEl = $("tQ"), qs = p.qs;
    if (p.customQs && qEl) {
      var qv = parseInt(qEl.value, 10);
      if (qv > 0) qs = qv;
    }
    var max = p.customQs ? Math.round(qs * p.pos * 100) / 100 : p.max;
    return { qs: qs, max: max };
  }

  function syncPaperDefaults() {
    var pkEl = $("tPaper"), qEl = $("tQ"), subEl = $("tSubTag");
    if (!pkEl) return;
    var p = PAPERS[pkEl.value] || PAPERS.afcat;
    if (qEl) {
      qEl.value = p.qs;
      qEl.readOnly = !p.customQs;
      qEl.title = p.customQs ? "Total questions in this sectional test" : "Fixed question count for this paper";
    }
    if (subEl && p.sub) subEl.value = p.sub;
    updateCalcPreview();
  }

  function updateCalcPreview() {
    var pkEl = $("tPaper"), cEl = $("tC"), wEl = $("tWr"), out = $("tCalcPreview");
    if (!pkEl || !cEl || !wEl || !out) return;
    var p = PAPERS[pkEl.value] || PAPERS.afcat;
    var c = parseFloat(cEl.value) || 0, w = parseFloat(wEl.value) || 0;
    if (!p.calc) {
      out.textContent = "Full paper selected (" + p.max + "M) — switch to Manual Score or pick an individual paper.";
      return;
    }
    var pm = paperMaxAndQs(pkEl.value);
    var att = c + w, unatt = Math.max(0, pm.qs - att);
    var sc = paperCalcScore(pkEl.value, c, w);
    var pct = pm.max ? Math.round(sc / pm.max * 1000) / 10 : 0;
    var secNote = p.minPct ? (pct >= p.minPct ? " · ≥20% sectional clear" : " · Below 20% min!") : "";
    var warn = att > pm.qs ? " (exceeds " + pm.qs + " Qs!)" : "";
    out.textContent = "Score: " + sc + " / " + pm.max + " (" + pct + "%) · Unattempted: " + unatt + secNote + warn;
  }

  function filteredTests() {
    var T = S().tests.slice().sort(function (a, b) { return a.d < b.d ? -1 : 1; });
    if (testFilter !== "all") T = T.filter(function (t) { return t.e === testFilter; });
    if (testSubFilter !== "all") T = T.filter(function (t) {
      var s = testSubject(t);
      return testSubFilter === "Full" ? s === "Full" : s !== "Full";
    });
    if (testSourceFilter === "cbt") T = T.filter(function (t) { return !!t.cbt; });
    else if (testSourceFilter === "logged") T = T.filter(function (t) { return !t.cbt; });
    return T;
  }

  function fmtDur(sec) {
    if (!(sec > 0)) return "";
    if (sec < 60) return sec + "s";
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + "m" + (s ? " " + s + "s" : "");
  }

  function testView() {
    var T = filteredTests();
    function p(t) { return Math.round(t.s / t.m * 1000) / 10; }
    var last = T.slice(-5), avg = last.length ? Math.round(last.reduce(function (a, t) { return a + p(t); }, 0) / last.length * 10) / 10 : "—";
    var best = T.length ? Math.max.apply(null, T.map(p)) : "—";
    var cbtCount = T.filter(function (t) { return !!t.cbt; }).length;
    var ses = A.CBT && A.CBT.getSession ? A.CBT.getSession() : null;
    var lib = A.CBT && A.CBT.getLib ? A.CBT.getLib() : [];
    var busy = A.CBT && A.CBT.getBusy ? A.CBT.getBusy() : { busyMsg: "", errMsg: "" };

    var paperOpts = Object.keys(PAPERS).map(function (k) {
      return '<option value="' + k + '">' + PAPERS[k].label + '</option>';
    }).join("");
    var subOpts = TEST_SUBS.map(function (sub) {
      return '<option value="' + sub + '">' + sub + '</option>';
    }).join("");
    var subFilterOpts = '<option value="all"' + (testSubFilter === "all" ? " selected" : "") + '>All types</option>' +
      TEST_SUBS.map(function (sub) {
        return '<option value="' + sub + '"' + (testSubFilter === sub ? " selected" : "") + '>' + sub + '</option>';
      }).join("");

    var sesHtml = ses ? (
      '<div class="xcard cbt-resume">' +
      '<div class="xcard-top"><h3>Test in progress</h3><span class="cbt-pill ok mono">CBT active</span></div>' +
      '<div class="xr" style="border-top:0;padding-bottom:0"><div>' + esc(ses.title) +
      '<small class="mono">' + ses.count + ' questions · time left <span id="cbtSessionLeft">' + esc(ses.leftTxt) + '</span></small></div>' +
      '<span class="xrow-btns"><button type="button" class="xbtn" data-a="cbtResume">Resume</button>' +
      '<button type="button" class="xbtn ghost" data-a="cbtDiscard">Discard</button></span></div></div>'
    ) : "";

    var cbtBody = '<p class="xm" style="margin:0 0 10px">Upload a question-paper PDF to take a timed CBT mock on this device. Scores, accuracy and weak sections log directly into your History &amp; Trends below.</p>' +
      '<label class="cbt-drop" id="cbtDrop"><input type="file" id="cbtFile" accept="application/pdf,.pdf" hidden><b>Choose a PDF or drop it here</b><span class="mono">Opens PDF pages beside an interactive answer sheet</span></label>' +
      (busy.busyMsg ? '<div class="cbt-note" id="cbtBusyMsg">' + esc(busy.busyMsg) + '</div>' : '') +
      (busy.errMsg ? '<div class="cbt-note bad">' + esc(busy.errMsg) + '</div>' : '') +
      '<div class="xf" style="margin:10px 0 0"><button type="button" class="xbtn ghost" data-a="cbtSample">Try a sample test</button></div>' +
      '<div class="xsubhead mono" style="margin-top:14px">My saved papers' + (lib.length ? ' (' + lib.length + ')' : '') + '</div>' +
      (lib.length ? lib.slice().reverse().map(function (paper) {
        var ask = delConfirm === "paper:" + paper.id;
        return '<div class="xr"><div>' + esc(paper.title) + '<small class="mono">' + esc(paper.exam) + ' · ' + esc(paper.sub) + ' · ' + paper.qs.length + ' Qs · ' + paper.cfg.minutes + ' min' + (paper.paperMode ? ' · PDF pages' : '') + '</small></div>' +
          '<span class="xrow-btns"><button type="button" class="xbtn" data-a="cbtLibStart" data-v="' + paper.id + '">Start</button>' +
          (ask
            ? '<button type="button" class="xbtn danger" data-a="cbtLibDel" data-v="' + paper.id + '">Confirm</button><button type="button" class="xbtn ghost" data-a="delCancel">Keep</button>'
            : '<button type="button" class="xbtn ghost" data-a="delAsk" data-v="paper:' + paper.id + '">Delete</button>') +
          '</span></div>';
      }).join("") : '<p class="xm">Papers you save during CBT setup appear here for one-click retakes without re-uploading.</p>');

    var calcBody = '<div class="xf"><input id="tN" placeholder="Test name (e.g. English Sectional #1)"><input id="tD" type="date" value="' + today() + '"></div>' +
      '<div class="xf"><select id="tPaper">' + paperOpts + '</select><select id="tSubTag" aria-label="Test type">' + subOpts + '</select></div>' +
      '<div class="xf"><input id="tQ" type="number" min="1" value="100" readonly placeholder="Total Qs" title="Total questions"><input id="tC" type="number" min="0" placeholder="Correct Qs"><input id="tWr" type="number" min="0" placeholder="Wrong Qs"></div>' +
      '<div class="xm mono" id="tCalcPreview">Enter Correct &amp; Wrong answers to auto-calculate negative marking.</div>' +
      '<div class="xf" style="margin-top:8px"><input id="tW" placeholder="Weak areas / remarks (optional)"></div>' +
      '<button type="button" class="xbtn" data-a="addTest">Add test</button>';

    var manualBody = '<div class="xf"><input id="tN" placeholder="Test name (e.g. CDS Full Mock #2)"><input id="tD" type="date" value="' + today() + '"></div>' +
      '<div class="xf"><select id="tE"><option>CDS</option><option>AFCAT</option></select><select id="tSubTag" aria-label="Test type">' + subOpts + '</select><input id="tS" type="number" step="any" placeholder="Score"><input id="tM" type="number" value="100" placeholder="Max"></div>' +
      '<div class="xf" style="margin-top:8px"><input id="tW" placeholder="Weak areas / remarks (optional)"></div>' +
      '<button type="button" class="xbtn" data-a="addTest">Add test</button>';

    return sesHtml +
      '<div class="xcard">' +
      '<div class="xcard-top"><h3>Take or log a mock test</h3>' +
      '<div class="seg">' +
      '<button type="button" data-a="tMode" data-v="cbt" class="' + (testMode === "cbt" ? "on" : "") + '">CBT (PDF)' + (lib.length ? ' · ' + lib.length : '') + '</button>' +
      '<button type="button" data-a="tMode" data-v="calc" class="' + (testMode === "calc" ? "on" : "") + '">Calculator</button>' +
      '<button type="button" data-a="tMode" data-v="manual" class="' + (testMode === "manual" ? "on" : "") + '">Manual</button>' +
      '</div></div>' +
      (testMode === "cbt" ? cbtBody : testMode === "calc" ? calcBody : manualBody) +
      '</div>' +

      '<div class="xcard">' +
      '<div class="xcard-top"><h3>Performance Trend</h3>' +
      '<div class="xrow-btns test-filters">' +
      '<select id="tSubFilter" class="filter-select" style="height:30px;font-size:12px" aria-label="Filter by test type">' + subFilterOpts + '</select>' +
      '<div class="seg">' +
      '<button type="button" data-a="tSrc" data-v="all" class="' + (testSourceFilter === "all" ? "on" : "") + '">All</button>' +
      '<button type="button" data-a="tSrc" data-v="cbt" class="' + (testSourceFilter === "cbt" ? "on" : "") + '">CBT</button>' +
      '<button type="button" data-a="tSrc" data-v="logged" class="' + (testSourceFilter === "logged" ? "on" : "") + '">Logged</button>' +
      '</div>' +
      '<div class="seg">' +
      '<button type="button" data-a="tFilt" data-v="all" class="' + (testFilter === "all" ? "on" : "") + '">All</button>' +
      '<button type="button" data-a="tFilt" data-v="CDS" class="' + (testFilter === "CDS" ? "on" : "") + '">CDS</button>' +
      '<button type="button" data-a="tFilt" data-v="AFCAT" class="' + (testFilter === "AFCAT" ? "on" : "") + '">AFCAT</button>' +
      '</div></div></div>' +
      '<div class="xkpi"><div>Tests<b>' + T.length + '</b></div><div>Avg last 5<b>' + avg + (T.length ? "%" : "") + '</b></div><div>Best<b>' + best + (T.length ? "%" : "") + '</b></div><div>CBT runs<b>' + cbtCount + '</b></div></div>' +
      '<div style="height:200px;position:relative;margin-top:12px"><canvas id="tChart"></canvas></div></div>' +

      '<div class="xcard"><h3>History <span class="mono">' + T.length + '</span></h3>' + (T.length ? T.slice().reverse().map(function (t) {
        var pct = p(t), sub = testSubject(t);
        var minPct = t.minPct || (t.p && PAPERS[t.p] && PAPERS[t.p].minPct) || 0;
        var minTag = minPct ? (pct >= minPct ? ' · <span class="ok-txt">≥20%</span>' : ' · <span class="err-txt">&lt;20%</span>') : '';
        var qsTag = (t.c != null) ? (' · ' + t.c + '✓ ' + (t.wr || 0) + '✗') : '';
        var accTag = (t.acc != null) ? (' · ' + t.acc + '% acc') : '';
        var durTag = t.dur ? (' · ' + fmtDur(t.dur)) : '';
        var cbtBadge = t.cbt ? ' <span class="cbt-pill ok mono">CBT</span>' : '';
        var canRev = A.CBT && A.CBT.canReview && A.CBT.canReview(t.id);
        var canRetake = t.cbtId && A.CBT && A.CBT.hasPaper && A.CBT.hasPaper(t.cbtId);
        var isDel = delConfirm === "test:" + t.id;
        return '<div class="xr"><div>' + esc(t.n || "Mock test") + ' · ' + esc(t.e) + ' · ' + esc(sub) + cbtBadge +
          '<small class="mono">' + t.d + ' · ' + t.s + '/' + t.m + ' (' + pct + '%)' + qsTag + accTag + durTag + minTag + (t.w ? ' · weak: ' + esc(t.w) : '') + '</small></div>' +
          '<span class="xrow-btns">' +
          (canRev ? '<button type="button" class="xbtn ghost" data-a="cbtReview">Review</button>' : '') +
          (canRetake ? '<button type="button" class="xbtn ghost" data-a="cbtLibStart" data-v="' + esc(t.cbtId) + '">Retake</button>' : '') +
          (isDel
            ? '<button type="button" class="xbtn danger" data-a="delTestConfirm" data-v="' + t.id + '">Confirm</button><button type="button" class="xbtn ghost" data-a="delCancel">Keep</button>'
            : '<button type="button" class="xbtn ghost" data-a="delAsk" data-v="test:' + t.id + '">Delete</button>') +
          '</span></div>';
      }).join("") : '<p class="xm">No tests matching this filter.</p>') + '</div>' +

      '<div class="xcard"><h3>Cutoff Benchmarks (Reference)</h3>' +
      '<div class="bench-grid mono">' +
      '<div><b>CDS Written</b><span>IMA ~124/300 · INA ~109/300 · AFA ~133/300 · OTA(M) ~80/200 · OTA(W) ~98/200</span></div>' +
      '<div><b>CDS Rule</b><span>Min 20% required in EACH paper · 1/3rd negative mark</span></div>' +
      '<div><b>AFCAT Written</b><span>Normalized cutoff typically 110–155 / 300 · +3 / −1 marking</span></div>' +
      '</div></div>';
  }

  function testChart() {
    var cv = $("tChart"); if (!cv) return;
    var T = filteredTests();
    if (tc) tc.destroy();
    var cs = getComputedStyle(document.documentElement), soft = cs.getPropertyValue("--ink-soft").trim(), bd = cs.getPropertyValue("--border").trim(), ac = cs.getPropertyValue("--accent").trim();
    tc = new A.Chart(cv, {
      type: "line",
      data: {
        labels: T.map(function (t) { return t.d.slice(5); }),
        datasets: [{ data: T.map(function (t) { return Math.round(t.s / t.m * 1000) / 10; }), borderColor: ac, backgroundColor: ac, tension: .3 }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              title: function (items) {
                var t = items.length ? T[items[0].dataIndex] : null;
                return t ? (t.n || "Mock test") + (t.cbt ? " [CBT]" : "") : "";
              },
              label: function (ctx) {
                var t = T[ctx.dataIndex];
                return t ? t.s + "/" + t.m + " (" + ctx.parsed.y + "%)" : ctx.parsed.y + "%";
              }
            }
          }
        },
        scales: { y: { min: 0, max: 100, ticks: { color: soft }, grid: { color: bd } }, x: { ticks: { color: soft }, grid: { display: false } } }
      }
    });
  }

  /* Study time, streak, SSB practice, fitness */
  function streak() {
    var s = S(), set = {};
    Object.keys(s.c).forEach(function (id) { if (s.d[id]) set[dk(s.d[id])] = 1; });
    s.tl.forEach(function (x) { set[dk(x.d)] = 1; });
    s.tests.forEach(function (x) { set[x.d] = 1; });
    s.fit.forEach(function (x) { if (x.km > 0 || x.pu > 0 || x.su > 0 || x.cu > 0) set[dk(x.d)] = 1; });
    Object.keys(s.sp).forEach(function (k) { Object.keys(s.sp[k]).forEach(function (d) { if (s.sp[k][d] > 0) set[d] = 1; }); });
    var n = 0, d = new Date();
    if (!set[dk(d)]) d.setDate(d.getDate() - 1);
    while (set[dk(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  function tmrTxt() {
    var t = S().timer;
    if (!t) {
      if (timerMode === "p25") return "25:00";
      if (timerMode === "p50") return "50:00";
      return "00:00:00";
    }
    if (t.dur > 0) {
      var rem = Math.max(0, t.dur - Math.floor((Date.now() - t.t) / 1000));
      return pad(Math.floor(rem / 60)) + ":" + pad(rem % 60);
    }
    var sec = Math.floor((Date.now() - t.t) / 1000);
    return pad(Math.floor(sec / 3600)) + ":" + pad(Math.floor(sec % 3600 / 60)) + ":" + pad(sec % 60);
  }

  function logView() {
    var s = S(), wk = {}, todayMin = 0, weekMin = 0;
    s.tl.forEach(function (x) {
      if (within(x.d, 7)) { wk[x.s] = (wk[x.s] || 0) + x.m; weekMin += x.m; }
      if (dk(x.d) == today()) todayMin += x.m;
    });
    var mx = Math.max.apply(null, Object.keys(wk).map(function (k) { return wk[k]; }).concat(1));
    var opts = A.TABS.map(function (t) { return "<option>" + t.label + "</option>"; }).join("");
    var weekKm = 0;
    s.fit.forEach(function (x) { if (within(x.d, 7) && x.km) weekKm += x.km; });
    var activeMode = s.timer ? (s.timer.mode || "sw") : timerMode;

    return '<div class="xcard"><div class="xkpi"><div>Day streak<b>' + streak() + '</b></div><div>Today<b>' + todayMin + 'm</b></div><div>Last 7 days<b>' + weekMin + 'm</b></div></div></div>' +
      '<div class="xcard">' +
      '<div class="xcard-top"><h3>Study timer</h3>' +
      '<div class="seg">' +
      '<button type="button" data-a="tmMode" data-v="sw" class="' + (activeMode === "sw" ? "on" : "") + '">Stopwatch</button>' +
      '<button type="button" data-a="tmMode" data-v="p25" class="' + (activeMode === "p25" ? "on" : "") + '">25m</button>' +
      '<button type="button" data-a="tmMode" data-v="p50" class="' + (activeMode === "p50" ? "on" : "") + '">50m</button>' +
      '</div></div>' +
      '<div class="xf"><select id="tSub">' + opts + '</select><span class="mono" id="tmr" style="flex:1 1 90px;font-size:20px;align-self:center">' + tmrTxt() + '</span>' +
      '<button type="button" class="xbtn" data-a="tmr">' + (s.timer ? "Stop and save" : "Start") + '</button></div>' +
      '<div class="xf"><input id="mIn" type="number" min="1" placeholder="Minutes"><button type="button" class="xbtn ghost" data-a="addMin">Add manually</button></div>' +
      Object.keys(wk).map(function (k) { return '<div class="xm">' + esc(k) + ' · ' + wk[k] + 'm<div class="xbar"><i style="width:' + Math.round(wk[k] / mx * 100) + '%"></i></div></div>'; }).join("") +
      (s.tl.length ? '<div class="xsubhead mono">Recent sessions</div>' + s.tl.slice(-5).reverse().map(function (x, ri) {
        var origIdx = s.tl.length - 1 - ri;
        return '<div class="xr"><div>' + esc(x.s) + ' · ' + x.m + 'm<small class="mono">' + dk(x.d) + '</small></div>' +
          '<button type="button" class="xbtn ghost" data-a="delStudy" data-v="' + origIdx + '" title="Remove entry">×</button></div>';
      }).join("") : '') +
      '</div>' +

      '<div class="xcard"><h3>SSB practice</h3>' + KINDS.map(function (k) {
        var m = s.sp[k] || {}, tot = 0, tdy = m[today()] || 0;
        Object.keys(m).forEach(function (d) { tot += m[d]; });
        return '<div class="xr"><div>' + k + '<small class="mono">today ' + tdy + ' · total ' + tot + '</small></div><span><button type="button" class="xbtn ghost" data-a="spm" data-v="' + k + '">−</button> <button type="button" class="xbtn" data-a="spp" data-v="' + k + '">+1 set</button></span></div>';
      }).join("") + '</div>' +

      '<div class="xcard"><h3>Running &amp; academy fitness <span class="mono">' + Math.round(weekKm * 10) / 10 + ' km / 7d</span></h3>' +
      '<div class="xf"><input id="fK" type="number" step="any" min="0" placeholder="Run km"><input id="fM" type="number" min="0" placeholder="Run min"></div>' +
      '<div class="xf"><input id="fPu" type="number" min="0" placeholder="Push-ups"><input id="fSu" type="number" min="0" placeholder="Sit-ups"><input id="fCu" type="number" min="0" placeholder="Chin-ups"><button type="button" class="xbtn" data-a="addRun">Log</button></div>' +
      '<p class="xm mono">Target: 2.4 km (10:30–15m) · 40 push-ups · 30–40 sit-ups · 6–8 chin-ups</p>' +
      s.fit.slice(-5).reverse().map(function (x, ri) {
        var origIdx = s.fit.length - 1 - ri;
        var parts = [];
        if (x.km > 0) parts.push(x.km + " km" + (x.m ? " (" + x.m + "m)" : ""));
        if (x.pu > 0) parts.push(x.pu + " push-ups");
        if (x.su > 0) parts.push(x.su + " sit-ups");
        if (x.cu > 0) parts.push(x.cu + " chin-ups");
        return '<div class="xr"><div>' + (parts.join(" · ") || "Workout") + '<small class="mono">' + dk(x.d) + '</small></div>' +
          '<button type="button" class="xbtn ghost" data-a="delFit" data-v="' + origIdx + '" title="Remove entry">×</button></div>';
      }).join("") + '</div>';
  }

  /* Guide View (Reference Sheet) */
  function guideView() {
    return '<div class="xcard"><h3>Written Exam Blueprints</h3>' +
      '<div class="guide-grid">' +
      '<div class="guide-box"><h4>AFCAT (Online CBT)</h4>' +
      '<ul class="guide-list">' +
      '<li><b>Paper:</b> 100 MCQs · 300 Marks · 2 Hours (English medium)</li>' +
      '<li><b>Sections:</b> English (~25), General Awareness (~25), Numerical Ability (~18–25), Reasoning &amp; Military Aptitude (~25–32)</li>' +
      '<li><b>Marking:</b> +3 correct, −1 wrong (1/3rd penalty), 0 unattempted</li>' +
      '<li><b>EKT Status:</b> Discontinued since AFCAT 01/2023. Technical branch candidates write only the standard AFCAT paper.</li>' +
      '<li><b>AFCAT 01/2027:</b> 31 Jan 2027</li>' +
      '</ul></div>' +
      '<div class="guide-box"><h4>UPSC CDS (Offline OMR)</h4>' +
      '<ul class="guide-list">' +
      '<li><b>IMA / INA / AFA:</b> 3 Papers (English 120 Qs, GK 120 Qs, Elementary Maths 100 Qs) · 300 Marks · 2h each</li>' +
      '<li><b>OTA (Men &amp; Women):</b> 2 Papers (English + GK only — no Maths) · 200 Marks</li>' +
      '<li><b>Marking:</b> 1/3rd penalty (−0.277 in Eng/GK; −0.333 in Maths)</li>' +
      '<li><b>Sectional Rule:</b> Minimum <b>20%</b> in every paper is mandatory to qualify</li>' +
      '<li><b>CDS I 2027:</b> 11 Apr 2027 · <b>CDS II 2027:</b> 19 Sep 2027</li>' +
      '</ul></div>' +
      '</div></div>' +

      '<div class="xcard"><h3>Recent Cutoff Trends</h3>' +
      '<div class="bench-grid mono">' +
      '<div><b>CDS Written</b><span>IMA ~124/300 · INA ~109/300 · AFA ~133/300 · OTA(M) ~80/200 · OTA(W) ~98/200</span></div>' +
      '<div><b>CDS Final (Written + SSB)</b><span>IMA ~250/600 · INA ~239/600 · AFA ~264/600 · OTA(M) ~163/400 · OTA(W) ~193/400</span></div>' +
      '<div><b>AFCAT Written</b><span>Normalized cutoff typically 110–155 / 300 (varies by shift difficulty &amp; vacancies)</span></div>' +
      '</div></div>' +

      '<div class="xcard"><h3>SSB 5-Day Process &amp; 15 OLQs</h3>' +
      '<div class="guide-grid">' +
      '<div class="guide-box"><h4>Stage-wise Schedule</h4>' +
      '<ul class="guide-list">' +
      '<li><b>Day 1 (Stage I Screening):</b> OIR (Verbal/Non-verbal) + PPDT (30s pic, 4m story, narration + GD)</li>' +
      '<li><b>Day 2 (Psychology):</b> TAT (11+1 blank), WAT (60 words × 15s), SRT (60 situations / 30m), SD (15m). Interviews begin Day 2 afternoon.</li>' +
      '<li><b>Days 3–4 (GTO Tasks):</b> GD (×2), GPE, PGT, GOR (Snake Race), HGT, Lecturette (3m), Individual Obstacles (10 in 3m), Command Task, FGT.</li>' +
      '<li><b>Day 5 (Conference):</b> IO + GTO + Psychologist panel, final result, followed by 4–5 days Medicals.</li>' +
      '<li><b>Flying Branch (CPSS):</b> Replaced PABT; one-time lifetime psychomotor &amp; multi-limb test at AFSB.</li>' +
      '</ul></div>' +
      '<div class="guide-box"><h4>15 Officer-Like Qualities (4 Factors)</h4>' +
      '<ul class="guide-list">' +
      '<li><b>Planning &amp; Organising:</b> Effective Intelligence, Reasoning Ability, Organising Ability, Power of Expression</li>' +
      '<li><b>Social Adjustment:</b> Social Adaptability, Cooperation, Sense of Responsibility</li>' +
      '<li><b>Social Effectiveness:</b> Initiative, Self-Confidence, Speed of Decision, Ability to Influence the Group, Liveliness</li>' +
      '<li><b>Dynamic:</b> Determination, Courage, Stamina</li>' +
      '</ul></div>' +
      '</div></div>' +

      '<div class="xcard"><h3>Academy Physical &amp; Medical Benchmarks</h3>' +
      '<div class="guide-grid">' +
      '<div class="guide-box"><h4>Endurance &amp; Strength Targets</h4>' +
      '<ul class="guide-list">' +
      '<li><b>2.4 km Run:</b> Men 10:30–15 min · Women 13–15 min</li>' +
      '<li><b>Push-ups:</b> Men 15–40 continuous · Women 15 continuous</li>' +
      '<li><b>Sit-ups:</b> Men 30–40 · Women 20–25</li>' +
      '<li><b>Chin-ups:</b> Men 6–8 · Women 2 (or modified hang)</li>' +
      '<li><b>Rope Climb &amp; Swim:</b> 3–4 m vertical rope climb; basic swimming strongly recommended for INA/AFA/OTA</li>' +
      '</ul></div>' +
      '<div class="guide-box"><h4>Anthropometric &amp; Medical</h4>' +
      '<ul class="guide-list">' +
      '<li><b>Min Height:</b> Army/Navy 157 cm (M) / 152 cm (F); Air Force 162.5 cm (M) / 152 cm (F) + flying leg/sitting norms</li>' +
      '<li><b>Chest (Men):</b> Min 77–81 cm unexpanded with ≥5 cm expansion</li>' +
      '<li><b>Common Checks:</b> Proportionate BMI/weight, vision &amp; LASIK rules (strict in IAF Flying), flat feet, knock-knees, carrying angle, ENT/dental, tattoos</li>' +
      '</ul></div>' +
      '</div></div>';
  }

  function syncVisibility() {
    var hideForCbt = view === "tests" && A.CBT && A.CBT.isSubView && A.CBT.isSubView();
    el.classList.toggle("show", !!view && !hideForCbt);
    return !!view && !hideForCbt;
  }

  function render() {
    if (!syncVisibility()) return;
    $("xv").innerHTML = view == "rev" ? revView() : view == "tests" ? testView() : view == "guide" ? guideView() : logView();
    if (view == "tests") testChart();
  }

  var el = document.createElement("section");
  el.id = "xv";
  el.className = "xv";
  $("analyticsView").parentNode.insertBefore(el, $("analyticsView"));

  el.addEventListener("input", function (e) {
    if (e.target.id === "tC" || e.target.id === "tWr" || e.target.id === "tQ") updateCalcPreview();
  });
  el.addEventListener("change", function (e) {
    if (e.target.id === "cbtFile") {
      var f = e.target.files && e.target.files[0];
      if (f && A.CBT && A.CBT.openPdf) A.CBT.openPdf(f);
      e.target.value = "";
    } else if (e.target.id === "tPaper") syncPaperDefaults();
    else if (e.target.id === "tSubFilter") { testSubFilter = e.target.value; render(); }
  });
  var dropZone = function (ev) { return ev.target.closest && ev.target.closest("#cbtDrop"); };
  el.addEventListener("dragover", function (e) { var dz = dropZone(e); if (dz) { e.preventDefault(); dz.classList.add("over"); } });
  el.addEventListener("dragleave", function (e) { var dz = dropZone(e); if (dz) dz.classList.remove("over"); });
  el.addEventListener("drop", function (e) {
    var dz = dropZone(e);
    if (dz) {
      e.preventDefault();
      dz.classList.remove("over");
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f && A.CBT && A.CBT.openPdf) A.CBT.openPdf(f);
    }
  });

  el.addEventListener("click", function (e) {
    var b = e.target.closest("[data-a]");
    if (!b) return;
    var s = S(), a = b.dataset.a, v = b.dataset.v;
    function num(id) { var elIn = $(id); return elIn ? parseFloat(elIn.value) : NaN; }

    if (a == "rev") {
      logRev(v);
      toast("Revision " + s.rv[v] + "/3 logged.");
      A.save(); A.fresh();
    } else if (a == "cfUp") {
      s.cf[v] = 2;
      toast("Confidence updated to Amber.");
      A.save(); A.fresh();
    } else if (a == "editNote") {
      openNoteModal(v);
      return;
    } else if (a == "tMode") {
      testMode = v;
    } else if (a == "tFilt") {
      testFilter = v;
    } else if (a == "tSrc") {
      testSourceFilter = v;
    } else if (a == "cbtSample") {
      if (A.CBT) A.CBT.startSample();
      return;
    } else if (a == "cbtResume") {
      if (A.CBT) A.CBT.resume();
      return;
    } else if (a == "cbtDiscard") {
      if (A.CBT) A.CBT.discard();
      return;
    } else if (a == "cbtLibStart") {
      if (A.CBT) A.CBT.libStart(v);
      return;
    } else if (a == "cbtLibDel") {
      delConfirm = null;
      if (A.CBT) A.CBT.libDel(v);
      return;
    } else if (a == "cbtReview") {
      if (A.CBT) A.CBT.openReview();
      return;
    } else if (a == "addTest") {
      var name = $("tN").value.trim(), date = $("tD").value || today(), weak = $("tW").value.trim();
      var subTag = $("tSubTag") ? $("tSubTag").value : "Full";
      if (testMode === "calc") {
        var pk = $("tPaper").value, pInfo = PAPERS[pk] || PAPERS.afcat;
        if (!pInfo.calc) { toast("Switch to Manual mode for full-paper totals.", true); return; }
        var pm = paperMaxAndQs(pk);
        if (pInfo.customQs && (!(parseInt($("tQ").value, 10) > 0))) { toast("Enter Total Questions > 0.", true); return; }
        var cVal = num("tC"), wVal = num("tWr");
        if (isNaN(cVal)) cVal = 0;
        if (isNaN(wVal)) wVal = 0;
        if (cVal < 0 || wVal < 0 || (cVal === 0 && wVal === 0)) { toast("Enter Correct and/or Wrong questions.", true); return; }
        if (cVal + wVal > pm.qs) { toast("Correct + Wrong exceeds " + pm.qs + " questions.", true); return; }
        var calcSc = paperCalcScore(pk, cVal, wVal);
        s.tests.push({ id: Date.now(), d: date, n: name || (subTag !== "Full" ? pInfo.exam + " " + subTag : pInfo.label.split(" (")[0]), e: pInfo.exam, sub: subTag, p: pk, c: cVal, wr: wVal, s: calcSc, m: pm.max, w: weak });
        toast("Mock logged: " + calcSc + "/" + pm.max + ".");
      } else {
        var sc = num("tS"), mx = num("tM");
        if (isNaN(sc) || !(mx > 0)) { toast("Enter a valid score and maximum.", true); return; }
        s.tests.push({ id: Date.now(), d: date, n: name, e: $("tE").value, sub: subTag, s: sc, m: mx, w: weak });
        toast("Mock logged.");
      }
      A.save();
    } else if (a == "delAsk") {
      delConfirm = v;
    } else if (a == "delCancel") {
      delConfirm = null;
    } else if (a == "delTestConfirm") {
      s.tests = s.tests.filter(function (t) { return String(t.id) !== v; });
      delConfirm = null;
      toast("Test deleted.");
      A.save();
    } else if (a == "tmMode") {
      if (s.timer) { toast("Stop the running timer before switching mode.", true); return; }
      timerMode = v;
    } else if (a == "tmr") {
      if (s.timer) {
        var mins = Math.max(1, Math.round((Date.now() - s.timer.t) / 60000));
        s.tl.push({ d: new Date().toISOString(), s: s.timer.s, m: mins });
        toast("Logged " + mins + "m for " + s.timer.s + ".");
        delete s.timer;
      } else {
        var dur = timerMode === "p25" ? 1500 : timerMode === "p50" ? 3000 : 0;
        s.timer = { s: $("tSub").value, t: Date.now(), mode: timerMode, dur: dur };
      }
      A.save();
    } else if (a == "addMin") {
      var m = Math.round(num("mIn"));
      if (!(m > 0)) { toast("Enter minutes > 0.", true); return; }
      s.tl.push({ d: new Date().toISOString(), s: $("tSub").value, m: m });
      toast("Logged " + m + "m.");
      A.save();
    } else if (a == "delStudy") {
      var si = parseInt(v, 10);
      if (si >= 0 && si < s.tl.length) { s.tl.splice(si, 1); toast("Study entry removed."); A.save(); }
    } else if (a == "spp" || a == "spm") {
      var o = s.sp[v] || (s.sp[v] = {}), t = today();
      o[t] = Math.max(0, (o[t] || 0) + (a == "spp" ? 1 : -1));
      A.save();
    } else if (a == "addRun") {
      var km = num("fK"), mn = num("fM"), pu = num("fPu"), su = num("fSu"), cu = num("fCu");
      var entry = { d: new Date().toISOString(), km: km > 0 ? km : 0, m: mn > 0 ? Math.round(mn) : 0 };
      if (pu > 0) entry.pu = Math.round(pu);
      if (su > 0) entry.su = Math.round(su);
      if (cu > 0) entry.cu = Math.round(cu);
      if (!entry.km && !entry.pu && !entry.su && !entry.cu) { toast("Enter distance or reps to log.", true); return; }
      s.fit.push(entry);
      toast("Fitness workout logged.");
      A.save();
    } else if (a == "delFit") {
      var fi = parseInt(v, 10);
      if (fi >= 0 && fi < s.fit.length) { s.fit.splice(fi, 1); toast("Fitness entry removed."); A.save(); }
    }
    render();
  });

  setInterval(function () {
    var s = S(), t = $("tmr");
    if (s.timer && s.timer.dur > 0) {
      var rem = s.timer.dur - Math.floor((Date.now() - s.timer.t) / 1000);
      if (rem <= 0) {
        var mins = Math.round(s.timer.dur / 60), sub = s.timer.s;
        s.tl.push({ d: new Date().toISOString(), s: sub, m: mins });
        delete s.timer;
        A.save();
        chime();
        toast("Pomodoro complete! Logged " + mins + "m for " + sub + ".");
        if (view === "log") render();
        return;
      }
    }
    if (t) t.textContent = tmrTxt();
    var sl = $("cbtSessionLeft");
    if (sl && A.CBT && A.CBT.getSession) {
      var curSes = A.CBT.getSession();
      if (curSes) sl.textContent = curSes.leftTxt;
    }
  }, 1000);

  A.X.view = function (mv) {
    view = { rev: 1, tests: 1, log: 1, guide: 1 }[mv] ? mv : null;
    render();
  };
  A.X.refresh = function () { render(); };
}
