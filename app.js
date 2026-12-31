// UtsavDost event planner (the product name comes from brand.js).
// Plain JavaScript, no build step. On the hosted site data lives in Supabase (backend.js);
// on claude.ai and in tests it lives in the browser (localStorage).
{
  const { CATS, ICONS, TYPES, CITIES, UNITS, VENDORS, BRIEFS, photo, PF_PHOTOS, CAT_PHOTOS, scenePhoto } = window.UTSAV;
  const B = window.BRAND || { name: 'UtsavDost', tagline: '', pitch: '', photoCredit: '' };
  const A = window.ART;
  const KEY = 'utsav-store-v1'; // kept as is so data saved by the first draft still loads
  const SESSION = 'utsav-session-v1';
  let canSave = true;

  // ---------- helpers ----------
  const $ = s => document.querySelector(s);
  // The hosted site sets this up (backend.js); on claude.ai and in tests it stays null and data lives in the browser.
  const R = window.UTSAV_REMOTE || null;
  const uid = p => (window.crypto?.randomUUID ? crypto.randomUUID() : p + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4));
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Demo-only password hash. The browser-only mode keeps accounts in the browser; the hosted site uses Supabase Auth.
  const hash = s => { let h = 2166136261; for (const ch of 'utsav:' + s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); };
  const money = n => (Number(n) > 0 ? '₹' + Number(n).toLocaleString('en-IN') : '');
  // Short money for tiles: ₹2.5L, ₹25L, ₹1.2Cr
  const moneyS = n => { n = Number(n) || 0; if (n >= 1e7) return '₹' + +(n / 1e7).toFixed(1) + 'Cr'; if (n >= 1e5) return '₹' + +(n / 1e5).toFixed(1) + 'L'; if (n >= 1e3) return '₹' + +(n / 1e3).toFixed(0) + 'K'; return '₹' + n; };
  const catOf = id => CATS.find(c => c.id === id) || CATS[CATS.length - 1];
  const typeOf = id => TYPES.find(t => t.id === id) || TYPES[TYPES.length - 1];
  const icon = id => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[id] || ICONS.other}</svg>`;
  const opt = (v, label, cur) => `<option value="${esc(v)}"${String(v) === String(cur ?? '') ? ' selected' : ''}>${esc(label)}</option>`;
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const parseD = d => { const [y, m, dd] = String(d || '').split('-').map(Number); return y && m && dd ? new Date(y, m - 1, dd) : null; };
  function fmtDate(d, opts = { day: 'numeric', month: 'short', year: 'numeric' }) { const x = parseD(d); return x ? x.toLocaleDateString('en-IN', opts) : ''; }
  function fmtTime(t) {
    if (!t) return '';
    const [h, m] = t.split(':').map(Number);
    return new Date(2000, 0, 1, h, m).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  }
  const today = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
  const daysTo = d => { const x = parseD(d); return x ? Math.round((x - today()) / 864e5) : null; };
  const dParts = d => { const x = parseD(d); return x ? { day: x.getDate(), mon: x.toLocaleDateString('en-IN', { month: 'short' }), wk: x.toLocaleDateString('en-IN', { weekday: 'short' }) } : null; };
  const fv = (f, n) => f.elements.namedItem(n)?.value ?? '';
  const okImg = s => typeof s === 'string' && (/^data:image\/(png|jpe?g|webp|gif);base64,/.test(s) || (!!R && s.startsWith(R.photoBase) && !/["'<>\s]/.test(s)));
  const initials = n => String(n || '?').replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
  const AV = ['#c2185b', '#0e6b5c', '#b45309', '#6d28d9', '#0369a1', '#be123c', '#047857', '#9d174d'];
  const avatar = (name, cls = '') => `<span class="avatar ${cls}" style="--c:${AV[Math.abs(A.hash(name)) % AV.length]}">${esc(initials(name))}</span>`;

  // UI line icons (24 x 24, stroked).
  const UI = {
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2c3 .2 5.5 2.4 5.5 5.8"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.6l6.8-4M8.6 13.4l6.8 4"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2.5"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>', down: '<path d="M6 9l6 6 6-6"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    wallet: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18M16 15h2"/>',
    pin: '<path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    logout: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    grid: '<rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    phone: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 7l8.5 6 8.5-6"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 9"/>',
    flag: '<path d="M5 21V4h11l-1.5 4L16 12H5"/>',
    store: '<path d="M3 9l1.5-5h15L21 9"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M5 12v8h14v-8"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    send: '<path d="M4 12l16-8-6 16-2.5-6.5z"/><path d="M11.5 13.5L20 4"/>',
    heart: '<path d="M12 20s-8-4.6-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6.4-8 11-8 11z"/>',
    handshake: '<path d="M3 12l4-4 4 2 3-2 7 5"/><path d="M7 14l3 3 2-1 2 2 3-3"/><path d="M3 12l3 3M21 13l-2 2"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    star: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>',
    ring: '<circle cx="12" cy="14" r="6"/><path d="M9 4h6l-1.5 3h-3z"/>',
    cake: '<path d="M4 20h16v-7H4zM4 16c2 1.5 4 1.5 6 0s4-1.5 6 0 3 1.2 4 0"/><path d="M12 13V9M12 6.5c-1-1-1-2 0-3 1 1 1 2 0 3z"/>'
  };
  const ui = (k, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${UI[k] || ''}</svg>`;
  const TYPE_ICON = { wedding: 'heart', engagement: 'ring', birthday: 'cake', anniversary: 'heart', babyshower: 'star', housewarming: 'home', corporate: 'flag', other: 'sparkle' };

  // ---------- pictures ----------
  // Outside photos load only on the hosted site; claude.ai previews block them, so drawn art shows instead.
  const PHOTOS_ON = !!R || !/claude|anthropic|localhost|^$/.test(location.hostname || '');
  // A box that shows drawn art straight away and fades a photo in over it once the photo loads.
  // Images bundled in img/ load everywhere, the preview included.
  const isLocal = u => /^img\//.test(u || '');
  const canShow = u => !!u && (PHOTOS_ON || isLocal(u));
  function pic(url, art, cls = '', alt = '') {
    const img = canShow(url) ? `<img src="${esc(url)}" alt="${esc(alt)}" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : '';
    return `<div class="ph ${cls}">${art}${img}</div>`;
  }
  const own = s => `<div class="ph"><img class="ok" src="${esc(s)}" alt=""></div>`;
  function pfPhotos(p, w = 800) {
    const up = (p.images || []).filter(okImg);
    if (up.length) return up;
    const keys = PF_PHOTOS[p.title] || [];
    const pool = CAT_PHOTOS[p.cat] || CAT_PHOTOS.other;
    const list = (keys.length ? keys : [pool[Math.abs(A.hash(p.title)) % pool.length]]).map(k => photo(k, w)).filter(canShow);
    return list.length ? list : [''];
  }
  function pfCover(p, w = 700, cls = '') {
    const up = (p.images || []).filter(okImg);
    if (up.length) return `<div class="ph ${cls}">${A.cat(p.cat, p.title)}<img class="ok" src="${esc(up[0])}" alt=""></div>`;
    return pic(pfPhotos(p, w)[0], A.cat(p.cat, p.title), cls);
  }
  const evScene = e => e.type === 'wedding' ? 'wedding' : typeOf(e.type).name;
  const evCover = (e, w = 900, cls = '') => pic(scenePhoto(evScene(e), w), A.scene(evScene(e), e.name), cls);
  function subCover(s, e, w = 500, cls = '') {
    const k = scenePhoto(s.name, w) ? s.name : evScene(e);
    return pic(scenePhoto(k, w), A.scene(/main event|lunch|dinner|party|celebration/i.test(s.name) ? evScene(e) + ' ' + s.name : s.name, s.id || s.name), cls);
  }
  const catPic = (id, w = 500, cls = '') => pic(photo((CAT_PHOTOS[id] || CAT_PHOTOS.other)[0], w), A.cat(id, id), cls);

  // ---------- data ----------
  const newSection = (title, cat = null, kind = 'plan') => ({ id: uid('sec'), title, cat, kind, status: 'todo', budget: 0, notes: '', items: [], vendors: [], guests: [], expected: 0 });
  const defaultSections = () => [newSection('Photography', 'photography'), newSection('Catering', 'catering'), newSection('Decor', 'decor'), newSection('Guest list', null, 'guests')];
  const newSub = (name, date = '') => ({ id: uid('sub'), name, date, time: '', venue: '', sections: defaultSections() });

  function seed() {
    const s = { version: 3, users: [], vendors: [], portfolios: [], events: [], shares: [] };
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
    enrichDemo(s);
    return s;
  }

  // Fills out the sample wedding so the demo looks lived-in: a Mehendi, more guests, to-dos,
  // budgets and vendors. It only adds what isn't there yet, so running it twice changes nothing.
  // The same function was used to add these details to the hosted demo data.
  function enrichDemo(s) {
    const pri = s.users.find(u => u.email === 'priya@example.com');
    const wed = pri && s.events.find(e => e.customerId === pri.id && e.type === 'wedding');
    if (!wed) return false;
    const pf = t => s.portfolios.find(p => p.title === t)?.id;
    const sub = n => wed.subs.find(x => x.name === n);
    const secOf = (sb, cat, kind) => sb?.sections.find(c => kind ? c.kind === kind : c.cat === cat);
    const ensureSec = (sb, title, cat, at) => { let c = sb.sections.find(x => x.title === title); if (!c) { c = newSection(title, cat); at == null ? sb.sections.splice(Math.max(0, sb.sections.length - 1), 0, c) : sb.sections.splice(at, 0, c); } return c; };
    const addV = (c, title, status) => { const id = pf(title); if (c && id && !c.vendors.some(v => v.pid === id)) c.vendors.push({ pid: id, status }); };
    const todo = (c, list) => list.forEach(([t, d]) => { if (c && !c.items.some(i => i.text === t)) c.items.push({ text: t, done: !!d }); });
    const guests = (c, list) => list.forEach(([name, side, count, rsvp]) => { if (c && !c.guests.some(g => g.name === name)) c.guests.push({ name, side, count, rsvp, phone: '' }); });
    const set = (c, o) => { if (c) Object.keys(o).forEach(k => { if (!c[k] || (Array.isArray(c[k]) && !c[k].length)) c[k] = o[k]; }); };
    let changed = false;

    if (!sub('Mehendi')) {
      const m = newSub('Mehendi', '2027-02-11');
      Object.assign(m, { time: '16:00', venue: 'At home, Banjara Hills' });
      const art = newSection('Mehendi artist', 'makeup');
      m.sections.splice(0, 0, art);
      wed.subs.unshift(m); changed = true;
    }
    const meh = sub('Mehendi');
    if (meh) {
      const art = meh.sections.find(c => c.cat === 'makeup');
      addV(art, 'Bridal mehendi', 'booked'); set(art, { status: 'doing', budget: 15000, notes: 'Bride\'s hands and feet first, then two artists for guests.' });
      todo(art, [['Share the design with our names hidden in it', true], ['Book two extra artists for guests', false]]);
      const dec = secOf(meh, 'decor'); addV(dec, 'Haldi & Mehendi decor', 'shortlisted'); set(dec, { budget: 40000, notes: 'Floor seating, cushions and a swing for photos.' });
      const ph = secOf(meh, 'photography'); addV(ph, 'Pre-wedding shoots', 'shortlisted');
      const cat = secOf(meh, 'catering'); addV(cat, 'Live counters & chaat', 'shortlisted'); set(cat, { budget: 35000 });
      const g = secOf(meh, null, 'guests'); set(g, { expected: 80 });
      guests(g, [['Bride\'s cousins', 'Bride', 14, 'yes'], ['Neighbours from the colony', 'Family', 10, 'pending'], ['Priya\'s office friends', 'Friends', 6, 'yes']]);
    }
    const sang = sub('Sangeeth');
    if (sang) {
      guests(secOf(sang, null, 'guests'), [['Lakshmi aunty and family', 'Bride', 5, 'yes'], ['Rahul and Sneha', 'Groom', 2, 'yes'], ['Dance practice group', 'Friends', 9, 'yes'], ['Venkat mama', 'Bride', 4, 'pending'], ['Arjun\'s team from work', 'Work', 8, 'pending'], ['Iyer family', 'Groom', 4, 'yes']]);
      const ph = secOf(sang, 'photography'); set(ph, { status: 'doing' }); todo(ph, [['Agree the timeline for couple portraits', true], ['Sign off the photography agreement', false]]);
      const dec = secOf(sang, 'decor'); addV(dec, 'Mandap and stage design', 'shortlisted'); set(dec, { budget: 120000, notes: 'Fairy lights over the lawn, a dance floor and LED backdrop.' });
      const cat = secOf(sang, 'catering'); set(cat, { budget: 87500, status: 'doing' }); todo(cat, [['Confirm the chaat and jalebi counters', false]]);
    }
    const haldi = sub('Haldi');
    if (haldi) {
      const cat = secOf(haldi, 'catering'); set(cat, { budget: 30000, notes: 'Simple breakfast for about 60 family members.' });
      const ph = secOf(haldi, 'photography'); addV(ph, 'Candid wedding photography', 'shortlisted');
      const g = secOf(haldi, null, 'guests'); set(g, { expected: 60 });
      guests(g, [['Close family', 'Family', 40, 'yes'], ['Bride\'s friends', 'Friends', 12, 'yes']]);
      todo(secOf(haldi, 'decor'), [['Order turmeric, sandalwood and rose water', false]]);
    }
    const day = sub('Wedding day');
    if (day) {
      const ph = secOf(day, 'photography'); addV(ph, 'Candid wedding photography', 'booked'); addV(ph, 'Wedding films & teasers', 'shortlisted'); set(ph, { budget: 150000, status: 'doing' });
      todo(ph, [['Share the family list for group photos', false], ['Ask Frame Story for a drone quote', false]]);
      const ven = ensureSec(day, 'Venue', 'venue', 0); addV(ven, 'Open lawn for 1,000 guests', 'booked'); set(ven, { budget: 300000, status: 'done', notes: 'Booked from 6 AM to 4 PM, generator backup included.' });
      todo(ven, [['Pay the venue advance', true], ['Visit with the decorator', false]]);
      const mk = ensureSec(day, 'Bridal makeup', 'makeup'); addV(mk, 'Bridal makeup, HD and airbrush', 'shortlisted'); set(mk, { budget: 35000 });
      todo(mk, [['Book the trial session', false]]);
      const dec = secOf(day, 'decor'); set(dec, { status: 'doing', notes: 'Red and gold mandap with marigold and jasmine.' }); todo(dec, [['Pick the mandap design from the 3D preview', false]]);
      const inv = ensureSec(day, 'Invitations', 'invites'); addV(inv, 'Custom wedding invitations', 'booked'); set(inv, { budget: 72000, status: 'done', notes: '600 printed cards in Telugu and English, plus a digital invite.' });
      todo(inv, [['Check the spelling of grandparents\' names', true], ['Send the digital invite on WhatsApp', true]]);
      const g = secOf(day, null, 'guests'); set(g, { expected: 600 });
      guests(g, [['Bride\'s side, all families', 'Bride', 260, 'yes'], ['Groom\'s side, all families', 'Groom', 240, 'yes'], ['Family friends', 'Family', 60, 'pending'], ['Colleagues', 'Work', 30, 'pending']]);
    }
    const rec = sub('Reception');
    if (rec) {
      Object.assign(rec, rec.time ? {} : { time: '19:30' });
      const cat = secOf(rec, 'catering'); addV(cat, 'Live counters & chaat', 'shortlisted'); set(cat, { budget: 260000 });
      const dec = secOf(rec, 'decor'); addV(dec, 'Mandap and stage design', 'shortlisted'); set(dec, { budget: 180000 });
      const mu = ensureSec(rec, 'Music & DJ', 'music'); addV(mu, 'Live band & dhol', 'shortlisted');
      const ven = ensureSec(rec, 'Venue', 'venue', 0); addV(ven, 'Banquet hall for 600 guests', 'shortlisted'); set(ven, { notes: 'Comparing two halls. Need parking for 200 cars.' });
      todo(ven, [['Visit both halls this weekend', false]]);
      const g = secOf(rec, null, 'guests'); set(g, { expected: 500 });
    }
    // Progress on the sections, so the sample wedding reads as well under way.
    const status = (sb, pick, v) => { const c = sb && (typeof pick === 'string' ? sb.sections.find(x => x.title === pick) : pick); if (c && c.status === 'todo') c.status = v; };
    status(meh, 'Mehendi artist', 'done'); status(meh, 'Decor', 'doing'); status(meh, 'Guest list', 'done');
    status(sang, 'Photography', 'doing'); status(sang, 'Music & DJ', 'doing'); status(sang, 'Guest list', 'doing'); status(sang, 'Decor', 'doing');
    status(haldi, 'Decor', 'doing'); status(haldi, 'Guest list', 'done'); status(haldi, 'Photography', 'doing');
    status(day, 'Photography', 'done'); status(day, 'Catering', 'doing'); status(day, 'Guest list', 'doing'); status(day, 'Bridal makeup', 'doing');
    status(rec, 'Venue', 'doing'); status(rec, 'Catering', 'doing');
    status(day, 'Venue', 'done'); status(day, 'Invitations', 'done'); status(day, 'Decor', 'doing'); status(sang, 'Catering', 'doing');
    wed.demo3 = true;
    return changed || true;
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
    if (d.version === 1) { d.version = 2; if (!d.users.some(u => u.email === 'kiran@example.com')) addDemoSharing(d); changed = true; }
    // Version 3 fills out the sample wedding (Mehendi, guests, to-dos, budgets). Nothing is removed.
    if (d.version === 2) { d.version = 3; enrichDemo(d); changed = true; }
    return changed;
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) { const d = JSON.parse(raw); if (d && [1, 2, 3].includes(d.version)) { db = d; if (migrate(d)) persist(); return d; } }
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
  db = R ? { version: 3, remote: true, users: [], vendors: [], portfolios: [], events: [], shares: [] } : load();
  let me = R ? null : db.users.find(u => u.id === sessionGet()) || null;

  // UI state. Kept on reload by claude.hot where the viewer offers it.
  const st = { pub: 'landing', view: 'home', role: 'customer', authMode: 'login', err: '', ev: null, sub: null, newType: 'wedding', nd: null, q: { text: '', cat: '', city: '', max: '' }, target: null, edit: null, modal: null, arr: null, menu: false };
  let pending = null; // action waiting for a yes in the confirm dialog

  const myVendor = () => {
    let v = db.vendors.find(x => x.userId === me?.id);
    if (!v && me?.role === 'vendor') { v = { id: uid('v'), userId: me.id, business: me.name, phone: '', email: me.email, city: me.city || '', area: '', about: '' }; db.vendors.push(v); persist(); }
    return v;
  };
  const vendorOf = p => db.vendors.find(v => v.id === p?.vendorId) || SAMPLE?.vendors.find(v => v.id === p?.vendorId);
  // The landing page shows sample portfolios even before anyone logs in (on the hosted site nothing is loaded until then).
  let SAMPLE = null;
  function sampleData() {
    if (db.portfolios.length) return db;
    if (!SAMPLE) {
      const s = { vendors: [], portfolios: [] };
      VENDORS.forEach((v, i) => { const vid = 'sv' + i; s.vendors.push({ id: vid, business: v.biz, phone: v.phone, email: v.email, city: v.city, area: v.area, about: v.about }); v.portfolios.forEach((p, j) => s.portfolios.push({ id: 'sp' + i + '-' + j, vendorId: vid, title: p.title, cat: p.cat, city: v.city, area: v.area, price: p.price, unit: p.unit, desc: p.desc, highlights: p.highlights, images: [], created: 0 })); });
      SAMPLE = s;
    }
    return SAMPLE;
  }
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
  function leadsFor(v) {
    const mine = new Set(db.portfolios.filter(p => p.vendorId === v.id).map(p => p.id));
    const out = [];
    db.events.forEach(e => e.subs.forEach(s => s.sections.forEach(c => c.vendors.forEach(x => {
      if (mine.has(x.pid)) out.push({ type: typeOf(e.type).name, sub: s.name, date: s.date || e.date, city: e.city, status: x.status, pf: pfById(x.pid)?.title || '', who: userName(e.customerId), msgs: ensureArr(x).msgs.length, ids: { ev: e.id, sub: s.id, sec: c.id, pid: x.pid } });
    }))));
    return out.sort((a, b) => (a.date || '9').localeCompare(b.date || '9'));
  }


  // ---------- numbers for an event ----------
  // Planning progress counts each section: done is a full step, in progress half a step.
  function evStats(e) {
    let planned = 0, vend = 0, booked = 0, secs = 0, prog = 0, secsDone = 0, todos = 0, todosDone = 0;
    let gBest = { invited: 0, coming: 0, expected: 0, name: '' };
    e.subs.forEach(s => {
      let inv = 0, com = 0, exp = 0;
      s.sections.forEach(c => {
        planned += Number(c.budget) || 0; vend += c.vendors.length; booked += c.vendors.filter(v => v.status === 'booked').length;
        secs++; prog += c.status === 'done' ? 1 : c.status === 'doing' ? .5 : 0; if (c.status === 'done') secsDone++;
        todos += c.items.length; todosDone += c.items.filter(i => i.done).length;
        if (c.kind === 'guests') { exp = Math.max(exp, Number(c.expected) || 0); c.guests.forEach(g => { const n = Number(g.count) || 1; inv += n; if (g.rsvp === 'yes') com += n; }); }
      });
      if (inv > gBest.invited || (!gBest.invited && exp > gBest.expected)) gBest = { invited: inv, coming: com, expected: exp, name: s.name };
    });
    return { planned, vend, booked, secs, secsDone, todos, todosDone, pct: secs ? Math.round(prog / secs * 100) : 0, guests: gBest };
  }
  const eventStats = evStats;
  const pctOf = (a, b) => b > 0 ? Math.max(0, Math.min(100, Math.round(a / b * 100))) : 0;
  const barH = (p, cls = '') => `<div class="bar ${cls}"><i style="--w:${p}%"></i></div>`;
  const statusName = s => ({ todo: 'Not started', doing: 'In progress', done: 'Done' }[s] || 'Not started');
  function untilText(d) {
    const n = daysTo(d);
    if (n == null) return 'Date not set';
    if (n > 1) return `${n} days to go`;
    if (n === 1) return 'Tomorrow';
    if (n === 0) return 'Today';
    return `${-n} ${n === -1 ? 'day' : 'days'} ago`;
  }
  const byDate = (a, b) => (a.date || '9').localeCompare(b.date || '9');

  // ============================================================
  // Public pages
  // ============================================================
  function pubNav(simple) {
    return `<header class="pub-nav"><div class="wrap in">
      <button class="brand" data-act="pub" data-pub="landing">${A.logo(30)}${esc(B.name)}</button>
      ${simple ? '' : `<nav aria-label="Sections"><a href="#how">How it works</a><a href="#features">Features</a><a href="#vendors">For vendors</a><a href="#services">Services</a></nav>`}
      <div class="actions"><button class="btn ghost login-btn" data-act="pub" data-pub="login" data-mode="login">Log in</button><button class="btn primary" data-act="pub" data-pub="login" data-mode="login" data-demo="1">Try the demo</button></div>
    </div></header>`;
  }
  const tick = t => `<li>${ui('check')}<span>${t}</span></li>`;
  function samplePf(title) { const p = sampleData().portfolios.find(x => x.title === title); return p ? pfCard(p, true) : ''; }

  function viewLanding() {
    const subs = [['Mehendi', 'Thu, 11 Feb', 'mehendi'], ['Sangeeth', 'Fri, 12 Feb', 'sangeeth'], ['Haldi', 'Sat, 13 Feb', 'haldiP'], ['Wedding day', 'Sun, 14 Feb', 'mandap']];
    const cats = [['photography', 'wide'], ['catering', ''], ['decor', ''], ['venue', ''], ['makeup', ''], ['music', ''], ['invites', '']];
    const count = id => sampleData().portfolios.filter(p => p.cat === id).length;
    return `${pubNav()}
    <main>
      <section class="hero"><div class="wrap in">
        <div>
          <span class="eyebrow"><b>New</b> Weddings, engagements, birthdays and more</span>
          <h1>Plan every ceremony of your celebration, <em>together</em></h1>
          <p class="lead">${esc(B.pitch)} Split the big day into Mehendi, Sangeeth, Haldi and Reception, find trusted vendors nearby, and keep every brief, photo and agreement with them in one place.</p>
          <div class="cta"><button class="btn primary lg" data-act="pub" data-pub="login" data-mode="signup" data-role="customer">Start planning, it's free ${ui('arrow')}</button><button class="btn lg" data-act="demo" data-email="priya@example.com" data-role="customer">See a sample wedding</button></div>
          <ul class="ticks">${tick('Every ceremony gets its own vendors, budget, guest list and to-dos')}${tick('Work out poses, menus and terms with each vendor in one thread')}${tick('Share one part, or the whole event, with family and helpers')}</ul>
        </div>
        <div class="hero-art">
          ${pic(photo('mandap', 1200), A.scene('wedding', 'hero'), 'main')}
          <div class="cap"><b>Priya & Arjun</b><small>Hyderabad, 11 to 15 Feb</small></div>
          <div class="float f1"><p class="t">${ui('cal')}5 ceremonies, one plan</p><div class="mini-sub">
            ${[['11', 'FEB', 'Mehendi', '3 of 4'], ['12', 'FEB', 'Sangeeth', '2 of 5'], ['14', 'FEB', 'Wedding day', '6 of 8']].map(([d, m, n, v]) => `<div><span class="d">${d}<br>${m}</span>${n}<small>${v} booked</small></div>`).join('')}</div></div>
          <div class="float f2"><p class="t">${ui('chat')}Lens & Light Studio</p><p class="bubble">Sunset is early that day, so let's start portraits at 5:45.</p></div>
          <div class="float f3"><p class="t">${ui('wallet')}Budget planned</p><div class="row"><b style="font-size:20px">₹17.9L</b><span class="muted small">of ₹25L</span><span class="pill ok" style="margin-left:auto">On track</span></div>${barH(72)}</div>
        </div>
      </div></section>

      <section class="strip"><div class="wrap in"><p>Made for every celebration</p><div class="types">${TYPES.filter(t => t.id !== 'other').map(t => `<span>${ui(TYPE_ICON[t.id] || 'sparkle')}${esc(t.name)}</span>`).join('')}</div></div></section>

      <section class="band" id="how"><div class="wrap">
        <div class="band-h center"><p class="kicker">How it works</p><h2>From the first idea to the last guest</h2><p>Three steps keep a celebration with many moving parts calm and clear.</p></div>
        <div class="steps">
          <div class="step"><span class="ico">${ui('sparkle', 'lg')}</span><h3>Pick what you're celebrating</h3><p>Choose a wedding, engagement or birthday. We suggest the usual ceremonies, and you add your own, like Pellikuthuru or a Vratham.</p></div>
          <div class="step"><span class="ico">${ui('search', 'lg')}</span><h3>Find vendors near you</h3><p>Browse portfolios by service, city and starting price. See photos and contact details, then add a vendor straight to a ceremony.</p></div>
          <div class="step"><span class="ico">${ui('users', 'lg')}</span><h3>Plan it together</h3><p>Agree the details with each vendor, and give family or a planner access to view or manage what they're helping with.</p></div>
        </div>
      </div></section>

      <section class="band alt" id="features"><div class="wrap">
        <div class="feature">
          <div><p class="kicker">Ceremonies</p><h3>One celebration, many ceremonies, each with its own plan</h3>
            <p class="lead">Every ceremony gets photography, catering, decor and a guest list, plus any section you need, like a pandit, return gifts or transport.</p>
            <ul class="ticks">${tick('Budget per section, rolled up for the whole event')}${tick('Guest list with RSVPs and a quick paste-in')}${tick('Progress and to-dos you can tick off')}</ul></div>
          <div class="fx rani"><div class="sub-strip">${subs.map(([n, d, k]) => `<div class="s">${pic(photo(k, 500), A.scene(n, n))}<div><b>${n}</b><small>${d}</small></div></div>`).join('')}</div></div>
        </div>
        <div class="feature flip">
          <div class="fx teal">
            <div class="mock"><div class="mock-row">${avatar('Lens & Light Studio')}<div><b>Lens & Light Studio</b><small>Candid wedding photography, Sangeeth</small></div><span class="pill ok">Booked</span></div>
              <dl><dt>Poses</dt><dd>Couple entry under the flower arch</dd><dt>Outfits</dt><dd>Teal lehenga, ivory kurta</dd><dt>Spots</dt><dd>Flower arch at sunset</dd></dl></div>
            <div class="mock"><p class="bubble">Thanks Priya. I'll bring a second photographer for the dances.</p><div class="mock-row"><span class="pill ok">${ui('check')}Agreed by both</span><small style="margin-left:auto">₹60,000, ₹20,000 advance</small></div></div>
          </div>
          <div><p class="kicker">Vendors</p><h3>Every detail with every vendor, in one thread</h3>
            <p class="lead">Each vendor you add gets a brief made for their service. Share pose ideas and outfits with your photographer, menus and head counts with your caterer.</p>
            <ul class="ticks">${tick('Reference photos, lists and messages in one place')}${tick('An agreement each side ticks, cleared if the terms change')}${tick('Vendors reply from their own dashboard')}</ul></div>
        </div>
        <div class="feature">
          <div><p class="kicker">Sharing</p><h3>Share the right part with the right person</h3>
            <p class="lead">Give your cousin just the photography details for the Sangeeth, or give your mother the whole wedding to view. You choose who can view and who can edit.</p>
            <ul class="ticks">${tick('View or edit access for each person')}${tick('Share one vendor\'s details or the whole event')}${tick('Copy a neat summary for WhatsApp in one tap')}</ul></div>
          <div class="fx gold"><div class="mock"><p class="t" style="font-weight:750">Who can see Priya & Arjun's wedding</p>
            ${[['Priya', 'Owner', 'rani'], ['Meera', 'Can view the whole wedding', ''], ['Kiran', 'Can edit Sangeeth photography', 'teal']].map(([n, r, c]) => `<div class="mock-row">${avatar(n, 'sm')}<div><b>${n}</b><small>${r}</small></div>${c ? `<span class="pill ${c}">${c === 'rani' ? 'Owner' : 'Editor'}</span>` : '<span class="pill">Viewer</span>'}</div>`).join('')}</div></div>
        </div>
      </div></section>

      <section class="band" id="services"><div class="wrap">
        <div class="band-h"><p class="kicker">Services</p><h2>Everything a celebration needs</h2><p>Photographers, caterers, decorators, venues, mehendi artists, DJs and invitation designers, with portfolios you can browse before you call.</p></div>
        <div class="cat-tiles">${cats.map(([id, w]) => `<button class="cat-tile ${w}" data-act="pub" data-pub="login" data-mode="login" data-demo="1">${catPic(id, w ? 900 : 600)}<span>${esc(catOf(id).name)}<small>${plural(count(id), 'portfolio', 'portfolios')}</small></span></button>`).join('')}</div>
      </div></section>

      <section class="vendor-band" id="vendors"><div class="wrap in">
        <div><p class="kicker">For vendors</p><h2>Show your work to families planning right now</h2>
          <p>Create a portfolio for each service you offer. When a family adds you to a ceremony, you see their brief, reference photos and messages, and agree the terms together.</p>
          <ul class="ticks">${tick('Portfolios with photos, highlights and starting prices')}${tick('A dashboard of every family working with you')}${tick('Agreements both sides tick, with a clear record')}</ul>
          <div class="actions"><button class="btn gold lg" data-act="pub" data-pub="login" data-mode="signup" data-role="vendor">List your business</button><button class="btn lg" style="background:transparent;color:#fff;border-color:rgba(255,255,255,.5)" data-act="demo" data-email="lens@example.com" data-role="vendor">See a vendor's dashboard</button></div></div>
        <div class="pf-stack">${samplePf('Candid wedding photography')}${samplePf('South Indian wedding feast')}</div>
      </div></section>

      <section class="cta-band"><div class="wrap"><div class="cta-box">${A.motif()}
        <div><h2>See it with a sample wedding</h2><p>Open Priya and Arjun's five-day wedding in Hyderabad and click around. Nothing you change affects anyone else's plan.</p></div>
        <div class="actions"><button class="btn lg" data-act="demo" data-email="priya@example.com" data-role="customer">Open the sample wedding</button><button class="btn ghost lg" data-act="pub" data-pub="login" data-mode="signup" data-role="customer">Create an account</button></div>
      </div></div></section>
    </main>
    <footer class="pub-foot"><div class="wrap in">
      <div><span class="brand">${A.logo(28)}${esc(B.name)}</span><p>${esc(B.tagline)}. A planner for Indian celebrations, from the first ceremony to the last guest.</p></div>
      <div><h4>Plan</h4><ul><li><button data-act="pub" data-pub="login" data-mode="signup" data-role="customer">Create an account</button></li><li><button data-act="demo" data-email="priya@example.com" data-role="customer">Sample wedding</button></li><li><a href="#how">How it works</a></li></ul></div>
      <div><h4>Vendors</h4><ul><li><button data-act="pub" data-pub="login" data-mode="signup" data-role="vendor">List your business</button></li><li><button data-act="pub" data-pub="login" data-mode="login" data-role="vendor">Vendor log in</button></li></ul></div>
      <div class="fine"><span>© ${B.year || new Date().getFullYear()} ${esc(B.name)}. Sample vendors and their contact details are made up for this demo.</span><span>${PHOTOS_ON ? esc(B.photoCredit) : ''}</span></div>
    </div></footer>`;
  }

  function viewLogin() {
    const cust = st.role === 'customer', up = st.authMode === 'signup';
    const f = (label, name, type = 'text', extra = '') => `<label>${label}<input name="${name}" id="auth-${name}" type="${type}" ${extra}></label>`;
    const persona = (email, role, name, what) => `<button class="persona" data-act="demo" data-email="${email}" data-role="${role}">${avatar(name)}<span><b>${name}</b><small>${what}</small></span>${ui('arrow', 'go')}</button>`;
    return `<div class="auth">
      <section class="auth-art">${pic(photo(cust ? 'ceremony' : 'stage', 1200), A.scene(cust ? 'wedding' : 'reception', 'auth'))}
        <button class="brand" data-act="pub" data-pub="landing">${A.logo(30)}${esc(B.name)}</button>
        <div><h2>${cust ? 'Every ceremony, every vendor, everyone helping.' : 'Meet families who are planning right now.'}</h2>
          <p>${cust ? 'Plan the Mehendi, Sangeeth, Haldi and the big day side by side, and keep every detail with your vendors in one place.' : 'Publish portfolios for each service, see each family\'s brief, and agree the terms in writing.'}</p>
          <div class="chips">${(cust ? ['Sub-events', 'Vendor search', 'Briefs and messages', 'Sharing'] : ['Portfolios', 'Client briefs', 'Messages', 'Agreements']).map(x => `<span class="chip">${x}</span>`).join('')}</div></div>
      </section>
      <section class="auth-side"><div class="auth-card">
        <button class="back" data-act="pub" data-pub="landing">${ui('left', 'sm')}Back to home</button>
        <div class="seg" role="tablist" aria-label="Account type">
          <button role="tab" aria-selected="${cust}" class="${cust ? 'on' : ''}" data-act="role" data-role="customer">${ui('heart', 'sm')}Planning an event</button>
          <button role="tab" aria-selected="${!cust}" class="${!cust ? 'on' : ''}" data-act="role" data-role="vendor">${ui('store', 'sm')}I'm a vendor</button>
        </div>
        <h1>${up ? (cust ? 'Create your account' : 'List your business') : 'Welcome back'}</h1>
        <p class="muted">${up ? (cust ? 'It takes a minute. You can invite family once your event is set up.' : 'Customers find you through the portfolios you publish.') : (cust ? 'Log in to plan your celebration.' : 'Log in to your vendor dashboard.')}</p>
        <form class="form" data-form="auth" novalidate>
          ${up ? f('Your name', 'name', 'text', 'required autocomplete="name"') : ''}
          ${up && !cust ? `<div class="grid2">${f('Business name', 'business', 'text', 'required')}${f('Phone', 'phone', 'tel', 'autocomplete="tel"')}</div>` : ''}
          ${up ? f('City', 'city', 'text', 'list="cities" required') : ''}
          ${f('Email', 'email', 'email', 'required autocomplete="email" placeholder="you@example.com"')}
          <label>Password<input name="password" type="password" required autocomplete="${up ? 'new-password' : 'current-password'}" placeholder="${up ? 'At least 6 characters' : ''}"></label>
          ${st.err ? `<p class="err" role="alert">${esc(st.err)}</p>` : ''}
          <button class="btn primary lg block">${up ? 'Create account' : 'Log in'}</button>
        </form>
        <p class="switch">${up ? 'Already have an account?' : (cust ? `New to ${esc(B.name)}?` : 'New vendor?')} <button class="link" data-act="authMode">${up ? 'Log in' : 'Create an account'}</button></p>
        <div class="demo-box"><p>${ui('sparkle')}Try a demo account, no sign-up needed</p>
          ${cust ? persona('priya@example.com', 'customer', 'Priya', 'Owns a five-day wedding and a birthday party, with vendors already added')
            + persona('kiran@example.com', 'customer', 'Kiran', 'A cousin who can edit only the Sangeeth photography details')
            + persona('meera@example.com', 'customer', 'Meera', 'Priya\'s mother, who can view the whole wedding')
            : persona('lens@example.com', 'vendor', 'Lens & Light Studio', 'A photographer working with Priya on the Sangeeth and the wedding day')
            + persona('godavari@example.com', 'vendor', 'Godavari Caterers', 'A caterer with an agreed menu for 600 guests')}
          <p class="small muted" style="font-weight:500">Demo accounts use the password demo123 and are shared by everyone trying the demo.</p>
        </div>
      </div></section>
    </div>`;
  }

  // ============================================================
  // App shell
  // ============================================================
  function navItems() {
    const c = me.role === 'customer';
    const sharedN = c ? db.events.filter(e => e.customerId !== me.id && evShare(e)).length + db.shares.filter(x => x.scope === 'arr' && x.email === myEmail()).length : 0;
    return c ? [['home', 'Home', 'home', 0], ['events', 'My events', 'cal', myEvents().length], ['search', 'Find vendors', 'search', 0], ...(sharedN ? [['shared', 'Shared with me', 'users', sharedN]] : [])]
      : [['home', 'Dashboard', 'home', 0], ['portfolios', 'Portfolios', 'grid', db.portfolios.filter(p => p.vendorId === myVendor()?.id).length], ['clients', 'Clients', 'users', leadsFor(myVendor()).length], ['profile', 'Business profile', 'store', 0]];
  }
  function navOn(v) {
    const cur = st.view;
    if (me.role === 'customer') return v === cur || (v === 'events' && ['event', 'new'].includes(cur)) || (v === 'home' && cur === 'arr' && !st.arrFromEv);
    return v === cur || (v === 'portfolios' && cur === 'portfolio') || (v === 'clients' && cur === 'arr');
  }
  function shell(content) {
    const c = me.role === 'customer', v = c ? null : myVendor();
    const who = c ? me.name : v?.business || me.name;
    const items = navItems();
    const tabs = c ? [['home', 'Home', 'home'], ['events', 'Events', 'cal'], ['new', 'New', 'plus'], ['search', 'Vendors', 'search']]
      : [['home', 'Dashboard', 'home'], ['portfolios', 'Portfolios', 'grid'], ['newpf', 'New', 'plus'], ['clients', 'Clients', 'users']];
    return `<div class="shell">
      <aside class="side" aria-label="Main">
        <button class="brand" data-act="go" data-view="home">${A.logo(34)}<span>${esc(B.name)}<span class="tagline">${esc(c ? B.tagline : 'For vendors')}</span></span></button>
        ${items.map(([vw, l, ic, n]) => `<button class="nav-i ${navOn(vw) ? 'on' : ''}" data-act="${vw === 'shared' ? 'goShared' : 'go'}" data-view="${vw}">${ui(ic)}${l}${n ? `<span class="count">${n}</span>` : ''}</button>`).join('')}
        <button class="btn primary side-cta" data-act="${c ? 'go' : 'newPortfolio'}" data-view="new">${ui('plus')}${c ? 'Plan a new event' : 'New portfolio'}</button>
        ${c ? `<p class="label">Browse</p>${CATS.slice(0, 5).map(x => `<button class="nav-i" data-act="searchCat" data-cat="${x.id}"><span class="vicon" style="--c:${x.color};width:28px;height:28px;border-radius:8px">${icon(x.id).replace('class="ic"', 'class="ic sm"')}</span>${esc(x.name)}</button>`).join('')}` : ''}
        <div class="me">${avatar(who, 'sm')}<div><b>${esc(who)}</b><small>${c ? esc(me.email || 'Customer') : 'Vendor account'}</small></div><button class="icon-btn" data-act="logout" aria-label="Log out" title="Log out">${ui('logout')}</button></div>
      </aside>
      <div class="main-col">
        <header class="topbar"><button class="brand" data-act="go" data-view="home">${A.logo(28)}${esc(B.name)}</button><button class="me-btn" data-act="menu" aria-label="Account menu" aria-expanded="${!!st.menu}">${avatar(who, 'sm')}</button></header>
        ${st.menu ? `<div class="menu-pop" role="menu"><div class="who"><b>${esc(who)}</b><small>${esc(me.email || '')}</small></div>
          ${c ? (items.some(i => i[0] === 'shared') ? `<button class="nav-i" data-act="goShared">${ui('users')}Shared with me</button>` : '') : `<button class="nav-i" data-act="go" data-view="profile">${ui('store')}Business profile</button>`}
          ${R ? '' : `<button class="nav-i" data-act="askReset">${ui('sparkle')}Reset demo data</button>`}
          <button class="nav-i" data-act="logout">${ui('logout')}Log out</button></div>` : ''}
        <main class="page" id="main">${content}</main>
        ${footer()}
      </div>
      <nav class="tabbar" aria-label="Main">${tabs.map(([vw, l, ic]) => `<button class="${navOn(vw) || (vw === 'new' && st.view === 'new') ? 'on' : ''}" data-act="${vw === 'newpf' ? 'newPortfolio' : 'go'}" data-view="${vw}">${ui(ic)}${l}</button>`).join('')}</nav>
    </div>`;
  }
  function footer() {
    return `<footer class="app-foot">
      <span>${R ? 'Your plans are saved online and show on any device you log in from.' : `Saved in this browser only${canSave ? '' : ', and saving is off here, so changes last until you close the page'}.`} Sample vendors and their contact details are made up.${PHOTOS_ON ? ' ' + esc(B.photoCredit) : ''}</span>
      ${R ? '' : '<button class="link" data-act="askReset">Reset demo data</button>'}
    </footer>`;
  }
  const head = (title, sub, actions = '', over = '') => `<div class="ph-head"><div>${over ? `<p class="over">${over}</p>` : ''}<h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${actions ? `<div class="actions">${actions}</div>` : ''}</div>`;
  const emptyBox = (text, btn = '') => `<div class="empty">${A.motif()}<p>${text}</p>${btn}</div>`;

  // ============================================================
  // Customer views
  // ============================================================
  function greeting() { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; }
  // Everything this person can work on: their own events plus events shared with manage access.
  const workEvents = () => db.events.filter(e => !e.proxy && canEditEv(e));
  function viewHome() {
    const evs = myEvents().sort(byDate);
    const upcoming = evs.filter(e => (daysTo(e.date) ?? 1) >= 0);
    const next = upcoming[0] || evs[0];
    const all = db.events.filter(e => !e.proxy && evAccess(e));
    if (!evs.length && !all.length) { const sh = sharedHtml(); return `${head(`${greeting()}, ${esc(me.name)}`, sh ? 'Here\'s what other people have shared with you.' : 'Let\'s set up your first celebration.')}
      ${sh}
      <div style="margin-top:${sh ? 28 : 0}px">${emptyBox(sh ? 'Planning a celebration of your own? Start with what you\'re celebrating.' : 'Start with what you\'re celebrating. We\'ll suggest the usual ceremonies, and you can add vendors to each one.', `<button class="btn primary ${sh ? '' : 'lg'}" data-act="go" data-view="new">Plan ${sh ? 'an' : 'your first'} event</button>`)}</div>
      ${exploreHtml()}`; }
    const subs = [];
    all.forEach(e => e.subs.forEach(s => { const n = daysTo(s.date); if (n != null && n >= 0) subs.push({ e, s, n }); }));
    subs.sort((a, b) => a.n - b.n);
    const todos = [];
    workEvents().forEach(e => e.subs.forEach(s => s.sections.forEach(c => c.items.forEach((it, i) => { if (!it.done) todos.push({ e, s, c, it, i }); }))));
    todos.sort((a, b) => byDate(a.s, b.s));
    return `${head(`${greeting()}, ${esc(me.name)}`, next ? `${esc(next.name)} is ${esc(untilText(next.date).toLowerCase())}.` : '', '<button class="btn primary" data-act="go" data-view="new">' + ui('plus') + 'Plan a new event</button>', esc(new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })))}
      ${next ? nextCard(next) : ''}
      <div class="dash-grid">
        <section class="card"><div class="card-h"><h2>${ui('cal')}Coming up</h2><span class="muted small">${plural(subs.length, 'ceremony', 'ceremonies')}</span></div>
          ${subs.length ? `<ul class="timeline">${subs.slice(0, 6).map(({ e, s, n }) => { const d = dParts(s.date); return `<li><button data-act="openSub" data-ev="${esc(e.id)}" data-sub="${esc(s.id)}"><span class="date-tile ${n <= 14 ? 'soon' : ''}"><b>${d.day}</b><small>${esc(d.mon.toUpperCase())}</small></span><span class="tl-main"><b>${esc(s.name)}</b><small>${esc(e.name)}${s.time ? ' · ' + esc(fmtTime(s.time)) : ''}${s.venue ? ' · ' + esc(s.venue) : ''}</small></span><span class="tl-r">${esc(untilText(s.date))}</span></button></li>`; }).join('')}</ul>` : '<p class="muted">No dated ceremonies yet. Add dates on the event page.</p>'}
        </section>
        <section class="card"><div class="card-h"><h2>${ui('check')}To-dos</h2><span class="muted small">${todos.length} open</span></div>
          ${todos.length ? `<ul class="todo-list">${todos.slice(0, 7).map(({ e, s, c, it, i }) => `<li data-ev="${esc(e.id)}" data-sub="${esc(s.id)}" data-sec="${esc(c.id)}" data-i="${i}"><label class="check"><input type="checkbox" data-lvl="item" data-set="done"><span><span>${esc(it.text)}</span><span class="where">${esc(s.name)}, ${esc(c.title)}</span></span></label></li>`).join('')}</ul>` : '<p class="muted">Nothing open. Add to-dos to any section of a ceremony.</p>'}
        </section>
      </div>
      <div class="sec-title-row"><div><h2>Your events</h2><p class="muted">${plural(evs.length, 'event', 'events')} you're planning</p></div><button class="btn sm" data-act="go" data-view="events">See all</button></div>
      <div class="ev-grid">${evs.slice(0, 3).map(evCard).join('')}<button class="new-card" data-act="go" data-view="new">${ui('plus')}Plan a new event</button></div>
      ${sharedHtml()}
      ${exploreHtml()}`;
  }
  function nextCard(e) {
    const s = evStats(e), first = e.subs.filter(x => x.date).sort(byDate)[0], n = daysTo(first?.date || e.date);
    return `<button class="next" data-act="openEv" data-id="${esc(e.id)}">
      <span class="ph-wrap" style="position:relative;display:block">${evCover(e, 1100)}<span class="over-ph"><span class="pill glass">${ui(TYPE_ICON[e.type] || 'sparkle')}${esc(typeOf(e.type).name)}</span><h2>${esc(e.name)}</h2><p><span>${ui('cal', 'sm')}${esc(fmtDate(e.date) || 'Date not set')}</span>${e.city ? `<span>${ui('pin', 'sm')}${esc(e.city)}</span>` : ''}<span>${ui('flag', 'sm')}${plural(e.subs.length, 'ceremony', 'ceremonies')}</span></p></span></span>
      <span class="body">
        <span class="countdown"><span class="n">${n != null && n >= 0 ? n : '–'}</span><span class="l">${n != null && n >= 0 ? (n === 1 ? 'day' : 'days') + ' to go' : n != null ? 'This event has passed' : 'Set a date to start the countdown'}<small>${first ? 'until the ' + esc(first.name) + ', ' + esc(fmtDate(first.date, { weekday: 'short', day: 'numeric', month: 'short' })) : ''}</small></span></span>
        <span style="display:grid;gap:8px"><span class="sub-label" style="margin:0"><span>Planning progress</span><span>${s.pct}%</span></span>${barH(s.pct)}</span>
        <span class="kv"><span style="display:block"><b>${moneyS(s.planned)}</b><span>of ${e.budget ? moneyS(e.budget) : 'no'} budget</span></span><span style="display:block"><b>${s.booked}/${s.vend}</b><span>vendors booked</span></span><span style="display:block"><b>${s.guests.coming || s.guests.expected || 0}</b><span>${s.guests.coming ? 'guests coming' : 'guests expected'}</span></span></span>
        <span class="btn soft" style="justify-self:start">Open the plan ${ui('arrow', 'sm')}</span>
      </span>
    </button>`;
  }
  function exploreHtml() {
    return `<div class="sec-title-row"><div><h2>Find vendors near you</h2><p class="muted">Browse portfolios and add vendors straight to a ceremony.</p></div><button class="btn sm" data-act="go" data-view="search">Browse all</button></div>
      <div class="cat-tiles">${CATS.filter(c => c.id !== 'other').map((c, i) => `<button class="cat-tile ${i === 0 ? 'wide' : ''}" data-act="searchCat" data-cat="${c.id}">${catPic(c.id, 700)}<span>${esc(c.name)}<small>${plural(db.portfolios.filter(p => p.cat === c.id).length, 'portfolio', 'portfolios')}</small></span></button>`).join('')}</div>`;
  }
  function viewEvents() {
    const evs = myEvents().sort(byDate);
    return `${head('My events', 'Every celebration you\'re planning, and the ones shared with you.', '<button class="btn primary" data-act="go" data-view="new">' + ui('plus') + 'Plan a new event</button>')}
      ${evs.length ? `<div class="ev-grid">${evs.map(evCard).join('')}<button class="new-card" data-act="go" data-view="new">${ui('plus')}Plan a new event</button></div>` : emptyBox('No events yet. Start with what you\'re celebrating.', '<button class="btn primary" data-act="go" data-view="new">Plan your first event</button>')}
      ${sharedHtml()}`;
  }
  const roleName = r => ({ owner: 'Owner', manage: 'Can manage', view: 'Can view', vendor: 'Vendor' }[r] || '');
  function sharedHtml() {
    const evs = db.events.filter(e => !e.proxy && e.customerId !== me.id && evShare(e));
    const arrs = db.shares.filter(x => x.scope === 'arr' && x.email === myEmail())
      .map(sh => ({ sh, c: arrCtx({ ev: sh.eventId, sub: sh.sub, sec: sh.sec, pid: sh.pid }) })).filter(x => x.c);
    if (!evs.length && !arrs.length) return '';
    return `<section id="shared"><div class="sec-title-row"><div><h2>Shared with you</h2><p class="muted">Plans other people asked you to help with.</p></div></div>
      ${evs.length ? `<div class="ev-grid" style="margin-bottom:14px">${evs.map(evCard).join('')}</div>` : ''}
      ${arrs.length ? `<ul class="arr-list">${arrs.map(({ sh, c }) => `<li><button class="arr-row" data-act="openArr" data-ev="${esc(c.ev.id)}" data-sub="${esc(c.sub.id)}" data-sec="${esc(c.sec.id)}" data-pid="${esc(c.p.id)}">
          <span class="vicon" style="--c:${catOf(c.p.cat).color}">${icon(c.p.cat)}</span>
          <span><b>${esc(c.sub.name)}: ${esc(c.sec.title)} with ${esc(c.vd?.business || c.p.title)}</b><small>${esc(c.ev.name)}. Shared by ${esc(userName(sh.by))}. ${roleName(sh.role)}.</small></span>${ui('right')}</button></li>`).join('')}</ul>` : ''}
    </section>`;
  }
  function evCard(e) {
    const t = typeOf(e.type), s = evStats(e), acc = evAccess(e);
    return `<button class="ev-card" data-act="openEv" data-id="${esc(e.id)}">
      <span class="ph-wrap" style="position:relative;display:block">${evCover(e, 700)}</span>
      <span class="b">
        <span class="chips"><span class="pill rani">${ui(TYPE_ICON[e.type] || 'sparkle')}${esc(t.name)}</span>${acc !== 'owner' ? `<span class="pill teal">${roleName(acc)}, from ${esc(userName(e.customerId))}</span>` : ''}</span>
        <h3>${esc(e.name)}</h3>
        <span class="meta"><span>${ui('cal')}${esc(fmtDate(e.date) || 'Date not set')}</span>${e.city ? `<span>${ui('pin')}${esc(e.city)}</span>` : ''}</span>
        <span class="chips">${e.subs.slice(0, 5).map(x => `<span class="chip">${esc(x.name)}</span>`).join('')}${e.subs.length > 5 ? `<span class="chip">+${e.subs.length - 5}</span>` : ''}</span>
        <span class="prog"><span style="display:flex;justify-content:space-between"><span>${s.booked} of ${plural(s.vend, 'vendor', 'vendors')} booked</span><span>${esc(untilText(e.date))}</span></span>${barH(s.pct)}</span>
      </span>
    </button>`;
  }

  function viewNewEvent() {
    const t = typeOf(st.newType), d = st.nd || {};
    return `<button class="back" data-act="go" data-view="events">${ui('left', 'sm')}My events</button>
      ${head('Plan a new event', 'Tell us what you\'re celebrating. You can change everything later.')}
      <div class="new-layout"><div style="display:grid;gap:20px">
        <section class="card"><div class="step-h"><span class="n">1</span><h2>What are you celebrating?</h2></div>
          <div class="type-grid">${TYPES.map(x => `<button class="type ${x.id === t.id ? 'on' : ''}" data-act="pickType" data-id="${x.id}" aria-pressed="${x.id === t.id}">${pic(scenePhoto(x.id === 'wedding' ? 'wedding' : x.name, 400), A.scene(x.id === 'wedding' ? 'wedding' : x.name, x.id))}<span>${esc(x.name)}</span></button>`).join('')}</div></section>
        <form class="card form" data-form="newEvent">
          <div class="step-h"><span class="n">2</span><h2>The details</h2></div>
          <label>Event name<input name="name" id="ne-name" required placeholder="e.g. ${esc(t.example)}" value="${esc(d.name)}"></label>
          <div class="grid3">
            <label>Main date<input type="date" name="date" id="ne-date" value="${esc(d.date)}"></label>
            <label>City<input name="city" id="ne-city" list="cities" value="${esc(d.city ?? me.city ?? '')}"></label>
            <label>Total budget<span class="prefix"><span>₹</span><input type="number" name="budget" id="ne-budget" min="0" step="1000" value="${esc(d.budget)}" placeholder="e.g. 500000"></span></label>
          </div>
          <div class="step-h" style="margin:10px 0 0"><span class="n">3</span><h2>Ceremonies</h2></div>
          <fieldset><legend class="sr" style="position:absolute;opacity:0">Ceremonies</legend>
            <p class="muted small">Each ceremony gets its own photography, catering, decor and guest list. Tap to add or remove.</p>
            <div class="toggles">${t.subs.map(([n, on]) => `<label class="toggle"><input type="checkbox" name="sub" value="${esc(n)}" ${on ? 'checked' : ''}><span>${esc(n)}</span></label>`).join('')}</div>
            <label>Other ceremonies, separated by commas<input name="extra" id="ne-extra" placeholder="e.g. Pellikuthuru, Vratham" value="${esc(d.extra)}"></label>
          </fieldset>
          <div class="actions"><button class="btn primary lg">Create event ${ui('arrow', 'sm')}</button><button type="button" class="btn ghost" data-act="go" data-view="events">Cancel</button></div>
        </form>
      </div>
      <aside>
        <div class="card" style="padding:0;overflow:hidden">${pic(scenePhoto(t.id === 'wedding' ? 'wedding' : t.name, 700), A.scene(t.id === 'wedding' ? 'wedding' : t.name, 'pv'), '', '')}<div style="padding:18px;display:grid;gap:8px"><span class="pill rani" style="justify-self:start">${ui(TYPE_ICON[t.id] || 'sparkle')}${esc(t.name)}</span><b style="font-size:17px">What you'll get</b><ul class="ticks" style="font-size:14px">${tick('A page for each ceremony with its own sections')}${tick('A budget rolled up across ceremonies')}${tick('Vendor search that adds straight to a ceremony')}</ul></div></div>
        <p class="note teal">${ui('users')}<span>Once it's created, share the event with family or a planner so they can view or help manage it.</span></p>
      </aside></div>`;
  }

  function statsHtml(e) {
    const s = evStats(e), b = Number(e.budget) || 0, left = b - s.planned, over = b > 0 && left < 0, g = s.guests;
    return `<div class="stat"><span class="h">${ui('wallet')}Budget planned</span><b>${moneyS(s.planned)} <small>of ${b ? moneyS(b) : 'not set'}</small></b>${barH(pctOf(s.planned, b), over ? 'over' : '')}<span class="sub ${over ? 'over' : ''}">${b ? (over ? money(-left) + ' over budget' : money(left) + ' left to plan') : 'Add a total budget in the event details'}</span></div>
      <div class="stat"><span class="h">${ui('handshake')}Vendors booked</span><b>${s.booked} <small>of ${s.vend}</small></b>${barH(pctOf(s.booked, s.vend), 'teal')}<span class="sub">${s.vend - s.booked} still shortlisted</span></div>
      <div class="stat"><span class="h">${ui('users')}Guests</span><b>${g.coming} <small>coming of ${g.invited || g.expected || 0}</small></b>${barH(pctOf(g.coming, g.invited || g.expected), 'gold')}<span class="sub">${g.name ? 'Largest ceremony: ' + esc(g.name) : 'No guest list yet'}</span></div>
      <div class="stat"><span class="h">${ui('check')}Planning progress</span><b>${s.pct}%</b>${barH(s.pct)}<span class="sub">${s.secsDone} of ${plural(s.secs, 'section', 'sections')} done · ${s.todosDone}/${s.todos} to-dos</span></div>`;
  }
  function subCardInner(s, e) {
    let prog = 0, n = 0; s.sections.forEach(c => { n++; prog += c.status === 'done' ? 1 : c.status === 'doing' ? .5 : 0; });
    return `${subCover(s, e, 400)}<span class="t"><b>${esc(s.name)}</b><small>${esc(fmtDate(s.date, { weekday: 'short', day: 'numeric', month: 'short' }) || 'No date yet')}${s.time ? ' · ' + esc(fmtTime(s.time)) : ''}</small>${barH(n ? Math.round(prog / n * 100) : 0)}</span>`;
  }
  const tabHtml = s => { const e = findEv(st.ev); return e ? subCardInner(s, e) : esc(s.name); };

  function viewEvent() {
    const e = findEv(st.ev);
    if (!e || e.proxy) { st.view = 'home'; return viewHome(); }
    const subsSorted = e.subs;
    const sub = e.subs.find(s => s.id === st.sub) || e.subs[0];
    st.sub = sub?.id || null;
    const acc = evAccess(e), edit = canEditEv(e), people = db.shares.filter(x => x.eventId === e.id && x.scope === 'event').length;
    return `<div data-ev="${esc(e.id)}" class="${edit ? '' : 'ro'}">
      <section class="ev-hero">${evCover(e, 1400)}
        <div class="top"><button class="back" data-act="go" data-view="events">${ui('left', 'sm')}My events</button>
          <div class="ev-acts">${edit ? `<button class="btn sm primary" data-act="shareEv">${ui('share', 'sm')}<span class="lbl">Share${people ? ` (${people})` : ''}</span></button>` : ''}<button class="btn sm" data-act="copyEv" title="Copy a summary">${ui('copy', 'sm')}<span class="lbl">Copy summary</span></button>${acc === 'owner' ? `<button class="btn sm" data-act="askDelEv" aria-label="Delete event" title="Delete event">${ui('trash', 'sm')}</button>` : ''}</div></div>
        <div class="in">
          <span class="ev-meta"><span class="pill glass">${ui(TYPE_ICON[e.type] || 'sparkle')}${esc(typeOf(e.type).name)}</span>${e.date ? `<span class="pill glass">${ui('cal')}${esc(fmtDate(e.date))}</span>` : ''}${e.city ? `<span class="pill glass">${ui('pin')}${esc(e.city)}</span>` : ''}<span class="pill white">${ui('clock')}${esc(untilText(e.date))}</span></span>
          <input class="ev-name" data-lvl="ev" data-set="name" value="${esc(e.name)}" aria-label="Event name">
        </div>
      </section>
      ${acc !== 'owner' ? `<p class="note teal access-note">${ui('lock')}<span>${esc(userName(e.customerId))} shared this event with you. ${acc === 'manage' ? 'You can change anything in it.' : 'You can look but not change anything.'}</span></p>` : ''}
      <div class="stats" id="ev-stats">${statsHtml(e)}</div>
      <details class="card ev-details"><summary>${ui('edit', 'sm')}Event details: date, city and total budget</summary>
        <div class="grid3">
          <label>Main date<input type="date" data-lvl="ev" data-set="date" value="${esc(e.date)}"></label>
          <label>City<input list="cities" data-lvl="ev" data-set="city" value="${esc(e.city)}"></label>
          <label>Total budget<span class="prefix"><span>₹</span><input type="number" min="0" step="1000" data-lvl="ev" data-set="budget" value="${e.budget || ''}"></span></label>
        </div></details>
      <div class="sub-rail-h"><div><h2>Ceremonies</h2><p class="muted small">Pick one to plan its vendors, budget and guests.</p></div></div>
      <div class="sub-rail" role="tablist" aria-label="Ceremonies">${subsSorted.map(s => `<button role="tab" class="subcard ${s.id === st.sub ? 'on' : ''}" aria-selected="${s.id === st.sub}" data-act="pickSub" data-id="${esc(s.id)}" data-tab="${esc(s.id)}">${subCardInner(s, e)}</button>`).join('')}<button class="subcard add" data-edit data-act="addSubOpen">${ui('plus', 'lg')}Add ceremony</button></div>
      ${sub ? viewSub(e, sub) : emptyBox('This event has no ceremonies yet.', '<button class="btn primary" data-edit data-act="addSubOpen">Add a ceremony</button>')}
    </div>`;
  }

  function viewSub(e, s) {
    const have = new Set(s.sections.map(c => c.cat).filter(Boolean));
    const missing = CATS.filter(c => !have.has(c.id));
    const hasGuests = s.sections.some(c => c.kind === 'guests');
    return `<section class="sub" data-sub="${esc(s.id)}">
      <div class="card sub-head">
        <label>Ceremony name<input data-lvl="sub" data-set="name" value="${esc(s.name)}"></label>
        <label>Date<input type="date" data-lvl="sub" data-set="date" value="${esc(s.date)}"></label>
        <label>Time<input type="time" data-lvl="sub" data-set="time" value="${esc(s.time)}"></label>
        <label class="wide">Venue<input data-lvl="sub" data-set="venue" value="${esc(s.venue)}" placeholder="Where is it happening?"></label>
        <button class="link danger rm" data-edit data-act="askDelSub">${ui('trash', 'sm')}Remove ceremony</button>
      </div>
      <div class="secs">${s.sections.map(c => viewSec(e, s, c)).join('')}
        <form class="card add-sec form" data-form="addSec" data-edit>
          <h3>${ui('plus')}Add a section</h3>
          <p class="muted small">For anything else this ceremony needs, like a pandit, return gifts, transport or a makeup artist.</p>
          ${missing.length || !hasGuests ? `<div class="chips quick">${missing.map(c => `<button type="button" class="chip-btn" data-edit data-act="quickSec" data-cat="${c.id}">${icon(c.id).replace('class="ic"', 'class="ic sm"')}${esc(c.name)}</button>`).join('')}${hasGuests ? '' : `<button type="button" class="chip-btn" data-edit data-act="quickGuests">${icon('guests').replace('class="ic"', 'class="ic sm"')}Guest list</button>`}</div>` : ''}
          <div class="grid2"><label>Section name<input name="title" id="as-title-${esc(s.id)}" required placeholder="e.g. Return gifts"></label>
          <label>Vendor type to search for<select name="cat"><option value="">None, I'll manage it myself</option>${CATS.map(c => opt(c.id, c.name)).join('')}</select></label></div>
          <button class="btn">${ui('plus', 'sm')}Add section</button>
        </form>
      </div>
    </section>`;
  }

  function viewSec(e, s, c) {
    const cat = c.cat ? catOf(c.cat) : null;
    const ic = c.kind === 'guests' ? 'guests' : (c.cat || 'other');
    const col = c.kind === 'guests' ? '#0e6b5c' : cat ? cat.color : '#76666f';
    const vend = c.vendors.map((v, i) => {
      const p = pfById(v.pid); if (!p) return '';
      const vd = vendorOf(p);
      return `<li class="vrow" data-i="${i}"><button class="vthumb" data-act="viewPf" data-id="${esc(p.id)}" aria-label="See the portfolio" style="padding:0;border:0">${pfCover(p, 160)}</button>
        <div><button class="nm" data-act="viewPf" data-id="${esc(p.id)}">${esc(vd?.business || p.title)}</button><small>${esc(p.title)}${p.price ? ' · from ' + money(p.price) + ' ' + esc(p.unit) : ''}</small>
          <button class="det" data-act="openArr" data-pid="${esc(p.id)}">${ui('chat')}Brief, photos and messages${arrBadge(v)}</button></div>
        <select data-vstatus class="${v.status === 'booked' ? 'booked' : ''}" aria-label="Booking status">${opt('shortlisted', 'Shortlisted', v.status)}${opt('booked', 'Booked', v.status)}</select>
        <button class="icon-btn" data-edit data-act="rmVendor" aria-label="Remove ${esc(vd?.business || 'vendor')}">${ui('x', 'sm')}</button></li>`;
    }).join('');
    const doneN = c.items.filter(x => x.done).length;
    return `<article class="card sec" data-sec="${esc(c.id)}" style="--c:${col}">
      <header class="sec-head"><span class="vicon" style="--c:${col}">${icon(ic)}</span>
        <input class="sec-title" data-lvl="sec" data-set="title" value="${esc(c.title)}" aria-label="Section name">
        <button class="icon-btn" data-edit data-act="askDelSec" aria-label="Remove section ${esc(c.title)}">${ui('trash', 'sm')}</button></header>
      <div class="sec-meta">
        <label>Progress<select class="status-sel ${esc(c.status)}" data-lvl="sec" data-set="status">${opt('todo', 'Not started', c.status)}${opt('doing', 'In progress', c.status)}${opt('done', 'Done', c.status)}</select></label>
        <label>Budget<span class="prefix"><span>₹</span><input type="number" min="0" step="500" data-lvl="sec" data-set="budget" value="${c.budget || ''}" placeholder="0"></span></label>
      </div>
      ${c.kind === 'guests' ? guestsHtml(c) : `<div><p class="sub-label"><span>Vendors</span><span>${c.vendors.length ? c.vendors.filter(v => v.status === 'booked').length + ' of ' + c.vendors.length + ' booked' : ''}</span></p>${vend ? `<ul class="vrows">${vend}</ul>` : '<p class="muted small" style="margin-bottom:10px">No vendor added yet.</p>'}
        <button class="btn sm dashed" data-edit data-act="findFor">${ui('search', 'sm')}Find ${cat ? esc(cat.name.toLowerCase()) : ''} vendors</button></div>`}
      <label>Notes<textarea rows="2" data-lvl="sec" data-set="notes" placeholder="Ideas, quotes, things to ask">${esc(c.notes)}</textarea></label>
      <div><p class="sub-label"><span>To-dos</span><span>${c.items.length ? doneN + ' of ' + c.items.length + ' done' : ''}</span></p>
        <ul class="items">${c.items.map((it, i) => `<li data-i="${i}" class="${it.done ? 'done' : ''}"><label class="check"><input type="checkbox" data-lvl="item" data-set="done" ${it.done ? 'checked' : ''}><span>${esc(it.text)}</span></label><button class="icon-btn" data-edit data-act="rmItem" aria-label="Remove to-do">${ui('x', 'sm')}</button></li>`).join('')}</ul>
        <form class="row-add add-item" data-form="addItem" data-edit><input name="text" required placeholder="Add a to-do" aria-label="Add a to-do"><button class="btn sm">Add</button></form>
      </div>
    </article>`;
  }

  function arrBadge(v) {
    const a = ensureArr(v), n = a.msgs.length, d = a.deal;
    const bits = [n ? plural(n, 'message', 'messages') : '', d.okCustomer && d.okVendor ? 'agreed' : d.okCustomer || d.okVendor ? 'agreement pending' : ''].filter(Boolean);
    return bits.length ? `<span class="muted" style="font-weight:600"> · ${esc(bits.join(', '))}</span>` : '';
  }
  function guestSummary(c) {
    const sum = f => c.guests.filter(f).reduce((a, g) => a + (Number(g.count) || 1), 0);
    return `<div><b>${sum(() => true)}</b><span>invited</span></div><div><b>${sum(g => g.rsvp === 'yes')}</b><span>coming</span></div><div><b>${sum(g => g.rsvp === 'pending')}</b><span>not replied</span></div>`;
  }
  function guestsHtml(c) {
    return `<div style="display:grid;gap:12px">
      <label>Expected guest count<input type="number" min="0" data-lvl="sec" data-set="expected" value="${c.expected || ''}" placeholder="Rough headcount for caterers and venue"></label>
      <div class="gsum" id="gs-${esc(c.id)}">${guestSummary(c)}</div>
      ${c.guests.length ? `<ul class="glist">${c.guests.map((g, i) => `<li class="guest" data-i="${i}">${avatar(g.name, 'sm')}
          <div><b>${esc(g.name)}</b><small>${[g.side, plural(Number(g.count) || 1, 'person', 'people'), g.phone].filter(Boolean).map(esc).join(' · ')}</small></div>
          <select class="${esc(g.rsvp)}" data-lvl="guest" data-set="rsvp" aria-label="Reply from ${esc(g.name)}">${opt('pending', 'No reply', g.rsvp)}${opt('yes', 'Coming', g.rsvp)}${opt('no', 'Not coming', g.rsvp)}</select>
          <button class="icon-btn" data-edit data-act="rmGuest" aria-label="Remove ${esc(g.name)}">${ui('x', 'sm')}</button></li>`).join('')}</ul>` : '<p class="muted small">No guests added yet.</p>'}
      <form class="add-guest" data-form="addGuest" data-edit>
        <input name="name" required placeholder="Guest or family name" aria-label="Guest or family name">
        <input name="phone" type="tel" placeholder="Phone (optional)" aria-label="Phone">
        <input name="count" type="number" min="1" value="1" aria-label="Number of people">
        <select name="side" aria-label="Side">${['Bride', 'Groom', 'Family', 'Friends', 'Work', 'Other'].map(x => opt(x, x)).join('')}</select>
        <button class="btn sm">Add guest</button>
      </form>
      <details data-edit><summary>${ui('list', 'sm')}Paste a list of guests</summary>
        <form class="form" data-form="bulkGuests" style="margin-top:10px"><label>One guest per line, as name, phone, number of people<textarea name="list" rows="4" placeholder="Ramesh uncle, 98xxxxxx01, 4&#10;Kavya and family, , 3"></textarea></label><button class="btn sm">Add these guests</button></form>
      </details>
    </div>`;
  }

  // ============================================================
  // Vendor search
  // ============================================================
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
  function pfCard(p, preview) {
    const v = vendorOf(p), c = catOf(p.cat), tg = me && !preview ? targetInfo() : null;
    const added = tg && tg.sec.vendors.some(x => x.pid === p.id);
    const nPh = pfPhotos(p).length;
    const act = preview || !me ? '' : me.role === 'customer' ? (added ? `<button class="btn sm" disabled>${ui('check', 'sm')}Added</button>` : `<button class="btn sm primary" data-act="addPf" data-id="${esc(p.id)}">${ui('plus', 'sm')}${tg ? 'Add to ' + esc(tg.sub.name) : 'Add'}</button>`) : '';
    return `<article class="pf-card">
      <button class="pf-media" ${preview ? 'tabindex="-1"' : `data-act="viewPf" data-id="${esc(p.id)}"`} aria-label="See the portfolio ${esc(p.title)}">${pfCover(p, 700)}<span class="pill white"><span class="dot" style="color:${c.color}"></span>${esc(c.name)}</span>${nPh > 1 ? `<span class="pill glass count-ph">${ui('image')}${nPh}</span>` : ''}</button>
      <div class="pf-body">
        <span class="biz">${avatar(v?.business || p.title)}${esc(v?.business || '')}</span>
        <h3>${esc(p.title)}</h3>
        <span class="loc">${ui('pin')}${esc(p.area ? p.area + ', ' : '')}${esc(p.city)}</span>
        ${(p.highlights || []).length ? `<span class="hl-chips">${p.highlights.slice(0, 2).map(h => `<span>${esc(h)}</span>`).join('')}</span>` : ''}
        <div class="pf-foot">${p.price ? `<span class="price">From ${money(p.price)} <small>${esc(p.unit)}</small></span>` : '<span class="price">Price on request</span>'}${act ? `<span class="actions">${act}</span>` : ''}</div>
      </div>
    </article>`;
  }
  function resultsHtml() {
    const list = searchResults();
    return list.length ? `<div class="pf-grid">${list.map(p => pfCard(p)).join('')}</div>` : emptyBox('No vendors match. Try another city, a higher price or clear the filters.', '<button class="btn" data-act="clearSearch">Clear filters</button>');
  }
  const countText = () => { const n = searchResults().length; return plural(n, 'portfolio', 'portfolios') + (st.q.cat ? ' in ' + catOf(st.q.cat).name.toLowerCase() : ''); };
  function viewSearch() {
    const q = st.q, tg = targetInfo();
    return `${tg ? `<div class="target">${ui('flag')}<span>Adding vendors to <b>${esc(tg.ev.name)}</b>: ${esc(tg.sub.name)}, ${esc(tg.sec.title)}</span><span class="actions"><button class="btn sm" data-act="goTarget">${ui('left', 'sm')}Back to the plan</button><button class="btn sm ghost" data-act="clearTarget">Stop adding here</button></span></div>` : ''}
      <form data-form="search" role="search">
        <section class="search-hero">${A.motif()}
          <h1>Find vendors for your celebration</h1>
          <p>Browse portfolios by service and city, see photos and contact details, and add a vendor straight to one of your ceremonies.</p>
          <div class="searchbar">
            <label>${ui('search')}<span class="sr" style="position:absolute;opacity:0">Search</span><input type="search" name="text" id="q-text" value="${esc(q.text)}" placeholder="Try candid, mandap or Jubilee Hills"></label>
            <label>${ui('pin')}<span class="sr" style="position:absolute;opacity:0">City or area</span><input name="city" id="q-city" list="cities" value="${esc(q.city)}" placeholder="Any city"></label>
            <button class="btn primary" type="button" data-act="noop">Search</button>
          </div>
        </section>
        <div class="cat-rail"><button type="button" class="cat-chip all ${!q.cat ? 'on' : ''}" data-act="searchCat" data-cat="" aria-pressed="${!q.cat}">All services</button>${CATS.map(c => `<button type="button" class="cat-chip ${q.cat === c.id ? 'on' : ''}" data-act="searchCat" data-cat="${c.id}" aria-pressed="${q.cat === c.id}">${catPic(c.id, 120)}${esc(c.name)}</button>`).join('')}</div>
        <div class="filters">
          <label>Service<select name="cat" id="q-cat"><option value="">All services</option>${CATS.map(c => opt(c.id, c.name, q.cat)).join('')}</select></label>
          <label>Starting price up to<span class="prefix"><span>₹</span><input type="number" min="0" step="500" name="max" id="q-max" value="${esc(q.max)}" placeholder="Any"></span></label>
          ${q.text || q.city || q.cat || q.max ? '<button type="button" class="btn sm ghost" data-act="clearSearch">Clear filters</button>' : ''}
          <span class="count" id="count">${countText()}</span>
        </div>
      </form>
      <div id="results">${resultsHtml()}</div>
      <p class="muted small" style="margin-top:18px">These are sample vendors made up for the demo.</p>`;
  }

  // ============================================================
  // Vendor portal
  // ============================================================
  function vHero(v, actions) {
    return `<section class="v-hero">${A.motif()}<span class="avatar lg">${esc(initials(v.business))}</span>
      <div><p style="margin:0 0 4px;color:#f8c7dc;font-weight:700;font-size:13.5px">Vendor dashboard</p><h1>${esc(v.business)}</h1><p>${ui('pin', 'sm')}${esc(v.area ? v.area + ', ' : '')}${esc(v.city || 'Add your city in the profile')}</p></div>
      <div class="actions">${actions}</div></section>`;
  }
  function leadRow(l) {
    return `<li><button class="lead-row" data-act="openArr" data-ev="${esc(l.ids.ev)}" data-sub="${esc(l.ids.sub)}" data-sec="${esc(l.ids.sec)}" data-pid="${esc(l.ids.pid)}">${avatar(l.who)}
      <span><b>${esc(l.who)}: ${esc(l.sub)}</b><small>${esc(l.type)} · ${esc(fmtDate(l.date) || 'Date not set')}${l.city ? ' · ' + esc(l.city) : ''}</small><small>${esc(l.pf)}</small></span>
      <span class="r"><span class="pill ${l.status === 'booked' ? 'ok' : 'gold'}">${l.status === 'booked' ? 'Booked' : 'Shortlisted'}</span>${l.msgs ? `<small>${ui('chat', 'sm')} ${l.msgs}</small>` : ''}</span></button></li>`;
  }
  function viewVendorHome() {
    const v = myVendor();
    const pfs = db.portfolios.filter(p => p.vendorId === v.id).sort((a, b) => b.created - a.created);
    const leads = leadsFor(v), booked = leads.filter(l => l.status === 'booked').length, msgs = leads.reduce((a, l) => a + l.msgs, 0);
    const up = leads.filter(l => (daysTo(l.date) ?? -1) >= 0);
    return `${vHero(v, `<button class="btn primary" data-act="newPortfolio">${ui('plus', 'sm')}New portfolio</button><button class="btn" data-act="go" data-view="profile">${ui('edit', 'sm')}Edit profile</button>`)}
      <div class="stats">
        <div class="stat"><span class="h">${ui('grid')}Portfolios</span><b>${pfs.length}</b><span class="sub">Customers can find these in search</span></div>
        <div class="stat"><span class="h">${ui('users')}Families working with you</span><b>${leads.length}</b><span class="sub">${up.length} with a date still ahead</span></div>
        <div class="stat"><span class="h">${ui('handshake')}Booked</span><b>${booked}</b>${barH(pctOf(booked, leads.length), 'gold')}</div>
        <div class="stat"><span class="h">${ui('chat')}Messages</span><b>${msgs}</b><span class="sub">Across all your clients</span></div>
      </div>
      <div class="dash-grid">
        <section class="card"><div class="card-h"><h2>${ui('users')}Clients</h2>${leads.length > 5 ? '<button class="btn sm" data-act="go" data-view="clients">See all</button>' : ''}</div>
          ${leads.length ? `<ul class="lead-list">${leads.slice(0, 5).map(leadRow).join('')}</ul><p class="muted small" style="margin-top:12px">Open one to read the family's brief, share photos, message them and agree the terms.</p>` : emptyBox('When a family adds one of your portfolios to a ceremony, it shows here.')}
        </section>
        <section class="card"><div class="card-h"><h2>${ui('grid')}Your portfolios</h2><button class="btn sm" data-act="go" data-view="portfolios">Manage</button></div>
          ${pfs.length ? `<ul class="lead-list">${pfs.slice(0, 4).map(p => `<li><button class="lead-row" data-act="viewPf" data-id="${esc(p.id)}"><span class="vthumb">${pfCover(p, 160)}</span><span><b>${esc(p.title)}</b><small>${esc(catOf(p.cat).name)} · ${esc(p.city)}</small></span><span class="r">${p.price ? `<span class="price" style="font-size:14px">${money(p.price)}</span><small>${esc(p.unit)}</small>` : ''}</span></button></li>`).join('')}</ul>`
            : emptyBox('Create one portfolio for each service you offer, so customers searching for it find you.', '<button class="btn primary" data-act="newPortfolio">Create your first portfolio</button>')}
        </section>
      </div>`;
  }
  function viewVendorPortfolios() {
    const v = myVendor();
    const pfs = db.portfolios.filter(p => p.vendorId === v.id).sort((a, b) => b.created - a.created);
    return `${head('Portfolios', 'One portfolio for each service you offer. This is how customers see you in search.', `<button class="btn primary" data-act="newPortfolio">${ui('plus', 'sm')}New portfolio</button>`)}
      ${pfs.length ? `<div class="pf-grid">${pfs.map(p => `<article class="pf-card">
          <button class="pf-media" data-act="viewPf" data-id="${esc(p.id)}" aria-label="Preview ${esc(p.title)}">${pfCover(p, 700)}<span class="pill white"><span class="dot" style="color:${catOf(p.cat).color}"></span>${esc(catOf(p.cat).name)}</span></button>
          <div class="pf-body"><h3>${esc(p.title)}</h3>
            <span class="loc">${ui('pin')}${esc(p.area ? p.area + ', ' : '')}${esc(p.city)}</span>
            <span class="muted small">${plural((p.images || []).filter(okImg).length, 'photo uploaded', 'photos uploaded')}</span>
            <div class="pf-foot">${p.price ? `<span class="price">From ${money(p.price)} <small>${esc(p.unit)}</small></span>` : '<span></span>'}
              <span class="actions"><button class="icon-btn" data-act="viewPf" data-id="${esc(p.id)}" aria-label="Preview" title="Preview">${ui('eye', 'sm')}</button><button class="icon-btn" data-act="askDelPf" data-id="${esc(p.id)}" aria-label="Delete" title="Delete">${ui('trash', 'sm')}</button><button class="btn sm primary" data-act="editPf" data-id="${esc(p.id)}">${ui('edit', 'sm')}Edit</button></span></div>
          </div></article>`).join('')}<button class="new-card" data-act="newPortfolio">${ui('plus')}New portfolio</button></div>`
        : emptyBox('You have no portfolios yet. Create one for each service you offer, so customers can find you in search.', '<button class="btn primary" data-act="newPortfolio">Create your first portfolio</button>')}`;
  }
  function viewClients() {
    const leads = leadsFor(myVendor());
    return `${head('Clients', 'Every family who added one of your portfolios to a ceremony, soonest first.')}
      ${leads.length ? `<ul class="lead-list">${leads.map(leadRow).join('')}</ul>` : emptyBox('When a family adds one of your portfolios to a ceremony, it shows here.')}`;
  }

  function viewPortfolioForm() {
    const d = st.edit; if (!d) { st.view = 'home'; return viewVendorHome(); }
    const imgs = (d.images || []).filter(okImg);
    return `<button class="back" data-act="go" data-view="portfolios">${ui('left', 'sm')}Portfolios</button>
      ${head(d.id ? 'Edit portfolio' : 'New portfolio', 'Make one portfolio for each service, so customers searching for that service find you.')}
      <div class="pf-edit">
      <form class="card form" data-form="portfolio">
        <div class="form-sec"><h3>About this service</h3>
          <label>Portfolio title<input data-draft="title" name="title" id="pf-title" required value="${esc(d.title)}" placeholder="e.g. Candid wedding photography"></label>
          <div class="grid3">
            <label>Service<select data-draft="cat" name="cat" id="pf-cat">${CATS.map(c => opt(c.id, c.name, d.cat)).join('')}</select></label>
            <label>City<input data-draft="city" name="city" id="pf-city" list="cities" value="${esc(d.city)}"></label>
            <label>Area<input data-draft="area" name="area" id="pf-area" value="${esc(d.area)}" placeholder="e.g. Banjara Hills"></label>
          </div></div>
        <div class="form-sec"><h3>Pricing</h3>
          <div class="grid2">
            <label>Starting price<span class="prefix"><span>₹</span><input data-draft="price" name="price" id="pf-price" type="number" min="0" step="100" value="${esc(d.price)}"></span></label>
            <label>Priced<select data-draft="unit" name="unit" id="pf-unit">${UNITS.map(u => opt(u, u, d.unit)).join('')}</select></label>
          </div></div>
        <div class="form-sec"><h3>Description</h3>
          <label>What you offer<textarea data-draft="desc" name="desc" id="pf-desc" rows="4" placeholder="What's included, how far you travel, how you work">${esc(d.desc)}</textarea></label>
          <label>Highlights, one per line<textarea data-draft="highlights" name="highlights" id="pf-highlights" rows="3" placeholder="Two photographers&#10;Edited gallery in 3 weeks">${esc(d.highlights)}</textarea></label></div>
        <div class="form-sec"><h3>Photos</h3>
          <p class="muted small">Up to 4 photos. Your best work first: it becomes the cover in search.</p>
          ${imgs.length ? `<div class="imgs">${imgs.map((src, i) => `<figure><img src="${esc(src)}" alt="Photo ${i + 1}"><button type="button" class="icon-btn rm" data-act="rmImg" data-i="${i}" aria-label="Remove photo ${i + 1}">${ui('x', 'sm')}</button></figure>`).join('')}</div>` : ''}
          ${imgs.length < 4 ? `<label class="file">${ui('image', 'sm')}Add photos<input type="file" id="pf-files" accept="image/*" multiple></label>` : ''}
        </div>
        ${st.err ? `<p class="err" role="alert">${esc(st.err)}</p>` : ''}
        <div class="actions"><button class="btn primary lg">${d.id ? 'Save changes' : 'Publish portfolio'}</button><button type="button" class="btn ghost" data-act="go" data-view="portfolios">Cancel</button></div>
      </form>
      <aside class="preview"><p class="muted small" style="font-weight:700">How customers see it in search</p>${pfCardPreview(d)}<p class="note teal">${ui('info')}<span>Customers can add this portfolio to any of their ceremonies and message you from it.</span></p></aside>
      </div>`;
  }
  function pfCardPreview(d) {
    const v = myVendor();
    const p = { ...d, id: 'preview', vendorId: v.id, title: d.title || 'Your portfolio title', images: (d.images || []).filter(okImg), highlights: String(d.highlights || '').split('\n').map(s => s.trim()).filter(Boolean), price: Number(d.price) || 0 };
    return `<div id="pf-preview">${pfCard(p, true)}</div>`;
  }

  function viewProfileForm() {
    const v = myVendor();
    return `<button class="back" data-act="go" data-view="home">${ui('left', 'sm')}Dashboard</button>
      ${head('Business profile', 'Customers see these contact details on every portfolio you publish.')}
      <div class="pf-edit">
      <form class="card form" data-form="profile">
        <div class="form-sec"><h3>Business</h3>
          <div class="grid2"><label>Business name<input name="business" id="vp-business" required value="${esc(v.business)}"></label>
          <label>Your name<input name="name" id="vp-name" value="${esc(me.name)}"></label></div>
          <label>About your business<textarea name="about" id="vp-about" rows="3" placeholder="Who you are, how long you've been doing this, where you travel">${esc(v.about)}</textarea></label></div>
        <div class="form-sec"><h3>Contact</h3>
          <div class="grid2"><label>Phone<input name="phone" id="vp-phone" type="tel" value="${esc(v.phone)}"></label>
          <label>Email<input name="email" id="vp-email" type="email" value="${esc(v.email)}"></label></div>
          <div class="grid2"><label>City<input name="city" id="vp-city" list="cities" value="${esc(v.city)}"></label>
          <label>Area<input name="area" id="vp-area" value="${esc(v.area)}"></label></div></div>
        <div class="actions"><button class="btn primary lg">Save profile</button><button type="button" class="btn ghost" data-act="go" data-view="home">Cancel</button></div>
      </form>
      <aside class="preview"><p class="muted small" style="font-weight:700">Contact card on your portfolios</p>${contactCard(v)}</aside>
      </div>`;
  }
  function contactCard(v) {
    const tel = v?.phone ? v.phone.replace(/[^\d+]/g, '') : '';
    return `<div class="contact"><div class="mock-row">${avatar(v?.business || '?')}<div><b>${esc(v?.business || '')}</b><small>${esc([v?.area, v?.city].filter(Boolean).join(', ') || 'Location not added')}</small></div></div>
      ${v?.about ? `<p class="small">${esc(v.about)}</p>` : ''}
      <dl><dt>Phone</dt><dd>${esc(v?.phone || 'Not added')}</dd><dt>Email</dt><dd>${esc(v?.email || 'Not added')}</dd></dl>
      <div class="actions">${tel ? `<a class="btn sm" href="tel:${esc(tel)}">${ui('phone', 'sm')}Call</a>` : ''}${v?.email ? `<a class="btn sm" href="mailto:${esc(v.email)}">${ui('mail', 'sm')}Email</a>` : ''}</div></div>`;
  }

  // ============================================================
  // One vendor's details inside a ceremony
  // ============================================================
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
    return `<section class="card deal form ${k}" id="deal-card"><div class="card-h" style="margin:0"><h2>${ui('handshake')}Agreement</h2></div>
      <p class="deal-state">${ui(k === 'both' ? 'check' : k ? 'clock' : 'info')}${esc(dealLabel(d, acc === 'vendor' ? 'vendor' : cust ? 'customer' : ''))}</p>
      <div class="sec-meta">
        <label>Agreed price<span class="prefix"><span>₹</span><input type="number" min="0" step="500" data-af="deal.price" value="${esc(d.price)}" ${dis(talk)}></span></label>
        <label>Advance<span class="prefix"><span>₹</span><input type="number" min="0" step="500" data-af="deal.advance" value="${esc(d.advance)}" ${dis(talk)}></span></label>
      </div>
      <label>What's included<textarea rows="2" data-af="deal.includes" ${dis(talk)}>${esc(d.includes)}</textarea></label>
      <label>Terms<textarea rows="2" data-af="deal.terms" placeholder="Payment dates, cancellation, travel" ${dis(talk)}>${esc(d.terms)}</textarea></label>
      <div style="display:grid;gap:8px">
        <label class="side-tick ${d.okCustomer ? 'on' : ''}"><input type="checkbox" data-af="deal.okCustomer" ${d.okCustomer ? 'checked' : ''} ${dis(cust)}><span>${esc(userName(c.ev.customerId))} agrees to these terms</span></label>
        <label class="side-tick ${d.okVendor ? 'on' : ''}"><input type="checkbox" data-af="deal.okVendor" ${d.okVendor ? 'checked' : ''} ${dis(acc === 'vendor')}><span>${esc(c.vd?.business || 'The vendor')} agrees to these terms</span></label>
      </div>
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
    const when = [fmtDate(sub.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }), fmtTime(sub.time)].filter(Boolean).join(', ');
    const owner = userName(ev.customerId), ea = evAccess(ev);
    const note = vendorSide ? `You're working on this with ${owner}. ${owner} fills in the brief. You can add photos, send messages and agree the terms.`
      : ea === 'owner' ? '' : ea === 'manage' ? `${owner} shared this event with you, so you can change anything here.`
      : acc === 'manage' ? `${owner} shared this with you, so you can fill in the details and message the vendor.` : `${owner} shared this with you to look at.`;
    const mine = vendorSide ? 'vendor' : 'customer';
    const canRm = r => editBrief || (vendorSide && r.side === 'vendor');
    const refs = v.refs.map((r, i) => okImg(r.src) ? `<figure data-i="${i}"><img src="${esc(r.src)}" alt="${esc(r.caption || 'Reference photo')}">
        <figcaption>${talk ? `<input data-af="refs.${i}.caption" value="${esc(r.caption)}" placeholder="Add a note" aria-label="Note for photo ${i + 1}">` : `<span>${esc(r.caption)}</span>`}<small>Added by ${esc(r.by)}</small></figcaption>
        ${canRm(r) ? `<button class="icon-btn rm" data-act="rmRef" data-i="${i}" aria-label="Remove photo ${i + 1}">${ui('x', 'sm')}</button>` : ''}</figure>` : '').join('');
    const backLbl = vendorSide ? 'Dashboard' : ea ? ev.name : 'Home';
    return `<div class="arr">
      <button class="back" data-act="arrBack">${ui('left', 'sm')}${esc(backLbl)}</button>
      <section class="arr-head"><span class="thumb">${pfCover(p, 240)}</span>
        <div class="t"><p class="crumbs">${esc(ev.name)}${ui('right')}${esc(sub.name)}${ui('right')}${esc(sec.title)}</p>
          <h1>${esc(vd?.business || p.title)}</h1>
          <span class="ev-meta"><span class="pill rani"><span class="dot" style="color:${catOf(p.cat).color}"></span>${esc(p.title)}</span>${when ? `<span class="pill">${ui('cal')}${esc(when)}</span>` : ''}${sub.venue ? `<span class="pill">${ui('pin')}${esc(sub.venue)}</span>` : ''}<span class="pill ${v.status === 'booked' ? 'ok' : 'gold'}">${v.status === 'booked' ? 'Booked' : 'Shortlisted'}</span></span></div>
        <div class="actions">${canEditEv(ev) ? `<button class="btn sm primary" data-act="shareArr">${ui('share', 'sm')}Share${people.length ? ` (${people.length})` : ''}</button>` : ''}<button class="btn sm" data-act="copyArr">${ui('copy', 'sm')}Copy as text</button><button class="btn sm" data-act="viewPf" data-id="${esc(p.id)}">${ui('eye', 'sm')}Portfolio</button></div></section>
      ${note ? `<p class="note teal" style="margin-bottom:18px">${ui('lock')}<span>${esc(note)}</span></p>` : ''}
      <div class="arr-grid">
        <div>
          <section class="card form"><div class="card-h" style="margin:0"><h2>${ui('list')}Brief</h2>${editBrief ? '<span class="muted small">Saved as you type</span>' : ''}</div>
            ${b.fields.map(([k, label, hint]) => `<label>${esc(label)}<textarea rows="2" data-af="brief.${k}" placeholder="${esc(hint)}" ${ro}>${esc(v.brief[k] || '')}</textarea></label>`).join('')}
          </section>
          <section class="card"><div class="card-h"><h2>${ui('check')}${esc(b.list)}</h2><span class="muted small">${v.list.filter(x => x.done).length} of ${v.list.length} confirmed</span></div>
            ${v.list.length ? `<ul class="items">${v.list.map((it, i) => `<li class="${it.done ? 'done' : ''}"><label class="check"><input type="checkbox" data-af="list.${i}.done" ${it.done ? 'checked' : ''} ${ro}><span>${esc(it.text)}</span></label>${editBrief ? `<button class="icon-btn" data-act="rmArrItem" data-i="${i}" aria-label="Remove ${esc(it.text)}">${ui('x', 'sm')}</button>` : ''}</li>`).join('')}</ul>` : '<p class="muted small" style="margin-bottom:10px">Nothing added yet.</p>'}
            ${editBrief ? `<form class="row-add" data-form="arrItem"><input name="text" id="arr-item" required placeholder="${esc(b.listHint)}" aria-label="Add to ${esc(b.list)}"><button class="btn sm">Add</button></form>` : ''}
            <p class="muted small" style="margin-top:10px">Tick an item once it's confirmed with the vendor.</p>
          </section>
          <section class="card"><div class="card-h"><h2>${ui('image')}${esc(b.refs.split(':')[0])}</h2><span class="muted small">${v.refs.length} of 12</span></div>
            <p class="muted small" style="margin:-8px 0 12px">${esc(b.refs.split(':')[1] || '').trim() ? 'For example ' + esc(b.refs.split(':')[1].trim()) + '.' : ''}</p>
            ${refs ? `<div class="refs">${refs}</div>` : '<p class="muted small" style="margin-bottom:12px">No photos yet. Add examples of what you have in mind.</p>'}
            ${talk && v.refs.length < 12 ? `<label class="file">${ui('image', 'sm')}Add photos<input type="file" id="arr-files" accept="image/*" multiple></label>` : ''}
          </section>
        </div>
        <div>
          ${dealHtml(c, acc)}
          <section class="card msgs"><div class="card-h"><h2>${ui('chat')}Messages</h2><span class="muted small">${plural(v.msgs.length, 'message', 'messages')}</span></div>
            ${v.msgs.length ? `<ol class="thread" id="thread">${v.msgs.map(m => `<li class="msg ${m.by === mine ? 'mine' : ''}"><p class="bub">${esc(m.text)}</p><p class="who">${esc(m.name)}${m.by === 'vendor' ? ', ' + esc(vd?.business || '') : ''} · <time>${esc(fmtStamp(m.at))}</time></p></li>`).join('')}</ol>` : `<p class="muted small" style="margin-bottom:12px">No messages yet. ${vendorSide ? 'Ask the customer anything about the brief.' : 'Ask the vendor about ideas, timings or prices.'}</p>`}
            ${talk ? `<form data-form="msg" class="composer"><textarea name="text" id="msg-text" rows="1" required placeholder="Write to ${esc(vendorSide ? owner : vd?.business || 'the vendor')}" aria-label="Message"></textarea><button class="btn primary sm" aria-label="Send">${ui('send', 'sm')}Send</button></form>` : '<p class="muted small">You can read the messages but not reply.</p>'}
          </section>
          ${vendorSide ? '' : `<section class="card"><div class="card-h"><h2>${ui('phone')}Contact</h2></div>${contactCard(vd)}<p class="muted small" style="margin-top:10px">Sample contact details, made up for the demo.</p></section>`}
          ${canEditEv(ev) ? `<section class="card"><div class="card-h"><h2>${ui('users')}Who can see this</h2></div><ul class="people"><li>${avatar(owner, 'sm')}<span><b>${esc(owner)}</b><small>Owner</small></span></li>${people.map(x => `<li>${avatar(x.name, 'sm')}<span><b>${esc(x.name)}</b><small>${esc(x.email)}</small></span><span class="pill ${x.role === 'manage' ? 'teal' : ''}">${x.role === 'manage' ? 'Can edit' : 'Can view'}</span></li>`).join('')}<li>${avatar(vd?.business || 'V', 'sm')}<span><b>${esc(vd?.business || 'The vendor')}</b><small>Vendor</small></span></li></ul><button class="btn sm" data-act="shareArr">${ui('share', 'sm')}Manage sharing</button></section>` : ''}
        </div>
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


  // ---------- modals ----------
  const closeBtn = `<button class="icon-btn" data-act="closeModal" aria-label="Close">${ui('x')}</button>`;
  function shareModal(m) {
    const ev = db.events.find(e => e.id === m.ev); if (!ev || !canEditEv(ev)) return '';
    const isArr = m.scope === 'arr', c = isArr ? arrCtx(m) : null;
    if (isArr && !c) return '';
    const list = db.shares.filter(x => isArr ? arrMatch(m)(x) : x.eventId === ev.id && x.scope === 'event');
    const what = isArr ? `${c.sub.name}: ${c.sec.title} with ${c.vd?.business || c.p.title}` : ev.name;
    const roles = isArr ? [['view', 'Can view', 'Sees the brief, photos, agreement and messages'], ['manage', 'Can edit', 'Can also fill in the brief and message the vendor']]
      : [['view', 'Can view', 'Sees every ceremony, vendor and guest list'], ['manage', 'Can manage', 'Can change anything except deleting the event']];
    const has = email => R || db.users.some(u => String(u.email || '').toLowerCase() === email);
    return `<div class="sheet-head"><div><h2>Share ${esc(what)}</h2><p class="muted">${isArr ? 'For the person handling this on the day, like a cousin looking after photography. They see only this vendor\'s details, not the rest of your event.' : 'Give family or a planner access to the whole event.'}</p></div>${closeBtn}</div>
      <ul class="people"><li>${avatar(userName(ev.customerId), 'sm')}<span><b>${esc(userName(ev.customerId))}</b><small>Owner</small></span></li>
        ${list.map(x => `<li data-share="${esc(x.id)}">${avatar(x.name, 'sm')}<span><b>${esc(x.name)}</b><small>${esc(x.email)}${has(x.email) ? '' : '. No account in this browser yet'}</small></span>
          <select data-share-role aria-label="Access for ${esc(x.name)}">${roles.map(([r, l]) => opt(r, l, x.role)).join('')}</select>
          <button class="icon-btn" data-act="rmShare" aria-label="Stop sharing with ${esc(x.name)}">${ui('x', 'sm')}</button></li>`).join('')}</ul>
      <form class="form card" style="box-shadow:none;background:var(--surface-2)" data-form="share">
        <h3>Invite someone</h3>
        <div class="grid2"><label>Name<input name="name" id="sh-name" placeholder="e.g. Kiran"></label><label>Email<input name="email" id="sh-email" type="email" required placeholder="name@example.com"></label></div>
        <fieldset><legend>What they can do</legend>${roles.map(([r, l, hint], i) => `<label class="check side-tick"><input type="radio" name="role" value="${r}" ${i === 0 ? 'checked' : ''}><span><b>${esc(l)}.</b> ${esc(hint)}</span></label>`).join('')}</fieldset>
        <button class="btn primary">${ui('share', 'sm')}Give access</button>
      </form>
      <div class="note"><span style="display:grid;gap:10px"><span class="small">${R ? `<b>They see it when they log in to ${esc(B.name)} with that email.</b> If they're new, send them this site's address and ask them to create a customer account with that email. You can also copy the details as text.` : '<b>In this preview, sharing works on this device only.</b> The person logs in in this same browser with a customer account under that email. To send the details to someone on another phone today, copy them as text.'}</span>
        <button class="btn sm" style="justify-self:start" data-act="${isArr ? 'copyArr' : 'copyEv'}">${ui('copy', 'sm')}Copy as text</button></span></div>`;
  }
  function copyModal(m) {
    return `<div class="sheet-head"><h2>Copy these details</h2>${closeBtn}</div>
      <p class="muted small">This browser didn't allow copying in one tap. Select the text below and copy it.</p>
      <textarea id="copy-text" rows="14" readonly>${esc(m.text)}</textarea>
      <div class="actions"><button class="btn primary" data-act="selectCopy">Select all</button><button class="btn" data-act="closeModal">Close</button></div>`;
  }
  function pfModal(p) {
    const v = vendorOf(p), c = catOf(p.cat), up = (p.images || []).filter(okImg);
    const shots = up.length ? up.map(s => own(s)) : pfPhotos(p, 1200).map((u, i) => pic(u, A.cat(p.cat, p.title + i)));
    const others = db.portfolios.filter(x => x.vendorId === p.vendorId && x.id !== p.id);
    const tg = targetInfo();
    const mine = me?.role === 'vendor' && v?.userId === me.id;
    return `<div class="gallery-wrap"><div class="gallery" id="gallery" tabindex="0" aria-label="Photos">${shots.join('')}</div>
        <button class="icon-btn gal-close" data-act="closeModal" aria-label="Close">${ui('x')}</button>
        ${shots.length > 1 ? `<span class="pill glass" style="position:absolute;left:12px;bottom:12px;z-index:3">${ui('image')}${shots.length} photos</span><div class="gal-nav"><button class="icon-btn" data-act="gal" data-d="-1" aria-label="Previous photo">${ui('left')}</button><button class="icon-btn" data-act="gal" data-d="1" aria-label="Next photo">${ui('right')}</button></div>` : ''}</div>
      <div class="pf-top">${avatar(v?.business || p.title, 'lg')}<div><h2>${esc(p.title)}</h2><p>${esc(v?.business || '')} · ${ui('pin', 'sm')}${esc(p.area ? p.area + ', ' : '')}${esc(p.city)}</p><span class="pill rani" style="margin-top:8px"><span class="dot" style="color:${c.color}"></span>${esc(c.name)}</span></div></div>
      ${p.price ? `<div class="price-row"><span class="price big">${money(p.price)} <small>${esc(p.unit)}, starting price</small></span>${me?.role === 'customer' ? `<button class="btn primary" data-act="addPf" data-id="${esc(p.id)}">${ui('plus', 'sm')}${tg ? 'Add to ' + esc(tg.sub.name) : 'Add to a ceremony'}</button>` : ''}</div>` : ''}
      ${p.desc ? `<p style="font-size:15.5px">${esc(p.desc)}</p>` : ''}
      ${(p.highlights || []).length ? `<ul class="hl">${p.highlights.map(h => `<li>${ui('check')}${esc(h)}</li>`).join('')}</ul>` : ''}
      <div><h3 style="margin-bottom:10px">Contact</h3>${contactCard(v)}<p class="muted small" style="margin-top:8px">Sample contact details, made up for the demo.</p></div>
      ${others.length ? `<div><h3 style="margin-bottom:10px">More from ${esc(v?.business || 'this vendor')}</h3><div class="chips">${others.map(o => `<button class="chip-btn" data-act="viewPf" data-id="${esc(o.id)}">${icon(o.cat).replace('class="ic"', 'class="ic sm"')}${esc(o.title)}</button>`).join('')}</div></div>` : ''}
      <div class="actions sheet-actions">
        ${me?.role === 'customer' ? `<button class="btn primary" data-act="addPf" data-id="${esc(p.id)}">${ui('plus', 'sm')}${tg ? 'Add to ' + esc(tg.sub.name) + ', ' + esc(tg.sec.title) : 'Add to a ceremony'}</button>` : ''}
        ${mine ? `<button class="btn primary" data-act="editPf" data-id="${esc(p.id)}">${ui('edit', 'sm')}Edit portfolio</button><span class="muted small">This is how customers see your portfolio.</span>` : ''}
        <button class="btn ghost" data-act="closeModal">Close</button>
      </div>`;
  }
  function pickModal(m) {
    const p = pfById(m.pid), evs = editableEvents().filter(e => !e.proxy);
    if (!evs.length) return `<div class="sheet-head"><h2>Add to a ceremony</h2>${closeBtn}</div>
      <p>You don't have an event yet. Create one first, then add ${esc(vendorOf(p)?.business || 'this vendor')} to it.</p>
      <div class="actions"><button class="btn primary" data-act="newFromPick">Plan a new event</button><button class="btn" data-act="closeModal">Cancel</button></div>`;
    const ev = evs.find(e => e.id === m.ev) || evs[0]; m.ev = ev.id;
    const sub = ev.subs.find(s => s.id === m.sub) || ev.subs[0]; m.sub = sub?.id || '';
    const secs = (sub?.sections || []).filter(s => s.kind !== 'guests').sort((a, b) => (b.cat === p.cat) - (a.cat === p.cat));
    const match = secs.find(s => s.cat === p.cat);
    return `<div class="sheet-head"><div class="mock-row"><span class="vthumb">${pfCover(p, 160)}</span><div><h2>Add ${esc(vendorOf(p)?.business || p.title)}</h2><p class="muted">${esc(p.title)}</p></div></div>${closeBtn}</div>
      <form class="form" data-form="pick">
        <label>Event<select data-pick="ev" id="pk-ev">${evs.map(e => opt(e.id, e.name, ev.id)).join('')}</select></label>
        ${sub ? `<label>Ceremony<select data-pick="sub" id="pk-sub">${ev.subs.map(s => opt(s.id, s.name + (s.date ? ', ' + fmtDate(s.date) : ''), sub.id)).join('')}</select></label>
        <label>Section<select name="sec" id="pk-sec">${secs.map(s => opt(s.id, s.title, match?.id)).join('')}${match ? '' : opt('new', 'New section: ' + catOf(p.cat).name, 'new')}</select></label>
        <div class="actions"><button class="btn primary">${ui('plus', 'sm')}Add vendor</button><button type="button" class="btn ghost" data-act="closeModal">Cancel</button></div>`
        : `<p>This event has no ceremonies yet. Add one from the event page first.</p>`}
      </form>`;
  }
  function addSubModal() {
    const e = findEv(st.ev); if (!e) return '';
    const have = new Set(e.subs.map(s => s.name.toLowerCase()));
    const sugg = typeOf(e.type).subs.map(x => x[0]).filter(n => !have.has(n.toLowerCase()));
    return `<div class="sheet-head"><h2>Add a ceremony</h2>${closeBtn}</div>
      <form class="form" data-form="addSub">
        <label>Name<input name="name" id="sub-name" required placeholder="e.g. Mehendi"></label>
        ${sugg.length ? `<div class="chips">${sugg.map(n => `<button type="button" class="chip-btn" data-act="fillSub" data-name="${esc(n)}">${esc(n)}</button>`).join('')}</div>` : ''}
        <div class="grid2"><label>Date<input type="date" name="date" id="sub-date"></label><label>Time<input type="time" name="time" id="sub-time"></label></div>
        <p class="muted small">It starts with photography, catering, decor and guest list sections.</p>
        <div class="actions"><button class="btn primary">${ui('plus', 'sm')}Add ceremony</button><button type="button" class="btn ghost" data-act="closeModal">Cancel</button></div>
      </form>`;
  }
  function confirmModal(m) {
    return `<h2>${esc(m.title)}</h2><p class="muted">${esc(m.text)}</p>
      <div class="actions"><button class="btn primary ${m.danger ? 'danger-fill' : ''}" data-act="confirmYes">${esc(m.yes)}</button><button class="btn" data-act="closeModal">Keep it</button></div>`;
  }
  function renderModal() {
    const m = st.modal, el = $('#modal');
    let inner = '', wide = false;
    if (m?.type === 'pf') { const p = pfById(m.pid); if (p) { inner = pfModal(p); wide = true; } }
    else if (m?.type === 'pick') inner = pickModal(m);
    else if (m?.type === 'addSub') inner = addSubModal();
    else if (m?.type === 'confirm') inner = confirmModal(m);
    else if (m?.type === 'share') inner = shareModal(m);
    else if (m?.type === 'copy') inner = copyModal(m);
    if (!inner) { st.modal = null; el.className = ''; el.innerHTML = ''; document.body.classList.remove('locked'); return; }
    el.className = 'open';
    el.innerHTML = `<div class="backdrop" data-act="closeModal"></div><div class="sheet ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" tabindex="-1">${inner}</div>`;
    document.body.classList.add('locked');
    const first = el.querySelector('form input:not([type=hidden]), form select') || el.querySelector('.sheet');
    first?.focus({ preventScroll: true });
  }
  function openModal(m) { st.modal = m; st.menu = false; renderModal(); }
  function closeModal() { st.modal = null; pending = null; renderModal(); }
  function ask(title, text, yes, fn, danger = true) { pending = fn; openModal({ type: 'confirm', title, text, yes, danger }); }

  // ---------- render ----------
  const app = $('#app');
  function body() {
    if (st.view === 'arr') return viewArr();
    if (me.role === 'customer') {
      if (st.view === 'event') return viewEvent();
      if (st.view === 'events') return viewEvents();
      if (st.view === 'new') return viewNewEvent();
      if (st.view === 'search') return viewSearch();
      st.view = 'home'; return viewHome();
    }
    if (st.view === 'portfolio') return viewPortfolioForm();
    if (st.view === 'portfolios') return viewVendorPortfolios();
    if (st.view === 'clients') return viewClients();
    if (st.view === 'profile') return viewProfileForm();
    st.view = 'home'; return viewVendorHome();
  }
  function render() {
    document.title = me ? `${B.name}: ${me.role === 'vendor' ? 'vendor dashboard' : 'plan your celebration'}` : `${B.name}: ${B.tagline}`;
    app.innerHTML = me ? shell(body()) : st.pub === 'login' ? viewLogin() : viewLanding();
    // Shared with view-only access: nothing in the event can be changed.
    document.querySelectorAll('.ro input, .ro select, .ro textarea').forEach(x => { x.disabled = true; });
    const th = $('#thread'); if (th) th.scrollTop = th.scrollHeight;
    renderModal();
  }
  function go(view) { st.view = view; st.err = ''; st.modal = null; st.menu = false; render(); window.scrollTo(0, 0); }

  let toastTimer;
  function toast(msg) {
    const t = $('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 3800);
  }
  function refocus(sel) { const el = document.querySelector(sel); el?.focus({ preventScroll: true }); }

  function login(u) { me = u; sessionSet(u.id); st.err = ''; st.target = null; st.ev = null; go('home'); }
  // Hosted site: load everything this person can see, then show their home.
  async function enterRemote(u, fresh = true) {
    me = u; st.role = u.role;
    app.innerHTML = `<p class="boot">Opening your ${u.role === 'vendor' ? 'dashboard' : 'plans'}…</p>`;
    db = await R.loadAll(u);
    if (fresh) { st.err = ''; st.target = null; st.ev = null; st.view = 'home'; }
    render(); if (fresh) window.scrollTo(0, 0);
  }
  async function remoteLogin(email, pw) {
    try {
      const user = await R.signIn(email, pw);
      const u = await R.profileFor(user);
      if (!u) { await R.signOut(); st.err = `That account isn't set up for ${B.name}. Create an account instead.`; return render(); }
      if (u.role !== st.role) { await R.signOut(); st.err = `This is a ${u.role} account. Switch to "${u.role === 'vendor' ? 'I\'m a vendor' : 'Planning an event'}" to log in.`; return render(); }
      await enterRemote(u);
    } catch (e) { st.err = /invalid/i.test(e?.message || '') ? 'That email and password don\'t match an account.' : /confirm/i.test(e?.message || '') ? 'Open the confirmation link we emailed you first, then log in.' : 'Couldn\'t log in just now. Check your connection and try again.'; render(); }
  }
  function openSubIn(evId, subId) { st.ev = evId; st.sub = subId; go('event'); }

  // ---------- actions ----------
  const acts = {
    go: b => go(b.dataset.view),
    noop: () => {},
    menu: () => { st.menu = !st.menu; render(); },
    pub: b => {
      st.pub = b.dataset.pub || 'landing';
      if (b.dataset.role) st.role = b.dataset.role;
      if (b.dataset.mode) st.authMode = b.dataset.mode;
      st.err = ''; render(); window.scrollTo(0, 0);
      if (b.dataset.demo) setTimeout(() => document.querySelector('.demo-box')?.scrollIntoView({ block: 'center' }), 60);
    },
    role: b => { st.role = b.dataset.role; st.err = ''; render(); },
    authMode: () => { st.authMode = st.authMode === 'login' ? 'signup' : 'login'; st.err = ''; render(); },
    demo: b => {
      if (b.dataset.role) st.role = b.dataset.role;
      const email = b.dataset.email || (st.role === 'customer' ? 'priya@example.com' : 'lens@example.com');
      if (R) { b.disabled = true; b.classList.add('busy'); return remoteLogin(email, 'demo123'); }
      const u = db.users.find(x => x.email === email);
      if (u) { st.role = u.role; login(u); } else { st.pub = 'login'; st.err = 'The demo account was removed. Reset the demo data to bring it back.'; render(); } },
    logout: async () => {
      if (R) { try { await R.flush(db); } catch {} await R.signOut(); db = { version: 3, remote: true, users: [], vendors: [], portfolios: [], events: [], shares: [] }; }
      me = null; sessionSet(null); st.view = 'home'; st.pub = 'landing'; st.menu = false; st.target = null; st.edit = null; st.authMode = 'login'; render(); window.scrollTo(0, 0); },
    goShared: () => { go(me.role === 'customer' ? 'events' : 'home'); setTimeout(() => $('#shared')?.scrollIntoView({ behavior: 'smooth' }), 60); },
    openEv: b => { st.ev = b.dataset.id; st.sub = null; go('event'); },
    openSub: b => openSubIn(b.dataset.ev, b.dataset.sub),
    pickSub: b => { st.sub = b.dataset.id; render(); document.querySelector('.sub')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
    addSubOpen: () => openModal({ type: 'addSub' }),
    fillSub: b => { const i = $('#sub-name'); if (i) { i.value = b.dataset.name; i.focus(); } },
    askDelEv: b => { const { ev } = getCtx(b); if (!ev) return; ask('Delete this event?', `This removes ${ev.name} with all its ceremonies, sections and guests.`, 'Delete event', () => { db.events = db.events.filter(x => x !== ev); persist(); go('events'); }); },
    askDelSub: b => { const { ev, sub } = getCtx(b); if (!sub) return; ask('Remove this ceremony?', `This removes ${sub.name} with its sections, vendors and guest list.`, 'Remove ceremony', () => { ev.subs = ev.subs.filter(x => x !== sub); st.sub = null; persist(); closeModal(); render(); }); },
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
      db = seed(); canSave = true; persist(); me = null; sessionSet(null); st.view = 'home'; st.pub = 'landing'; st.menu = false; st.target = null; st.edit = null; closeModal(); render(); window.scrollTo(0, 0);
    }),
    gal: b => { const g = $('#gallery'); if (g) g.scrollBy({ left: Number(b.dataset.d) * g.clientWidth, behavior: 'smooth' }); },
    openArr: b => {
      const g = a => b.closest('[' + a + ']')?.getAttribute(a);
      st.arr = { ev: g('data-ev'), sub: g('data-sub'), sec: g('data-sec'), pid: b.dataset.pid || g('data-pid') };
      st.arrFromEv = st.view === 'event';
      go('arr');
    },
    arrBack: () => {
      const c = arrCtx(st.arr);
      if (me.role === 'customer' && c && evAccess(c.ev) && !c.ev.proxy) { st.ev = c.ev.id; st.sub = c.sub.id; go('event'); }
      else go(me.role === 'vendor' ? 'clients' : 'home');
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
        if (u.role !== st.role) { st.err = `This is a ${u.role} account. Switch to "${u.role === 'vendor' ? 'I\'m a vendor' : 'Planning an event'}" to log in.`; return render(); }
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
      toast('Event created with ' + plural(subs.length, 'ceremony', 'ceremonies') + '. Add vendors to each one.');
    },
    addSub: (f, fd) => {
      const e = findEv(st.ev), name = String(fd.get('name') || '').trim();
      if (!e || !name) return;
      const s = newSub(name, String(fd.get('date') || '')); s.time = String(fd.get('time') || ''); e.subs.push(s); persist();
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
    if (c.ev) { const b = $('#ev-stats'); if (b) b.innerHTML = statsHtml(c.ev); }
    if (c.sub && (lvl === 'sub' || (lvl === 'sec' && key === 'status'))) { const t = document.querySelector(`[data-tab="${c.sub.id}"]`); if (t) t.innerHTML = subCardInner(c.sub, c.ev); }
    if (lvl === 'sec' && key === 'status') el.className = 'status-sel ' + v;
    if (lvl === 'item') el.closest('li')?.classList.toggle('done', !!v);
    if (lvl === 'guest') { el.className = v; const g = document.getElementById('gs-' + c.sec.id); if (g) g.innerHTML = guestSummary(c.sec); }
  }

  async function addImages(files) {
    const d = st.edit; if (!d) return;
    const list = [...files].filter(f => f.type.startsWith('image/')), room = 4 - d.images.length;
    for (const f of list.slice(0, room)) { try { const src = await shrink(f); d.images.push(R ? await R.uploadPhoto(src) : src); } catch { toast('One of those photos could not be saved.'); } }
    if (list.length > room) toast('A portfolio holds up to 4 photos.');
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
  // Photos fade in over the drawn art when they load, and stay hidden if they can't load.
  document.addEventListener('load', e => { if (e.target.tagName === 'IMG' && e.target.parentElement?.classList.contains('ph')) e.target.classList.add('ok'); }, true);
  document.addEventListener('error', e => { if (e.target.tagName === 'IMG' && e.target.parentElement?.classList.contains('ph')) e.target.classList.add('bad'); }, true);
  document.addEventListener('click', e => {
    if (st.menu && !e.target.closest('.menu-pop, [data-act="menu"]')) { st.menu = false; render(); }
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
    else if (t.matches('[data-vstatus]')) { const c = getCtx(t); if (canEditEv(c.ev) && c.sec?.vendors[c.i]) { c.sec.vendors[c.i].status = t.value; t.className = t.value === 'booked' ? 'booked' : ''; persist(); const b = $('#ev-stats'); if (b) b.innerHTML = statsHtml(c.ev); } }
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
      const cn = $('#count'); if (cn) cn.textContent = countText();
      document.querySelectorAll('.cat-chip').forEach(c => { const on = c.dataset.cat === st.q.cat; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); });
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && st.modal) closeModal();
    else if (e.key === 'Escape' && st.menu) { st.menu = false; render(); }
    // Ctrl or Cmd + Enter sends a message.
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && e.target.id === 'msg-text') { e.preventDefault(); e.target.form?.requestSubmit(); }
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
      me = null; st.pub = st.pub || 'landing'; return render();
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
