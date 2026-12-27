/* منصة بيشوي حسني فور بروجرامينج — سكريبت الصفحات */
(function () {
  'use strict';

  /* ---------- الوضع الليلي/النهاري ---------- */
  var TKEY = 'bh-theme';
  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    var b = document.getElementById('themeBtn');
    if (b) {
      b.querySelector('.ico').textContent = (t === 'light' ? '🌙' : '☀');
      b.querySelector('.lbl').textContent = (t === 'light' ? 'ليلي' : 'نهاري');
    }
  }
  (function () {
    var s = null;
    try { s = localStorage.getItem(TKEY); } catch (e) {}
    applyTheme(s === 'light' ? 'light' : 'dark');
    var b = document.getElementById('themeBtn');
    if (b) b.addEventListener('click', function () {
      var c = document.documentElement.getAttribute('data-theme');
      var n = (c === 'light' ? 'dark' : 'light');
      applyTheme(n);
      try { localStorage.setItem(TKEY, n); } catch (e) {}
    });
  })();

  /* ---------- حالة الحساب في الهيدر ---------- */
  function paintAuth(user) {
    var slot = document.getElementById('authSlot');
    if (!slot) return;
    if (user) {
      var name = (user.user_metadata && user.user_metadata.full_name) || (user.email || '').split('@')[0];
      slot.innerHTML = '<a class="btn ghost" href="/account.html">' + name + '</a>';
    } else {
      slot.innerHTML = '<a class="btn gold" href="/register.html">اعمل حساب</a>' +
        '<a class="btn ghost sec" href="/login.html">سجّل دخول</a>';
    }
    var sb = document.getElementById('signupBar');
    if (sb) sb.style.display = user ? 'none' : '';
  }
  if (window.BH) {
    BH.ready(function (u) { paintAuth(u); });
  }

  /* ---------- نسخ الكود ---------- */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-copy]');
    if (!btn) return;
    var box = btn.closest('.codewrap') || btn.closest('.codecard') || btn.parentElement;
    var code = box.querySelector('pre code') || box.querySelector('pre');
    if (!code) return;
    var txt = code.innerText;
    var label = btn.querySelector('.cl') || btn;
    var done = function () {
      var old = label.textContent;
      label.textContent = 'تم النسخ';
      btn.classList.add('done');
      setTimeout(function () { label.textContent = old; btn.classList.remove('done'); }, 1500);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done, function () {});
    } else {
      var ta = document.createElement('textarea');
      ta.value = txt; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (err) {}
      document.body.removeChild(ta);
    }
  });

  /* أرقام عربية في كل حاجة بتظهر للمستخدم */
  function arN(n) {
    return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; });
  }

  /* نص السؤال: نهرب الوسوم، والكود بين `علامتين` يظهر معزول */
  function qfmt(s) {
    var t = String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return t.split('`').map(function (p, i) {
      return i % 2 ? '<span class="ltr">' + p + '</span>' : p;
    }).join('');
  }


  /* ---------- أخطائي: كل سؤال غلط بيتسجل ويرجع للمراجعة ---------- */
  var MK = (function () {
    var KEY = 'bh-mistakes';
    function all() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }
    function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
    function key(c, l, qid) { return c + '|' + l + '|' + qid; }
    function add(rec) {
      var o = all(), k = key(rec.c, rec.l, rec.qid), old = o[k];
      rec.at = new Date().toISOString();
      rec.n = old ? (old.n || 1) + 1 : 1;
      rec.due = new Date(Date.now() + 86400000).toISOString();
      o[k] = rec; save(o);
      return rec;
    }
    function drop(k) { var o = all(); delete o[k]; save(o); }
    function later(k, days) {
      var o = all(); if (!o[k]) return;
      o[k].due = new Date(Date.now() + days * 86400000).toISOString();
      o[k].seen = (o[k].seen || 0) + 1; save(o);
    }
    return { all: all, add: add, drop: drop, later: later, key: key };
  })();
  window.BH_MISTAKES = MK;

  function qText(q) {
    var h = q.querySelector('h4');
    return h ? h.textContent.trim() : '';
  }
  function qOpts(q) {
    return [].slice.call(q.querySelectorAll('.opt')).map(function (o) { return o.textContent.trim(); });
  }
  function qWhy(q) {
    var w = q.querySelector('.qwhy');
    return w ? w.textContent.replace(/^\s*ليه\s*:?\s*/, '').trim() : '';
  }
  function recMistake(course, lesson, q, pick) {
    try {
      MK.add({
        c: course || 'html', l: lesson || 0,
        qid: q.dataset.qid || ('t' + (qText(q).slice(0, 40).replace(/\s+/g, '_'))),
        q: qText(q), o: qOpts(q), a: parseInt(q.dataset.a, 10) || 0, p: pick,
        why: qWhy(q)
      });
    } catch (e) {}
  }

  /* ---------- صفحة «أخطائي» ---------- */
  var mkRoot = document.getElementById('mistakesRoot');
  if (mkRoot) {
    var MKNAMES = window.BH_COURSE_NAMES || {};
    var MKURLS = {};
    (function () {
      var idx = window.BH_LESSON_INDEX || {};
      Object.keys(idx).forEach(function (cid) {
        (idx[cid] || []).forEach(function (row) { MKURLS[cid + '|' + row[0]] = row[3]; });
      });
    })();
    var mkEsc = function (t) {
      return String(t == null ? '' : t).replace(/[&<>"']/g, function (ch) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
      });
    };
    var mkDay = function (iso) {
      var d = new Date(iso || 0); d.setHours(0, 0, 0, 0);
      var t = new Date(); t.setHours(0, 0, 0, 0);
      return Math.round((d - t) / 86400000);
    };
    var mkParam = '';
    try { mkParam = (new URLSearchParams(location.search).get('course') || '').toLowerCase(); } catch (e) { mkParam = ''; }
    var mkRender = function () {
      var all = MK.all(), keys = Object.keys(all);
      if (mkParam) keys = keys.filter(function (k) { return all[k] && String(all[k].c).toLowerCase() === mkParam; });
      if (!keys.length) {
        mkRoot.innerHTML = '<div class="mkempty"><b>' + (mkParam ? 'مفيش أخطاء في الكورس ده ✓' : 'مفيش أخطاء مسجّلة ✓') + '</b>' +
          '<p>' + (mkParam
            ? 'كل أخطاء الكورس ده اتراجعت. تحدي اليوم والأسئلة الجاية بيضيفوا هنا لوحدهم.'
            : 'أي سؤال تغلط فيه في كويز درس أو في الامتحان النهائي بيتسجل هنا تلقائيًا ويرجعلك للمراجعة.') + '</p>' +
          (mkParam
            ? '<a class="btn ghost" href="/mistakes.html">كل الأخطاء</a> <a class="btn gold" href="/courses/' + mkParam + '.html">افتح الكورس والامتحان</a>'
            : '<a class="btn gold" href="/courses.html">روح للكورسات</a>') + '</div>';
        return;
      }
      var dueNow = keys.filter(function (k) { return mkDay(all[k].due) <= 0; }).length;
      var byCourse = {};
      keys.forEach(function (k) { (byCourse[all[k].c] = byCourse[all[k].c] || []).push({ k: k, m: all[k] }); });
      var mkFilterBar = mkParam
        ? '<div class="mkfilter"><span>بتشوف أخطاء كورس <b class="ltr">' + mkParam.toUpperCase() + '</b> بس</span>' +
          '<a class="small" href="/mistakes.html">شوف كل الكورسات</a>' +
          '<a class="small" href="/courses/' + mkParam + '.html">الكورس والامتحان ←</a></div>'
        : '';
      var html = mkFilterBar + '<div class="mkbar"><div><b>' + dueNow + '</b><span>مستحق مراجعة النهاردة</span></div>' +
        '<div><b>' + (keys.length - dueNow) + '</b><span>مجدول بعد كده</span></div>' +
        '<div><b>' + keys.length + '</b><span>إجمالي الأخطاء</span></div></div>';
      Object.keys(byCourse).forEach(function (cid) {
        var rows = byCourse[cid].sort(function (x, y) { return String(x.m.due || '').localeCompare(String(y.m.due || '')); });
        html += '<h2 class="mkh">' + (MKNAMES[cid] || cid.toUpperCase()) + ' <span>' + rows.length + '</span></h2>';
        rows.forEach(function (r) {
          var m = r.m, dd = mkDay(m.due);
          var when = dd <= 0 ? 'مستحق النهاردة'
            : dd === 1 ? 'بعد يوم'
            : dd === 2 ? 'بعد يومين'
            : dd <= 10 ? ('بعد ' + dd + ' أيام')
            : ('بعد ' + dd + ' يوم');
          var url = MKURLS[cid + '|' + m.l] || ('/courses/' + cid + '.html');
          var picked = (m.o && m.p >= 0 && m.o[m.p] != null) ? m.o[m.p] : 'محدش اتجاوب';
          var right = (m.o && m.o[m.a] != null) ? m.o[m.a] : '—';
          html += '<article class="mkcard">' +
            '<div class="mkq">' + mkEsc(m.q) + '</div>' +
            '<div class="mkans"><div class="bad"><b>إجابتك</b>' + mkEsc(picked) + '</div>' +
            '<div class="ok"><b>الصح</b>' + mkEsc(right) + '</div></div>' +
            (m.why ? '<div class="mkwhy"><b>ليه؟</b> ' + mkEsc(m.why) + '</div>' : '') +
            '<div class="mkfoot"><span class="mktag' + (dd <= 0 ? ' due' : '') + '">' + when + '</span>' +
            '<a href="' + url + '">افتح الدرس</a>' +
            '<button class="btn ghost sm" data-mk-drop="' + r.k + '">فهمتها ✓</button>' +
            '<button class="btn ghost sm" data-mk-later="' + r.k + '" data-days="3">راجعها بعد ٣ أيام</button>' +
            '</div></article>';
        });
      });
      mkRoot.innerHTML = html;
      mkRoot.querySelectorAll('[data-mk-drop]').forEach(function (b) {
        b.addEventListener('click', function () { MK.drop(b.getAttribute('data-mk-drop')); mkRender(); });
      });
      mkRoot.querySelectorAll('[data-mk-later]').forEach(function (b) {
        b.addEventListener('click', function () {
          MK.later(b.getAttribute('data-mk-later'), parseInt(b.getAttribute('data-days'), 10) || 3); mkRender();
        });
      });
    };
    mkRender();
  }



  /* ---------- الكويز ---------- */
  document.querySelectorAll('.quizq').forEach(function (q) {
    var answered = false;
    q.querySelectorAll('.opt').forEach(function (opt) {
      opt.addEventListener('click', function () {
        if (answered) return;
        answered = true;
        var correct = parseInt(q.dataset.a, 10);
        var pick = parseInt(opt.dataset.i, 10);
        q.querySelectorAll('.opt').forEach(function (o, i) {
          if (i === correct) o.classList.add('ok');
          else if (i === pick) o.classList.add('bad');
        });
        var why = q.querySelector('.qwhy');
        if (why) why.classList.add('show');
        if (pick !== correct) {
          var lmx = document.getElementById('lessonMain');
          recMistake(lmx ? lmx.dataset.course : (q.dataset.course || ''), lmx ? parseInt(lmx.dataset.lesson, 10) : 0, q, pick);
        }
        var box = document.getElementById('quizResult');
        if (box) {
          var right = q.querySelectorAll('.opt.ok').length ? (pick === correct) : false;
          var score = parseInt(box.dataset.score || '0', 10) + (right ? 1 : 0);
          box.dataset.score = score;
          var total = parseInt(box.dataset.total || '0', 10);
          box.innerHTML = 'نتيجتك في الكويز: ' + arN(score) + ' من ' + arN(total) +
            (score < total ? ' <a href="/mistakes.html" style="color:inherit;text-decoration:underline">شوف أخطائي</a>' : '');
          box.style.display = 'block';
          try {
            var lm = document.getElementById('lessonMain');
            if (lm && window.BH && BH.quiz) BH.quiz.save(lm.dataset.course, parseInt(lm.dataset.lesson, 10), score, total);
          } catch (e) {}
        }
      });
    });
  });

  /* ---------- صفحة الدرس ---------- */
  var lessonMain = document.getElementById('lessonMain');
  if (lessonMain && window.BH) {
    var course = lessonMain.dataset.course;
    var lesson = parseInt(lessonMain.dataset.lesson, 10);
    var lessonTotal = parseInt(lessonMain.dataset.total || '0', 10) || 1;
    var doneBtn = document.getElementById('doneBtn');
    var stateEl = document.getElementById('lessonState');

    function quizPassed() {
      var box = document.getElementById('quizResult');
      if (!box) return true;                       // درس من غير كويز
      var score = parseInt(box.dataset.score || '0', 10);
      var total = parseInt(box.dataset.total || '0', 10);
      return total > 0 && score >= total;          // كل أسئلة الكويز صح
    }
    function exPassed() {
      if (!document.getElementById('lessonEx')) return true;  // درس من غير تمرين
      return window.BH_EX_OK === true;
    }
    function gateMsg() {
      var need = [];
      if (!quizPassed()) need.push('جاوب كويز الدرس كله صح');
      if (!exPassed()) need.push('عدّي تمرين الدرس');
      return need.length ? 'الشهادة بالدرس محتاجة: ' + need.join(' + ') + '.' : '';
    }
    window.BH_LESSON_GATE = { quiz: quizPassed, ex: exPassed, msg: gateMsg };

    function refresh() {
      BH.progress.list(course).then(function (list) {
        var isDone = list.indexOf(lesson) > -1;
        if (doneBtn) {
          doneBtn.textContent = isDone ? 'خلصت الدرس ✓' : 'خلصت الدرس';
          doneBtn.classList.toggle('done', isDone);
        }
        if (stateEl) stateEl.textContent = isDone ? 'الدرس ده متسجل إنك خلصته.' : '';
        var bar = document.getElementById('lessonProgressText');
        if (bar) bar.textContent = 'تقدمك: ' + arN(list.length) + ' من ' + arN(lessonTotal);
        var ring = document.getElementById('ringVal');
        if (ring) ring.textContent = arN(Math.round(list.length / lessonTotal * 100)) + '%';
      });
    }
    if (doneBtn) {
      doneBtn.addEventListener('click', function () {
        var msg = gateMsg();
        if (msg) {
          if (stateEl) {
            stateEl.textContent = msg;
            stateEl.style.color = '#E8B4B4';
          }
          return;
        }
        BH.progress.mark(course, lesson).then(refresh);
      });
    }
    // كل ما الطالب يجاوب سؤال أو يعدّي التمرين، نحدّث رسالة البوابة
    document.addEventListener('click', function () {
      if (!stateEl || !stateEl.style.color) return;
      stateEl.textContent = gateMsg();
    });
    refresh();
  }

  /* ---------- قفل الدروس: الترتيب إجباري، والدروس اللي خلصتها تفضل مفتوحة ---------- */
  /* الترتيب المعروض هو المرجع — مش رقم الدرس (id) لأن الملفات مش بالترتيب */
  function applyUnlock(list, total) {
    var done = {};
    (list || []).forEach(function (n) { done[String(parseInt(n, 10))] = 1; });
    var items = [].slice.call(document.querySelectorAll('.llist li[data-l]'));
    var lastDone = -1;
    items.forEach(function (li, i) {
      if (done[String(parseInt(li.getAttribute('data-l'), 10))]) lastDone = i;
    });
    var nextIdx = -1;
    items.forEach(function (li, i) {
      if (nextIdx > -1) return;
      if (!done[String(parseInt(li.getAttribute('data-l'), 10))] && i <= lastDone + 1) nextIdx = i;
    });
    if (nextIdx === -1 && lastDone + 1 < items.length) nextIdx = lastDone + 1;
    items.forEach(function (li, i) {
      var n = String(parseInt(li.getAttribute('data-l'), 10));
      var isDone = !!done[n];
      var a = li.querySelector('a.tx');
      var st = li.querySelector('.st');
      li.classList.remove('lk', 'nxt');
      if (isDone) { if (st) st.textContent = '\u2713'; return; }
      if (i === nextIdx) {
        li.classList.add('nxt');
        if (st) st.textContent = '\u25B6';
        if (a && a.getAttribute('data-href')) { a.setAttribute('href', a.getAttribute('data-href')); a.removeAttribute('data-href'); }
      } else if (i > nextIdx) {
        li.classList.add('lk');
        if (a && a.getAttribute('href')) { a.setAttribute('data-href', a.getAttribute('href')); a.removeAttribute('href'); }
        if (st) st.textContent = '\uD83D\uDD12';
      }
    });
  }

  document.addEventListener('click', function (ev) {
    var a = ev.target.closest('.llist li.lk a');
    if (!a) return;
    ev.preventDefault();
    var li = a.closest('li');
    var msg = li.querySelector('.lkmsg');
    if (!msg) {
      msg = document.createElement('span');
      msg.className = 'lkmsg';
      msg.textContent = 'خلّص الدرس اللي قبله الأول';
      li.appendChild(msg);
      setTimeout(function () { if (msg.parentNode) msg.parentNode.removeChild(msg); }, 2600);
    }
  });

  /* ---------- صفحة الكورس ---------- */
  var lessonMain = document.getElementById('lessonMain');
  if (lessonMain && window.BH) {
    BH.progress.list(lessonMain.dataset.course).then(function (list) {
      applyUnlock(list, parseInt(lessonMain.dataset.total || '0', 10) || 0);
    });
  }

  var courseMain = document.getElementById('courseMain');
  if (courseMain && window.BH) {
    var cid = courseMain.dataset.course;
    BH.progress.list(cid).then(function (list) {
      var total = parseInt(courseMain.dataset.total || '0', 10) || ((window.BH_COURSE_LESSONS || {})[cid] || 1);
      var pct = Math.round(list.length / total * 100);
      var bar = document.getElementById('courseBar');
      if (bar) bar.style.width = pct + '%';
      var txt = document.getElementById('coursePct');
      if (txt) txt.textContent = arN(pct) + '%';
      var rv = document.getElementById('ringVal');
      if (rv) rv.textContent = arN(pct) + '%';
      var done = document.getElementById('courseDone');
      if (done) done.textContent = list.length + ' من ' + total + ' درس';
      list.forEach(function (n) {
        var li = document.querySelector('.llist li[data-l="' + n + '"]');
        if (li) { li.classList.add('dn'); var st = li.querySelector('.st'); if (st) st.textContent = '✓'; }
      });
      var nextLink = document.getElementById('continueBtn');
      if (nextLink) {
        var rows = ((window.BH_LESSON_INDEX || {})[cid]) || [];
        var doneMap = {};
        list.forEach(function (n) { doneMap[String(parseInt(n, 10))] = 1; });
        var nx = null;
        for (var i = 0; i < rows.length; i++) { if (!doneMap[String(rows[i][0])]) { nx = rows[i]; break; } }
        if (nx) {
          nextLink.setAttribute('href', nx[3]);
          nextLink.textContent = list.length ? 'كمّل من الدرس ' + arN(nx[1]) : 'ابدأ الدرس الأول';
        } else {
          nextLink.setAttribute('href', rows.length ? rows[rows.length - 1][3] : '/courses.html');
          nextLink.textContent = 'خلصت الكورس كله ✓';
        }
      }
      applyUnlock(list, total);
    });
  }

  /* ---------- المكتبة ---------- */
  var libRoot = document.getElementById('libraryRoot') || document.getElementById('libSec');
  if (libRoot) {
    var pick = document.getElementById('pick');
    var sec = document.getElementById('libSec') || document.getElementById('sec-html');
    var lq = document.getElementById('lq');
    var lempty = document.getElementById('lempty');
    var libCount = document.getElementById('libCount');
    var libCards = [].slice.call(sec.querySelectorAll('.codecard'));
    var libHeads = [].slice.call(sec.querySelectorAll('.libcat'));
    var libCat = 'all';

    function libFilter() {
      var term = (lq.value || '').trim().toLowerCase();
      var shown = 0;
      var perCat = {};
      libCards.forEach(function (c) {
        var okCat = (libCat === 'all' || c.dataset.cat === libCat);
        var okQ = !term || (c.dataset.s || '').indexOf(term) > -1;
        var ok = okCat && okQ;
        c.style.display = ok ? '' : 'none';
        if (ok) { shown++; perCat[c.dataset.cat] = (perCat[c.dataset.cat] || 0) + 1; }
      });
      libHeads.forEach(function (h) {
        h.style.display = (libCat === 'all' && !term) ? '' : ((perCat[h.dataset.cat] || 0) ? '' : 'none');
      });
      if (libCount) libCount.textContent = arN(shown) + ' عنصر';
      if (lempty) lempty.style.display = shown ? 'none' : 'block';
    }

    function libShow() {
      if (pick) pick.style.display = 'none';
      sec.classList.add('show');
      document.querySelectorAll('.langcard').forEach(function (c) {
        c.classList.toggle('on', c.dataset.lang === 'html');
      });
      window.scrollTo({ top: 0, behavior: 'auto' });
      libFilter();
    }
    function libBack() {
      if (pick) pick.style.display = '';
      sec.classList.remove('show');
      document.querySelectorAll('.langcard').forEach(function (c) { c.classList.remove('on'); });
      libCat = 'all';
      document.querySelectorAll('#libCats .chip').forEach(function (x) { x.classList.toggle('on', x.dataset.cat === 'all'); });
    }

    document.querySelectorAll('.langcard[data-lang]').forEach(function (c) {
      c.addEventListener('click', libShow);
    });
    var backBtn = document.getElementById('libBack');
    if (backBtn) backBtn.addEventListener('click', libBack);
    if (lq) lq.addEventListener('input', libFilter);
    document.querySelectorAll('#libCats .chip').forEach(function (ch) {
      ch.addEventListener('click', function () {
        document.querySelectorAll('#libCats .chip').forEach(function (x) { x.classList.remove('on'); });
        ch.classList.add('on');
        libCat = ch.dataset.cat;
        libFilter();
      });
    });
    if ((location.hash || '') === '#html') libShow();
  }

  /* ---------- أعمالي ---------- */
  var wgrid = document.getElementById('grid');
  if (wgrid && document.getElementById('q')) {
    var wq = document.getElementById('q');
    var cards = [].slice.call(wgrid.querySelectorAll('.wcard'));
    var cat = 'all';
    var wempty = document.getElementById('empty');
    function render() {
      var term = (wq.value || '').trim().toLowerCase();
      var n = 0;
      cards.forEach(function (c) {
        var okCat = (cat === 'all' || c.dataset.cat === cat);
        var okQ = !term || c.innerText.toLowerCase().indexOf(term) > -1;
        var ok = okCat && okQ;
        c.style.display = ok ? '' : 'none';
        if (ok) n++;
      });
      if (wempty) wempty.style.display = n ? 'none' : 'block';
    }
    document.querySelectorAll('.chip[data-cat]').forEach(function (ch) {
      ch.addEventListener('click', function () {
        document.querySelectorAll('.chip[data-cat]').forEach(function (x) { x.classList.remove('on'); });
        ch.classList.add('on');
        cat = ch.dataset.cat;
        render();
      });
    });
    wq.addEventListener('input', render);
  }

  /* ---------- تسجيل الدخول وإنشاء حساب ---------- */
  var loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = document.getElementById('formMsg');
      var btn = loginForm.querySelector('button[type=submit]');
      btn.disabled = true;
      BH.signIn(loginForm.email.value, loginForm.password.value).then(function () {
        location.href = '/account.html';
      }).catch(function (err) {
        msg.className = 'formmsg bad';
        msg.textContent = err.message || 'حصل خطأ، جرّب تاني.';
        btn.disabled = false;
      });
    });
  }

  var regForm = document.getElementById('registerForm');
  if (regForm) {
    regForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = document.getElementById('formMsg');
      var btn = regForm.querySelector('button[type=submit]');
      if (regForm.password.value.length < 6) {
        msg.className = 'formmsg bad';
        msg.textContent = 'كلمة السر لازم تكون ٦ حروف على الأقل.';
        return;
      }
      btn.disabled = true;
      BH.signUp(regForm.email.value, regForm.password.value, regForm.fullname.value).then(function (u) {
        if (u && u.pending) {
          msg.className = 'formmsg good';
          msg.textContent = 'بعتنا لك لينك تأكيد على بريدك. افتحه وبعدين سجّل الدخول.';
          btn.disabled = false;
          return;
        }
        location.href = '/account.html';
      }).catch(function (err) {
        msg.className = 'formmsg bad';
        msg.textContent = err.message || 'حصل خطأ، جرّب تاني.';
        btn.disabled = false;
      });
    });
  }

  /* ---------- مساعد CSS للتصحيح الآلي (c.get / c.has / c.rules) ---------- */
  function bhDecls(t) {
    var o = {};
    t.split(';').forEach(function (d) {
      var i = d.indexOf(':');
      if (i < 0) return;
      var k = d.slice(0, i).trim().toLowerCase();
      var v = d.slice(i + 1).replace(/!important/g, '').trim().replace(/\s+/g, ' ');
      if (k) o[k] = v.toLowerCase();
    });
    return o;
  }
  function bhParse(text, media, out) {
    var sel = '';
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (ch === '{') {
        var inner = '', d = 1, j = i + 1;
        for (; j < text.length && d > 0; j++) {
          if (text[j] === '{') d++;
          else if (text[j] === '}') d--;
          if (d > 0) inner += text[j];
        }
        var s = sel.trim();
        if (s.indexOf('@media') === 0) bhParse(inner, s.replace(/@media\s*/, '').trim(), out);
        else if (s.charAt(0) !== '@') out.push({ media: media || null, sel: s.replace(/\s+/g, ' '), decls: bhDecls(inner) });
        sel = '';
        i = j - 1;
      } else if (ch === '}') sel = '';
      else sel += ch;
    }
    return out;
  }
  function BH_CSS(code) {
    var rules = [], re = /<style[^>]*>([\s\S]*?)<\/style>/gi, m;
    while ((m = re.exec(code))) bhParse(m[1].replace(/\/\*[\s\S]*?\*\//g, ''), null, rules);
    function norm(v) { return (v || '').replace(/\s+/g, ' ').trim().toLowerCase(); }
    return {
      rules: rules,
      has: function (sel) {
        sel = norm(sel);
        return rules.some(function (r) { return norm(r.sel) === sel; });
      },
      get: function (sel, prop, media) {
        sel = norm(sel); prop = (prop || '').toLowerCase();
        var found = null;
        rules.forEach(function (r) {
          if (norm(r.sel) !== sel) return;
          if (media === null && r.media) return;
          if (typeof media === 'string' && norm(r.media || '').indexOf(norm(media)) < 0) return;
          if (r.decls[prop] !== undefined) found = r.decls[prop];
        });
        return found;
      }
    };
  }

  /* ---------- تمرين الدرس (محرر + معاينة + تصحيح آلي) ---------- */
  var exBox = document.getElementById('lessonEx');
  if (exBox && window.BH && window.BH_EX) {
    var exTests = window.BH_EX;
    var exCode = document.getElementById('exCode');
    var exPrev = document.getElementById('exPrev');
    var exOut = document.getElementById('exTests');
    var exStarter = exCode.value;
    var exSolved = false;

    var BH_REACT_LIBS =
      '<script src="https://unpkg.com/react@18.3.1/umd/react.production.min.js"><\/script>' +
      '<script src="https://unpkg.com/react-dom@18.3.1/umd/react-dom.production.min.js"><\/script>' +
      '<script src="https://unpkg.com/@babel/standalone@7.25.6/babel.min.js"><\/script>';

    var BH_REACT_ALIAS = 'const { useState, useEffect, useRef, useMemo, useCallback, useContext, ' +
      'createContext, useReducer, memo, lazy, Suspense, Component, StrictMode, Fragment } = React;\n' +
      'const { createRoot } = ReactDOM;\n';

    function bhReactPreview(code) {
      if (/@testing-library|vitest|jest\./.test(code)) {
        return '<!DOCTYPE html><html lang="ar" dir="rtl"><body style="font:15px system-ui;padding:16px;line-height:1.9">' +
          'التمرين ده اختبار، وبيتشغّل بأمر <code dir="ltr">npm test</code> في مشروع React — مش في المعاينة.</body></html>';
      }
      var cleaned = code
        .replace(/^\s*import\s[^\n]*\n/gm, '')
        .replace(/^\s*export\s+default\s+/gm, '')
        .replace(/^\s*export\s+/gm, '');
      var libs = BH_REACT_LIBS;
      var alias = BH_REACT_ALIAS;
      if (/react-router/.test(cleaned)) {
        libs += '<script src="https://unpkg.com/react-router-dom@6.26.2/dist/umd/react-router-dom.development.js"><\/script>';
        alias += 'const { BrowserRouter, Routes, Route, Link, NavLink, useNavigate, useParams, ' +
          'useSearchParams, useLocation, Navigate, Outlet } = ReactRouterDOM;\n';
      }
      if (/<head[^>]*>/i.test(cleaned)) {
        cleaned = cleaned.replace(/<head([^>]*)>/i, '<head$1>' + libs);
      } else {
        cleaned = libs + cleaned;
      }
      cleaned = cleaned.replace(/type="text\/babel"/gi, 'type="text/babel" data-presets="react"');
      cleaned = cleaned.replace(/(<script[^>]*data-presets="react"[^>]*>)/i, '$1\n' + alias);
      return cleaned;
    }

    function exRun() {
      exPrev.srcdoc = (exBox.dataset.course === 'react') ? bhReactPreview(exCode.value) : exCode.value;
    }

    var exFailed = [];
    var exHintLevel = 0;
    var exHintBox = null;

    /* تلميح تدريجي: بيقول الشرط اللي مش متحقق وإيه اللي تركّز عليه — من غير ما يدّي الحل */
    function exHintText() {
      if (!exFailed.length) {
        return 'اضغط «تحقق من الحل» الأول، عشان أعرف أنهي شرط لسه مش متحقق وأقدر أساعدك بدقة.';
      }
      var first = exFailed[0].t;
      if (exHintLevel === 1) {
        return 'الشرط اللي لسه ناقص: «' + first + '». بص في كودك وحدد بنفسك إيه الجزء المسؤول عن الشرط ده — موجود ولا لسه؟';
      }
      if (exHintLevel === 2) {
        return 'خليك في الشرط ده لوحده: «' + first + '». بسّط الكود وشيل أي حاجة زيادة، واضغط «شغّل الكود» وشوف المعاينة قبل ما تتحقق تاني.';
      }
      return 'لو لسه واقف: ارجع للجزء اللي بيشرح «' + first + '» في الدرس فوق، وابص على المثال اللي بيغطيه، وطبّق نفس الفكرة على كودك. الحل الكامل مش هجيبه لك — التوصّل بنفسك هو التعلّم.';
    }

    function exCheck() {
      var code = exCode.value;
      var doc = new DOMParser().parseFromString(code, 'text/html');
      var allPass = true;
      exFailed = [];
      var rows = exTests.map(function (t) {
        var pass = false;
        try { pass = !!new Function('doc', 'code', 'c', t.js)(doc, code, BH_CSS(code)); } catch (e) { pass = false; }
        if (!pass) { allPass = false; exFailed.push(t); }
        return '<div class="chrow ' + (pass ? 'ok' : 'bad') + '"><span>' + (pass ? '✓' : '✕') + '</span>' + t.t + '</div>';
      }).join('');
      var passed = exTests.length - exFailed.length;
      var label = '<div class="exscore">الاختبارات اللي عدّت: <b>' + passed + ' من ' + exTests.length + '</b></div>';
      exOut.innerHTML = label + rows + (allPass
        ? '<div class="chwin">تمام، الحل صح ✓' + (exSolved ? '' : ' التمرين اتحفظ') + '</div>'
        : '<div class="chfail">لسه فيه شروط مش متحققة (علّمهم ✕). صلّح واحد واحد، ولو محتاج مساعدة اضغط «تلميح».</div>');
      if (exHintBox) { exHintBox.hidden = true; exHintLevel = 0; }
      window.BH_EX_OK = allPass;
      if (allPass && !exSolved) {
        exSolved = true;
        BH.progress.mark('exercises-' + (exBox.dataset.course || 'html'), String(exBox.dataset.lesson));
        BH.activity.bump('quiz');
      }
      exRun();
    }

    exHintBox = document.getElementById('exHintBox');
    var exHintBtn = document.getElementById('exHint');
    if (exHintBtn) exHintBtn.addEventListener('click', function () {
      exHintLevel = Math.min(exHintLevel + 1, 3);
      if (!exHintBox) return;
      exHintBox.hidden = false;
      exHintBox.innerHTML = '<b>تلميح ' + exHintLevel + ':</b> ' + exHintText();
    });

    document.getElementById('exRun').addEventListener('click', exRun);
    document.getElementById('exCheck').addEventListener('click', exCheck);
    document.getElementById('exReset').addEventListener('click', function () {
      exCode.value = exStarter; exOut.innerHTML = ''; exRun();
    });
    BH.progress.list('exercises-' + (exBox.dataset.course || 'html')).then(function (list) {
      if ((list || []).indexOf(String(exBox.dataset.lesson)) > -1) {
        exSolved = true;
        window.BH_EX_OK = true;
        exOut.innerHTML = '<div class="chwin">حلّيت التمرين ده قبل كده ✓</div>';
      }
    });
    exRun();
  }

  /* ---------- صندوق حر جوه الدرس (بيتحفظ على جهاز الطالب) ---------- */
  var sbBox = document.getElementById('lessonSandbox');
  if (sbBox) {
    var sbCode = document.getElementById('sbCode');
    var sbPrev = document.getElementById('sbPrev');
    var sbKey = 'bh-sandbox-' + sbBox.dataset.course + '-' + sbBox.dataset.lesson;
    var sbFirst = sbCode.value;
    try { var sbSaved = localStorage.getItem(sbKey); if (sbSaved) sbCode.value = sbSaved; } catch (e) {}
    function sbRun() { sbPrev.srcdoc = sbCode.value; }
    function sbSave() { try { localStorage.setItem(sbKey, sbCode.value); } catch (e) {} }
    document.getElementById('sbRun').addEventListener('click', function () { sbSave(); sbRun(); });
    document.getElementById('sbReset').addEventListener('click', function () { sbCode.value = sbFirst; sbSave(); sbRun(); });
    var sbTimer;
    sbCode.addEventListener('input', function () {
      clearTimeout(sbTimer);
      sbTimer = setTimeout(function () { sbSave(); sbRun(); }, 700);
    });
    sbRun();
  }

  /* ---------- التحديات ---------- */
  var chList = document.getElementById('chList');
  if (chList && window.BH_CHALLENGES && window.BH) {
    var CHS = window.BH_CHALLENGES.challenges;
    var solvedIds = {};
    var cur = null;
    var $ = function (id) { return document.getElementById(id); };

    function byId(id) { for (var i = 0; i < CHS.length; i++) if (CHS[i].id === id) return CHS[i]; return null; }
    function ptsOf() {
      var t = 0;
      CHS.forEach(function (c) { if (solvedIds[c.id]) t += c.points; });
      return t;
    }
    function paintStats() {
      var n = Object.keys(solvedIds).length;
      if ($('chSolved')) $('chSolved').textContent = arN(n);
      if ($('chPoints')) $('chPoints').textContent = arN(ptsOf());
      document.querySelectorAll('.chcard').forEach(function (b) {
        var d = b.querySelector('.chdone');
        if (d) d.style.display = solvedIds[b.dataset.id] ? 'inline' : 'none';
        b.classList.toggle('solved', !!solvedIds[b.dataset.id]);
      });
    }

    function open(id) {
      var c = byId(id);
      if (!c) return;
      cur = c;
      $('chList').style.display = 'none';
      $('chWork').style.display = 'block';
      $('chTitle').textContent = c.title;
      $('chBrief').textContent = c.brief;
      $('chHint').textContent = 'تلميح: ' + c.hint;
      $('chLevel').textContent = c.level + ' · ' + c.tech;
      $('chPts').textContent = arN(c.points);
      $('chCode').value = c.starter;
      $('chTests').innerHTML = '';
      $('chPrev').srcdoc = c.starter;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function run() {
      var code = $('chCode').value;
      $('chPrev').srcdoc = code;
    }

    function check() {
      var code = $('chCode').value;
      var doc = new DOMParser().parseFromString(code, 'text/html');
      var out = [];
      var allPass = true;
      cur.tests.forEach(function (t) {
        var pass = false;
        try { pass = !!new Function('doc', 'code', t.js)(doc, code); } catch (e) { pass = false; }
        if (!pass) allPass = false;
        out.push({ t: t.t, pass: pass });
      });
      $('chTests').innerHTML = out.map(function (r) {
        return '<div class="chrow ' + (r.pass ? 'ok' : 'bad') + '"><span>' + (r.pass ? '✓' : '✕') + '</span>' + r.t + '</div>';
      }).join('') + (allPass
        ? '<div class="chwin">عدّيت التحدي ✓' + (solvedIds[cur.id] ? '' : ' خدت ' + cur.points + ' نقطة') + '</div>'
        : '<div class="chfail">لسه فيه اختبار مش ناجح. صلّح الكود وجرّب تاني.</div>');
      if (allPass && !solvedIds[cur.id]) {
        solvedIds[cur.id] = true;
        BH.progress.mark('challenges', cur.id);
        BH.activity.bump('quiz');
        paintStats();
      }
      run();
    }

    document.querySelectorAll('.chcard').forEach(function (b) {
      b.addEventListener('click', function () { open(b.dataset.id); });
    });
    $('chBack').addEventListener('click', function () {
      $('chWork').style.display = 'none';
      $('chList').style.display = 'block';
      cur = null;
    });
    $('chRun').addEventListener('click', run);
    $('chCheck').addEventListener('click', check);
    $('chReset').addEventListener('click', function () { if (cur) { $('chCode').value = cur.starter; run(); $('chTests').innerHTML = ''; } });

    BH.progress.list('challenges').then(function (list) {
      (list || []).forEach(function (id) { solvedIds[id] = true; });
      paintStats();
    });
  }

  /* ---------- المساعد (بوت الدرس + بوت الكود) ---------- */
  function botsBase() {
    return (window.BH_CONFIG && window.BH_CONFIG.botsBase) || '';
  }
  function showAnswer(el, text, bad) {
    el.style.display = 'block';
    el.className = 'askans' + (bad ? ' bad' : '');
    el.textContent = '';
    var lines = String(text).replace(/```/g, '').replace(/`/g, '').split('\n');
    lines.forEach(function (ln) {
      var d = document.createElement('div');
      var hasAr = /[\u0600-\u06FF]/.test(ln);
      var looksCode = /^\s*[<{]/.test(ln) || /<\/[a-z]/i.test(ln) || (/[A-Za-z]/.test(ln) && !hasAr);
      if (ln.trim() && looksCode) {
        d.dir = 'ltr';
        d.style.textAlign = 'left';
        d.style.fontFamily = 'Mono,monospace';
        d.style.fontSize = '13px';
        d.style.lineHeight = '1.9';
      }
      d.textContent = ln || ' ';
      el.appendChild(d);
    });
  }
  function askBot(path, payload, outEl, btn, btnLabel) {
    var base = botsBase();
    if (!base) { showAnswer(outEl, 'المساعد لسه مش متاح.', true); return; }
    btn.disabled = true; btn.textContent = 'بيفكر…';
    fetch(base + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (r) {
      return r.json().then(function (d) { return { ok: r.ok, d: d }; });
    }).then(function (res) {
      if (!res.ok) throw new Error((res.d && res.d.message) || 'error');
      showAnswer(outEl, res.d.answer || 'مش قادر أجاوب دلوقتي.', false);
    }).catch(function (e) {
      showAnswer(outEl, (e && e.message && e.message !== 'error') ? e.message : 'حصلت مشكلة، جرّب تاني.', true);
    }).then(function () {
      btn.disabled = false; btn.textContent = btnLabel;
    });
  }

  var askBox = document.getElementById('askLesson');
  if (askBox) {
    var askQ = document.getElementById('askQ');
    var askA = document.getElementById('askA');
    var askBtn = document.getElementById('askBtn');
    var send = function () {
      var q = (askQ.value || '').trim();
      if (q.length < 3) { askQ.focus(); return; }
      askBot('/ask/lesson', { question: q, lesson: askBox.dataset.lesson, course: askBox.dataset.course }, askA, askBtn, 'اسأل');
    };
    askBtn.addEventListener('click', send);
    askQ.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); send(); } });
  }

  var codeForm = document.getElementById('codeForm');
  if (codeForm) {
    var codeIn = document.getElementById('codeIn');
    var codeQ = document.getElementById('codeQ');
    var codeA = document.getElementById('codeA');
    var codeBtn = document.getElementById('codeBtn');
    var codeMsg = document.getElementById('codeMsg');
    codeForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var code = (codeIn.value || '').trim();
      if (code.length < 3) {
        codeMsg.className = 'formmsg bad';
        codeMsg.textContent = 'الصق الكود الأول.';
        return;
      }
      codeMsg.className = 'formmsg';
      codeMsg.textContent = '';
      codeA.style.display = 'none';
      askBot('/ask/code', { code: code, question: (codeQ.value || '').trim() || 'إيه الغلط في الكود ده؟' }, codeA, codeBtn, 'اسأل عن الكود');
    });
  }

  /* ---------- النشرة ---------- */
  var nlForm = document.getElementById('nlForm');
  if (nlForm) {
    nlForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = document.getElementById('nlMsg');
      var email = (nlForm.querySelector('input[name=email]').value || '').trim();
      var name = (nlForm.querySelector('input[name=name]').value || '').trim();
      var endpoint = (window.BH_CONFIG && window.BH_CONFIG.newsletterEndpoint) || '';
      msg.className = 'formmsg';
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
        msg.className = 'formmsg bad';
        msg.textContent = 'اكتب بريد إلكتروني صحيح.';
        return;
      }
      if (!endpoint) {
        msg.className = 'formmsg note';
        msg.innerHTML = 'التسجيل في النشرة لسه بيتجهّز. مش هيتسجل حاجة لحد ما نفتح التسجيل، وتقدر تبدأ من <a href="/courses/html.html" style="color:inherit;text-decoration:underline">كورس HTML</a> دلوقتي.';
        return;
      }
      var btn = document.getElementById('nlBtn');
      if (btn) { btn.disabled = true; btn.textContent = 'بنبعت…'; }
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email, name: name, source: 'platform' })
      }).then(function (r) {
        if (!r.ok) throw new Error('bad');
        msg.className = 'formmsg good';
        msg.textContent = 'وصلنا بريدك. بص في صندوق الوارد على رسالة التأكيد.';
        nlForm.reset();
      }).catch(function () {
        msg.className = 'formmsg bad';
        msg.textContent = 'حصلت مشكلة، جرّب تاني بعد شوية.';
      }).then(function () {
        if (btn) { btn.disabled = false; btn.textContent = 'اشترك في النشرة'; }
      });
    });
  }

  /* ---------- إحصائيات الأسبوع ---------- */
  function wkScore(d) { return (d.lesson || 0) + (d.quiz || 0) + (d.day || 0) + (d.project || 0); }
  function wkTile(n, label) {
    return '<div class="wknum"><b>' + n + '</b><span>' + label + '</span></div>';
  }
  function renderStats() {
    var bars = document.getElementById('wkBars');
    var nums = document.getElementById('wkNums');
    if (!bars || !nums || !BH.activity) return;
    var wk = BH.activity.week();
    var max = 1, sum = { lesson: 0, quiz: 0, day: 0, project: 0 };
    wk.forEach(function (d) {
      var t = wkScore(d.d);
      if (t > max) max = t;
      ['lesson', 'quiz', 'day', 'project'].forEach(function (k) { sum[k] += (d.d[k] || 0); });
    });
    var today = wk[wk.length - 1].date;
    bars.innerHTML = wk.map(function (d) {
      var t = wkScore(d.d);
      var h = t ? Math.max(10, Math.round(t / max * 100)) : 3;
      return '<div class="wkcol' + (d.date === today ? ' today' : '') + '">' +
        '<div class="wkbar' + (t ? '' : ' zero') + '" style="height:' + h + '%">' + (t ? '<span>' + t + '</span>' : '') + '</div>' +
        '<div class="wklbl">' + d.label + '</div></div>';
    }).join('');
    nums.innerHTML = wkTile(sum.lesson, 'درس خلصته') + wkTile(sum.quiz, 'سؤال حلّته') +
      wkTile(sum.day, 'يوم في المسار') + wkTile(sum.project, 'مشروع حفظته') +
      wkTile(BH.activity.streak(), 'يوم متواصل');
  }

  /* ---------- صفحة الحساب ---------- */
  var accRoot = document.getElementById('accountRoot');
  if (accRoot && window.BH) {
    BH.ready(function (u) {
      if (!u) { location.href = '/login.html'; return; }
      document.getElementById('accName').textContent = BH.displayName();
      document.getElementById('accEmail').textContent = u.email || '';
      document.getElementById('accMode').textContent = (BH.mode === 'supabase' ? 'متصل بـ Supabase' : 'وضع معاينة محلي');
      BH.progress.list('html').then(function (list) {
        var accTotal = (window.BH_COURSE_LESSONS || {}).html || 1;
        var pct = Math.round(list.length / accTotal * 100);
        document.getElementById('accBar').style.width = pct + '%';
        document.getElementById('accPct').textContent = arN(pct) + '%';
        document.getElementById('accCount').textContent = list.length + ' من ' + accTotal + ' درس';
      });
      BH.progress.list('challenges').then(function (cl) {
        var el = document.getElementById('accCh');
        if (!el) return;
        var tot = parseInt(el.dataset.total || '0', 10);
        var n = (cl || []).length;
        el.textContent = 'التحديات المحلولة: ' + arN(n) + (tot ? ' من ' + arN(tot) : '');
      });
      var certs = BH.cert.mine();
      var box = document.getElementById('accCerts');
      if (certs.length) {
        box.innerHTML = certs.map(function (c) {
          return '<div class="accrow"><span>شهادة إتمام — كورس ' + c.course.toUpperCase() + '</span>' +
            '<a class="btn ghost" href="/certificate.html?course=' + c.course + '">اعرضها</a></div>';
        }).join('');
      } else {
        box.innerHTML = '<div class="accrow"><span>مفيش شهادات لحد الآن. خلّص الكورس والاختبار النهائي.</span></div>';
      }
      renderStats();
      var syncEl = document.getElementById('accSync');
      if (syncEl) {
        syncEl.textContent = (BH.mode === 'supabase')
          ? 'تقدمك وشهاداتك متزامنين على كل الأجهزة اللي بتدخل منها.'
          : 'تقدمك وشهاداتك محفوظين على الجهاز ده.';
      }
      var lb = document.getElementById('lbList');
      if (lb) {
        BH.leaderboard(20).then(function (rows) {
          if (!rows || !rows.length) {
            lb.innerHTML = '<div class="accrow"><span>الترتيب هيظهر أول ما طلبة يبدأوا يخلّصوا دروس.</span></div>';
            return;
          }
          lb.innerHTML = rows.map(function (r, i) {
            var me = u && r.user_id === u.id;
            return '<div class="accrow"' + (me ? ' style="border-color:var(--gold-l)"' : '') + '><span>' +
              (i + 1) + '. ' + (r.full_name || 'طالب') + (me ? ' (انت)' : '') + '</span>' +
              '<span class="ltr">' + r.lessons + ' درس</span></div>';
          }).join('');
        });
      }
    });
    var out = document.getElementById('signOut');
    if (out) out.addEventListener('click', function () {
      BH.signOut().then(function () { location.href = '/'; });
    });
  }

  /* ---------- الشهادة ---------- */
  var certRoot = document.getElementById('certRoot');
  if (certRoot && window.BH) {
    var params = new URLSearchParams(location.search);
    var cc = params.get('course') || 'html';
    BH.ready(function (u) {
      var name = params.get('name') || (u ? BH.displayName() : '');
      if (BH.mode === 'supabase' && !u) {
        var lg = document.getElementById('certGate');
        lg.style.display = 'block';
        lg.innerHTML = '<h2 style="font-size:20px">الشهادة محتاجة حساب</h2>' +
          '<p class="small" style="margin:8px 0 14px">سجّل دخولك الأول عشان الشهادة تطلع باسمك وتتحقق منها من أي جهاز.</p>' +
          '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
          '<a class="btn gold" href="/login.html">تسجيل الدخول</a>' +
          '<a class="btn ghost" href="/register.html">إنشاء حساب</a></div>';
        document.getElementById('certBody').style.display = 'none';
        return;
      }
      if (!name) {
        document.getElementById('certGate').style.display = 'block';
        document.getElementById('certBody').style.display = 'none';
        return;
      }
      BH.progress.list(cc).then(function (done) {
        var doneSet = {};
        (done || []).forEach(function (x) { doneSet[String(x)] = 1; });
        var need = (window.BH_COURSE_LESSONS || {})[cc] || 0;
        var missing = 0;
        for (var i = 1; i <= need; i++) { if (!doneSet[String(i)]) missing++; }
        var examInfo = null;
        try { examInfo = JSON.parse(localStorage.getItem('bh-exam-' + cc) || 'null'); } catch (err) { examInfo = null; }
        var examPassed = !!examInfo && examInfo.total > 0 && (examInfo.right / examInfo.total) >= 0.7;
        var AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو',
    'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var arDate = function (iso) {
    var d = new Date((iso || '') + 'T00:00:00');
    if (isNaN(d.getTime())) return iso || '';
    return arNum(d.getDate()) + ' ' + AR_MONTHS[d.getMonth()] + ' ' + arNum(d.getFullYear());
  };
  var arNum = function (n) { return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); };
        if (!examPassed) {
          var gEl = document.getElementById('certGate');
          gEl.style.display = 'block';
          gEl.innerHTML = '<h2 style="font-size:20px">الشهادة بتتفتح بالاختبار النهائي</h2>' +
            '<p class="small" style="margin:8px 0 6px">خلّص دروس الكورس، وبعدها عدّي الاختبار النهائي (٢٥ سؤال، والنجاح ٧٠٪). الشهادة بتطلع من نتيجة الاختبار مش من فتح الدروس.</p>' +
            '<p class="small" style="margin:0 0 14px;color:var(--muted)">فاضل لك ' + arNum(missing) + ' درس من ' + arNum(need) + '، والاختبار لسه مش متعدّي.</p>' +
            '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
            '<a class="btn gold" href="/courses/' + cc + '.html">كمّل الدروس</a>' +
            '<a class="btn ghost" href="' + (cc === 'html' ? '/exam.html' : '/exam/' + cc + '.html') + '">الاختبار النهائي</a></div>';
          document.getElementById('certBody').style.display = 'none';
          return;
        }
      document.getElementById('certGate').style.display = 'none';
      document.getElementById('certBody').style.display = 'block';
      BH.cert.issue(cc, name).then(function (cert) {
        var setTxt = function (id, v) { var el = document.getElementById(id); if (el) el.textContent = v; };
        var courseName = (window.BH_COURSE_NAMES || {})[cc] || ('كورس ' + cert.course.toUpperCase());
        var examInfo = null;
        try { examInfo = JSON.parse(localStorage.getItem('bh-exam-' + cc) || 'null'); } catch (err) { examInfo = null; }
        var examN = (examInfo && examInfo.total) ? examInfo.total : 0;
        var dateStr = arDate(cert.issued_at);
        setTxt('certName', cert.full_name);
        setTxt('certCourseInline', courseName);
        setTxt('certCourse', courseName);
        setTxt('certHours', arNum(need) + ' درسًا · ' + (examN ? arNum(examN) + ' سؤالًا في الاختبار النهائي' : 'اختبار نهائي'));
        setTxt('certNo', cert.cert_no);
        setTxt('certDate', dateStr);
        setTxt('certMetaCourse', courseName + ' · ' + arNum(need) + ' درسًا');
        var en = document.getElementById('certNameEn');
        if (en) en.textContent = /^[\x00-\x7F\s.'-]+$/.test(cert.full_name) ? cert.full_name : '';
        var vurl = location.origin + '/verify.html?no=' + cert.cert_no;
        var vEl = document.getElementById('certVerifyLine');
        if (vEl) {
          vEl.innerHTML = 'للتحقق من صحة الشهادة: <b>' + location.host + '/verify.html</b> برقم الشهادة <b>' +
            cert.cert_no + '</b>. الشهادة صادرة من المنصة نفسها ومربوطة بسجل التحقق.';
        }
        var qr = document.getElementById('certQr');
        if (qr && window.qrcode) {
          try {
            var q = qrcode(0, 'H');
            q.addData(vurl);
            q.make();
            qr.src = q.createDataURL(6, 2);
          } catch (err) { /* QR اختياري */ }
        }
        var oldLink = document.getElementById('certLink');
        if (oldLink) oldLink.href = '/verify.html?no=' + cert.cert_no;
        var msg = 'خلصت كورس ' + cert.course.toUpperCase() + ' على منصة بيشوي حسني فور بروجرامينج. شهادة الإتمام: ' + vurl;
        var wa = document.getElementById('shareWa');
        if (wa) wa.href = 'https://wa.me/?text=' + encodeURIComponent(msg);
        var li = document.getElementById('shareLi');
        if (li) li.href = 'https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(vurl);
      }).catch(function (err) {
        var gEl = document.getElementById('certGate');
        document.getElementById('certBody').style.display = 'none';
        gEl.style.display = 'block';
        gEl.innerHTML = '<h2 style="font-size:20px">الشهادة بتتفتح بالاختبار النهائي</h2>' +
          '<p class="small" style="margin:8px 0 14px">' + (err.message || 'محتاج تعدّي الاختبار النهائي الأول.') + '</p>' +
          '<a class="btn gold" href="' + (cc === 'html' ? '/exam.html' : '/exam/' + cc + '.html') + '">الاختبار النهائي</a>';
      });
      });
    });
  }

  /* ---------- التحقق ---------- */
  var verifyForm = document.getElementById('verifyForm');
  if (verifyForm && window.BH) {
    var res = document.getElementById('verifyRes');
    var run = function (no) {
      BH.cert.verify(no).then(function (c) {
        if (c) {
          res.className = 'verifyres ok';
          res.innerHTML = '<b>شهادة صحيحة ✓</b><div style="margin-top:8px;font-size:13.5px">' +
            'الاسم: ' + c.full_name + '<br>الكورس: ' + c.course.toUpperCase() +
            '<br>تاريخ الإصدار: ' + arDate(c.issued_at) + '<br>رقم الشهادة: ' + c.cert_no + '</div>';
        } else {
          res.className = 'verifyres no';
          res.innerHTML = '<b>مفيش شهادة بالرقم ده.</b><div style="margin-top:6px;font-size:13px">راجع الرقم زي ما هو مكتوب في الشهادة.</div>';
        }
      });
    };
    verifyForm.addEventListener('submit', function (e) {
      e.preventDefault();
      run(verifyForm.no.value);
    });
    var pno = new URLSearchParams(location.search).get('no');
    if (pno) { verifyForm.no.value = pno; run(pno); }
  }

  /* ---------- الاختبار النهائي (بيتولّد من كويزات الدروس) ---------- */
  var examRoot = document.getElementById('examRoot');
  var examForm = document.getElementById('examForm');
  if (examForm && examRoot && window.BH) {
    var exCourse = examForm.dataset.course || 'html';
    var exWant = parseInt(examRoot.dataset.count || '25', 10);
    var exLessons = parseInt(examRoot.dataset.lessons || '0', 10);
    var exPool = [];
    var examAttempt = null;

    (function buildExam() {
      var box = document.getElementById('examQuestions');
      if (!BH.user || !BH.user()) {
        box.innerHTML = '<p class="small">الاختبار بيتصحح على السيرفر، فمحتاج تسجّل دخولك الأول عشان نطلع الشهادة باسمك.</p>' +
          '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px">' +
          '<a class="btn gold" href="/login.html">تسجيل الدخول</a>' +
          '<a class="btn ghost" href="/register.html">إنشاء حساب</a></div>';
        examForm.style.display = 'none';
        return;
      }
      box.innerHTML = '<p class="small">بنجهّز الاختبار…</p>';
      BH.startExam(exCourse).then(function (res) {
        examAttempt = res.attempt;
        exPool = res.questions || [];
        var html = exPool.map(function (q, qi) {
          var opts = q.o.map(function (o, oi) {
            return '<label class="opt" style="cursor:pointer"><span class="k">' + 'أبجد'[oi] + '</span> ' + qfmt(o) +
              '<input type="radio" name="q' + qi + '" value="' + oi + '" style="margin-inline-start:auto"></label>';
          }).join('');
          return '<div class="quizcard quizq" data-qid="' + q.id + '" style="margin-top:12px"><h4>' +
            (qi + 1) + '. ' + qfmt(q.q) + '</h4>' + opts + '</div>';
        }).join('');
        box.innerHTML = html || '<p class="small">مفيش أسئلة كفاية لسه.</p>';
        examForm.dataset.total = exPool.length;
      }).catch(function (err) {
        var msg = err && err.message ? err.message : 'حصل خطأ، حدّث الصفحة وجرّب تاني.';
        if (/foreign key|JWT|401|AUTH_REQUIRED/i.test(msg)) {
          msg = 'جلستك انتهت. سجّل دخولك تاني وابدأ الاختبار.';
          box.innerHTML = '<p class="small">' + msg + '</p>' +
            '<div style="margin-top:12px"><a class="btn gold" href="/login.html">تسجيل الدخول</a></div>';
          return;
        }
        box.innerHTML = '<p class="small">' + msg + '</p>';
      });
    })();

    examForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!examAttempt) return;
      var cards = [].slice.call(examForm.querySelectorAll('.quizq'));
      if (!cards.length) return;
      var answers = {};
      cards.forEach(function (c) {
        var picked = c.querySelector('input:checked');
        if (picked) answers[c.dataset.qid] = parseInt(picked.value, 10);
      });
      var answered = examForm.querySelectorAll('input[type=radio]:checked').length;
      var box = document.getElementById('examResult');
      box.style.display = 'block';
      box.className = 'formmsg';
      box.textContent = 'بنصحح على السيرفر…';
      BH.submitExam(examAttempt, answers).then(function (r) {
        var total = r.total || cards.length;
        var right = r.score || 0;
        var pct = Math.round(right / total * 100);
        var wrong = {};
        (r.wrong || []).forEach(function (w) { wrong[String(w.id)] = w; });
        cards.forEach(function (c) {
          var w = wrong[String(c.dataset.qid)];
          var pInput = c.querySelector('input:checked');
          var pIdx = pInput ? parseInt(pInput.value, 10) : -1;
          c.querySelectorAll('.opt').forEach(function (o, i) {
            var rightIdx = w ? w.right : (pIdx >= 0 ? pIdx : parseInt(c.dataset.a, 10));
            if (i === rightIdx) o.classList.add('ok');
            else if (w && i === pIdx) o.classList.add('bad');
          });
          if (w) {
            var picked = c.querySelector('input:checked');
            recMistake(exCourse, 0, c, picked ? parseInt(picked.value, 10) : -1);
          }
        });
        if (answered) BH.activity.bump('quiz', answered);
        if (r.passed) {
          box.className = 'formmsg good';
          box.innerHTML = 'نتيجتك ' + arN(right) + ' من ' + arN(total) + ' (' + arN(pct) + '%). نجحت ✓ ' +
            '<a href="/certificate.html?course=' + exCourse + '" style="color:inherit;text-decoration:underline">استلم شهادة الإتمام</a>';
          try {
            localStorage.setItem('bh-exam-' + exCourse, JSON.stringify({
              total: total, right: right, attempt: examAttempt, at: new Date().toISOString()
            }));
          } catch (err) { /* تجاهل */ }
          if (exLessons) BH.progress.mark(exCourse, exLessons);
        } else {
          box.className = 'formmsg bad';
          box.innerHTML = 'نتيجتك ' + arN(right) + ' من ' + arN(total) + ' (' + arN(pct) + '%). محتاج ٧٠٪ على الأقل. راجع الدروس وجرّب تاني.';
        }
        var wrongN = (r.wrong || []).length;
        if (wrongN) {
          var mlink = document.createElement('div');
          mlink.className = 'examhint';
          mlink.style.marginTop = '12px';
          mlink.innerHTML = '<b>' + arN(wrongN) + ' سؤال غلط اتسجلوا في «أخطائي».</b> ' +
            '<a href="/mistakes.html?course=' + exCourse + '" style="color:inherit;text-decoration:underline">راجعهم دلوقتي ←</a>';
          box.appendChild(mlink);
        }
      }).catch(function (err) {
        box.className = 'formmsg bad';
        box.textContent = err.message || 'حصل خطأ في التسليم، جرّب تاني.';
      });
    });
  }

  /* ---------- امتحن نفسك ---------- */
  var qzRoot = document.getElementById('quizRoot');
  if (qzRoot && window.BH) {
    var bank = window.BH_QUIZBANK || {};
    var qzBox = document.getElementById('qzBox');
    var qzInfo = document.getElementById('qzInfo');
    var qzRes = document.getElementById('qzResult');
    var qzPick = [];

    function fillPhases() {
      var lang = document.getElementById('qzLang').value;
      var list = bank[lang] || [];
      var seen = [];
      list.forEach(function (l) { if (l.phase && seen.indexOf(l.phase) === -1) seen.push(l.phase); });
      var sel = document.getElementById('qzPhase');
      sel.innerHTML = '<option value="all">كل المستويات</option>' +
        seen.map(function (ph) { return '<option value="' + ph + '">' + ph + '</option>'; }).join('');
    }
    document.getElementById('qzLang').addEventListener('change', fillPhases);
    fillPhases();

    function shuffle(a) {
      for (var i = a.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = a[i]; a[i] = a[j]; a[j] = t;
      }
      return a;
    }

    document.getElementById('qzStart').addEventListener('click', function () {
      var lang = document.getElementById('qzLang').value;
      var phase = document.getElementById('qzPhase').value;
      var list = bank[lang] || [];
      qzRes.className = 'formmsg';
      qzRes.textContent = '';
      BH.progress.list(lang).then(function (done) {
        var pool = [];
        list.forEach(function (l) {
          if (done.indexOf(l.id) === -1) return;
          if (phase !== 'all' && l.phase !== phase) return;
          l.quiz.forEach(function (q) {
            pool.push({ lesson: l.id, title: l.title, q: q });
          });
        });
        if (!pool.length) {
          qzBox.innerHTML = '';
          qzInfo.textContent = 'مفيش أسئلة لسه. خلّص دروس الأول (أو غيّر المستوى)، وبعدين ارجع امتحن نفسك.';
          return;
        }
        qzPick = shuffle(pool.slice()).slice(0, 10);
        qzInfo.textContent = 'الأسئلة من ' + arN(qzPick.length) + ' سؤال، من دروس خلصتها فعلاً.';
        var html = '<form id="qzForm" data-total="' + qzPick.length + '">';
        qzPick.forEach(function (item, qi) {
          html += '<div class="quizcard quizq" data-a="' + item.q.a + '" style="margin-top:12px"><h4>' +
            (qi + 1) + '. ' + qfmt(item.q.q) + '</h4>';
          item.q.o.forEach(function (o, oi) {
            html += '<label class="opt"><span class="k">' + 'أبجد'[oi] + '</span> ' + qfmt(o) +
              '<input type="radio" name="q' + qi + '" value="' + oi + '"></label>';
          });
          html += '<p class="qwhy"><b>من الدرس:</b> ' + item.title + '</p></div>';
        });
        html += '<div class="lnav" style="margin-top:18px"><span></span><button class="btn gold" type="submit">صحّح</button></div></form>';
        qzBox.innerHTML = html;
        qzBox.querySelector('form').addEventListener('submit', function (e) {
          e.preventDefault();
          var total = qzPick.length, right = 0;
          qzBox.querySelectorAll('.quizq').forEach(function (q) {
            var correct = parseInt(q.dataset.a, 10);
            var picked = q.querySelector('input:checked');
            q.querySelectorAll('.opt').forEach(function (o, i) {
              o.classList.remove('ok', 'bad');
              if (i === correct) o.classList.add('ok');
            });
            if (picked && parseInt(picked.value, 10) === correct) right++;
            else if (picked) picked.closest('.opt').classList.add('bad');
            q.querySelector('.qwhy').classList.add('show');
          });
          var pct = Math.round(right / total * 100);
          var answered = qzBox.querySelectorAll('input[type=radio]:checked').length;
          if (answered) BH.activity.bump('quiz', answered);
          qzRes.className = 'formmsg ' + (pct >= 70 ? 'good' : 'bad');
          qzRes.textContent = 'نتيجتك ' + arN(right) + ' من ' + arN(total) + ' (' + arN(pct) + '%).';
        });
      });
    });
  }

  /* ---------- عرّفني لما ينزل ---------- */
  var nf = document.getElementById('notifyForm');
  if (nf) {
    nf.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = document.getElementById('notifyMsg');
      var btn = document.getElementById('notifyBtn');
      var email = (nf.querySelector('input[name=email]').value || '').trim();
      var course = nf.getAttribute('data-course') || '';
      var cfg = window.BH_CONFIG || {};
      msg.className = 'formmsg';
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
        msg.className = 'formmsg bad';
        msg.textContent = 'اكتب بريد إلكتروني صحيح.';
        return;
      }
      if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) {
        msg.className = 'formmsg note';
        msg.textContent = 'التسجيل لسه بيتجهّز، جرّب تاني بعد شوية.';
        return;
      }
      btn.disabled = true; btn.textContent = 'بنسجّل…';
      fetch(cfg.supabaseUrl.replace(/\/$/, '') + '/rest/v1/bh_notify', {
        method: 'POST',
        headers: {
          'apikey': cfg.supabaseAnonKey,
          'Authorization': 'Bearer ' + cfg.supabaseAnonKey,
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify({ email: email, course: course })
      }).then(function (r) {
        if (r.status === 409) {
          msg.className = 'formmsg good';
          msg.textContent = 'إنت مسجّل بالفعل على الكورس ده — هنبعتلك أول ما ينزل.';
          nf.reset();
          return;
        }
        if (!r.ok) throw new Error('bad');
        msg.className = 'formmsg good';
        msg.textContent = 'تمام، سجّلناك. هتلاقي إيميل مننا أول ما الكورس ينزل.';
        nf.reset();
      }).catch(function () {
        msg.className = 'formmsg bad';
        msg.textContent = 'حصلت مشكلة، جرّب تاني بعد شوية.';
      }).then(function () { btn.disabled = false; btn.textContent = 'عرّفني لما ينزل'; });
    });
  }

  /* ---------- أقسام الدرس: افتح/اقفل الكل ---------- */
  var lsecAll = document.getElementById('lsecAll');
  if (lsecAll) {
    var lsecs = [].slice.call(document.querySelectorAll('details.lsec'));
    var allOpen = function () { return lsecs.length && lsecs.every(function (d) { return d.open; }); };
    var label = function () { lsecAll.textContent = allOpen() ? 'اقفل كل الأقسام' : 'افتح كل الأقسام'; };
    lsecAll.addEventListener('click', function () {
      var open = !allOpen();
      lsecs.forEach(function (d) { d.open = open; });
      label();
    });
    lsecs.forEach(function (d) { d.addEventListener('toggle', label); });
    label();
  }

  /* ---------- تسجيل Service Worker ---------- */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js').catch(function () {});
    });
  }
})();

/* ---------- مسار المبتدئ ---------- */
(function () {
  var root = document.getElementById('roadmapRoot');
  if (!root || !window.BH) return;
  var cards = [].slice.call(root.querySelectorAll('.rmcard'));
  var bar = document.getElementById('rmBar');
  var pctEl = document.getElementById('rmPct');
  var countEl = document.getElementById('rmCount');
  var cert = document.getElementById('rmCert');

  function paint(list) {
    var done = 0;
    cards.forEach(function (c) {
      var d = parseInt(c.dataset.d, 10);
      var isDone = list.indexOf(d) > -1;
      c.classList.toggle('done', isDone);
      c.querySelector('.rmchk').textContent = isDone ? '✓' : '○';
      if (isDone) done++;
    });
    var pct = Math.round(done / 30 * 100);
    if (bar) bar.style.width = pct + '%';
    if (pctEl) pctEl.textContent = arN(pct) + '%';
    if (countEl) countEl.textContent = done + ' من ٣٠ يوم';
    if (cert) cert.style.display = (done >= 30 ? 'flex' : 'none');
  }

  BH.progress.list('roadmap').then(paint);

  cards.forEach(function (c) {
    c.addEventListener('click', function () {
      var d = parseInt(c.dataset.d, 10);
      if (c.classList.contains('done')) {
        BH.progress.unmark('roadmap', d).then(function () { return BH.progress.list('roadmap'); }).then(paint);
      } else {
        BH.progress.mark('roadmap', d).then(function () { return BH.progress.list('roadmap'); }).then(paint);
      }
    });
  });
})();

/* ---------- حفظ مشروع ---------- */
(function () {
  var main = document.getElementById('prjMain');
  if (!main || !window.BH) return;
  var slug = main.dataset.slug;
  var btn = document.getElementById('prjSave');
  function refresh() {
    BH.progress.list('projects').then(function (list) {
      var saved = list.indexOf(slug) > -1;
      if (btn) btn.textContent = saved ? 'محفوظ في حسابك ✓' : 'احفظ المشروع';
    });
  }
  if (btn) btn.addEventListener('click', function () {
    BH.progress.list('projects').then(function (list) {
      if (list.indexOf(slug) > -1) return BH.progress.unmark('projects', slug);
      return BH.progress.mark('projects', slug);
    }).then(refresh);
  });
  refresh();


})();

/* ---------- فيديو الدرس: تحميل الـiframe عند الضغط بس ---------- */
(function () {
  var init = function () {
    var faces = document.querySelectorAll('.player.yt[data-video]');
    [].forEach.call(faces, function (p) {
      var play = function () {
        var id = p.getAttribute('data-video');
        if (!id || p.getAttribute('data-loaded') === '1') return;
        p.setAttribute('data-loaded', '1');
        p.innerHTML = '';
        p.removeAttribute('role');
        p.removeAttribute('tabindex');
        var host = document.createElement('div');
        host.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
        p.appendChild(host);
        bhYouTube(id, host);
      };
      p.addEventListener('click', play);
      p.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(); }
      });
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* ---------- «جرّب الكود»: محرر بيتفتح عند الطلب بس ---------- */
(function () {
  function wrap(lang, code) {
    if (lang === 'css') {
      return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
        '<meta name="viewport" content="width=device-width,initial-scale=1"><style>' + code + '</style></head>' +
        '<body style="font-family:system-ui;padding:14px"><h1>عنوان تجريبي</h1><p>فقرة نصية للتجربة، اكتب هنا أي كلام.</p>' +
        '<ul><li>عنصر أول</li><li>عنصر تاني</li></ul><a href="#">رابط تجريبي</a> <button>زر</button></body></html>';
    }
    if (lang === 'js') {
      return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
        '<meta name="viewport" content="width=device-width,initial-scale=1"></head><body>' +
        '<pre id="out" style="font:13px/1.8 monospace;white-space:pre-wrap;padding:10px;margin:0"></pre>' +
        '<script>var o=document.getElementById("out");var log=function(){o.textContent+=[].slice.call(arguments).join(" ")+"\n"};' +
        'console.log=log;console.error=log;try{' + code + '}catch(e){log("خطأ: "+e.message)}<\/script></body></html>';
    }
    return code;
  }
  function init() {
    var boxes = document.querySelectorAll('.tryit[data-lang]');
    [].forEach.call(boxes, function (box) {
      var btn = box.querySelector('.trybtn');
      if (!btn) return;
      var body = null, frame = null, ta = null;
      btn.addEventListener('click', function () {
        if (!body) {
          var lang = box.getAttribute('data-lang');
          var code = box.getAttribute('data-code') || '';
          body = document.createElement('div');
          body.className = 'trybody';
          var bar = document.createElement('div');
          bar.className = 'trybar';
          var run = document.createElement('button');
          run.type = 'button'; run.className = 'btn gold'; run.textContent = 'شغّل';
          var reset = document.createElement('button');
          reset.type = 'button'; reset.className = 'btn ghost'; reset.textContent = 'رجّع الكود الأصلي';
          bar.appendChild(run); bar.appendChild(reset);
          ta = document.createElement('textarea');
          ta.className = 'trycode'; ta.dir = 'ltr'; ta.spellcheck = false;
          ta.value = code;
          ta.rows = Math.min(14, Math.max(6, code.split('\n').length + 1));
          ta.setAttribute('aria-label', 'كود التجربة');
          frame = document.createElement('iframe');
          frame.className = 'tryframe';
          frame.setAttribute('sandbox', 'allow-scripts allow-modals');
          frame.setAttribute('title', 'نتيجة تشغيل الكود');
          body.appendChild(bar); body.appendChild(ta); body.appendChild(frame);
          box.appendChild(body);
          var go = function () { frame.srcdoc = wrap(lang, ta.value); };
          run.addEventListener('click', go);
          reset.addEventListener('click', function () { ta.value = code; go(); });
          go();
          btn.textContent = '✕ اقفل المحرر';
          return;
        }
        body.hidden = !body.hidden;
        btn.textContent = body.hidden ? '▶ جرّب الكود' : '✕ اقفل المحرر';
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* ---------- يوتيوب: تحميل الـAPI عند أول فيديو + تتبع نسبة المشاهدة ---------- */
(function () {
  var queue = [];
  function ready(cb) {
    if (window.YT && window.YT.Player) { cb(); return; }
    queue.push(cb);
    if (window.__bhYTLoading) return;
    window.__bhYTLoading = true;
    var prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () {
      if (typeof prev === 'function') prev();
      var q = queue.slice(); queue.length = 0;
      q.forEach(function (f) { try { f(); } catch (e) {} });
    };
    var s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.async = true;
    document.head.appendChild(s);
  }
  function where() {
    var lm = document.getElementById('lessonMain');
    if (!lm || !window.BH || !BH.video) return null;
    return { course: lm.dataset.course, lesson: parseInt(lm.dataset.lesson, 10) };
  }
  window.bhYouTube = function (id, host) {
    var ctx = where();
    var best = 0, timer = null;
    ready(function () {
      var player = new YT.Player(host, {
        videoId: id,
        host: 'https://www.youtube-nocookie.com',
        playerVars: { autoplay: 1, rel: 0, modestbranding: 1 },
        events: {
          onReady: function (e) {
            e.target.playVideo();
            timer = setInterval(function () {
              try {
                var d = e.target.getDuration(), t = e.target.getCurrentTime();
                if (d > 0) { var pct = (t / d) * 100; if (pct > best) best = pct; }
              } catch (err) {}
            }, 4000);
          },
          onStateChange: function (e) {
            if (!ctx || !best) return;
            if (e.data === 0 || e.data === 2 || e.data === 1) BH.video.save(ctx.course, ctx.lesson, best);
          }
        }
      });
      window.addEventListener('beforeunload', function () {
        if (ctx && best) BH.video.save(ctx.course, ctx.lesson, best);
      });
    });
  };
})();

/* ---------- صفحة «تقدّمي» ---------- */
(function () {
  var root = document.getElementById('dashRoot');
  if (!root || !window.BH) return;
  var sum = document.getElementById('dashSum');
  var list = document.getElementById('dashList');
  var gate = document.getElementById('dashGate');
  var names = window.BH_COURSE_NAMES || {};
  var index = window.BH_LESSON_INDEX || {};
  function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
  function pct(a, b) { return b ? Math.round((a / b) * 100) : 0; }
  function init() {
    if (!BH.user()) { if (gate) gate.style.display = 'block'; return; }
    BH.dash.load().then(function (d) {
      if (!d) { if (gate) gate.style.display = 'block'; return; }
      var done = {}, quiz = {}, video = {}, exam = {};
      d.progress.forEach(function (r) { (done[r.course] = done[r.course] || {})[r.lesson] = 1; });
      d.quiz.forEach(function (r) { (quiz[r.course] = quiz[r.course] || []).push(r); });
      d.video.forEach(function (r) { (video[r.course] = video[r.course] || {})[r.lesson] = r.pct; });
      d.exams.forEach(function (r) { if (!exam[r.course] || (r.score > exam[r.course].score)) exam[r.course] = r; });
      var totalDone = 0, totalLessons = 0, quizSum = 0, quizCount = 0, html = '';
      Object.keys(index).forEach(function (cid) {
        var rows = index[cid] || [];
        var cdone = Object.keys(done[cid] || {}).length;
        var q = quiz[cid] || [];
        var qpct = q.length ? Math.round(q.reduce(function (a, r) { return a + (r.total ? r.score / r.total : 0); }, 0) / q.length * 100) : 0;
        var vids = video[cid] || {};
        var vkeys = Object.keys(vids);
        var vavg = vkeys.length ? Math.round(vkeys.reduce(function (a, k) { return a + vids[k]; }, 0) / vkeys.length) : 0;
        var ex = exam[cid], nextLesson = null;
        for (var i = 0; i < rows.length; i++) { if (!(done[cid] || {})[rows[i][0]]) { nextLesson = rows[i]; break; } }
        totalDone += cdone; totalLessons += rows.length;
        if (q.length) { quizSum += qpct; quizCount++; }
        html += '<article class="dashcard">' +
          '<div class="dh"><h3>' + (names[cid] || cid.toUpperCase()) + '</h3><span class="dchip">' + ar(pct(cdone, rows.length)) + '٪</span></div>' +
          '<div class="dbar"><i style="width:' + pct(cdone, rows.length) + '%"></i></div>' +
          '<div class="dgrid">' +
          '<div><b>' + ar(cdone) + ' / ' + ar(rows.length) + '</b><span>درس مخلص</span></div>' +
          '<div><b>' + (q.length ? ar(qpct) + '٪' : '—') + '</b><span>متوسط الكويزات</span></div>' +
          '<div><b>' + (ex ? ar(ex.score) + ' / ' + ar(ex.total) : '—') + '</b><span>الامتحان النهائي</span></div>' +
          '<div><b>' + (vkeys.length ? ar(vavg) + '٪' : '—') + '</b><span>مشاهدة الفيديو</span></div>' +
          '</div>' +
          (nextLesson
            ? '<a class="btn gold dcta" href="' + nextLesson[3] + '">كمّل من هنا: الدرس ' + ar(nextLesson[1]) + '</a>'
            : '<span class="dcta done">خلصت الكورس كله ✓</span>') +
          '</article>';
      });
      var streak = 0, dayMs = 86400000, today = new Date(); today.setHours(0, 0, 0, 0);
      var dates = {};
      d.progress.concat(d.quiz, d.video).forEach(function (r) {
        if (r.updated_at) dates[new Date(r.updated_at).setHours(0, 0, 0, 0)] = 1;
      });
      for (var k = 0; k < 400; k++) {
        var day = today.getTime() - k * dayMs;
        if (dates[day]) streak++;
        else if (k > 0) break;
      }
      if (sum) {
        sum.innerHTML =
          '<div><b>' + ar(totalDone) + '</b><span>درس مخلص</span></div>' +
          '<div><b>' + (quizCount ? ar(Math.round(quizSum / quizCount)) + '٪' : '—') + '</b><span>متوسط الدرجات</span></div>' +
          '<div><b>' + ar(streak) + '</b><span>يوم متتابع</span></div>' +
          '<div><b>' + ar(totalLessons) + '</b><span>درس متاح</span></div>';
      }
      if (list) list.innerHTML = html;
    }).catch(function () {
      if (list) list.innerHTML = '<p class="small">مش قادر أجيب بياناتك دلوقتي. حدّث الصفحة وجرّب تاني.</p>';
    });
  }
  if (BH.ready) BH.ready(init); else init();
})();

  /* ---------- تحديث واجهة الصفحة الرئيسية بعد معرفة حالة الحساب ---------- */
  /* ---------- شريط أيام التعلّم المتواصلة (نشاط حقيقي: درس/كويز/مشروع — مش فتح صفحات) ---------- */
  (function () {
    if (!window.BH || !BH.ready) return;
    BH.ready(function () { paintStreak(); });
  })();
  function paintStreak() {
    var chip = document.getElementById('streakChip');
    if (!chip || !window.BH || !BH.activity) return;
    var n = BH.activity.streak();
    if (n > 0) {
      chip.hidden = false;
      chip.textContent = '🔥 ' + n + ' يوم تعلّم متواصل';
    }
  }

  /* ---------- «كمّل من حيث وقفت» في الصفحة الرئيسية ---------- */
  (function () {
    if (!window.BH || !BH.ready) return;
    BH.ready(function () { paintResume(); });
  })();
  function paintResume() {
    var btn = document.getElementById('resumeBtn');
    if (!btn || !window.BH) return;
    var startBtn = document.getElementById('startBtn');
    var order = ['html', 'css', 'js', 'react', 'python', 'c', 'cpp', 'cs', 'sql'];
    var idx = window.BH_LESSON_INDEX || {};
    var totalDone = 0, best = null, pending = order.length;
    btn.style.display = 'none';
    function settle() {
      if (--pending > 0) return;
      if (!totalDone || !best) { btn.style.display = 'none'; return; }
      btn.hidden = false;
      btn.style.display = '';
      btn.setAttribute('href', best.url);
      btn.textContent = 'كمّل من حيث وقفت — الدرس ' + best.n;
      btn.classList.remove('ghost');
      btn.classList.add('gold');
      if (startBtn) { startBtn.classList.remove('gold'); startBtn.classList.add('ghost'); }
    }
    order.forEach(function (cid) {
      BH.progress.list(cid).then(function (list) {
        var rows = idx[cid] || [];
        if (list && list.length) {
          totalDone += list.length;
          var dm = {};
          list.forEach(function (n) { dm[String(parseInt(n, 10))] = 1; });
          for (var i = 0; i < rows.length; i++) {
            if (!dm[String(rows[i][0])]) {
              if (!best || list.length > best.count) best = { url: rows[i][3], n: rows[i][1], count: list.length };
              break;
            }
          }
        }
        settle();
      }).catch(settle);
    });
  }


  /* ---------- معايير المشروع + التقييم الذاتي ---------- */
  var prjCrit = document.getElementById('prjCriteria');
  if (prjCrit) {
    var slug = prjCrit.dataset.slug || 'prj';
    var key = 'bh-prj-check-' + slug;
    var boxes = [].slice.call(prjCrit.querySelectorAll('input[type=checkbox]'));
    var scoreEl = document.getElementById('prjScore');
    function loadChecks() {
      var saved = {};
      try { saved = JSON.parse(localStorage.getItem(key) || '{}'); } catch (e) { saved = {}; }
      boxes.forEach(function (b) { b.checked = !!saved[b.value]; });
    }
    function arD(n) {
      return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; });
    }
    function paintScore() {
      var done = boxes.filter(function (b) { return b.checked; }).length;
      if (scoreEl) {
        scoreEl.textContent = 'المعايير المكتملة: ' + arD(done) + ' من ' + arD(boxes.length);
        scoreEl.className = 'prjscore' + (done === boxes.length ? ' done' : '');
      }
      if (done === boxes.length && scoreEl) {
        scoreEl.textContent = 'المشروع جاهز للتسليم ✓ — كل المعايير عدّت';
      }
    }
    function saveChecks() {
      var saved = {};
      boxes.forEach(function (b) { if (b.checked) saved[b.value] = 1; });
      try { localStorage.setItem(key, JSON.stringify(saved)); } catch (e) {}
    }
    loadChecks();
    paintScore();
    boxes.forEach(function (b) {
      b.addEventListener('change', function () { saveChecks(); paintScore(); });
    });
  }

  function bootHomeUi() {
    try { paintStreak(); } catch (e) {}
    try { paintResume(); } catch (e) {}
    try {
      var dsEl = document.getElementById('dailyState');
      if (dsEl) {
        var rec = bhDailyRecords()[bhDayKey(new Date())];
        dsEl.textContent = rec ? ('خلصته النهاردة: ' + bhAr(rec.score) + ' من ' + bhAr(rec.total) + ' ✓') : 'لسه مبدأتوش النهاردة';
      }
      var offLine = document.getElementById('offLine');
      if (offLine) {
        bhCachedCount().then(function (st) {
          offLine.textContent = st.cached ? ('محمّل ' + bhAr(st.cached) + ' درس أوفلاين ✓') : 'التعلّم أوفلاين: حمّل الدروس';
        }).catch(function () {});
      }
    } catch (e) {}
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(bootHomeUi, 0); });
  } else {
    setTimeout(bootHomeUi, 0);
  }
  if (window.BH && BH.ready) { BH.ready(function () { setTimeout(bootHomeUi, 0); }); }


  /* ---------- قايمة التنقل: نقل الزايد لقايمة «المزيد» ---------- */
  (function navOverflow() {
    var menu = document.getElementById('mainMenu');
    var more = document.getElementById('navMore');
    var btn = document.getElementById('navMoreBtn');
    var list = document.getElementById('navMoreList');
    if (!menu || !more || !btn || !list) return;
    var keep = ['/', '/courses.html'];
    var open = false;
    function setOpen(v) {
      open = v;
      list.hidden = !v;
      btn.setAttribute('aria-expanded', v ? 'true' : 'false');
    }
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      setOpen(!open);
    });
    document.addEventListener('click', function (e) {
      if (open && !more.contains(e.target)) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && open) { setOpen(false); btn.focus(); }
    });
    function reset() {
      [].slice.call(list.querySelectorAll('a')).forEach(function (a) { menu.insertBefore(a, more); });
      more.hidden = true;
      setOpen(false);
    }
    function orderList() {
      var items = [].slice.call(list.querySelectorAll('a'));
      items.forEach(function (a, i) { a.dataset.navOrder = a.dataset.navOrder || String(menuIndex(a)); });
      items.sort(function (x, y) { return (+x.dataset.navOrder) - (+y.dataset.navOrder); });
      items.forEach(function (a) { list.appendChild(a); });
    }
    function menuIndex(a) {
      var href = a.getAttribute('href');
      var order = ['/', '/courses.html', '/paths.html', '/roadmap.html', '/library.html', '/challenges.html',
        '/projects.html', '/progress.html', '/skills.html', '/mistakes.html', '/works.html', '/about.html'];
      var i = order.indexOf(href);
      return i === -1 ? 99 : i;
    }
    function fit() {
      reset();
      var nav = menu.parentNode;
      var brand = nav.querySelector('.brand');
      var cta = nav.querySelector('.navcta');
      var avail = nav.clientWidth - (brand ? brand.getBoundingClientRect().width : 0) -
        (cta ? cta.getBoundingClientRect().width : 0) - 56;
      var guard = 0;
      while (guard++ < 20) {
        var links = [].slice.call(menu.querySelectorAll(':scope > a'));
        var need = links.reduce(function (sum, a) {
          return sum + a.getBoundingClientRect().width + 10;
        }, 0);
        var moreW = more.hidden ? 0 : more.getBoundingClientRect().width;
        if (need + moreW <= avail) break;
        var movable = links.filter(function (a) {
          var href = a.getAttribute('href');
          return keep.indexOf(href) === -1 && !a.classList.contains('on');
        });
        if (!movable.length) break;
        more.hidden = false;
        list.appendChild(movable[movable.length - 1]);
      }
      if (!list.querySelector('a')) { more.hidden = true; setOpen(false); }
      else orderList();
    }
    fit();
    var t = null;
    window.addEventListener('resize', function () {
      clearTimeout(t);
      t = setTimeout(fit, 120);
    });
  })();

  /* ---------- أدوات مشتركة للصفحات الجديدة ---------- */
  var bhAr = function (n) { return String(n); };
  var bhDayKey = function (d) {
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  };

  /* ---------- خريطة المهارات ---------- */
  var skRoot = document.getElementById('skillsRoot');
  if (skRoot && window.BH_SKILLMAP) {
    var SM = window.BH_SKILLMAP;
    var skList = (window.BH && BH.progress) ? function (c) { return BH.progress.list(c); } : function () { return Promise.resolve([]); };
    Promise.all(SM.courses.map(function (c) {
      try { return skList(c.id).catch(function () { return []; }); } catch (e) { return Promise.resolve([]); }
    })).then(function (lists) {
      var totalDone = 0, totalWip = 0, html = '', nextSkill = null;
      SM.courses.forEach(function (c, ci) {
        var done = (lists[ci] || []).map(String);
        var units = c.units.map(function (u) {
          var d = u.ls.filter(function (l) { return done.indexOf(String(l.id)) > -1; }).length;
          var st = d === u.ls.length ? 'done' : (d > 0 ? 'wip' : 'todo');
          return { p: u.p, tot: u.ls.length, d: d, st: st, first: u.ls[0] };
        });
        var cdone = units.filter(function (u) { return u.st === 'done'; }).length;
        totalDone += cdone;
        totalWip += units.filter(function (u) { return u.st === 'wip'; }).length;
        if (!nextSkill) {
          var nx = units.filter(function (u) { return u.st !== 'done'; })[0];
          if (nx) nextSkill = { c: c, u: nx };
        }
        var chips = units.map(function (u) {
          var href = u.st === 'done' ? c.url : ('/learn/' + c.id + '/' + u.first.id + '.html');
          var mark = u.st === 'done' ? '✓' : (u.st === 'wip' ? '◐' : '○');
          var label = u.st === 'done' ? 'مكتملة' : (u.st === 'wip' ? 'شغال عليها' : 'لسه');
          return '<a class="skill ' + u.st + '" href="' + href + '">' +
            '<span class="skst" aria-hidden="true">' + mark + '</span>' +
            '<span class="skp">' + u.p + '</span>' +
            '<span class="skd">' + (u.d ? bhAr(u.d) + ' من ' + bhAr(u.tot) : bhAr(u.tot) + ' دروس') + ' · ' + label + '</span></a>';
        }).join('');
        html += '<div class="skcourse"><div class="skhead"><span class="skglyph ltr">' + c.glyph + '</span>' +
          '<h2>' + c.name + '</h2><span class="skcount">' + bhAr(cdone) + ' من ' + bhAr(units.length) + ' مهارة</span>' +
          '<a class="small" href="' + c.url + '">افتح الكورس ←</a></div>' +
          '<div class="skchips">' + chips + '</div></div>';
      });
      var top = document.getElementById('skillsTop');
      if (top) {
        top.innerHTML = '<div class="skbig"><b>' + bhAr(totalDone) + '</b><span>مهارة مكتملة من ' + bhAr(SM.total) + '</span></div>' +
          '<div class="skbig"><b>' + bhAr(totalWip) + '</b><span>مهارة شغال عليها</span></div>' +
          (nextSkill
            ? '<div class="sknext"><span class="small">المهارة الجاية</span><a href="/learn/' + nextSkill.c.id + '/' + nextSkill.u.first.id + '.html"><b>' + nextSkill.u.p + '</b><span class="small"> · ' + nextSkill.c.name + '</span></a></div>'
            : '<div class="sknext done"><b>كل المهارات خلصت ✓</b></div>');
      }
      skRoot.innerHTML = html;
    });
  }

  /* ---------- تحدي اليوم ---------- */
  function bhDailyRecords() {
    var o = {};
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf('bh-daily-') === 0) {
          try { o[k.slice(9)] = JSON.parse(localStorage.getItem(k)); } catch (e) {}
        }
      }
    } catch (e) {}
    return o;
  }
  function bhDailyStreak() {
    var rec = bhDailyRecords(), n = 0, d = new Date();
    if (!rec[bhDayKey(d)]) d.setDate(d.getDate() - 1);
    while (rec[bhDayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function bhDailyPool() {
    var bank = window.BH_QUIZBANK || {}, pool = [];
    Object.keys(bank).forEach(function (cid) {
      (bank[cid] || []).forEach(function (lesson) {
        (lesson.quiz || []).forEach(function (q, qi) {
          pool.push({ c: cid, l: lesson.id, qid: 'd' + lesson.id + '_' + qi, q: q.q, o: q.o, a: q.a, why: q.why });
        });
      });
    });
    return pool;
  }
  function bhSeedRand(seed) {
    var s = seed;
    return function () {
      s |= 0; s = s + 0x6D2B79F5 | 0;
      var t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function bhDailyPick() {
    var pool = bhDailyPool();
    if (!pool.length) return [];
    var seed = parseInt(bhDayKey(new Date()).replace(/-/g, ''), 10) || 1;
    var rnd = bhSeedRand(seed);
    var byCourse = {};
    pool.forEach(function (q) { (byCourse[q.c] = byCourse[q.c] || []).push(q); });
    var courses = Object.keys(byCourse).sort();
    for (var i = courses.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var t = courses[i]; courses[i] = courses[j]; courses[j] = t;
    }
    var out = [];
    courses.slice(0, 5).forEach(function (cid) {
      var arr = byCourse[cid];
      out.push(arr[Math.floor(rnd() * arr.length)]);
    });
    return out;
  }

  var dRoot = document.getElementById('dailyRoot');
  if (dRoot) {
    var dQs = bhDailyPick();
    var dToday = bhDayKey(new Date());
    var dSaved = bhDailyRecords()[dToday];
    var dState = { i: 0, right: 0, left: 300, timer: null, answered: false };

    var dTimerText = function () {
      var m = Math.floor(dState.left / 60), s = dState.left % 60;
      return m + ':' + (s < 10 ? '0' + s : String(s));
    };
    var dSave = function () {
      try {
        localStorage.setItem('bh-daily-' + dToday, JSON.stringify({
          score: dState.right, total: dQs.length, at: new Date().toISOString()
        }));
      } catch (e) {}
    };
    var dDone = function (outOfTime) {
      if (dState.timer) { clearInterval(dState.timer); dState.timer = null; }
      dSave();
      var streak = bhDailyStreak();
      var pct = dQs.length ? Math.round(dState.right / dQs.length * 100) : 0;
      dRoot.innerHTML = '<div class="dcard done">' +
        '<span class="eyebrow">&#9670; نتيجة تحدي النهاردة</span>' +
        '<h2>' + (pct === 100 ? 'كلهم صح ✓' : (pct >= 60 ? 'تمام، بس فيه حاجات ترجع لها' : 'محتاج مراجعة، وده طبيعي')) + '</h2>' +
        '<div class="dscore"><b>' + bhAr(dState.right) + '</b><span>من ' + bhAr(dQs.length) + '</span></div>' +
        (outOfTime ? '<p class="small">الوقت خلص، واللي جاوبته اتحسب.</p>' : '') +
        '<p class="small">سلسلة التحدي: ' + bhAr(streak) + ' يوم ورا بعض.</p>' +
        '<div class="lnav" style="justify-content:center">' +
        '<a class="btn ghost" href="/mistakes.html">شوف أخطائي</a>' +
        '<a class="btn gold" href="/skills.html">خريطة مهاراتي</a>' +
        '</div><p class="small" style="margin-top:14px">التحدي بيتغيّر بكرة الصبح.</p></div>';
    };
    var dRender = function () {
      var q = dQs[dState.i];
      if (!q) return dDone(false);
      dState.answered = false;
      var opts = q.o.map(function (o, i) {
        return '<button class="dopt" type="button" data-i="' + i + '">' + o + '</button>';
      }).join('');
      dRoot.innerHTML = '<div class="dcard">' +
        '<div class="dhead"><span class="small">سؤال ' + bhAr(dState.i + 1) + ' من ' + bhAr(dQs.length) + '</span>' +
        '<span class="dtimer" id="dTimer">' + dTimerText() + '</span></div>' +
        '<h2 class="dq">' + q.q + '</h2>' +
        '<div class="dopts">' + opts + '</div>' +
        '<div class="dwhy" id="dWhy" hidden></div>' +
        '<div class="lnav" id="dNextWrap" hidden><button class="btn gold" id="dNext" type="button">' +
        (dState.i === dQs.length - 1 ? 'شوف النتيجة' : 'السؤال اللي بعده') + '</button></div></div>';
      var why = document.getElementById('dWhy');
      var nextWrap = document.getElementById('dNextWrap');
      dRoot.querySelectorAll('.dopt').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (dState.answered) return;
          dState.answered = true;
          var pick = parseInt(btn.getAttribute('data-i'), 10);
          var ok = pick === q.a;
          if (ok) dState.right++;
          dRoot.querySelectorAll('.dopt').forEach(function (b, i) {
            if (i === q.a) b.classList.add('ok');
            else if (i === pick) b.classList.add('bad');
          });
          if (!ok && window.BH_MISTAKES) {
            try {
              BH_MISTAKES.add({ c: q.c, l: q.l, qid: q.qid, q: q.q, o: q.o, a: q.a, p: pick, why: q.why });
            } catch (e) {}
          }
          why.hidden = false;
          why.innerHTML = '<b>' + (ok ? 'صح ✓' : 'الغلط اتسجل في أخطائك') + '</b> ' + (q.why || '');
          nextWrap.hidden = false;
          document.getElementById('dNext').focus();
        });
      });
      var nb = document.getElementById('dNext');
      if (nb) nb.addEventListener('click', function () { dState.i++; dRender(); });
    };
    var dStart = function () {
      dState.left = 300;
      dState.timer = setInterval(function () {
        dState.left--;
        var el = document.getElementById('dTimer');
        if (el) el.textContent = dTimerText();
        if (dState.left <= 0) dDone(true);
      }, 1000);
      dRender();
    };

    if (!dQs.length) {
      dRoot.innerHTML = '<div class="dcard"><b>بنك الأسئلة مش محمّل.</b><p class="small">افتح الصفحة تاني أو راجع الاتصال.</p></div>';
    } else if (dSaved) {
      var st = bhDailyStreak();
      dRoot.innerHTML = '<div class="dcard done"><span class="eyebrow">&#9670; تحدي النهاردة</span>' +
        '<h2>خلصت تحدي النهاردة ✓</h2>' +
        '<div class="dscore"><b>' + bhAr(dSaved.score) + '</b><span>من ' + bhAr(dSaved.total) + '</span></div>' +
        '<p class="small">سلسلة التحدي: ' + bhAr(st) + ' يوم ورا بعض. التحدي الجديد بينزل بكرة.</p>' +
        '<div class="lnav" style="justify-content:center"><a class="btn ghost" href="/mistakes.html">شوف أخطائي</a>' +
        '<a class="btn gold" href="/skills.html">خريطة مهاراتي</a></div></div>';
    } else {
      dRoot.innerHTML = '<div class="dcard"><span class="eyebrow">&#9670; تحدي النهاردة</span>' +
        '<h2>' + bhAr(dQs.length) + ' أسئلة من كورسات مختلفة</h2>' +
        '<p class="small">عندك ٥ دقايق. كل غلطة بتتسجل في «أخطائي» وترجعلك بعد يوم للمراجعة.</p>' +
        '<div class="lnav"><button class="btn gold" id="dStart" type="button">ابدأ التحدي</button>' +
        '<a class="btn ghost" href="/mistakes.html">أخطائي</a></div></div>';
      var ds = document.getElementById('dStart');
      if (ds) ds.addEventListener('click', dStart);
    }
  }

  /* ---------- الأوفلاين ---------- */
  function bhCacheName() {
    return (window.caches ? caches.keys().then(function (keys) {
      var hit = keys.filter(function (k) { return k.indexOf('bh-') === 0; });
      return hit[0] || null;
    }) : Promise.resolve(null));
  }
  function bhLessonUrls() {
    var idx = window.BH_LESSON_INDEX || {}, urls = [];
    Object.keys(idx).forEach(function (cid) {
      (idx[cid] || []).forEach(function (row) { if (row[3]) urls.push(row[3]); });
    });
    return urls;
  }
  function bhCachedCount() {
    return bhCacheName().then(function (name) {
      if (!name) return { name: null, cached: 0, total: 0 };
      var urls = bhLessonUrls();
      return caches.open(name).then(function (c) {
        return Promise.all(urls.map(function (u) { return c.match(u, { ignoreSearch: true }).then(function (r) { return r ? 1 : 0; }); }));
      }).then(function (flags) {
        return { name: name, cached: flags.reduce(function (a, b) { return a + b; }, 0), total: urls.length };
      });
    }).catch(function () { return { name: null, cached: 0, total: 0 }; });
  }
  var offBadge = document.getElementById('offBadge');
  function paintOffBadge() {
    if (!offBadge) return;
    var lbl = offBadge.querySelector('.lbl');
    var on = navigator.onLine;
    bhCachedCount().then(function (st) {
      var ready = st.cached > 0;
      offBadge.hidden = false;
      offBadge.className = 'offbadge' + (!on ? ' offline' : (ready ? ' ready' : ''));
      if (lbl) lbl.textContent = !on ? 'مفيش نت' : (ready ? 'أوفلاين ✓' : 'أوفلاين');
      var ico = offBadge.querySelector('.ico2');
      if (ico) ico.textContent = !on ? '\u26A0' : (ready ? '\u2713' : '\u2913');
      offBadge.setAttribute('title', ready ? ('محمّل ' + bhAr(st.cached) + ' درس أوفلاين') : 'حمّل الدروس عشان تشتغل من غير نت');
    });
  }
  if (offBadge) {
    paintOffBadge();
    window.addEventListener('online', paintOffBadge);
    window.addEventListener('offline', paintOffBadge);
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready.then(function () { setTimeout(paintOffBadge, 800); }).catch(function () {});
    }
  }

  var offRoot = document.getElementById('offlineRoot');
  if (offRoot) {
    var offTop = document.getElementById('offlineTop');
    var offBusy = false;
    var offRender = function () {
      bhCachedCount().then(function (st) {
        var pct = st.total ? Math.round(st.cached / st.total * 100) : 0;
        if (offTop) {
          offTop.innerHTML = '<div class="skbig"><b>' + bhAr(st.cached) + '</b><span>درس متاح أوفلاين من ' + bhAr(st.total) + '</span></div>' +
            '<div class="skbig"><b>' + bhAr(pct) + '%</b><span>من دروس المنصة</span></div>' +
            '<div class="skbig"><b>' + (navigator.onLine ? 'أونلاين' : 'أوفلاين') + '</b><span>حالة الاتصال دلوقتي</span></div>';
        }
        var idx = window.BH_LESSON_INDEX || {};
        var courses = Object.keys(idx).map(function (cid) {
          var urls = (idx[cid] || []).map(function (r) { return r[3]; }).filter(Boolean);
          return '<div class="offrow"><b class="ltr">' + cid.toUpperCase() + '</b><span class="small">' + bhAr(urls.length) + ' درس</span>' +
            '<a class="small" href="/courses/' + cid + '.html">افتح الكورس ←</a></div>';
        }).join('');
        offRoot.innerHTML = '<div class="dcard">' +
          '<h2>' + (st.cached ? 'فيه ' + bhAr(st.cached) + ' درس جاهز على جهازك' : 'لسه مفيش دروس محمّلة على الجهاز ده') + '</h2>' +
          '<p class="small">التحميل بيحفظ صفحات الدروس في المتصفح، فبتفتح من غير نت. التمارين والمحرر والتحديات كلها بتشتغل أوفلاين كمان. أول ما تفتح أي درس أونلاين بيتحفظ لوحده.</p>' +
          '<div class="lnav"><button class="btn gold" id="offLoad" type="button"' + (offBusy ? ' disabled' : '') + '>' +
          (offBusy ? 'بينزّل…' : 'حمّل دروس المنصة كلها') + '</button>' +
          '<a class="btn ghost" href="/courses.html">اختار كورس</a></div>' +
          '<div id="offProg" class="small" style="margin-top:12px">' + (offBusy ? 'بيتحمّل…' : '') + '</div>' +
          '<h3 style="font-size:17px;margin:22px 0 10px">الكورسات</h3><div class="offlist">' + courses + '</div>' +
          '<h3 style="font-size:17px;margin:22px 0 10px">تثبيت المنصة على الموبايل</h3>' +
          '<p class="small">من قايمة المتصفح اختار «إضافة إلى الشاشة الرئيسية». بعدها بتفتح زي أي تطبيق، وبتشتغل من غير نت.</p>' +
          '</div>';
        var btn = document.getElementById('offLoad');
        if (btn) btn.addEventListener('click', function () {
          if (offBusy) return;
          offBusy = true;
          offRender();
          var prog = document.getElementById('offProg');
          bhCacheName().then(function (name) {
            if (!name) throw new Error('مفيش كاش جاهز. افتح الصفحة الرئيسية الأول وبعدين جرّب.');
            var urls = bhLessonUrls().concat(['/', '/courses.html', '/skills.html', '/daily.html', '/mistakes.html', '/challenges.html',
              '/assets/style.css', '/assets/app.js', '/assets/auth.js', '/assets/config.js',
              '/assets/course-lessons.js', '/assets/lesson-index.js']);
            var done = 0, failed = 0;
            return caches.open(name).then(function (c) {
              var chain = Promise.resolve();
              urls.forEach(function (u) {
                chain = chain.then(function () {
                  return c.add(new Request(u, { cache: 'reload' })).then(function () { done++; }).catch(function () { failed++; })
                    .then(function () {
                      if (prog) prog.textContent = 'بيتحمّل: ' + bhAr(done) + ' من ' + bhAr(urls.length) + (failed ? ' (فشل ' + bhAr(failed) + ')' : '');
                    });
                });
              });
              return chain;
            });
          }).then(function () {
            offBusy = false;
            offRender();
            paintOffBadge();
          }).catch(function (e) {
            offBusy = false;
            offRender();
            var prog2 = document.getElementById('offProg');
            if (prog2) prog2.textContent = e.message || 'حصل خطأ في التحميل.';
          });
        });
      });
    };
    offRender();
    window.addEventListener('online', offRender);
    window.addEventListener('offline', offRender);
  }

  /* ---------- ربط أخطائي بالامتحان ---------- */
  var examRoot = document.getElementById('examRoot');
  if (examRoot && window.BH_MISTAKES) {
    var exC = examRoot.dataset.course;
    var exAll = BH_MISTAKES.all();
    var exMine = Object.keys(exAll).filter(function (k) { return exAll[k] && exAll[k].c === exC; });
    if (exMine.length) {
      var hint = document.createElement('div');
      hint.className = 'examhint';
      hint.innerHTML = '<b>عندك ' + bhAr(exMine.length) + ' سؤال غلط متسجل في الكورس ده.</b> ' +
        '<a href="/mistakes.html?course=' + exC + '">راجعهم قبل الامتحان ←</a>';
      var form = document.getElementById('examForm');
      if (form && form.parentNode) form.parentNode.insertBefore(hint, form);
    }
  }


/* ---------- فلاتر صفحة الكورسات ---------- */
(function () {
  var bar = document.getElementById('cFilters');
  if (!bar) return;
  var cards = [].slice.call(document.querySelectorAll('.catsec .grid .card'));
  var secs = [].slice.call(document.querySelectorAll('.catsec'));
  var count = document.getElementById('cCount');
  var q = document.getElementById('cSearch');
  var f = { level: 'all', state: 'all', sort: 'none', q: '' };
  function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
  function apply() {
    var shown = 0;
    cards.forEach(function (c) {
      var okLevel = f.level === 'all' || c.getAttribute('data-level') === f.level;
      var okState = f.state === 'all' || (f.state === 'live' ? c.getAttribute('data-live') === '1' : c.getAttribute('data-live') !== '1');
      var okQ = !f.q || (c.textContent || '').toLowerCase().indexOf(f.q) > -1;
      var ok = okLevel && okState && okQ;
      c.style.display = ok ? '' : 'none';
      if (ok) shown++;
    });
    secs.forEach(function (s) {
      var any = [].slice.call(s.querySelectorAll('.grid .card')).some(function (c) { return c.style.display !== 'none'; });
      s.style.display = any ? '' : 'none';
      if (!any) return;
      var grid = s.querySelector('.grid');
      if (f.sort !== 'none') {
        var list = [].slice.call(grid.children);
        list.sort(function (a, b) {
          var la = parseInt(a.getAttribute('data-lessons') || '0', 10), lb = parseInt(b.getAttribute('data-lessons') || '0', 10);
          return f.sort === 'lessons-desc' ? lb - la : la - lb;
        });
        list.forEach(function (el) { grid.appendChild(el); });
      }
    });
    if (count) count.textContent = ar(shown) + ' كورس ظاهر';
  }
  bar.querySelectorAll('[data-flevel]').forEach(function (b) {
    b.addEventListener('click', function () {
      bar.querySelectorAll('[data-flevel]').forEach(function (x) { x.classList.remove('on'); });
      b.classList.add('on'); f.level = b.getAttribute('data-flevel'); apply();
    });
  });
  bar.querySelectorAll('[data-fstate]').forEach(function (b) {
    b.addEventListener('click', function () {
      bar.querySelectorAll('[data-fstate]').forEach(function (x) { x.classList.remove('on'); });
      b.classList.add('on'); f.state = b.getAttribute('data-fstate'); apply();
    });
  });
  bar.querySelectorAll('[data-fsort]').forEach(function (b) {
    b.addEventListener('click', function () {
      bar.querySelectorAll('[data-fsort]').forEach(function (x) { x.classList.remove('on'); });
      b.classList.add('on'); f.sort = b.getAttribute('data-fsort'); apply();
    });
  });
  if (q) q.addEventListener('input', function () { f.q = (q.value || '').trim().toLowerCase(); apply(); });
  apply();
})();

/* ---- كارت المتطلبات السابقة في صفحة الكورس ---- */
(function () {
  var card = document.getElementById('prereqCard');
  if (!card || !window.BH || !BH.progress) return;
  var pre = (card.dataset.pre || '').split(',').filter(Boolean);
  var idx = window.BH_LESSON_INDEX || {};
  var st = document.getElementById('prStatus');
  pre.forEach(function (pid) {
    var row = card.querySelector('[data-pre="' + pid + '"]');
    if (!row) return;
    BH.progress.list(pid).then(function (list) {
      var done = (list || []).length;
      var total = (idx[pid] || []).length || 50;
      var bar = row.querySelector('.prbar i');
      if (bar) bar.style.width = Math.min(100, Math.round(done / total * 100)) + '%';
      var tx = row.querySelector('.prtxt');
      if (tx) tx.textContent = done + ' من ' + total + ' درس';
    }).catch(function () {});
  });
  try {
    var pl = JSON.parse(localStorage.getItem('bh-placement-' + card.dataset.course) || 'null');
    if (pl && pl.pass && st) st.innerHTML = '<b style="color:var(--gold-l)">&#10003; التأسيس عدّى</b> — اختبار تحديد المستوى: ' + pl.score + ' من ' + pl.total;
  } catch (e) {}
})();
