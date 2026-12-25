/* منصة بيشوي حسني فور بروجرامينج — طبقة الحساب والتقدم
   تعمل بوضعين: Supabase (لو المفاتيح متظبطة في config.js) أو وضع محلي للمعاينة. */
(function (window) {
  'use strict';

  var CFG = window.BH_CONFIG || {};
  var HAS_SB = !!(CFG.supabaseUrl && CFG.supabaseAnonKey);
  var MODE = HAS_SB ? 'supabase' : 'demo';
  var SKEY = 'bh-session';

  function read(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function uid() { return 'u-' + Math.random().toString(36).slice(2, 10); }

  /* ---------- Supabase REST ---------- */
  function sb(path, opts) {
    opts = opts || {};
    var headers = Object.assign({
      'apikey': CFG.supabaseAnonKey,
      'Content-Type': 'application/json'
    }, opts.headers || {});
    var s = read(SKEY, null);
    if (s && s.access_token && !opts.noAuth) headers['Authorization'] = 'Bearer ' + s.access_token;
    return fetch(CFG.supabaseUrl.replace(/\/$/, '') + path, {
      method: opts.method || 'GET',
      headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (r) {
      return r.text().then(function (t) {
        var j = null;
        try { j = t ? JSON.parse(t) : null; } catch (e) { j = null; }
        if (r.status === 401) { del(SKEY); }
        if (!r.ok) {
          var msg = (j && (j.msg || j.message || j.error_description || j.error)) || ('خطأ ' + r.status);
          throw new Error(msg);
        }
        return j;
      });
    });
  }

  function saveSession(data) {
    var s = {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: Date.now() + ((data.expires_in || 3600) * 1000),
      user: data.user
    };
    write(SKEY, s);
    return s;
  }

  function refreshIfNeeded() {
    var s = read(SKEY, null);
    if (!s || MODE !== 'supabase') return Promise.resolve(s);
    if (s.expires_at && s.expires_at - Date.now() > 60000) return Promise.resolve(s);
    if (!s.refresh_token) return Promise.resolve(s);
    return fetch(CFG.supabaseUrl.replace(/\/$/, '') + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      headers: { 'apikey': CFG.supabaseAnonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: s.refresh_token })
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.access_token) return saveSession(j);
      del(SKEY);
      return null;
    }).catch(function () { return s; });
  }

  /* ---------- auth api ---------- */
  var api = { mode: MODE };

  api.user = function () {
    var s = read(SKEY, null);
    return s ? s.user : null;
  };

  api.ready = function (cb) {
    refreshIfNeeded().then(function (s) {
      cb(s ? s.user : null);
    });
  };

  api.signUp = function (email, password, name) {
    email = (email || '').trim().toLowerCase();
    if (MODE === 'supabase') {
      return sb('/auth/v1/signup', {
        method: 'POST', noAuth: true,
        body: { email: email, password: password, data: { full_name: name } }
      }).then(function (j) {
        if (j.access_token) { saveSession(j); api.profile.sync(); return j.user; }
        // تأكيد البريد مطلوب
        return { pending: true, email: email };
      });
    }
    var users = read('bh-demo-users', {});
    if (users[email]) throw new Error('البريد ده متسجل قبل كده، جرّب تسجيل الدخول.');
    users[email] = { id: uid(), name: name, pass: password };
    write('bh-demo-users', users);
    write(SKEY, { user: { id: users[email].id, email: email, user_metadata: { full_name: name } }, demo: true });
    return Promise.resolve(api.user());
  };

  api.signIn = function (email, password) {
    email = (email || '').trim().toLowerCase();
    if (MODE === 'supabase') {
      return sb('/auth/v1/token?grant_type=password', {
        method: 'POST', noAuth: true,
        body: { email: email, password: password }
      }).then(function (j) { saveSession(j); api.profile.sync(); return j.user; });
    }
    var users = read('bh-demo-users', {});
    var u = users[email];
    if (!u || u.pass !== password) throw new Error('البريد أو كلمة السر غلط.');
    write(SKEY, { user: { id: u.id, email: email, user_metadata: { full_name: u.name } }, demo: true });
    return Promise.resolve(api.user());
  };

  api.signOut = function () {
    var s = read(SKEY, null);
    if (MODE === 'supabase' && s && s.access_token) {
      sb('/auth/v1/logout', { method: 'POST' }).catch(function () {});
    }
    del(SKEY);
    return Promise.resolve();
  };

  api.profile = {
    sync: function (name) {
      var u = api.user();
      if (!u || MODE !== 'supabase') return Promise.resolve(null);
      var full = name || api.displayName() || 'طالب';
      return sb('/rest/v1/bh_profiles', {
        method: 'POST',
        headers: { 'Prefer': 'resolution=merge-duplicates,return=minimal' },
        body: { user_id: u.id, full_name: full }
      }).catch(function () { return null; });
    }
  };

  api.leaderboard = function (limit) {
    if (MODE !== 'supabase') return Promise.resolve([]);
    return sb('/rest/v1/rpc/bh_leaderboard', {
      method: 'POST', noAuth: true, body: { limit_n: limit || 20 }
    }).catch(function () { return []; });
  };

  api.displayName = function () {
    var u = api.user();
    if (!u) return '';
    return (u.user_metadata && u.user_metadata.full_name) || u.name || (u.email || '').split('@')[0];
  };

  /* ---------- progress ---------- */
  function localKey() { var u = api.user(); return 'bh-progress-' + (u ? u.id : 'guest'); }

  api.quiz = {
    save: function (course, lesson, score, total) {
      var u = api.user();
      if (MODE !== 'supabase' || !u) return Promise.resolve(false);
      return sb('/rest/v1/bh_quiz_results', {
        method: 'POST',
        headers: { 'Prefer': 'resolution=merge-duplicates,return=minimal' },
        body: { user_id: u.id, course: course, lesson: lesson, score: score, total: total, updated_at: new Date().toISOString() }
      }).catch(function () { return false; });
    }
  };

  api.video = {
    save: function (course, lesson, pct) {
      var u = api.user();
      if (MODE !== 'supabase' || !u) return Promise.resolve(false);
      return sb('/rest/v1/bh_video_progress', {
        method: 'POST',
        headers: { 'Prefer': 'resolution=merge-duplicates,return=minimal' },
        body: { user_id: u.id, course: course, lesson: lesson, pct: Math.max(0, Math.min(100, Math.round(pct))), updated_at: new Date().toISOString() }
      }).catch(function () { return false; });
    }
  };

  api.dash = {
    load: function () {
      var u = api.user();
      if (!u) return Promise.resolve(null);
      var get = function (q) { return sb(q).catch(function () { return []; }); };
      var uid = encodeURIComponent(u.id);
      return Promise.all([
        get('/rest/v1/bh_progress?select=course,lesson&user_id=eq.' + uid),
        get('/rest/v1/bh_quiz_results?select=course,lesson,score,total,updated_at&user_id=eq.' + uid),
        get('/rest/v1/bh_exam_attempts?select=course,score,total,passed,finished_at&user_id=eq.' + uid),
        get('/rest/v1/bh_video_progress?select=course,lesson,pct,updated_at&user_id=eq.' + uid)
      ]).then(function (r) {
        return { progress: r[0] || [], quiz: r[1] || [], exams: r[2] || [], video: r[3] || [] };
      });
    }
  };

  api.progress = {
    list: function (course) {
      var u = api.user();
      if (MODE === 'supabase' && u) {
        return sb('/rest/v1/bh_progress?select=lesson&course=eq.' + encodeURIComponent(course) + '&user_id=eq.' + encodeURIComponent(u.id))
          .then(function (rows) { return (rows || []).map(function (r) { return r.lesson; }); })
          .catch(function () { return read(localKey(), {})[course] || []; });
      }
      var all = read(localKey(), {});
      return Promise.resolve(all[course] || []);
    },
    mark: function (course, lesson) {
      var u = api.user();
      var all = read(localKey(), {});
      all[course] = all[course] || [];
      var isNew = all[course].indexOf(lesson) === -1;
      if (isNew) all[course].push(lesson);
      write(localKey(), all);
      if (isNew) api.activity.bump(course === 'roadmap' ? 'day' : (course === 'projects' ? 'project' : 'lesson'));
      if (MODE === 'supabase' && u) {
        return sb('/rest/v1/bh_progress', {
          method: 'POST',
          headers: { 'Prefer': 'resolution=merge-duplicates,return=minimal' },
          body: { user_id: u.id, course: course, lesson: lesson }
        }).catch(function () { return true; });
      }
      return Promise.resolve(true);
    },
    unmark: function (course, lesson) {
      var all = read(localKey(), {});
      if (all[course]) all[course] = all[course].filter(function (x) { return x !== lesson; });
      write(localKey(), all);
      var u = api.user();
      if (MODE === 'supabase' && u) {
        return sb('/rest/v1/bh_progress?user_id=eq.' + encodeURIComponent(u.id) + '&course=eq.' + encodeURIComponent(course) + '&lesson=eq.' + lesson, { method: 'DELETE' }).catch(function () { return true; });
      }
      return Promise.resolve(true);
    },
    clear: function (course) {
      var all = read(localKey(), {});
      delete all[course];
      write(localKey(), all);
      return Promise.resolve(true);
    }
  };


  /* ---------- سجل النشاط (إحصائيات الأسبوع) ---------- */
  function actKey() { var u = api.user(); return 'bh-activity-' + (u ? u.id : 'guest'); }
  function dayKey(d) {
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  api.activity = {
    all: function () { return read(actKey(), {}); },
    bump: function (type, n) {
      var a = read(actKey(), {});
      var k = dayKey(new Date());
      a[k] = a[k] || {};
      a[k][type] = (a[k][type] || 0) + (n || 1);
      var keys = Object.keys(a).sort();
      if (keys.length > 90) { keys.slice(0, keys.length - 90).forEach(function (x) { delete a[x]; }); }
      write(actKey(), a);
      return a;
    },
    week: function () {
      var a = read(actKey(), {});
      var names = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'];
      var out = [];
      for (var i = 6; i >= 0; i--) {
        var d = new Date(); d.setDate(d.getDate() - i);
        var k = dayKey(d);
        out.push({ date: k, label: names[d.getDay()], d: a[k] || {} });
      }
      return out;
    },
    streak: function () {
      var a = read(actKey(), {});
      var total = function (d) { return d ? ((d.lesson || 0) + (d.quiz || 0) + (d.day || 0) + (d.project || 0)) : 0; };
      var s = 0;
      for (var i = 0; i < 400; i++) {
        var d = new Date(); d.setDate(d.getDate() - i);
        if (total(a[dayKey(d)]) > 0) s++;
        else if (i > 0) break;
      }
      return s;
    }
  };

  /* ---------- certificates ---------- */
  function newCertNo(course) {
    var y = new Date().getFullYear();
    var rnd = '';
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for (var i = 0; i < 6; i++) rnd += chars[Math.floor(Math.random() * chars.length)];
    return 'BH-' + course.toUpperCase() + '-' + y + '-' + rnd;
  }

  api.startExam = function (course) {
    if (MODE !== 'supabase') return Promise.reject(new Error('الاختبار بيتصحح على السيرفر، ومحتاج حساب.'));
    return sb('/rest/v1/rpc/bh_start_exam', { method: 'POST', body: { p_course: course, p_count: 25 } });
  };

  api.submitExam = function (attempt, answers) {
    if (MODE !== 'supabase') return Promise.reject(new Error('الاختبار بيتصحح على السيرفر، ومحتاج حساب.'));
    return sb('/rest/v1/rpc/bh_submit_exam', { method: 'POST', body: { p_attempt: attempt, p_answers: answers } });
  };

  api.claimCert = function (attempt, name) {
    return sb('/rest/v1/rpc/bh_claim_certificate', { method: 'POST', body: { p_attempt: attempt, p_full_name: name } });
  };

  api.examAttempt = function (course) {
    if (MODE !== 'supabase') return Promise.resolve(null);
    return sb('/rest/v1/bh_exam_attempts?course=eq.' + encodeURIComponent(course) +
              '&passed=is.true&select=id,score,total&order=finished_at.desc&limit=1')
      .then(function (rows) { return (rows && rows[0]) || null; });
  };

  api.cert = {
    issue: function (course, name) {
      var u = api.user();
      if (MODE === 'supabase' && u) {
        return api.examAttempt(course).then(function (att) {
          if (!att) throw new Error('الشهادة بتطلع بعد النجاح في الاختبار النهائي.');
          return api.claimCert(att.id, name);
        }).then(function (c) {
          var cert = {
            cert_no: c.cert_no, user_id: u.id, course: c.course,
            full_name: c.full_name, issued_at: c.issued_at
          };
          var store = read('bh-certs', {});
          store[cert.cert_no] = cert;
          write('bh-certs', store);
          return cert;
        });
      }
      var all = read('bh-certs', {});
      var mine = null;
      Object.keys(all).forEach(function (k) {
        if (all[k].user_id === (u ? u.id : 'guest') && all[k].course === course) mine = all[k];
      });
      if (mine) return Promise.resolve(mine);
      var cert = {
        cert_no: newCertNo(course),
        user_id: u ? u.id : 'guest',
        course: course,
        full_name: name,
        issued_at: new Date().toISOString().slice(0, 10)
      };
      all[cert.cert_no] = cert;
      write('bh-certs', all);
      if (MODE === 'supabase' && u) {
        return sb('/rest/v1/bh_certificates', {
          method: 'POST',
          headers: { 'Prefer': 'resolution=merge-duplicates,return=representation' },
          body: cert
        }).then(function (rows) { return (rows && rows[0]) || cert; }).catch(function () { return cert; });
      }
      return Promise.resolve(cert);
    },
    mine: function () {
      var u = api.user();
      var all = read('bh-certs', {});
      return Object.keys(all).map(function (k) { return all[k]; })
        .filter(function (c) { return c.user_id === (u ? u.id : 'guest'); });
    },
    verify: function (no) {
      no = (no || '').trim().toUpperCase();
      if (!no) return Promise.resolve(null);
      if (MODE === 'supabase') {
        return sb('/rest/v1/bh_certificates?cert_no=eq.' + encodeURIComponent(no) + '&select=*')
          .then(function (rows) { return (rows && rows[0]) || null; })
          .catch(function () { return read('bh-certs', {})[no] || null; });
      }
      return Promise.resolve(read('bh-certs', {})[no] || null);
    }
  };

  window.BH = api;
})(window);
