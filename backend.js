// Utsav event planner: Supabase backend for the hosted site.
// Only runs when config.js sets window.UTSAV_CONFIG and the Supabase library has loaded.
// The app keeps working on its in-memory `db` object; this module loads it from the
// database and writes back only the rows that changed since the last load or save.
window.UTSAV_REMOTE = (() => {
  const cfg = window.UTSAV_CONFIG;
  if (!cfg || !window.supabase?.createClient) return null;
  const sb = window.supabase.createClient(cfg.url, cfg.key);
  const photoBase = cfg.url + '/storage/v1/object/public/utsav-photos/';
  let me = null, snap = new Map(), timer = null, saving = null, again = false, onError = () => {}, onSaved = () => {};

  const key4 = r => [r.event_id, r.sub, r.sec, r.pid].join('|');
  const num = v => Number(v) || 0;
  const iso = t => new Date(t).toISOString();

  async function session() { const { data } = await sb.auth.getSession(); return data.session; }
  async function profileFor(user) {
    const { data, error } = await sb.from('utsav_profiles').select('*').eq('id', user.id).maybeSingle();
    if (error) throw error;
    return data ? { id: user.id, role: data.role, name: data.name, email: String(user.email || '').toLowerCase(), city: data.city } : null;
  }
  async function signIn(email, password) {
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data.user;
  }
  async function signUp(email, password, meta) {
    const { data, error } = await sb.auth.signUp({ email, password, options: { data: { ...meta, utsav_role: meta.role }, emailRedirectTo: location.origin + location.pathname } });
    if (error) throw error;
    return data; // data.session is null when the project asks people to confirm their email first
  }
  async function signOut() { clearTimeout(timer); await sb.auth.signOut(); me = null; snap = new Map(); }
  async function saveProfile(u) {
    const { error } = await sb.from('utsav_profiles').update({ name: u.name, city: u.city || '' }).eq('id', u.id);
    if (error) onError(error);
  }

  async function loadAll(user) {
    me = user;
    const q = t => sb.from(t).select('*');
    const res = await Promise.all([q('utsav_vendors'), q('utsav_portfolios'), q('utsav_events'), q('utsav_shares'), q('utsav_arrangements'), q('utsav_messages').order('at')]);
    const bad = res.find(r => r.error); if (bad) throw bad.error;
    const [ven, pf, evs, shs, arrs, msgs] = res.map(r => r.data);
    const names = new Map(), name = (id, n) => { if (id && n && !names.has(id)) names.set(id, n); };
    name(user.id, user.name);
    const db = { version: 2, remote: true, users: [], shares: [] };
    db.vendors = ven.map(v => ({ id: v.id, userId: v.user_id, business: v.business, phone: v.phone, email: v.email, city: v.city, area: v.area, about: v.about }));
    db.portfolios = pf.map(p => ({ id: p.id, vendorId: p.vendor_id, title: p.title, cat: p.cat, city: p.city, area: p.area, price: num(p.price), unit: p.unit, desc: p.descr, highlights: p.highlights || [], images: p.images || [], created: Date.parse(p.created_at) }));
    db.events = evs.map(e => { name(e.customer_id, e.owner_name); return { id: e.id, customerId: e.customer_id, ownerName: e.owner_name, type: e.type, name: e.name, date: e.date, city: e.city, budget: num(e.budget), subs: e.subs || [], created: Date.parse(e.created_at) }; });
    db.shares = shs.map(s => { name(s.by_user, s.by_name); return { id: s.id, eventId: s.event_id, scope: s.scope, sub: s.sub, sec: s.sec, pid: s.pid, email: s.email, name: s.name, role: s.role, by: s.by_user, at: Date.parse(s.created_at) }; });
    const byArr = new Map();
    msgs.forEach(m => { const k = key4(m); if (!byArr.has(k)) byArr.set(k, []); byArr.get(k).push({ id: m.id, by: m.by_side, name: m.name, text: m.body, at: Date.parse(m.at), saved: true }); });
    arrs.forEach(a => {
      const c = a.ctx || {};
      name(c.customer_id, c.owner_name);
      let ev = db.events.find(e => e.id === a.event_id);
      // Vendors and helpers who were given one vendor's details don't get the event itself,
      // so they work on a stand-in made from the context saved with the details.
      if (!ev) { ev = { id: a.event_id, customerId: c.customer_id, ownerName: c.owner_name, type: c.type, name: c.event_name, date: '', city: '', budget: 0, subs: [], proxy: true }; db.events.push(ev); }
      let sub = ev.subs.find(s => s.id === a.sub);
      if (!sub && ev.proxy) { sub = { id: a.sub, name: c.sub_name, date: c.sub_date || '', time: c.sub_time || '', venue: c.venue || '', sections: [] }; ev.subs.push(sub); }
      let sec = sub?.sections.find(s => s.id === a.sec);
      if (sub && !sec && ev.proxy) { sec = { id: a.sec, title: c.sec_title, cat: null, kind: 'plan', status: 'todo', budget: 0, notes: '', items: [], vendors: [], guests: [], expected: 0 }; sub.sections.push(sec); }
      let v = sec?.vendors.find(x => x.pid === a.pid);
      if (sec && !v && ev.proxy) { v = { pid: a.pid, status: c.status || 'shortlisted' }; sec.vendors.push(v); }
      if (!v) return;
      Object.assign(v, { brief: a.brief || {}, list: a.list || [], refs: a.refs || [], deal: { price: '', advance: '', includes: '', terms: '', okCustomer: false, okVendor: false, ...(a.deal || {}) }, msgs: byArr.get(key4(a)) || [] });
    });
    db.users = [...names].map(([id, n]) => ({ id, name: n }));
    snap = rows(db);
    return db;
  }

  // ---------- rows the app's data turns into ----------
  function rows(db) {
    // Rows are copied, so later edits to the app's objects don't change what was last saved.
    const m = new Map(), put = (k, table, row, match) => { const json = JSON.stringify(row); m.set(k, { table, row: JSON.parse(json), match, json }); };
    db.events.forEach(e => {
      if (e.proxy) {
        e.subs.forEach(s => s.sections.forEach(c => c.vendors.forEach(v => {
          const match = { event_id: e.id, sub: s.id, sec: c.id, pid: v.pid };
          put('arr:' + key4(match), 'utsav_arrangements', { brief: v.brief || {}, list: v.list || [], refs: v.refs || [], deal: v.deal || {} }, match);
        })));
        return;
      }
      const subs = e.subs.map(s => ({ ...s, sections: s.sections.map(c => ({ ...c, vendors: c.vendors.map(v => ({ pid: v.pid, status: v.status })) })) }));
      put('ev:' + e.id, 'utsav_events', { id: e.id, customer_id: e.customerId, owner_name: e.ownerName || '', type: e.type, name: e.name, date: e.date || '', city: e.city || '', budget: num(e.budget), subs }, { id: e.id });
      e.subs.forEach(s => s.sections.forEach(c => c.vendors.forEach(v => {
        const match = { event_id: e.id, sub: s.id, sec: c.id, pid: v.pid };
        const ctx = { event_name: e.name, type: e.type, customer_id: e.customerId, owner_name: e.ownerName || '', sub_name: s.name, sub_date: s.date || '', sub_time: s.time || '', venue: s.venue || '', sec_title: c.title, status: v.status };
        put('arr:' + key4(match), 'utsav_arrangements', { ...match, ctx, brief: v.brief || {}, list: v.list || [], refs: v.refs || [], deal: v.deal || {} }, match);
      })));
    });
    db.vendors.filter(v => v.userId === me?.id).forEach(v => put('vd:' + v.id, 'utsav_vendors', { id: v.id, user_id: v.userId, business: v.business, phone: v.phone || '', email: v.email || '', city: v.city || '', area: v.area || '', about: v.about || '' }, { id: v.id }));
    const mine = new Set(db.vendors.filter(v => v.userId === me?.id).map(v => v.id));
    db.portfolios.filter(p => mine.has(p.vendorId)).forEach(p => put('pf:' + p.id, 'utsav_portfolios', { id: p.id, vendor_id: p.vendorId, title: p.title, cat: p.cat, city: p.city || '', area: p.area || '', price: num(p.price), unit: p.unit, descr: p.desc || '', highlights: p.highlights || [], images: p.images || [] }, { id: p.id }));
    db.shares.forEach(s => put('sh:' + s.id, 'utsav_shares', { id: s.id, event_id: s.eventId, scope: s.scope, sub: s.sub ?? null, sec: s.sec ?? null, pid: s.pid ?? null, email: s.email, name: s.name, role: s.role, by_name: db.users.find(u => u.id === s.by)?.name || me?.name || '' }, { id: s.id }));
    return m;
  }

  const ORDER = ['ev:', 'vd:', 'pf:', 'arr:', 'sh:'];
  async function saveNow(db) {
    const next = rows(db), errors = [];
    const rank = k => ORDER.findIndex(p => k.startsWith(p));
    const ups = [...next.keys()].filter(k => snap.get(k)?.json !== next.get(k).json).sort((a, b) => rank(a) - rank(b));
    const dels = [...snap.keys()].filter(k => !next.has(k)).sort((a, b) => rank(b) - rank(a));
    for (const k of ups) {
      const r = next.get(k), old = snap.get(k);
      let res;
      if (!old) res = await sb.from(r.table).insert(r.row);
      else {
        // Send only the columns that changed, so a save doesn't undo someone else's newer edit elsewhere in the row.
        const { id, event_id, sub, sec, pid, customer_id, user_id, ...rest } = r.row, changed = {};
        for (const c of Object.keys(rest)) if (JSON.stringify(rest[c]) !== JSON.stringify(old.row[c])) changed[c] = rest[c];
        res = Object.keys(changed).length ? await sb.from(r.table).update(changed).match(r.match) : { error: null };
      }
      if (res.error) errors.push(res.error); else snap.set(k, r);
    }
    for (const k of dels) {
      const r = snap.get(k);
      const res = await sb.from(r.table).delete().match(r.match);
      if (res.error) errors.push(res.error); else snap.delete(k);
    }
    // New messages
    for (const e of db.events) for (const s of e.subs) for (const c of s.sections) for (const v of c.vendors) for (const msg of (v.msgs || [])) {
      if (msg.saved) continue;
      const res = await sb.from('utsav_messages').insert({ event_id: e.id, sub: s.id, sec: c.id, pid: v.pid, by_side: msg.by, name: msg.name, body: msg.text, at: iso(msg.at) }).select('id').single();
      if (res.error) errors.push(res.error); else { msg.saved = true; msg.id = res.data.id; }
    }
    if (errors.length) onError(errors[0]); else onSaved();
    return !errors.length;
  }
  let waiting = false;
  function queueSave(db) {
    clearTimeout(timer); waiting = true;
    timer = setTimeout(async () => {
      waiting = false;
      if (saving) { again = true; return; }
      saving = saveNow(db).finally(() => { saving = null; if (again) { again = false; queueSave(db); } });
    }, 400);
  }
  async function flush(db) { clearTimeout(timer); waiting = false; if (saving) await saving; return saveNow(db); }

  async function uploadPhoto(dataUrl) {
    const bin = atob(dataUrl.split(',')[1]), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const path = `${me.id}/${crypto.randomUUID()}.jpg`;
    const { error } = await sb.storage.from('utsav-photos').upload(path, new Blob([bytes], { type: 'image/jpeg' }), { contentType: 'image/jpeg' });
    if (error) throw error;
    return photoBase + path;
  }
  const pending = () => !!saving || waiting;

  return { session, profileFor, signIn, signUp, signOut, saveProfile, loadAll, queueSave, flush, uploadPhoto, pending, photoBase, setHandlers: (err, ok) => { onError = err; onSaved = ok; }, client: sb };
})();
