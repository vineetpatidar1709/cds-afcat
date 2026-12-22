import './cbt.css';

/* ================= PDF → questions parser ================= */
const LETTERS = 'ABCDE';
const HEAD = /^(?:(?:section|part)\s*[-:]?\s*[A-Za-z0-9]{1,4}\b.{0,40}|(?:physics|chemistry|mathematics|maths|math|biology|botany|zoology|english(?: language)?|logical reasoning|reasoning|general (?:knowledge|awareness|science)|quantitative aptitude|numerical ability|current affairs|computer science|aptitude|verbal ability|reasoning and military aptitude)(?:\s*[-:–(]?\s*(?:section\s*)?[A-Za-z0-9]{0,3}\)?)?)\s*$/i;
const KEYHEAD = /^\s*(?:final\s+)?(?:answer\s*keys?|answers?|ans\.?\s*keys?|correct\s+answers?)\b.{0,40}$/i;
const QSTART = /^\s*(?:Q(?:uestion)?\.?\s*)?(\d{1,3})\s*[.):\-]\s*(.*)$/i;
const PAIR = /(?:^|[\s,;(\[])(?:Q(?:uestion)?\.?\s*)?(\d{1,3})\s*[.)\-–:=]*\s*\(?([A-Ea-e]|-?\d+(?:\.\d+)?)\)?(?=[\s,;.\])]|$)/g;
const INL = /(?:^|\s)(?:ans(?:wer)?|correct\s*(?:option|answer|choice)?)\s*[:\-=]\s*\(?([A-Ea-e]|-?\d+(?:\.\d+)?)\)?(?=\s|$|\.)/i;
const SOL = /(?:^|\s)(?:sol(?:ution)?|explanation|hint)\s*[:.\-]\s*/i;

function group(items) {
  const sorted = items.slice().sort((a, b) => b.y - a.y || a.x - b.x);
  const lines = []; let cur = null;
  sorted.forEach((it) => {
    if (cur && Math.abs(cur.y - it.y) <= Math.max(2.5, it.h * 0.4)) cur.items.push(it);
    else { cur = { y: it.y, items: [it] }; lines.push(cur); }
  });
  return lines.map((l) => {
    l.items.sort((a, b) => a.x - b.x);
    let s = '', end = null;
    l.items.forEach((it) => {
      if (end !== null && it.x - end > it.h * 0.12 && !/\s$/.test(s) && !/^\s/.test(it.s)) s += ' ';
      s += it.s; end = it.x + it.w;
    });
    return s.replace(/\s+/g, ' ').trim();
  }).filter(Boolean);
}
function pageLines(items, W) {
  if (!items.length) return [];

  // Detect common 2- and 3-column page layouts using the horizontal
  // position of text spans. Keep spans crossing a gutter in normal flow.
  const layouts = [
    { count: 3, cuts: [W / 3, (2 * W) / 3] },
    { count: 2, cuts: [W / 2] },
  ];
  let best = null;

  layouts.forEach((layout) => {
    const buckets = Array(layout.count).fill(0);
    let crossing = 0;
    items.forEach((it) => {
      const center = it.x + it.w / 2;
      const crossed = layout.cuts.some((cut) => it.x < cut - 8 && it.x + it.w > cut + 8);
      if (crossed) { crossing++; return; }
      const col = layout.cuts.filter((cut) => center >= cut).length;
      buckets[col]++;
    });

    const total = buckets.reduce((a, b) => a + b, 0);
    const minShare = total ? Math.min(...buckets) / total : 0;
    const crossShare = crossing / items.length;
    // Require every proposed column to contain real content and avoid
    // splitting pages whose text simply happens to sit near a boundary.
    if (minShare < (layout.count === 3 ? 0.12 : 0.20) || crossShare > 0.06) return;
    const score = minShare - crossShare * 2 + (layout.count === 3 ? 0.015 : 0);
    if (!best || score > best.score) best = { ...layout, score };
  });

  if (!best) return group(items);

  const columns = Array.from({ length: best.count }, () => []);
  items.forEach((it) => {
    const center = it.x + it.w / 2;
    const col = best.cuts.filter((cut) => center >= cut).length;
    columns[col].push(it);
  });

  // Read top-to-bottom within each column, then move left-to-right.
  return columns.flatMap((column) => group(column));
}
async function extractPages(doc, cb) {
  const pages = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p), vp = page.getViewport({ scale: 1 }), tc = await page.getTextContent();
    const items = tc.items.filter((i) => i.str && i.str.trim() !== '').map((i) => ({
      s: i.str, x: i.transform[4], y: i.transform[5], w: i.width, h: Math.abs(i.height) || Math.abs(i.transform[3]) || 10,
    }));
    pages.push(pageLines(items, vp.width));
    if (cb) cb(p, doc.numPages);
  }
  return pages;
}
function cleanPages(pages) {
  const n = pages.length, cnt = {};
  const norm = (s) => s.replace(/\d+/g, '#').toLowerCase();
  const edge = (arr) => arr.slice(0, 2).concat(arr.slice(-2));
  if (n >= 3) pages.forEach((pl) => { const seen = {}; edge(pl).forEach((l) => { const k = norm(l); if (!seen[k]) { seen[k] = 1; cnt[k] = (cnt[k] || 0) + 1; } }); });
  const out = [];
  pages.forEach((pl) => pl.forEach((l, i) => {
    const isEdge = i < 2 || i >= pl.length - 2;
    if (isEdge && n >= 3 && l.length < 90 && cnt[norm(l)] >= n * 0.6) return;
    if (/^page\s*\d+(\s*(of|\/)\s*\d+)?$/i.test(l)) return;
    out.push(l);
  }));
  return out;
}
function qMatch(line) {
  if (/^\s*\(/.test(line)) return null;
  const m = QSTART.exec(line); if (!m) return null;
  const n = +m[1]; if (n < 1 || n > 300) return null;
  return { num: n, rest: m[2], hasQ: /^\s*Q/i.test(line) };
}
function numChain(lines) {
  const t = lines.join('\n'); let k = 0;
  while (k < 5 && new RegExp('(?:^|\\s)(?:\\(?' + (k + 1) + '[.)])(?=\\s|$)').test(t)) k++;
  return k;
}
const mk = (L) => new RegExp('(?:^|\\s)(?:\\(' + L + '\\)|' + L + '[.)](?=\\s|$))\\s*', 'g');
function splitOptions(text) {
  const sets = [['A', 'B', 'C', 'D', 'E'], ['a', 'b', 'c', 'd', 'e'], ['1', '2', '3', '4', '5']];
  let best = null;
  sets.forEach((labels, si) => {
    const r0 = mk(labels[0]); let m0, chainBest = null;
    while ((m0 = r0.exec(text))) {
      const pos = [{ i: m0.index, e: m0.index + m0[0].length }]; let from = pos[0].e;
      for (let k = 1; k < 5; k++) {
        const r = mk(labels[k]); r.lastIndex = from; const m = r.exec(text); if (!m) break;
        pos.push({ i: m.index, e: m.index + m[0].length }); from = pos[k].e;
      }
      if (pos.length >= 2 && (!chainBest || pos.length >= chainBest.length)) chainBest = pos;
      r0.lastIndex = m0.index + 1;
    }
    if (chainBest && (!best || chainBest.length > best.pos.length || (chainBest.length === best.pos.length && chainBest[0].i > best.pos[0].i))) best = { pos: chainBest, style: ['A', 'a', '1'][si] };
  });
  const one = (s) => s.replace(/\s*\n\s*/g, ' ').trim();
  if (!best) return { stem: one(text), opts: [], style: '' };
  const opts = best.pos.map((p, k) => one(text.slice(p.e, best.pos[k + 1] ? best.pos[k + 1].i : text.length)));
  return { stem: one(text.slice(0, best.pos[0].i)), opts, style: best.style };
}
function normAns(q, t) {
  t = String(t == null ? '' : t).trim(); if (!t) return '';
  if (q.type === 'mcq') {
    const n = q.opts.length;
    if (/^[A-Ea-e]$/.test(t)) { const L = t.toUpperCase(); return L.charCodeAt(0) - 65 < n ? L : ''; }
    if (/^[1-9]$/.test(t)) { const k = +t; return k <= n ? LETTERS[k - 1] : ''; }
    return '';
  }
  return /^-?\d+(\.\d+)?$/.test(t) ? t : '';
}
function buildQ(raw) {
  let text = raw.lines.join('\n'), inl = '', expl = '';
  const m = INL.exec(text); if (m) { inl = m[1]; text = text.replace(INL, ' '); }
  const s = SOL.exec(text); if (s) { expl = text.slice(s.index + s[0].length).replace(/\s*\n\s*/g, ' ').trim(); text = text.slice(0, s.index); }
  const sp = splitOptions(text);
  const q = { n: raw.n, sec: raw.sec || 'All questions', stem: sp.stem, opts: sp.opts, ans: '', expl, type: sp.opts.length >= 2 ? 'mcq' : 'num', paper: false };
  if (inl) q.ans = normAns(q, inl);
  return q;
}
function parseFrom(lines, start) {
  const qs = []; let cur = null, expected = null, head = null, sec = null, secN = 0;
  const flush = () => { if (cur) { qs.push(buildQ(cur)); cur = null; } };
  for (let i = start; i < lines.length; i++) {
    const ln = lines[i];
    if (ln.length < 60 && HEAD.test(ln)) { head = ln; continue; }
    const m = qMatch(ln);
    if (m) {
      let ok = false;
      if (expected === null) ok = (m.num === 1);
      else if (m.num === expected) ok = true;
      else if (m.num === 1 && (head || (qs.length >= 4 && cur && (() => { const o = splitOptions(cur.lines.join('\n')); return o.opts.length >= 2 && o.style !== '1'; })()))) ok = true;
      if (ok && cur && m.num > 1 && m.num <= 5 && !m.hasQ && numChain(cur.lines) === m.num - 1) ok = false;
      if (ok) {
        flush();
        if (head) { sec = head; secN++; head = null; }
        else if (m.num === 1 && expected !== null) { secN++; sec = 'Section ' + secN; }
        cur = { n: m.num, sec, lines: [m.rest] }; expected = m.num + 1; continue;
      }
    }
    if (cur) cur.lines.push(ln);
  }
  flush();
  return qs;
}
function parseKey(text) {
  const out = []; let m; PAIR.lastIndex = 0;
  while ((m = PAIR.exec(text))) out.push({ n: +m[1], a: m[2] });
  return out;
}
function applyKey(pairs, qs) {
  let j = 0, hit = 0;
  qs.forEach((q) => {
    let k = j; while (k < pairs.length && pairs[k].n !== q.n) k++;
    if (k < pairs.length) { const a = normAns(q, pairs[k].a); if (a !== '') { q.ans = a; hit++; } j = k + 1; }
  });
  return hit;
}
function parseLines(lines) {
  let q1 = -1;
  for (let i = 0; i < lines.length; i++) { const m = qMatch(lines[i]); if (m && m.num === 1) { q1 = i; break; } }
  let keyIdx = -1;
  for (let i = Math.max(q1, 0) + 1; i < lines.length; i++) {
    if (KEYHEAD.test(lines[i]) && !/^\s*answers?\s*[:\-=]\s*\(?[A-Ea-e0-9]/i.test(lines[i])) {
      if (parseKey(lines.slice(i + 1, i + 60).join('\n')).length >= 5) { keyIdx = i; break; }
    }
  }
  const qLines = keyIdx >= 0 ? lines.slice(0, keyIdx) : lines;
  const pairs = keyIdx >= 0 ? parseKey(lines.slice(keyIdx + 1).join('\n')) : [];
  const cands = [];
  qLines.forEach((l, i) => { const m = qMatch(l); if (m && m.num === 1 && cands.length < 8) cands.push(i); });
  let best = [], bestScore = -1;
  cands.forEach((c) => {
    let qs = parseFrom(qLines, c), j = -1;
    for (let x = 1; x < qs.length; x++) { if (qs[x].n === 1) { j = x; break; } }
    if (j > 0 && qs.slice(0, j).every((q) => q.type === 'num') && qs.slice(j).some((q) => q.type === 'mcq')) qs = qs.slice(j);
    const sc = qs.filter((q) => q.type === 'mcq').length * 1000 + qs.length;
    if (sc > bestScore) { bestScore = sc; best = qs; }
  });
  const hit = pairs.length ? applyKey(pairs, best) : 0;
  return { qs: best, pairs, keyFound: keyIdx >= 0, keyHit: hit, chars: lines.join('').length };
}

/* ================= storage ================= */
const LIB_KEY = 'passbook-cbt-papers-v1', SES_KEY = 'passbook-cbt-session-v1';
function jget(k, d) { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
function idb() { return new Promise((res, rej) => { const r = indexedDB.open('passbook-cbt', 1); r.onupgradeneeded = () => r.result.createObjectStore('pdf'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function idbPut(k, v) { try { const d = await idb(); await new Promise((res, rej) => { const t = d.transaction('pdf', 'readwrite'); t.objectStore('pdf').put(v, k); t.oncomplete = res; t.onerror = () => rej(t.error); }); } catch (e) { /* storage unavailable */ } }
async function idbGet(k) { try { const d = await idb(); return await new Promise((res, rej) => { const q = d.transaction('pdf').objectStore('pdf').get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => rej(q.error); }); } catch (e) { return null; } }
async function idbDel(k) { try { const d = await idb(); await new Promise((res) => { const t = d.transaction('pdf', 'readwrite'); t.objectStore('pdf').delete(k); t.oncomplete = res; t.onerror = res; }); } catch (e) { /* ignore */ } }

let pdfLib = null;
async function pdfjs() {
  if (!pdfLib) {
    const m = await import('pdfjs-dist');
    const w = (await import('pdfjs-dist/build/pdf.worker.min.js?url')).default;
    m.GlobalWorkerOptions.workerSrc = w;
    pdfLib = m;
  }
  return pdfLib;
}
async function openDoc(buf) { const lib = await pdfjs(); return lib.getDocument({ data: new Uint8Array(buf.slice(0)) }).promise; }

/* ================= app ================= */
const PRESETS = {
  afcat: { label: 'AFCAT · +3 / −1', exam: 'AFCAT', plus: 3, minus: 1, minPct: 0 },
  cds_eng: { label: 'CDS English / GK · +0.83 / −0.28', exam: 'CDS', plus: 5 / 6, minus: 5 / 18, minPct: 20 },
  cds_math: { label: 'CDS Maths · +1 / −⅓', exam: 'CDS', plus: 1, minus: 1 / 3, minPct: 20 },
  cds_sec: { label: 'CDS Sectional · +1 / −⅓', exam: 'CDS', plus: 1, minus: 1 / 3, minPct: 0 },
  custom: { label: 'Custom marking', exam: null, plus: null, minus: null, minPct: 0 },
};
const SUBS = ['Full', 'English', 'GK', 'Maths', 'Reasoning', 'Defence', 'Other'];

export function initCbt(A) {
  const $ = A.$, esc = A.esc;
  const nf = (x) => (Math.round(x * 100) / 100).toString();
  const fmt = (ms) => { let s = Math.max(0, Math.round(ms / 1000)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); s %= 60; return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s; };
  const fmtShort = (ms) => { const s = Math.round(ms / 1000); return s < 60 ? s + 's' : Math.floor(s / 60) + 'm ' + (s % 60) + 's'; };
  const num = (v, d) => { const n = parseFloat(v); return isNaN(n) ? d : n; };
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const dkey = () => { const x = new Date(); return x.getFullYear() + '-' + A.pad(x.getMonth() + 1) + '-' + A.pad(x.getDate()); };
  let toastTimer = null;
  function toast(msg, isErr) {
    const el = $('xToast'); if (!el) return;
    el.textContent = msg; el.classList.toggle('err', !!isErr); el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
  }

  let T = null, S = null, R = null, stage = 'hub', busyMsg = '', errMsg = '', keyMsg = '', pdfDoc = null, timerId = null, delAsk = null, filter = 'all', on = false, lastLoggedTestId = null;
  let lib = jget(LIB_KEY, []);
  const saveLib = () => { if (!jset(LIB_KEY, lib)) toast('Could not save to library (storage full).', true); };

  const sec = document.createElement('section');
  sec.id = 'cbtView'; sec.className = 'cbt-view';
  $('analyticsView').parentNode.insertBefore(sec, $('analyticsView'));

  /* ---------- sample ---------- */
  function sample() {
    const Q = (n, s, stem, opts, ans, expl) => ({ n, sec: s, stem, opts, ans, expl, type: opts.length ? 'mcq' : 'num', paper: false });
    return {
      id: newId(), title: 'Sample test (demo)', exam: 'AFCAT', sub: 'Full', preset: 'afcat', paperMode: false, sample: true,
      cfg: { minutes: 10, plus: 3, minus: 1, minusNum: false, log: false, save: false },
      qs: [
        Q(1, 'Reasoning', 'Find the odd one out: 8, 27, 64, 100, 125', ['8', '27', '64', '100'], 'D', 'All others are perfect cubes. 100 is not.'),
        Q(2, 'Reasoning', 'If CAT is coded as DBU, then DOG is coded as', ['EPH', 'EOH', 'DPH', 'FPI'], 'A', 'Each letter moves one step forward.'),
        Q(3, 'Maths', 'A train 120 m long passes a pole in 6 seconds. Its speed in m/s is', [], '20', 'Speed = 120 / 6 = 20 m/s.'),
        Q(4, 'Maths', 'The value of 15% of 240 is', ['24', '30', '36', '40'], 'C', '0.15 × 240 = 36.'),
        Q(5, 'English', 'Choose the synonym of "CANDID"', ['Frank', 'Hidden', 'Rude', 'Shy'], 'A', 'Candid means honest and straightforward.'),
        Q(6, 'English', 'Fill in the blank: She has been working here ____ 2019.', ['for', 'since', 'from', 'during'], 'B', '"Since" is used with a fixed starting point.'),
      ],
    };
  }

  /* ---------- rendering: hub / setup / result ---------- */
  function syncPanels() {
    sec.classList.toggle('show', on && stage !== 'hub');
    if (A.X && A.X.refresh) A.X.refresh();
  }
  function render() {
    if (!on) return;
    if (stage === 'setup' && T) sec.innerHTML = setupHtml();
    else if (stage === 'result' && R) sec.innerHTML = resultHtml();
    else { stage = 'hub'; sec.innerHTML = ''; }
    syncPanels();
  }

  function secList() { const o = []; T.qs.forEach((q) => { if (o.indexOf(q.sec) < 0) o.push(q.sec); }); return o; }
  function setupHtml() {
    const n = T.qs.length, keyed = T.qs.filter((q) => q.ans !== '').length, nm = T.qs.filter((q) => q.type === 'num' && !q.paper).length;
    const secs = secList();
    const c = T.cfg;
    let h = '<div class="xcard"><div class="xcard-top"><h3>Configure CBT mock</h3><button type="button" class="xbtn ghost" data-act="home">← Back to Tests</button></div>' +
      '<p class="xm" id="cbtSummary" style="margin:0 0 8px">' + summaryText(n, keyed, nm, secs.length) + '</p><div id="cbtWarn">' + warnHtml(n, keyed) + '</div>' +
      '<div class="xf" style="margin-top:10px"><input data-cfg="title" value="' + esc(T.title) + '" aria-label="Test name" placeholder="Test name"></div>' +
      '<div class="xf"><select data-cfg="preset" aria-label="Marking scheme">' + Object.keys(PRESETS).map((k) => '<option value="' + k + '"' + (T.preset === k ? ' selected' : '') + '>' + PRESETS[k].label + '</option>').join('') + '</select>' +
      '<select data-cfg="exam" aria-label="Exam"><option' + (T.exam === 'AFCAT' ? ' selected' : '') + '>AFCAT</option><option' + (T.exam === 'CDS' ? ' selected' : '') + '>CDS</option></select>' +
      '<select data-cfg="sub" aria-label="Subject">' + SUBS.map((s) => '<option' + (T.sub === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></div>' +
      '<div class="xf"><label class="cbt-f">Minutes<input data-cfg="minutes" type="number" min="1" max="600" value="' + c.minutes + '"></label>' +
      '<label class="cbt-f">Marks per correct<input data-cfg="plus" type="number" step="any" min="0" value="' + (Math.round(c.plus * 1000) / 1000) + '"></label>' +
      '<label class="cbt-f">Marks lost per wrong<input data-cfg="minus" type="number" step="any" min="0" value="' + (Math.round(c.minus * 1000) / 1000) + '"></label></div>' +
      '<label class="cbt-chk"><input type="checkbox" data-cfg="minusNum"' + (c.minusNum ? ' checked' : '') + '> Also deduct for wrong numerical answers</label>' +
      '<label class="cbt-chk"><input type="checkbox" data-cfg="log"' + (c.log !== false ? ' checked' : '') + '> Add the score to my Tests log when I finish</label>' +
      (T.sample ? '' : '<label class="cbt-chk"><input type="checkbox" data-cfg="save"' + (c.save !== false ? ' checked' : '') + '> Save this paper in My papers for retakes</label>') + '</div>';

    h += '<div class="xcard"><h3>Answer key</h3><p class="xm" style="margin:0 0 8px">Missing answers? Paste a key like <span class="mono">1-A, 2-C, 3-12.5</span> (or just <span class="mono">A C B D …</span> in order) or add a key PDF. Questions without an answer are not scored.</p>' +
      '<div class="xf"><textarea id="cbtKeyText" rows="2" class="cbt-ta" placeholder="1-A 2-C 3-B 4-D"></textarea></div>' +
      '<div class="xf"><button type="button" class="xbtn" data-act="applyKey">Apply pasted key</button><label class="xbtn ghost cbt-lbl">Add key PDF<input type="file" id="cbtKeyFile" accept="application/pdf,.pdf" hidden></label></div>' +
      '<div class="xm mono" id="cbtKeyMsg">' + esc(keyMsg || (T.keyFound ? 'Answer key found in the PDF: matched ' + T.keyHit + ' answers.' : '')) + '</div></div>';

    if (T.pdfBuf || pdfDoc) {
      h += '<div class="xcard"><h3>Diagrams or garbled text?</h3><p class="xm" style="margin:0 0 8px">Show the original PDF pages next to an answer sheet. You read each question in the PDF and mark A–D. Works for scanned PDFs too.</p>' +
        '<div class="xf"><label class="cbt-f">Number of questions<input id="cbtPmN" type="number" min="1" max="300" value="' + (n || 30) + '"></label>' +
        '<label class="cbt-f">Options<select id="cbtPmO"><option value="4">4 (A–D)</option><option value="5">5 (A–E)</option></select></label></div>' +
        '<button type="button" class="xbtn ghost" data-act="paper">Use PDF pages + answer sheet</button></div>';
    }
    h += '<div class="xcard"><h3>' + (T.paperMode ? 'Answer sheet key (for scoring)' : 'Questions') + '</h3>' + qListHtml() + '</div>' +
      '<div class="cbt-bar"><button type="button" class="xbtn cbt-start" data-act="start">Start test</button></div>';
    return h;
  }
  function summaryText(n, keyed, nm, ns) { return n ? n + ' question' + (n === 1 ? '' : 's') + ' in ' + ns + ' section' + (ns === 1 ? '' : 's') + ' · ' + keyed + ' with an answer' + (nm ? ' · ' + nm + ' numerical' : '') : 'No questions detected.'; }
  function warnHtml(n, keyed) {
    let h = '';
    if (T.sample) h += '<div class="cbt-note">Made-up sample test for trying the exam screen. Its score is not logged.</div>';
    if (T.noText) h += '<div class="cbt-note bad">This PDF has almost no selectable text, so it is probably scanned. Use "PDF pages + answer sheet" below.</div>';
    else if (!n) h += '<div class="cbt-note bad">No numbered questions were found. Use "PDF pages + answer sheet" below, or try a different PDF.</div>';
    if (n && keyed < n) h += '<div class="cbt-note warn">' + (n - keyed) + ' question' + (n - keyed === 1 ? ' has' : 's have') + ' no answer yet. Paste a key below or open a question to set it. Questions without an answer are left out of the score.</div>';
    if (n && !T.paperMode && !T.sample) h += '<div class="cbt-note">Skim a few questions below. If formulas or diagrams look wrong, switch to PDF pages + answer sheet.</div>';
    return h;
  }
  function pill(q) { return '<span class="cbt-pill ' + (q.ans ? 'ok' : '') + '">' + (q.ans ? 'Answer ' + esc(q.ans) : 'No answer') + '</span>'; }
  function qListHtml() {
    if (T.paperMode) return '<div class="cbt-keygrid">' + T.qs.map((q, i) => '<label>Q' + q.n + '<input type="text" maxlength="8" data-qf="paperAns" data-qi="' + i + '" value="' + esc(q.ans) + '" aria-label="Answer for question ' + q.n + '"></label>').join('') + '</div>';
    const multi = secList().length > 1; let last = null, h = '';
    T.qs.forEach((q, i) => {
      if (multi && q.sec !== last) { h += '<div class="cbt-sech mono">' + esc(q.sec) + '</div>'; last = q.sec; }
      h += '<details class="cbt-qe"><summary><b class="mono">Q' + (i + 1) + '</b><span class="cbt-st" id="cbtSt' + i + '">' + esc(q.stem || '(empty question)') + '</span><span id="cbtPill' + i + '">' + pill(q) + '</span></summary><div class="cbt-bd">' +
        '<label class="cbt-f">Question text<textarea class="cbt-ta" rows="3" data-qf="stem" data-qi="' + i + '">' + esc(q.stem) + '</textarea></label><div class="cbt-optg">';
      for (let k = 0; k < 5; k++) h += '<label class="cbt-f">Option ' + LETTERS[k] + '<input type="text" data-qf="opt" data-k="' + k + '" data-qi="' + i + '" value="' + esc(q.opts[k] || '') + '"></label>';
      h += '</div><div class="xf"><label class="cbt-f">Correct answer (A–E, or a number)<input type="text" maxlength="12" data-qf="ans" data-qi="' + i + '" value="' + esc(q.ans) + '"></label>' +
        '<label class="cbt-f" style="flex:2 1 220px">Explanation (shown in the result)<input type="text" data-qf="expl" data-qi="' + i + '" value="' + esc(q.expl) + '"></label></div></div></details>';
    });
    return h;
  }
  function refreshSetupBits() {
    const n = T.qs.length, keyed = T.qs.filter((q) => q.ans !== '').length, nm = T.qs.filter((q) => q.type === 'num' && !q.paper).length;
    const a = $('cbtSummary'), b = $('cbtWarn'); if (a) a.textContent = summaryText(n, keyed, nm, secList().length); if (b) b.innerHTML = warnHtml(n, keyed);
  }
  function recalcType(q) { const f = q.opts.filter((x) => String(x || '').trim()).length; q.type = f >= 2 ? 'mcq' : 'num'; }
  function trimmedOpts(q) { const o = q.opts.map((x) => String(x || '').trim()); while (o.length && !o[o.length - 1]) o.pop(); return o; }

  /* ---------- upload flow ---------- */
  async function openPdf(file) {
    if (!file) return;
    errMsg = ''; busyMsg = 'Reading ' + file.name + '…'; render();
    try {
      const buf = await file.arrayBuffer();
      const doc = await openDoc(buf);
      const pages = await extractPages(doc, (p, n) => { busyMsg = 'Reading page ' + p + ' of ' + n + '…'; const el = $('cbtBusyMsg') || sec.querySelector('.cbt-note'); if (el) el.textContent = busyMsg; });
      const lines = cleanPages(pages), r = parseLines(lines);
      pdfDoc = doc;
      T = {
        id: newId(), title: file.name.replace(/\.pdf$/i, ''), exam: 'AFCAT', sub: 'Full', preset: 'afcat', paperMode: false, qs: r.qs, pdfBuf: buf, keyPairs: r.pairs, keyFound: r.keyFound, keyHit: r.keyHit, noText: r.chars < 80,
        cfg: { minutes: Math.max(10, Math.round(r.qs.length * 1.2)), plus: 3, minus: 1, minusNum: false, log: true, save: true },
      };
      busyMsg = ''; keyMsg = ''; stage = 'setup'; render(); window.scrollTo(0, 0);
    } catch (e) {
      busyMsg = '';
      errMsg = /password/i.test(String(e && e.message)) ? 'This PDF is password protected. Remove the password and try again.' : 'Could not read this PDF (' + (e && e.message ? e.message : 'unknown error') + ').';
      render();
    }
  }
  async function addKeyPdf(file) {
    if (!file) return;
    keyMsg = 'Reading ' + file.name + '…'; const m = $('cbtKeyMsg'); if (m) m.textContent = keyMsg;
    try {
      const doc = await openDoc(await file.arrayBuffer());
      const pairs = parseKey(cleanPages(await extractPages(doc)).join('\n'));
      applyKeyMsg(applyKey(pairs, T.qs), pairs.length);
    } catch (e) { keyMsg = 'Could not read that PDF.'; render(); }
  }
  function applyKeyMsg(hit, total) { keyMsg = 'Matched ' + hit + ' of ' + T.qs.length + ' answers' + (total ? ' (found ' + total + ' entries).' : '.'); render(); }
  function assignSequential(text) {
    const tk = text.trim().split(/[\s,;]+/).filter(Boolean);
    if (tk.length < 2 || !tk.every((t) => /^[A-Ea-e1-5]$/.test(t))) return -1;
    let hit = 0; T.qs.forEach((q, i) => { if (i < tk.length) { const a = normAns(q, tk[i]); if (a) { q.ans = a; hit++; } } }); return hit;
  }
  function makePaperMode() {
    const n = Math.max(1, Math.min(300, parseInt($('cbtPmN').value, 10) || 30)), k = parseInt($('cbtPmO').value, 10) || 4;
    const opts = []; for (let i = 0; i < k; i++) opts.push('');
    T.paperMode = true; T.noText = false; T.qs = [];
    for (let j = 1; j <= n; j++) T.qs.push({ n: j, sec: 'Paper', stem: 'Read question ' + j + ' in the PDF, then choose your answer.', opts: opts.slice(), ans: '', expl: '', type: 'mcq', paper: true });
    if (T.keyPairs && T.keyPairs.length) applyKey(T.keyPairs, T.qs);
    T.cfg.minutes = Math.max(T.cfg.minutes, Math.round(n * 1.2));
    render();
  }

  /* ---------- exam ---------- */
  const ov = document.createElement('div');
  ov.id = 'cbtExam'; ov.className = 'cbt-exam';
  ov.innerHTML = '<div class="cx-bar"><div class="cx-title" id="cxTitle"></div><div class="cx-timer" id="cxTimerBox"><span class="mono">Time left</span><b class="mono" id="cxTimer">00:00:00</b></div>' +
    '<button type="button" class="xbtn ghost" id="cxExit">Save &amp; exit</button><button type="button" class="xbtn cx-warn" id="cxSubmit">Submit test</button></div>' +
    '<div class="cx-tabs" id="cxTabs" role="tablist"></div>' +
    '<div class="cx-body" id="cxBody"><div class="cx-main"><div class="cx-grid"><div class="cx-paper" id="cxPaper" aria-label="Original PDF pages"></div>' +
    '<div class="cx-q"><div class="cx-qh"><b id="cxNo"></b><span class="mono" id="cxMeta"></span></div><div id="cxStem" class="cx-stem"></div><div class="cx-opts" id="cxOpts" role="radiogroup" aria-label="Answer options"></div></div></div>' +
    '<div class="cx-acts"><button type="button" class="xbtn ghost" id="cxPrev">Previous</button><button type="button" class="xbtn ghost cx-mk" id="cxMark">Mark for review &amp; next</button><button type="button" class="xbtn ghost" id="cxClear">Clear response</button><span class="cx-sp"></span><button type="button" class="xbtn" id="cxNext">Save &amp; next</button></div></div>' +
    '<aside class="cx-pal"><div class="cx-legend"><div><i></i>Not visited</div><div><i class="na"></i>Not answered</div><div><i class="a"></i>Answered</div><div><i class="m"></i>Marked</div><div style="grid-column:1/3"><i class="am"></i>Answered and marked (counts as answered)</div></div><div id="cxPal"></div><div class="xm mono" id="cxCounts"></div></aside></div>' +
    '<div class="cx-modal" id="cxModal"><div class="xcard" role="dialog" aria-modal="true" aria-labelledby="cxMT"><h3 id="cxMT">Submit the test?</h3><div id="cxMB" class="cx-mb"></div><div class="xf" style="justify-content:flex-end;margin:12px 0 0"><button type="button" class="xbtn ghost" id="cxNo2" style="flex:0 0 auto">Keep going</button><button type="button" class="xbtn cx-warn" id="cxYes" style="flex:0 0 auto">Submit now</button></div></div></div>';
  document.body.appendChild(ov);
  const q$ = (id) => document.getElementById(id);

  async function startExam() {
    T.qs.forEach((q) => { if (!q.paper) { q.opts = trimmedOpts(q); recalcType(q); } q.ans = normAns(q, q.ans); });
    if (!T.qs.length) { toast('There are no questions to start with.', true); return; }
    if (T.paperMode) { if (!pdfDoc && T.pdfBuf) pdfDoc = await openDoc(T.pdfBuf); await idbPut(T.id, T.pdfBuf); }
    if (!T.sample && T.cfg.save !== false) { const rec = { id: T.id, title: T.title, exam: T.exam, sub: T.sub, preset: T.preset, cfg: T.cfg, paperMode: T.paperMode, qs: T.qs, savedAt: Date.now() }; const i = lib.findIndex((p) => p.id === T.id); if (i >= 0) lib[i] = rec; else lib.push(rec); saveLib(); }
    S = { cur: 0, ans: T.qs.map(() => ''), marked: T.qs.map(() => false), visited: T.qs.map(() => false), time: T.qs.map(() => 0), t0: Date.now(), endAt: Date.now() + T.cfg.minutes * 60000, started: Date.now(), done: false };
    openOverlay(true);
  }
  function persist() { if (S && !S.done) jset(SES_KEY, { T: Object.assign({}, T, { pdfBuf: undefined }), S }); }
  async function openOverlay(fresh) {
    q$('cxTitle').textContent = T.title;
    ov.classList.add('show'); ov.classList.toggle('paper', !!T.paperMode); document.body.classList.add('cbt-lock');
    q$('cxPaper').textContent = '';
    if (T.paperMode && pdfDoc) buildPaper();
    S.t0 = Date.now();
    renderExam(); tick(); clearInterval(timerId); timerId = setInterval(tick, 1000);
    if (fresh) persist();
  }
  function closeOverlay() { ov.classList.remove('show'); document.body.classList.remove('cbt-lock'); clearInterval(timerId); }
  async function buildPaper() {
    const pane = q$('cxPaper');
    const obs = new IntersectionObserver((es) => es.forEach(async (e) => {
      if (!e.isIntersecting) return; const w = e.target; if (w.dataset.done) return; w.dataset.done = '1';
      try {
        const page = await pdfDoc.getPage(+w.dataset.p), cssW = w.clientWidth || 700, base = page.getViewport({ scale: 1 });
        const vp = page.getViewport({ scale: cssW / base.width * Math.min(2, window.devicePixelRatio || 1) });
        const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; c.style.width = '100%';
        await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; w.textContent = ''; w.append(c);
      } catch (err) { w.textContent = 'Could not draw this page.'; }
    }), { root: pane, rootMargin: '600px' });
    for (let p = 1; p <= pdfDoc.numPages; p++) {
      const pg = await pdfDoc.getPage(p), v = pg.getViewport({ scale: 1 }), w = document.createElement('div');
      w.className = 'cx-pg'; w.dataset.p = p; w.style.aspectRatio = v.width + ' / ' + v.height; pane.append(w); obs.observe(w);
    }
  }
  function tick() { const rem = S.endAt - Date.now(); q$('cxTimer').textContent = fmt(rem); q$('cxTimerBox').classList.toggle('low', rem <= 5 * 60000); if (rem <= 0) finish(true); }
  function leave() { const now = Date.now(); S.time[S.cur] += now - S.t0; S.t0 = now; }
  function go(i) { if (i < 0 || i >= T.qs.length) return; leave(); S.cur = i; renderExam(); }
  function status(i) { const a = S.ans[i] !== '', m = S.marked[i]; if (!S.visited[i]) return 'nv'; if (m && a) return 'am'; if (m) return 'm'; return a ? 'a' : 'na'; }
  function renderExam() {
    const i = S.cur, q = T.qs[i]; S.visited[i] = true;
    q$('cxNo').textContent = 'Question ' + (i + 1) + ' of ' + T.qs.length;
    const minusTxt = (T.cfg.minus > 0 && (q.type === 'mcq' || T.cfg.minusNum)) ? ' / −' + nf(T.cfg.minus) : '';
    q$('cxMeta').textContent = q.sec + ' · ' + (q.type === 'num' ? 'Numerical' : 'Single correct') + ' · +' + nf(T.cfg.plus) + minusTxt;
    q$('cxStem').textContent = q.stem;
    const box = q$('cxOpts'); box.textContent = '';
    if (q.type === 'mcq') {
      q.opts.forEach((t, k) => {
        const L = LETTERS[k], b = document.createElement('button');
        b.type = 'button'; b.className = 'cx-opt'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', S.ans[i] === L ? 'true' : 'false');
        const ol = document.createElement('span'); ol.className = 'cx-ol mono'; ol.textContent = L;
        const ot = document.createElement('span'); ot.className = 'cx-ot'; ot.textContent = t || ('Option ' + L);
        b.append(ol, ot); b.addEventListener('click', () => { S.ans[i] = L; persist(); renderExam(); }); box.append(b);
      });
    } else {
      const inp = document.createElement('input'); inp.type = 'text'; inp.inputMode = 'decimal'; inp.className = 'cx-num mono'; inp.placeholder = 'Type your answer'; inp.value = S.ans[i]; inp.setAttribute('aria-label', 'Numerical answer');
      inp.addEventListener('input', () => { const v = inp.value.trim(); if (/^-?\d*\.?\d*$/.test(v)) S.ans[i] = (v === '-' || v === '.' || v === '-.') ? '' : v; else inp.value = S.ans[i]; persist(); renderPalette(); });
      box.append(inp);
    }
    q$('cxPrev').disabled = i === 0; renderTabs(); renderPalette(); persist();
  }
  function renderTabs() {
    const secs = secList(), box = q$('cxTabs'); box.textContent = ''; box.style.display = secs.length < 2 ? 'none' : 'flex';
    secs.forEach((s) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'cx-tab'; b.textContent = s; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', T.qs[S.cur].sec === s ? 'true' : 'false');
      b.addEventListener('click', () => go(T.qs.findIndex((q) => q.sec === s))); box.append(b);
    });
  }
  function renderPalette() {
    const box = q$('cxPal'); box.textContent = ''; const secs = secList(), c = { nv: 0, na: 0, a: 0, m: 0, am: 0 };
    secs.forEach((s) => {
      if (secs.length > 1) { const h = document.createElement('div'); h.className = 'cx-psec mono'; h.textContent = s; box.append(h); }
      const g = document.createElement('div'); g.className = 'cx-pgrid';
      T.qs.forEach((q, i) => {
        if (q.sec !== s) return; const b = document.createElement('button');
        b.type = 'button'; b.className = 'cx-pb mono ' + status(i) + (i === S.cur ? ' cur' : ''); b.textContent = String(i + 1); b.setAttribute('aria-label', 'Question ' + (i + 1));
        b.addEventListener('click', () => go(i)); g.append(b);
      }); box.append(g);
    });
    T.qs.forEach((q, i) => { c[status(i)]++; });
    q$('cxCounts').textContent = 'Answered ' + (c.a + c.am) + ' · Not answered ' + c.na + ' · Marked ' + (c.m + c.am) + ' · Not visited ' + c.nv;
  }
  q$('cxNext').addEventListener('click', () => go(Math.min(S.cur + 1, T.qs.length - 1)));
  q$('cxPrev').addEventListener('click', () => go(S.cur - 1));
  q$('cxMark').addEventListener('click', () => { S.marked[S.cur] = true; const last = S.cur === T.qs.length - 1; go(Math.min(S.cur + 1, T.qs.length - 1)); if (last) renderExam(); });
  q$('cxClear').addEventListener('click', () => { S.ans[S.cur] = ''; S.marked[S.cur] = false; renderExam(); });
  q$('cxExit').addEventListener('click', () => { leave(); persist(); closeOverlay(); stage = 'hub'; render(); toast('Test saved. The timer keeps running; resume from the Tests tab.'); });
  q$('cxSubmit').addEventListener('click', () => {
    const c = { a: 0, na: 0, m: 0, nv: 0 }; T.qs.forEach((q, i) => { const st = status(i); if (st === 'a' || st === 'am') c.a++; else if (st === 'nv') c.nv++; else c.na++; if (S.marked[i]) c.m++; });
    const b = q$('cxMB'); b.textContent = '';
    [['Answered', c.a], ['Not answered', c.na], ['Not visited', c.nv], ['Marked for review', c.m]].forEach((r) => { const d = document.createElement('div'); d.className = 'cx-mrow'; const a = document.createElement('span'); a.textContent = r[0]; const v = document.createElement('b'); v.className = 'mono'; v.textContent = String(r[1]); d.append(a, v); b.append(d); });
    q$('cxModal').classList.add('show'); q$('cxYes').focus();
  });
  q$('cxNo2').addEventListener('click', () => q$('cxModal').classList.remove('show'));
  q$('cxYes').addEventListener('click', () => { q$('cxModal').classList.remove('show'); finish(false); });
  document.addEventListener('keydown', (e) => {
    if (!ov.classList.contains('show') || q$('cxModal').classList.contains('show')) return;
    const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
    if (e.key === 'ArrowRight') go(Math.min(S.cur + 1, T.qs.length - 1)); else if (e.key === 'ArrowLeft') go(S.cur - 1);
    else { const k = LETTERS.indexOf(e.key.toUpperCase()); const q = T.qs[S.cur]; if (e.key.length === 1 && k >= 0 && q.type === 'mcq' && k < q.opts.length) { S.ans[S.cur] = LETTERS[k]; persist(); renderExam(); } }
  });

  /* ---------- scoring + logging ---------- */
  const numEq = (a, b) => { const x = parseFloat(a), y = parseFloat(b); return !isNaN(x) && !isNaN(y) && Math.abs(x - y) <= 0.005; };
  function finish(auto) {
    if (!S || S.done) return; S.done = true; clearInterval(timerId); leave();
    const plus = T.cfg.plus, minus = T.cfg.minus;
    const r = { c: 0, w: 0, u: 0, nk: 0, marks: 0, max: 0, secs: {}, items: [], auto, used: Math.min(Date.now(), S.endAt) - S.started, ans: S.ans.slice(), time: S.time.slice(), logged: false };
    T.qs.forEach((q, i) => {
      const a = S.ans[i], s = r.secs[q.sec] || (r.secs[q.sec] = { c: 0, w: 0, u: 0, marks: 0, max: 0, n: 0 }), keyed = q.ans !== ''; let st; s.n++;
      if (keyed) { s.max += plus; r.max += plus; }
      if (a === '') { r.u++; s.u++; st = 'u'; } else if (!keyed) { r.nk++; st = 'nk'; } else {
        const ok = q.type === 'num' ? numEq(a, q.ans) : a === q.ans;
        if (ok) { r.c++; s.c++; s.marks += plus; r.marks += plus; st = 'c'; } else { r.w++; s.w++; const d = (q.type === 'mcq' || T.cfg.minusNum) ? minus : 0; s.marks -= d; r.marks -= d; st = 'w'; }
      }
      r.items.push(st);
    });
    R = r; jset(SES_KEY, null); try { localStorage.removeItem(SES_KEY); } catch (e) { /* ignore */ }
    if (T.paperMode && (T.sample || T.cfg.save === false)) idbDel(T.id);
    if (T.cfg.log !== false && !T.sample && r.max > 0) logTest(r);
    closeOverlay(); stage = 'result'; filter = 'all'; render(); window.scrollTo(0, 0);
  }
  function logTest(r) {
    const st = A.st; if (!Array.isArray(st.tests)) st.tests = [];
    const weak = Object.keys(r.secs).filter((k) => { const s = r.secs[k]; return Object.keys(r.secs).length > 1 && (s.c + s.w) > 0 && s.c / (s.c + s.w) < 0.5; }).join(', ');
    const acc = (r.c + r.w) ? Math.round(r.c / (r.c + r.w) * 100) : null;
    const presetInfo = PRESETS[T.preset];
    const id = Date.now();
    st.tests.push({
      id,
      d: dkey(),
      n: T.title,
      e: T.exam,
      sub: T.sub,
      s: Math.round(r.marks * 100) / 100,
      m: Math.round(r.max * 100) / 100,
      c: r.c,
      wr: r.w,
      u: r.u,
      acc,
      dur: Math.round(r.used / 1000),
      minPct: presetInfo ? (presetInfo.minPct || 0) : 0,
      w: weak ? 'below 50%: ' + weak : '',
      cbt: 1,
      cbtId: (!T.sample && T.cfg.save !== false) ? T.id : null,
    });
    lastLoggedTestId = id;
    A.save(); r.logged = true;
  }
  function resultHtml() {
    const r = R, n = T.qs.length, att = r.c + r.w + r.nk;
    let h = '<div class="xcard"><div class="xcard-top"><h3>' + esc(T.title) + ' · Result</h3><button type="button" class="xbtn ghost" data-act="home">← Back to Tests</button></div><div class="cbt-big"><div><div class="cbt-sc mono">' + nf(r.marks) + '</div><div class="xm mono" style="margin:2px 0 0">out of ' + nf(r.max) + ' marks</div></div>' +
      '<div class="xm" style="max-width:420px">' + (r.auto ? 'Time ran out and the test was submitted automatically. ' : '') + 'Time used: ' + fmtShort(r.used) + ' of ' + T.cfg.minutes + ' min.' +
      (r.nk ? ' ' + r.nk + ' answered question' + (r.nk === 1 ? ' has' : 's have') + ' no answer key and ' + (r.nk === 1 ? 'is' : 'are') + ' not scored.' : '') +
      (r.logged ? ' <b>Logged in Test History.</b>' : (T.sample ? ' Sample tests are not logged.' : (r.max <= 0 ? ' Not logged because no question has an answer key.' : ''))) + '</div></div>' +
      '<div class="cbt-split" aria-hidden="true">' + [[r.c, 'var(--ok)'], [r.w, 'var(--danger)'], [r.nk, 'var(--cbt-mark)']].map((x) => '<i style="width:' + (x[0] / n * 100) + '%;background:' + x[1] + '"></i>').join('') + '</div>' +
      '<div class="xkpi" style="margin-top:12px"><div>Attempted<b>' + att + '</b></div><div>Correct<b>' + r.c + '</b></div><div>Wrong<b>' + r.w + '</b></div><div>Skipped<b>' + r.u + '</b></div><div>Accuracy<b>' + ((r.c + r.w) ? Math.round(r.c / (r.c + r.w) * 100) + '%' : '–') + '</b></div></div>' +
      '<div class="xf" style="margin:14px 0 0"><button type="button" class="xbtn" data-act="retake">Retake this test</button><button type="button" class="xbtn ghost" data-act="edit">Edit answers &amp; settings</button>' +
      '<button type="button" class="xbtn ghost" data-act="home">Back to Tests &amp; Trends</button></div></div>';
    const keys = Object.keys(r.secs);
    if (keys.length > 1) h += '<div class="xcard"><h3>Section-wise</h3><div class="cbt-wide"><table class="cbt-tbl"><thead><tr><th>Section</th><th>Correct</th><th>Wrong</th><th>Skipped</th><th>Score</th></tr></thead><tbody>' +
      keys.map((k) => { const s = r.secs[k]; return '<tr><td>' + esc(k) + '</td><td>' + s.c + '</td><td>' + s.w + '</td><td>' + s.u + '</td><td>' + nf(s.marks) + ' / ' + nf(s.max) + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
    h += '<div class="xcard"><h3>Review answers</h3><div class="cbt-chips">' + [['all', 'All'], ['w', 'Wrong'], ['u', 'Skipped'], ['c', 'Correct']].map((f) => '<button type="button" class="cbt-chip" data-act="filter" data-v="' + f[0] + '" aria-pressed="' + (filter === f[0]) + '">' + f[1] + '</button>').join('') + '</div>';
    let shown = 0;
    T.qs.forEach((q, i) => {
      const st = r.items[i]; if (filter !== 'all' && st !== filter) return; shown++;
      const lab = { c: ['Correct', 'ok'], w: ['Wrong', 'bad'], u: ['Skipped', ''], nk: ['No answer key', ''] }[st], mine = r.ans[i];
      h += '<div class="cbt-rv"><div class="cbt-rvh"><b class="mono">Q' + (i + 1) + '</b><span class="cbt-pill ' + lab[1] + '">' + lab[0] + '</span><span class="mono">' + esc(q.sec) + ' · ' + fmtShort(r.time[i]) + '</span></div>' + (q.paper ? '' : '<div class="cbt-rvs">' + esc(q.stem) + '</div>');
      if (q.type === 'mcq') q.opts.forEach((t, k) => { const L = LETTERS[k]; h += '<div class="cbt-ro' + (L === q.ans ? ' right' : (L === mine ? ' wrong' : '')) + '"><b class="mono">' + L + '</b><span>' + esc(t || '') + (L === mine ? '  (your answer)' : '') + (L === q.ans ? '  (correct)' : '') + '</span></div>'; });
      else h += '<div class="cbt-ro' + (st === 'c' ? ' right' : (st === 'w' ? ' wrong' : '')) + '">Your answer: ' + esc(mine || 'none') + ' · Correct: ' + esc(q.ans || 'not set') + '</div>';
      if (q.expl) h += '<div class="cbt-expl">' + esc(q.expl) + '</div>';
      h += '</div>';
    });
    return h + (shown ? '' : '<p class="xm">Nothing to show for this filter.</p>') + '</div>';
  }

  /* ---------- events ---------- */
  sec.addEventListener('change', (e) => {
    const t = e.target;
    if (t.id === 'cbtFile') { openPdf(t.files[0]); t.value = ''; return; }
    if (t.id === 'cbtKeyFile') { addKeyPdf(t.files[0]); t.value = ''; return; }
    const c = t.dataset && t.dataset.cfg; if (!c || !T) return;
    if (c === 'preset') {
      T.preset = t.value; const p = PRESETS[t.value];
      if (p.exam) {
        T.exam = p.exam; T.cfg.plus = p.plus; T.cfg.minus = p.minus;
        if (t.value === 'cds_math') T.sub = 'Maths';
        else if (t.value === 'cds_eng' && T.sub !== 'English' && T.sub !== 'GK') T.sub = 'English';
        else if (t.value === 'afcat' && T.sub === 'Maths') T.sub = 'Full';
      }
      render();
    } else if (c === 'exam') T.exam = t.value;
    else if (c === 'sub') T.sub = t.value;
    else if (c === 'minusNum') T.cfg.minusNum = t.checked;
    else if (c === 'log') T.cfg.log = t.checked;
    else if (c === 'save') T.cfg.save = t.checked;
  });
  sec.addEventListener('input', (e) => {
    const t = e.target; if (!T) return;
    const c = t.dataset && t.dataset.cfg;
    if (c === 'title') T.title = t.value || 'Mock test';
    else if (c === 'minutes') T.cfg.minutes = Math.max(1, num(t.value, 60));
    else if (c === 'plus') { T.cfg.plus = num(t.value, 0); T.preset = 'custom'; }
    else if (c === 'minus') { T.cfg.minus = Math.max(0, num(t.value, 0)); T.preset = 'custom'; }
    const f = t.dataset && t.dataset.qf; if (!f) return;
    const i = +t.dataset.qi, q = T.qs[i];
    if (f === 'stem') { q.stem = t.value; const s = $('cbtSt' + i); if (s) s.textContent = t.value || '(empty question)'; }
    else if (f === 'expl') q.expl = t.value;
    else if (f === 'opt') { q.opts[+t.dataset.k] = t.value; recalcType(q); }
    else if (f === 'ans' || f === 'paperAns') {
      const save = q.opts, tmp = f === 'paperAns' ? q.opts : trimmedOpts(q); q.opts = tmp; q.ans = normAns(q, t.value); q.opts = save;
      const p = $('cbtPill' + i); if (p) p.innerHTML = pill(q); refreshSetupBits();
    }
  });
  sec.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act, v = b.dataset.v;
    if (a === 'sample') { pdfDoc = null; T = sample(); stage = 'setup'; render(); }
    else if (a === 'home') { stage = 'hub'; errMsg = ''; render(); }
    else if (a === 'applyKey') {
      const t = $('cbtKeyText').value; if (!t.trim()) return;
      let pairs = parseKey(t), hit = pairs.length ? applyKey(pairs, T.qs) : 0;
      if (hit < T.qs.length * 0.3) { const h2 = assignSequential(t); if (h2 > hit) { hit = h2; pairs = []; } }
      applyKeyMsg(hit, pairs.length);
    } else if (a === 'paper') makePaperMode();
    else if (a === 'start') startExam();
    else if (a === 'retake') { T.qs.forEach((q) => { if (!q.paper) { q.opts = trimmedOpts(q); } }); startExam(); }
    else if (a === 'edit') { stage = 'setup'; render(); window.scrollTo(0, 0); }
    else if (a === 'filter') { filter = v; render(); }
  });

  Object.assign(A.CBT, {
    isSubView: () => stage !== 'hub',
    getSession: () => {
      const ses = jget(SES_KEY, null);
      if (!ses || !ses.T || !ses.S || ses.S.done) return null;
      return { title: ses.T.title, count: ses.T.qs.length, endAt: ses.S.endAt, leftTxt: fmt(ses.S.endAt - Date.now()) };
    },
    getLib: () => lib.slice(),
    hasPaper: (id) => !!id && lib.some((p) => p.id === id),
    canReview: (testId) => !!(R && lastLoggedTestId && testId === lastLoggedTestId),
    getBusy: () => ({ busyMsg, errMsg }),
    fmtLeft: (endAt) => fmt(endAt - Date.now()),
    openPdf,
    startSample: () => { pdfDoc = null; T = sample(); stage = 'setup'; render(); window.scrollTo(0, 0); },
    resume: async () => {
      const ses = jget(SES_KEY, null); if (!ses) return;
      T = ses.T; S = ses.S; pdfDoc = null; T.pdfBuf = null;
      if (T.paperMode) { const buf = await idbGet(T.id); if (!buf) { toast('The original PDF is missing, so this test cannot resume.', true); return; } T.pdfBuf = buf; pdfDoc = await openDoc(buf); }
      openOverlay(false);
    },
    discard: () => { try { localStorage.removeItem(SES_KEY); } catch (er) { /* ignore */ } stage = 'hub'; render(); toast('In-progress test discarded.'); },
    libStart: async (id) => {
      const p = lib.find((x) => x.id === id); if (!p) return false;
      T = JSON.parse(JSON.stringify(p)); T.keyFound = false; T.cfg.save = true; if (T.cfg.log == null) T.cfg.log = true;
      pdfDoc = null; T.pdfBuf = null;
      if (T.paperMode) { const buf = await idbGet(T.id); if (!buf) { toast('The original PDF is no longer stored on this device. Upload it again.', true); return false; } T.pdfBuf = buf; pdfDoc = await openDoc(buf); }
      stage = 'setup'; render(); window.scrollTo(0, 0); return true;
    },
    libDel: (id) => { lib = lib.filter((p) => p.id !== id); idbDel(id); saveLib(); render(); toast('Paper deleted.'); },
    openReview: () => { if (!R || !T) return; stage = 'result'; render(); window.scrollTo(0, 0); },
    goHub: () => { stage = 'hub'; errMsg = ''; render(); },
  });

  A.X.cbtView = (mv) => {
    on = mv === 'tests';
    if (on) render();
    else sec.classList.remove('show');
  };
}
