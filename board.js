// Moving circuit behind the page: two layers of wires, a chip that opens, and a transistor that switches.
(() => {
const $ = id => document.getElementById(id), far = $('far'), near = $('near'), live = $('live'), parts = $('parts'), title = $('name'), head = document.querySelector('h1'), veil = $('veil');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const BG = '#02060d', TAU = Math.PI * 2;
let W, H, L, D, wires = [], pulses = [], mx = 0, my = 0, px = 0, py = 0, apart = 0, born = null, hand = false, R;
const seed = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const DIR = [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);

// ---- wires on a grid; no two wires touch
function route(G, chips, extra) {
  const nx = Math.ceil(W / G) + 1, ny = Math.ceil(L / G) + 1, used = new Uint8Array(nx * ny), out = [];
  const free = (x, y) => x >= 0 && y >= 0 && x < nx && y < ny && !used[y * nx + x];
  const take = (x, y) => { if (x >= 0 && y >= 0 && x < nx && y < ny) used[y * nx + x] = 1; };
  for (const c of chips) for (let y = c.y - 2; y <= c.y + c.n + 1; y++) for (let x = c.x - 2; x <= c.x + c.n + 1; x++) take(x, y);
  const walk = (x, y, d, turns, min, span) => {
    const p = [[x, y]]; let len = 0; take(x, y);
    for (let t = 0; t < turns; t++) {
      const n = d % 2 ? 1 + R() * span * .35 | 0 : min + R() * span | 0; let k = 0;
      while (k < n) {
        const a = x + DIR[d][0], b = y + DIR[d][1];
        if (!free(a, b) || d % 2 && !free(a, y) && !free(x, b)) break;
        x = a; y = b; take(x, y); k++;
      }
      len += k; if (k) p.push([x, y]);
      if (k < n && t) break;
      d = (d + (R() < .5 ? 1 : 7)) % 8;
    }
    if (len > 4) out.push(p.map(q => [q[0] * G, q[1] * G]));
  };
  for (const c of chips) for (let i = 0; i < c.n; i++) {
    walk(c.x + c.n + 2, c.y + i, 0, 5, 3, 16); walk(c.x - 3, c.y + i, 4, 5, 3, 16);
    walk(c.x + i, c.y + c.n + 2, 2, 5, 3, 14); walk(c.x + i, c.y - 3, 6, 5, 3, 14);
  }
  for (let i = 0; i < extra; i++) {
    const x = R() * nx | 0, y = R() * ny | 0, d = 2 * (R() * 4 | 0), m = 1 + R() * 4 | 0;
    for (let k = 0; k < m; k++) { const a = d % 4 ? x + k : x, b = d % 4 ? y : y + k; if (free(a, b)) walk(a, b, d, 5, 4, 20); }
  }
  return out;
}
const path = (g, p) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); };
function drawWires(g, list, tone, lw) {
  g.lineJoin = 'round'; g.lineCap = 'round';
  for (const p of list) {
    const c = tone[R() * tone.length | 0]; g.strokeStyle = c; g.lineWidth = lw; path(g, p); g.stroke();
    for (const q of [p[0], p[p.length - 1]]) { g.beginPath(); g.arc(q[0], q[1], lw > 3 ? lw * 1.35 : lw * 2.1, 0, TAU); g.fillStyle = BG; g.fill(); g.stroke(); }
  }
}
function drawChips(g, chips, G, c, lw) {
  g.strokeStyle = c; g.lineWidth = lw; g.fillStyle = BG;
  for (const h of chips) {
    const x = (h.x - 1) * G, y = (h.y - 1) * G, s = (h.n + 1) * G;
    g.beginPath();
    for (let i = 0; i < h.n; i++) { const q = (h.x + i) * G, r = (h.y + i) * G; g.moveTo(q, y); g.lineTo(q, y - 2 * G); g.moveTo(q, y + s); g.lineTo(q, y + s + G * 2); g.moveTo(x, r); g.lineTo(x - 2 * G, r); g.moveTo(x + s, r); g.lineTo(x + s + 2 * G, r); }
    g.stroke(); g.beginPath(); g.rect(x, y, s, s); g.fill(); g.stroke();
    g.beginPath(); g.rect(x + G * .6, y + G * .6, s - G * 1.2, s - G * 1.2); g.globalAlpha = .4; g.stroke(); g.globalAlpha = 1;
    g.beginPath(); g.arc(x + G * 1.4, y + G * 1.4, G * .25, 0, TAU); g.stroke();
  }
}
function size(c, w, h, k) { c.width = Math.round(w * k); c.height = Math.round(h * k); c.style.width = w + 'px'; c.style.height = h + 'px'; const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); return g; }

function build() {
  W = innerWidth; H = innerHeight; L = Math.round(H * 1.45); D = Math.min(devicePixelRatio || 1, 2); R = seed(26);
  const at = (G, fx, fy, n) => ({ x: Math.round(W * fx / G), y: Math.round(H * fy / G), n });
  const small = W < 1101;
  let g = size(far, W, L, .75);
  const F = 22, fc = [at(F, .34, .12, 5), at(F, .62, .78, 5), at(F, .1, 1.1, 5)];
  g.globalAlpha = .7; drawWires(g, route(F, fc, W * L / 14000), ['#0a2c47', '#0b3350', '#0d2740', '#123b52'], 4.5); drawChips(g, fc, F, '#0e3b5c', 3);
  g = size(near, W, L, D);
  const N = small ? 11 : 13, nc = small ? [at(N, .1, .84, 5), at(N, .6, 1.12, 6)] : [at(N, .29, .78, 7), at(N, .67, .1, 6), at(N, .05, .08, 5), at(N, .89, .86, 6), at(N, .47, 1.15, 7)];
  wires = route(N, nc, W * L / 5200);
  drawWires(g, wires, ['#17608f', '#14527c', '#1f7dad', '#124468', '#124468', '#5b8296'], 1.4); drawChips(g, nc, N, '#2a86b5', 1.4);
  light(g, small ? [[.27, .3, .5], [.73, .27, .5]] : [[.145, .52, .36], [.86, .5, .36]]);
  wires = wires.map(p => { const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { p, s, n: s[s.length - 1] }; }).filter(w => w.n > 110);
  pulses = Array.from({ length: Math.min(26, Math.round(W * L / 70000)) }, () => ({ w: wires[R() * wires.length | 0], t0: R() * 9, v: 90 + R() * 80, gap: 2 + R() * 5 }));
  size(live, W, H, D); size(parts, W, H, D); size(title, W, H, D);
}

// brightest around the two pieces, falling away to near black, as if lit from there
function light(g, spots) {
  const m = document.createElement('canvas'); m.width = Math.ceil(W / 4); m.height = Math.ceil(L / 4); const c = m.getContext('2d'); c.scale(.25, .25);
  c.fillStyle = 'rgba(0,0,0,.26)'; c.fillRect(0, 0, W, L);
  for (const [x, y, r] of spots) { const q = Math.max(W * r, H * .55), a = c.createRadialGradient(W * x, H * y, 0, W * x, H * y, q); a.addColorStop(0, 'rgba(0,0,0,1)'); a.addColorStop(.45, 'rgba(0,0,0,.72)'); a.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = a; c.fillRect(0, 0, W, L); }
  g.save(); g.globalCompositeOperation = 'destination-in'; g.drawImage(m, 0, 0, W, L); g.restore();
}
// a calm dark patch with a faint blue glow, so the piece stands clear of the wires
function calm(g, x, y, r) {
  let a = g.createRadialGradient(x, y, 0, x, y, r); a.addColorStop(0, 'rgba(4,20,34,.95)'); a.addColorStop(.6, 'rgba(2,10,19,.86)'); a.addColorStop(1, 'rgba(2,6,13,0)'); g.fillStyle = a; g.fillRect(x - r, y - r, r * 2, r * 2);
}
// ---- pieces drawn in space: turn about the upright axis, then look from above
function view(cx, cy, s, a, pitch) {
  const ca = Math.cos(a), sa = Math.sin(a), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const P = (x, y, z) => [cx + s * (x * ca - z * sa), cy + s * (-y * cp + (x * sa + z * ca) * sp)];
  return { P, ca, sa, s };
}
function poly(g, V, pts, fill, stroke, open) {
  g.beginPath(); pts.forEach((q, i) => { const r = V.P(...q); i ? g.lineTo(r[0], r[1]) : g.moveTo(r[0], r[1]); });
  if (!open) g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.stroke(); }
}
function box(g, V, [x0, x1, y0, y1, z0, z1], fill, stroke) {
  const side = (n, q) => { if (n > 0) poly(g, V, q, fill, stroke); };
  side(-V.ca, [[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]]);
  side(V.sa, [[x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0]]);
  side(-V.sa, [[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]]);
  side(V.ca, [[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]]);
  poly(g, V, [[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]], fill, stroke);
}
const LINE = 'rgba(62,160,208,.85)', DIM = 'rgba(40,116,160,.7)', PALE = 'rgba(196,230,246,.9)', BODY = 'rgba(3,12,22,.86)';

function chip(g, cx, cy, s, t, open) {
  const V = view(cx, cy, s, .62 + Math.sin(t * .23) * .34 + px * .12, .66 + py * .07);
  const n = 9, die = open * .42;
  g.lineWidth = 1.2; g.lineJoin = 'round';
  const pins = k => { for (let i = 0; i < n; i++) { const q = (i - (n - 1) / 2) * .205, m = [[1,.12],[1.14,.12],[1.22,-.1],[1.42,-.1]].map(([r, y]) => k == 0 ? [r, y, q] : k == 1 ? [q, y, r] : k == 2 ? [-r, y, q] : [q, y, -r]); g.lineWidth = Math.max(1.6, s * .045); poly(g, V, m, null, 'rgba(34,104,146,.95)', 1); } g.lineWidth = 1.2; };
  const front = [V.sa, V.ca, -V.sa, -V.ca];
  for (let k = 0; k < 4; k++) if (front[k] <= 0) pins(k);
  box(g, V, [-1, 1, 0, .14, -1, 1], BODY, DIM);
  poly(g, V, [[-.62,.14,-.62],[.62,.14,-.62],[.62,.14,.62],[-.62,.14,.62]], null, 'rgba(40,116,160,.5)');
  if (open > .02) { g.setLineDash([2, 4]); g.globalAlpha = open * .7; for (const [a, b] of [[.4,.4],[-.4,.4],[.4,-.4],[-.4,-.4]]) poly(g, V, [[a,.14,b],[a,.14+die,b]], null, LINE, 1); g.globalAlpha = 1; g.setLineDash([]); }
  box(g, V, [-.4, .4, .14 + die, .22 + die, -.4, .4], '#06243a', LINE);
  for (let i = -2; i <= 2; i++) { poly(g, V, [[i*.13,.22+die,-.33],[i*.13,.22+die,.33]], null, 'rgba(62,160,208,.4)', 1); poly(g, V, [[-.33,.22+die,i*.13],[.33,.22+die,i*.13]], null, 'rgba(62,160,208,.4)', 1); }
  if (open > .02) for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) {   // bond wires, with a little light running out along them
    const q = (i - 4) * .205, u = (i - 4) * .085, f = (r, y, w) => k == 0 ? [r, y, w] : k == 1 ? [w, y, r] : k == 2 ? [-r, y, w] : [w, y, -r];
    const at = m => f(.37 + m * .5, .22 + die * (1 - m) + Math.sin(m * Math.PI) * .13 - m * .08, u + (q - u) * m), pts = []; for (let m = 0; m <= 1.001; m += .125) pts.push(at(m));
    g.globalAlpha = open; g.lineWidth = .9; poly(g, V, pts, null, 'rgba(150,205,228,.6)', 1);
    const m = (t * .45 + i * .37 + k * .21) % 1.8; if (m < 1) { const r = V.P(...at(m)); g.fillStyle = PALE; g.beginPath(); g.arc(r[0], r[1], 1.6, 0, TAU); g.fill(); }
    g.globalAlpha = 1; g.lineWidth = 1.2;
  }
  for (let k = 0; k < 4; k++) if (front[k] > 0) pins(k);
  const y = .14 + open * 1.75, o = `rgba(3,12,22,${.94 - open * .5})`;
  if (open > .02) { g.setLineDash([3, 5]); g.globalAlpha = open * .6; for (const [a, b] of [[1,1],[-1,1],[1,-1],[-1,-1]]) poly(g, V, [[a,.14,b],[a,y,b]], null, DIM, 1); g.globalAlpha = 1; g.setLineDash([]); }
  box(g, V, [-1, 1, y, y + .2, -1, 1], o, LINE);
  const O = V.P(-1, y + .2, 1), X = V.P(1, y + .2, 1), Z = V.P(-1, y + .2, -1);   // pin 1 mark, flat on the lid
  g.save(); g.transform((X[0]-O[0])/200, (X[1]-O[1])/200, (O[0]-Z[0])/200, (O[1]-Z[1])/200, Z[0], Z[1]);
  g.strokeStyle = LINE; g.lineWidth = 2; g.beginPath(); g.arc(22, 22, 7, 0, TAU); g.stroke();
  g.restore();
  const q = i => V.P(1.42, -.1, (i - 4) * .205), low = V.P(.2, -.1, 1.42), lowL = V.P(-.8, -.1, 1.42);
  return { a: q(0), b: q(4), low, lowL };
}

function fet(g, cx, cy, s, t, open) {
  const V = view(cx, cy, s, -.42 + Math.sin(t * .21 + 1) * .3 + px * .12, .5 + py * .07);
  const on = ease((.3 - open) / .26), ox = open * .34, ga = open * .85, me = open * .5, lit = `rgba(${62 + on * 134 | 0},${150 + on * 80 | 0},${200 + on * 46 | 0},${.75 + on * .2})`;
  g.lineWidth = 1.2; g.lineJoin = 'round';
  box(g, V, [-1.5, 1.5, -.9, 0, -.75, .75], BODY, DIM);
  for (const k of [-1, 1]) {                                 // source and drain regions, seen on the cut face
    const w = [[k*.5,0,.75],[k*.5,-.24,.75],[k*.62,-.36,.75],[k*1.18,-.36,.75],[k*1.3,-.24,.75],[k*1.3,0,.75]];
    if (V.ca > 0) poly(g, V, w, 'rgba(16,72,108,.55)', LINE);
    poly(g, V, [[k*.5,0,.75],[k*1.3,0,.75],[k*1.3,0,-.75],[k*.5,0,-.75]], 'rgba(16,72,108,.4)', LINE);
  }
  if (on > .02) {                                            // the channel forms and carriers cross it
    g.globalAlpha = on; poly(g, V, [[-.5,-.01,.75],[.5,-.01,.75],[.5,-.1,.75],[-.5,-.1,.75]], 'rgba(90,190,235,.45)', null);
    for (let i = 0; i < 11; i++) { const m = (i / 11 + t * .16) % 1, x = -1 + 2 * m, d = -.05 - .13 * Math.pow(Math.abs(x), 3); const r = V.P(x, d, .75); g.fillStyle = PALE; g.globalAlpha = on * Math.min(1, m * 7, (1 - m) * 7); g.beginPath(); g.arc(r[0], r[1], Math.max(1.5, s * .024), 0, TAU); g.fill(); }
    g.globalAlpha = 1;
  }
  const post = k => { box(g, V, [k*.92-.14, k*.92+.14, me, me + .5, -.5, .5], BODY, DIM); };
  if (open > .02) {                                          // guide lines show where each layer sits
    g.setLineDash([3, 5]); g.globalAlpha = open * .7;
    for (const z of [-.75, .75]) for (const x of [-.5, .5]) poly(g, V, [[x, 0, z], [x, ga + .1, z]], null, DIM, 1);
    for (const k of [-1, 1]) for (const z of [-.5, .5]) poly(g, V, [[k*.92, 0, z], [k*.92, me, z]], null, DIM, 1);
    g.globalAlpha = 1; g.setLineDash([]);
  }
  const order = V.sa > 0 ? [-1, 0, 1] : [1, 0, -1];
  for (const k of order) if (k) post(k); else { box(g, V, [-.5, .5, .03 + ox, .1 + ox, -.75, .75], BODY, DIM); box(g, V, [-.5, .5, .1 + ga, .44 + ga, -.75, .75], `rgba(${4 + on * 12 | 0},${16 + on * 52 | 0},${28 + on * 72 | 0},.94)`, lit); }
  const lead = (x, y, h, n, col) => { poly(g, V, [[x, y, 0], [x, h, 0]], null, col, 1); const r = V.P(x, h, 0); g.fillStyle = BG; g.strokeStyle = col; g.beginPath(); g.arc(r[0], r[1], 3.2, 0, TAU); g.fill(); g.stroke(); g.fillStyle = 'rgba(150,195,216,.9)'; g.font = `400 ${Math.max(11, s * .15)}px Archivo,sans-serif`; g.textAlign = 'center'; g.fillText(n, r[0], r[1] - 9); g.textAlign = 'left'; };
  lead(-.92, .5 + me, 1.05 + me, 'S', LINE); lead(0, .44 + ga, 1.4 + ga, 'G', lit); lead(.92, .5 + me, 1.05 + me, 'D', LINE);
  const l = V.P(-1.5, -.45, .75), m = V.P(-1.5, -.45, -.75);
  return { s: V.P(-.92, 1.05 + me, 0), body: l[0] < m[0] ? l : m, low: V.P(-.75, -.9, .75), lowR: V.P(1.1, -.9, .75) };
}

// ---- the name, written as one wire that starts at the chip and ends at the transistor
const GLYPH = { A: [4, '0,6 0,1.5 1.5,0 2.5,0 4,1.5 4,6|0,3.8 4,3.8'], R: [4, '0,6 0,0 2.7,0 4,1.3 4,2.3 2.7,3.6 0,3.6|1.7,3.6 4,5.9'], P: [4, '0,6 0,0 2.7,0 4,1.3 4,2.5 2.7,3.8 0,3.8'], I: [0, '0,0 0,6'], T: [4, '0,0 4,0|2,0 2,6'], G: [4, '4,1.3 2.7,0 1.3,0 0,1.3 0,4.7 1.3,6 2.7,6 4,4.7 4,3.3 2.3,3.3'], W: [5, '0,0 0,4.8 1.2,6 1.3,6 2.5,4.8 3.7,6 3.8,6 5,4.8 5,0'], L: [3.4, '0,0 0,6 3.4,6'] };
const letters = ['ARPIT', 'AGGARWAL'].flatMap((w, row) => { let x = -([...w].reduce((n, c) => n + GLYPH[c][0] + 1.55, -1.55)) / 2; return [...w].flatMap((c, i) => { const x0 = x; x += GLYPH[c][0] + 1.55; return GLYPH[c][1].split('|').map((q, k) => ({ row, at: (row ? 1.2 : .9) + (i + k * .5) * .28, p: q.split(' ').map(v => { const [a, b] = v.split(',').map(Number); return [x0 + a, b + row * 8.9]; }) })); }); });
const span = p => p.slice(1).reduce((n, q, i) => n + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
function part(g, p, a, b) {                                  // draw p between two distances along it; gives back the tip
  let s = 0, on = 0, tip = p[0]; g.beginPath();
  for (let i = 1; i < p.length; i++) { const A = p[i-1], B = p[i], l = Math.hypot(B[0]-A[0], B[1]-A[1]) || 1e-6, f = Math.max(0, (a - s) / l), e = Math.min(1, (b - s) / l); if (e > f) { if (!on) { g.moveTo(A[0] + (B[0]-A[0])*f, A[1] + (B[1]-A[1])*f); on = 1; } tip = [A[0] + (B[0]-A[0])*e, A[1] + (B[1]-A[1])*e]; g.lineTo(...tip); } s += l; }
  g.stroke(); return tip;
}
// joins two points with straight runs and one 45 degree bend; first says how the wire leaves the first point
function join(p, q, first, lane, room = 1e9) {
  const dx = q[0] - p[0], dy = q[1] - p[1];
  if (first == 'side') { const x = lane ?? p[0] + dx * .35, d = Math.min(Math.abs(dy), Math.abs(q[0] - x) * .8, room) * Math.sign(q[0] - x), y = q[1] - Math.sign(dy) * Math.abs(d); return [p, [x, p[1]], [x, y], [x + d, q[1]], q]; }
  const x = lane, d = Math.min(Math.abs(x - p[0]), Math.abs(dy) * .4), y = p[1] + dy * .25; return [p, [p[0], y], [x, y + Math.sign(dy) * d], [x, q[1]], q];
}
function sign(g, t, C, F, small) {
  const r = head.getBoundingClientRect(), u = r.width / 43.25, cx = r.left + r.width / 2, put = q => [cx + q[0] * u, r.top + q[1] * u];
  const ink = letters.map(l => ({ p: l.p.map(put), at: l.at, big: 1 })), one = ink.filter((l, i) => !letters[i].row), two = ink.filter((l, i) => letters[i].row);
  const a = one[0].p[0], b = two[0].p[0], c = one[one.length - 1].p[1], d = two[two.length - 1].p[2], wire = small
    ? [[join(C.low, a, 'down', a[0] - u * 1.6), .2], [join(C.lowL, b, 'down', b[0] - u * 1.4), .5], [join(F.low, c, 'down', c[0] + u * 3).reverse(), 2.6], [join(F.lowR, d, 'down', d[0] + u * 1.4).reverse(), 3.7]]
    : [[join(C.a, a, 'side', C.a[0] + (b[0] - C.a[0]) * .22, Math.max(4, (b[0] - C.a[0]) * .42)), .2], [join(C.b, b, 'side', C.b[0] + (b[0] - C.b[0]) * .62), .5], [join(c, F.s, 'side', F.s[0] - u * 6), 2.6], [join(d, F.body, 'side', d[0] + (F.body[0] - d[0]) * .4), 3.7]];
  const all = [...wire.map(([p, at]) => ({ p, at })), ...ink], go = t - 4.8;
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const w of all) {
    const n = w.n = span(w.p), k = Math.min(1, (t - w.at) / (w.big ? .6 : .8)); if (k <= 0) continue;
    g.strokeStyle = w.big ? '#e8f6fc' : '#2f86b4'; g.lineWidth = w.big ? Math.max(2.6, u * .37) : Math.max(1.4, u * .13);
    const e = part(g, w.p, 0, n * k);
    if (k < 1) for (const [rad, col] of [[u * .95, 'rgba(92,192,234,.25)'], [u * .32, '#fff']]) { g.fillStyle = col; g.beginPath(); g.arc(e[0], e[1], rad, 0, TAU); g.fill(); }
  }
  if (go > 0) for (const w of all) { const h = (go % 4.6 - w.at * .62) * u * 22; if (h > 0 && h - u * 6 < w.n) { g.strokeStyle = 'rgba(82,188,236,.95)'; g.lineWidth = Math.max(1.4, u * .17); part(g, w.p, Math.max(0, h - u * 6), Math.min(w.n, h)); } }
}
function along(w, d) { d = Math.max(0, Math.min(w.n, d)); let i = 1; while (i < w.s.length - 1 && w.s[i] < d) i++; const k = (d - w.s[i-1]) / (w.s[i] - w.s[i-1] || 1), a = w.p[i-1], b = w.p[i]; return [a[0] + (b[0]-a[0]) * k, a[1] + (b[1]-a[1]) * k]; }
function frame(t) {
  px += (mx - px) * .05; py += (my - py) * .05;
  const Y = scrollY, max = Math.max(1, document.documentElement.scrollHeight - H), go = Math.min(1, Y / max), away = Math.min(1, Y / (H * .85));
  const sway = still.matches ? 0 : Math.sin(t * .11) * 8, oy = -go * (L - H) * .9, nx = px * -7 + sway * .5, ny = oy;
  far.style.transform = `translate3d(${px * -3 - sway}px,${oy * .5}px,0) scale(1.03)`; near.style.transform = `translate3d(${nx}px,${ny}px,0)`;
  title.style.opacity = (1 - ease((away - .3) / .3)).toFixed(3); title.style.visibility = away < .62 ? 'visible' : 'hidden';
  parts.style.opacity = (1 - ease((away - .5) / .5)).toFixed(3);
  veil.style.opacity = (.66 * away).toFixed(3);
  const g = live.getContext('2d'); g.clearRect(0, 0, W, H); g.save(); g.translate(nx, ny); g.lineCap = 'round'; g.lineJoin = 'round';
  for (const p of pulses) {
    const w = p.w, tail = 70, life = (w.n + tail) / p.v, c = (t + p.t0) % (life + p.gap); if (c > life) continue;
    const h = c * p.v;
    for (let k = 0; k < 4; k++) {                            // the light fades out behind its head
      const a = h - tail * (1 - k / 4), b = Math.min(w.n, h); if (b <= 0 || a >= w.n) continue;
      const q = [along(w, a)]; w.s.forEach((s, i) => { if (s > a && s < b) q.push(w.p[i]); }); q.push(along(w, b));
      path(g, q); g.strokeStyle = 'rgba(54,169,220,.07)'; g.lineWidth = 8; g.stroke(); g.strokeStyle = `rgba(${90 + k * 40},${185 + k * 18},${235 + k * 5},.3)`; g.lineWidth = 1.6; g.stroke();
    }
    const e = h - w.n; if (e > 0) { const q = w.p[w.p.length - 1]; g.strokeStyle = `rgba(150,215,240,${.8 * (1 - e / tail)})`; g.lineWidth = 1.2; g.beginPath(); g.arc(q[0], q[1], 3 + e * .12, 0, TAU); g.stroke(); }
  }
  g.restore();
    // scrolling down, or moving the pointer down, presses both pieces together; going up opens them
  const want = (1 - ease(Y / (H * (W < 1101 ? .2 : .36)))) * (hand ? 1 - ease((my + .55) / 1.35) : 1); apart = window.TEST || still.matches ? want : apart + (want - apart) * .075;
  if (away < 1) {
    const g = parts.getContext('2d'); g.clearRect(0, 0, W, H); g.save(); g.globalAlpha = 1;
    const small = W < 1101, s = small ? Math.min(W * .115, H * .075) : Math.min(W * .062, H * .115), up = -Y * (small ? 1 : .42), b = Math.sin(t * .5) * 5;
    calm(g, W * (small ? .27 : .145), H * (small ? .27 : .47) + up, s * 2.5); calm(g, W * (small ? .73 : .86), H * (small ? .27 : .5) + up, s * 2.4);
    const C = chip(g, W * (small ? .27 : .145), H * (small ? .3 : .52) + up + b + py * 8, s, t, apart);
    const F = fet(g, W * (small ? .73 : .86), H * (small ? .27 : .5) + up - b + py * 8, s * .95, t, apart);
    g.restore();
    if (born === null) born = window.TEST ? 0 : still.matches ? t - 60 : t;
    const n = title.getContext('2d'); n.clearRect(0, 0, W, H); sign(n, t - born, C, F, small);
  }
}
build(); addEventListener('pointermove', e => { hand = e.pointerType == 'mouse'; mx = e.clientX / W * 2 - 1; my = e.clientY / H * 2 - 1; }, { passive: true });
let lw = W, lh = H, wait; addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(() => { if (innerWidth != lw || Math.abs(innerHeight - lh) > 120) { lw = innerWidth; lh = innerHeight; build(); if (still.matches) frame(7); } }, 150); });
if (window.TEST) window.drawAt = frame;
else if (still.matches) { document.fonts.ready.then(() => frame(7)); addEventListener('scroll', () => frame(7), { passive: true }); }
else requestAnimationFrame(function go(m) { frame(m / 1000 + 3); requestAnimationFrame(go); });
})();

// The bar at the top turns solid once the first screen is left, and marks the part being read.
(() => {
const nav = document.querySelector('nav'), links = [...nav.querySelectorAll('a[href^="#"]:not(.me)')], parts = links.map(a => document.querySelector(a.hash));
const look = () => {
  nav.classList.toggle('down', scrollY > innerHeight * .28);
  let n = -1; parts.forEach((p, i) => { if (p.getBoundingClientRect().top < innerHeight * .45) n = i; });
  if (innerHeight + scrollY > document.documentElement.scrollHeight - 4) n = parts.length - 1;
  links.forEach((a, i) => { a.classList.toggle('on', i == n); i == n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
};
addEventListener('scroll', look, { passive: true }); look();
})();
