// Pixel scenes for each altitude. Everything is drawn with small squares on a
// tiny canvas, then the browser enlarges it without smoothing.
const pixels = (() => {
  const INK = '#101a3c', PINK = '#ff4fa3', DPINK = '#c42a7c', WHITE = '#ffffff';

  // Sky colours from the top to the bottom of each band
  const sky = {
    space:  ['#0a1030', '#121c4c'],
    high:   ['#121c4c', '#1f4488'],
    mid:    ['#1f4488', '#3474b4'],
    low:    ['#a4d9ee', '#dff2f4'],
    ground: ['#dff2f4', '#fdedc4'],
    sea:    ['#f3dfa6', '#f3dfa6']
  };
  const flat = {space:'#0d1538', high:'#1b3a78', mid:'#2b62a4', low:'#e0f2f6', ground:'#f3dfa6', sea:'#f3dfa6'};

  // ---- basic tools ----
  const make = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const box = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  // Filled polygon, one row of pixels at a time so the edges stay stepped
  const poly = (g, p, c) => {
    g.fillStyle = c;
    const ys = p.map(q => q[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const xs = [];
      p.forEach((a, i) => {
        const b = p[(i + 1) % p.length], m = y + .5;
        if ((a[1] <= m) !== (b[1] <= m)) xs.push(a[0] + (m - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
      });
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const l = Math.round(xs[i]), r = Math.round(xs[i + 1]);
        g.fillRect(l, y, Math.max(1, r - l), 1);
      }
    }
  };
  const disc = (g, cx, cy, r, c) => {
    g.fillStyle = c;
    for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r + r * .8 - y * y)); g.fillRect(cx - w, cy + y, 2 * w + 1, 1); }
  };
  const line = (g, a, b, c) => {
    const n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))) || 1;
    for (let i = 0; i <= n; i++) box(g, a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, 1, 1, c);
  };
  const random = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
  const cloud = (g, x, y, w, c, shade) => {
    box(g, x, y, w, 3, c); box(g, x + 2, y - 2, w * .6 | 0, 2, c); box(g, x + (w * .25 | 0), y - 4, w * .3 | 0, 2, c);
    if (shade) box(g, x + 1, y + 2, w - 2, 1, shade);
  };

  // Dithered gradient, using a 4 by 4 pattern
  const D = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const gradient = (g, w, h, a, b) => {
    const A = hex(a), B = hex(b), im = g.createImageData(w, h), n = 4;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const t = Math.min(n, Math.floor(y / h * n + (D[(y % 4) * 4 + x % 4] + .5) / 16)) / n, i = (y * w + x) * 4;
      for (let k = 0; k < 3; k++) im.data[i + k] = A[k] + (B[k] - A[k]) * t;
      im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  };

  // Keeping scenery from sitting behind the text on the home page
  let clear = 0, midRow = 0;
  const free = (x, y) => x > clear || (y !== undefined && Math.abs(y - midRow) > 11);

  // ---- backgrounds ----
  const back = {
    space(g, w, h) { const r = random(7);
      for (let i = 0; i < w * h / 380; i++) { const x = r() * w, y = r() * h, c = r() > .6 ? '#fff' : '#7f8fd0'; if (free(x, y)) box(g, x, y, 1, 1, c); }
      for (let i = 0; i < w / 200; i++) { const x = r() * w | 0, y = 4 + r() * (h - 9) | 0; if (!free(x, y)) continue; box(g, x - 1, y, 3, 1, '#cfd8ff'); box(g, x, y - 1, 1, 3, '#cfd8ff'); } },
    high(g, w, h) { const r = random(21);
      for (let i = 0; i < w / 34; i++) { const x = r() * w, y = r() * h * .6; if (free(x, y)) box(g, x, y, 1, 1, '#8fa6e0'); }
      for (let i = 0; i < w / 160; i++) { const x = r() * w, y = h * .55 + r() * h * .4; if (!free(x)) continue; box(g, x, y, 14 + r() * 16 | 0, 1, '#2f59a0'); box(g, x + 5, y + 2, 12, 1, '#2f59a0'); } },
    mid(g, w, h, page) { const r = random(5);
      for (let i = 0; i < w / 120; i++) { const x = r() * w | 0, y = 8 + r() * (h - 20) | 0, n = 14 + r() * 14 | 0; if (free(x)) cloud(g, x, y, n, '#4684c0'); }
      if (page) return;
      for (let x = 0; x < w;) { const n = 6 + r() * 10 | 0, t = 2 + r() * 5 | 0; box(g, x, h - t, n, t, '#d8effa'); box(g, x + 1, h - t + 1, n - 1, t, '#c0e4f4'); x += n; }
      box(g, 0, h - 1, w, 1, '#a4d9ee'); },
    low(g, w, h, page) { const r = random(12);
      for (let i = 0; i < w / 95; i++) { const x = r() * w | 0, y = 6 + r() * (h - 11) | 0, n = 14 + r() * 18 | 0; if (free(x) && !(page && Math.abs(x + n / 2 - w / 2) < 50)) cloud(g, x, y, n, '#ffffff', '#c5e4ee'); } },
    ground(g, w, h) { const r = random(3), base = h - 5;
      for (let x = 0; x < w; x++) { const t = free(x) ? Math.round(6 + 3 * Math.sin(x / 23) + 2 * Math.sin(x / 9)) : 2; box(g, x, base - t, 1, t, '#cfe3b4'); }
      box(g, 0, base, w, 5, '#5da552'); box(g, 0, base, w, 1, '#86c766');
      for (let x = 2; x < w; x += 14 + r() * 22 | 0) box(g, x, base - 1, 1, 1, '#5da552');
      for (let i = 0; i < w / 60; i++) { const x = r() * w | 0; if (!free(x - 4)) continue; poly(g, [[x, base - 9], [x + 4, base], [x - 4, base]], '#3e8a55'); box(g, x, base - 1, 1, 2, '#7a4b2c'); }
      box(g, 0, h - 1, w, 1, '#d9bc78'); },
    sea(g, w, h, page) { const r = random(9), top = h * .4 | 0;
      for (let i = 0; i < w / 22; i++) box(g, r() * w, r() * top, 1, 1, '#dcc07c');
      box(g, 0, top, w, h, '#a6dce8'); box(g, 0, top + (h - top) * .45, w, h, '#86cbdd'); box(g, 0, top + (h - top) * .78, w, h, '#6cb9d1');
      for (let i = 0; i < w / 20; i++) box(g, r() * w, top + 5 + r() * (h - top - 7), 3 + r() * 5 | 0, 1, '#c8edf2');
      if (page) beach(g, w, top); }
  };

  // Earth seen from above Europe, one letter per pixel, worked out from real coastlines
  // . sea, l land, s desert, i ice
  const globe = [
    '             .......             ',
    '          .lllli..lll..          ',
    '        lllll.......lll..        ',
    '       lllll..iiiii..lllll       ',
    '     llllllii.iiiii..illlll.     ',
    '    llll.....iiiiii.iillllll.    ',
    '    llllll..iiiiii...illlllll    ',
    '   lllll...iii.......lllllllll   ',
    '  slllll..iii........llllllllll  ',
    '  ...ll..........ll.lllllllllll  ',
    ' ...............llllllllllllllll ',
    ' ..............ll.llllllllllllll ',
    ' ...............l.llllllllllllll ',
    '.............l...llllllllllllllll',
    '..............lllllllll.llllllll.',
    '..............llllllllll.llllll..',
    'l...........lll.llll..ll.llllll..',
    'l...........ll....llllllllsllll..',
    'l...........l.ll......llsss...l..',
    'l..........sllll.....ssss.s......',
    ' l........sssssssssssssssss..... ',
    ' l.......sssssssssssss.ssss..... ',
    ' l.......ssssssssssssss.ss...... ',
    '  l......sssssssssssssssl......  ',
    '  ll.....lllssssssssslllll.....  ',
    '   l......lllllllllllllll.....   ',
    '    ..........lllllllllll....    ',
    '    ............llllllll.....    ',
    '     ...........llllllll....     ',
    '       ..........lllllll..       ',
    '        ........llllll...        ',
    '          .......llll..          ',
    '             .......             '
  ];
  const tint = {'.': ['#3f93d6', '#1f4f9c'], l: ['#6cc261', '#2f7a57'], s: ['#ecd189', '#a88a58'], i: ['#ffffff', '#9db4d8']};

  // ---- drawings, all centred on 0,0. f is the animation frame ----
  const art = {
    // One orbit takes 14 seconds and starts in front of the Earth, on the sunny side. Angle 0 is on the right, then it crosses in front, then goes behind
    space(g, f, t) {
      const TAU = Math.PI * 2, turn = (t / 93 * TAU + 2.5) % TAU, near = Math.sin(turn) > 0;
      const at = a => [Math.round(Math.cos(a) * 25), Math.round(Math.sin(a) * 7 - Math.cos(a) * 6)];
      const dark = (x, y) => (x + 6) ** 2 + (y + 6) ** 2 > 330;
      // the trail, brightest next to the satellite
      const trail = front => { let seen = ''; for (let i = 60; i > 3; i--) { const a = turn - i * .03, p = at(a);
        if ((Math.sin(a) > 0) !== front || seen === '' + p) continue;
        seen = '' + p; g.globalAlpha = [1, .75, .5, .28, .14][Math.floor(i / 12.2)]; box(g, ...p, 1, 1, PINK); } g.globalAlpha = 1; };
      // It grows by one pixel at a time as it comes towards us, and shrinks the same way
      const satellite = () => {
        const [x, y] = at(turn), z = Math.sin(turn), size = (z + 1) / 2 * 12, clamp = q => Math.max(0, Math.min(1, q));
        const grown = (...steps) => steps.filter(q => size > q).length;
        const long = 3 + grown(1, 4, 7, 10), tall = 2 + grown(2, 6, 9.5), bw = 3 + grown(5, 11), bh = 4 + grown(3, 8, 10.5), mast = 1 + grown(4.5);
        // the sun is on the left: always lit on that side, in the Earth's shade on the right, one slow fade between
        const q = clamp((Math.cos(turn) * 25 + 2) / 18), dim = q * q * (3 - 2 * q) * .42;
        const mix = c => '#' + [1, 3, 5].map((k, n) => Math.round(parseInt(c.slice(k, k + 2), 16) * (1 - dim) + [16, 26, 70][n] * dim).toString(16).padStart(2, '0')).join('');
        const p = mix('#6fb4ff'), e = mix('#2c5fb0'), b = mix('#ffd76a'), d = mix('#c99a35'), m = mix(WHITE);
        const l = x - (bw >> 1), r = l + bw, pt = y - (tall >> 1), bt = y - (bh >> 1);
        box(g, l - 1, y, bw + 2, 1, m);
        box(g, l - 1 - long, pt, long, tall, p); box(g, r + 1, pt, long, tall, p);
        for (const k of [2, 5]) if (k < long) { box(g, l - 2 - k, pt, 1, tall, e); box(g, r + 1 + k, pt, 1, tall, e); }
        box(g, l, bt, bw, bh, b); box(g, r - (bw > 4 ? 2 : 1), bt, bw > 4 ? 2 : 1, bh, d); box(g, x, bt - mast, 1, mast, m);
      };
      trail(false); if (!near) satellite();
      globe.forEach((line, y) => [...line].forEach((k, x) => { if (k !== ' ') box(g, x - 16, y - 16, 1, 1, tint[k][dark(x - 16, y - 16) ? 1 : 0]); }));
      trail(true);
      // a short signal down to Europe, then a ring where it lands
      const [x, y] = at(turn), q = (turn - .75) / .35, r = Math.floor((turn - 1.1) / .13);
      if (q > 0 && q < 1) for (let i = 0; i < 3; i++) { const k = q - i * .16; if (k > 0) box(g, x + (-1 - x) * k, y - 4 + (-4 - y + 4) * k, 1, 1, WHITE); }
      if (r >= 0 && r < 4) for (let a = 0; a < 24; a++) box(g, -1 + Math.cos(a / 24 * TAU) * (r + .4), -4 + Math.sin(a / 24 * TAU) * (r + .4), 1, 1, r < 3 ? WHITE : '#ffb3d6');
      if (near) satellite();
    },
    // PSP rocket, leaning over as it climbs. u runs across the body, v up towards the nose
    high(g, f) {
      const a = 32 * Math.PI / 180, C = Math.cos(a), S = Math.sin(a), n = f % 2 ? 10 : 7;
      const at = (u, v) => [u * C + v * S, u * S - v * C], fill = (p, c) => poly(g, p.map(q => at(...q)), c);
      // exhaust
      fill([[-2, -19], [2, -19], [0, -20 - n]], '#ff9a3d'); fill([[-1.2, -19], [1.2, -19], [0, -17 - n]], '#fff3b0');
      // side fins
      fill([[-3, -9], [-8, -16], [-8, -20], [-3, -18]], '#4d5874'); fill([[3, -9], [8, -16], [8, -20], [3, -18]], '#232b42');
      // body, shaded from the light side to the dark side
      fill([[-3, -18], [3, -18], [3, 14], [-3, 14]], '#dfe6f0'); fill([[-3, -18], [-.6, -18], [-.6, 14], [-3, 14]], WHITE); fill([[1.4, -18], [3, -18], [3, 14], [1.4, 14]], '#a9b7cd');
      // curved nose
      fill([[-3, 14], [3, 14], [2.6, 18], [1.5, 22], [0, 26], [-1.5, 22], [-2.6, 18]], '#39435e'); fill([[-3, 14], [-.8, 14], [-.4, 24], [-1.5, 22], [-2.6, 18]], '#6d7894');
      // dark band, section joints and nozzle
      fill([[-3, 6], [3, 6], [3, 9], [-3, 9]], '#39435e'); fill([[-3, 6], [-.8, 6], [-.8, 9], [-3, 9]], '#6d7894');
      fill([[-3, -1], [3, -1], [3, 0], [-3, 0]], '#8896b0'); fill([[-3, -9], [3, -9], [3, -8], [-3, -8]], '#8896b0');
      fill([[-2, -20], [2, -20], [1.6, -18], [-1.6, -18]], '#5b6680');
      // fin facing us
      fill([[-.6, -9], [.8, -9], [1, -19], [-.8, -19]], '#39435e');
    },
    mid(g) {
      // balloon
      disc(g, 0, -7, 9, WHITE); poly(g, [[-8, -3], [9, -3], [3, 5], [-2, 5]], WHITE);
      for (let y = -16; y <= 4; y++) { const e = y < -3 ? Math.round(Math.sqrt(88 - (y + 7) ** 2)) : Math.round(8 - (y + 3) * .8); box(g, e - 2, y, 3, 1, '#bcd3ee'); }
      // ropes, then a rectangular launch block tilted by 15 degrees
      const p = (u, v) => [u * .966 + v * .259, 15 - u * .259 + v * .966], fill = (q, c) => poly(g, q.map(a => p(...a)), c);
      line(g, [-1, 5], p(-7, -3), WHITE); line(g, [1, 5], p(6, -3), WHITE);
      fill([[-9, -4], [9, -4], [9, 4], [-9, 4]], '#cfd9e8'); fill([[-9, -4], [9, -4], [9, -2.6], [-9, -2.6]], WHITE); fill([[-9, 2], [9, 2], [9, 4], [-9, 4]], '#93a5c4');
      fill([[-6, -1.4], [-2, -1.4], [-2, 1.2], [-6, 1.2]], '#4a5f8c'); fill([[1, -1.4], [5, -1.4], [5, 1.2], [1, 1.2]], '#4a5f8c');
    },
    // the rocket that leaves the block, f counts how far it has gone
    shot(g, f, t) {
      const p = (u, v) => [u * .966 + v * .259, -u * .259 + v * .966], fill = (q, c) => poly(g, q.map(a => p(...a)), c);
      if (t % 34 > 2) { const n = t % 2 ? 9 : 6; fill([[-8, -1.6], [-8 - n, 0], [-8, 1.6]], '#ffb43d'); fill([[-8, -.8], [-5 - n, 0], [-8, .8]], '#fff7d0'); }
      fill([[-4, -2], [-8, -4.5], [-8, 4.5], [-4, 2]], DPINK);
      fill([[-8, -1.8], [6, -1.8], [6, 1.8], [-8, 1.8]], WHITE); fill([[-8, .4], [6, .4], [6, 1.8], [-8, 1.8]], '#c3d2ea');
      fill([[6, -1.8], [11, 0], [6, 1.8]], PINK); fill([[-1, -1.8], [1, -1.8], [1, 1.8], [-1, 1.8]], PINK);
    },
    ground(g, f) {
      poly(g, [[-23, 15], [-23, -3], [-14, -10], [14, -10], [23, -3], [23, 15]], '#d8654a'); poly(g, [[14, -10], [23, -3], [23, 15], [14, 15]], '#a94634');
      poly(g, [[-24, -3], [-14, -11], [14, -11], [24, -3], [21, -3], [13, -8], [-13, -8], [-21, -3]], '#fff1d0');
      box(g, -18, -2, 29, 17, '#2d2944'); box(g, -18, -2, 29, 2, '#ffd76a');
      const a = [0, 2, 4, 2][f % 4]; box(g, -15, 2, 17, 2, '#5fa8e0'); box(g, -15, 2, 2, 13, '#5fa8e0'); box(g, -9 + a, 4, 3, 4, '#cfe2f2'); box(g, -8 + a, 8, 1, 1, '#ffd76a');
      box(g, -12, 9, 12, 2, '#f0c98a'); box(g, -13, 11, 14, 4, '#b9824a');
      box(g, 4, 9, 5, 4, '#ff9a3d'); box(g, 5, 6, 3, 3, '#7ccf6b'); box(g, 5, 7, 1, 1, INK); box(g, 7, 7, 1, 1, INK); box(g, 3, 13, 2, 2, WHITE); box(g, 8, 13, 2, 2, WHITE);
      box(g, 16, 2, 4, 5, '#a6dce8');
    },
    // 420 dinghy: low white hull, two sailors, sails in black and gold
    parasol(g) {
      box(g, 0, -8, 1, 16, '#8f98a8');
      [[-1, 3], [-4, 9], [-6, 13], [-7, 15], [-8, 17]].forEach(([x, n], y) => { for (let i = 0; i < n; i++) { const u = (x + i) / (n / 2); box(g, x + i, y - 8, 1, 1, Math.abs(u) < .28 || Math.abs(u) > .72 ? PINK : WHITE); } });
      box(g, 4, 6, 11, 2, '#3f93d6'); box(g, 6, 6, 1, 2, WHITE); box(g, 12, 6, 1, 2, WHITE);
    },
    dinghy(g) {
      box(g, 2, -9, 1, 12, '#8f98a8'); poly(g, [[3, -9], [8, -7], [3, -5]], '#cfb991');
      poly(g, [[-11, 2], [10, 2], [13, 1], [10, 7], [-10, 7]], WHITE); box(g, -11, 2, 22, 1, '#9aa6b8'); box(g, -10, 4, 21, 1, '#cfb991'); box(g, -9, 6, 19, 1, '#cbd5e1');
    },
    sea(g) {
      const GOLD = '#cfb991', DGOLD = '#a98f5c', BLACK = '#1b1b1f';
      line(g, [2, -20], [18, 7], '#5b6680');
      // jib
      poly(g, [[3, -18], [16, 6], [5, 7], [4, -5]], WHITE); poly(g, [[3, -18], [7, -10], [4, -8]], BLACK); poly(g, [[7, -10], [9, -7], [4, -4], [4, -8]], GOLD); poly(g, [[13, 1], [16, 6], [9, 7]], '#d9e2ec');
      box(g, -1, -28, 2, 37, '#8f98a8');
      // mainsail
      poly(g, [[-2, -27], [-6, -25], [-12, -12], [-16, 5], [-2, 5]], WHITE); poly(g, [[-13, -7], [-16, 5], [-12, 5], [-10, -7]], '#d9e2ec');
      poly(g, [[-2, -27], [-6, -25], [-9, -19], [-2, -15]], BLACK); poly(g, [[-9, -19], [-2, -15], [-2, -11], [-11, -15]], GOLD); poly(g, [[-11, -15], [-2, -11], [-2, -10], [-11.500, -13]], DGOLD);
      // class number on the sail
      ['#.#.###.###', '#.#...#.#.#', '###.###.#.#', '..#.#...#.#', '..#.###.###'].forEach((row, y) => [...row].forEach((k, x) => { if (k === '#') box(g, x - 13, y - 7, 1, 1, BLACK); }));
      box(g, -17, 5, 18, 1, '#8f98a8');
      // helm and crew
      box(g, -13, 3, 3, 3, '#e8b48c'); box(g, -13, 2, 3, 1, '#5a3a22'); box(g, -14, 6, 5, 4, BLACK); box(g, -14, 7, 5, 1, GOLD);
      box(g, -6, 3, 3, 3, '#e8b48c'); box(g, -6, 2, 3, 1, '#d9a441'); box(g, -7, 6, 5, 4, BLACK); box(g, -7, 7, 5, 1, GOLD);
      // hull: grey deck edge, white sides, rudder
      poly(g, [[-21, 9], [10, 9], [20, 7], [19, 11], [15, 15], [-19, 15], [-21, 12]], WHITE); poly(g, [[-20, 13], [17, 13], [15, 15], [-19, 15]], '#cbd5e1');
      line(g, [-21, 9], [10, 9], '#9aa6b8'); line(g, [10, 9], [20, 7], '#9aa6b8'); box(g, -23, 8, 2, 8, '#5b6680'); line(g, [-22, 8], [-15, 7], '#5b6680');
    }
  };

  // The beach at the top of the Who I am page: a parasol, a dinghy pulled up on the sand and small things around them
  const beach = (g, w, top) => {
    const at = q => Math.round(w * q);
    // dune grass along the top
    for (const q of [.04, .1, .33, .62, .7, .93]) { const x = at(q), y = 5 + (x % 3); box(g, x, y - 3, 1, 4, '#8f9f52'); box(g, x - 2, y - 1, 1, 2, '#a9b564'); box(g, x + 2, y - 2, 1, 3, '#a9b564'); box(g, x - 1, y, 3, 1, '#8f9f52'); }
    // footprints from the dinghy down to the water
    for (let i = 0; i < 6; i++) box(g, at(.8) - 15 - i * 4, top - 8 + (i % 2 ? 2 : 0) + (i >> 1), 2, 1, '#d3b56e');
    stamp(g, 'parasol', at(.2), top - 12); stamp(g, 'dinghy', at(.8), top - 11);
    // starfish and shells
    const x = at(.31), y = top - 7; box(g, x - 2, y, 5, 1, '#f0784f'); box(g, x, y - 2, 1, 3, '#f0784f'); box(g, x - 1, y + 1, 1, 1, '#f0784f'); box(g, x + 1, y + 1, 1, 1, '#f0784f');
    for (const [q, v] of [[.07, 6], [.27, 12], [.68, 6], [.92, 8]]) { box(g, at(q), top - v, 2, 1, WHITE); box(g, at(q), top - v + 1, 2, 1, '#d9b98a'); }
  };

  // Drawing one sprite with a dark outline around it
  const stamp = (g, kind, x, y, f, t) => {
    const a = make(80, 70), b = make(80, 70), p = a.getContext('2d'), q = b.getContext('2d');
    p.translate(40, 35); art[kind](p, f, t);
    q.drawImage(a, 0, 0); q.globalCompositeOperation = 'source-in'; box(q, 0, 0, 80, 70, INK);
    if (kind !== 'space') for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.drawImage(b, x - 40 + i, y - 35 + j);
    g.drawImage(a, x - 40, y - 35);
  };

  // Balloon launch: wait, light the engine, slide out of the block and fly away, then start again
  const launch = (g, x, y, f, t) => {
    const k = t % 34, d = k < 3 ? 0 : (k - 3) ** 2 * .6;
    if (k < 26) {
      for (let i = 4; i < d; i += 3) if ((i + t) % 4) box(g, x + i * .966 - 1, y + 15 - i * .259 + (i % 2), 2, 2, '#d8effa');
      stamp(g, 'shot', Math.round(x + 2 + d * .966), Math.round(y + 14.500 - d * .259), f, t);
    }
    stamp(g, 'mid', x, y, f, t);
  };

  // Both aircraft were modelled in 3D and turned into pixels, so shapes and light stay consistent.
  // Each row is run-length text: a number, then a colour letter. . is empty, # is the outline
  const planeColours = ["#8492ae", "#aab6cb", "#cbd4e2", "#e8edf4", "#ffffff", "#12172a", "#1d2439", "#2d3650", "#434e6b", "#66718f", "#707c96", "#98a4ba", "#bcc6d6", "#dbe2ec", "#ffffff", "#39435e", "#4a5674", "#5f6c8a", "#7886a4", "#94a1bb", "#7a88a5", "#97a5bd", "#b3bfd2", "#cbd5e3", "#d9e1ec", "#06080f", "#06080f", "#0b0f1c", "#0b0f1c", "#131a2e", "#e8edf4", "#e8edf4", "#f4f7fb", "#ffffff", "#ffffff"];
  const planes = {
    big: {scale: 0.7027027027027027, nozzle: [14.2, 21.1], back: [-9.5, 1.5],
      drone: ["96.", "96.", "96.", "6.4#86.", "5.#4k3#83.", "5.#7k3#58.16#6.", "5.#7k3f3#25.4#17.9#5j11m#5.", "6.#k11f4#20.#4j2#7.8#14j11m#5.", "7.#15f3#16.#7j7#22j11o#5.", "8.2#16f3#13.#3j5f28j7o4m#5.", "10.#18f3#9.#4f27j6in8m2l#5.", "11.#20f9#25j9i4h5m5lk#5.", "12.#22f24j9i8h3gk5l5k#5.", "13.2#20f18j9i8h5g5f2l5k3#6.", "15.#14f16j10i8h6g10f4k3#9.", "16.#9f15j9i7h7g17f3#12.", "16.#5f13j8i8h7g19f4#15.", "13.3#13j8i7h10g18f5#19.", "12.#11j7i7h9g4j2g14f5#24.", "12.#5j7i6h8g12j11f5#29.", "12.#5i6h6g7f12j6f7#34.", "12.#3h6g14f12j7#41.", "12.#h22f10j2#48.", "13.#11f9#10j2#50.", "14.11#8.#8j2#52.", "32.#2j3o2j2#54.", "31.#6o2#56.", "31.#4o2#58.", "32.4#60.", "96.", "96.", "96.", "96."],
      carrier: ["81.", "81.", "81.", "60.7#14.", "59.#y6e#13.", "58.#2y6e#13.", "58.#2y5e#14.", "57.#2y6e#14.", "56.#2y7e#14.", "56.#2y6e#15.", "55.#2y7e#15.", "54.#3y7e#15.", "54.#2y7e#16.", "53.#2y8e#16.", "52.#3y8e#16.", "52.#2y8e#17.", "51.#3y8e#17.", "50.#3y9e#17.", "47.3p#2y9e#18.", "41.6p2.#3y9e#18.", "13.3#7.2#9.7p7.#3y10e#18.", "9.4#3u#2.4#2e#2.6p14.#3y9e#19.", "8.#8u2#6e#2p19.#3y10e#19.", "8.#8u2#6e#20.#3y11e#19.", "9.#8u6e#21.#3y10e#20.", "9.#9u5e#20.#3y11e#20.", "10.#8u5e#19.#4y11e#5.9#6.", "10.#9u3e#18.2p#3y12e6#9e#5.", "10.#10u2e#12.6p.#3y11ea16ea#4.", "11.#9u2e#6.6p6.#4y10e2a9e6d2a#4.", "4.8#10u#7p12.#3y10e2a4e5d4c5a#4.", "3.#u3w3u2#9u#16.3#4y9e3a3d5c3b6a#5.", "3.#8u#4u5#13.4#2ea3y9e3a3c4b9a2#6.", "3.#8u5#16.2#5ea4y8e16a4#8.", "4.#8u#17.2#7ea3y9e12a4#12.", "4.#9u#15.#2e3d3ca3y9e7a6#16.", "4.#9u#15.#5b4a3y8ea7#22.", "5.#9u#15.2#6a3y9e#29.", "5.#10u#9.7p5#4y7e2a#29.", "6.#9u#3.6p11.#3y7e2a#30.", "6.#9u#3p17.#2y7e2a#31.", "6.#u6e2a#19.#3y6e2a#32.", "6.#6e2a#18.2p#2y7ea#33.", "6.#6ea#12.7p.#3y6ea#34.", "5.#6ea#7.6p8.#2y7e#35.", "5.#5ea#.7p13.#2y7e#36.", "4.#6e#2p20.#2y5e2a#36.", "4.#5e#22.#2y5e2a#37.", "5.5#23.#2y4e2a#38.", "32.#2y5ea#39.", "32.#y4e2a#40.", "32.#y2e3a#41.", "33.6#42.", "81.", "81.", "81."]},
    small: {scale: 0.43243243243243246, nozzle: [9.1, 13.4], back: [-5.8, 0.9],
      drone: ["60.", "60.", "4.4#52.", "3.#2l2m3#34.10#5.", "3.#4k3f3#13.4#5.9#4j6m#4.", "4.#6f2gf3#9.#4j5#13j6o#4.", "5.2#7f2gf3#5.2#4f16j2i2o4m#4.", "7.#12f5#15j6i4h2m3l#4.", "8.#12f13j6i4h4gfkl3k#5.", "9.#8f10j6i4h4g8fk3#6.", "9.#4f8j5i5h5g11f3#9.", "8.#7j5i5h3g2f2h10f5#12.", "7.#3j3i5h4gf6j8f5#17.", "7.#3h4g8f8j7#22.", "8.#13f6j3#29.", "9.11#6j2#32.", "19.#2o2j2#34.", "19.#2l2#36.", "20.2#38.", "60.", "60."],
      carrier: ["51.", "51.", "37.5#9.", "36.#y3ea#8.", "36.#y3ea#8.", "35.#y4e#9.", "34.#2y4e#9.", "34.#y5e#9.", "33.#y5e#10.", "32.#2y5e#10.", "32.#y6e#10.", "30.p#2y5e#11.", "24.6p#2y6e#11.", "6.10#.7p6.#y7e#11.", "5.#2v4u3eb#12.#2y6e#12.", "5.#6u3eb#11.#2y7e#12.", "6.#5u3e#12.#2y6eb#.7#4.", "6.#6u2e#9.2p#2y7eb2#7e#3.", "5.2#7u#3.7p.#2y7ea7e2d2a#2.", "3.2#9u#3p6.3#2y6e2a4d2c2b3a#2.", "2.#8u3#7.3#ea2y6eb2a3b5a3#3.", "2.#6u2#9.#4ea2y5eb8a3#6.", "2.#6u#9.#2d2ca2y6e3a6#9.", "3.#6u#8.#5a2y4ed4#15.", "3.#6u#3.6p4#2y4ed#19.", "4.#5u#3p9.#y5ed#19.", "4.#5e#11.#2y4eb#20.", "3.#4eb#5.7p#y4eb#21.", "3.#3eb#6p6.#2y3eb#22.", "3.#3e#13.#y3ec#23.", "4.3#13.#y3ec#24.", "20.#y2ec#25.", "20.#2y2#26.", "21.2#28.", "51.", "51."]},
  };
  const planeCache = {};
  const plane = (size, name) => planeCache[size + name] = planeCache[size + name] || (() => {
    const rows = planes[size][name], runs = q => [...q.matchAll(/(\d*)([a-zA-Z.#])/g)];
    const c = make(runs(rows[0]).reduce((n, q) => n + (+q[1] || 1), 0), rows.length), g = c.getContext('2d');
    rows.forEach((row, y) => { let x = 0; for (const [, n, k] of runs(row)) {
      const m = +n || 1;
      if (k !== '.') box(g, x, y, m, 1, k === '#' ? INK : planeColours[k < 'a' ? k.charCodeAt() - 39 : k.charCodeAt() - 97]);
      x += m; } });
    return c;
  })();
  // The supersonic aircraft drops away from its carrier, waits, and the loop starts again
  const separate = (g, x, y, t, size) => {
    const up = plane(size, 'carrier'), dn = plane(size, 'drone'), p = planes[size], k = t % 60;
    const ease = q => q * q * (3 - 2 * q), far = Math.round(13 * p.scale);
    const drop = Math.round(far * (k < 14 ? 0 : k < 30 ? ease((k - 14) / 16) : k < 48 ? 1 : 1 - ease((k - 48) / 12)));
    const top = Math.round(y - (up.height + dn.height + far + 3) / 2), dx = x - (dn.width >> 1), dy = top + up.height + 3 + drop;
    // engine flame, pointing away from the nozzle
    const [u, v] = p.back, l = Math.hypot(u, v), n = [u / l, v / l], X = dx + p.nozzle[0] + 2 * p.scale, Y = dy + p.nozzle[1];
    const flame = (w, len, c) => poly(g, [[X - n[1] * w, Y + n[0] * w], [X + n[0] * len, Y + n[1] * len], [X + n[1] * w, Y - n[0] * w]], c);
    const len = [17, 21, 19, 23][t % 4] * p.scale, w = 4.2 * p.scale;
    flame(w + 1.4, len + 3, INK); flame(w, len, '#ff8a2b'); flame(w * .62, len * .7, '#ffd76a'); flame(w * .3, len * .45, '#ffffff');
    g.drawImage(dn, dx, dy); g.drawImage(up, x - (up.width >> 1) - Math.round(6 * p.scale), top);
  };

  // Sea life: a fish, a school and a turtle. They wander, leave and come back at random times,
  // and turn around before they get too close to each other
  const swimmers = w => [
    {kind: 'fish', half: 5, speed: .5, wait: 40, x: w * .62, dir: 1, deep: .5},
    {kind: 'school', half: 15, speed: .75, wait: 160, x: w * .3, dir: 1, deep: .4, n: 5},
    {kind: 'turtle', half: 8, speed: .42, wait: 220, x: w * .97, dir: -1, deep: .6}
  ].map(a => ({...a, v: a.dir * a.speed, way: a.dir, goal: a.deep, rest: 0}));
  const swim = (all, w, dt) => {
    const space = Math.min(40, w * .15), near = space + 8;
    const gap = (a, b) => Math.abs(a.x - b.x) - a.half - b.half;
    for (const a of all) {
      if (a.rest > 0) { // waiting out of sight, then coming in from a side that is free
        a.rest -= dt; if (a.rest > 0) continue;
        a.dir = Math.random() < .5 ? 1 : -1; a.x = a.dir > 0 ? -a.half - 2 : w + a.half + 2;
        if (all.some(b => b !== a && !(b.rest > 0) && gap(a, b) < near + 10)) { a.rest = 15; continue; }
        a.v = a.dir * a.speed; a.goal = Math.random(); if (a.n) a.n = 4 + Math.floor(Math.random() * 3);
      }
      const close = side => all.some(b => b !== a && !(b.rest > 0) && (b.x - a.x) * side > 0 && gap(a, b) < near);
      const ahead = close(a.dir), behind = close(-a.dir);
      if (ahead && !behind) a.dir = -a.dir;
      if (Math.random() < .004 * dt) a.goal = Math.random();
      a.v += ((ahead && behind ? 0 : a.dir * a.speed) - a.v) * Math.min(1, .22 * dt);
      const step = a.v * dt;
      if (!all.some(b => b !== a && !(b.rest > 0) && (b.x - a.x) * step > 0 && gap(a, b) - Math.abs(step) < space)) a.x += step;
      if (Math.abs(a.v) > .06) a.way = Math.sign(a.v);
      a.deep += Math.max(-.004 * dt, Math.min(.004 * dt, a.goal - a.deep));
      if (a.x < -a.half - 2 || a.x > w + a.half + 2) a.rest = 10 + Math.random() * a.wait;
    }
  };
  const life = (c, g, w, h, t) => {
    if (!c.life || c.life.w !== w || t < c.life.t) c.life = {w, t: 0, all: swimmers(w)};
    const sea = c.life; while (sea.t < t - .01) { const dt = Math.min(1 / 3, t - sea.t); swim(sea.all, w, dt); sea.t += dt; }
    for (const a of sea.all) {
      if (a.rest > 0) continue;
      const X = Math.round(a.x), b = (y, u, v, n, m, col) => box(g, a.way > 0 ? X + u : X - u - n + 1, y + v, n, m, col);
      if (a.kind === 'fish') { const y = h - 9; b(y, -3, 0, 6, 3, '#ff9a3d'); b(y, -5, -1, 2, 5, '#ff9a3d'); b(y, 1, 1, 1, 1, INK); }
      if (a.kind === 'school') for (let i = 0; i < a.n; i++) {
        const x = Math.round(a.x - 12 + i * 5 + Math.sin(t * .06 + i * 2) * 1.5), y = Math.round(h - 6 - a.deep * 9 + [0, 3, -2, 1, 4, -1][i] + Math.sin(t * .08 + i) * .8);
        box(g, x, y, 4, 1, '#3c6f9e'); box(g, x + (a.way > 0 ? 0 : 1), y + 1, 3, 1, '#eef7fa'); box(g, x + (a.way > 0 ? -1 : 4), y + (Math.floor(t / 2 + i) % 2), 1, 1, '#3c6f9e');
      }
      if (a.kind === 'turtle') {
        const y = Math.round(h - 9 - a.deep * 6 + Math.sin(t * .05) * 1.4), up = Math.sin(t * .22) > 0;
        b(y, 3, up ? -3 : 2, 2, 2, '#8ccf86'); b(y, 2, up ? -2 : 1, 2, 2, '#8ccf86'); b(y, -5, up ? 1 : 0, 2, 1, '#8ccf86');
        b(y, 5, -1, 3, 2, '#a6dd9c'); b(y, 6, -1, 1, 1, INK);
        b(y, -3, -2, 7, 1, '#4f9a63'); b(y, -4, -1, 9, 2, '#2f7a57'); b(y, -2, -1, 2, 1, '#6cc261'); b(y, 2, -1, 2, 1, '#6cc261'); b(y, -3, 1, 7, 1, '#d9cf9a');
      }
    }
  };

  // Painting a full band onto a canvas. at = where the drawing sits, in css pixels
  const paint = (c, kind, at, t, page) => {
    const f = Math.floor(t / 3); // slower frame for everything except the satellite and the sea
    const W = c.parentNode.clientWidth, H = c.parentNode.clientHeight, s = W < 600 ? 2 : 3;
    if (!W || !H) return;
    const w = Math.ceil(W / s), h = Math.ceil(H / s), id = [w, h, kind, page].join();
    if (c.key !== id) {
      c.key = id; c.width = w; c.height = h; c.style.width = w * s + 'px'; c.style.height = h * s + 'px';
      c.bg = make(w, h); const g = c.bg.getContext('2d', {willReadFrequently: true});
      if (page) box(g, 0, 0, w, h, flat[kind]); else gradient(g, w, h, ...sky[kind]);
      clear = page ? 0 : Math.min(W * .7, W < 600 ? W : W * .11 + 310) / s; midRow = h / 2;
      back[kind](g, w, h, page);
    }
    const g = c.getContext('2d'), x = Math.round(at / s);
    g.drawImage(c.bg, 0, 0);
    if (kind === 'low') { separate(g, x - (s === 2 && !page ? 6 : 0), h / 2, t, s === 2 || page ? 'small' : 'big'); return; }
    const top = h * .4 | 0, bob = kind === 'mid' ? [0, 0, 1, 1][f % 4] : kind === 'sea' ? Math.round(.5 + .6 * Math.sin(t * .18)) : 0;
    const y = kind === 'ground' ? h - 19 : kind === 'sea' ? Math.max(29, top + 4) : kind === 'high' ? (h >> 1) - 1 : kind === 'mid' ? (page ? (h >> 1) - 2 : (h - 8) >> 1) : (h >> 1);
    // slow swell: two long waves crossing each other, with a thin pale edge
    if (kind === 'sea') for (let i = 0; i < w; i++) {
      const up = Math.round(1 + .8 * Math.sin(i * .075 - t * .065) + .6 * Math.sin(i * .031 + t * .04));
      box(g, i, top - up, 1, up + 1, '#a6dce8'); box(g, i, top - up, 1, 1, '#e3f5f7');
    }
    if (kind === 'mid') launch(g, x, y + bob, f, t);
    else stamp(g, kind, x, y + bob, f, t);
    if (kind === 'sea') {
      const l = y + 13, water = v => v < Math.round(top + (h - top) * .45) ? '#a6dce8' : v < Math.round(top + (h - top) * .78) ? '#86cbdd' : '#6cb9d1';
      for (let i = -24; i < 26; i++) {
        const e = l + (Math.sin(i * .3 - t * .13) > 0 ? 0 : 1); for (let v = e; v < e + 5; v++) box(g, x + i, v, 1, 1, water(v)); if (Math.abs(i - 1) < 23) box(g, x + i, e, 1, 1, '#e3f5f7'); }
      life(c, g, w, h, t);
    }
  };

  // One big drawing on its own, for a project page
  const single = (c, t) => { c.width = 74; c.height = 46; launch(c.getContext('2d'), 22, 21, Math.floor(t / 3), t); };
  return {paint, single};
})();
