/* app.js — منصة المراجعات (إعداد MP) */
(function () {
  "use strict";

  var D = window.SITE || { name: "منصة المراجعات", subjects: [] };
  var AR = "٠١٢٣٤٥٦٧٨٩";
  var app = document.getElementById("app");
  var modalRoot = document.getElementById("modal-root");

  function ar(v) { return String(v).replace(/[0-9]/g, function (d) { return AR[+d]; }); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  var I = {
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.6-3.6"></path></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M8 5.2v13.6L19 12z" fill="currentColor" stroke="none"></path></svg>',
    left: '<svg viewBox="0 0 24 24"><path d="M14 6l-6 6 6 6"></path></svg>',
    right: '<svg viewBox="0 0 24 24"><path d="M10 6l6 6-6 6"></path></svg>',
    film: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3"></rect><path d="M3 9h18M8 4v5M16 4v5"></path></svg>',
    book: '<svg viewBox="0 0 24 24"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5z"></path><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H19v3H6.5A2.5 2.5 0 0 1 4 20.5z"></path></svg>',
    share: '<svg viewBox="0 0 24 24"><circle cx="18" cy="5" r="2.6"></circle><circle cx="6" cy="12" r="2.6"></circle><circle cx="18" cy="19" r="2.6"></circle><path d="M8.3 10.7l7.4-4.3M8.3 13.3l7.4 4.3"></path></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"></circle><path d="M12 7.5V12l3 2"></path></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M5 13l4 4 10-10"></path></svg>',
    trophy: '<svg viewBox="0 0 24 24"><path d="M8 4h8v5a4 4 0 0 1-8 0z"></path><path d="M8 5H5v2a3 3 0 0 0 3 3M16 5h3v2a3 3 0 0 1-3 3"></path><path d="M12 13v4M9 20h6"></path></svg>',
    eye: '<svg viewBox="0 0 24 24"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"></path><circle cx="12" cy="12" r="3"></circle></svg>'
  };

  /* ---------- data helpers ---------- */
  function subjectById(id) {
    return D.subjects.filter(function (s) { return s.id === id; })[0] || null;
  }
  function lessonById(s, id) {
    return s.lessons.filter(function (l) { return l.id === id; })[0] || null;
  }
  function examById(s, id) {
    return s.exams.filter(function (e) { return e.id === id; })[0] || null;
  }
  function totals() {
    var lessons = 0, questions = 0, exams = 0;
    D.subjects.forEach(function (s) {
      if (s.soon) return;
      lessons += s.lessons.length;
      exams += s.exams.length;
      s.exams.forEach(function (e) { questions += e.questions.length; });
    });
    return { subjects: D.subjects.length, lessons: lessons, exams: exams, questions: questions };
  }

  /* ---------- header chip ---------- */
  function paintChip() {
    var chip = document.getElementById("userChip");
    if (!chip) return;
    var name = window.Store.name;
    if (name) {
      chip.innerHTML = '<span class="av">' + esc(name.trim().charAt(0)) + '</span><span class="nm">' + esc(name) + "</span>";
      chip.title = "غيّر اسمك";
    } else {
      chip.innerHTML = '<span class="av">؟</span><span class="nm ghost">اكتب اسمك</span>';
      chip.title = "اكتب اسمك";
    }
  }

  /* ---------- name modal ---------- */
  function openNameModal(opts) {
    opts = opts || {};
    var current = window.Store.name || "";
    var required = !!opts.required || !current;   // مفيش خروج من غير اسم
    var sub = required
      ? "اكتب اسمك الأول عشان تدخل الامتحان وتتحفظ درجتك في لوحة الشرف. الاسم بس، من غير باسورد ولا إيميل."
      : "اكتب اسمك بس، من غير باسورد ولا إيميل. بنحفظ درجاتك وبنحطك في لوحة الشرف بالاسم ده.";
    modalRoot.innerHTML =
      '<div class="modal-backdrop"><div class="modal">' +
      "<h3>" + (current ? "غيّر اسمك" : "اسمك إيه؟") + "</h3>" +
      "<p>" + sub + "</p>" +
      '<input id="nameInput" type="text" maxlength="28" placeholder="مثال: معاذ" value="' + esc(current) + '" />' +
      '<div class="name-err" id="nameErr" hidden>لازم تكتب اسمك الأول.</div>' +
      '<div class="modal-actions">' +
      '<button class="btn" id="nameSave" type="button">احفظ وابدأ</button>' +
      (required ? "" : '<button class="btn ghost" id="nameSkip" type="button">إلغاء</button>') +
      "</div>" +
      '<div class="hint">الاسم ده هو اللي هيظهر في لوحة الشرف.</div>' +
      "</div></div>";
    document.body.classList.add("modal-open");
    var input = document.getElementById("nameInput");
    var err = document.getElementById("nameErr");
    input.focus();
    input.select();

    function close() {
      modalRoot.innerHTML = "";
      document.body.classList.remove("modal-open");
    }
    function save() {
      var v = input.value.trim();
      if (!v) {
        err.hidden = false;
        input.classList.add("bad");
        input.focus();
        return;
      }
      window.Store.setName(v);
      paintChip();
      close();
      if (opts.onSave) opts.onSave();
    }
    document.getElementById("nameSave").addEventListener("click", save);
    var skip = document.getElementById("nameSkip");
    if (skip) skip.addEventListener("click", function () {
      close();
      if (opts.onCancel) opts.onCancel();
    });
    input.addEventListener("input", function () { err.hidden = true; input.classList.remove("bad"); });
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") save(); });
  }

  /* ---------- آخر حاجة اتفتحت (كمّل من حيث ما وقفت) ---------- */
  var LAST_KEY = "mp-last-v1";
  function readLast() {
    try { return JSON.parse(localStorage.getItem(LAST_KEY) || "null"); } catch (e) { return null; }
  }
  function saveLast(obj) {
    try { localStorage.setItem(LAST_KEY, JSON.stringify(obj)); } catch (e) {}
  }
  function mmss(sec) {
    sec = Math.max(0, Math.round(sec));
    var m = Math.floor(sec / 60), r = sec % 60;
    return ar(m) + ":" + (r < 10 ? "٠" : "") + ar(r);
  }
  function timingFor(s, lessonId, qnum) {
    var l = null;
    (s.lessons || []).forEach(function (x) { if (x.id === lessonId) l = x; });
    if (!l || !l.timings) return null;
    var v = l.timings[String(qnum)];
    return v == null ? null : v;
  }

  /* ---------- views ---------- */
  function leaderRows(rows, limit) {
    if (!rows.length) {
      return '<div class="empty">لسه محدش عمل امتحان.<br>كن أول واحد يظهر في لوحة الشرف.</div>';
    }
    return '<div class="lb-list">' + rows.slice(0, limit || 8).map(function (r, i) {
      return '<div class="lb-row ' + (i < 3 ? "top" + (i + 1) : "") + '">' +
        '<span class="lb-rank">' + ar(i + 1) + "</span>" +
        '<span><span class="lb-name">' + esc(r.name) + '</span><span class="lb-sub">' + esc(r.subjectName || "") + "</span></span>" +
        '<span class="lb-score">' + ar(r.score) + "<small> من " + ar(r.total) + "</small></span>" +
        "</div>";
    }).join("") + "</div>";
  }

  function hasLesson(s, id) {
    if (!s || !id) return false;
    return (s.lessons || []).some(function (l) { return l.id === id; });
  }

  /* ---------- عدّاد مشاهدات الفيديو ---------- */
  var VIEWS = null;
  var COUNTED = {};
  function viewKey(sid, lid) { return sid + "__" + lid; }
  var VIEWS_OK = false;
  function loadViews(cb) {
    if (VIEWS) { if (cb) cb(); return; }
    window.Store.views().then(function (m) {
      if (m) { VIEWS = m; VIEWS_OK = true; } else { VIEWS = null; VIEWS_OK = false; }
      if (cb) cb();
    });
  }
  function subjectViews(s) {
    var t = 0;
    (s.lessons || []).forEach(function (l) { t += (VIEWS && VIEWS[viewKey(s.id, l.id)]) || 0; });
    return t;
  }
  function paintViews() {
    if (!VIEWS) {
      Array.prototype.forEach.call(document.querySelectorAll(".views-line"), function (x) { x.style.display = "none"; });
      Array.prototype.forEach.call(document.querySelectorAll(".views-badge"), function (x) { x.style.display = "none"; });
      return;
    }
    var el = document.getElementById("viewNum");
    if (el && window.__viewKey) el.textContent = ar(VIEWS[window.__viewKey] || 0);
    Array.prototype.forEach.call(document.querySelectorAll(".views-badge"), function (b) {
      var s = subjectById(b.getAttribute("data-sub"));
      if (s) b.textContent = "مشاهدات: " + ar(subjectViews(s));
    });
  }
  function countView(key) {
    if (!key || COUNTED[key] || !VIEWS_OK) return;
    COUNTED[key] = 1;
    window.Store.bumpView(key);
    VIEWS = VIEWS || {};
    VIEWS[key] = (VIEWS[key] || 0) + 1;
    paintViews();
  }

  function subjectCard(s) {
    var q = 0;
    s.exams.forEach(function (e) { q += e.questions.length; });

    if (s.locked) {
      return '<div class="subject-card locked">' +
        '<div class="sc-top">' +
        '<span class="sc-icon">' + esc(s.letter || s.name.charAt(0)) + "</span>" +
        "<div><h3>" + esc(s.name) + "</h3>" +
        '<div class="sc-meta exam-done">' + esc(s.doneLabel || "الامتحان خلص") + "</div></div>" +
        "</div>" +
        '<p class="sc-desc">' + esc(s.desc) + "</p>" +
        '<div class="sc-cta ghost">المادة مقفولة</div>' +
        "</div>";
    }

    if (s.soon) {
      return '<div class="subject-card soon">' +
        '<div class="sc-top">' +
        '<span class="sc-icon">' + esc(s.letter || s.name.charAt(0)) + "</span>" +
        "<div><h3>" + esc(s.name) + '</h3><div class="sc-meta">قريباً</div></div>' +
        "</div>" +
        '<p class="sc-desc">' + esc(s.desc) + "</p>" +
        '<div class="sc-cta ghost">قريباً</div>' +
        "</div>";
    }

    return '<a class="subject-card" href="#/s/' + s.id + '">' +
      '<div class="sc-top">' +
      '<span class="sc-icon">' + esc(s.letter || s.name.charAt(0)) + "</span>" +
      "<div><h3>" + esc(s.name) + "</h3>" +
      '<div class="sc-meta">' + (s.examDone ? "الامتحان خلص" : (s.lessons.length === 1 ? "درس واحد" : ar(s.lessons.length) + " دروس") +
      (s.exams.length ? " · " + ar(s.exams.length) + " امتحان" : "")) + "</div></div>" +
      "</div>" +
      '<p class="sc-desc">' + esc(s.desc) + "</p>" +
      '<div class="sc-cta"><span>افتح المادة</span>' + I.left + "</div>" +
      '<div class="sc-foot">' + (s.examDone ? '' : '<span class="badge">' + ar(s.lessons.length) + " درس</span>") +
      (q ? '<span class="badge">' + ar(q) + " سؤال</span>" : "") +
      (s.lessons.length ? '<span class="badge views-badge" data-sub="' + s.id + '">مشاهدات: —</span>' : "") + "</div>" +
      "</a>";
  }

  function lastCard() {
    var last = readLast();
    if (!last || !last.href) return "";
    var sub = subjectById(last.subject);
    if (!sub || sub.soon || sub.locked) return "";
    if (last.href.indexOf("/l/") > -1) {
      var lid = last.href.split("/l/")[1].split("/")[0];
      if (!hasLesson(sub, lid)) return "";
    }
    return '<a class="last-card" href="' + esc(last.href) + '">' +
      '<span class="lc-ico">' + I.play + "</span>" +
      '<span class="lc-body"><span class="lc-l">كمّل من مكان م وقفت آخر مرة</span>' +
      '<span class="lc-t">' + esc(last.title) + '</span>' +
      '<span class="lc-s">' + esc(last.subjectName || sub.name) + "</span></span>" +
      '<span class="lc-go">' + I.left + "</span></a>";
  }

  function noticeBox(s) {
    if (!s || !s.notice) return "";
    var n = s.notice;
    var lines = n.lines || [];
    return '<div class="exam-notice">' +
      '<div class="en-head">' + I.book + "<b>" + esc(n.title || "شكل الامتحان") + "</b></div>" +
      '<ul class="en-list">' + lines.map(function (l) { return "<li>" + esc(l) + "</li>"; }).join("") + "</ul>" +
      "</div>";
  }

  function homeView() {
    var t = totals();
    var rows = window.Store.leaderboard(null, 8);
    var visitors = window.Store.visits();

    return '<section class="hero"><div class="wrap">' +
      '<div class="hero-top">' +
      '<span class="eyebrow">' + I.book + " منصة مراجعات وامتحانات المواد</span>" +
      "<h1>المعهد العالي للدراسات المتطورة بالهرم</h1>" +
      '<p class="hero-sub">الفرقة الرابعة — محاسبة</p>' +
      '<p class="lede">اختار المادة من تحت، وهتلاقي كل فيديوهاتها وامتحاناتها على طول.</p>' +
      "</div>" +
      "</div></section>" +

      '<div class="wrap">' +
      noticeBox(subjectById("adv-accounting")) +
      lastCard() +
      '<div class="section-head subjects-head"><h2>المواد</h2><span class="sub">دوس على المادة تفتح لك فيديوهاتها</span></div>' +
      '<div class="subject-grid">' + D.subjects.map(subjectCard).join("") + "</div>" +

      '<div class="stats">' +
      '<div class="stat"><span class="k">' + ar(t.subjects) + '</span><span class="l">مادة</span></div>' +
      '<div class="stat"><span class="k">' + ar(t.lessons) + '</span><span class="l">درس</span></div>' +
      '<div class="stat"><span class="k">' + ar(t.questions) + '</span><span class="l">سؤال</span></div>' +
      '<div class="stat"><span class="k" id="visitsNum">' + ar(visitors) + '</span><span class="l">زائر للمنصة</span></div>' +
      '<div class="stat"><span class="k" id="studentsNum">—</span><span class="l">عدد الطلاب المسجلين</span></div>' +
      "</div>" +

      '<div class="section">' +
      '<div class="section-head"><h2 style="display:flex;align-items:center;gap:8px"><span style="width:20px;height:20px;color:var(--gold)">' + I.trophy + "</span> لوحة الشرف</h2>" +
      '<span class="sub">أعلى الدرجات في الامتحانات</span></div>' +
      '<div class="card" style="padding:6px 18px 14px"><div id="lbBox">' + leaderRows(rows, 8) + "</div></div>" +
      "</div>" +
      "</div>";
  }

  function subjectView(id) {
    var s = subjectById(id);
    if (!s) return notFound();
    if (s.locked) {
      return '<div class="wrap">' +
        '<div class="crumbs"><a href="#/">الرئيسية</a><span class="sep">/</span><span>' + esc(s.name) + "</span></div>" +
        '<div class="page-head"><div>' +
        "<h1>" + esc(s.name) + "</h1>" +
        '<p class="ph-sub exam-done">' + esc(s.doneLabel || "الامتحان خلص") + "</p>" +
        '<p class="ph-sub">' + esc(s.desc) + "</p>" +
        "</div></div>" +
        '<p class="ph-sub" style="margin-top:18px">دروس المادة والفيديوهات اتشالت من المنصة.</p>' +
        "</div>";
    }
    var q = 0;
    s.exams.forEach(function (e) { q += e.questions.length; });

    var coreLessons = s.lessons.filter(function (l) { return !l.solved; });
    var solvedLessons = s.lessons.filter(function (l) { return l.solved; });

    var lessons = coreLessons.map(function (l, i) {
      return '<a class="lesson-row" href="#/s/' + s.id + "/l/" + l.id + '">' +
        '<span class="lesson-num">' + ar(i + 1) + "</span>" +
        "<span><h4>" + esc(l.title) + "</h4>" +
        '<span class="lr-meta">' + esc(l.range) + " · " + esc(l.duration) + (l.questions ? " · " + ar(l.questions) + " سؤال" : "") + "</span></span>" +
        '<span class="lr-play">' + I.play + "</span>" +
        "</a>";
    }).join("");

    var exams = s.exams.map(function (e) {
      return '<a class="exam-card" href="#/s/' + s.id + "/e/" + e.id + '">' +
        '<span class="badge">امتحان</span>' +
        "<h4>" + esc(e.title) + "</h4>" +
        '<div class="sc-meta">' + ar(e.questions.length) + examKind(e) + " · تصحيح فوري</div>" +
        '<div class="sc-foot"><span class="go">ابدأ الامتحان ' + I.left + "</span></div>" +
        "</a>";
    }).join("");

    return '<div class="wrap">' +
      '<div class="crumbs"><a href="#/">الرئيسية</a><span class="sep">/</span><span>' + esc(s.name) + "</span></div>" +
      '<div class="page-head"><div>' +
      "<h1>" + esc(s.name) + "</h1>" +
      '<p class="ph-sub">' + esc(s.longDesc || s.desc) + "</p>" +
      '<div class="chips">' +
      '<span class="chip">' + I.film + (s.lessons.length === 1 ? "درس واحد" : ar(s.lessons.length) + " دروس") + "</span>" +
      (s.exams.length ? '<span class="chip">' + I.check + ar(s.exams.length) + " امتحانات</span>" : "") +
      (q ? '<span class="chip">' + I.book + ar(q) + " سؤال</span>" : "") +
      "</div></div></div>" +

      noticeBox(s) +

      ((s.files && s.files.length)
        ? '<div class="section"><div class="section-head"><h2>ملازم ومذكرات</h2><span class="sub">' + ar(s.files.length) + " ملف</span></div>" +
          '<div class="files-list">' + s.files.map(function (f) {
            return '<a class="file-row" href="' + esc(f.url || "#") + '" target="_blank" rel="noopener">' +
              '<span class="fr-ico">' + I.book + "</span>" +
              '<span class="fr-body"><span class="fr-t">' + esc(f.title || "ملف") + "</span>" +
              (f.size ? '<span class="fr-s">' + esc(f.size) + "</span>" : "") + "</span>" +
              '<span class="fr-dl">تحميل</span></a>';
          }).join("") + "</div></div>"
        : "") +

      '<div class="section">' +
      '<div class="section-head"><h2>الدروس</h2><span class="sub">' + ar(s.lessons.length) + " درس</span></div>" +
      '<label class="search-field" style="max-width:420px">' + I.search +
      '<input id="lessonFilter" type="search" placeholder="دوّر على درس في المادة…" autocomplete="off" /></label>' +
      '<div class="lesson-list" id="lessonList">' + lessons + "</div>" +
      "</div>" +

      (solvedLessons.length
        ? '<div class="section">' +
          '<div class="section-head"><h2>مسائل محلولة</h2><span class="sub">' + ar(solvedLessons.length) + " درس</span></div>" +
          '<div class="lesson-list">' + solvedLessons.map(function (l, i) {
            return '<a class="lesson-row" href="#/s/' + s.id + "/l/" + l.id + '">' +
              '<span class="lesson-num">' + ar(i + 1) + "</span>" +
              "<span><h4>" + esc(l.title) + "</h4>" +
              '<span class="lr-meta">' + esc(l.range) + " · " + esc(l.duration) + "</span></span>" +
              '<span class="lr-play">' + I.play + "</span></a>";
          }).join("") + "</div></div>"
        : "") +

      (s.exams.length
        ? '<div class="section">' +
          '<div class="section-head"><h2>الامتحانات</h2><span class="sub">تصحيح أوتوماتيك ودرجة بتتحفظ</span></div>' +
          '<div class="exam-grid">' + exams + "</div>" +
          "</div>"
        : '<div class="section">' +
          '<div class="section-head"><h2>الامتحانات</h2><span class="sub">قريب</span></div>' +
          '<div class="empty">امتحانات المادة هتنزل هنا أول ما الأسئلة تجهز.</div>' +
          "</div>") +
      "</div>";
  }

  /* ---------- شرح مكتوب (ملزمة) ---------- */
  function notesBlock(l) {
    return '<div class="notes">' + (l.notes || []).map(function (b) {
      if (typeof b === "string") return '<p class="n-p">' + esc(b) + "</p>";
      var out = "";
      if (b.h) out += '<h3 class="n-h">' + esc(b.h) + "</h3>";
      if (b.p) out += '<p class="n-p">' + esc(b.p) + "</p>";
      if (b.items && b.items.length) {
        out += '<div class="n-items">' + b.items.map(function (it) {
          return '<div class="n-item">' +
            '<div class="n-q"><span class="n-n">' + esc(it.n || "") + "</span>" + esc(it.q) + "</div>" +
            (it.opts && it.opts.length ? '<div class="n-opts">' + it.opts.map(function (o, i) {
              var ok = it.ai === i + 1;
              return '<div class="n-opt' + (ok ? " n-opt-c" : "") + '">' +
                '<span class="n-opt-k">' + (ok ? "\u2714" : esc("\u0623\u0628\u062c\u062f"[i] || "")) + "</span>" +
                '<span class="n-opt-t">' + esc(o) + "</span></div>";
            }).join("") + "</div>" : "") +
            (it.a ? '<div class="n-a"><b>' + esc(it.a) + "</b></div>" : "") +
            (it.why ? '<div class="n-why">' + esc(it.why) + "</div>" : "") +
            "</div>";
        }).join("") + "</div>";
      }
      if (b.steps && b.steps.length) {
        out += '<ol class="n-steps">' + b.steps.map(function (st) {
          return "<li>" + esc(st) + "</li>";
        }).join("") + "</ol>";
      }
      if (b.table && b.table.length) {
        out += '<div class="n-table-wrap"><table class="n-table"><thead><tr>' +
          (b.head || []).map(function (h) { return "<th>" + esc(h) + "</th>"; }).join("") +
          "</tr></thead><tbody>" + b.table.map(function (row) {
            return "<tr>" + row.map(function (c) { return "<td>" + esc(c) + "</td>"; }).join("") + "</tr>";
          }).join("") + "</tbody></table></div>";
      }
      return out;
    }).join("") + "</div>";
  }

  function lessonView(sid, lid, startSec) {
    var s = subjectById(sid);
    if (!s) return notFound();
    var idx = -1;
    s.lessons.forEach(function (l, i) { if (l.id === lid) idx = i; });
    if (idx < 0) return notFound();
    var l = s.lessons[idx];
    var prev = s.lessons[idx - 1], next = s.lessons[idx + 1];

    window.__viewKey = viewKey(s.id, l.id);
    var hasNotes = !!(l.notes && l.notes.length);
    var base = "https://www.youtube.com/embed/" + esc(l.youtube) + "?rel=0&modestbranding=1&enablejsapi=1";
    var startAt = Math.max(0, Math.round(startSec || 0));
    var ytId = l.youtube && !/^https?:\/\/[^\s]+\.(mp4|webm|m4v|mov)$/i.test(l.youtube) ? l.youtube : "";
    var videoSrc = ytId ? "" : (l.video || "");
    var hasVideo = !!(ytId || videoSrc);
    var player = videoSrc
      ? '<div class="player"><video id="mpVideo" controls playsinline preload="metadata" src="' + esc(videoSrc) + '"></video></div>'
      : ytId
      ? '<div class="player"><iframe id="ytPlayer" data-base="' + base + '" src="' + base + (startAt ? "&start=" + startAt : "") +
        '" title="' + esc(l.title) +
        '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>'
      : hasNotes ? ""
      : '<div class="player"><div class="ph"><span class="ph-chip">' + esc(l.duration) + '</span>' +
        '<div class="ph-inner"><div class="ph-play">' + I.play + "</div>" +
        '<div class="ph-title">' + esc(l.title) + "</div>" +
        '<div class="ph-note">' + esc(l.range) + " — الفيديو هيتحط هنا أول ما يترفع على يوتيوب.</div>" +
        "</div></div></div>";

    var side = s.lessons.map(function (x, i) {
      return '<a class="side-item' + (x.id === l.id ? " active" : "") + '" href="#/s/' + s.id + "/l/" + x.id + '">' +
        '<span class="si-n">' + ar(i + 1) + "</span><span>" + esc(x.title) + "</span></a>";
    }).join("");

    var nav = '<div class="nav-pair">' +
      (prev
        ? '<a class="nav-btn" href="#/s/' + s.id + "/l/" + prev.id + '"><span style="width:16px;height:16px;color:var(--accent)">' + I.right + "</span>" +
          '<span><span class="nb-l">الدرس السابق</span><span class="nb-t">' + esc(prev.title) + "</span></span></a>"
        : '<span class="nav-btn disabled"><span style="width:16px;height:16px">' + I.right + '</span><span><span class="nb-l">الدرس السابق</span><span class="nb-t">مفيش</span></span></span>') +
      (next
        ? '<a class="nav-btn next" href="#/s/' + s.id + "/l/" + next.id + '"><span><span class="nb-l">الدرس التالي</span><span class="nb-t">' + esc(next.title) + "</span></span>" +
          '<span style="width:16px;height:16px;color:var(--accent)">' + I.left + "</span></a>"
        : '<a class="nav-btn next" href="#/s/' + s.id + '"><span><span class="nb-l">خلصت الجزء ده</span><span class="nb-t">امتحن نفسك</span></span>' +
          '<span style="width:16px;height:16px;color:var(--accent)">' + I.left + "</span></a>") +
      "</div>";

    /* الترتيب بالتوقيت نفسه مش برقم السؤال (ترتيب الملزمة فيه ١٨ قبل ٨) */
    var tKeys = hasVideo ? Object.keys(l.timings || {}).sort(function (a, b) { return l.timings[a] - l.timings[b]; }) : [];
    var index = tKeys.length
      ? '<div class="q-index"><h4>الأسئلة في الفيديو</h4>' +
        '<div class="qi-grid">' + tKeys.map(function (k) {
          return '<button class="qi" type="button" data-sec="' + Math.round(l.timings[k]) + '">' +
            '<span class="qi-n">' + ar(k) + '</span><span class="qi-t">' + mmss(l.timings[k]) + "</span></button>";
        }).join("") + "</div></div>"
      : "";

    var shareUrl = "https://wa.me/?text=" + encodeURIComponent(l.title + " — " + s.name + "\n" +
      "https://moaazpaligh156-jpg.github.io/reviews/#/s/" + s.id + "/l/" + l.id);
    var share = '<div class="lesson-tools"><a class="btn ghost sm" href="' + shareUrl + '" target="_blank" rel="noopener">' +
      I.share + " شارك الدرس</a></div>";

    return '<div class="wrap">' +
      '<div class="crumbs"><a href="#/">الرئيسية</a><span class="sep">/</span>' +
      '<a href="#/s/' + s.id + '">' + esc(s.name) + '</a><span class="sep">/</span><span>' + esc(l.title) + "</span></div>" +
      '<div class="lesson-grid">' +
      "<div>" + player + (hasVideo ? '<div class="views-line">المشاهدات: <b id="viewNum">—</b></div>' : "") + index +
      '<h1 class="lesson-title">' + esc(l.title) + "</h1>" +
      '<p class="lesson-sub">' + esc(l.range) + " · " + esc(l.duration) + (l.questions ? " · " + ar(l.questions) + " سؤال" : "") + "</p>" +
      share + nav +
      (hasNotes ? notesBlock(l) : "") + qaBlock(l) + "</div>" +
      '<aside class="card side-card"><h4>دروس ' + esc(s.name) + "</h4>" +
      '<div class="side-list">' + side + "</div>" +
      '<a class="btn ghost sm" style="width:100%;margin-top:14px" href="#/s/' + s.id + '">كل دروس المادة</a>' +
      "</aside></div></div>";
  }

  /* ---------- أسئلة الطلبة + الأسئلة والأجوبة ---------- */
  function qaBlock(l) {
    var faq = (l.faq || []).filter(function (f) { return f && f.q && f.a; });
    var faqHtml = faq.length
      ? '<div class="faq"><h4>أسئلة وأجوبة</h4>' + faq.map(function (f) {
          return '<div class="faq-item"><div class="faq-q">' + esc(f.q) + '</div><div class="faq-a">' + esc(f.a) + "</div></div>";
        }).join("") + "</div>"
      : "";

    return '<section class="qa">' +
      '<div class="qa-form">' +
      "<h4>مش فاهم حاجة؟</h4>" +
      '<p class="qa-sub">اكتب سؤالك هنا، وهنرد عليه تحت الفيديو ده عشان كل الناس تستفيد.</p>' +
      '<textarea id="qaText" maxlength="600" rows="3" placeholder="اكتب سؤالك…"></textarea>' +
      '<div class="qa-actions"><button class="btn" id="qaSend" type="button">ابعت السؤال</button>' +
      '<span class="qa-msg" id="qaMsg" hidden></span></div>' +
      "</div>" + faqHtml + "</section>";
  }

  /* ---------- exam ---------- */
  var examRun = null;
  var lastResult = null;

  var attemptsDone = {};

  function doneView(s, e, a) {
    var pct = a.pct != null ? a.pct : Math.round((a.score / a.total) * 100);
    var msg = pct >= 90 ? "ماشاء الله، شغل ممتاز" : pct >= 75 ? "كويس جدًا، فاضل شوية صغيرة" : pct >= 50 ? "نص الطريق — راجع الفيديو تاني" : "مش مشكلة، اسمع الشرح مرة كمان";
    return '<div class="wrap"><div class="exam-wrap">' +
      '<div class="crumbs"><a href="#/">الرئيسية</a><span class="sep">/</span>' +
      '<a href="#/s/' + s.id + '">' + esc(s.name) + '</a><span class="sep">/</span><span>' + esc(e.title) + "</span></div>" +
      '<div class="card result-card">' +
      '<div class="done-chip">خلصت الامتحان ده</div>' +
      '<div class="score-ring" style="--p:' + pct + '"><span class="sr-in"><span class="sr-big">' + ar(a.score) + '</span><span class="sr-of">من ' + ar(a.total) + "</span></span></div>" +
      '<h2 class="result-title">' + msg + "</h2>" +
      '<p class="result-sub">' + esc(e.title) + " · درجة محفوظة باسم " + esc(a.name || window.Store.name) + "</p>" +
      '<p class="result-note">الامتحان بيتعمل مرة واحدة بس لكل اسم، عشان محدش يحل الأول ويشوف الإجابات ويرجع يعيد. درجتك ظاهرة في لوحة الشرف.</p>' +
      '<div class="result-actions"><a class="btn ghost" href="#/s/' + s.id + '">رجّع للمادة</a>' +
      (hasLesson(s, e.lessonId) ? '<a class="btn" href="#/s/' + s.id + '/l/' + e.lessonId + '">راجع الدرس</a>' : "") +
      "</div></div></div></div>";
  }

  var checkedAttempts = {};

  function examKind(e) {
    var qs = e.questions || [];
    var hasMcq = qs.some(function (q) { return q.type === "mcq"; });
    var hasTf = qs.some(function (q) { return q.type !== "mcq"; });
    if (hasMcq && hasTf) return " سؤال (صح/غلط واختيار من متعدد)";
    if (hasMcq) return " سؤال اختيار من متعدد";
    return " سؤال صح / غلط";
  }

  function examKeyOf(sid, eid) { return sid + "/" + eid; }

  function shuffleArr(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* بيجهّز نسخة العرض: ترتيب عشوائي للأسئلة والاختيارات، والإجابة الصح بتتحرك معاها */
  function buildExamView(e) {
    var items = e.questions.slice();
    if (e.shuffle) items = shuffleArr(items);
    return items.map(function (q) {
      if (q.type === "mcq") {
        var opts = (q.options || []).map(function (t, i) { return { t: t, ok: i === q.answerIdx }; });
        if (e.shuffle) opts = shuffleArr(opts);
        var correct = 0;
        opts.forEach(function (o, i) { if (o.ok) correct = i; });
        return { q: q, opts: opts, correct: correct };
      }
      return { q: q, correct: q.answer ? 1 : 0 };
    });
  }

  function examView(sid, eid) {
    var s = subjectById(sid);
    if (!s) return notFound();
    var e = examById(s, eid);
    if (!e) return notFound();

    var key = examKeyOf(sid, eid);
    var name = window.Store.name;

    /* خلص الامتحان قبل كده (بالاسم ده)؟ نعرض درجته وبس */
    var known = attemptsDone[key] || window.Store.cachedAttempt(key, name);
    if (known && !e.retake) {
      examRun = { s: s, e: e, answers: {}, submitted: true };
      lastResult = known;
      return doneView(s, e, known);
    }

    /* نتأكد من السيرفر الأول (مش من المتصفح بس) */
    if (name && !checkedAttempts[key] && !e.retake) {
      checkedAttempts[key] = true;
      setTimeout(function () {
        window.Store.fetchAttempt(key, name).then(function (row) {
          if (row) attemptsDone[key] = row;
          if (location.hash.indexOf("/s/" + sid + "/e/" + eid) > -1) render();
        });
      }, 0);
      return '<div class="wrap"><div class="exam-wrap">' +
        '<div class="empty">بنتأكد من درجتك…</div></div></div>';
    }

    var hasMcq = e.questions.some(function (q) { return q.type === "mcq"; });
    var view = buildExamView(e);
    examRun = { s: s, e: e, view: view, answers: {}, submitted: false };
    lastResult = null;

    var qs = view.map(function (item, i) {
      var opts = item.q.type === "mcq"
        ? item.opts.map(function (o, oi) {
            return '<button class="opt" type="button" data-a="' + oi + '">' + esc(o.t) + "</button>";
          }).join("")
        : '<button class="opt" type="button" data-a="1">صح</button>' +
          '<button class="opt" type="button" data-a="0">غلط</button>';
      return '<div class="q-card" data-q="' + i + '">' +
        '<div class="q-head"><span class="q-num">سؤال ' + ar(i + 1) + "</span></div>" +
        '<div class="q-text">' + esc(item.q.text) + "</div>" +
        '<div class="q-opts' + (item.q.type === "mcq" ? " mcq" : "") + '">' + opts + "</div></div>";
    }).join("");

    return '<div class="wrap"><div class="exam-wrap">' +
      '<div class="crumbs"><a href="#/">الرئيسية</a><span class="sep">/</span>' +
      '<a href="#/s/' + s.id + '">' + esc(s.name) + '</a><span class="sep">/</span><span>' + esc(e.title) + "</span></div>" +
      '<div class="page-head"><div><h1>' + esc(e.title) + "</h1>" +
      '<p class="ph-sub">' + ar(e.questions.length) + examKind(e) + ". جاوب اللي تعرفه، والباقي راجعه من الفيديو بعدين — التصحيح فوري.</p></div></div>" +
      '<div class="exam-top"><div class="progress"><span id="progBar" style="width:0%"></span></div>' +
      '<span class="progress-label" id="progLabel">٠ من ' + ar(e.questions.length) + "</span></div>" +
      '<div id="questions">' + qs + "</div>" +
      '<div class="exam-submit"><span class="es-l" id="submitHint">لسه مبدءتش</span>' +
      '<button class="btn" id="submitExam" type="button">صحّح الامتحان</button></div>' +
      "</div></div>";
  }

  function answerQuestion(card, val) {
    if (!examRun || examRun.submitted) return;
    var i = +card.getAttribute("data-q");
    examRun.answers[i] = val;
    card.classList.add("answered");
    Array.prototype.forEach.call(card.querySelectorAll(".opt"), function (b) {
      b.classList.toggle("on", +b.getAttribute("data-a") === val);
    });
    var total = examRun.view.length;
    var done = Object.keys(examRun.answers).length;
    var bar = document.getElementById("progBar");
    var label = document.getElementById("progLabel");
    var hint = document.getElementById("submitHint");
    if (bar) bar.style.width = (done / total) * 100 + "%";
    if (label) label.textContent = ar(done) + " من " + ar(total);
    if (hint) hint.textContent = done === total ? "جاوبت كل الأسئلة" : "فاضل " + ar(total - done) + " سؤال";
  }

  function submitExam() {
    if (!examRun) return;
    var e = examRun.e;
    var total = examRun.view.length;
    var done = Object.keys(examRun.answers).length;
    if (done < total) {
      var ok = window.confirm("فاضل " + ar(total - done) + " سؤال مش مجاوب. تحب تصحح كده؟");
      if (!ok) return;
    }
    var score = 0;
    examRun.view.forEach(function (item, i) {
      var a = examRun.answers[i];
      if (a === undefined) return;
      if (a === item.correct) score++;
    });
    examRun.submitted = true;
    lastResult = { score: score, total: total };

    function persist() {
      var key = examKeyOf(examRun.s.id, e.id);
      var payload = {
        name: window.Store.name,
        subject: examRun.s.id,
        subjectName: examRun.s.name,
        exam: e.id,
        examTitle: e.title,
        lesson: e.lessonId || "",
        score: score,
        total: total,
        pct: Math.round((score / total) * 100)
      };
      window.Store.saveAttempt(key, payload).then(function () {
        window.Store.saveScore(payload);
        attemptsDone[key] = payload;
        renderResult();
      }).catch(function (err) {
        /* السيرفر رفض = الامتحان متسجل قبل كده بالاسم ده */
        if (e.retake) { renderResult(); return; }
        window.Store.fetchAttempt(key, window.Store.name).then(function (row) {
          if (row) attemptsDone[key] = row;
          render();
        });
      });
    }

    if (!window.Store.name) {
      openNameModal({ required: true, onSave: persist });
    } else {
      persist();
    }
  }

  function correctText(w) {
    if (w.q.type === "mcq" && w.item && w.item.opts) {
      return w.item.opts[w.item.correct] ? w.item.opts[w.item.correct].t : "";
    }
    return w.q.answer ? "صح" : "غلط";
  }
  function mineText(w) {
    if (w.q.type === "mcq" && w.item && w.item.opts) {
      return w.item.opts[w.mine] ? w.item.opts[w.mine].t : "";
    }
    return w.mine ? "صح" : "غلط";
  }

  function renderResult() {
    var r = lastResult, e = examRun.e, s = examRun.s;
    var pct = Math.round((r.score / r.total) * 100);
    var msg = pct >= 90 ? "ماشاء الله، شغل ممتاز" : pct >= 75 ? "كويس جدًا، فاضل شوية صغيرة" : pct >= 50 ? "نص الطريق — راجع الفيديو تاني" : "مش مشكلة، اسمع الشرح مرة كمان وجرب تاني";
    var wrong = [];
    (examRun.view || []).forEach(function (item, i) {
      var a = examRun.answers[i];
      if (a === item.correct) return;
      wrong.push({ q: item.q, mine: a, item: item });
    });

    var review = "";
    if (wrong.length) {
      review = '<div class="review"><div class="section-head"><h2 style="font-size:17px">اللي محتاج تراجعه (' + ar(wrong.length) + ")</h2></div>" +
        wrong.map(function (w) {
          return '<div class="review-item"><span class="rv-mark no">✕</span><div class="rv-body">' +
            '<div class="rv-q">سؤال ' + ar(w.q.n) + " — " + esc(w.q.text) + "</div>" +
            '<div class="rv-a">الإجابة الصح: <b>' + esc(correctText(w)) + "</b>" +
            (w.mine === undefined ? " · سيبتها فاضية" : " · إجابتك: " + esc(mineText(w))) +
            (w.q.idea ? " · " + esc(w.q.idea) : "") + "</div>" +
            (w.q.note ? '<div class="q-note">' + esc(w.q.note) + "</div>" : "") +
            (function () {
              if (s.id !== "adv-accounting" || w.q.n == null) return "";
              var t = timingFor(s, e.lessonId, w.q.n);
              if (t == null || !hasLesson(s, e.lessonId)) return "";
              return '<a class="rv-watch" href="#/s/' + s.id + "/l/" + e.lessonId + "/t/" + Math.round(t) + '">' +
                I.play + " شوف الشرح · " + mmss(t) + "</a>";
            })() +
            "</div></div>";
        }).join("") + "</div>";
    } else {
      review = '<div class="review"><div class="empty" style="border-color:var(--accent-tint-2);background:var(--accent-tint);color:var(--accent)">كل الإجابات صح. تمام</div></div>';
    }

    app.innerHTML = '<div class="wrap"><div class="exam-wrap">' +
      '<div class="card result-card">' +
      '<div class="score-ring" style="--p:' + pct + '"><span class="sr-in"><span class="sr-big">' + ar(r.score) + '</span><span class="sr-of">من ' + ar(r.total) + "</span></span></div>" +
      '<h2 class="result-title">' + msg + "</h2>" +
      '<p class="result-sub">جاوبت ' + ar(r.score) + " من " + ar(r.total) + " في " + esc(e.title) +
      (window.Store.name ? " · اتحفظت باسم " + esc(window.Store.name) : "") + "</p>" +
      '<div class="result-actions">' +
      '<a class="btn ghost" href="#/s/' + s.id + '">رجّع للمادة</a>' +
      (hasLesson(s, e.lessonId) ? '<a class="btn" href="#/s/' + s.id + '/l/' + e.lessonId + '">راجع الدرس</a>' : "") +
      (e.retake ? '<button class="btn" id="retakeExam" type="button">حلّه تاني</button>' : "") +
      "</div>" +
      (e.retake
        ? '<p class="result-note">الامتحان ده تقدر تحله كذا مرة — الترتيب بيتغير كل مرة ودرجتك الأخيرة هي اللي بتتحفظ.</p>'
        : '<p class="result-note">الامتحان بيتعمل مرة واحدة بس لكل اسم.</p>') + "</div>" + review +
      "</div></div>";
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ---------- search ---------- */
  function searchView(q) {
    q = (q || "").trim();
    var norm = function (t) { return String(t || "").toLowerCase(); };
    var rows = [];
    D.subjects.forEach(function (s) {
      if (norm(s.name).indexOf(norm(q)) >= 0 && q) {
        rows.push({ t: s.name, s: "مادة · " + ar(s.lessons.length) + " دروس", href: "#/s/" + s.id, icon: I.book });
      }
      s.lessons.forEach(function (l) {
        if (!q || norm(l.title).indexOf(norm(q)) >= 0 || norm(s.name).indexOf(norm(q)) >= 0) {
          rows.push({ t: l.title, s: s.name + " · " + l.range, href: "#/s/" + s.id + "/l/" + l.id, icon: I.play });
        }
      });
      s.exams.forEach(function (e) {
        if (q && (norm(e.title).indexOf(norm(q)) >= 0)) {
          rows.push({ t: e.title, s: s.name + " · " + ar(e.questions.length) + " سؤال", href: "#/s/" + s.id + "/e/" + e.id, icon: I.check });
        }
      });
    });

    var list = q
      ? (rows.length
        ? '<div class="search-results">' + rows.map(function (r) {
            return '<a class="result-row" href="' + r.href + '"><span class="rr-icon">' + r.icon + "</span>" +
              "<span><span class=\"rr-t\">" + esc(r.t) + '</span><span class="rr-s">' + esc(r.s) + "</span></span></a>";
          }).join("") + "</div>"
        : '<div class="empty" style="margin-top:16px">مفيش نتايج لـ «' + esc(q) + '». جرب كلمة تانية.</div>')
      : '<div class="empty" style="margin-top:16px">اكتب اسم درس أو مادة فوق.</div>';

    return '<div class="wrap">' +
      '<div class="crumbs"><a href="#/">الرئيسية</a><span class="sep">/</span><span>بحث</span></div>' +
      '<div class="page-head"><div><h1>دوّر في كل المواد</h1>' +
      '<p class="ph-sub">اكتب أي حاجة من اسم الدرس أو المادة.</p></div></div>' +
      '<form id="searchForm" style="margin-top:18px;max-width:560px">' +
      '<label class="search-field">' + I.search +
      '<input id="searchInput" type="search" placeholder="دوّر على درس أو سؤال…" value="' + esc(q) + '" autocomplete="off" /></label>' +
      "</form>" + list + "</div>";
  }

  function notFound() {
    return '<div class="wrap"><div class="empty" style="margin-top:40px">الصفحة دي مش موجودة. <a href="#/" style="color:var(--accent);font-weight:600">رجّع للرئيسية</a></div></div>';
  }

  /* ---------- router ---------- */
  function parseHash() {
    var h = (location.hash || "#/").replace(/^#/, "");
    var parts = h.split("/").filter(Boolean);
    return parts;
  }

  function render() {
    var p = parseHash();

    /* مفيش امتحان من غير اسم */
    if (p[0] === "s" && p[2] === "e" && !window.Store.name) {
      examRun = null;
      lastResult = null;
      openNameModal({ required: true, onSave: function () { render(); } });
      return;
    }

    var html;
    if (p.length === 0) html = homeView();
    else if (p[0] === "search") html = searchView(decodeURIComponent(p[1] || ""));
    else if (p[0] === "s" && p[1] && p[2] === "l" && p[3]) html = lessonView(p[1], p[3], p[4] === "t" ? +p[5] : 0);
    else if (p[0] === "s" && p[1] && p[2] === "e" && p[3]) html = examView(p[1], p[3]);
    else if (p[0] === "s" && p[1]) html = subjectView(p[1]);
    else html = notFound();

    app.innerHTML = html;
    document.body.setAttribute("data-route", p.length ? p[0] : "home");
    window.scrollTo(0, 0);
    paintChip();
    bind();
    hydrate();
  }

  function hydrate() {
    if (!document.getElementById("lbBox")) return;
    window.Store.fetchLeaderboard(null, 8).then(function (rows) {
      var box = document.getElementById("lbBox");
      if (box) box.innerHTML = leaderRows(rows, 8);
    }).catch(function () {});
    window.Store.fetchVisits().then(function (n) {
      var el = document.getElementById("visitsNum");
      if (el) el.textContent = ar(n);
    }).catch(function () {});
    window.Store.fetchStudentsCount().then(function (n) {
      var el = document.getElementById("studentsNum");
      if (el) el.textContent = ar(n);
    }).catch(function () {});
  }

  function sendQuestion() {
    var box = document.getElementById("qaText");
    var msg = document.getElementById("qaMsg");
    var btn = document.getElementById("qaSend");
    if (!box || !msg) return;
    var text = box.value.trim();
    if (text.length < 3) {
      msg.hidden = false;
      msg.className = "qa-msg bad";
      msg.textContent = "اكتب سؤالك الأول.";
      box.focus();
      return;
    }
    if (!window.Store.name) {
      openNameModal({ required: true, onSave: function () { sendQuestion(); } });
      return;
    }
    var s = subjectById(parseHash()[1]);
    var l = null;
    if (s) {
      s.lessons.forEach(function (x) { if (location.hash.indexOf("/l/" + x.id) > -1) l = x; });
    }
    msg.hidden = false;
    msg.className = "qa-msg";
    msg.textContent = "بنبعت…";
    if (btn) btn.disabled = true;
    window.Store.askQuestion({
      subject: s ? s.id : "",
      subjectName: s ? s.name : "",
      lesson: l ? l.id : "",
      lessonTitle: l ? l.title : "",
      text: text
    }).then(function () {
      box.value = "";
      msg.className = "qa-msg ok";
      msg.textContent = "وصلنا سؤالك، هنجاوب عليه قريب 🤍";
      if (btn) btn.disabled = false;
    }).catch(function () {
      msg.className = "qa-msg bad";
      msg.textContent = "مش عارفين نبعت دلوقتي. جرّب تاني بعد شوية.";
      if (btn) btn.disabled = false;
    });
  }

  function bind() {
    var heroForm = document.getElementById("heroSearch");
    if (heroForm) {
      heroForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var v = document.getElementById("heroSearchInput").value.trim();
        location.hash = "#/search" + (v ? "/" + encodeURIComponent(v) : "");
      });
    }
    var sForm = document.getElementById("searchForm");
    if (sForm) {
      sForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var v = document.getElementById("searchInput").value.trim();
        location.hash = "#/search" + (v ? "/" + encodeURIComponent(v) : "");
      });
    }
    var filter = document.getElementById("lessonFilter");
    if (filter) {
      filter.addEventListener("input", function () {
        var v = filter.value.trim().toLowerCase();
        Array.prototype.forEach.call(document.querySelectorAll("#lessonList .lesson-row"), function (row) {
          row.style.display = !v || row.textContent.toLowerCase().indexOf(v) >= 0 ? "" : "none";
        });
      });
    }
    var qiButtons = document.querySelectorAll(".qi");
    Array.prototype.forEach.call(qiButtons, function (b) {
      b.addEventListener("click", function () {
        var sec = +b.getAttribute("data-sec") || 0;
        var f = document.getElementById("ytPlayer");
        if (f) {
          f.src = f.getAttribute("data-base") + "&start=" + sec + "&autoplay=1";
          f.scrollIntoView({ block: "center", behavior: "smooth" });
          return;
        }
        var v = document.getElementById("mpVideo");
        if (v) {
          try { v.currentTime = sec; v.play(); } catch (e) {}
          v.scrollIntoView({ block: "center", behavior: "smooth" });
        }
      });
    });

    /* عدّاد المشاهدات: mp4 + يوتيوب */
    var mpv = document.getElementById("mpVideo");
    if (mpv) {
      mpv.addEventListener("play", function () { countView(window.__viewKey); }, { once: true });
    }
    var ytf = document.getElementById("ytPlayer");
    if (ytf) {
      var ping = function () {
        try { ytf.contentWindow.postMessage(JSON.stringify({ event: "listening", id: "mpv" }), "*"); } catch (e) {}
      };
      ytf.addEventListener("load", ping);
      setTimeout(ping, 1200);
      setTimeout(ping, 3000);
    }
    loadViews(paintViews);

    /* سجّل آخر حاجة اتفتحت */
    var p = parseHash();
    if (p[0] === "s" && p[1] && p[2] === "l" && p[3]) {
      var sub = subjectById(p[1]);
      if (sub) {
        var les = null;
        (sub.lessons || []).forEach(function (x) { if (x.id === p[3]) les = x; });
        if (les) saveLast({ href: location.hash, title: les.title, subject: p[1], subjectName: sub.name, at: Date.now() });
      }
    } else if (p[0] === "s" && p[1] && p[2] === "e" && p[3]) {
      var sub2 = subjectById(p[1]);
      if (sub2) {
        var ex = examById(sub2, p[3]);
        if (ex) saveLast({ href: location.hash, title: ex.title, subject: p[1], subjectName: sub2.name, at: Date.now() });
      }
    }

    var qaSend = document.getElementById("qaSend");
    if (qaSend) {
      qaSend.addEventListener("click", function () {
        sendQuestion();
      });
    }
    var sub = document.getElementById("submitExam");
    if (sub) sub.addEventListener("click", submitExam);
    var retry = document.getElementById("retryExam");
    if (retry) {
      retry.addEventListener("click", function () {
        render();
      });
    }
    var retake = document.getElementById("retakeExam");
    if (retake) {
      retake.addEventListener("click", function () {
        if (examRun) attemptsDone[examKeyOf(examRun.s.id, examRun.e.id)] = null;
        lastResult = null;
        render();
      });
    }
  }

  document.addEventListener("click", function (ev) {
    var opt = ev.target.closest ? ev.target.closest(".opt") : null;
    if (opt) {
      var card = opt.closest(".q-card");
      if (card) answerQuestion(card, +opt.getAttribute("data-a"));
      return;
    }
    if (ev.target.closest && ev.target.closest("#userChip")) {
      openNameModal({});
    }
  });

  window.addEventListener("message", function (e) {
    if (!window.__viewKey || String(e.origin).indexOf("youtube") < 0) return;
    var d = e.data;
    if (typeof d === "string") { try { d = JSON.parse(d); } catch (x) { return; } }
    if (!d) return;
    if (d.event === "onStateChange" && d.info === 1) { countView(window.__viewKey); return; }
    if (d.event === "infoDelivery" && d.info && (d.info.currentTime || 0) > 1) countView(window.__viewKey);
  });

  window.addEventListener("hashchange", render);

  /* boot */
  window.Store.bumpVisits();
  paintChip();
  render();

  if (!window.Store.name) {
    setTimeout(function () {
      if (!window.Store.name && !document.querySelector(".modal-backdrop")) openNameModal({ required: true });
    }, 700);
  }
})();
