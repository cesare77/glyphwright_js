// Grafica originale generata in codice: pixel-art su griglia 16x16 scalata x3 (48 px).
// Riempie l'atlante ART con canvas offscreen, organizzati come gli array
// image[azione][fotogramma] del codice Java.
import { ART } from './atlas.js';
import { TILE } from '../config.js';

const S = 3; // pixel logico -> pixel reali

export const PAL = {
  ink: '#120a1f',
  // eroe
  robe: '#e0892b', robeDark: '#a65418', robeLight: '#ffc06a',
  skin: '#f6d2a8', eye: '#120a1f', staff: '#8a5a2b', gem: '#5cf2a4',
  // mago rivale
  hexRobe: '#2c6b6b', hexDark: '#173d42', hexLight: '#5fb3a5', hexSkin: '#c9b8e8', hexEye: '#ff4fd8', hexGem: '#ff4fd8',
  // blocchi
  crystal: '#46c6e0', crystalDark: '#1f6f9c', crystalLight: '#c4f6ff', crystalMid: '#7fe0f0',
  stone: '#5d5a78', stoneDark: '#37344d', stoneLight: '#8a87a8', rune: '#b7a6ff',
  // sigillo e portale
  gold: '#ffd447', goldDark: '#c98a12', goldLight: '#fff3b0',
  portal: '#9d5cff', portalDark: '#4b2391', portalLight: '#e2c6ff', arch: '#6f6a8c', archDark: '#3e3a57',
  // nemici
  wisp: '#bfe8ff', wispCore: '#ffffff', wispDark: '#5b8fd6',
  ember: '#ff7a1a', emberCore: '#ffe066', emberDark: '#c22d12', emberDim: '#7a3b2a',
  brute: '#7b5a44', bruteDark: '#4a3326', bruteLight: '#a8826a', bruteEye: '#ffde3b', moss: '#6fa34a',
  // effetti
  spark: '#ffffff', sparkWarm: '#ffe680', puff: '#e8e4ff', puffShade: '#a59fd0',
  bg: '#1b1233', bgBrick: '#231842', bgMortar: '#140d27', frame: '#3b2d63', frameLight: '#6a58a8',
};

function canvas(w, h) {
  const c = typeof OffscreenCanvas !== 'undefined' && typeof document === 'undefined'
    ? new OffscreenCanvas(w, h)
    : Object.assign(document.createElement('canvas'), { width: w, height: h });
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  return [c, g];
}

/** Crea un fotogramma 48x48 disegnato su griglia 16x16; flip specchia in orizzontale. */
function sprite(drawFn, flip = false, size = 16) {
  const [c, g] = canvas(size * S, size * S);
  const p = (x, y, w, h, col) => {
    if (!col) return;
    g.fillStyle = col;
    const xx = flip ? size - x - w : x;
    g.fillRect(Math.round(xx * S), Math.round(y * S), Math.round(w * S), Math.round(h * S));
  };
  drawFn(p, g);
  return c;
}

/** Disegna una matrice di caratteri a partire da (ox, oy). Spazio o '.' = trasparente. */
function grid(p, rows, colors, ox = 0, oy = 0) {
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const col = colors[row[x]];
      if (col) p(ox + x, oy + y, 1, 1, col);
    }
  });
}

// ---------------------------------------------------------------------------
// Figura del mago (eroe e rivale) con pose parametriche. Guarda a destra.
// ---------------------------------------------------------------------------
function drawCaster(p, c, pose) {
  const {
    crouch = 0,        // abbassa il busto di n pixel
    legs = 'stand',    // stand | stepA | stepB | stepC | tuck | wide | kneel | none
    arm = 'staff',     // staff | forward | up | cast | low
    cast = 0,          // intensita' bagliore della gemma 0..2
    tilt = 0,          // spostamento orizzontale del busto
    lie = false,       // disteso a terra
  } = pose;

  if (lie) {
    // corpo disteso
    p(2, 12, 11, 3, c.robe);
    p(2, 14, 11, 1, c.robeDark);
    p(12, 11, 3, 3, c.robeDark);
    p(13, 12, 2, 2, c.skin);
    p(1, 13, 2, 2, c.ink);
    p(3, 15, 10, 1, c.robeDark);
    return;
  }

  const ox = tilt;
  const oy = crouch;
  // Cappuccio
  p(ox + 5, oy + 1, 5, 1, c.robeDark);
  p(ox + 4, oy + 2, 7, 4, c.robe);
  p(ox + 4, oy + 2, 1, 4, c.robeDark);
  p(ox + 6, oy + 1, 1, 1, c.robe);
  p(ox + 8, oy + 3, 3, 3, c.skin);
  p(ox + 9, oy + 3, 1, 1, c.eye);
  p(ox + 7, oy + 2, 4, 1, c.robeLight);
  // Tunica
  const bodyTop = oy + 6;
  const bodyH = Math.max(3, 7 - crouch);
  p(ox + 4, bodyTop, 7, bodyH, c.robe);
  p(ox + 4, bodyTop, 1, bodyH, c.robeDark);
  p(ox + 10, bodyTop + 1, 1, bodyH - 1, c.robeLight);
  p(ox + 3, bodyTop + bodyH - 2, 9, 2, c.robe);
  p(ox + 3, bodyTop + bodyH - 1, 9, 1, c.robeDark);
  p(ox + 4, bodyTop + 2, 7, 1, c.robeDark); // cintura

  // Gambe
  const ly = 13;
  const shoe = c.ink;
  switch (legs) {
    case 'stand': p(5, ly, 2, 2, c.robeDark); p(8, ly, 2, 2, c.robeDark); p(5, 15, 2, 1, shoe); p(8, 15, 3, 1, shoe); break;
    case 'stepA': p(4, ly, 2, 2, c.robeDark); p(9, ly, 2, 2, c.robeDark); p(3, 15, 3, 1, shoe); p(9, 15, 3, 1, shoe); break;
    case 'stepB': p(6, ly, 2, 2, c.robeDark); p(7, ly + 1, 2, 1, c.robeDark); p(6, 15, 3, 1, shoe); break;
    case 'stepC': p(5, ly, 2, 2, c.robeDark); p(9, ly - 1, 2, 2, c.robeDark); p(4, 15, 3, 1, shoe); p(10, 14, 2, 1, shoe); break;
    case 'tuck': p(5, ly - 1, 2, 2, c.robeDark); p(8, ly - 2, 2, 2, c.robeDark); p(4, ly + 1, 3, 1, shoe); p(9, ly, 3, 1, shoe); break;
    case 'wide': p(3, ly, 2, 2, c.robeDark); p(10, ly, 2, 2, c.robeDark); p(2, 15, 3, 1, shoe); p(10, 15, 3, 1, shoe); break;
    case 'kneel': p(4, 15, 4, 1, shoe); p(9, 15, 3, 1, shoe); break;
    default: break;
  }

  // Braccio e bastone
  const sx = ox + 11;
  const sy = oy + 7;
  const glow = cast ? c.spark : c.gem;
  switch (arm) {
    case 'staff':
      p(sx, sy, 2, 2, c.robe);
      p(sx + 1, oy + 2, 1, 13 - oy, c.staff);
      p(sx + 1, oy + 1, 1, 1, c.gem);
      p(sx + 1, sy, 1, 1, c.skin);
      break;
    case 'low':
      p(sx, sy + 1, 2, 2, c.robe);
      p(sx + 1, oy + 4, 1, 11 - oy, c.staff);
      p(sx + 1, oy + 3, 1, 1, c.gem);
      break;
    case 'up':
      p(sx - 1, oy + 3, 2, 3, c.robe);
      p(sx, oy + 2, 1, 1, c.skin);
      p(sx + 1, 0, 1, oy + 8, c.staff);
      p(sx + 1, 0, 1, 1, c.gem);
      break;
    case 'forward':
    case 'cast':
      p(sx, sy, 2, 2, c.robe);
      p(sx + 2, sy, 1, 1, c.skin);
      p(sx - 1, sy, 6, 1, c.staff);
      p(15, sy - 1, 1, 3, glow);
      if (cast >= 1) { p(15, sy - 2, 1, 1, c.sparkWarm); p(15, sy + 2, 1, 1, c.sparkWarm); }
      if (cast >= 2) { p(14, sy - 3, 1, 1, c.spark); p(14, sy + 3, 1, 1, c.spark); }
      break;
    default: break;
  }
}

function casterPalette(kind) {
  if (kind === 'hexer') {
    return {
      robe: PAL.hexRobe, robeDark: PAL.hexDark, robeLight: PAL.hexLight, skin: PAL.hexSkin,
      eye: PAL.hexEye, staff: '#3a2a4a', gem: PAL.hexGem, ink: PAL.ink, spark: PAL.spark, sparkWarm: '#ff9cf0',
    };
  }
  return {
    robe: PAL.robe, robeDark: PAL.robeDark, robeLight: PAL.robeLight, skin: PAL.skin,
    eye: PAL.eye, staff: PAL.staff, gem: PAL.gem, ink: PAL.ink, spark: PAL.spark, sparkWarm: PAL.sparkWarm,
  };
}

function casterSet(kind) {
  const c = casterPalette(kind);
  const both = (poses) => [poses.map((ps) => sprite((p) => drawCaster(p, c, ps), true)),
    poses.map((ps) => sprite((p) => drawCaster(p, c, ps), false))];

  const steps = ['stepA', 'stepB', 'stepC', 'stepB'];
  const walk = [{ legs: 'stand' }, ...[0, 1, 2, 3, 4, 5].map((k) => ({ legs: steps[k % 4], tilt: k % 2 ? 0 : 0 }))];
  // Salto: prep, salita, salita in movimento, bloccato, testata
  const air = [
    { crouch: 2, legs: 'wide', arm: 'low' },
    { legs: 'tuck', arm: 'staff' },
    { legs: 'stepA', arm: 'staff', tilt: 0 },
    { legs: 'tuck', arm: 'low' },
    { legs: 'tuck', arm: 'up' },
  ];
  const crouchWalk = [0, 1, 2, 3, 4, 5].map((k) => ({ crouch: 4, legs: k % 2 ? 'kneel' : 'wide', arm: 'low' }));
  const action = [
    { arm: 'forward', legs: 'wide', cast: 0 },
    { arm: 'cast', legs: 'wide', cast: 1 },
    { arm: 'cast', legs: 'wide', cast: 2 },
    { crouch: 4, arm: 'forward', legs: 'kneel', cast: 0 },
    { crouch: 4, arm: 'cast', legs: 'kneel', cast: 1 },
    { crouch: 4, arm: 'cast', legs: 'kneel', cast: 2 },
  ];
  const [wl, wr] = both(walk);
  const [al, ar] = both(air);
  const [cl, cr] = both(crouchWalk);
  const [xl, xr] = both(action);

  const set = [wl, wr, al, ar, cl, cr, xl, xr];
  if (kind === 'hero') {
    // Morte normale: rigido, a terra, poi stelline che girano
    const death = (flip) => [
      sprite((p) => drawCaster(p, c, { arm: 'up', legs: 'wide' }), flip),
      sprite((p) => drawCaster(p, c, { lie: true }), flip),
      sprite((p) => { drawCaster(p, c, { lie: true }); stars(p, 0); }, flip),
      sprite((p) => { drawCaster(p, c, { lie: true }); stars(p, 1); }, flip),
    ];
    // Morte per fuoco: annerito con fiammelle
    const burnt = { ...c, robe: '#3a2b2b', robeDark: '#1d1414', robeLight: '#5a4040', skin: '#5a4040' };
    const fire = (flip) => [
      sprite((p) => { drawCaster(p, burnt, { arm: 'up', legs: 'wide' }); flames(p, 0); }, flip),
      sprite((p) => { drawCaster(p, burnt, { lie: true }); flames(p, 1); }, flip),
      sprite((p) => { drawCaster(p, burnt, { lie: true }); flames(p, 2); }, flip),
      sprite((p) => { drawCaster(p, burnt, { lie: true }); flames(p, 1); }, flip),
    ];
    set.push(death(true), death(false), fire(true), fire(false), [burst()]);
  }
  return set;
}

function stars(p, phase) {
  const pts = phase ? [[3, 8], [8, 6], [13, 8]] : [[5, 6], [10, 7], [7, 9]];
  for (const [x, y] of pts) {
    p(x, y, 1, 1, PAL.sparkWarm);
    p(x - 1, y, 1, 1, PAL.gold); p(x + 1, y, 1, 1, PAL.gold);
    p(x, y - 1, 1, 1, PAL.gold); p(x, y + 1, 1, 1, PAL.gold);
  }
}

function flames(p, phase) {
  const xs = [3, 7, 11];
  xs.forEach((x, k) => {
    const h = 2 + ((k + phase) % 3);
    p(x, 12 - h, 2, h, PAL.ember);
    p(x, 12 - h + 1, 1, 1, PAL.emberCore);
  });
}

function burst() {
  return sprite((p) => {
    const rays = [[7, 1, 2, 4], [7, 11, 2, 4], [1, 7, 4, 2], [11, 7, 4, 2], [3, 3, 2, 2], [11, 3, 2, 2], [3, 11, 2, 2], [11, 11, 2, 2]];
    for (const [x, y, w, h] of rays) p(x, y, w, h, PAL.sparkWarm);
    p(5, 5, 6, 6, PAL.ember);
    p(6, 6, 4, 4, PAL.emberCore);
    p(7, 7, 2, 2, PAL.spark);
  });
}

// ---------------------------------------------------------------------------
// Blocchi
// ---------------------------------------------------------------------------
function crystalBlock(p, { scale = 1, cracks = 0, flash = false } = {}) {
  const inset = Math.round((1 - scale) * 8);
  const x0 = inset;
  const w = 16 - inset * 2;
  if (w <= 0) return;
  p(x0, x0, w, w, PAL.crystalDark);
  p(x0 + 1, x0 + 1, w - 2, w - 2, flash ? PAL.crystalLight : PAL.crystal);
  if (w >= 8) {
    // faccette
    p(x0 + 2, x0 + 2, w - 4, 2, PAL.crystalMid);
    p(x0 + 2, x0 + 2, 2, w - 4, PAL.crystalMid);
    p(x0 + 2, x0 + 2, 2, 2, PAL.crystalLight);
    p(x0 + w - 4, x0 + w - 4, 2, 2, PAL.crystalDark);
    p(x0 + Math.floor(w / 2), x0 + Math.floor(w / 2) - 1, 1, 3, PAL.crystalLight);
    p(x0 + Math.floor(w / 2) - 1, x0 + Math.floor(w / 2), 3, 1, PAL.crystalLight);
  }
  if (cracks >= 1) {
    grid(p, [
      '......x.........',
      '.....x..........',
      '.....xx.........',
      '......x....x....',
      '.......x..x.....',
      '.......xxx......',
      '........x.......',
      '.......x........',
      '......x.........',
    ], { x: PAL.crystalDark }, 0, 3);
  }
  if (cracks >= 2) {
    grid(p, [
      '..x..........x..',
      '...x........x...',
      '....x......x....',
      '.....x....x.....',
    ], { x: PAL.ink }, 0, 9);
  }
}

function shards(p, spread) {
  const pieces = [[2, 3], [11, 2], [6, 7], [3, 11], [12, 10], [8, 12], [5, 1], [13, 6]];
  pieces.forEach(([x, y], k) => {
    const dx = Math.round((x - 7.5) * spread * 0.25);
    const dy = Math.round((y - 7.5) * spread * 0.25);
    p(x + dx, y + dy, 2, 2, k % 2 ? PAL.crystal : PAL.crystalLight);
  });
}

function blockFrames() {
  return [
    sprite((p) => crystalBlock(p)),                             // 0 normale
    sprite((p) => crystalBlock(p, { scale: 0.35, flash: true })), // 1 creazione
    sprite((p) => crystalBlock(p, { scale: 0.65, flash: true })), // 2
    sprite((p) => crystalBlock(p, { scale: 0.9 })),             // 3
    sprite((p) => crystalBlock(p, { cracks: 2, flash: true })), // 4 distruzione
    sprite((p) => shards(p, 0)),                                // 5
    sprite((p) => crystalBlock(p, { cracks: 1, flash: true })), // 6 impatto testata
    sprite((p) => crystalBlock(p, { cracks: 1 })),              // 7 incrinato
    sprite((p) => shards(p, 1)),                                // 8 frammenti
  ];
}

function stoneBlock() {
  return sprite((p) => {
    p(0, 0, 16, 16, PAL.stoneDark);
    p(1, 1, 14, 14, PAL.stone);
    p(1, 1, 14, 1, PAL.stoneLight);
    p(1, 1, 1, 14, PAL.stoneLight);
    p(1, 7, 14, 1, PAL.stoneDark);
    p(8, 1, 1, 6, PAL.stoneDark);
    p(4, 8, 1, 7, PAL.stoneDark);
    p(11, 8, 1, 7, PAL.stoneDark);
    // runa incisa
    grid(p, ['.x.', 'xxx', '.x.', 'x.x'], { x: PAL.rune }, 2, 2);
    grid(p, ['x.x', '.x.', 'x.x'], { x: PAL.rune }, 6, 10);
  });
}

// ---------------------------------------------------------------------------
// Sigillo (18 fotogrammi: 0 fermo, 1..17 rotazione)
// ---------------------------------------------------------------------------
function sigilFrames() {
  const frames = [];
  for (let k = 0; k < 18; k++) {
    const angle = k === 0 ? 0 : (k / 17) * Math.PI * 4;
    const sx = Math.max(0.12, Math.abs(Math.cos(angle)));
    frames.push(sprite((p, g) => {
      const cx = 8;
      const cy = k === 0 ? 10 : 8;
      const r = 5;
      for (let y = -r; y <= r; y++) {
        for (let x = -r; x <= r; x++) {
          const d = Math.hypot(x, y);
          if (d > r + 0.3) continue;
          const xx = cx + Math.round(x * sx) - (x < 0 ? 1 : 0);
          let col = d > r - 1.2 ? PAL.goldDark : PAL.gold;
          if (d < 1.5) col = PAL.goldLight;
          if (Math.abs(x) === 0 && Math.abs(y) >= 2 && Math.abs(y) <= 3) col = PAL.goldDark;
          if (Math.abs(y) === 0 && Math.abs(x) >= 2 && Math.abs(x) <= 3) col = PAL.goldDark;
          p(xx, cy + y, 1, 1, col);
        }
      }
      if (k === 0) { p(6, 15, 4, 1, PAL.goldDark); }
    }));
  }
  return frames;
}

// ---------------------------------------------------------------------------
// Portale (0 chiuso, 1-2 semiaperto, 3 = chiuso, 4 aperto)
// ---------------------------------------------------------------------------
function portalFrame(open) {
  return sprite((p) => {
    // arco di pietra
    p(2, 3, 2, 13, PAL.arch);
    p(12, 3, 2, 13, PAL.arch);
    p(3, 1, 10, 2, PAL.arch);
    p(4, 0, 8, 1, PAL.archDark);
    p(2, 15, 12, 1, PAL.archDark);
    p(2, 3, 1, 13, PAL.archDark);
    p(13, 3, 1, 13, PAL.archDark);
    // gemma in chiave di volta
    p(7, 1, 2, 2, open > 0 ? PAL.gold : PAL.goldDark);
    // interno
    if (open === 0) {
      p(4, 3, 8, 12, PAL.archDark);
      grid(p, ['x..x', '.xx.', '.xx.', 'x..x'], { x: PAL.rune }, 6, 7);
    } else {
      p(4, 3, 8, 12, PAL.portalDark);
      const rings = open === 1 ? 1 : open === 2 ? 2 : 3;
      for (let r = 0; r < rings; r++) {
        const m = 1 + r * 1.5;
        p(4 + m, 3 + m, 8 - 2 * m, 12 - 2 * m, r % 2 ? PAL.portalLight : PAL.portal);
      }
      if (open >= 3) { p(7, 7, 2, 4, PAL.spark); p(6, 8, 4, 2, PAL.portalLight); }
    }
  });
}

// ---------------------------------------------------------------------------
// Nemici
// ---------------------------------------------------------------------------
function wispFrames() {
  const body = (p, phase, action) => {
    const bob = phase === 1 ? 1 : 0;
    // coda che ondeggia verso sinistra (guarda a destra)
    const tail = [[2, 9 + phase], [3, 8 + (phase % 2)], [4, 9 - (phase % 2)]];
    for (const [x, y] of tail) p(x, y + bob, 2, 2, PAL.wispDark);
    p(5, 7 + bob, 2, 4, PAL.wisp);
    // testa
    p(6, 3 + bob, 7, 8, PAL.wisp);
    p(7, 2 + bob, 5, 1, PAL.wisp);
    p(7, 11 + bob, 5, 1, PAL.wisp);
    p(8, 4 + bob, 4, 4, PAL.wispCore);
    p(10, 5 + bob, 1, 2, PAL.ink);
    p(12, 5 + bob, 1, 2, PAL.ink);
    if (action) {
      // soffio luminoso in avanti
      const len = action;
      p(13, 7 + bob, len, 1, PAL.spark);
      p(13, 6 + bob, Math.max(1, len - 1), 1, PAL.wisp);
      p(13, 8 + bob, Math.max(1, len - 1), 1, PAL.wisp);
    }
  };
  const fly = (flip) => [0, 1, 2].map((ph) => sprite((p) => body(p, ph, 0), flip));
  const act = (flip) => [0, 1, 2, 3].map((k) => sprite((p) => body(p, k % 3, [0, 1, 2, 3][k]), flip));
  return [fly(true), fly(false), act(true), act(false)];
}

function emberFrames() {
  const flame = (p, k, dim) => {
    const h = [9, 10, 8, 11][k];
    const sway = [0, 1, 0, -1][k];
    const base = 15;
    const outer = dim ? PAL.emberDim : PAL.emberDark;
    const mid = dim ? PAL.emberDark : PAL.ember;
    const core = dim ? PAL.ember : PAL.emberCore;
    const w = dim ? 6 : 8;
    const x0 = 8 - w / 2;
    p(x0, base - 3, w, 3, outer);
    p(x0 + 1, base - h + 2, w - 2, h - 3, outer);
    p(x0 + 1 + sway, base - h, w - 3, 3, outer);
    p(x0 + 1, base - h + 3, w - 2, h - 5, mid);
    p(x0 + 2 + sway, base - h + 1, w - 4, 2, mid);
    p(x0 + 2, base - 5, w - 4, 3, core);
    p(x0 + 3, base - 7, w - 6 || 1, 2, core);
    // occhi
    if (!dim) { p(6, base - 4, 1, 1, PAL.ink); p(9, base - 4, 1, 1, PAL.ink); }
    else { p(6, base - 3, 1, 1, PAL.ink); p(9, base - 3, 1, 1, PAL.ink); }
  };
  return [
    [0, 1, 2, 3].map((k) => sprite((p) => flame(p, k, false))),
    [0, 1, 2, 3].map((k) => sprite((p) => flame(p, k, true))),
  ];
}

function bruteFrames() {
  const body = (p, { legPhase = 0, arms = 'down', squash = 0 } = {}) => {
    const y0 = 3 + squash;
    // corpo di roccia
    p(3, y0 + 1, 10, 9 - squash, PAL.bruteDark);
    p(4, y0, 8, 10 - squash, PAL.brute);
    p(4, y0, 8, 2, PAL.bruteLight);
    p(5, y0 - 1, 5, 1, PAL.moss);
    p(7, y0 - 2, 2, 1, PAL.moss);
    // occhi luminosi (guarda a destra)
    p(9, y0 + 3, 2, 1, PAL.bruteEye);
    p(12, y0 + 3, 1, 1, PAL.bruteEye);
    p(9, y0 + 6, 4, 1, PAL.bruteDark); // bocca
    // crepe
    p(5, y0 + 5, 1, 2, PAL.bruteDark);
    p(6, y0 + 7, 1, 1, PAL.bruteDark);
    // braccia
    if (arms === 'down') { p(2, y0 + 4, 2, 5, PAL.bruteDark); p(12, y0 + 5, 2, 4, PAL.bruteDark); }
    if (arms === 'forward') { p(2, y0 + 4, 2, 4, PAL.bruteDark); p(12, y0 + 4, 4, 2, PAL.bruteDark); p(15, y0 + 3, 1, 4, PAL.brute); }
    if (arms === 'up') { p(2, y0 - 2, 2, 5, PAL.bruteDark); p(12, y0 - 2, 2, 5, PAL.bruteDark); p(2, y0 - 3, 2, 1, PAL.brute); p(12, y0 - 3, 2, 1, PAL.brute); }
    if (arms === 'slam') { p(11, y0 + 7, 5, 3, PAL.bruteDark); p(13, y0 + 10, 3, 1, PAL.bruteLight); }
    // gambe
    const ly = 13;
    const offs = [[0, 0], [1, -1], [0, 0], [-1, 1], [0, 0], [1, 0]][legPhase % 6];
    p(5 + offs[0], ly, 2, 3, PAL.bruteDark);
    p(9 + offs[1], ly, 2, 3, PAL.bruteDark);
  };
  const walk = (flip) => [0, 1, 2, 3, 4, 5].map((k) => sprite((p) => body(p, { legPhase: k }), flip));
  const run = (flip) => [0, 1, 2, 3, 4, 5].map((k) => sprite((p) => body(p, { legPhase: k + 1, arms: 'forward', squash: k % 2 }), flip));
  const act = (flip) => ['down', 'up', 'up', 'slam'].map((a, k) => sprite((p) => body(p, { arms: a, squash: k === 3 ? 1 : 0 }), flip));
  const fall = [sprite((p) => body(p, { arms: 'up' })), sprite((p) => body(p, { arms: 'up', legPhase: 1 }))];
  return [walk(true), walk(false), run(true), run(false), act(true), act(false), fall];
}

// ---------------------------------------------------------------------------
// Effetti (stesso ordine di VisualEffect.java)
// ---------------------------------------------------------------------------
function sparkBurst(p, k, dir) {
  // dir: 'down' | 'left' | 'right'; scintille contro una superficie dura
  const pts = k === 0
    ? [[0, 0], [2, -2], [2, 2], [4, 0]]
    : [[1, -3], [1, 3], [4, -1], [4, 1], [6, 0]];
  for (const [a, b] of pts) {
    let x;
    let y;
    if (dir === 'down') { x = 8 + b; y = 14 - a; }
    else if (dir === 'left') { x = 1 + a; y = 8 + b; }
    else { x = 14 - a; y = 8 + b; }
    p(x, y, 1, 1, k ? PAL.sparkWarm : PAL.spark);
  }
}

function puff(p, k, size) {
  const circles = [[8, 8, 3 + k], [5, 9, 2 + k * 0.6], [11, 9, 2 + k * 0.6], [8, 5, 2 + k * 0.5]];
  const scale = size / 16;
  for (const [cx, cy, r] of circles) {
    for (let y = -Math.ceil(r); y <= Math.ceil(r); y++) {
      for (let x = -Math.ceil(r); x <= Math.ceil(r); x++) {
        if (Math.hypot(x, y) > r) continue;
        const col = y > r / 3 ? PAL.puffShade : PAL.puff;
        p((cx + x) * scale, (cy + y) * scale, scale, scale, col);
      }
    }
  }
}

function star(p, big, k) {
  const c = 8;
  const len = big ? 6 : 3;
  const col = k ? PAL.sparkWarm : PAL.spark;
  p(c - len, c, len * 2 + 1, 1, col);
  p(c, c - len, 1, len * 2 + 1, col);
  if (big || k) {
    for (let d = 1; d <= (big ? 3 : 1); d++) {
      p(c - d, c - d, 1, 1, PAL.gold); p(c + d, c - d, 1, 1, PAL.gold);
      p(c - d, c + d, 1, 1, PAL.gold); p(c + d, c + d, 1, 1, PAL.gold);
    }
  }
  p(c - 1, c - 1, 3, 3, PAL.goldLight);
}

function ring(p, k, col) {
  const r = k ? 7 : 5;
  for (let a = 0; a < 32; a++) {
    const t = (a / 32) * Math.PI * 2;
    p(Math.round(8 + Math.cos(t) * r), Math.round(8 + Math.sin(t) * r), 1, 1, col);
  }
}

function fxFrames() {
  const two = (fn) => [0, 1].map((k) => sprite((p) => fn(p, k)));
  // Nuvola dell'eroe: il primo fotogramma e' 48x48, il secondo piu' grande
  // (disegnato 27/24 px piu' in alto a sinistra), il terzo intermedio.
  const heroPuff = [
    sprite((p) => puff(p, 0, 16)),
    (() => { const [c, g] = canvas(102, 96); drawPuffCentered(g, 51, 48, 30); return c; })(),
    (() => { const [c, g] = canvas(82, 76); drawPuffCentered(g, 41, 38, 22); return c; })(),
  ];
  return [
    [0, 1, 2].map((k) => sprite((p) => star(p, k === 2, k % 2))), // bonus (non usato)
    two((p, k) => sparkBurst(p, k, 'down')),
    two((p, k) => sparkBurst(p, k, 'left')),
    two((p, k) => sparkBurst(p, k, 'right')),
    two((p, k) => sparkBurst(p, k, 'left')),   // contro un nemico a sinistra
    two((p, k) => sparkBurst(p, k, 'right')),  // contro un nemico a destra
    [0, 1, 2, 3].map((k) => sprite((p) => puff(p, k * 0.7, 16))),
    heroPuff,
    two((p, k) => star(p, false, k)),
    two((p, k) => star(p, true, k)),
    two((p, k) => ring(p, k, PAL.portalLight)),
    two((p, k) => ring(p, k, PAL.goldLight)),
  ];
}

function drawPuffCentered(g, cx, cy, r) {
  const blobs = [[0, 0, 1], [-0.7, 0.2, 0.7], [0.7, 0.2, 0.7], [0, -0.6, 0.7], [-0.4, 0.6, 0.6], [0.4, 0.6, 0.6]];
  for (const [dx, dy, s] of blobs) {
    const rr = r * s;
    for (let y = -rr; y <= rr; y += S) {
      for (let x = -rr; x <= rr; x += S) {
        if (Math.hypot(x, y) > rr) continue;
        g.fillStyle = y > rr / 3 ? PAL.puffShade : PAL.puff;
        g.fillRect(Math.round((cx + dx * r + x) / S) * S, Math.round((cy + dy * r + y) / S) * S, S, S);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Sfondo e cornice
// ---------------------------------------------------------------------------
function background(w, h) {
  const [c, g] = canvas(w, h);
  g.fillStyle = PAL.bgMortar;
  g.fillRect(0, 0, w, h);
  const bw = 32;
  const bh = 16;
  for (let y = 0; y < h; y += bh) {
    const off = (y / bh) % 2 ? bw / 2 : 0;
    for (let x = -bw; x < w; x += bw) {
      g.fillStyle = PAL.bgBrick;
      g.fillRect(x + off + 1, y + 1, bw - 2, bh - 2);
      g.fillStyle = PAL.bg;
      g.fillRect(x + off + 1, y + bh - 4, bw - 2, 3);
    }
  }
  // qualche runa sbiadita sui mattoni
  g.fillStyle = '#2d2152';
  for (let k = 0; k < 18; k++) {
    const x = (k * 97) % (w - 20) + 6;
    const y = (k * 53) % (h - 20) + 6;
    g.fillRect(x, y, 3, 9);
    g.fillRect(x - 3, y + 3, 9, 3);
  }
  return c;
}

export function buildArt() {
  ART.hero = casterSet('hero');
  ART.hexer = casterSet('hexer');
  ART.block = blockFrames();
  ART.stone = stoneBlock();
  ART.sigil = sigilFrames();
  ART.portal = [portalFrame(0), portalFrame(1), portalFrame(2), portalFrame(0), portalFrame(3)];
  ART.wisp = wispFrames();
  ART.ember = emberFrames();
  ART.brute = bruteFrames();
  ART.fx = fxFrames();
  ART.background = background(15 * TILE, 12 * TILE);
  ART.lifeIcon = sprite((p) => drawCaster(p, casterPalette('hero'), {}), false);
}
