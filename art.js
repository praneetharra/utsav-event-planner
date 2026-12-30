// Illustrations drawn in code, so every screen has a picture even where photos can't load
// (the claude.ai preview blocks outside images) or a vendor hasn't uploaded any yet.
// Each function returns an <svg> string. All scenes share a 400 x 250 canvas.
window.ART = (() => {
  let n = 0;
  const uid = () => 'a' + (++n).toString(36);
  const r1 = v => Math.round(v * 10) / 10;
  // Point on a quadratic curve.
  const q = (t, a, c, b) => [(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]];
  const svg = (body, defs = '', cls = 'art') => `<svg class="${cls}" viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><defs>${defs}</defs>${body}</svg>`;
  const lin = (id, a, b, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const glow = id => `<radialGradient id="${id}"><stop offset="0" stop-color="#ffd36b" stop-opacity=".9"/><stop offset="1" stop-color="#ffd36b" stop-opacity="0"/></radialGradient>`;
  const pick = (arr, seed) => arr[Math.abs(seed | 0) % arr.length];
  const hash = s => [...String(s || '')].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) | 0, 7);

  // ---------- small parts ----------
  const lights = (a, c, b, k = 18, col = '#ffe08a') => {
    let s = `<path d="M${a} Q${c} ${b}" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="1"/>`;
    const A = a.split(' ').map(Number), C = c.split(' ').map(Number), B = b.split(' ').map(Number);
    for (let i = 1; i < k; i++) { const [x, y] = q(i / k, A, C, B); s += `<circle cx="${r1(x)}" cy="${r1(y + 3)}" r="2.4" fill="${col}"/><circle cx="${r1(x)}" cy="${r1(y + 3)}" r="6" fill="${col}" opacity=".18"/>`; }
    return s;
  };
  const marigold = (x, y, r = 7, a = '#f59e0b', b = '#ea580c') => `<g transform="translate(${r1(x)} ${r1(y)})"><circle r="${r}" fill="${b}"/>${[0, 60, 120, 180, 240, 300].map(d => `<circle cx="${r1(Math.cos(d * Math.PI / 180) * r * .55)}" cy="${r1(Math.sin(d * Math.PI / 180) * r * .55)}" r="${r1(r * .55)}" fill="${a}"/>`).join('')}<circle r="${r1(r * .3)}" fill="#b45309"/></g>`;
  const strand = (x, y, len, step = 11, r = 5) => { let s = `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + len * step}" stroke="#fde68a" stroke-width="1"/>`; for (let i = 0; i < len; i++) s += `<circle cx="${x}" cy="${y + 6 + i * step}" r="${r}" fill="${i % 2 ? '#f59e0b' : '#ea580c'}"/>`; return s + `<path d="M${x} ${y + len * step + 2} q5 8 0 15 q-5 -7 0 -15z" fill="#3f7d3a"/>`; };
  const swag = (a, c, b, k = 16, r = 4.5) => { const A = a.split(' ').map(Number), C = c.split(' ').map(Number), B = b.split(' ').map(Number); let s = ''; for (let i = 0; i <= k; i++) { const [x, y] = q(i / k, A, C, B); s += `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="${i % 2 ? '#fbbf24' : '#ea580c'}"/>`; } return s; };
  const diya = (x, y, s = 1, g) => `<g transform="translate(${x} ${y}) scale(${s})"><circle cx="0" cy="-12" r="22" fill="url(#${g})"/><path d="M-14 0 q14 12 28 0 q-2 -6 -14 -6 q-12 0 -14 6z" fill="#b45309"/><path d="M-14 0 q14 9 28 0" fill="none" stroke="#7c2d12" stroke-width="1"/><path d="M0 -7 q-5 -7 0 -16 q5 9 0 16z" fill="#ffd166"/><path d="M0 -8 q-2 -4 0 -9 q2 5 0 9z" fill="#fff6d5"/></g>`;
  const star = (x, y, r, c = '#fff', o = .9) => `<path d="M${x} ${y - r} L${r1(x + r * .25)} ${r1(y - r * .25)} L${x + r} ${y} L${r1(x + r * .25)} ${r1(y + r * .25)} L${x} ${y + r} L${r1(x - r * .25)} ${r1(y + r * .25)} L${x - r} ${y} L${r1(x - r * .25)} ${r1(y - r * .25)}Z" fill="${c}" opacity="${o}"/>`;
  const sparkles = (seed, c = '#fff', k = 14, box = [0, 0, 400, 160]) => { let s = '', h = Math.abs(seed) || 1; for (let i = 0; i < k; i++) { h = (h * 9301 + 49297) % 233280; const x = box[0] + (h / 233280) * box[2]; h = (h * 9301 + 49297) % 233280; const y = box[1] + (h / 233280) * box[3]; s += i % 3 ? `<circle cx="${r1(x)}" cy="${r1(y)}" r="${i % 2 ? 1.2 : 1.8}" fill="${c}" opacity=".7"/>` : star(r1(x), r1(y), 4, c, .8); } return s; };
  const mandala = (cx, cy, R, c, o = .22) => {
    let s = `<g transform="translate(${cx} ${cy})" fill="none" stroke="${c}" stroke-opacity="${o}" stroke-width="1.4">`;
    [1, .78, .56, .34].forEach((k, j) => { const r = R * k, m = 12 + j * 4; s += `<circle r="${r1(r)}"/>`; for (let i = 0; i < m; i++) { const a = (i / m) * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r; s += `<path d="M0 0 Q${r1(x * .5 - y * .18)} ${r1(y * .5 + x * .18)} ${r1(x)} ${r1(y)} Q${r1(x * .5 + y * .18)} ${r1(y * .5 - x * .18)} 0 0" />`; } });
    return s + '</g>';
  };
  const leaves = (y, k = 14, c = '#3f7d3a') => { let s = `<path d="M0 ${y} Q200 ${y + 26} 400 ${y}" fill="none" stroke="#7c2d12" stroke-width="1.5"/>`; for (let i = 0; i <= k; i++) { const [x, yy] = q(i / k, [0, y], [200, y + 26], [400, y]); s += `<path d="M${r1(x)} ${r1(yy)} q7 12 0 26 q-7 -14 0 -26z" fill="${i % 2 ? c : '#2f6b2f'}"/>`; if (i % 3 === 0) s += marigold(x, yy + 3, 5); } return s; };

  // ---------- scenes for events and ceremonies ----------
  function mandapScene(seed, pal) {
    const bg = uid(), g = uid(), dome = uid();
    const [top, bot, gold] = pal;
    let hang = ''; for (let i = 0; i < 6; i++) hang += strand(140 + i * 24, 98, 3 + (i % 3 === 1 ? 1 : 0), 10, 3.6);
    return svg(`<rect width="400" height="250" fill="url(#${bg})"/>${mandala(330, 60, 70, '#ffd36b', .14)}${mandala(60, 200, 60, '#ffd36b', .1)}${sparkles(seed, '#ffe9b0', 18, [0, 0, 400, 120])}
      ${lights('0 30', '200 80', '400 30', 22)}
      <rect y="206" width="400" height="44" fill="#000" opacity=".22"/>
      <rect x="104" y="192" width="192" height="14" rx="3" fill="${gold}"/><rect x="96" y="204" width="208" height="8" rx="2" fill="#7c2d12" opacity=".6"/>
      <rect x="160" y="104" width="7" height="88" fill="${gold}" opacity=".55"/><rect x="233" y="104" width="7" height="88" fill="${gold}" opacity=".55"/>
      <path d="M118 104 Q200 132 282 104" fill="#fff7e6" opacity=".18"/>
      <rect x="116" y="100" width="10" height="92" rx="2" fill="${gold}"/><rect x="274" y="100" width="10" height="92" rx="2" fill="${gold}"/>
      <path d="M108 104 Q200 22 292 104 Z" fill="url(#${dome})"/><path d="M108 104 L292 104" stroke="#7c2d12" stroke-width="3"/>
      <circle cx="200" cy="52" r="5" fill="#fff3c4"/><path d="M200 34 l4 14 h-8z" fill="${gold}"/>
      ${hang}${swag('116 106', '200 146', '284 106', 18, 4)}
      ${diya(54, 226, 1, g)}${diya(96, 230, .8, g)}${diya(304, 230, .8, g)}${diya(346, 226, 1, g)}
      ${[60, 340].map(x => `<g>${marigold(x, 170, 9)}${marigold(x - 12, 182, 7)}${marigold(x + 12, 182, 7)}</g>`).join('')}`,
      lin(bg, top, bot) + glow(g) + lin(dome, '#fbbf24', gold));
  }
  function haldiScene(seed) {
    const bg = uid(), b = uid();
    let flowers = ''; [[40, 190, 14], [80, 215, 10], [330, 200, 15], [365, 170, 9], [290, 225, 11], [20, 150, 8], [380, 230, 12]].forEach(([x, y, r]) => { flowers += marigold(x, y, r, '#fde047', '#f59e0b'); });
    return svg(`<rect width="400" height="250" fill="url(#${bg})"/>${mandala(200, 140, 120, '#fff', .2)}${leaves(8, 14)}
      <ellipse cx="200" cy="214" rx="90" ry="14" fill="#7c2d12" opacity=".18"/>
      <path d="M120 170 Q200 232 280 170 Z" fill="url(#${b})"/><ellipse cx="200" cy="170" rx="80" ry="14" fill="#a16207"/><ellipse cx="200" cy="168" rx="70" ry="10" fill="#facc15"/>
      <path d="M150 168 q50 -30 100 0" fill="#fbbf24"/>${marigold(170, 160, 8, '#fde047', '#f97316')}${marigold(232, 162, 7, '#fde047', '#f97316')}${marigold(200, 152, 9)}
      ${flowers}${sparkles(seed, '#fff', 10, [0, 40, 400, 120])}`,
      lin(bg, '#ffe27a', '#f6a821') + lin(b, '#d4a017', '#8a5a0a'));
  }
  function mehendiScene(seed) {
    const bg = uid();
    let pais = ''; [[70, 70, 1], [330, 190, -1], [320, 60, .8]].forEach(([x, y, s]) => { pais += `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="#c7f9e2" stroke-opacity=".5" stroke-width="1.5"><path d="M0 30 C-30 10 -20 -30 10 -30 C30 -30 34 -6 20 6 C10 14 0 6 6 -4"/><path d="M-4 24 C-22 8 -14 -20 8 -22"/>${[0, 1, 2, 3, 4].map(i => `<circle cx="${-14 + i * 6}" cy="${36 + (i % 2) * 3}" r="1.6" fill="#c7f9e2"/>`).join('')}</g>`; });
    return svg(`<rect width="400" height="250" fill="url(#${bg})"/>${mandala(200, 125, 110, '#c7f9e2', .35)}${mandala(200, 125, 46, '#fde68a', .55)}${pais}
      <circle cx="200" cy="125" r="10" fill="#fde68a" opacity=".8"/>${sparkles(seed, '#fde68a', 16)}
      ${[30, 370].map(x => strand(x, 0, 6, 11, 4.5)).join('')}`,
      lin(bg, '#0f766e', '#064e3b', 1, 1));
  }
  function sangeethScene(seed) {
    const bg = uid(), beam = uid(), d = uid();
    return svg(`<rect width="400" height="250" fill="url(#${bg})"/>
      ${[[70, -20, 40], [200, -20, 0], [330, -20, -40]].map(([x, y, t], i) => `<path d="M${x} ${y} L${x - 60 + t} 250 L${x + 60 + t} 250Z" fill="url(#${beam})" opacity="${.35 + i * .05}"/>`).join('')}
      ${lights('0 20', '120 70', '240 20', 14, '#f9a8d4')}${lights('160 26', '280 76', '400 26', 14, '#fde68a')}
      ${sparkles(seed, '#fff', 16, [0, 0, 400, 150])}
      <rect y="210" width="400" height="40" fill="#000" opacity=".3"/>
      <g transform="translate(200 182)"><ellipse rx="56" ry="16" cx="0" cy="-26" fill="#fbbf24"/><rect x="-56" y="-26" width="112" height="44" fill="url(#${d})"/><ellipse rx="56" ry="16" cx="0" cy="18" fill="#9a3412"/><ellipse rx="56" ry="16" cx="0" cy="-26" fill="#fde68a"/><ellipse rx="46" ry="11" cx="0" cy="-26" fill="#fff7e6"/>${[-40, -20, 0, 20, 40].map(x => `<path d="M${x} -14 L${x + 10} 12" stroke="#fde68a" stroke-width="2"/>`).join('')}</g>
      ${[[90, 110], [118, 86], [300, 100], [326, 72]].map(([x, y], i) => `<g fill="#fde68a" opacity=".9"><circle cx="${x}" cy="${y}" r="6"/><rect x="${x + 4}" y="${y - 28}" width="2.6" height="28"/>${i % 2 ? `<path d="M${x + 6} ${y - 28} q12 4 12 14" stroke="#fde68a" stroke-width="2.6" fill="none"/>` : ''}</g>`).join('')}`,
      lin(bg, '#3b0764', '#831843') + lin(beam, '#fef3c7', 'transparent') + lin(d, '#c2410c', '#7c2d12', 1, 0));
  }
  function receptionScene(seed) {
    const bg = uid(), g = uid();
    let ch = '<g transform="translate(200 0)">'; ch += '<line x1="0" y1="0" x2="0" y2="40" stroke="#fde68a"/>';
    [[60, 52], [40, 64], [22, 74]].forEach(([w, y], j) => { ch += `<path d="M${-w} ${y} Q0 ${y + 22} ${w} ${y}" fill="none" stroke="#fde68a" stroke-width="1.6"/>`; for (let i = -w; i <= w; i += 10) { const yy = y + 22 * (1 - (i / w) ** 2) * .5 + 6; ch += `<path d="M${i} ${r1(yy)} l3 6 l-3 6 l-3 -6z" fill="#fff" opacity="${.6 + j * .1}"/>`; } });
    ch += '<circle cy="96" r="6" fill="#fde68a"/></g>';
    return svg(`<rect width="400" height="250" fill="url(#${bg})"/>${mandala(200, 250, 170, '#fde68a', .14)}${sparkles(seed, '#fde68a', 20)}${ch}
      <path d="M90 250 V150 Q200 70 310 150 V250" fill="none" stroke="#fde68a" stroke-width="5"/><path d="M104 250 V156 Q200 90 296 156 V250" fill="#fff" opacity=".06"/>
      ${[[96, 150], [304, 150], [120, 118], [280, 118], [160, 96], [240, 96]].map(([x, y], i) => `<g>${marigold(x, y, 8, '#fbcfe8', '#ec4899')}${i < 2 ? marigold(x, y + 14, 7, '#fff', '#f9a8d4') : ''}</g>`).join('')}
      <rect x="150" y="196" width="100" height="26" rx="8" fill="#9f1239"/><rect x="156" y="186" width="88" height="16" rx="6" fill="#be123c"/>
      <circle cx="200" cy="230" r="70" fill="url(#${g})" opacity=".5"/>`,
      lin(bg, '#134e4a', '#042f2e') + glow(g));
  }
  function ringsScene(seed, pal = ['#ffe4ec', '#f9a8c4']) {
    const bg = uid(), ring = uid();
    return svg(`<rect width="400" height="250" fill="url(#${bg})"/>${mandala(200, 125, 120, '#be185d', .12)}${sparkles(seed, '#fff', 22)}
      <circle cx="176" cy="140" r="44" fill="none" stroke="url(#${ring})" stroke-width="11"/><circle cx="228" cy="140" r="44" fill="none" stroke="url(#${ring})" stroke-width="11"/>
      <path d="M176 96 l-12 -14 l12 -14 l12 14z" fill="#e0f2fe" stroke="#fff" stroke-width="1.5"/><path d="M164 82 h24 M176 68 v28" stroke="#bae6fd" stroke-width="1"/>
      ${[[70, 60], [330, 70], [80, 200], [330, 200]].map(([x, y]) => marigold(x, y, 10, '#fecdd3', '#e11d48')).join('')}`,
      lin(bg, pal[0], pal[1]) + lin(ring, '#fde68a', '#b45309', 1, 1));
  }
  function birthdayScene(seed) {
    const bg = uid(), c = uid();
    const ball = [['#e11d48', 70, 70], ['#f59e0b', 110, 50], ['#0ea5e9', 300, 56], ['#22c55e', 336, 82], ['#a855f7', 270, 92]];
    return svg(`<rect width="400" height="250" fill="url(#${bg})"/>${sparkles(seed, '#fff', 18)}
      <path d="M0 18 Q200 70 400 18" fill="none" stroke="#7c2d12" stroke-width="1.2"/>${[...Array(11)].map((_, i) => { const [x, y] = q((i + .5) / 11, [0, 18], [200, 70], [400, 18]); return `<path d="M${r1(x - 10)} ${r1(y - 2)} L${r1(x + 10)} ${r1(y - 2)} L${r1(x)} ${r1(y + 18)}Z" fill="${['#e11d48', '#f59e0b', '#0ea5e9', '#22c55e', '#a855f7'][i % 5]}"/>`; }).join('')}
      ${ball.map(([col, x, y]) => `<g><path d="M${x} ${y + 30} q-6 30 4 60" stroke="#fff" stroke-opacity=".7" fill="none"/><ellipse cx="${x}" cy="${y}" rx="22" ry="27" fill="${col}"/><ellipse cx="${x - 8}" cy="${y - 10}" rx="5" ry="8" fill="#fff" opacity=".35"/><path d="M${x - 4} ${y + 27} h8 l-4 6z" fill="${col}"/></g>`).join('')}
      <rect x="140" y="160" width="120" height="60" rx="8" fill="url(#${c})"/><path d="M140 176 q15 12 30 0 t30 0 t30 0 t30 0" fill="#fff" opacity=".9"/><rect x="128" y="218" width="144" height="8" rx="4" fill="#7c2d12" opacity=".5"/>
      ${[170, 200, 230].map(x => `<rect x="${x - 3}" y="134" width="6" height="26" rx="2" fill="#fde68a"/><path d="M${x} 122 q-6 7 0 12 q6 -5 0 -12z" fill="#f97316"/>`).join('')}`,
      lin(bg, '#fff1e6', '#ffd0b5') + lin(c, '#f472b6', '#be185d'));
  }
  function heartsScene(seed) {
    const bg = uid();
    const heart = (x, y, s, c) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 12 C-22 -4 -14 -26 0 -14 C14 -26 22 -4 0 12z" fill="${c}"/>`;
    return svg(`<rect width="400" height="250" fill="url(#${bg})"/>${mandala(200, 125, 120, '#fff', .2)}${sparkles(seed, '#fff', 18)}${heart(180, 130, 3.2, '#be123c')}${heart(226, 140, 2.6, '#f43f5e')}
      ${[[60, 200], [100, 220], [320, 210], [350, 180], [40, 160]].map(([x, y], i) => marigold(x, y, 10 - i, '#fecdd3', '#e11d48')).join('')}`, lin(bg, '#fda4af', '#9f1239'));
  }
  function moonScene(seed) {
    const bg = uid();
    return svg(`<rect width="400" height="250" fill="url(#${bg})"/>${sparkles(seed, '#fff', 30, [0, 0, 400, 250])}
      <circle cx="270" cy="90" r="44" fill="#fef3c7"/><circle cx="290" cy="78" r="40" fill="#5eead4"/>
      ${[[90, 190, 1.2], [300, 205, 1], [180, 214, 1.4]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff"><circle r="18"/><circle cx="20" cy="4" r="14"/><circle cx="-20" cy="5" r="13"/><rect x="-33" y="4" width="66" height="14" rx="7"/></g>`).join('')}
      ${[[120, 70], [160, 40], [60, 100]].map(([x, y]) => star(x, y, 8, '#fef3c7')).join('')}`, lin(bg, '#99f6e4', '#0f766e'));
  }
  function houseScene(seed) {
    const bg = uid(), g = uid();
    return svg(`<rect width="400" height="250" fill="url(#${bg})"/>${mandala(200, 120, 130, '#fff', .18)}${sparkles(seed, '#fff', 12)}
      <path d="M120 120 L200 60 L280 120 Z" fill="#9a3412"/><rect x="132" y="118" width="136" height="96" fill="#fff7ed"/><rect x="182" y="150" width="36" height="64" rx="18" fill="#c2410c"/>
      <rect x="146" y="136" width="26" height="22" rx="3" fill="#fed7aa"/><rect x="228" y="136" width="26" height="22" rx="3" fill="#fed7aa"/>
      ${swag('132 122', '200 146', '268 122', 14, 4)}${[...Array(7)].map((_, i) => `<path d="M${146 + i * 18} 124 q6 10 0 20 q-6 -10 0 -20z" fill="#3f7d3a"/>`).join('')}
      <rect y="214" width="400" height="36" fill="#7c2d12" opacity=".25"/>${diya(100, 232, 1, g)}${diya(300, 232, 1, g)}${diya(150, 236, .7, g)}${diya(250, 236, .7, g)}`,
      lin(bg, '#fed7aa', '#fb923c') + glow(g));
  }
  function stageScene(seed) {
    const bg = uid(), beam = uid();
    return svg(`<rect width="400" height="250" fill="url(#${bg})"/>
      ${[60, 160, 240, 340].map((x, i) => `<path d="M${x} 0 L${x - 40 + i * 10} 200 L${x + 40 + i * 10} 200Z" fill="url(#${beam})" opacity=".3"/>`).join('')}
      <rect x="90" y="54" width="220" height="110" rx="6" fill="#0f172a" stroke="#fde68a" stroke-width="3"/><path d="M110 140 l40 -40 l30 26 l40 -50 l60 64" fill="none" stroke="#5eead4" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <rect y="196" width="400" height="54" fill="#1e1b4b"/><rect x="176" y="168" width="48" height="40" rx="4" fill="#be185d"/>${sparkles(seed, '#fde68a', 14, [0, 0, 400, 50])}`,
      lin(bg, '#312e81', '#1e1b4b') + lin(beam, '#fef3c7', 'transparent'));
  }
  function lanternScene(seed) {
    const bg = uid(), g = uid();
    const lan = (x, len, s, c) => `<g transform="translate(${x} 0)"><line x1="0" y1="0" x2="0" y2="${len}" stroke="#fde68a"/><g transform="translate(0 ${len}) scale(${s})"><circle cy="30" r="40" fill="url(#${g})"/><path d="M-16 6 h32 l8 24 l-8 24 h-32 l-8 -24z" fill="${c}"/><path d="M-16 6 h32 M-24 30 h48 M-16 54 h32" stroke="#fde68a" stroke-width="2"/><path d="M0 54 v14" stroke="#fde68a" stroke-width="2"/><circle cy="70" r="3" fill="#fde68a"/></g></g>`;
    return svg(`<rect width="400" height="250" fill="url(#${bg})"/>${sparkles(seed, '#fde68a', 22, [0, 0, 400, 250])}${lan(80, 40, 1, '#e11d48')}${lan(170, 90, 1.2, '#f59e0b')}${lan(260, 30, .9, '#0d9488')}${lan(340, 80, 1.1, '#9333ea')}`,
      lin(bg, '#4c0519', '#1c1917') + glow(g));
  }

  // Which scene suits an event type or a ceremony name.
  function scene(kind, seedText) {
    const s = hash(seedText || kind), k = String(kind || '').toLowerCase();
    if (/haldi|pasupu|mangala/.test(k)) return haldiScene(s);
    if (/mehe?n?d|henna/.test(k)) return mehendiScene(s);
    if (/sang|dj|dance|music|cocktail/.test(k)) return sangeethScene(s);
    if (/recep|party|dinner/.test(k) && !/birthday/.test(k)) return receptionScene(s);
    if (/engage|ring|roka|nischit/.test(k)) return ringsScene(s);
    if (/birthday|cake/.test(k)) return birthdayScene(s);
    if (/anniv/.test(k)) return heartsScene(s);
    if (/baby|naming|shower|cradle/.test(k)) return moonScene(s);
    if (/house|griha|puja|lunch/.test(k)) return houseScene(s);
    if (/corporate|offsite|conference|main event/.test(k)) return stageScene(s);
    if (/wedding|muhurt|vivah|shaadi|kalyan|pelli|mandap|pre-wedding/.test(k)) return mandapScene(s, pick([['#3b0a2a', '#9d174d', '#e0a43a'], ['#2e1065', '#be185d', '#e8b04a'], ['#450a0a', '#b91c1c', '#eab308']], s));
    return lanternScene(s);
  }

  // ---------- covers for each vendor service ----------
  function cat(id, seedText) {
    const s = hash(seedText || id);
    const bg = uid(), g = uid(), x = uid();
    if (id === 'photography') {
      const [a, b] = pick([['#2e1065', '#831843'], ['#1f2937', '#7c2d12'], ['#134e4a', '#3b0764']], s);
      let bok = ''; let h = Math.abs(s) || 3; for (let i = 0; i < 16; i++) { h = (h * 9301 + 49297) % 233280; const cx = (h / 233280) * 400; h = (h * 9301 + 49297) % 233280; const cy = (h / 233280) * 250; bok += `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${8 + (i % 4) * 6}" fill="${pick(['#fde68a', '#f9a8d4', '#fdba74'], i)}" opacity=".18"/>`; }
      return svg(`<rect width="400" height="250" fill="url(#${bg})"/>${bok}<g transform="translate(200 132)"><rect x="-80" y="-48" width="160" height="100" rx="14" fill="#111827"/><rect x="-80" y="-48" width="160" height="22" rx="10" fill="#1f2937"/><path d="M-36 -48 l10 -16 h52 l10 16z" fill="#111827"/><circle r="38" fill="#1f2937"/><circle r="30" fill="url(#${x})"/><circle r="14" fill="#0b0f19"/><circle cx="-8" cy="-9" r="5" fill="#fff" opacity=".6"/><rect x="48" y="-40" width="20" height="10" rx="3" fill="#fde68a"/></g>`, lin(bg, a, b, 1, 1) + lin(x, '#60a5fa', '#312e81', 1, 1));
    }
    if (id === 'catering') {
      const bowls = [['#f59e0b', 0, -56], ['#16a34a', 48, -30], ['#dc2626', 50, 26], ['#fde68a', 0, 56], ['#a16207', -50, 26], ['#ea580c', -48, -30]];
      return svg(`<rect width="400" height="250" fill="url(#${bg})"/>${mandala(200, 125, 150, '#fff', .12)}<g transform="translate(200 125)"><ellipse rx="112" ry="104" fill="#000" opacity=".2" cy="6"/><circle r="104" fill="#e5e7eb"/><circle r="96" fill="#cbd5e1"/><circle r="92" fill="#f1f5f9"/>
        <ellipse rx="26" ry="20" fill="#fff" cy="-2"/>${bowls.map(([c, bx, by]) => `<g transform="translate(${bx} ${by})"><circle r="21" fill="#94a3b8"/><circle r="17" fill="${c}"/><circle r="5" cx="-5" cy="-5" fill="#fff" opacity=".25"/></g>`).join('')}</g>
        <path d="M0 210 q60 -30 120 0 t120 0" fill="#3f7d3a" opacity=".5"/>`, lin(bg, pick(['#166534', '#7c2d12', '#9f1239'], s), pick(['#052e16', '#431407', '#4c0519'], s), 1, 1));
    }
    if (id === 'decor') {
      let st = ''; for (let i = 0; i < 13; i++) st += strand(20 + i * 30, 0, 5 + ((i * 7 + s) % 5 + 5) % 5, 13, 6);
      return svg(`<rect width="400" height="250" fill="url(#${bg})"/>${mandala(200, 250, 160, '#fde68a', .25)}${st}${swag('0 10', '200 60', '400 10', 24, 6)}`, lin(bg, pick(['#fdf2f8', '#fff7ed', '#ecfeff'], s), pick(['#f9a8d4', '#fdba74', '#99f6e4'], s)));
    }
    if (id === 'venue') {
      return svg(`<rect width="400" height="250" fill="url(#${bg})"/>${sparkles(s, '#fff', 14, [0, 0, 400, 80])}<rect y="170" width="400" height="80" fill="#3f7d3a"/><rect y="170" width="400" height="10" fill="#2f6b2f"/>
        <path d="M70 180 L200 70 L330 180Z" fill="#fff7ed"/><path d="M70 180 Q135 150 200 70 Q265 150 330 180" fill="#fde68a" opacity=".5"/>${lights('70 180', '200 120', '330 180', 16)}
        ${[100, 160, 240, 300].map(x => `<path d="M${x} 210 v-24 a14 14 0 0 1 28 0 v24" fill="none" stroke="#fff" stroke-width="3"/>${marigold(x + 14, 172, 5)}`).join('')}`, lin(bg, pick(['#fb923c', '#c084fc', '#38bdf8'], s), pick(['#9d174d', '#4c1d95', '#0c4a6e'], s)));
    }
    if (id === 'makeup') {
      return svg(`<rect width="400" height="250" fill="url(#${bg})"/>${mandala(120, 125, 110, '#fff', .25)}<ellipse cx="140" cy="118" rx="62" ry="80" fill="#fde68a"/><ellipse cx="140" cy="118" rx="52" ry="70" fill="#e0f2fe"/><path d="M110 70 q30 -20 60 10" stroke="#fff" stroke-width="6" opacity=".7" fill="none"/>
        <g transform="translate(270 150) rotate(-20)"><rect x="-14" y="-10" width="28" height="60" rx="4" fill="#111827"/><rect x="-11" y="-34" width="22" height="26" rx="3" fill="#fde68a"/><path d="M-9 -34 q9 -26 18 -10 v10z" fill="#be123c"/></g>
        ${[0, 1, 2, 3].map(i => `<circle cx="320" cy="${90 + i * 9}" r="26" fill="none" stroke="${i % 2 ? '#e11d48' : '#fbbf24'}" stroke-width="5"/>`).join('')}`, lin(bg, '#fbcfe8', '#be185d', 1, 1));
    }
    if (id === 'music') return sangeethScene(s);
    if (id === 'invites') {
      return svg(`<rect width="400" height="250" fill="url(#${bg})"/>${mandala(330, 40, 90, '#fde68a', .25)}<g transform="translate(200 132) rotate(-6)"><rect x="-120" y="-70" width="240" height="150" rx="6" fill="#fff7ed"/><path d="M-120 -70 L0 20 L120 -70" fill="#fde68a"/><path d="M-120 80 L-20 0 M120 80 L20 0" stroke="#e7d3b0" stroke-width="2"/><circle cy="20" r="18" fill="#be123c"/><path d="M-7 20 l7 -9 l7 9 l-7 9z" fill="#fde68a"/></g>
        <g transform="translate(110 58) rotate(-14)"><rect x="-44" y="-30" width="88" height="62" rx="4" fill="#fff"/>${mandala(0, 0, 22, '#be123c', .6)}</g>`, lin(bg, pick(['#0f766e', '#7c2d12', '#581c87'], s), pick(['#042f2e', '#431407', '#2e1065'], s), 1, 1));
    }
    return lanternScene(s);
  }

  // Logo mark: a diya flame inside a rounded tile.
  const logo = (size = 32) => { const a = uid(); return `<svg class="logo-mark" width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="${a}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e11d74"/><stop offset="1" stop-color="#9d1048"/></linearGradient></defs><rect width="32" height="32" rx="9" fill="url(#${a})"/><path d="M7.5 19.5c3 4.6 14 4.6 17 0-1.2-1-3-1.4-8.5-1.4s-7.3.4-8.5 1.4z" fill="#fbbf24"/><path d="M16 17c-3-2.6-2.6-6.4 0-10 2.6 3.6 3 7.4 0 10z" fill="#fff"/><path d="M16 15.6c-1.3-1.3-1.1-3 0-4.6 1.1 1.6 1.3 3.3 0 4.6z" fill="#fbbf24"/></svg>`; };
  // Soft decorative mandala for empty states and backdrops.
  const motif = (c = 'currentColor') => `<svg class="motif" viewBox="-110 -110 220 220" aria-hidden="true">${mandala(0, 0, 100, c, .5)}</svg>`;

  return { scene, cat, logo, motif, hash };
})();
