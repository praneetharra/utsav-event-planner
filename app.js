// Utsav event planner, first draft.
// Plain JavaScript, no build step. All data lives in the browser (localStorage) for now.
{
  const { CATS, ICONS, TYPES, CITIES, UNITS, VENDORS, BRIEFS } = window.UTSAV;
  const KEY = 'utsav-store-v1'; // kept as is so data saved by the first draft still loads
  const SESSION = 'utsav-session-v1';
  let canSave = true;

  // ---------- helpers ----------
  const $ = s => document.querySelector(s);
  // The hosted site sets this up (backend.js); on claude.ai and in tests it stays null and data lives in the browser.
  const R = window.UTSAV_REMOTE || null;
  const uid = p => (window.crypto?.randomUUID ? crypto.randomUUID() : p + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4));
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Demo-only password hash. This draft keeps accounts in the browser; a real backend replaces this.
  const hash = s => { let h = 2166136261; for (const ch of 'utsav:' + s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); };
  const money = n => (Number(n) > 0 ? '₹' + Number(n).toLocaleString('en-IN') : '');
  const catOf = id => CATS.find(c => c.id === id) || CATS[CATS.length - 1];
  const typeOf = id => TYPES.find(t => t.id === id) || TYPES[TYPES.length - 1];
  const icon = id => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[id] || ICONS.other}</svg>`;
  const opt = (v, label, cur) => `<option value="${esc(v)}"${String(v) === String(cur ?? '') ? ' selected' : ''}>${esc(label)}</option>`;
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  function fmtDate(d) {
    if (!d) return '';
    const [y, m, dd] = String(d).split('-').map(Number);
    if (!y || !m || !dd) return '';
    return new Date(y, m - 1, dd).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function fmtTime(t) {
    if (!t) return '';
    const [h, m] = t.split(':').map(Number);
    return new Date(2000, 0, 1, h, m).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  }
  const fv = (f, n) => f.elements.namedItem(n)?.value ?? '';
  const okImg = s => typeof s === 'string' && (/^data:image\/(png|jpe?g|webp|gif);base64,/.test(s) || (!!R && s.startsWith(R.photoBase) && !/["'<>\s]/.test(s)));

  // ---------- data ----------
  const newSection = (title, cat = null, kind = 'plan') => ({ id: uid('sec'), title, cat, kind, status: 'todo', budget: 0, notes: '', items: [], vendors: [], guests: [], expected: 0 });
  const defaultSections = () => [newSection('Photography', 'photography'), newSection('Catering', 'catering'), newSection('Decor', 'decor'), newSection('Guest list', null, 'guests')];
  const newSub = (name, date = '') => ({ id: uid('sub'), name, date, time: '', venue: '', sections: defaultSections() });

  function seed() {
    const s = { version: 2, users: [], vendors: [], portfolios: [], events: [], shares: [] };
    VENDORS.forEach((v, i) => {
      const u = { id: uid('u'), role: 'vendor', name: v.owner, email: v.email, pass: hash('demo123'), city: v.city };
      const vid = uid('v');
      s.users.push(u);
      s.vendors.push({ id: vid, userId: u.id, business: v.biz, phone: v.phone, email: v.email, city: v.city, area: v.area, about: v.about });
      v.portfolios.forEach((p, j) => s.portfolios.push({ id: uid('p'), vendorId: vid, title: p.title, cat: p.cat, city: v.city, area: v.area, price: p.price, unit: p.unit, desc: p.desc, highlights: p.highlights.slice(), images: [], created: 1000 - i * 10 - j }));
    });
    const cu = { id: uid('u'), role: 'customer', name: 'Priya', email: 'priya@example.com', pass: hash('demo123'), city: 'Hyderabad' };
    s.users.push(cu);
    const pf = t => s.portfolios.find(p => p.title === t).id;

    const subs = [newSub('Sangeeth', '2027-02-12'), newSub('Haldi', '2027-02-13'), newSub('Wedding day', '2027-02-14'), newSub('Reception', '2027-02-15')];
    const [sang, haldi, wed, rec] = subs;
    Object.assign(sang, { time: '19:00', venue: 'Lotus Lawns, Shamshabad' });
    sang.sections[0].vendors.push({ pid: pf('Candid wedding photography'), status: 'shortlisted' });
    sang.sections[0].budget = 60000;
    sang.sections[1].vendors.push({ pid: pf('Live counters & chaat'), status: 'shortlisted' });
    sang.sections[1].notes = 'Around 250 guests. Ask for a jalebi counter.';
    const music = newSection('Music & DJ', 'music');
    music.vendors.push({ pid: pf('Sangeeth DJ & choreography'), status: 'booked' });
    Object.assign(music, { status: 'doing', budget: 45000 });
    music.items.push({ text: 'Send song list for the family dance', done: false }, { text: 'Fix three rehearsal dates', done: true });
    sang.sections.splice(3, 0, music);
    Object.assign(sang.sections[4], { expected: 250, guests: [
      { name: 'Ramesh uncle', phone: '', side: 'Bride', count: 4, rsvp: 'yes' },
      { name: 'Kavya and family', phone: '', side: 'Bride', count: 3, rsvp: 'pending' },
      { name: 'Arjun\'s college friends', phone: '', side: 'Groom', count: 12, rsvp: 'yes' },
      { name: 'Sharma family', phone: '', side: 'Groom', count: 5, rsvp: 'no' }
    ] });
    Object.assign(haldi, { time: '09:00', venue: 'At home' });
    haldi.sections[2].vendors.push({ pid: pf('Haldi & Mehendi decor'), status: 'booked' });
    Object.assign(haldi.sections[2], { status: 'doing', budget: 80000 });
    haldi.sections[2].items.push({ text: 'Confirm marigold colour scheme', done: true }, { text: 'Book floor seating for 60', done: false });
    Object.assign(wed, { time: '10:30', venue: 'Lotus Lawns, Shamshabad' });
    wed.sections[1].vendors.push({ pid: pf('South Indian wedding feast'), status: 'booked' });
    Object.assign(wed.sections[1], { status: 'doing', budget: 390000, notes: '600 plates. Tasting on 20 Jan.' });
    wed.sections[2].vendors.push({ pid: pf('Mandap and stage design'), status: 'shortlisted' });
    wed.sections[2].budget = 250000;
    rec.venue = 'To be decided';
    s.events.push({ id: uid('ev'), customerId: cu.id, type: 'wedding', name: 'Priya & Arjun\'s wedding', date: '2027-02-14', city: 'Hyderabad', budget: 2500000, subs, created: 2 });
    addDemoSharing(s);

    const party = newSub('Birthday party', '2027-03-20');
    Object.assign(party, { time: '17:00', venue: 'Clubhouse, Whitefield' });
    party.sections[2].vendors.push({ pid: pf('Birthday and baby shower themes'), status: 'shortlisted' });
    party.sections[2].notes = 'Theme: space and rockets.';
    party.sections[3].expected = 40;
    s.events.push({ id: uid('ev'), customerId: cu.id, type: 'birthday', name: 'Aarav turns 5', date: '2027-03-20', city: 'Bengaluru', budget: 120000, subs: [party], created: 1 });
    return s;
  }

  // Working details between a customer and one vendor: brief, list, photos, messages and the agreement.
  function ensureArr(v) {
    v.brief = v.brief || {}; v.list = v.list || []; v.refs = v.refs || []; v.msgs = v.msgs || [];
    v.deal = v.deal || { price: '', advance: '', includes: '', terms: '', okCustomer: false, okVendor: false };
    return v;
  }

  // Demo: Priya shares one vendor's arrangements with Kiran and the whole wedding with Meera.
  function addDemoSharing(s) {
    s.shares = s.shares || [];
    const pri = s.users.find(u => u.email === 'priya@example.com');
    const wed = pri && s.events.find(e => e.customerId === pri.id && e.type === 'wedding');
    if (!wed) return false;
    const addUser = (name, email) => { if (!s.users.some(x => x.email === email)) s.users.push({ id: uid('u'), role: 'customer', name, email, pass: hash('demo123'), city: 'Hyderabad' }); };
    addUser('Kiran', 'kiran@example.com'); addUser('Meera', 'meera@example.com');
    const pf = t => s.portfolios.find(p => p.title === t)?.id;
    const find = (subName, pid) => { for (const sub of wed.subs) if (sub.name === subName) for (const sec of sub.sections) { const v = sec.vendors.find(x => x.pid === pid); if (v) return { sub, sec, v }; } return null; };
    const t0 = Date.UTC(2026, 11, 20, 6, 30);
    const ph = pf('Candid wedding photography') && find('Sangeeth', pf('Candid wedding photography'));
    if (ph) {
      Object.assign(ensureArr(ph.v), {
        brief: { style: 'Mostly candid, with a few traditional family groups', poses: 'Couple entry under the flower arch\nFamily dance performances from the side of the stage\nGroup photo with Arjun\'s college friends', costumes: 'Priya: teal lehenga. Arjun: ivory kurta with a teal stole. Bride\'s side in shades of pink.', locations: 'Flower arch at the lawn entrance at sunset\nStage backdrop\nFairy-light walkway near the dining area', timeline: 'Arrive by 5:30 PM for couple portraits before guests come. Family dances start at 8 PM.' },
        list: [{ text: 'Couple portraits at sunset', done: true }, { text: 'Every family dance performance', done: false }, { text: 'Grandparents with the couple', done: false }],
        msgs: [{ by: 'customer', name: 'Priya', text: 'Hi Ravi, I\'ve added our pose ideas and the spots we like. Could you take a look?', at: t0 }, { by: 'vendor', name: 'Ravi', text: 'Thanks Priya. Sunset is early that day, so let\'s start portraits at 5:45. I\'ll bring a second photographer for the dances.', at: t0 + 5400000 }],
        deal: { price: '60000', advance: '20000', includes: 'Two photographers, 600+ edited photos, online gallery in three weeks', terms: 'Balance due when the gallery is delivered', okCustomer: false, okVendor: true }
      });
      s.shares.push({ id: uid('sh'), eventId: wed.id, scope: 'arr', sub: ph.sub.id, sec: ph.sec.id, pid: ph.v.pid, email: 'kiran@example.com', name: 'Kiran', role: 'manage', by: pri.id, at: t0 });
    }
    const ca = pf('South Indian wedding feast') && find('Wedding day', pf('South Indian wedding feast'));
    if (ca) Object.assign(ensureArr(ca.v), {
      brief: { people: '600 guests for lunch', style: 'Banana leaf for elders, buffet for everyone else', area: 'Dining hall with 300 seats, two buffet lines, water and hand-wash area near the exit', dietary: '40 Jain plates with no onion or garlic', timeline: 'Lunch from 12:30 PM, after the muhurtham' },
      list: [{ text: 'Pulihora', done: true }, { text: 'Gongura pachadi', done: true }, { text: 'Bendakaya fry', done: true }, { text: 'Sambar and rasam', done: true }, { text: 'Double ka meetha', done: false }, { text: 'Paan counter', done: false }],
      msgs: [{ by: 'vendor', name: 'Lakshmi', text: 'Tasting is set for 20 January at our Kukatpally kitchen. Bring up to four people.', at: t0 + 86400000 }],
      deal: { price: '390000', advance: '100000', includes: '600 plates, serving staff, banana leaves and drinking water', terms: 'Final head count 5 days before the wedding', okCustomer: true, okVendor: true }
    });
    s.shares.push({ id: uid('sh'), eventId: wed.id, scope: 'event', email: 'meera@example.com', name: 'Meera', role: 'view', by: pri.id, at: t0 });
    return true;
  }
  function migrate(d) {
    let changed = false;
    if (!Array.isArray(d.shares)) { d.shares = []; changed = true; }
    if (d.version !== 2) { d.version = 2; if (!d.users.some(u => u.email === 'kiran@example.com')) addDemoSharing(d); changed = true; }
    return changed;
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) { const d = JSON.parse(raw); if (d && (d.version === 1 || d.version === 2)) { db = d; if (migrate(d)) persist(); return d; } }
    } catch (e) { canSave = false; }
    const d = seed();
    db = d;
    persist();
    return d;
  }
  function persist() {
    if (R) { if (me) R.queueSave(db); return true; }
    if (!canSave) return false;
    try { localStorage.setItem(KEY, JSON.stringify(db)); return true; }
    catch (e) {
      if (e && (e.name === 'QuotaExceededError' || e.code === 22)) { toast('The browser\'s storage is full, so that last change was not saved. Try fewer or smaller photos.'); return false; }
      canSave = false; return false;
    }
  }
  const sessionGet = () => { try { return localStorage.getItem(SESSION); } catch { return null; } };
  const sessionSet = id => { try { id ? localStorage.setItem(SESSION, id) : localStorage.removeItem(SESSION); } catch {} };

  let db = null;
  db = R ? { version: 2, remote: true, users: [], vendors: [], portfolios: [], events: [], shares: [] } : load();
  let me = R ? null : db.users.find(u => u.id === sessionGet()) || null;

  // UI state. Kept on reload by claude.hot where the viewer offers it.
  const st = { view: 'home', role: 'customer', authMode: 'login', err: '', ev: null, sub: null, newType: 'wedding', nd: null, q: { text: '', cat: '', city: '', max: '' }, target: null, edit: null, modal: null, arr: null };
  let pending = null; // action waiting for a yes in the confirm dialog

  const myVendor = () => {
    let v = db.vendors.find(x => x.userId === me?.id);
    if (!v && me?.role === 'vendor') { v = { id: uid('v'), userId: me.id, business: me.name, phone: '', email: me.email, city: me.city || '', area: '', about: '' }; db.vendors.push(v); persist(); }
    return v;
  };
  const vendorOf = p => db.vendors.find(v => v.id === p?.vendorId);
  const pfById = id => db.portfolios.find(p => p.id === id);
  // ---------- access ----------
  const myEmail = () => String(me?.email || '').toLowerCase();
  const evShare = e => db.shares.find(x => x.eventId === e.id && x.scope === 'event' && x.email === myEmail());
  // 'owner', 'manage', 'view' or null for the whole event.
  function evAccess(e) {
    if (!e || me?.role !== 'customer') return null;
    if (e.customerId === me.id) return 'owner';
    return evShare(e)?.role || null;
  }
  const canEditEv = e => ['owner', 'manage'].includes(evAccess(e));
  const myEvents = () => db.events.filter(e => e.customerId === me?.id);
  const editableEvents = () => db.events.filter(canEditEv);
  const findEv = id => db.events.find(e => e.id === id && evAccess(e));
  const userName = id => db.users.find(u => u.id === id)?.name || 'Someone';
  // One vendor's arrangements inside a sub-event section.
  function arrCtx(a) {
    if (!a) return null;
    const ev = db.events.find(e => e.id === a.ev), sub = ev?.subs.find(s => s.id === a.sub), sec = sub?.sections.find(s => s.id === a.sec);
    const v = sec?.vendors.find(x => x.pid === a.pid), p = pfById(a.pid);
    if (!v || !p) return null;
    return { ev, sub, sec, v: ensureArr(v), p, vd: vendorOf(p) };
  }
  // 'owner', 'manage', 'view', 'vendor' or null for one vendor's arrangements.
  function arrAccess(c) {
    if (!c || !me) return null;
    if (me.role === 'vendor') return c.vd?.userId === me.id ? 'vendor' : null;
    const ea = evAccess(c.ev);
    if (ea === 'owner' || ea === 'manage') return ea;
    const sh = db.shares.find(x => x.scope === 'arr' && x.eventId === c.ev.id && x.sub === c.sub.id && x.sec === c.sec.id && x.pid === c.p.id && x.email === myEmail());
    if (sh) return sh.role;
    return ea; // 'view' or null
  }
  function getCtx(el) {
    const g = a => el.closest('[' + a + ']')?.getAttribute(a);
    const ev = findEv(g('data-ev'));
    const sub = ev?.subs.find(s => s.id === g('data-sub'));
    const sec = sub?.sections.find(s => s.id === g('data-sec'));
    const i = Number(g('data-i'));
    return { ev, sub, sec, i };
  }
  function targetInfo() {
    const t = st.target; if (!t) return null;
    const ev = findEv(t.ev), sub = ev?.subs.find(s => s.id === t.sub), sec = sub?.sections.find(s => s.id === t.sec);
    return ev && sub && sec ? { ev, sub, sec } : null;
  }
  function addVendorTo(ev, sub, secId, pid) {
    const p = pfById(pid); if (!p) return;
    let sec = sub.sections.find(s => s.id === secId);
    if (!sec) { sec = newSection(catOf(p.cat).name, p.cat); sub.sections.push(sec); }
    if (sec.vendors.some(v => v.pid === pid)) { toast('That vendor is already in ' + sub.name + ', ' + sec.title + '.'); return sec; }
    sec.vendors.push({ pid, status: 'shortlisted' });
    persist();
    toast('Added ' + (vendorOf(p)?.business || p.title) + ' to ' + sub.name + ', ' + sec.title + '.');
    return sec;
  }
  function eventStats(e) {
    let planned = 0, vend = 0, booked = 0;
    e.subs.forEach(s => s.sections.forEach(c => { planned += Number(c.budget) || 0; vend += c.vendors.length; booked += c.vendors.filter(v => v.status === 'booked').length; }));
    return { planned, vend, booked };
  }
  function leadsFor(v) {
    const mine = new Set(db.portfolios.filter(p => p.vendorId === v.id).map(p => p.id));
    const out = [];
    db.events.forEach(e => e.subs.forEach(s => s.sections.forEach(c => c.vendors.forEach(x => {
      if (mine.has(x.pid)) out.push({ type: typeOf(e.type).name, sub: s.name, date: s.date || e.date, city: e.city, status: x.status, pf: pfById(x.pid)?.title || '', who: userName(e.customerId), msgs: ensureArr(x).msgs.length, ids: { ev: e.id, sub: s.id, sec: c.id, pid: x.pid } });
    }))));
    return out.sort((a, b) => (a.date || '9').localeCompare(b.date || '9'));
  }

  // ---------- pictures ----------
  function garland() {
    const n = 15; let strands = '', leaves = '';
    const fl = ['#f59e0b', '#ea580c', '#fbbf24'];
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), x = 600 * t, y = 18 + 120 * t * (1 - t);
      const len = i % 2 ? 4 : 6;
      let f = '';
      for (let k = 0; k < len; k++) {
        const c = fl[(i + k) % 3], cy = y + 16 + k * 19;
        f += `<circle cx="${x.toFixed(1)}" cy="${cy.toFixed(1)}" r="10" fill="${c}"/><circle cx="${x.toFixed(1)}" cy="${cy.toFixed(1)}" r="4" fill="#b45309" opacity=".55"/>`;
      }
      const ly = y + 16 + len * 19;
      strands += `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${x.toFixed(1)}" y2="${(ly - 6).toFixed(1)}" stroke="#fde68a" stroke-width="1.2"/>${f}<path d="M${x.toFixed(1)} ${(ly - 8).toFixed(1)} q7 12 0 24 q-7 -12 0 -24z" fill="#3f7d3a"/>`;
      if (i < n - 1) {
        const t2 = (i + .5) / (n - 1), x2 = 600 * t2, y2 = 18 + 120 * t2 * (1 - t2);
        leaves += `<path d="M${x2.toFixed(1)} ${y2.toFixed(1)} q9 14 0 30 q-9 -16 0 -30z" fill="#2f6b2f"/>`;
      }
    }
    return `<svg class="garland" viewBox="0 0 600 240" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><path d="M0 18 Q300 138 600 18" fill="none" stroke="#fde68a" stroke-width="2"/>${leaves}${strands}</svg>`;
  }
  function art(p) {
    const c = catOf(p.cat).color;
    const n = [...String(p.title)].reduce((a, ch) => a + ch.charCodeAt(0), 0);
    const cx = 40 + (n % 240), cy = 30 + (n % 140);
    return `<svg class="art" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="320" height="200" fill="${c}"/><g fill="none" stroke="#fff" stroke-width="2" opacity=".16">${[30, 60, 90, 120, 150, 180].map(r => `<circle cx="${cx}" cy="${cy}" r="${r}"/>`).join('')}</g><g transform="translate(124 64) scale(3)" fill="none" stroke="#fde68a" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">${ICONS[p.cat] || ICONS.other}</g></svg>`;
  }
  const media = p => okImg(p.images?.[0]) ? `<img src="${esc(p.images[0])}" alt="">` : art(p);

  // ---------- views: sign in ----------
  function viewLogin() {
    const cust = st.role === 'customer', up = st.authMode === 'signup';
    const f = (label, name, type = 'text', extra = '') => `<label>${label}<input name="${name}" id="auth-${name}" type="${type}" ${extra}></label>`;
    return `<div class="auth">
      <section class="auth-hero">${garland()}
        <div class="hero-copy">
          <p class="brand">Utsav</p>
          <h1>Plan every ceremony of your celebration in one place</h1>
          <p>Weddings, engagements, birthdays and more. Split the big day into its sub-events, track photography, catering, decor and guests for each one, and add vendors you find nearby.</p>
          <div class="tree" aria-label="Example: a wedding split into sub-events">
            <span class="root">Wedding</span>
            <div class="kids">${['Sangeeth', 'Haldi', 'Wedding day', 'Reception'].map(s => `<span>${s}</span>`).join('')}</div>
          </div>
        </div>
      </section>
      <section class="auth-side"><div class="auth-card">
        <div class="tabs" role="tablist">
          <button role="tab" aria-selected="${cust}" class="${cust ? 'on' : ''}" data-act="role" data-role="customer">I'm planning an event</button>
          <button role="tab" aria-selected="${!cust}" class="${!cust ? 'on' : ''}" data-act="role" data-role="vendor">I'm a vendor</button>
        </div>
        <h2>${up ? (cust ? 'Create your planner account' : 'List your business') : (cust ? 'Customer log in' : 'Vendor log in')}</h2>
        <form class="form" data-form="auth" novalidate>
          ${up ? f(cust ? 'Your name' : 'Your name', 'name', 'text', 'required autocomplete="name"') : ''}
          ${up && !cust ? f('Business name', 'business', 'text', 'required') + f('Phone', 'phone', 'tel', 'autocomplete="tel"') : ''}
          ${up ? f('City', 'city', 'text', 'list="cities" required') : ''}
          ${f('Email', 'email', 'email', 'required autocomplete="email"')}
          <label>Password<input name="password" type="password" required autocomplete="${up ? 'new-password' : 'current-password'}"></label>
          ${st.err ? `<p class="err" role="alert">${esc(st.err)}</p>` : ''}
          <button class="btn primary">${up ? 'Create account' : 'Log in'}</button>
        </form>
        <p class="switch">${up ? 'Already have an account?' : (cust ? 'New to Utsav?' : 'New vendor?')} <button class="link" data-act="authMode">${up ? 'Log in' : 'Create an account'}</button></p>
        <div class="demo">
          <p><b>Try the demo</b></p>
          <p class="small muted">${cust ? 'Customer: priya@example.com, password demo123. It has a sample wedding already set up.' : 'Vendor: lens@example.com, password demo123. Every sample vendor uses demo123.'}</p>
          <button class="btn small" data-act="demo">Log in as the demo ${cust ? 'customer' : 'vendor'}</button>
          ${cust ? `<p class="small muted">Priya has shared things with two people, also with password demo123: kiran@example.com can edit the Sangeeth photography details, and meera@example.com can view the whole wedding.</p>
          <div class="actions"><button class="btn small" data-act="demo" data-email="kiran@example.com">Log in as Kiran</button><button class="btn small" data-act="demo" data-email="meera@example.com">Log in as Meera</button></div>` : ''}
        </div>
      </div></section>
    </div>`;
  }

  // ---------- shell ----------
  function header() {
    const c = me.role === 'customer';
    const nav = c ? [['home', 'My events', 'go'], ['search', 'Find vendors', 'go']] : [['home', 'Dashboard', 'go'], ['portfolio', 'New portfolio', 'newPortfolio']];
    const on = v => (v === 'home' && ['home', 'event', 'new', 'profile', 'arr'].includes(st.view)) || v === st.view;
    return `<header class="top"><div class="wrap bar">
      <button class="logo" data-act="go" data-view="home">Utsav</button>
      <nav>${nav.map(([v, l, a]) => `<button class="nav ${on(v) ? 'on' : ''}" data-act="${a}" data-view="${v}">${l}</button>`).join('')}</nav>
      <div class="who"><span>${esc(me.name)}, ${c ? 'customer' : 'vendor'}</span><button class="link" data-act="logout">Log out</button></div>
    </div></header>`;
  }
  function footer() {
    return `<footer class="wrap foot">
      ${R ? '<p>Your data is saved online, so it shows on any device you log in from. The sample vendors and their contact details are made up, and anyone can use the demo logins.</p>'
        : `<p>First draft. Your data is saved in this browser only${canSave ? '' : ', and saving is off here, so changes last until you close the page'}. The vendors and their contact details are made-up samples.</p>
      <button class="link" data-act="askReset">Reset demo data</button>`}
    </footer>`;
  }

  // ---------- customer views ----------
  function viewHome() {
    const evs = myEvents().sort((a, b) => (a.date || '9').localeCompare(b.date || '9'));
    return `<div class="head"><div><h1>Your events</h1><p class="muted">Open an event to plan its sub-events, or start a new one.</p></div>
      <button class="btn primary" data-act="go" data-view="new">Plan a new event</button></div>
      ${evs.length ? `<div class="grid ev-grid">${evs.map(evCard).join('')}</div>` : `<div class="empty"><p>No events yet.</p><button class="btn primary" data-act="go" data-view="new">Plan your first event</button></div>`}
      ${sharedHtml()}
      <section class="band">
        <div><h2>Find vendors near you</h2><p class="muted">Look through portfolios, see contact details and add a vendor straight to a sub-event.</p></div>
        <div class="cat-row">${CATS.map(c => `<button class="cat-chip" data-act="searchCat" data-cat="${c.id}">${icon(c.id)}${esc(c.name)}</button>`).join('')}</div>
      </section>`;
  }
  const roleName = r => ({ owner: 'Owner', manage: 'Can manage', view: 'Can view', vendor: 'Vendor' }[r] || '');
  function sharedHtml() {
    const evs = db.events.filter(e => e.customerId !== me.id && evShare(e));
    const arrs = db.shares.filter(x => x.scope === 'arr' && x.email === myEmail())
      .map(sh => ({ sh, c: arrCtx({ ev: sh.eventId, sub: sh.sub, sec: sh.sec, pid: sh.pid }) })).filter(x => x.c);
    if (!evs.length && !arrs.length) return '';
    return `<section class="shared"><h2>Shared with you</h2>
      ${evs.length ? `<div class="grid ev-grid">${evs.map(evCard).join('')}</div>` : ''}
      ${arrs.length ? `<ul class="arr-list">${arrs.map(({ sh, c }) => `<li><button class="arr-row" data-act="openArr" data-ev="${esc(c.ev.id)}" data-sub="${esc(c.sub.id)}" data-sec="${esc(c.sec.id)}" data-pid="${esc(c.p.id)}">
          <span class="vicon" style="--c:${catOf(c.p.cat).color}">${icon(c.p.cat)}</span>
          <span><b>${esc(c.sub.name)}, ${esc(c.sec.title)} with ${esc(c.vd?.business || c.p.title)}</b><small>${esc(c.ev.name)}. Shared by ${esc(userName(sh.by))}. ${roleName(sh.role)}.</small></span></button></li>`).join('')}</ul>` : ''}
    </section>`;
  }
  function evCard(e) {
    const t = typeOf(e.type), s = eventStats(e), acc = evAccess(e);
    return `<button class="ev-card" data-act="openEv" data-id="${esc(e.id)}">
      <span class="ev-type">${esc(t.name)}${acc !== 'owner' ? ` <span class="badge">${roleName(acc)}, from ${esc(userName(e.customerId))}</span>` : ''}</span>
      <h3>${esc(e.name)}</h3>
      <p class="muted small">${esc(fmtDate(e.date) || 'Date not set')}${e.city ? ', ' + esc(e.city) : ''}</p>
      <span class="chips">${e.subs.map(x => `<span class="chip">${esc(x.name)}</span>`).join('')}</span>
      <span class="meta small">${plural(e.subs.length, 'sub-event', 'sub-events')}, ${s.booked} of ${plural(s.vend, 'vendor', 'vendors')} booked</span>
    </button>`;
  }

  function viewNewEvent() {
    const t = typeOf(st.newType), d = st.nd || {};
    return `<div class="head"><div><button class="link" data-act="go" data-view="home">‹ All events</button><h1>Plan a new event</h1><p class="muted">What are you celebrating?</p></div></div>
      <div class="types">${TYPES.map(x => `<button class="type ${x.id === t.id ? 'on' : ''}" data-act="pickType" data-id="${x.id}" aria-pressed="${x.id === t.id}">${esc(x.name)}</button>`).join('')}</div>
      <form class="card form" data-form="newEvent">
        <label>Event name<input name="name" id="ne-name" required placeholder="e.g. ${esc(t.example)}" value="${esc(d.name)}"></label>
        <div class="row3">
          <label>Main date<input type="date" name="date" id="ne-date" value="${esc(d.date)}"></label>
          <label>City<input name="city" id="ne-city" list="cities" value="${esc(d.city ?? me.city ?? '')}"></label>
          <label>Total budget (₹)<input type="number" name="budget" id="ne-budget" min="0" step="1000" value="${esc(d.budget)}"></label>
        </div>
        <fieldset><legend>Sub-events</legend>
          <p class="muted small">Each sub-event gets its own photography, catering, decor and guest list sections. You can add, rename or remove them later.</p>
          <div class="checks">${t.subs.map(([n, on]) => `<label class="check"><input type="checkbox" name="sub" value="${esc(n)}" ${on ? 'checked' : ''}><span>${esc(n)}</span></label>`).join('')}</div>
          <label>Other sub-events, separated by commas<input name="extra" id="ne-extra" placeholder="e.g. Pellikuthuru, Vratham" value="${esc(d.extra)}"></label>
        </fieldset>
        <div class="actions"><button class="btn primary">Create event</button><button type="button" class="btn" data-act="go" data-view="home">Cancel</button></div>
      </form>`;
  }

  function budgetHtml(e) {
    const s = eventStats(e), left = (Number(e.budget) || 0) - s.planned, over = e.budget > 0 && left < 0;
    return `<div><b>${money(s.planned) || '₹0'}</b><span>planned across sections</span></div>
      <div><b>${money(e.budget) || 'Not set'}</b><span>total budget</span></div>
      <div class="${over ? 'over' : ''}"><b>${e.budget > 0 ? money(Math.abs(left)) || '₹0' : '–'}</b><span>${over ? 'over budget' : 'left to plan'}</span></div>
      <div><b>${s.booked} of ${s.vend}</b><span>vendors booked</span></div>`;
  }
  function tabHtml(s) { return `${esc(s.name)}<small>${esc(fmtDate(s.date) || 'No date')}</small>`; }

  function viewEvent() {
    const e = findEv(st.ev);
    if (!e) { st.view = 'home'; return viewHome(); }
    const sub = e.subs.find(s => s.id === st.sub) || e.subs[0];
    st.sub = sub?.id || null;
    const acc = evAccess(e), edit = canEditEv(e), people = db.shares.filter(x => x.eventId === e.id && x.scope === 'event').length;
    return `<div data-ev="${esc(e.id)}" class="${edit ? '' : 'ro'}">
      <div class="ev-head">
        <div class="ev-top"><button class="link" data-act="go" data-view="home">‹ All events</button>
          <div class="actions">${edit ? `<button class="btn small primary" data-act="shareEv">Share event${people ? ` (${people})` : ''}</button>` : ''}<button class="btn small" data-act="copyEv">Copy summary</button>${acc === 'owner' ? '<button class="link danger" data-act="askDelEv">Delete event</button>' : ''}</div></div>
        ${acc !== 'owner' ? `<p class="access-note">${esc(userName(e.customerId))} shared this event with you. ${acc === 'manage' ? 'You can change anything in it.' : 'You can look but not change anything.'}</p>` : ''}
        <span class="ev-type">${esc(typeOf(e.type).name)}</span>
        <input class="ev-name" data-lvl="ev" data-set="name" value="${esc(e.name)}" aria-label="Event name">
        <div class="ev-fields">
          <label>Main date<input type="date" data-lvl="ev" data-set="date" value="${esc(e.date)}"></label>
          <label>City<input list="cities" data-lvl="ev" data-set="city" value="${esc(e.city)}"></label>
          <label>Total budget (₹)<input type="number" min="0" step="1000" data-lvl="ev" data-set="budget" value="${e.budget || ''}"></label>
        </div>
        <div class="budget" id="budget-sum">${budgetHtml(e)}</div>
      </div>
      <h2 class="subs-title">Sub-events</h2>
      <div class="subtabs" role="tablist" aria-label="Sub-events">${e.subs.map(s => `<button role="tab" class="subtab ${s.id === st.sub ? 'on' : ''}" aria-selected="${s.id === st.sub}" data-act="pickSub" data-id="${esc(s.id)}" data-tab="${esc(s.id)}">${tabHtml(s)}</button>`).join('')}<button class="subtab add" data-edit data-act="addSubOpen">+ Add sub-event</button></div>
      ${sub ? viewSub(e, sub) : `<div class="empty"><p>This event has no sub-events yet.</p><button class="btn primary" data-edit data-act="addSubOpen">Add a sub-event</button></div>`}
    </div>`;
  }

  function viewSub(e, s) {
    const have = new Set(s.sections.map(c => c.cat).filter(Boolean));
    const missing = CATS.filter(c => !have.has(c.id));
    const hasGuests = s.sections.some(c => c.kind === 'guests');
    return `<section class="sub" data-sub="${esc(s.id)}">
      <div class="card sub-head">
        <label>Sub-event name<input data-lvl="sub" data-set="name" value="${esc(s.name)}"></label>
        <label>Date<input type="date" data-lvl="sub" data-set="date" value="${esc(s.date)}"></label>
        <label>Time<input type="time" data-lvl="sub" data-set="time" value="${esc(s.time)}"></label>
        <label class="wide">Venue<input data-lvl="sub" data-set="venue" value="${esc(s.venue)}" placeholder="Where is it happening?"></label>
        <button class="link danger" data-edit data-act="askDelSub">Remove sub-event</button>
      </div>
      <div class="secs">${s.sections.map(c => viewSec(e, s, c)).join('')}
        <form class="card add-sec" data-form="addSec">
          <h3>Add a section</h3>
          <p class="muted small">For anything else this ceremony needs, like a pandit, return gifts, transport or a makeup artist.</p>
          <label>Section name<input name="title" id="as-title-${esc(s.id)}" required placeholder="e.g. Return gifts"></label>
          <label>Vendor type to search for<select name="cat"><option value="">None, I'll manage it myself</option>${CATS.map(c => opt(c.id, c.name)).join('')}</select></label>
          <button class="btn">Add section</button>
          <div class="chips quick">${missing.map(c => `<button type="button" class="chip-btn" data-edit data-act="quickSec" data-cat="${c.id}">+ ${esc(c.name)}</button>`).join('')}${hasGuests ? '' : '<button type="button" class="chip-btn" data-edit data-act="quickGuests">+ Guest list</button>'}</div>
        </form>
      </div>
    </section>`;
  }

  function viewSec(e, s, c) {
    const cat = c.cat ? catOf(c.cat) : null;
    const ic = c.kind === 'guests' ? 'guests' : (c.cat || 'other');
    const vend = c.vendors.map((v, i) => {
      const p = pfById(v.pid); if (!p) return '';
      const vd = vendorOf(p);
      return `<li class="vrow" data-i="${i}"><span class="vicon" style="--c:${catOf(p.cat).color}">${icon(p.cat)}</span>
        <div><button class="link strong" data-act="viewPf" data-id="${esc(p.id)}">${esc(vd?.business || p.title)}</button><small>${esc(p.title)}${p.price ? ', from ' + money(p.price) + ' ' + esc(p.unit) : ''}</small>
          <button class="details-btn" data-act="openArr" data-pid="${esc(p.id)}">Details and messages${arrBadge(v)}</button></div>
        <select data-vstatus aria-label="Booking status">${opt('shortlisted', 'Shortlisted', v.status)}${opt('booked', 'Booked', v.status)}</select>
        <button class="icon-btn" data-edit data-act="rmVendor" aria-label="Remove ${esc(vd?.business || 'vendor')}">×</button></li>`;
    }).join('');
    return `<article class="card sec ${esc(c.status)}" data-sec="${esc(c.id)}">
      <header class="sec-head"><span class="vicon" style="--c:${cat ? cat.color : 'var(--maroon)'}">${icon(ic)}</span>
        <input class="sec-title" data-lvl="sec" data-set="title" value="${esc(c.title)}" aria-label="Section name">
        <button class="icon-btn" data-edit data-act="askDelSec" aria-label="Remove section ${esc(c.title)}">×</button></header>
      <div class="sec-meta">
        <label>Progress<select data-lvl="sec" data-set="status">${opt('todo', 'Not started', c.status)}${opt('doing', 'In progress', c.status)}${opt('done', 'Done', c.status)}</select></label>
        <label>Budget (₹)<input type="number" min="0" step="500" data-lvl="sec" data-set="budget" value="${c.budget || ''}"></label>
      </div>
      ${c.kind === 'guests' ? guestsHtml(c) : `<div class="vend"><h4>Vendors</h4>${vend ? `<ul>${vend}</ul>` : '<p class="muted small">No vendor added yet.</p>'}
        <button class="btn small" data-edit data-act="findFor">Find ${cat ? esc(cat.name.toLowerCase()) : ''} vendors</button></div>`}
      <label>Notes<textarea rows="2" data-lvl="sec" data-set="notes" placeholder="Ideas, quotes, things to ask">${esc(c.notes)}</textarea></label>
      <div><h4>To-dos</h4>
        <ul class="items">${c.items.map((it, i) => `<li data-i="${i}"><label class="check"><input type="checkbox" data-lvl="item" data-set="done" ${it.done ? 'checked' : ''}><span>${esc(it.text)}</span></label><button class="icon-btn" data-edit data-act="rmItem" aria-label="Remove to-do">×</button></li>`).join('')}</ul>
        <form class="row add-item" data-form="addItem"><input name="text" required placeholder="Add a to-do" aria-label="Add a to-do"><button class="btn small">Add</button></form>
      </div>
    </article>`;
  }

  function arrBadge(v) {
    const a = ensureArr(v), n = a.msgs.length, d = a.deal;
    const bits = [n ? plural(n, 'message', 'messages') : '', d.okCustomer && d.okVendor ? 'agreed' : d.okCustomer || d.okVendor ? 'agreement pending' : ''].filter(Boolean);
    return bits.length ? `<span class="muted"> · ${esc(bits.join(', '))}</span>` : '';
  }
  function guestSummary(c) {
    const sum = (f) => c.guests.filter(f).reduce((a, g) => a + (Number(g.count) || 1), 0);
    return `<div><b>${sum(() => true)}</b><span>invited</span></div><div><b>${sum(g => g.rsvp === 'yes')}</b><span>coming</span></div><div><b>${sum(g => g.rsvp === 'pending')}</b><span>not replied</span></div>`;
  }
  function guestsHtml(c) {
    return `<div class="guests">
      <label>Expected guest count<input type="number" min="0" data-lvl="sec" data-set="expected" value="${c.expected || ''}" placeholder="Rough headcount for caterers and venue"></label>
      <div class="gsum" id="gs-${esc(c.id)}">${guestSummary(c)}</div>
      <ul>${c.guests.map((g, i) => `<li class="guest" data-i="${i}">
          <div><b>${esc(g.name)}</b><small>${[g.side, plural(Number(g.count) || 1, 'person', 'people'), g.phone].filter(Boolean).map(esc).join(', ')}</small></div>
          <select data-lvl="guest" data-set="rsvp" aria-label="Reply from ${esc(g.name)}">${opt('pending', 'No reply', g.rsvp)}${opt('yes', 'Coming', g.rsvp)}${opt('no', 'Not coming', g.rsvp)}</select>
          <button class="icon-btn" data-edit data-act="rmGuest" aria-label="Remove ${esc(g.name)}">×</button></li>`).join('')}</ul>
      <form class="add-guest" data-form="addGuest">
        <input name="name" required placeholder="Guest or family name" aria-label="Guest or family name">
        <input name="phone" type="tel" placeholder="Phone (optional)" aria-label="Phone">
        <input name="count" type="number" min="1" value="1" aria-label="Number of people">
        <select name="side" aria-label="Side">${['Bride', 'Groom', 'Family', 'Friends', 'Work', 'Other'].map(x => opt(x, x)).join('')}</select>
        <button class="btn small">Add guest</button>
      </form>
      <details><summary>Paste a list of guests</summary>
        <form class="form" data-form="bulkGuests"><label>One guest per line, as name, phone, number of people<textarea name="list" rows="4" placeholder="Ramesh uncle, 98xxxxxx01, 4&#10;Kavya and family, , 3"></textarea></label><button class="btn small">Add these guests</button></form>
      </details>
    </div>`;
  }

  // ---------- search ----------
  function searchResults() {
    const q = st.q, t = q.text.trim().toLowerCase(), city = q.city.trim().toLowerCase(), max = Number(q.max) || 0;
    return db.portfolios.filter(p => {
      const v = vendorOf(p);
      if (q.cat && p.cat !== q.cat) return false;
      if (city && ![p.city, p.area, v?.city, v?.area].some(x => String(x || '').toLowerCase().includes(city))) return false;
      if (max && Number(p.price) > max) return false;
      if (t) {
        const hay = [p.title, p.desc, (p.highlights || []).join(' '), v?.business, v?.about, p.area, p.city, catOf(p.cat).name].join(' ').toLowerCase();
        if (!t.split(/\s+/).every(w => hay.includes(w))) return false;
      }
      return true;
    }).sort((a, b) => ((b.city === me?.city) - (a.city === me?.city)) || (b.created - a.created));
  }
  function pfCard(p) {
    const v = vendorOf(p), c = catOf(p.cat), tg = targetInfo();
    const added = tg && tg.sec.vendors.some(x => x.pid === p.id);
    return `<article class="pf-card">
      <button class="pf-media" data-act="viewPf" data-id="${esc(p.id)}" aria-label="See the portfolio ${esc(p.title)}">${media(p)}</button>
      <div class="pf-body">
        <span class="tag" style="--c:${c.color}">${esc(c.name)}</span>
        <h3>${esc(p.title)}</h3>
        <p class="small muted">${esc(v?.business || '')}, ${esc(p.area ? p.area + ', ' : '')}${esc(p.city)}</p>
        ${p.price ? `<p class="price">From ${money(p.price)} <small>${esc(p.unit)}</small></p>` : ''}
        <div class="actions">${me.role === 'customer' ? (added ? `<button class="btn small" disabled>Added to ${esc(tg.sub.name)}</button>` : `<button class="btn small primary" data-act="addPf" data-id="${esc(p.id)}">${tg ? 'Add to ' + esc(tg.sub.name) : 'Add to sub-event'}</button>`) : ''}<button class="btn small" data-act="viewPf" data-id="${esc(p.id)}">Portfolio</button></div>
      </div>
    </article>`;
  }
  function resultsHtml() {
    const list = searchResults();
    return `<p class="muted small" id="count">${plural(list.length, 'portfolio', 'portfolios')} found. These are sample vendors made up for this draft.</p>
      ${list.length ? `<div class="grid pf-grid">${list.map(pfCard).join('')}</div>` : '<div class="empty"><p>No vendors match. Try another city or clear the filters.</p><button class="btn" data-act="clearSearch">Clear filters</button></div>'}`;
  }
  function viewSearch() {
    const q = st.q, tg = targetInfo();
    return `${tg ? `<div class="target"><span>Adding vendors to <b>${esc(tg.ev.name)}</b>, ${esc(tg.sub.name)}, ${esc(tg.sec.title)}</span><button class="link" data-act="goTarget">Back to the plan</button><button class="link" data-act="clearTarget">Stop adding here</button></div>` : ''}
      <div class="head"><div><h1>Find vendors</h1><p class="muted">Search by service and city, open a portfolio for contact details, and add the vendor to one of your sub-events.</p></div></div>
      <form class="card filters" data-form="search" role="search">
        <label class="wide">Search<input type="search" name="text" id="q-text" value="${esc(q.text)}" placeholder="Name, service or area, e.g. candid, Jubilee Hills"></label>
        <label>Service<select name="cat" id="q-cat"><option value="">All services</option>${CATS.map(c => opt(c.id, c.name, q.cat)).join('')}</select></label>
        <label>City or area<input name="city" id="q-city" list="cities" value="${esc(q.city)}" placeholder="Any city"></label>
        <label>Max starting price (₹)<input type="number" min="0" step="500" name="max" id="q-max" value="${esc(q.max)}"></label>
      </form>
      <div class="cat-row">${CATS.map(c => `<button class="cat-chip ${q.cat === c.id ? 'on' : ''}" data-act="searchCat" data-cat="${c.id}" aria-pressed="${q.cat === c.id}">${icon(c.id)}${esc(c.name)}</button>`).join('')}</div>
      <div id="results">${resultsHtml()}</div>`;
  }

  // ---------- vendor views ----------
  function viewVendorHome() {
    const v = myVendor();
    const pfs = db.portfolios.filter(p => p.vendorId === v.id).sort((a, b) => b.created - a.created);
    const leads = leadsFor(v);
    return `<div class="head"><div><p class="muted">Vendor dashboard</p><h1>${esc(v.business)}</h1><p class="muted">${esc(v.area ? v.area + ', ' : '')}${esc(v.city || 'Add your city in the profile')}</p></div>
      <button class="btn primary" data-act="newPortfolio">Create a portfolio</button></div>
      <div class="stats">
        <div><b>${pfs.length}</b><span>${pfs.length === 1 ? 'portfolio' : 'portfolios'} customers can find</span></div>
        <div><b>${leads.length}</b><span>times added to a customer's plan</span></div>
        <div><b>${leads.filter(l => l.status === 'booked').length}</b><span>marked as booked</span></div>
      </div>
      <div class="vgrid">
        <section><h2>Your portfolios</h2>
          ${pfs.length ? `<div class="grid pf-grid">${pfs.map(p => `<article class="pf-card">
              <button class="pf-media" data-act="viewPf" data-id="${esc(p.id)}" aria-label="Preview ${esc(p.title)}">${media(p)}</button>
              <div class="pf-body"><span class="tag" style="--c:${catOf(p.cat).color}">${esc(catOf(p.cat).name)}</span><h3>${esc(p.title)}</h3>
                ${p.price ? `<p class="price">From ${money(p.price)} <small>${esc(p.unit)}</small></p>` : ''}
                <p class="small muted">${plural((p.images || []).length, 'photo', 'photos')}, ${esc(p.area ? p.area + ', ' : '')}${esc(p.city)}</p>
                <div class="actions"><button class="btn small primary" data-act="editPf" data-id="${esc(p.id)}">Edit</button><button class="btn small" data-act="viewPf" data-id="${esc(p.id)}">Preview</button><button class="btn small danger" data-act="askDelPf" data-id="${esc(p.id)}">Delete</button></div>
              </div></article>`).join('')}</div>`
            : `<div class="empty"><p>You have no portfolios yet. Create one for each service you offer, so customers can find you in search.</p><button class="btn primary" data-act="newPortfolio">Create your first portfolio</button></div>`}
        </section>
        <aside>
          <div class="card"><h2>Business profile</h2>
            <dl>${[['Phone', v.phone], ['Email', v.email], ['City', v.city], ['Area', v.area]].map(([k, x]) => `<dt>${k}</dt><dd>${esc(x || 'Not added')}</dd>`).join('')}</dl>
            ${v.about ? `<p class="small">${esc(v.about)}</p>` : ''}
            <button class="btn small" data-act="go" data-view="profile">Edit profile</button></div>
          <div class="card"><h2>Customers working with you</h2>
            ${leads.length ? `<ul>${leads.map(l => `<li><button class="lead" data-act="openArr" data-ev="${esc(l.ids.ev)}" data-sub="${esc(l.ids.sub)}" data-sec="${esc(l.ids.sec)}" data-pid="${esc(l.ids.pid)}"><span><b>${esc(l.who)}: ${esc(l.type)}, ${esc(l.sub)}</b><small>${esc(fmtDate(l.date) || 'Date not set')}${l.city ? ', ' + esc(l.city) : ''}. ${esc(l.pf)}${l.msgs ? '. ' + plural(l.msgs, 'message', 'messages') : ''}</small></span><span class="badge ${l.status === 'booked' ? 'booked' : ''}">${l.status === 'booked' ? 'Booked' : 'Shortlisted'}</span></button></li>`).join('')}</ul>
              <p class="muted small">Open one to see the customer's brief, share photos, message them and agree the terms.</p>`
              : '<p class="muted small">When a customer adds one of your portfolios to a sub-event, it shows here.</p>'}
          </div>
        </aside>
      </div>`;
  }

  function viewPortfolioForm() {
    const d = st.edit; if (!d) { st.view = 'home'; return viewVendorHome(); }
    const imgs = (d.images || []).filter(okImg);
    return `<div class="head"><div><button class="link" data-act="go" data-view="home">‹ Dashboard</button><h1>${d.id ? 'Edit portfolio' : 'New portfolio'}</h1><p class="muted">Make one portfolio for each service, so customers searching for that service find you.</p></div></div>
      <div class="pf-edit">
      <form class="card form" data-form="portfolio">
        <label>Portfolio title<input data-draft="title" name="title" id="pf-title" required value="${esc(d.title)}" placeholder="e.g. Candid wedding photography"></label>
        <div class="row3">
          <label>Service<select data-draft="cat" name="cat" id="pf-cat">${CATS.map(c => opt(c.id, c.name, d.cat)).join('')}</select></label>
          <label>City<input data-draft="city" name="city" id="pf-city" list="cities" value="${esc(d.city)}"></label>
          <label>Area<input data-draft="area" name="area" id="pf-area" value="${esc(d.area)}" placeholder="e.g. Banjara Hills"></label>
        </div>
        <div class="row3">
          <label>Starting price (₹)<input data-draft="price" name="price" id="pf-price" type="number" min="0" step="100" value="${esc(d.price)}"></label>
          <label>Priced<select data-draft="unit" name="unit" id="pf-unit">${UNITS.map(u => opt(u, u, d.unit)).join('')}</select></label>
        </div>
        <label>Description<textarea data-draft="desc" name="desc" id="pf-desc" rows="4" placeholder="What you offer, what's included, how far you travel">${esc(d.desc)}</textarea></label>
        <label>Highlights, one per line<textarea data-draft="highlights" name="highlights" id="pf-highlights" rows="3" placeholder="Two photographers&#10;Edited gallery in 3 weeks">${esc(d.highlights)}</textarea></label>
        <fieldset><legend>Photos</legend>
          <p class="muted small">Up to 4 photos. They are made smaller so they fit in this draft's storage.</p>
          <div class="imgs">${imgs.map((src, i) => `<figure><img src="${esc(src)}" alt="Photo ${i + 1}"><button type="button" class="icon-btn rm" data-act="rmImg" data-i="${i}" aria-label="Remove photo ${i + 1}">×</button></figure>`).join('')}</div>
          ${imgs.length < 4 ? `<label class="file">Add photos<input type="file" id="pf-files" accept="image/*" multiple></label>` : ''}
        </fieldset>
        ${st.err ? `<p class="err" role="alert">${esc(st.err)}</p>` : ''}
        <div class="actions"><button class="btn primary">${d.id ? 'Save changes' : 'Publish portfolio'}</button><button type="button" class="btn" data-act="go" data-view="home">Cancel</button></div>
      </form>
      <div class="preview"><p class="muted small">How customers see it in search</p>${pfCardPreview(d)}</div>
      </div>`;
  }
  function pfCardPreview(d) {
    const v = myVendor(), c = catOf(d.cat);
    const p = { ...d, title: d.title || 'Your portfolio title', images: (d.images || []).filter(okImg) };
    return `<article class="pf-card" id="pf-preview"><div class="pf-media">${media(p)}</div><div class="pf-body"><span class="tag" style="--c:${c.color}">${esc(c.name)}</span><h3>${esc(p.title)}</h3><p class="small muted">${esc(v.business)}, ${esc(d.area ? d.area + ', ' : '')}${esc(d.city)}</p>${Number(d.price) > 0 ? `<p class="price">From ${money(d.price)} <small>${esc(d.unit)}</small></p>` : ''}</div></article>`;
  }

  function viewProfileForm() {
    const v = myVendor();
    return `<div class="head"><div><button class="link" data-act="go" data-view="home">‹ Dashboard</button><h1>Business profile</h1><p class="muted">Customers see these contact details on every portfolio you publish.</p></div></div>
      <form class="card form narrow" data-form="profile">
        <label>Business name<input name="business" id="vp-business" required value="${esc(v.business)}"></label>
        <label>Your name<input name="name" id="vp-name" value="${esc(me.name)}"></label>
        <div class="row3">
          <label>Phone<input name="phone" id="vp-phone" type="tel" value="${esc(v.phone)}"></label>
          <label>Email<input name="email" id="vp-email" type="email" value="${esc(v.email)}"></label>
        </div>
        <div class="row3">
          <label>City<input name="city" id="vp-city" list="cities" value="${esc(v.city)}"></label>
          <label>Area<input name="area" id="vp-area" value="${esc(v.area)}"></label>
        </div>
        <label>About your business<textarea name="about" id="vp-about" rows="3">${esc(v.about)}</textarea></label>
        <div class="actions"><button class="btn primary">Save profile</button><button type="button" class="btn" data-act="go" data-view="home">Cancel</button></div>
      </form>`;
  }

  // ---------- one vendor's arrangements ----------
  const fmtStamp = at => new Date(at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  const dealTerms = ['price', 'advance', 'includes', 'terms'];
  const arrMatch = a => x => x.eventId === a.ev && x.scope === 'arr' && x.sub === a.sub && x.sec === a.sec && x.pid === a.pid;
  function dealLabel(d, side) {
    if (d.okCustomer && d.okVendor) return 'Agreed by both';
    if (side === 'vendor') return d.okCustomer ? 'The customer agreed, waiting for you' : d.okVendor ? 'You agreed, waiting for the customer' : 'Not agreed yet';
    if (side === 'customer') return d.okVendor ? 'The vendor agreed, waiting for you' : d.okCustomer ? 'You agreed, waiting for the vendor' : 'Not agreed yet';
    return d.okVendor ? 'The vendor has agreed' : d.okCustomer ? 'The customer has agreed' : 'Not agreed yet';
  }
  function dealHtml(c, acc) {
    const d = c.v.deal, talk = acc !== 'view', cust = acc === 'owner' || acc === 'manage';
    const k = d.okCustomer && d.okVendor ? 'both' : d.okCustomer || d.okVendor ? 'half' : '';
    const dis = on => on ? '' : 'disabled';
    return `<section class="card deal ${k}" id="deal-card"><h2>Agreement</h2>
      <p class="deal-state">${esc(dealLabel(d, acc === 'vendor' ? 'vendor' : cust ? 'customer' : ''))}</p>
      <div class="sec-meta">
        <label>Agreed price (₹)<input type="number" min="0" step="500" data-af="deal.price" value="${esc(d.price)}" ${dis(talk)}></label>
        <label>Advance (₹)<input type="number" min="0" step="500" data-af="deal.advance" value="${esc(d.advance)}" ${dis(talk)}></label>
      </div>
      <label>What's included<textarea rows="2" data-af="deal.includes" ${dis(talk)}>${esc(d.includes)}</textarea></label>
      <label>Terms<textarea rows="2" data-af="deal.terms" placeholder="Payment dates, cancellation, travel" ${dis(talk)}>${esc(d.terms)}</textarea></label>
      <label class="check"><input type="checkbox" data-af="deal.okCustomer" ${d.okCustomer ? 'checked' : ''} ${dis(cust)}><span>${esc(userName(c.ev.customerId))} agrees to these terms</span></label>
      <label class="check"><input type="checkbox" data-af="deal.okVendor" ${d.okVendor ? 'checked' : ''} ${dis(acc === 'vendor')}><span>${esc(c.vd?.business || 'The vendor')} agrees to these terms</span></label>
      <p class="muted small">Each side ticks its own box. Changing any of the terms clears both ticks, so you both agree to the final version.</p>
    </section>`;
  }

  function viewArr() {
    const c = arrCtx(st.arr), acc = arrAccess(c);
    if (!acc) { st.view = 'home'; st.arr = null; return me.role === 'vendor' ? viewVendorHome() : viewHome(); }
    const { ev, sub, sec, v, p, vd } = c, b = BRIEFS[p.cat] || BRIEFS.other;
    const editBrief = acc === 'owner' || acc === 'manage', talk = acc !== 'view', vendorSide = acc === 'vendor';
    const ro = editBrief ? '' : 'disabled';
    const people = db.shares.filter(arrMatch(st.arr));
    const when = [fmtDate(sub.date), fmtTime(sub.time)].filter(Boolean).join(', ');
    const owner = userName(ev.customerId), ea = evAccess(ev);
    const note = vendorSide ? `You're working on this with ${owner}. ${owner} fills in the brief. You can add photos, send messages and agree the terms.`
      : ea === 'owner' ? '' : ea === 'manage' ? `${owner} shared this event with you, so you can change anything here.`
      : acc === 'manage' ? `${owner} shared this with you, so you can fill in the details and message the vendor.` : `${owner} shared this with you to look at.`;
    const mine = vendorSide ? 'vendor' : 'customer';
    const canRm = r => editBrief || (vendorSide && r.side === 'vendor');
    const refs = v.refs.map((r, i) => okImg(r.src) ? `<figure data-i="${i}"><img src="${esc(r.src)}" alt="${esc(r.caption || 'Reference photo')}">
        <figcaption>${talk ? `<input data-af="refs.${i}.caption" value="${esc(r.caption)}" placeholder="Add a note" aria-label="Note for photo ${i + 1}">` : `<span>${esc(r.caption)}</span>`}<small>Added by ${esc(r.by)}</small></figcaption>
        ${canRm(r) ? `<button class="icon-btn rm" data-act="rmRef" data-i="${i}" aria-label="Remove photo ${i + 1}">×</button>` : ''}</figure>` : '').join('');
    return `<div class="arr">
      <div class="head"><div><button class="link" data-act="arrBack">‹ ${vendorSide ? 'Dashboard' : ea ? 'Back to ' + esc(ev.name) : 'Home'}</button>
          <p class="ev-type">${esc(ev.name)}, ${esc(sub.name)}</p>
          <h1>${esc(sec.title)} with ${esc(vd?.business || p.title)}</h1>
          <p class="muted">${esc(p.title)}${when ? '. ' + esc(when) : ''}${sub.venue ? ', ' + esc(sub.venue) : ''}. ${v.status === 'booked' ? 'Booked' : 'Shortlisted'}.</p></div>
        <div class="actions">${canEditEv(ev) ? `<button class="btn small primary" data-act="shareArr">Share${people.length ? ` (${people.length})` : ''}</button>` : ''}<button class="btn small" data-act="copyArr">Copy as text</button><button class="btn small" data-act="viewPf" data-id="${esc(p.id)}">Portfolio</button></div></div>
      ${note ? `<p class="access-note">${esc(note)}</p>` : ''}
      <div class="arr-grid">
        <div class="arr-main">
          <section class="card form"><h2>Brief</h2>
            ${b.fields.map(([k, label, hint]) => `<label>${esc(label)}<textarea rows="2" data-af="brief.${k}" placeholder="${esc(hint)}" ${ro}>${esc(v.brief[k] || '')}</textarea></label>`).join('')}
          </section>
          <section class="card"><h2>${esc(b.list)}</h2>
            ${v.list.length ? `<ul class="items">${v.list.map((it, i) => `<li><label class="check"><input type="checkbox" data-af="list.${i}.done" ${it.done ? 'checked' : ''} ${ro}><span>${esc(it.text)}</span></label>${editBrief ? `<button class="icon-btn" data-act="rmArrItem" data-i="${i}" aria-label="Remove ${esc(it.text)}">×</button>` : ''}</li>`).join('')}</ul>` : '<p class="muted small">Nothing added yet.</p>'}
            ${editBrief ? `<form class="row add-item" data-form="arrItem"><input name="text" id="arr-item" required placeholder="${esc(b.listHint)}" aria-label="Add to ${esc(b.list)}"><button class="btn small">Add</button></form>` : ''}
            <p class="muted small">Tick an item once it's confirmed with the vendor.</p>
          </section>
          <section class="card"><h2>${esc(b.refs)}</h2>
            ${refs ? `<div class="refs">${refs}</div>` : '<p class="muted small">No photos yet. Add examples of what you have in mind.</p>'}
            ${talk && v.refs.length < 12 ? '<label class="file">Add photos<input type="file" id="arr-files" accept="image/*" multiple></label>' : ''}
          </section>
        </div>
        <aside class="arr-side">
          ${dealHtml(c, acc)}
          <section class="card msgs"><h2>Messages</h2>
            ${v.msgs.length ? `<ol class="thread" id="thread">${v.msgs.map(m => `<li class="msg ${m.by === mine ? 'mine' : ''}"><p class="who"><b>${esc(m.name)}${m.by === 'vendor' ? ', ' + esc(vd?.business || '') : ''}</b> <time>${esc(fmtStamp(m.at))}</time></p><p>${esc(m.text)}</p></li>`).join('')}</ol>` : `<p class="muted small">No messages yet. ${vendorSide ? 'Ask the customer anything about the brief.' : 'Ask the vendor about ideas, timings or prices.'}</p>`}
            ${talk ? `<form class="form" data-form="msg"><label>Message<textarea name="text" id="msg-text" rows="2" required placeholder="Write to ${esc(vendorSide ? owner : vd?.business || 'the vendor')}"></textarea></label><button class="btn primary small">Send</button></form>` : '<p class="muted small">You can read the messages but not reply.</p>'}
          </section>
          ${vendorSide ? '' : `<section class="card"><h3>Vendor contact</h3><dl><dt>Phone</dt><dd>${esc(vd?.phone || 'Not added')}</dd><dt>Email</dt><dd>${esc(vd?.email || 'Not added')}</dd></dl><p class="muted small">Sample contact details, made up for this draft.</p></section>`}
          ${canEditEv(ev) ? `<section class="card"><h3>Who can see this</h3><ul class="people"><li><span><b>${esc(owner)}</b><small>Owner</small></span></li>${people.map(x => `<li><span><b>${esc(x.name)}</b><small>${esc(x.email)}. ${x.role === 'manage' ? 'Can edit' : 'Can view'}</small></span></li>`).join('')}<li><span><b>${esc(vd?.business || 'The vendor')}</b><small>Vendor</small></span></li></ul><button class="btn small" data-act="shareArr">Manage sharing</button></section>` : ''}
        </aside>
      </div>
    </div>`;
  }

  function arrText(c) {
    const { ev, sub, sec, v, p, vd } = c, b = BRIEFS[p.cat] || BRIEFS.other, d = v.deal, L = [];
    L.push(`${ev.name}: ${sub.name}, ${sec.title}`);
    const when = [fmtDate(sub.date), fmtTime(sub.time)].filter(Boolean).join(', ');
    if (when || sub.venue) L.push([when, sub.venue].filter(Boolean).join(' at '));
    L.push('', `Vendor: ${vd?.business || ''} (${p.title})`);
    if (vd?.phone) L.push('Phone: ' + vd.phone);
    if (vd?.email) L.push('Email: ' + vd.email);
    L.push('Status: ' + (v.status === 'booked' ? 'Booked' : 'Shortlisted'));
    const f = b.fields.filter(([k]) => String(v.brief[k] || '').trim());
    if (f.length) { L.push('', 'Brief'); f.forEach(([k, label]) => L.push(`${label}: ${String(v.brief[k]).trim()}`)); }
    if (v.list.length) { L.push('', b.list); v.list.forEach(it => L.push(`- ${it.text}${it.done ? ' (confirmed)' : ''}`)); }
    if (dealTerms.some(k => d[k])) {
      L.push('', 'Agreement');
      if (d.price) L.push('Price: ' + money(d.price));
      if (d.advance) L.push('Advance: ' + money(d.advance));
      if (d.includes) L.push('Includes: ' + d.includes);
      if (d.terms) L.push('Terms: ' + d.terms);
      L.push(dealLabel(d) + '.');
    }
    if (v.refs.length) L.push('', plural(v.refs.length, 'reference photo', 'reference photos') + ' are in the app.');
    return L.join('\n');
  }
  function eventText(e) {
    const L = [`${e.name} (${typeOf(e.type).name})`];
    L.push([fmtDate(e.date), e.city, e.budget ? 'Budget ' + money(e.budget) : ''].filter(Boolean).join(', '));
    e.subs.forEach(s => {
      L.push('', `${s.name}${s.date ? ': ' + [fmtDate(s.date), fmtTime(s.time)].filter(Boolean).join(', ') : ''}${s.venue ? ' at ' + s.venue : ''}`);
      s.sections.forEach(c => {
        const st2 = { todo: 'not started', doing: 'in progress', done: 'done' }[c.status] || '';
        L.push(`- ${c.title} (${st2}${c.budget ? ', budget ' + money(c.budget) : ''})`);
        c.vendors.forEach(v => { const p = pfById(v.pid), vd = vendorOf(p); if (p) L.push(`    ${vd?.business || p.title}, ${v.status === 'booked' ? 'booked' : 'shortlisted'}${vd?.phone ? ', ' + vd.phone : ''}`); });
        if (c.kind === 'guests') { const n = c.guests.reduce((a, g) => a + (Number(g.count) || 1), 0), y = c.guests.filter(g => g.rsvp === 'yes').reduce((a, g) => a + (Number(g.count) || 1), 0); L.push(`    Expected ${c.expected || 0}, invited ${n}, coming ${y}`); }
      });
    });
    return L.join('\n');
  }
  function copyText(text) {
    try {
      navigator.clipboard.writeText(text).then(() => toast('Copied. You can paste it into WhatsApp, email or a note.'), () => openModal({ type: 'copy', text }));
    } catch { openModal({ type: 'copy', text }); }
  }

  function setArrField(el) {
    const c = arrCtx(st.arr), acc = arrAccess(c); if (!c) return;
    const [root, a, b2] = el.dataset.af.split('.');
    const cust = acc === 'owner' || acc === 'manage', talk = acc && acc !== 'view';
    const v = el.type === 'checkbox' ? el.checked : el.value;
    if (root === 'brief' && cust) c.v.brief[a] = v;
    else if (root === 'list' && cust && c.v.list[a]) c.v.list[a][b2] = v;
    else if (root === 'refs' && talk && c.v.refs[a]) c.v.refs[a][b2] = v;
    else if (root === 'deal') {
      const d = c.v.deal;
      if (a === 'okCustomer' && cust) d.okCustomer = v;
      else if (a === 'okVendor' && acc === 'vendor') d.okVendor = v;
      else if (dealTerms.includes(a) && talk) {
        if (String(d[a] ?? '') === String(v)) return;
        d[a] = v;
        if (d.okCustomer || d.okVendor) { d.okCustomer = false; d.okVendor = false; toast('The terms changed, so both agreement ticks were cleared.'); }
      } else return;
      persist();
      const card = $('#deal-card'); if (card) card.outerHTML = dealHtml(c, acc);
      return;
    } else return;
    persist();
  }
  async function addRefs(files) {
    const c = arrCtx(st.arr), acc = arrAccess(c); if (!c || !acc || acc === 'view') return;
    const list = [...files].filter(f => f.type.startsWith('image/')), room = 12 - c.v.refs.length;
    for (const f of list.slice(0, room)) { try { const src = await shrink(f); c.v.refs.push({ src: R ? await R.uploadPhoto(src) : src, caption: '', by: me.name, side: acc === 'vendor' ? 'vendor' : 'customer' }); } catch { toast('One of those photos could not be saved.'); } }
    if (list.length > room) toast('This draft holds up to 12 reference photos for each vendor.');
    persist(); render();
  }

  function shareModal(m) {
    const ev = db.events.find(e => e.id === m.ev); if (!ev || !canEditEv(ev)) return '';
    const isArr = m.scope === 'arr', c = isArr ? arrCtx(m) : null;
    if (isArr && !c) return '';
    const list = db.shares.filter(x => isArr ? arrMatch(m)(x) : x.eventId === ev.id && x.scope === 'event');
    const what = isArr ? `${c.sub.name}, ${c.sec.title} with ${c.vd?.business || c.p.title}` : ev.name;
    const roles = isArr ? [['view', 'Can view', 'Sees the brief, photos, agreement and messages'], ['manage', 'Can edit', 'Can also fill in the brief and message the vendor']]
      : [['view', 'Can view', 'Sees every sub-event, vendor and guest list'], ['manage', 'Can manage', 'Can change anything except deleting the event']];
    const has = email => R || db.users.some(u => String(u.email || '').toLowerCase() === email);
    return `<div class="sheet-head"><div><h2>Share ${esc(what)}</h2><p class="muted">${isArr ? 'For the person handling this on the day, like a cousin looking after photography. They see only this vendor\'s details, not the rest of your event.' : 'Give family or a planner access to the whole event.'}</p></div><button class="icon-btn" data-act="closeModal" aria-label="Close">×</button></div>
      <ul class="people"><li><span><b>${esc(userName(ev.customerId))}</b><small>Owner</small></span></li>
        ${list.map(x => `<li data-share="${esc(x.id)}"><span><b>${esc(x.name)}</b><small>${esc(x.email)}${has(x.email) ? '' : '. No account in this browser yet'}</small></span>
          <select data-share-role aria-label="Access for ${esc(x.name)}">${roles.map(([r, l]) => opt(r, l, x.role)).join('')}</select>
          <button class="icon-btn" data-act="rmShare" aria-label="Stop sharing with ${esc(x.name)}">×</button></li>`).join('')}</ul>
      <form class="form" data-form="share">
        <div class="row3"><label>Name<input name="name" id="sh-name" placeholder="e.g. Kiran"></label><label>Email<input name="email" id="sh-email" type="email" required placeholder="name@example.com"></label></div>
        <fieldset><legend>What they can do</legend>${roles.map(([r, l, hint], i) => `<label class="check"><input type="radio" name="role" value="${r}" ${i === 0 ? 'checked' : ''}><span><b>${esc(l)}.</b> ${esc(hint)}</span></label>`).join('')}</fieldset>
        <button class="btn primary">Give access</button>
      </form>
      <div class="note-box"><p class="small">${R ? '<b>They see it when they log in to Utsav with that email.</b> If they\'re new, send them this site\'s address and ask them to create a customer account with that email. You can also copy the details as text.' : '<b>In this draft, sharing works on this device only.</b> The person logs in to Utsav in this same browser with a customer account under that email. To send the details to someone on another phone today, copy them as text.'}</p>
        <button class="btn small" data-act="${isArr ? 'copyArr' : 'copyEv'}">Copy as text</button></div>`;
  }
  function copyModal(m) {
    return `<div class="sheet-head"><h2>Copy these details</h2><button class="icon-btn" data-act="closeModal" aria-label="Close">×</button></div>
      <p class="muted small">This browser didn't allow copying in one tap. Select the text below and copy it.</p>
      <textarea id="copy-text" rows="14" readonly>${esc(m.text)}</textarea>
      <div class="actions"><button class="btn primary" data-act="selectCopy">Select all</button><button class="btn" data-act="closeModal">Close</button></div>`;
  }

  // ---------- modals ----------
  function pfModal(p) {
    const v = vendorOf(p), c = catOf(p.cat), imgs = (p.images || []).filter(okImg);
    const others = db.portfolios.filter(x => x.vendorId === p.vendorId && x.id !== p.id);
    const tg = targetInfo();
    const own = me.role === 'vendor' && v?.userId === me.id;
    return `<div class="sheet-head"><div><span class="tag" style="--c:${c.color}">${esc(c.name)}</span><h2>${esc(p.title)}</h2><p class="muted">${esc(v?.business || '')}, ${esc(p.area ? p.area + ', ' : '')}${esc(p.city)}</p></div><button class="icon-btn" data-act="closeModal" aria-label="Close">×</button></div>
      <div class="gallery-wrap"><div class="gallery" id="gallery" tabindex="0" aria-label="Photos">${imgs.length ? imgs.map((s, i) => `<img src="${esc(s)}" alt="Photo ${i + 1} of ${esc(p.title)}">`).join('') : `<div>${art(p)}</div>`}</div>
        ${imgs.length > 1 ? '<div class="gal-nav"><button class="btn small" data-act="gal" data-d="-1" aria-label="Previous photo">‹</button><button class="btn small" data-act="gal" data-d="1" aria-label="Next photo">›</button></div>' : ''}</div>
      ${p.price ? `<p class="price big">From ${money(p.price)} <small>${esc(p.unit)}</small></p>` : ''}
      ${p.desc ? `<p>${esc(p.desc)}</p>` : ''}
      ${(p.highlights || []).length ? `<ul class="hl">${p.highlights.map(h => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}
      <div class="contact">
        <h3>Contact ${esc(v?.business || '')}</h3>
        ${v?.about ? `<p class="small">${esc(v.about)}</p>` : ''}
        <dl>
          <dt>Phone</dt><dd>${v?.phone ? `<a href="tel:${esc(v.phone.replace(/[^\d+]/g, ''))}">${esc(v.phone)}</a>` : 'Not added'}</dd>
          <dt>Email</dt><dd>${v?.email ? `<a href="mailto:${esc(v.email)}">${esc(v.email)}</a>` : 'Not added'}</dd>
          <dt>Area</dt><dd>${esc([v?.area, v?.city].filter(Boolean).join(', ') || 'Not added')}</dd>
        </dl>
        <p class="muted small">Sample contact details, made up for this draft.</p>
      </div>
      ${others.length ? `<h3>More from this vendor</h3><div class="chips">${others.map(o => `<button class="chip-btn" data-act="viewPf" data-id="${esc(o.id)}">${esc(o.title)}</button>`).join('')}</div>` : ''}
      <div class="actions sheet-actions">
        ${me.role === 'customer' ? `<button class="btn primary" data-act="addPf" data-id="${esc(p.id)}">${tg ? 'Add to ' + esc(tg.sub.name) + ', ' + esc(tg.sec.title) : 'Add to a sub-event'}</button>` : ''}
        ${own ? `<p class="muted small">This is how customers see your portfolio.</p><button class="btn primary" data-act="editPf" data-id="${esc(p.id)}">Edit</button>` : ''}
        <button class="btn" data-act="closeModal">Close</button>
      </div>`;
  }

  function pickModal(m) {
    const p = pfById(m.pid), evs = editableEvents();
    if (!evs.length) return `<div class="sheet-head"><h2>Add to a sub-event</h2><button class="icon-btn" data-act="closeModal" aria-label="Close">×</button></div>
      <p>You don't have an event yet. Create one first, then add ${esc(vendorOf(p)?.business || 'this vendor')} to it.</p>
      <div class="actions"><button class="btn primary" data-act="newFromPick">Plan a new event</button><button class="btn" data-act="closeModal">Cancel</button></div>`;
    const ev = evs.find(e => e.id === m.ev) || evs[0]; m.ev = ev.id;
    const sub = ev.subs.find(s => s.id === m.sub) || ev.subs[0]; m.sub = sub?.id || '';
    const secs = (sub?.sections || []).filter(s => s.kind !== 'guests').sort((a, b) => (b.cat === p.cat) - (a.cat === p.cat));
    const match = secs.find(s => s.cat === p.cat);
    return `<div class="sheet-head"><div><h2>Add ${esc(vendorOf(p)?.business || p.title)}</h2><p class="muted">${esc(p.title)}</p></div><button class="icon-btn" data-act="closeModal" aria-label="Close">×</button></div>
      <form class="form" data-form="pick">
        <label>Event<select data-pick="ev" id="pk-ev">${evs.map(e => opt(e.id, e.name, ev.id)).join('')}</select></label>
        ${sub ? `<label>Sub-event<select data-pick="sub" id="pk-sub">${ev.subs.map(s => opt(s.id, s.name + (s.date ? ', ' + fmtDate(s.date) : ''), sub.id)).join('')}</select></label>
        <label>Section<select name="sec" id="pk-sec">${secs.map(s => opt(s.id, s.title, match?.id)).join('')}${match ? '' : opt('new', 'New section: ' + catOf(p.cat).name, 'new')}</select></label>
        <div class="actions"><button class="btn primary">Add vendor</button><button type="button" class="btn" data-act="closeModal">Cancel</button></div>`
        : `<p>This event has no sub-events yet. Add one from the event page first.</p>`}
      </form>`;
  }

  function addSubModal() {
    const e = findEv(st.ev); if (!e) return '';
    const have = new Set(e.subs.map(s => s.name.toLowerCase()));
    const sugg = typeOf(e.type).subs.map(x => x[0]).filter(n => !have.has(n.toLowerCase()));
    return `<div class="sheet-head"><h2>Add a sub-event</h2><button class="icon-btn" data-act="closeModal" aria-label="Close">×</button></div>
      <form class="form" data-form="addSub">
        <label>Name<input name="name" id="sub-name" required placeholder="e.g. Mehendi"></label>
        ${sugg.length ? `<div class="chips">${sugg.map(n => `<button type="button" class="chip-btn" data-act="fillSub" data-name="${esc(n)}">${esc(n)}</button>`).join('')}</div>` : ''}
        <label>Date<input type="date" name="date" id="sub-date"></label>
        <p class="muted small">It starts with photography, catering, decor and guest list sections.</p>
        <div class="actions"><button class="btn primary">Add sub-event</button><button type="button" class="btn" data-act="closeModal">Cancel</button></div>
      </form>`;
  }

  function confirmModal(m) {
    return `<h2>${esc(m.title)}</h2><p>${esc(m.text)}</p>
      <div class="actions"><button class="btn primary ${m.danger ? 'danger-fill' : ''}" data-act="confirmYes">${esc(m.yes)}</button><button class="btn" data-act="closeModal">Keep it</button></div>`;
  }

  function renderModal() {
    const m = st.modal, el = $('#modal');
    let inner = '';
    if (m?.type === 'pf') { const p = pfById(m.pid); if (p) inner = pfModal(p); }
    else if (m?.type === 'pick') inner = pickModal(m);
    else if (m?.type === 'addSub') inner = addSubModal();
    else if (m?.type === 'confirm') inner = confirmModal(m);
    else if (m?.type === 'share') inner = shareModal(m);
    else if (m?.type === 'copy') inner = copyModal(m);
    if (!inner) { st.modal = null; el.className = ''; el.innerHTML = ''; document.body.classList.remove('locked'); return; }
    el.className = 'open';
    el.innerHTML = `<div class="backdrop" data-act="closeModal"></div><div class="sheet" role="dialog" aria-modal="true" tabindex="-1">${inner}</div>`;
    document.body.classList.add('locked');
    const first = el.querySelector('input:not([type=hidden]), select') || el.querySelector('.sheet');
    first?.focus({ preventScroll: true });
  }
  function openModal(m) { st.modal = m; renderModal(); }
  function closeModal() { st.modal = null; pending = null; renderModal(); }
  function ask(title, text, yes, fn, danger = true) { pending = fn; openModal({ type: 'confirm', title, text, yes, danger }); }

  // ---------- render ----------
  const app = $('#app');
  function body() {
    if (st.view === 'arr') return viewArr();
    if (me.role === 'customer') {
      if (st.view === 'event') return viewEvent();
      if (st.view === 'new') return viewNewEvent();
      if (st.view === 'search') return viewSearch();
      st.view = 'home'; return viewHome();
    }
    if (st.view === 'portfolio') return viewPortfolioForm();
    if (st.view === 'profile') return viewProfileForm();
    st.view = 'home'; return viewVendorHome();
  }
  function render() {
    app.innerHTML = me ? header() + `<main class="wrap">${body()}</main>` + footer() : viewLogin();
    // Shared with view-only access: nothing in the event can be changed.
    document.querySelectorAll('.ro input, .ro select, .ro textarea').forEach(x => { x.disabled = true; });
    const th = $('#thread'); if (th) th.scrollTop = th.scrollHeight;
    renderModal();
  }
  function go(view) { st.view = view; st.err = ''; st.modal = null; render(); window.scrollTo(0, 0); }

  let toastTimer;
  function toast(msg) {
    const t = $('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 3500);
  }
  function refocus(sel) { const el = document.querySelector(sel); el?.focus({ preventScroll: true }); }

  function login(u) { me = u; sessionSet(u.id); st.err = ''; st.target = null; st.ev = null; go('home'); }
  // Hosted site: load everything this person can see, then show their home.
  async function enterRemote(u, fresh = true) {
    me = u; st.role = u.role;
    app.innerHTML = '<p class="boot">Loading your events…</p>';
    db = await R.loadAll(u);
    if (fresh) { st.err = ''; st.target = null; st.ev = null; st.view = 'home'; }
    render(); if (fresh) window.scrollTo(0, 0);
  }
  async function remoteLogin(email, pw) {
    try {
      const user = await R.signIn(email, pw);
      const u = await R.profileFor(user);
      if (!u) { await R.signOut(); st.err = 'That account isn\'t set up for Utsav. Create an account instead.'; return render(); }
      if (u.role !== st.role) { await R.signOut(); st.err = `This is a ${u.role} account. Switch to "${u.role === 'vendor' ? 'I\'m a vendor' : 'I\'m planning an event'}" to log in.`; return render(); }
      await enterRemote(u);
    } catch (e) { st.err = /invalid/i.test(e?.message || '') ? 'That email and password don\'t match an account.' : /confirm/i.test(e?.message || '') ? 'Open the confirmation link we emailed you first, then log in.' : 'Couldn\'t log in just now. Check your connection and try again.'; render(); }
  }

  // ---------- actions ----------
  const acts = {
    go: b => go(b.dataset.view),
    role: b => { st.role = b.dataset.role; st.err = ''; render(); },
    authMode: () => { st.authMode = st.authMode === 'login' ? 'signup' : 'login'; st.err = ''; render(); },
    demo: b => {
      if (R) return remoteLogin(b.dataset.email || (st.role === 'customer' ? 'priya@example.com' : 'lens@example.com'), 'demo123');
      const u = db.users.find(x => x.email === (b.dataset.email || (st.role === 'customer' ? 'priya@example.com' : 'lens@example.com'))); if (u) login(u); else { st.err = 'The demo account was removed. Reset the demo data to bring it back.'; render(); } },
    logout: async () => {
      if (R) { try { await R.flush(db); } catch {} await R.signOut(); db = { version: 2, remote: true, users: [], vendors: [], portfolios: [], events: [], shares: [] }; }
      me = null; sessionSet(null); st.view = 'home'; st.target = null; st.edit = null; st.authMode = 'login'; render(); window.scrollTo(0, 0); },
    openEv: b => { st.ev = b.dataset.id; st.sub = null; go('event'); },
    pickSub: b => { st.sub = b.dataset.id; render(); },
    addSubOpen: () => openModal({ type: 'addSub' }),
    fillSub: b => { const i = $('#sub-name'); if (i) { i.value = b.dataset.name; i.focus(); } },
    askDelEv: b => { const { ev } = getCtx(b); if (!ev) return; ask('Delete this event?', `This removes ${ev.name} with all its sub-events, sections and guests.`, 'Delete event', () => { db.events = db.events.filter(x => x !== ev); persist(); go('home'); }); },
    askDelSub: b => { const { ev, sub } = getCtx(b); if (!sub) return; ask('Remove this sub-event?', `This removes ${sub.name} with its sections, vendors and guest list.`, 'Remove sub-event', () => { ev.subs = ev.subs.filter(x => x !== sub); st.sub = null; persist(); closeModal(); render(); }); },
    askDelSec: b => { const { sub, sec } = getCtx(b); if (!sec) return; ask('Remove this section?', `This removes ${sec.title} from ${sub.name}, with its vendors, notes and to-dos.`, 'Remove section', () => { sub.sections = sub.sections.filter(x => x !== sec); persist(); closeModal(); render(); }); },
    quickSec: b => { const { sub } = getCtx(b); const c = catOf(b.dataset.cat); sub.sections.push(newSection(c.name, c.id)); persist(); render(); },
    quickGuests: b => { const { sub } = getCtx(b); sub.sections.push(newSection('Guest list', null, 'guests')); persist(); render(); },
    findFor: b => { const { ev, sub, sec } = getCtx(b); st.target = { ev: ev.id, sub: sub.id, sec: sec.id }; st.q = { text: '', cat: sec.cat || '', city: ev.city || '', max: '' }; go('search'); },
    rmVendor: b => { const { sec, i } = getCtx(b); sec.vendors.splice(i, 1); persist(); render(); },
    rmItem: b => { const { sec, i } = getCtx(b); sec.items.splice(i, 1); persist(); render(); },
    rmGuest: b => { const { sec, i } = getCtx(b); sec.guests.splice(i, 1); persist(); render(); },
    viewPf: b => openModal({ type: 'pf', pid: b.dataset.id }),
    addPf: b => {
      const tg = targetInfo();
      if (tg) { addVendorTo(tg.ev, tg.sub, tg.sec.id, b.dataset.id); st.modal = null; render(); }
      else openModal({ type: 'pick', pid: b.dataset.id });
    },
    newFromPick: () => go('new'),
    goTarget: () => { const tg = targetInfo(); if (!tg) return; st.ev = tg.ev.id; st.sub = tg.sub.id; st.target = null; st.q = { text: '', cat: '', city: '', max: '' }; go('event'); },
    clearTarget: () => { st.target = null; render(); },
    clearSearch: () => { st.q = { text: '', cat: '', city: '', max: '' }; render(); },
    searchCat: b => { const c = b.dataset.cat; st.q.cat = st.q.cat === c && st.view === 'search' ? '' : c; if (st.view !== 'search') { st.q.text = ''; go('search'); } else render(); },
    pickType: b => {
      const f = $('form[data-form="newEvent"]');
      if (f) st.nd = { name: fv(f, 'name'), date: fv(f, 'date'), city: fv(f, 'city'), budget: fv(f, 'budget'), extra: fv(f, 'extra') };
      st.newType = b.dataset.id; render();
    },
    newPortfolio: () => { const v = myVendor(); st.edit = { id: null, title: '', cat: 'photography', city: v.city || '', area: v.area || '', price: '', unit: 'per event', desc: '', highlights: '', images: [] }; go('portfolio'); },
    editPf: b => { const p = pfById(b.dataset.id); if (!p) return; st.edit = { ...p, highlights: (p.highlights || []).join('\n'), images: (p.images || []).slice() }; go('portfolio'); },
    askDelPf: b => { const p = pfById(b.dataset.id); if (!p) return; ask('Delete this portfolio?', `Customers will no longer find ${p.title}, and it comes off any plans it was added to.`, 'Delete portfolio', () => {
      db.portfolios = db.portfolios.filter(x => x !== p);
      db.events.forEach(e => e.subs.forEach(s => s.sections.forEach(c => { c.vendors = c.vendors.filter(v => v.pid !== p.id); })));
      persist(); closeModal(); render();
    }); },
    rmImg: b => { st.edit.images.splice(Number(b.dataset.i), 1); render(); },
    askReset: () => ask('Reset the demo data?', 'This puts back the sample vendors and the demo events, and removes every account, event and portfolio added in this browser. You will be logged out.', 'Reset demo data', () => {
      db = seed(); canSave = true; persist(); me = null; sessionSet(null); st.view = 'home'; st.target = null; st.edit = null; closeModal(); render(); window.scrollTo(0, 0);
    }),
    gal: b => { const g = $('#gallery'); if (g) g.scrollBy({ left: Number(b.dataset.d) * g.clientWidth, behavior: 'smooth' }); },
    openArr: b => {
      const g = a => b.closest('[' + a + ']')?.getAttribute(a);
      st.arr = { ev: g('data-ev'), sub: g('data-sub'), sec: g('data-sec'), pid: b.dataset.pid || g('data-pid') };
      go('arr');
    },
    arrBack: () => {
      const c = arrCtx(st.arr);
      if (me.role === 'customer' && c && evAccess(c.ev)) { st.ev = c.ev.id; st.sub = c.sub.id; go('event'); }
      else go('home');
    },
    shareEv: () => openModal({ type: 'share', scope: 'event', ev: st.ev }),
    shareArr: () => openModal({ type: 'share', scope: 'arr', ...st.arr }),
    copyEv: () => { const e = findEv(st.ev); if (e) copyText(eventText(e)); },
    copyArr: () => { const c = arrCtx(st.arr); if (c && arrAccess(c)) copyText(arrText(c)); },
    selectCopy: () => { const t = $('#copy-text'); if (t) { t.focus(); t.select(); } },
    rmArrItem: b => { const c = arrCtx(st.arr), acc = arrAccess(c); if (acc !== 'owner' && acc !== 'manage') return; c.v.list.splice(Number(b.dataset.i), 1); persist(); render(); },
    rmRef: b => {
      const c = arrCtx(st.arr), acc = arrAccess(c), r = c?.v.refs[Number(b.dataset.i)]; if (!r) return;
      if (!(acc === 'owner' || acc === 'manage' || (acc === 'vendor' && r.side === 'vendor'))) return;
      c.v.refs.splice(Number(b.dataset.i), 1); persist(); render();
    },
    rmShare: b => {
      const sh = db.shares.find(x => x.id === b.closest('[data-share]')?.dataset.share);
      if (!sh || !canEditEv(db.events.find(e => e.id === sh.eventId))) return;
      db.shares = db.shares.filter(x => x !== sh); persist(); renderModal(); toast(sh.name + ' no longer has access.');
    },
    closeModal: () => closeModal(),
    confirmYes: () => { const f = pending; pending = null; f?.(); }
  };
  // Steps that change an event need owner or manage access.
  ['askDelSub', 'askDelSec', 'quickSec', 'quickGuests', 'findFor', 'rmVendor', 'rmItem', 'rmGuest', 'addSubOpen'].forEach(k => {
    const fn = acts[k];
    acts[k] = (b, e) => { const c = getCtx(b); if (canEditEv(c.ev || findEv(st.ev))) fn(b, e); };
  });
  const delEv = acts.askDelEv;
  acts.askDelEv = (b, e) => { if (evAccess(getCtx(b).ev) === 'owner') delEv(b, e); };

  // ---------- forms ----------
  const forms = {
    auth: (f, fd) => {
      const email = String(fd.get('email') || '').trim().toLowerCase(), pw = String(fd.get('password') || '');
      if (!email || !pw) { st.err = 'Enter your email and password.'; return render(); }
      if (R && st.authMode === 'login') return remoteLogin(email, pw);
      if (st.authMode === 'login') {
        const u = db.users.find(x => x.email.toLowerCase() === email);
        if (!u || u.pass !== hash(pw)) { st.err = 'That email and password don\'t match an account here.'; return render(); }
        if (u.role !== st.role) { st.err = `This is a ${u.role} account. Switch to "${u.role === 'vendor' ? 'I\'m a vendor' : 'I\'m planning an event'}" to log in.`; return render(); }
        return login(u);
      }
      const name = String(fd.get('name') || '').trim(), city = String(fd.get('city') || '').trim();
      if (!name) { st.err = 'Enter your name.'; return render(); }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { st.err = 'Enter a valid email address.'; return render(); }
      if (pw.length < 6) { st.err = 'Use a password of at least 6 characters.'; return render(); }
      if (R) {
        const meta = { role: st.role, name, city, business: String(fd.get('business') || '').trim() || name, phone: String(fd.get('phone') || '').trim() };
        R.signUp(email, pw, meta).then(async d => {
          if (!d.session) { st.authMode = 'login'; st.err = ''; render(); toast(`We emailed a confirmation link to ${email}. Open it, then log in here.`); return; }
          const u = await R.profileFor(d.user);
          if (u) { await enterRemote(u); toast(st.role === 'vendor' ? 'Welcome. Create a portfolio so customers can find you.' : 'Welcome. Start by planning your first event.'); }
        }).catch(e => { st.err = /registered|exists/i.test(e?.message || '') ? 'An account with that email already exists. Log in instead.' : 'Couldn\'t create the account: ' + (e?.message || 'please try again') + '.'; render(); });
        return;
      }
      if (db.users.some(x => x.email.toLowerCase() === email)) { st.err = 'An account with that email already exists. Log in instead.'; return render(); }
      const u = { id: uid('u'), role: st.role, name, email, pass: hash(pw), city };
      db.users.push(u);
      if (st.role === 'vendor') {
        const business = String(fd.get('business') || '').trim() || name;
        db.vendors.push({ id: uid('v'), userId: u.id, business, phone: String(fd.get('phone') || '').trim(), email, city, area: '', about: '' });
      }
      persist(); login(u);
      toast(st.role === 'vendor' ? 'Welcome. Create a portfolio so customers can find you.' : 'Welcome. Start by planning your first event.');
    },
    newEvent: (f, fd) => {
      const name = String(fd.get('name') || '').trim();
      if (!name) { f.elements.namedItem('name').focus(); toast('Give the event a name.'); return; }
      const t = typeOf(st.newType);
      let names = fd.getAll('sub').map(String);
      String(fd.get('extra') || '').split(',').map(s => s.trim()).filter(Boolean).forEach(n => { if (!names.some(x => x.toLowerCase() === n.toLowerCase())) names.push(n); });
      if (!names.length) names = ['Main event'];
      const date = String(fd.get('date') || '');
      const mainName = t.subs.find(x => x[1])?.[0];
      const subs = names.map(n => newSub(n, (names.length === 1 || n === 'Wedding day' || (t.id !== 'wedding' && n === mainName)) ? date : ''));
      const e = { id: uid('ev'), customerId: me.id, ownerName: me.name, type: t.id, name, date, city: String(fd.get('city') || '').trim(), budget: Number(fd.get('budget')) || 0, subs, created: Date.now() };
      db.events.push(e); persist(); st.nd = null;
      st.ev = e.id; st.sub = subs[0].id; go('event');
      toast('Event created with ' + plural(subs.length, 'sub-event', 'sub-events') + '.');
    },
    addSub: (f, fd) => {
      const e = findEv(st.ev), name = String(fd.get('name') || '').trim();
      if (!e || !name) return;
      const s = newSub(name, String(fd.get('date') || '')); e.subs.push(s); persist();
      st.sub = s.id; st.modal = null; render();
    },
    addSec: (f, fd) => {
      const { sub } = getCtx(f), title = String(fd.get('title') || '').trim();
      if (!sub || !title) return;
      sub.sections.push(newSection(title, String(fd.get('cat') || '') || null)); persist(); render();
    },
    addItem: (f, fd) => {
      const { sec } = getCtx(f), text = String(fd.get('text') || '').trim();
      if (!sec || !text) return;
      sec.items.push({ text, done: false }); persist(); render();
      refocus(`[data-sec="${sec.id}"] .add-item input`);
    },
    addGuest: (f, fd) => {
      const { sec } = getCtx(f), name = String(fd.get('name') || '').trim();
      if (!sec || !name) return;
      sec.guests.push({ name, phone: String(fd.get('phone') || '').trim(), count: Math.max(1, Number(fd.get('count')) || 1), side: String(fd.get('side') || ''), rsvp: 'pending' });
      persist(); render(); refocus(`[data-sec="${sec.id}"] .add-guest input`);
    },
    bulkGuests: (f, fd) => {
      const { sec } = getCtx(f); if (!sec) return;
      const rows = String(fd.get('list') || '').split('\n').map(l => l.split(',').map(s => s.trim())).filter(r => r[0]);
      rows.forEach(([name, phone, count]) => sec.guests.push({ name, phone: phone || '', count: Math.max(1, Number(count) || 1), side: '', rsvp: 'pending' }));
      persist(); render(); toast('Added ' + plural(rows.length, 'guest', 'guests') + '.');
    },
    search: () => {},
    arrItem: (f, fd) => {
      const c = arrCtx(st.arr), acc = arrAccess(c), text = String(fd.get('text') || '').trim();
      if (!text || !(acc === 'owner' || acc === 'manage')) return;
      c.v.list.push({ text, done: false }); persist(); render(); refocus('#arr-item');
    },
    msg: (f, fd) => {
      const c = arrCtx(st.arr), acc = arrAccess(c), text = String(fd.get('text') || '').trim();
      if (!text || !acc || acc === 'view') return;
      c.v.msgs.push({ by: acc === 'vendor' ? 'vendor' : 'customer', name: me.name, text, at: Date.now() });
      persist(); render(); refocus('#msg-text');
    },
    share: (f, fd) => {
      const m = st.modal, ev = db.events.find(e => e.id === m?.ev);
      if (!ev || !canEditEv(ev)) return;
      const email = String(fd.get('email') || '').trim().toLowerCase(), role = fd.get('role') === 'manage' ? 'manage' : 'view';
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { toast('Enter a valid email address.'); return; }
      const ownerEmail = ev.customerId === me.id ? me.email : db.users.find(u => u.id === ev.customerId)?.email;
      if (String(ownerEmail || '').toLowerCase() === email) { toast('That email is the owner of this event.'); return; }
      const u = R ? null : db.users.find(x => String(x.email || '').toLowerCase() === email);
      if (u?.role === 'vendor') { toast('That email belongs to a vendor account. Vendors see their own details from their dashboard.'); return; }
      const name = String(fd.get('name') || '').trim() || u?.name || email.split('@')[0];
      const same = x => x.email === email && (m.scope === 'arr' ? arrMatch(m)(x) : x.eventId === ev.id && x.scope === 'event');
      const old = db.shares.find(same);
      if (old) Object.assign(old, { role, name });
      else db.shares.push({ id: uid('sh'), eventId: ev.id, scope: m.scope, ...(m.scope === 'arr' ? { sub: m.sub, sec: m.sec, pid: m.pid } : {}), email, name, role, by: me.id, at: Date.now() });
      persist(); render();
      toast(R ? `${name} can see it when they log in with ${email}.` : u ? `${name} can see it next time they log in on this device.` : `Saved. ${name} will see it after creating a customer account with ${email} on this device.`);
    },
    pick: (f, fd) => {
      const m = st.modal, ev = findEv(m.ev), sub = ev?.subs.find(s => s.id === m.sub);
      if (!sub) return;
      addVendorTo(ev, sub, String(fd.get('sec')), m.pid);
      st.modal = null; render();
    },
    portfolio: () => {
      const d = st.edit, v = myVendor();
      if (!d.title.trim()) { st.err = 'Give the portfolio a title.'; render(); refocus('#pf-title'); return; }
      const rec = { title: d.title.trim(), cat: d.cat, city: d.city.trim(), area: d.area.trim(), price: Number(d.price) || 0, unit: d.unit, desc: d.desc.trim(), highlights: d.highlights.split('\n').map(s => s.trim()).filter(Boolean), images: d.images.filter(okImg) };
      const old = d.id && pfById(d.id);
      if (old && old.vendorId === v.id) Object.assign(old, rec);
      else db.portfolios.push({ id: uid('p'), vendorId: v.id, created: Date.now(), ...rec });
      const saved = persist();
      st.edit = null; go('home');
      if (saved !== false) toast(old ? 'Portfolio saved.' : 'Portfolio published. Customers can now find it in search.');
    },
    profile: (f, fd) => {
      const v = myVendor(), g = k => String(fd.get(k) || '').trim();
      if (!g('business')) { toast('Add your business name.'); return; }
      Object.assign(v, { business: g('business'), phone: g('phone'), email: g('email'), city: g('city'), area: g('area'), about: g('about') });
      if (g('name')) me.name = g('name');
      if (R) R.saveProfile(me);
      persist(); go('home'); toast('Profile saved.');
    }
  };

  function setField(el) {
    const c = getCtx(el), lvl = el.dataset.lvl, key = el.dataset.set;
    if (!canEditEv(c.ev)) return;
    const obj = { ev: c.ev, sub: c.sub, sec: c.sec, item: c.sec?.items[c.i], guest: c.sec?.guests[c.i] }[lvl];
    if (!obj) return;
    let v = el.type === 'checkbox' ? el.checked : el.type === 'number' ? (Number(el.value) || 0) : el.value;
    if (key === 'name' || key === 'title') { v = String(v).trim(); if (!v) { el.value = obj[key]; return; } }
    obj[key] = v; persist();
    // Update the bits that depend on this field without redrawing the page, so focus stays put.
    if (c.ev) { const b = $('#budget-sum'); if (b) b.innerHTML = budgetHtml(c.ev); }
    if (lvl === 'sub') { const t = document.querySelector(`[data-tab="${c.sub.id}"]`); if (t) t.innerHTML = tabHtml(c.sub); }
    if (lvl === 'sec' && key === 'status') el.closest('.sec').className = 'card sec ' + v;
    if (lvl === 'guest') { const g = document.getElementById('gs-' + c.sec.id); if (g) g.innerHTML = guestSummary(c.sec); }
  }

  async function addImages(files) {
    const d = st.edit; if (!d) return;
    const list = [...files].filter(f => f.type.startsWith('image/')), room = 4 - d.images.length;
    for (const f of list.slice(0, room)) { try { const src = await shrink(f); d.images.push(R ? await R.uploadPhoto(src) : src); } catch { toast('One of those photos could not be saved.'); } }
    if (list.length > room) toast('A portfolio holds up to 4 photos in this draft.');
    render();
  }
  function shrink(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const s = Math.min(1, 720 / Math.max(img.width, img.height)), cv = document.createElement('canvas');
        cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url); res(cv.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('bad image')); };
      img.src = url;
    });
  }

  // ---------- events ----------
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    if (b.hasAttribute('data-edit') && b.closest('.ro')) return;
    const fn = acts[b.dataset.act];
    if (fn) { e.preventDefault(); fn(b, e); }
  });
  const EDIT_FORMS = ['addSub', 'addSec', 'addItem', 'addGuest', 'bulkGuests'];
  document.addEventListener('submit', e => {
    const f = e.target.closest('form[data-form]'); if (!f) return;
    e.preventDefault();
    if (f.closest('.ro')) return;
    if (EDIT_FORMS.includes(f.dataset.form) && !canEditEv(getCtx(f).ev || findEv(st.ev))) return;
    forms[f.dataset.form]?.(f, new FormData(f));
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.closest('.ro')) return;
    if (t.matches('[data-af]')) setArrField(t);
    else if (t.id === 'arr-files') addRefs(t.files);
    else if (t.matches('[data-share-role]')) {
      const sh = db.shares.find(x => x.id === t.closest('[data-share]')?.dataset.share);
      if (sh && canEditEv(db.events.find(e2 => e2.id === sh.eventId))) { sh.role = t.value === 'manage' ? 'manage' : 'view'; persist(); render(); toast('Access changed for ' + sh.name + '.'); }
    }
    else if (t.matches('[data-set]')) setField(t);
    else if (t.matches('[data-vstatus]')) { const c = getCtx(t); if (canEditEv(c.ev) && c.sec?.vendors[c.i]) { c.sec.vendors[c.i].status = t.value; persist(); const b = $('#budget-sum'); if (b) b.innerHTML = budgetHtml(c.ev); } }
    else if (t.matches('[data-pick]')) { st.modal[t.dataset.pick] = t.value; if (t.dataset.pick === 'ev') st.modal.sub = ''; renderModal(); }
    else if (t.id === 'pf-files') addImages(t.files);
  });
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.draft && st.edit) {
      st.edit[t.dataset.draft] = t.value;
      const pv = $('#pf-preview'); if (pv) pv.outerHTML = pfCardPreview(st.edit);
    } else if (t.closest('form[data-form="search"]')) {
      const f = t.form; st.q = { text: fv(f, 'text'), cat: fv(f, 'cat'), city: fv(f, 'city'), max: fv(f, 'max') };
      $('#results').innerHTML = resultsHtml();
      document.querySelectorAll('.cat-chip').forEach(c => { const on = c.dataset.cat === st.q.cat; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); });
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && st.modal) closeModal();
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && document.activeElement?.id === 'gallery') {
      const g = $('#gallery'); g.scrollBy({ left: (e.key === 'ArrowLeft' ? -1 : 1) * g.clientWidth, behavior: 'smooth' });
    }
  });

  // ---------- start ----------
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => ({ st: { ...st, modal: st.modal?.type === 'confirm' ? null : st.modal, err: '' } }));
  const start = async d => {
    if (d && d.st) Object.assign(st, d.st);
    if (R) {
      R.setHandlers(e => toast('Couldn\'t save that change: ' + (e?.message || 'please check your connection') + '.'), () => {});
      try { const ses = await R.session(); const u = ses && await R.profileFor(ses.user); if (u) return enterRemote(u, false); }
      catch { st.err = 'Couldn\'t reach the app\'s database just now. Refresh the page to try again.'; }
      me = null; return render();
    }
    if (me && me.role !== 'customer') st.role = 'vendor';
    render();
  };
  // Hosted site: pick up changes other people made (messages, ticks, shares) every 20 seconds.
  if (R) {
    const busyNow = () => st.modal || R.pending() || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
    const refresh = async () => {
      if (!me || document.hidden || busyNow()) return;
      try { const next = await R.loadAll(me); if (busyNow()) return; if (JSON.stringify(next) !== JSON.stringify(db)) { const y = window.scrollY; db = next; render(); window.scrollTo(0, y); } } catch {}
    };
    setInterval(refresh, 20000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  }
  hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
}
