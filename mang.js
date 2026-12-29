// Nối game với Firebase: đăng nhập ẩn danh, thấy nhau theo thời gian thực, tự lưu tiến trình.
// Tạo ra window.claude.use('room' | 'db' | 'user' | 'downloads') để mã game dùng chung cho mọi bản.
(() => {
  'use strict';
  const C = window.CAUHINH;
  window.WEB = 1;
  const save = {
    async save({ filename, data }) {
      const f = new File([data], filename, { type: data.type });
      if (navigator.maxTouchPoints > 1 && navigator.canShare?.({ files: [f] })) {
        try { await navigator.share({ files: [f] }); } catch (e) { if (e?.name !== 'AbortError') throw e; }
        return;
      }
      const a = document.createElement('a'), u = URL.createObjectURL(data);
      a.href = u; a.download = filename; document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 1e4);
    },
  };
  if (!C?.databaseURL || !window.firebase) {
    window.claude = { use: async n => n === 'downloads' ? save : null };
    return;
  }

  const app = firebase.initializeApp(C), auth = app.auth(), db = app.database();
  if (C.emu) { auth.useEmulator('http://127.0.0.1:9099', { disableWarnings: true }); db.useEmulator('127.0.0.1', 9000); }

  // ----- đăng nhập ẩn danh: mỗi trình duyệt một mã riêng, giữ lại cho lần sau
  let uid = '';
  const signed = (async () => {
    await auth.authStateReady?.();
    for (let n = 0; n < 4; n++) {
      try { return uid = (auth.currentUser || (await auth.signInAnonymously()).user).uid; }
      catch (e) { if (n === 3) throw e; await new Promise(r => setTimeout(r, 1500 * (n + 1))); }
    }
  })();
  signed.catch(() => {});

  // ----- phòng: mỗi trường của trạng thái là một chuỗi JSON, chỉ gửi trường vừa đổi cho đỡ tốn mạng
  const ME = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => (b % 36).toString(36)).join('');
  // giờ máy chủ: ai quá 70 giây không báo nhịp thì coi như đã rời đi
  let conn = false, off = 0, away = false;
  const now = () => Date.now() + off, BEAT = 2e4, GONE = 7e4;
  db.ref('.info/serverTimeOffset').on('value', s => { off = s.val() || 0; });
  const rooms = new Map(), onConn = new Set(), onAway = new Set();
  db.ref('.info/connected').on('value', s => { conn = s.val() === true; for (const f of onConn) f(); });

  function mk(name, gap) {
    const base = db.ref('r/' + name.replace(/\./g, '_')), mine = base.child(ME), others = new Map(), subs = new Set();
    let state = {}, sent = {}, fresh = true, timer = 0, last = 0, dead = false, live = false, beat = 0, tick = 0, snap = null;
    // mỗi máy và mỗi mã người chơi chỉ hiện một hình, lấy hình mới nhất
    const alive = () => {
      const L = [...others.values()].map(e => e.peer).filter(p => now() - p.presence.t < GONE && p.by !== uid).sort((a, b) => b.presence.t - a.presence.t), A = new Set();
      return L.filter(p => { if (p.by && A.has(p.by)) return false; A.add(p.by); return true; });
    };
    const self = () => ({ peer: ME, by: uid, isMe: true, sameTab: true, kind: 'viewer', guest: false, presence: state, updatedAt: last });
    const changed = () => { snap = null; if (!tick && subs.size) tick = requestAnimationFrame(() => { tick = 0; for (const f of subs) f({ peers: R.peers(), joined: [], left: [], updated: [] }); }); };
    const take = s => {
      if (s.key === ME || dead) return;
      const v = s.val(), p = v && typeof v.p === 'object' && v.p || {}, old = others.get(s.key), raw = {}, val = {};
      for (const k in p) {
        if (typeof p[k] !== 'string') continue;
        raw[k] = p[k];
        if (old && old.raw[k] === p[k]) val[k] = old.peer.presence[k];
        else try { val[k] = JSON.parse(p[k]); } catch { /* bỏ trường hỏng */ }
      }
      // hình cũ do chính máy này để lại ở lần chơi trước
      if (v?.o === uid && !(now() - val.t < GONE)) { base.child(s.key).remove().catch(() => {}); }
      others.set(s.key, { raw, peer: Object.freeze({ peer: s.key, by: v?.o || null, isMe: v?.o === uid, sameTab: false, kind: 'viewer', guest: false, presence: Object.freeze(val), updatedAt: Date.now() }) });
      changed();
    };
    const gone = s => { if (others.delete(s.key)) changed(); };
    const flush = () => {
      timer = 0;
      if (dead || away || !conn || !Object.keys(state).length) return;
      last = Date.now();
      if (fresh) {
        fresh = false; sent = {}; beat = now(); state = Object.freeze({ ...state, t: beat });
        for (const k in state) sent[k] = JSON.stringify(state[k]);
        mine.onDisconnect().remove().catch(() => {});
        mine.set({ o: uid, p: { ...sent } }).catch(() => { fresh = true; });
        return;
      }
      const up = {}; let n = 0;
      for (const k in state) { const q = JSON.stringify(state[k]); if (sent[k] !== q) { up['p/' + k] = sent[k] = q; n++; } }
      for (const k in sent) if (!(k in state)) { up['p/' + k] = null; delete sent[k]; n++; }
      if (n) mine.update(up).catch(() => { fresh = true; });
    };
    const plan = () => { if (!timer && !dead) timer = setTimeout(flush, Math.max(0, gap - (Date.now() - last))); };
    const pulse = setInterval(() => {
      if (dead) return clearInterval(pulse);
      if (conn && !away && !fresh && now() - beat >= BEAT) { beat = now(); state = Object.freeze({ ...state, t: beat }); plan(); }
      changed();
    }, 1e4);
    const re = () => { fresh = true; if (conn) plan(); };
    onConn.add(re);
    // rời game (tắt màn hình, sang ứng dụng khác) thì xóa hình của mình ngay, quay lại thì hiện lại
    const step = () => { if (dead) return; if (away) { clearTimeout(timer); timer = 0; if (!fresh) mine.remove().catch(() => {}); fresh = true; } else re(); };
    onAway.add(step);
    base.on('child_added', take); base.on('child_changed', take); base.on('child_removed', gone);
    base.once('value').then(() => { live = true; changed(); }).catch(() => {});
    const R = {
      name,
      async presence(patch) {
        if (dead) throw { code: 'invalid_argument' };
        const s = { ...state };
        for (const k in patch) if (patch[k] === null) delete s[k]; else s[k] = patch[k];
        state = Object.freeze(s); snap = null; plan();
      },
      peers: () => snap ??= Object.freeze([self(), ...alive()]),
      onPeers(f) { subs.add(f); changed(); return () => subs.delete(f); },
      connected: () => conn && live && !dead,
      async leave() {
        if (dead) return;
        dead = true; clearTimeout(timer); clearInterval(pulse); onConn.delete(re); onAway.delete(step); rooms.delete(name); subs.clear(); others.clear(); snap = null;
        base.off(); mine.onDisconnect().cancel().catch(() => {}); if (!fresh) mine.remove().catch(() => {});
      },
    };
    return R;
  }
  let lobby = null;
  const room = async () => {
    await signed;
    if (!lobby) {
      lobby = mk('sanh', 700);
      lobby.join = async n => { if (!/^[a-z0-9][a-z0-9_.-]{0,47}$/.test(n)) throw { code: 'invalid_argument' }; if (!rooms.has(n)) rooms.set(n, mk(n, 180)); return rooms.get(n); };
    }
    return lobby;
  };
  addEventListener('pagehide', () => { if (lobby) db.goOffline(); });
  addEventListener('pageshow', () => { if (lobby) db.goOnline(); });
  // điện thoại tắt màn hình lâu thì đường truyền hay chết ngầm: mở lại thì nối lại ngay
  let hidAt = 0, hidT = 0;
  document.addEventListener('visibilitychange', () => {
    const set = v => { if (away !== v) { away = v; for (const f of onAway) f(); } };
    clearTimeout(hidT);
    // điện thoại ngừng chạy trang ngay khi ẩn nên phải xóa liền; máy tính thì chờ một chút
    if (document.hidden) { hidAt = Date.now(); if (navigator.maxTouchPoints > 0) set(true); else hidT = setTimeout(set, 15e3, true); }
    else set(false);
    if (document.hidden) return;
    if (lobby && hidAt && Date.now() - hidAt > 2e4) { db.goOffline(); db.goOnline(); }
  });

  // ----- lưu tiến trình: chỉ chủ mã đăng nhập đọc và ghi được
  const store = { doc: () => { const ref = db.ref('save/' + uid); return {
    async get() { const v = (await ref.once('value')).val(); return { exists: !!v, data: () => v, metadata: { fromCache: false } }; },
    set: v => ref.set(v),
  }; } };

  // ----- vườn và nhà để bạn bè xem cả khi chủ đã tắt game (v), lời nhắn đợi người kia mở game (m).
  // Mỗi UID trong game có một khóa bí mật nằm trong bản lưu, máy nào có khóa thì mới được ghi (w).
  let own = '';
  const pub = async () => {
    await signed;
    return {
      now,
      async claim(u, key) {
        await db.ref(`w/${u}/s`).set(key).catch(() => {});
        await db.ref(`w/${u}/a/${uid}`).set(key);
        own = u;
      },
      put: s => db.ref('v/' + own).set({ s, at: firebase.database.ServerValue.TIMESTAMP }),
      get: async u => (await db.ref('v/' + u).once('value')).val(),
      watch(u, f) { const r = db.ref('v/' + u), g = s => f(s.val()); r.on('value', g, () => {}); return () => r.off('value', g); },
      // toàn bộ lời nhắn còn chờ gửi cho một người; danh sách trống thì xóa
      send: (to, s) => db.ref(`m/${to}/${own}`).set(s ? { s, at: firebase.database.ServerValue.TIMESTAMP } : null),
      inbox(f) { const r = db.ref('m/' + own), g = s => f(s.val() || {}); r.on('value', g, () => {}); return () => r.off('value', g); },
    };
  };

  const make = {
    pub,
    room, downloads: async () => save,
    db: async () => (await signed, store),
    user: async () => (await signed, { id: async () => uid }),
  };
  window.claude = { use: async n => { try { return make[n] ? await make[n]() : null; } catch { return null; } } };
})();
