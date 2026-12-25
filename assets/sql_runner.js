/* مشغّل تمارين SQL — محرك SQLite في المتصفح، بيتحمّل أول ما الطالب يفتح تمرين SQL بس.
   كل محاولة بتشتغل على نسخة جديدة من القاعدة التجريبية، والقراءة بس مسموحة. */
(function () {
  'use strict';

  var ENGINE = '/assets/sql/sql-wasm.js';
  var WASM_DIR = '/assets/sql/';
  var loader = null;
  var SQL = null;

  var BLOCKED = ['insert', 'update', 'delete', 'drop', 'create', 'alter', 'replace',
                 'attach', 'detach', 'pragma', 'vacuum', 'reindex', 'begin', 'commit',
                 'rollback', 'savepoint', 'release'];

  function stripComments(sql) {
    return String(sql || '')
      .replace(/--[^\n]*/g, ' ')
      .replace(/\/\*[\s\S]*?\*\//g, ' ');
  }

  /* فحص إن الاستعلام قراءة بس: لازم يبدأ بـSELECT أو WITH، ومفيش جملة تانية بعده */
  function isReadOnly(sql) {
    var s = stripComments(sql).trim();
    if (!s) return { ok: false, why: 'اكتب استعلام الأول.' };
    var body = s.replace(/;\s*$/, '');
    if (body.indexOf(';') !== -1) {
      return { ok: false, why: 'استعلام واحد بس في التمرين — شيل الفاصلة المنقوطة اللي في النص.' };
    }
    var first = body.trim().toLowerCase().split(/\s+/)[0];
    if (first !== 'select' && first !== 'with') {
      return { ok: false, why: 'التمرين بيقبل استعلام قراءة بس (SELECT أو WITH). التعديل على البيانات ممنوع هنا.' };
    }
    var words = body.toLowerCase().match(/[a-z_]+/g) || [];
    for (var i = 0; i < words.length; i++) {
      if (BLOCKED.indexOf(words[i]) !== -1) {
        return { ok: false, why: 'الكلمة «' + words[i].toUpperCase() + '» ممنوعة في تمارين القراءة.' };
      }
    }
    return { ok: true };
  }

  function loadEngine() {
    if (loader) return loader;
    loader = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = ENGINE;
      s.async = true;
      s.onload = function () {
        if (!window.initSqlJs) { reject(new Error('المحرك مش متاح')); return; }
        window.initSqlJs({ locateFile: function (f) { return WASM_DIR + f; } }).then(function (mod) {
          SQL = mod;
          resolve(mod);
        }, reject);
      };
      s.onerror = function () { reject(new Error('تحميل المحرك فشل')); };
      document.head.appendChild(s);
    });
    return loader;
  }

  function freshDb(seed) {
    var db = new SQL.Database();
    db.run(seed);
    return db;
  }

  function runQuery(db, sql) {
    var res = db.exec(sql);
    if (!res.length) return { cols: [], rows: [] };
    return { cols: res[0].columns, rows: res[0].values };
  }

  function sameRows(a, b) {
    if (a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) {
      if (a[i].length !== b[i].length) return false;
      for (var j = 0; j < a[i].length; j++) {
        var x = a[i][j], y = b[i][j];
        if (x === null || x === undefined) { if (!(y === null || y === undefined)) return false; continue; }
        if (String(x) !== String(y)) return false;
      }
    }
    return true;
  }

  function setMsg(box, text, cls) {
    var m = box.querySelector('.sqlmsg');
    if (!m) return;
    m.textContent = text;
    m.className = 'sqlmsg ' + (cls || '');
  }

  function check(box) {
    var area = box.querySelector('textarea');
    var sql = area ? area.value : '';
    var guard = isReadOnly(sql);
    if (!guard.ok) { setMsg(box, guard.why, 'bad'); return; }
    var expect = [];
    try { expect = JSON.parse(box.getAttribute('data-expect') || '[]'); } catch (e) { expect = []; }
    var seed = window.BH_SQL_SEED || '';
    setMsg(box, 'بنجرّب…', '');
    loadEngine().then(function () {
      var db = freshDb(seed);
      var out;
      try { out = runQuery(db, sql); } catch (e) {
        setMsg(box, 'خطأ في SQL: ' + (e.message || e), 'bad');
        db.close();
        return;
      }
      db.close();
      var got = out.rows;
      if (box.getAttribute('data-unordered') === '1') {
        var key = function (r) { return JSON.stringify(r); };
        got = got.slice().sort(function (a, b) { return key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0; });
        expect = expect.slice().sort(function (a, b) { return key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0; });
      }
      if (sameRows(got, expect)) {
        setMsg(box, 'صح ✓ — النتيجة مطابقة للمطلوب (' + out.rows.length + ' صف).', 'good');
        box.classList.add('done');
        if (window.BH && BH.progress && box.getAttribute('data-lesson')) {
          try { BH.progress.mark(area.getAttribute('data-course'), +box.getAttribute('data-lesson')); } catch (e) {}
        }
      } else {
        setMsg(box, 'لسه مش مطابق. النتيجة عندك ' + out.rows.length + ' صف، والمطلوب ' + expect.length + ' صف بالأعمدة والترتيب الصح.', 'bad');
      }
    }, function (e) {
      setMsg(box, 'المحرك مش راضي يتحمّل (' + (e.message || e) + '). جرّب تحديث الصفحة.', 'bad');
    });
  }

  document.addEventListener('click', function (ev) {
    var btn = ev.target.closest('[data-sql-run]');
    if (!btn) return;
    var box = btn.closest('.sqlbox');
    if (box) check(box);
  });

  /* تحميل مسبق هادي أول ما الصفحة تجهز، عشان أول ضغطة تبقى سريعة */
  function warm() {
    if (document.querySelector('.sqlbox')) loadEngine().catch(function () {});
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', warm);
  } else { warm(); }


  /* ---------- تمارين الـschema: DDL في قاعدة منفصلة + اختبار القيود ---------- */
  var DDL_BLOCKED = ['attach', 'detach', 'pragma', 'vacuum'];

  function isSafeDdl(sql) {
    var s = stripComments(sql).trim().toLowerCase();
    if (!s) return { ok: false, why: 'اكتب تعريف الجداول الأول.' };
    var words = s.match(/[a-z_]+/g) || [];
    for (var i = 0; i < words.length; i++) {
      if (DDL_BLOCKED.indexOf(words[i]) !== -1) {
        return { ok: false, why: 'الأمر «' + words[i].toUpperCase() + '» مش مسموح في تمرين التصميم.' };
      }
    }
    if (!/create\s+table/.test(s)) return { ok: false, why: 'التمرين محتاج تعريف جدول بـCREATE TABLE.' };
    return { ok: true };
  }

  function checkSchema(box) {
    var area = box.querySelector('textarea');
    var sql = area ? area.value : '';
    var guard = isSafeDdl(sql);
    if (!guard.ok) { setMsg(box, guard.why, 'bad'); return; }
    var spec = {};
    try { spec = JSON.parse(box.getAttribute('data-checks') || '{}'); } catch (e) { spec = {}; }
    setMsg(box, 'بنجرّب…', '');
    loadEngine().then(function () {
      /* كل اختبار بياخد قاعدة فاضية جديدة + تعريف الطالب، عشان الاختبارات ما تأثرش على بعض */
      var problems = [];
      var ddlError = null;
      function withFreshDb(fn) {
        var db = new SQL.Database();
        try { db.run('PRAGMA foreign_keys = ON'); } catch (e) {}
        try { db.run(sql); } catch (e) { ddlError = e.message || String(e); db.close(); return false; }
        try { fn(db); } finally { db.close(); }
        return true;
      }
      (spec.reject || []).forEach(function (q) {
        withFreshDb(function (db) {
          try { db.run(q); problems.push('قبل صف المفروض يترفض: ' + q); }
          catch (e) { /* مرفوض = صح */ }
        });
      });
      (spec.accept || []).forEach(function (q) {
        withFreshDb(function (db) {
          try { db.run(q); }
          catch (e) { problems.push('رفض صف مفروض يتقبل (' + (e.message || e) + ')'); }
        });
      });
      if (ddlError) {
        setMsg(box, 'الـschema فيه خطأ: ' + ddlError, 'bad');
        return;
      }
      if (problems.length) {
        setMsg(box, 'لسه فيه ' + problems.length + ' مشكلة: ' + problems[0], 'bad');
      } else {
        setMsg(box, 'صح ✓ — الجداول اتبنت وكل القيود شغالة زي المطلوب.', 'good');
        box.classList.add('done');
      }
    }, function (e) {
      setMsg(box, 'المحرك مش راضي يتحمّل (' + (e.message || e) + '). جرّب تحديث الصفحة.', 'bad');
    });
  }

  document.addEventListener('click', function (ev) {
    var btn = ev.target.closest('[data-schema-run]');
    if (!btn) return;
    var box = btn.closest('.sqlbox');
    if (box) checkSchema(box);
  });

  window.BH_SQL_SCHEMA = { isSafeDdl: isSafeDdl, checkSchema: checkSchema };

  window.BH_SQL = { isReadOnly: isReadOnly, loadEngine: loadEngine, sameRows: sameRows };
})();
