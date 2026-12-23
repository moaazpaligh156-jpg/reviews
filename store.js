/* store.js — الاسم + الدرجات + عدّاد الزوار
   بيشتغل على Firebase لو firebase-config.js فيه إعدادات، وغير كده بيشتغل محلي (localStorage).
*/
(function () {
  var KEY = "mp-platform-v1";
  var SESSION = "mp-session-v1";

  function readLocal() {
    try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; }
  }
  function writeLocal(v) {
    try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {}
  }

  var state = Object.assign({ name: "", scores: [], visits: 0 }, readLocal());
  var db = null;

  function remote() {
    try {
      if (!window.FIREBASE || !window.firebase || !window.firebase.firestore) return null;
      if (!db) {
        window.firebase.initializeApp(window.FIREBASE);
        db = window.firebase.firestore();
      }
      return db;
    } catch (e) { return null; }
  }

  var Store = {
    get name() { return state.name; },
    get isRemote() { return !!remote(); },

    setName: function (n) {
      state.name = String(n || "").trim();
      writeLocal(state);
      var d = remote();
      if (d) {
        try {
          d.collection("students").add({
            name: state.name,
            at: window.firebase.firestore.FieldValue.serverTimestamp()
          }).catch(function () {});
        } catch (e) {}
      }
    },

    saveScore: function (rec) {
      var row = Object.assign({
        name: state.name,
        pct: Math.round((rec.score / rec.total) * 100),
        at: new Date().toISOString()
      }, rec);
      state.scores.push(row);
      writeLocal(state);
      var d = remote();
      if (d) {
        try {
          d.collection("scores").add({
            name: row.name,
            subject: row.subject,
            subjectName: row.subjectName || "",
            exam: row.exam,
            examTitle: row.examTitle || "",
            score: row.score,
            total: row.total,
            pct: row.pct,
            at: window.firebase.firestore.FieldValue.serverTimestamp()
          }).catch(function () {});
        } catch (e) {}
      }
    },

    /* ---------- محاولة الامتحان: مرة واحدة بس لكل اسم ---------- */
    attemptId: function (examKey, name) {
      return encodeURIComponent(examKey) + "__" + encodeURIComponent(String(name || "").trim());
    },

    /* المحاولة المحفوظة محليًا (لو موجودة) */
    cachedAttempt: function (examKey, name) {
      var id = Store.attemptId(examKey, name);
      return (state.attempts && state.attempts[id]) || null;
    },

    /* بيرجّع Promise<محاولة|null> من السيرفر */
    fetchAttempt: function (examKey, name) {
      var id = Store.attemptId(examKey, name);
      var d = remote();
      if (!d) return Promise.resolve(Store.cachedAttempt(examKey, name));
      return d.collection("attempts").doc(id).get().then(function (doc) {
        if (!doc.exists) return null;
        var data = doc.data();
        state.attempts = state.attempts || {};
        state.attempts[id] = data;
        writeLocal(state);
        return data;
      }).catch(function () { return Store.cachedAttempt(examKey, name); });
    },

    /* بيسجل المحاولة. لو موجودة قبل كده السيرفر بيرفض (rules: create بس) */
    saveAttempt: function (examKey, payload) {
      var id = Store.attemptId(examKey, payload.name);
      var row = Object.assign({ examKey: examKey }, payload);
      state.attempts = state.attempts || {};
      state.attempts[id] = row;
      writeLocal(state);
      var d = remote();
      if (!d) return Promise.resolve(row);
      var body = Object.assign({}, row, { at: window.firebase.firestore.FieldValue.serverTimestamp() });
      return d.collection("attempts").doc(id).set(body);
    },

    /* بيرجّع Promise بعد ما السؤال يتحفظ في Firestore */
    askQuestion: function (q) {
      var d = remote();
      if (!d) return Promise.reject(new Error("offline"));
      return d.collection("questions").add({
        subject: String(q.subject || ""),
        subjectName: String(q.subjectName || ""),
        lesson: String(q.lesson || ""),
        lessonTitle: String(q.lessonTitle || ""),
        name: String(state.name || ""),
        text: String(q.text || ""),
        ts: window.firebase.firestore.FieldValue.serverTimestamp()
      });
    },

    localLeaderboard: function (subjectId) {
      var seen = {}, rows = [];
      state.scores
        .filter(function (s) { return !subjectId || s.subject === subjectId; })
        .sort(function (a, b) { return (b.score / b.total) - (a.score / a.total); })
        .forEach(function (s) {
          var k = s.name + "|" + s.subject;
          if (seen[k]) return;
          seen[k] = 1;
          rows.push(s);
        });
      return rows;
    },

    leaderboard: function (subjectId, limit) {
      return Store.localLeaderboard(subjectId).slice(0, limit || 8);
    },

    /* بيرجّع Promise بقائمة أعلى الدرجات (من Firebase لو متاح) */
    fetchLeaderboard: function (subjectId, limit) {
      limit = limit || 8;
      var d = remote();
      if (!d) return Promise.resolve(Store.leaderboard(subjectId, limit));
      var q = d.collection("scores");
      if (subjectId) q = q.where("subject", "==", subjectId);
      return q.orderBy("pct", "desc").limit(40).get()
        .then(function (snap) {
          var seen = {}, rows = [];
          snap.forEach(function (doc) {
            var s = doc.data();
            var k = s.name + "|" + s.subject;
            if (seen[k]) return;
            seen[k] = 1;
            rows.push(s);
          });
          return rows.slice(0, limit);
        })
        .catch(function () { return Store.leaderboard(subjectId, limit); });
    },

    bumpVisits: function () {
      var seen = false;
      try { seen = !!sessionStorage.getItem(SESSION); } catch (e) {}
      if (!seen) {
        try { sessionStorage.setItem(SESSION, "1"); } catch (e) {}
        state.visits = (state.visits || 0) + 1;
        writeLocal(state);
        var d = remote();
        if (d) {
          try {
            var ref = d.collection("stats").doc("visits");
            ref.set({ count: window.firebase.firestore.FieldValue.increment(1) }, { merge: true })
              .catch(function () {});
          } catch (e) {}
        }
      }
      return state.visits || 0;
    },

    /* بيرجّع Promise بعدد الزوار الكلي */
    fetchVisits: function () {
      var d = remote();
      if (!d) return Promise.resolve(state.visits || 0);
      return d.collection("stats").doc("visits").get()
        .then(function (doc) { return doc.exists ? (doc.data().count || 0) : (state.visits || 0); })
        .catch(function () { return state.visits || 0; });
    },

    /* عدد الطلاب المسجلين: أسماء مختلفة، من غير أسماء التجربة */
    fetchStudentsCount: function () {
      var d = remote();
      if (!d) return Promise.resolve(0);
      var SKIP = ["تجربة", "تجريبي", "زائر", "test", "testing", "مسجل", "اسم"];
      return d.collection("students").get()
        .then(function (snap) {
          var seen = {}, n = 0;
          snap.forEach(function (doc) {
            var nm = String(((doc.data() || {}).name) || "").replace(/\s+/g, " ").trim().toLowerCase();
            if (!nm || SKIP.indexOf(nm) > -1 || seen[nm]) return;
            seen[nm] = 1;
            n++;
          });
          return n;
        })
        .catch(function () { return 0; });
    },

    visits: function () { return state.visits || 0; }
  };

  window.Store = Store;
})();
