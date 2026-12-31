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

  function mk(name, gap, mute = false) {
    const base = db.ref('r/' + name.replace(/\./g, '_')), mine = base.child(ME), others = new Map(), subs = new Set();
    const born = now();
    let state = {}, sent = {}, fresh = true, timer = 0, last = 0, dead = false, live = mute, beat = 0, tick = 0, snap = null;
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
        fresh = false; sent = {}; beat = now(); state = Object.freeze({ ...state, t: beat, jo: born });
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
    // mute: chỉ gửi, không tải dữ liệu của phòng về
    if (!mute) {
      base.on('child_added', take); base.on('child_changed', take); base.on('child_removed', gone);
      base.once('value').then(() => { live = true; changed(); }).catch(() => {});
    }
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
      others: alive,
      has: k => !!state[k],
      // có bao nhiêu người vào phòng trước mình (tính theo giờ máy chủ)
      rank: () => alive().reduce((n, p) => n + (p.presence.jo < born || p.presence.jo === born && p.peer < ME || !(p.presence.jo > 0)), 0),
      first: () => alive().every(p => p.peer > ME),
      connected: () => conn && live && !dead,
      async leave() {
        if (dead) return;
        dead = true; clearTimeout(timer); clearInterval(pulse); onConn.delete(re); onAway.delete(step); rooms.delete(name); subs.clear(); others.clear(); snap = null;
        base.off(); mine.onDisconnect().cancel().catch(() => {}); if (!fresh) mine.remove().catch(() => {});
      },
    };
    return R;
  }
  // ----- sảnh: ít người thì mọi người gặp nhau ở một sảnh chung; đông quá HALL người thì ai vào sau chỉ theo dõi
  // bạn bè và người ở gần. Nhờ vậy lượng dữ liệu mỗi máy tải về không tăng theo tổng số người chơi.
  // u-<uid>: hình của riêng một người · i-<uid>: ai đang nhắn cho người đó · c-<đảo>: mỗi bãi đang có bao nhiêu người
  let lobby = null;
  const HALL = 70, name = p => p.presence.u;
  const mkLobby = () => {
    let hall = mk('sanh', 700), mine = null, inbox = null, my = '', state = {}, want = new Set(), told = null, toldK = '';
    const fol = new Map(), kno = new Map(), subs = new Set(), self0 = { peer: ME, isMe: true, sameTab: true, kind: 'viewer', guest: false };
    const drop = (M, u) => { M.get(u).r.leave(); M.delete(u); };
    const sync = () => {
      if (hall && hall.connected() && hall.rank() >= HALL) { hall.leave(); hall = null; }
      const t = Date.now(), inHall = new Set(hall ? hall.others().map(name) : []);
      for (const u of want) if (u !== my) {
        const e = fol.get(u);
        if (e) e.t = t; else if (!inHall.has(u) && (!hall || hall.connected()) && fol.size < 260) fol.set(u, { r: mk('u-' + u, 700), t });
      }
      for (const [u, e] of fol) if (t - e.t > 15e3 || inHall.has(u) && hall) drop(fol, u);
      for (const [u, e] of kno) if (t - e.t > 15e3) drop(kno, u);
    };
    setInterval(sync, 1500);
    return {
      name: 'sanh', max: HALL,
      async presence(v) {
        state = v;
        if (v.u && v.u !== my) { my = v.u; mine?.leave(); inbox?.leave(); mine = mk('u-' + my, 700); inbox = mk('i-' + my, 700); }
        hall?.presence(v); mine?.presence(v);
      },
      peers() {
        const L = [Object.freeze({ ...self0, by: uid, presence: Object.freeze({ ...state }), updatedAt: Date.now() })], A = new Set();
        for (const r of [hall, mine, ...[...fol.values()].map(e => e.r)]) if (r) for (const p of r.others()) if (!A.has(p.peer)) { A.add(p.peer); L.push(p); }
        return L;
      },
      onPeers(f) { subs.add(f); return () => subs.delete(f); },
      connected: () => conn && (!hall || hall.connected()),
      small: () => !!hall,
      // theo dõi những mã người chơi này; người đang nhắn cho mình thì tự theo dõi
      follow(L) { want = new Set(L); for (const p of inbox?.others() || []) if (want.size < 250 && /^[1-9]\d{8}$/.test(name(p))) want.add(name(p)); sync(); },
      // báo cho người chưa theo dõi mình biết là có lời nhắn
      knock(L) { const t = Date.now(); if (my) for (const u of L) { const e = kno.get(u); if (e) e.t = t; else if (u !== my && kno.size < 60) { const r = mk('i-' + u, 700, true); r.presence({ u: my }); kno.set(u, { r, t }); } } },
      // người đại diện của bãi báo số người
      tell(pl, k, n) { if (toldK !== (k ? pl : '')) { told?.leave(); told = null; toldK = k ? pl : ''; if (k) told = mk('c-' + pl, 3000, true); } if (k) told.presence({ k, n }); },
      async ask(pl) {
        const v = (await db.ref('r/c-' + pl).once('value')).val() || {}, o = {};
        for (const id in v) try { const p = v[id].p; if (now() - JSON.parse(p.t) < GONE) { const k = JSON.parse(p.k); o[k] = Math.max(o[k] || 0, JSON.parse(p.n) | 0); } } catch { /* bỏ dòng hỏng */ }
        return o;
      },
    };
  };
  const room = async () => {
    await signed;
    if (!lobby) {
      lobby = mkLobby();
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
