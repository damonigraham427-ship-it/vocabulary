// Vocabulary — SCROLL BOOK (Damoni, Dec 4, 2026): the card list becomes
// a book — one row per set file; a row's count is the latest attempt on
// that set. vocab-all.json is the compilation of the other sets: it
// gets a row but is not added into the standing total (1,292 unique).
(function () {
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function shortTitle(e) {
    var t = String(e.title || e.file || '');
    var p = t.split('—');
    return (p.length > 1 ? p.slice(1).join('—') : t).trim() || t;
  }
  function bookHist() {
    var h = {};
    try { h = JSON.parse(localStorage.getItem('examHistory') || '{}'); } catch (e) { h = {}; }
    Object.keys(h || {}).forEach(function (k) {
      (h[k] || []).forEach(function (a) { if (a && typeof a.ts === 'number') a.ts = new Date(a.ts).toISOString(); });
    });
    try {
      var la = JSON.parse(localStorage.getItem('lastAttempts') || '[]');
      (la || []).forEach(function (r) {
        if (!r || !r.key || !r.ts) return;
        var a = {}; Object.keys(r).forEach(function (k) { if (k !== 'key') a[k] = r[k]; });
        var arr = h[r.key] || (h[r.key] = []);
        if (!arr.some(function (x) { return x && x.ts === a.ts; })) arr.push(a);
      });
    } catch (e) { /* no rescue copy */ }
    return h;
  }
  fetch('index.json', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (idx) {
    var es = (idx.exams || []).filter(function (e) { return e.category === 'Vocabulary'; });
    Promise.all(es.map(function (e) {
      return fetch(e.file, { cache: 'no-store' }).then(function (r) { return r.json(); })
        .then(function (d) { return { entry: e, questions: d.questions || [] }; })
        .catch(function () { return { entry: e, questions: [] }; });
    })).then(function (groups) {
      var hist = bookHist();
      var totalQ = 0, mastered = 0, counted = 0;
      var html = '';
      groups.forEach(function (g, i) {
        var isCombined = g.entry.file === 'vocab-all.json';
        if (!isCombined) { totalQ += g.questions.length; counted++; }
        var atts = (hist[g.entry.file] || []).filter(function (a) { return a && a.total > 0; });
        var last = null, lastTs = -1;
        atts.forEach(function (a) { var ts = Date.parse(a.ts || '') || 0; if (ts >= lastTs) { lastTs = ts; last = a; } });
        var pct = last ? Math.round(100 * last.score / last.total) : 0;
        if (last && pct >= 80 && !isCombined) mastered++;
        var meta = last ? (last.score + ' of ' + last.total + ' · ' + pct + '%') : (g.questions.length + ' questions · not attempted');
        html += '<div class="tp-row"><a class="tp-row-link" href="exam.html?exam=' + encodeURIComponent(g.entry.file) + '">' + (i + 1) + '. ' + esc(shortTitle(g.entry)) + (isCombined ? ' (all sets combined)' : '') + '</a><span class="tp-row-count">' + meta + '</span></div>';
      });
      document.getElementById('tp-book').innerHTML =
        '<p class="tp-book-stand">' + mastered + ' of ' + counted + ' sets mastered · ' + totalQ + ' questions</p>' + html;
    }).catch(function () {
      document.getElementById('tp-book').textContent = 'Could not load the book.';
    });
  }).catch(function () {
    document.getElementById('tp-book').textContent = 'Could not load the exam list.';
  });
})();
