import { CanvasTexture, SRGBColorSpace } from 'three';

/** Drawn interfaces with made-up data. They show what each system does without showing a client's screen. */
type C = CanvasRenderingContext2D;
type Painter = (c: C, w: number, h: number) => void;

const NIGHT = '#101720';
const PANEL = '#1b2531';
const PAPER = '#f7f6f1';
const INK = '#16130d';
const YELLOW = '#ffc629';
const RED = '#f0441f';
const GREEN = '#35c27a';
const BLUE = '#3b82f6';
const GREY = '#7d8b99';

const box = (c: C, x: number, y: number, w: number, h: number, fill: string, r = 12) => {
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
};
const text = (c: C, s: string, x: number, y: number, size: number, fill: string, display = false) => {
  c.fillStyle = fill;
  c.font = display ? `${size}px Tanker, Impact, sans-serif` : `600 ${size}px Switzer, system-ui, sans-serif`;
  c.fillText(s, x, y);
};
const line = (c: C, points: number[][], stroke: string, width: number, dash: number[] = []) => {
  c.strokeStyle = stroke;
  c.lineWidth = width;
  c.lineJoin = c.lineCap = 'round';
  c.setLineDash(dash);
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
  c.setLineDash([]);
};
const dot = (c: C, x: number, y: number, r: number, fill: string) => {
  c.fillStyle = fill;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
};
const fill = (c: C, w: number, h: number, color: string) => box(c, 0, 0, w, h, color, 0);

/** The benches of an open pit, seen from above. */
function pit(c: C, x: number, y: number, size: number, shades: string[]) {
  shades.forEach((shade, i) => {
    const s = size * (1 - i / (shades.length + 0.6));
    c.fillStyle = shade;
    c.beginPath();
    for (let a = 0; a <= 48; a++) {
      const t = (a / 48) * Math.PI * 2;
      const r = s * (1 + 0.1 * Math.sin(t * 3 + 1) + 0.05 * Math.cos(t * 5));
      c.lineTo(x + Math.cos(t) * r * 1.35, y + Math.sin(t) * r * 0.9);
    }
    c.fill();
  });
}
const PIT_DARK = ['#1d2a35', '#263644', '#304353', '#3b5163', '#2a3a48'];
const PIT_EARTH = ['#8a7355', '#9c8261', '#ae9370', '#bfa582', '#8f7859'];

function marker(c: C, x: number, y: number, color: string, label: string) {
  dot(c, x, y, 26, `${color}44`);
  dot(c, x, y, 14, color);
  box(c, x + 24, y - 21, 96, 42, '#0b1016dd', 8);
  text(c, label, x + 36, y + 10, 26, '#fff');
}

const ROUTE = [[430, 640], [520, 560], [640, 590], [760, 500], [730, 390], [850, 300], [1010, 330], [1130, 220]];

const map: Painter = (c, w, h) => {
  fill(c, w, h, '#16212b');
  pit(c, 800, 420, 400, PIT_DARK);
  line(c, ROUTE, '#ffffff2e', 30);
  line(c, ROUTE.slice(0, 6), YELLOW, 8);
  marker(c, 850, 300, YELLOW, 'DT 11');
  marker(c, 520, 560, GREEN, 'DT 12');
  marker(c, 1010, 520, GREEN, 'DT 13');
  marker(c, 1060, 180, RED, 'DT 17');
  box(c, 0, 0, 330, h, NIGHT, 0);
  [['DT 11', '34 km/h', YELLOW], ['DT 12', '21 km/h', GREEN], ['DT 13', '28 km/h', GREEN], ['DT 17', '62 km/h', RED], ['DT 19', '0 km/h', GREY]].forEach(([n, v, k], i) => {
    box(c, 24, 28 + i * 122, 282, 104, PANEL);
    dot(c, 58, 80 + i * 122, 12, k);
    text(c, n, 88, 72 + i * 122, 32, '#fff');
    text(c, v, 88, 110 + i * 122, 26, k);
  });
};

const control: Painter = (c, w, h) => {
  fill(c, w, h, '#0b1016');
  pit(c, 640, 440, 470, PIT_DARK);
  line(c, [[120, 700], [330, 610], [520, 640], [700, 500], [660, 380], [820, 280], [1160, 160]], '#ffffff3a', 34);
  [[330, 610, GREEN], [520, 640, YELLOW], [700, 500, GREEN], [660, 380, GREEN], [820, 280, YELLOW], [1000, 220, RED], [420, 430, GREEN], [930, 520, GREEN]].forEach(([x, y, k], i) => marker(c, x as number, y as number, k as string, `DT ${i + 11}`));
  [['48', GREEN], ['12', YELLOW], ['3', RED]].forEach(([n, k], i) => {
    box(c, 36 + i * 176, 32, 156, 116, '#101922ee');
    dot(c, 68 + i * 176, 90, 13, k);
    text(c, n, 96 + i * 176, 112, 62, '#fff', true);
  });
};

const idle: Painter = (c, w, h) => {
  fill(c, w, h, '#7b8a4f');
  pit(c, 660, 420, 500, PIT_EARTH);
  for (const [x, y, r, k] of [[430, 480, 150, '#f0441f'], [860, 300, 110, '#ffb01f'], [760, 600, 80, '#ffd95a'], [1050, 480, 90, '#ffb01f']] as const) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `${k}ee`);
    g.addColorStop(1, `${k}00`);
    dot(c, x, y, r, g as unknown as string);
  }
  [['A', '42 min', 430, 480], ['B', '18 min', 860, 300], ['C', '9 min', 760, 600]].forEach(([z, m, x, y]) => {
    box(c, (x as number) - 90, (y as number) - 36, 180, 72, INK);
    text(c, `${z}  ${m}`, (x as number) - 72, (y as number) + 11, 32, '#fff');
  });
};

const fade = (c: C, x0: number, y0: number, x1: number, y1: number, ...colors: string[]) => {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  colors.forEach((k, i) => g.addColorStop(i / (colors.length - 1), k));
  return g;
};

/** The road camera: a haul road with a loaded truck ahead. */
function road(c: C, x: number, y: number, w: number, h: number) {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.translate(x, y);
  const area = (points: number[][], paint: string | CanvasGradient) => {
    c.fillStyle = paint;
    c.beginPath();
    points.forEach(([px, py]) => c.lineTo(px * w, py * h));
    c.fill();
  };
  area([[0, 0], [1, 0], [1, 0.5], [0, 0.5]], fade(c, 0, 0, 0, h * 0.45, '#8fb2c9', '#e9dcc3'));
  area([[0, 0.3], [0.12, 0.27], [0.2, 0.33], [0.32, 0.34], [0.42, 0.42], [1, 0.42], [1, 1], [0, 1]], fade(c, 0, h * 0.3, 0, h, '#b59a74', '#7f6849'));
  area([[1, 0.22], [0.86, 0.25], [0.78, 0.32], [0.66, 0.34], [0.58, 0.42], [1, 0.62]], '#a1865f');
  area([[0.45, 0.42], [0.57, 0.42], [1.1, 1], [-0.12, 1]], fade(c, 0, h * 0.42, 0, h, '#a08a6b', '#6a5a45'));
  for (const s of [-1, 1]) area([[0.5 + s * 0.02, 0.44], [0.5 + s * 0.03, 0.44], [0.5 + s * 0.32, 1], [0.5 + s * 0.2, 1]], '#5a4b3955');
  const [cx, cy, u] = [w * 0.52, h * 0.47, h * 0.012];
  c.fillStyle = '#0004';
  c.beginPath();
  c.ellipse(cx, cy + u * 8.6, u * 13, u * 1.6, 0, 0, Math.PI * 2);
  c.fill();
  for (const s of [-1, 1]) box(c, cx + s * u * 6 - u * 2.8, cy + u * 1.5, u * 5.6, u * 7, '#1b1b1d', u * 1.4);
  c.fillStyle = '#29282b';
  c.beginPath();
  c.ellipse(cx, cy - u * 6.5, u * 8.5, u * 4, 0, Math.PI, 0);
  c.fill();
  c.fillStyle = fade(c, 0, cy - u * 7, 0, cy + u * 4, '#ffc02e', '#cf8b0c');
  c.beginPath();
  c.roundRect(cx - u * 10, cy - u * 7, u * 20, u * 9, [u, u, u * 3, u * 3]);
  c.fill();
  c.strokeStyle = '#4ade80';
  c.lineWidth = 5;
  c.strokeRect(cx - u * 13, cy - u * 13, u * 26, u * 24);
  c.restore();
}

/** The cab camera: an infrared view of the driver with the points the model tracks. */
function driver(c: C, x: number, y: number, w: number, h: number, alarm: boolean) {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.translate(x + w * 0.47, y);
  const u = h / 100;
  const oval = (cx: number, cy: number, rx: number, ry: number, paint: string | CanvasGradient, from = 0, to = Math.PI * 2) => {
    c.fillStyle = paint;
    c.beginPath();
    c.ellipse(cx * u, cy * u, rx * u, ry * u, 0, from, to);
    c.fill();
  };
  c.fillStyle = fade(c, -w / 2, 0, w / 2, h, '#2b3137', '#454d54', '#23282d');
  c.fillRect(-w, 0, w * 2, h);
  box(c, 38 * u, 8 * u, 70 * u, 44 * u, '#8b969e', 6 * u);
  box(c, -36 * u, 22 * u, 72 * u, 90 * u, '#363d43', 18 * u);
  c.fillStyle = fade(c, -40 * u, 0, 40 * u, 0, '#59626a', '#8f9aa2', '#5f686f');
  c.beginPath();
  c.roundRect(-40 * u, 74 * u, 80 * u, 50 * u, 20 * u);
  c.fill();
  line(c, [[-22 * u, 76 * u], [20 * u, 104 * u]], '#23282c', 6 * u);
  for (const s of [-1, 1]) line(c, [[s * 27 * u, 76 * u], [s * 25 * u, 104 * u]], '#e8edf0', 4 * u);
  box(c, -8 * u, 58 * u, 16 * u, 22 * u, '#87898a', 6 * u);
  oval(0, 47, 16.5, 21, fade(c, -16 * u, 0, 16 * u, 0, '#8d8f90', '#c3c4c3', '#8a8c8d'));
  oval(0, 33, 20.5, 19, fade(c, -20 * u, 0, 20 * u, 0, '#b9bfc3', '#f3f5f6', '#adb4b9'), Math.PI, 0);
  box(c, -23 * u, 31 * u, 46 * u, 4.4 * u, '#dfe4e7', 2.2 * u);
  const tint = alarm ? '#ff6a4a' : '#4ade80';
  for (const s of [-1, 1]) {
    line(c, [[s * 11 * u, 41 * u], [s * 7.5 * u, 39.6 * u], [s * 4 * u, 40.6 * u]], '#4b4d4e', 1.3 * u);
    if (alarm) line(c, [[s * 10.5 * u, 46 * u], [s * 7.5 * u, 47.2 * u], [s * 4.5 * u, 46 * u]], '#2a2b2c', 1.1 * u);
    else {
      oval(s * 7.5, 46, 3.1, 1.5, '#e3e5e5');
      oval(s * 7.5, 46, 1.6, 1.5, '#1d1e1f');
    }
    for (const [px, py] of [[11.5, 46], [7.5, 43.8], [3.6, 46], [7.5, 48.4], [15, 52], [11, 61], [4.5, 58.5], [2.4, 53]]) oval(s * px, py, 0.75, 0.75, tint);
  }
  line(c, [[0, 47 * u], [-1.4 * u, 52.6 * u], [1.4 * u, 53 * u]], '#7a7c7d', 0.9 * u);
  line(c, [[-4.5 * u, 58.5 * u], [0, 59.4 * u], [4.5 * u, 58.5 * u]], '#5d5f60', 1.2 * u);
  oval(0, 67.5, 0.75, 0.75, tint);
  // Corner marks around the face.
  for (const sx of [-1, 1])
    for (const sy of [0, 1]) {
      const [ex, ey, dy] = [sx * 27 * u, (sy ? 73 : 10) * u, sy ? -1 : 1];
      line(c, [[ex - sx * 9 * u, ey], [ex, ey], [ex, ey + dy * 9 * u]], tint, 1.6 * u);
    }
  c.restore();
}

const cams: Painter = (c, w, h) => {
  fill(c, w, h, '#06090c');
  const [cw, ch] = [w / 2 - 15, h / 2 - 15];
  road(c, 10, 10, cw, ch);
  driver(c, w / 2 + 5, 10, cw, ch, true);
  road(c, w / 2 + 5, h / 2 + 5, cw, ch);
  driver(c, 10, h / 2 + 5, cw, ch, false);
  [[24, 24], [w / 2 + 19, 24], [24, h / 2 + 19], [w / 2 + 19, h / 2 + 19]].forEach(([x, y], i) => {
    box(c, x, y, 118, 46, '#000a', 8);
    dot(c, x + 24, y + 23, 9, RED);
    text(c, `CH ${i + 1}`, x + 42, y + 33, 26, '#fff');
  });
};

const face: Painter = (c, w, h) => {
  fill(c, w, h, NIGHT);
  driver(c, 0, 0, 860, h, true);
  [['Eyes', '0.93', RED], ['Yawn', '0.12', GREEN], ['Phone', '0.04', GREEN]].forEach(([k, v, color], i) => {
    box(c, 890, 30 + i * 180, 360, 156, PANEL);
    text(c, k, 918, 82 + i * 180, 34, '#c4ced8');
    text(c, v, 918, 158 + i * 180, 66, '#fff', true);
    box(c, 1070, 120 + i * 180, 150, 24, '#0003', 12);
    box(c, 1070, 120 + i * 180, 150 * Number(v), 24, color, 12);
  });
  box(c, 890, 580, 360, 190, RED);
  text(c, 'ALARM', 930, 710, 104, '#fff', true);
};

const safety: Painter = (c, w, h) => {
  fill(c, w, h, NIGHT);
  driver(c, 24, 24, 740, 480, true);
  box(c, 24, 526, 740, 250, PANEL);
  for (let i = 0; i < 58; i++) {
    const a = 14 + Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.31)) * 130;
    box(c, 50 + i * 12, 652 - a / 2, 7, a, i < 34 ? GREEN : '#46586a', 3);
  }
  [RED, YELLOW, RED, GREEN, GREEN].forEach((k, i) => {
    box(c, 790, 24 + i * 152, 466, 134, i ? PANEL : '#3a2320');
    dot(c, 836, 91 + i * 152, 18, k);
    text(c, `DT 1${i + 1}`, 878, 84 + i * 152, 38, '#fff');
    box(c, 878, 104 + i * 152, [250, 200, 280, 170, 220][i], 14, '#5b6c7d', 7);
  });
};

const payload: Painter = (c, w, h) => {
  fill(c, w, h, '#0d1217');
  text(c, '87.4', 70, 330, 300, '#fff', true);
  text(c, 't', 610, 330, 130, YELLOW, true);
  box(c, 70, 390, 1140, 90, PANEL, 20);
  box(c, 70, 390, 1140 * 0.87, 90, YELLOW, 20);
  [18, 21, 19, 17, 12].forEach((n, i) => {
    box(c, 70 + i * 232, 760 - n * 10, 208, n * 10, i === 4 ? YELLOW : '#3c4d5e');
    text(c, String(n), 90 + i * 232, 750 - n * 10 - 14 + 0, 44, '#fff');
  });
};

const haul: Painter = (c, w, h) => {
  fill(c, w, h, PAPER);
  ['DT 11', 'DT 12', 'DT 13', 'DT 14', 'DT 15', 'DT 16'].forEach((n, r) => {
    const y = 50 + r * 122;
    text(c, n, 40, y + 58, 38, INK);
    line(c, [[40, y + 100], [w - 40, y + 100]], '#dcd9ce', 3);
    let x = 190 + ((r * 53) % 90);
    for (let i = 0; x < w - 200; i++) {
      const len = 130 + ((r * 37 + i * 61) % 110);
      box(c, x, y + 12, len, 66, [BLUE, YELLOW, GREEN][(r + i) % 3], 10);
      text(c, `${82 + ((r * 7 + i * 5) % 14)} t`, x + 18, y + 57, 32, (r + i) % 3 === 1 ? INK : '#fff');
      x += len + 18 + ((i * 29) % 40);
    }
  });
};

const support: Painter = (c, w, h) => {
  fill(c, w, h, '#e8eadf');
  pit(c, 700, 400, 380, ['#d8d3c2', '#cbc4af', '#beb59c', '#b1a78b']);
  const track = [[140, 660], [330, 560], [470, 600], [640, 470], [820, 500], [930, 340], [1120, 280]];
  line(c, track, '#ffffff', 26);
  line(c, track, BLUE, 12, [4, 26]);
  track.forEach(([x, y], i) => dot(c, x, y, i === 6 ? 26 : 12, i === 6 ? RED : BLUE));
  box(c, 60, 690, 1160, 80, INK, 20);
  box(c, 200, 724, 980, 12, '#575349', 6);
  box(c, 200, 724, 640, 12, YELLOW, 6);
  dot(c, 840, 730, 20, YELLOW);
  c.fillStyle = '#fff';
  c.beginPath();
  c.moveTo(108, 708);
  c.lineTo(108, 752);
  c.lineTo(146, 730);
  c.fill();
};

const harvest: Painter = (c, w, h) => {
  fill(c, w, h, '#2f5a36');
  const shades = ['#4d8a4c', '#6aa957', '#97c45f', '#e2c74b', '#d98a35'];
  for (let r = 0; r < 5; r++) {
    for (let i = 0; i < 8; i++) {
      const [x, y] = [24 + i * 155, 24 + r * 153];
      box(c, x, y, 143, 141, shades[(i * 3 + r * 7 + i * r) % 5], 8);
      for (let k = 0; k < 9; k++) dot(c, x + 26 + (k % 3) * 45, y + 26 + Math.floor(k / 3) * 45, 11, '#1f422855');
    }
  }
  line(c, [[0, 482], [640, 482], [640, 176], [w, 176]], '#f2e6c8', 18);
  marker(c, 400, 482, YELLOW, 'DT 14');
  marker(c, 900, 176, RED, 'DT 18');
};

const terminal: Painter = (c, w, h) => {
  fill(c, w, h, '#0c0f12');
  c.font = '600 34px ui-monospace, Menlo, monospace';
  const rows = [['0CF00400', 'F0 7D 8A 28 23', '1,125 rpm'], ['18FEF100', 'F3 00 1A 00 00', '26 km/h'], ['18FEEE00', '7A 5F 00 2D FF', '82 °C'], ['18FEFC17', 'FF 9C FF FF FF', '62 %'], ['0CF00300', 'D1 4B 32 FF FF', '50 %'], ['18FEF200', '2C 01 00 02 FF', '15 L/h'], ['18FEE900', '10 27 00 00 FF', '5,000 L']];
  rows.forEach(([a, b, d], i) => {
    const y = 90 + i * 104;
    c.fillStyle = GREY;
    c.fillText(a, 50, y);
    c.fillStyle = '#d5dde4';
    c.fillText(b, 300, y);
    c.fillStyle = i % 2 ? GREEN : YELLOW;
    c.fillText(d, 850, y);
  });
};

const trips: Painter = (c, w, h) => {
  fill(c, w, h, NIGHT);
  for (let i = 0; i < 90; i++) dot(c, 60 + i * 13, 190 + Math.sin(i * 0.23) * 90 + Math.sin(i * 1.9) * 26, 6, '#8fa2b4');
  const smooth = Array.from({ length: 60 }, (_, i) => [60 + i * 19.7, 480 + Math.sin(i * 0.35) * 70]);
  line(c, smooth, GREEN, 14);
  let x = 60;
  [[260, GREEN], [90, YELLOW], [330, GREEN], [60, YELLOW], [290, GREEN], [100, YELLOW]].forEach(([len, k]) => {
    box(c, x, 650, len as number, 80, k as string, 10);
    x += (len as number) + 8;
  });
};

const flow = (ends: string[]): Painter => (c, w, h) => {
  fill(c, w, h, NIGHT);
  const ys = ends.map((_, i) => ((i + 1) * h) / (ends.length + 1));
  ys.forEach((y, i) => {
    line(c, [[250, h / 2], [520, h / 2]], YELLOW, 8);
    line(c, [[760, h / 2], [880, h / 2], [880, y], [960, y]], GREEN, 8);
    box(c, 960, y - 62, 270, 124, PANEL, 18);
    text(c, ends[i], 990, y + 14, 38, '#fff');
    line(c, [[1168, y], [1182, y + 14], [1206, y - 16]], GREEN, 9);
  });
  box(c, 60, h / 2 - 80, 210, 160, RED, 24);
  text(c, '!', 146, h / 2 + 48, 130, '#fff', true);
  box(c, 510, h / 2 - 110, 260, 220, YELLOW, 28);
  [0, 1, 2].forEach((i) => box(c, 550, h / 2 - 66 + i * 50, 180, 28, INK, 14));
};

const bridges: Painter = (c, w, h) => {
  fill(c, w, h, NIGHT);
  ['GPS', 'CAN', 'CAM'].forEach((a, i) => {
    const y = 150 + i * 250;
    line(c, [[260, y], [520, y], [760, 150 + ((i + 1) % 3) * 250], [1000, 150 + ((i + 1) % 3) * 250]], [YELLOW, GREEN, BLUE][i], 14);
    box(c, 50, y - 70, 220, 140, PANEL, 20);
    text(c, a, 88, y + 22, 62, '#fff', true);
    box(c, 990, y - 70, 240, 140, PANEL, 20);
    text(c, ['SQL', 'API', 'MQTT'][i], 1024, y + 22, 62, '#fff', true);
  });
};

const office: Painter = (c, w, h) => {
  fill(c, w, h, PAPER);
  box(c, 0, 0, 300, h, '#12694a', 0);
  [0, 1, 2, 3, 4].forEach((i) => box(c, 40, 60 + i * 84, 220, 48, i === 1 ? YELLOW : '#ffffff33'));
  box(c, 340, 36, 900, 84, '#fff', 42);
  c.strokeStyle = INK;
  c.lineWidth = 7;
  c.beginPath();
  c.arc(392, 76, 17, 0, 7);
  c.stroke();
  line(c, [[405, 89], [420, 104]], INK, 7);
  for (let i = 0; i < 5; i++) {
    const y = 156 + i * 124;
    box(c, 340, y, 900, 106, '#fff');
    box(c, 366, y + 18, 56, 70, ['#b9dcff', '#ffd9cf', '#d5f0df'][i % 3], 6);
    [34, 52].forEach((d) => line(c, [[378, y + d], [410, y + d]], INK, 4));
    box(c, 452, y + 28, 330 - (i % 3) * 60, 18, INK, 9);
    box(c, 452, y + 62, 460 - (i % 2) * 120, 14, '#b5b1a4', 7);
    box(c, 1060, y + 30, 150, 46, i % 2 ? '#d5f0df' : '#ffe9ad', 23);
  }
};

/* Phone screens, drawn upright. */
const record: Painter = (c, w, h) => {
  fill(c, w, h, PAPER);
  box(c, 0, 0, w, 420, '#f6b8c4', 0);
  box(c, 150, 130, 340, 210, INK, 28);
  box(c, 190, 172, 160, 84, '#f7f6f1', 8);
  [0, 1, 2].forEach((i) => dot(c, 400 + i * 28, 214, 9, [GREEN, YELLOW, BLUE][i]));
  text(c, 'DT 11', 44, 520, 96, INK, true);
  box(c, 430, 452, 166, 62, GREEN, 31);
  line(c, [[486, 484], [504, 502], [540, 464]], '#fff', 10);
  [['IMEI', '•••• 4821'], ['SIM', '•••• 0937'], ['GPS', '34 km/h']].forEach(([k, v], i) => {
    const y = 566 + i * 104;
    box(c, 44, y, w - 88, 88, '#fff', 16);
    text(c, k, 72, y + 56, 34, '#77736a');
    text(c, v, 300, y + 56, 36, INK);
  });
  [30, 60, 90].forEach((n, i) => {
    box(c, 44 + i * 190, 900, 172, 150, i ? '#fff' : YELLOW, 18);
    text(c, String(n), 76 + i * 190, 1006, 92, INK, true);
  });
  box(c, 44, 1090, w - 88, 108, INK, 54);
  text(c, 'OK', 270, 1172, 74, '#fff', true);
};

const invite: Painter = (c, w, h) => {
  fill(c, w, h, '#4a1622');
  c.strokeStyle = '#e2b866';
  c.lineWidth = 6;
  c.beginPath();
  c.roundRect(50, 50, w - 100, h - 100, 270);
  c.stroke();
  for (const x of [278, 362]) {
    c.lineWidth = 16;
    c.beginPath();
    c.arc(x, 380, 78, 0, 7);
    c.stroke();
  }
  text(c, 'R & J', 196, 690, 150, '#f6e6c4', true);
  box(c, 150, 1000, 340, 100, '#e2b866', 50);
  text(c, 'RSVP', 248, 1074, 70, '#4a1622', true);
  [0, 1, 2].forEach((i) => dot(c, 270 + i * 50, 830, 12, '#e2b866'));
};

const phoneCam: Painter = (c, w, h) => {
  fill(c, w, h, NIGHT);
  road(c, 24, 100, w - 48, 380);
  driver(c, 24, 500, w - 48, 380, false);
  [RED, GREEN, YELLOW].forEach((k, i) => {
    box(c, 24, 910 + i * 116, w - 48, 98, PANEL);
    dot(c, 74, 959 + i * 116, 16, k);
    text(c, `DT 1${i + 1}`, 116, 972 + i * 116, 38, '#fff');
  });
};

/** A question to the fleet assistant, the tool it called, and the answer. */
const ask: Painter = (c, w, h) => {
  fill(c, w, h, PAPER);
  box(c, 110, 130, w - 146, 116, BLUE, 40);
  text(c, 'Where is DT 12?', 156, 204, 50, '#fff');
  box(c, 36, 280, 470, 74, '#e4e1d7', 37);
  dot(c, 78, 317, 13, GREEN);
  text(c, 'get_vehicle_position', 108, 329, 34, INK);
  c.save();
  c.beginPath();
  c.roundRect(36, 388, w - 72, 560, 40);
  c.clip();
  fill(c, w, h, '#16212b');
  pit(c, 340, 660, 330, PIT_DARK);
  line(c, [[60, 900], [170, 800], [290, 770], [330, 650], [460, 600]], YELLOW, 14);
  marker(c, 460, 600, YELLOW, 'DT 12');
  c.restore();
  box(c, 36, 984, w - 72, 190, INK, 40);
  text(c, '38 km/h', 80, 1106, 104, '#fff', true);
  dot(c, 540, 1078, 18, GREEN);
};

const WIDE = { map, control, idle, cams, face, safety, payload, haul, support, harvest, terminal, trips, alarm: flow(['Site A', 'Site B', 'Site C']), bridges, office };
const TALL = { ask, record, invite, phoneCam };
export type WideScreen = keyof typeof WIDE;
export type TallScreen = keyof typeof TALL;

function paint(painter: Painter, w: number, h: number) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  painter(canvas.getContext('2d')!, w, h);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export const wideScreen = (id: WideScreen) => paint(WIDE[id], 1280, 800);
export const tallScreen = (id: TallScreen) => paint(TALL[id], 640, 1250);
