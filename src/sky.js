// The animated view, drawn on one canvas: clouds are stations, the sun (by night the moon) is the volume, below lies a small town.
// Plain JavaScript on purpose: React only hands over the state (see Sky.tsx). #noc, #dzien or the name of a surprise in the address forces it.
import { HEART } from "./heart";

const REST = 60000; // how long the town keeps moving with the radio off
/** What is written on a cloud: the name without "Radio", in two lines when long. */
export function caption(name) {
  const short =
      name
        .replace(/\bradio\b/gi, "")
        .replace(/\s+/g, " ")
        .trim() || name,
    text = short.length > 26 ? short.slice(0, 25).trim() + "…" : short,
    words = text.split(" ");
  if (text.length < 11 || words.length < 2) return [text];
  let best = [text],
    size = Infinity;
  for (let i = 1; i < words.length; i++) {
    const two = [words.slice(0, i).join(" "), words.slice(i).join(" ")],
      w = Math.max(two[0].length, two[1].length);
    if (w <= size) {
      size = w;
      best = two;
    }
  }
  return best;
}
const tint_ = (c) => document.querySelector('meta[name="theme-color"]')?.setAttribute("content", c);

export function createSky(root, { ios, onTap, onFavourite, onVolume }) {
  let stirred = 0;
  const S = [],
    known = []; // every station seen so far keeps its number; `known` are those on the list now
  const BLUE = "#1b6fe0",
    TAU = Math.PI * 2,
    $ = (n) => root.querySelector(`[data-part="${n}"]`),
    clouds = $("clouds"),
    hearts = $("hearts"),
    cv = $("field"),
    g = cv.getContext("2d");
  const life = new AbortController(),
    listen = (target, name, f, o) => target.addEventListener(name, f, { ...o, signal: life.signal });
  const calm = matchMedia("(prefers-reduced-motion:reduce)"),
    heart = new Path2D(HEART),
    beat = [];
  let cur = -1,
    mode = "stopped",
    favs = new Set(),
    vol = -1,
    searching = false,
    aside = false;

  /* ---------- stations: a tap on a cloud plays it, a tap on the playing one stops it ---------- */
  function add({ id, name }) {
    const i = S.length,
      button = (kind, into) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "sky-" + kind;
        b.dataset.i = i;
        into.append(b);
        return b;
      };
    S.push({ id, name, c: caption(name) });
    home.push({ x: 0, y: 0, k: 1, vx: 0, vy: 0, sw: 0, f: 0, wait: 0, out: true });
    button("cloud", clouds).textContent = name;
    button("heart", hearts).setAttribute("aria-label", "Ulubiona: " + name);
    return i;
  }
  function marks() {
    [...hearts.children].forEach((b, k) => {
      b.hidden = home[k].out || (k !== cur && !favs.has(k));
      b.setAttribute("aria-pressed", favs.has(k));
    });
    [...clouds.children].forEach((b, k) => {
      b.toggleAttribute("aria-current", k === cur);
      b.setAttribute("aria-label", (k === cur && active() ? "Zatrzymaj: " : "Włącz: ") + S[k].name + (favs.has(k) ? ", ulubiona" : ""));
    });
  }
  const active = () => mode === "connecting" || mode === "playing";
  listen(hearts, "click", (e) => {
    const b = e.target.closest("button");
    if (b) {
      beat[b.dataset.i] = 1;
      onFavourite(S[b.dataset.i].id);
    }
  });
  listen(clouds, "click", (e) => {
    const b = e.target.closest("button");
    if (b) {
      home[b.dataset.i].hop = 1;
      surprise(+b.dataset.i);
      onTap(S[b.dataset.i].id);
      wake();
    }
  });
  /** Takes over what the app knows. The first call also builds the whole scene. */
  function update({ stations, current, status, favourites, volume, search, clear }) {
    const number = (s) => {
        const i = S.findIndex((o) => o.id === s.id);
        return i < 0 ? add(s) : i;
      },
      before_ = cur,
      crew_ = crew + "",
      opened = search !== searching,
      moved = clear !== aside,
      first = !W;
    known.splice(0, known.length, ...stations.map(number));
    cur = current ? number(current) : known[0];
    favs = new Set(favourites.map(number));
    mode = status;
    searching = search;
    aside = clear;
    if (volume !== vol) {
      vol = volume;
      east = ios ? 0.7 : volume;
      if (volume) before = volume;
    }
    if (first) size();
    else {
      if (opened || moved) places();
      gather();
      if (opened || moved || cur !== before_ || crew + "" !== crew_) arrange();
      if (opened && search) scare();
    }
    marks();
    stir();
  }

  /* ---------- the sky ---------- */
  let CW = 150,
    HZ = 100,
    slots = []; // CW: width of a cloud, HZ: the horizon
  const home = [];
  /* Clockwise, so that neighbours stay neighbours when the sky turns. The first place is the middle. */
  const WIDE = [
      [0.5, 0.47],
      [0.585, 0.245],
      [0.75, 0.28],
      [0.92, 0.25],
      [0.87, 0.47],
      [0.7, 0.51],
      [0.77, 0.69],
      [0.23, 0.69],
      [0.3, 0.51],
      [0.13, 0.47],
      [0.08, 0.25],
      [0.25, 0.28],
      [0.415, 0.245],
    ],
    TALL = [
      [0.5, 0.44],
      [0.5, 0.195],
      [0.815, 0.21],
      [0.765, 0.325],
      [0.815, 0.64],
      [0.5, 0.67],
      [0.185, 0.645],
      [0.235, 0.32],
      [0.185, 0.205],
    ];
  /** When the search opens, the clouds bolt to the far left edge and huddle there like frightened sheep. */
  const panel = () => (W < 640 ? W - CW * 0.9 : Math.min(420, W * 0.5));
  let fear = 0,
    bolt = -9e9;
  function places() {
    const list = W > H ? WIDE : TALL,
      N = list.length;
    if (!searching) {
      slots = list.map(([x, y], i) => ({ x: x * W, y: y * H + (i ? SAFE * 0.5 : 0), k: i ? 1 : 1.42 }));
      /* The forecast takes the middle: a wide sky parts to the sides, a tall one up and down. */
      if (aside)
        slots = slots.map(({ x, y }, i) =>
          W > H
            ? { x: x < W / 2 || !i ? x * 0.3 : W - (W - x) * 0.3, y, k: 0.75 }
            : { x: W / 2 + (x - W / 2 || (i % 2 ? 1 : -1) * W * 0.12) * 1.25, y: y < H / 2 ? HZ + CW * (0.12 + (i % 3) * 0.16) : H - CW * (0.2 + (i % 3) * 0.2), k: 0.7 },
        );
      return;
    }
    const cols = W < 640 ? 2 : 3,
      k = W < 640 ? 0.6 : 0.74,
      w = CW * k,
      rows = Math.ceil(N / cols),
      mid = HZ + (TY_() - HZ) * 0.5;
    slots = list.map((_, n) => {
      const c = (n + (N >> 1)) % N,
        row = Math.floor(c / cols),
        col = c % cols;
      return {
        x: w * (0.27 + col * 0.6 + (row % 2) * 0.14 + (rnd(n + 3) - 0.5) * 0.12),
        y: mid + (row - (rows - 1) / 2 + (col % 2) * 0.4 + (rnd(n + 9) - 0.5) * 0.25) * Math.min(w * 0.58, ((TY_() - HZ) * 0.92) / rows),
        k: k * (n ? 0.92 + rnd(n + 5) * 0.16 : 1.12),
      };
    });
  }
  const TY_ = () => H * 0.68,
    gallop = () => Math.max(150, W * 0.36);
  /** The fright itself: a jump on the spot, a moment of horror, then one after another they run for it. */
  function scare() {
    if (calm.matches) return;
    bolt = performance.now();
    home.forEach((h, i) => {
      if (h.out) return;
      h.wait = 0.55 + rnd(i + (bolt % 97)) * 0.95;
      h.pace = 0.75 + rnd(i * 3 + (bolt % 89)) * 0.5;
      h.vx = h.vy = 0;
      h.hop = 1;
    });
  }
  function layout() {
    const wide = W > H;
    CW = wide ? Math.min(W * 0.135, H * 0.23, 210) : Math.min(W * 0.315, H * 0.15, 220);
    HZ = H * (wide ? 0.16 : 0.135);
    root.style.setProperty("--sky-horizon", HZ + "px");
    root.style.setProperty("--sky-panel", panel() + "px");
    places();
    puff = null;
    gather();
    arrange(true);
  }
  let crew = [];
  /** A small sky has room for nine clouds: favourites go first, the rest wait in the list. The playing one always gets a place. */
  function gather() {
    const all = [...known].sort((a, b) => favs.has(b) - favs.has(a) || known.indexOf(a) - known.indexOf(b)),
      old = crew;
    crew = all.slice(0, slots.length);
    if (!crew.includes(cur)) crew[Math.min(crew.length, slots.length - 1)] = cur;
    crew.sort((a, b) => a - b);
    home.forEach((h, i) => {
      h.out = !crew.includes(i);
      if (!h.out && !old.includes(i)) Object.assign(h, { x: W / 2, y: HZ, k: 0.2, vx: 0, vy: 0 });
    });
    marks();
  }
  /** The playing station takes the middle, the others move round to the places left. */
  function arrange(now) {
    home.forEach((h, i) => {
      if (h.out) {
        h.t = h;
        return;
      }
      const n = (crew.indexOf(i) - crew.indexOf(cur) + crew.length) % crew.length;
      Object.assign(h, { t: slots[n], wait: now || calm.matches ? 0 : n * 0.035 });
      if (now || calm.matches) Object.assign(h, { x: h.t.x, y: h.t.y, k: h.t.k, vx: 0, vy: 0 });
    });
    docks();
    wake();
  }
  const HX = 0.36,
    HY = 0.2; // the heart sits on the upper right shoulder of a cloud
  function docks() {
    home.forEach((h, i) => {
      clouds.children[i].hidden = h.out;
      Object.assign(clouds.children[i].style, {
        width: CW * h.k + "px",
        height: CW * h.k * 0.56 + "px",
        translate: `${(h.x - (CW * h.k) / 2).toFixed(1)}px ${(h.y - CW * h.k * 0.28).toFixed(1)}px`,
      });
      const q = Math.max(24, Math.min(44, CW * h.k * 0.4));
      Object.assign(hearts.children[i].style, {
        width: q + "px",
        height: q + "px",
        translate: `${(h.x + CW * h.k * HX - q / 2).toFixed(1)}px ${(h.y - CW * h.k * HY - q / 2).toFixed(1)}px`,
      });
    });
  }
  /** One step of the springs that carry the clouds; returns true while any is on its way. */
  function drift(dt) {
    let busy = false;
    const e = dt / 1000;
    for (const h of home) {
      if (h.out) continue;
      if (h.wait > 0) {
        h.wait -= e;
        busy = true;
        continue;
      }
      const ax = h.t.x - h.x,
        ay = h.t.y - h.y;
      if (Math.abs(ax) + Math.abs(ay) + Math.abs(h.vx) + Math.abs(h.vy) < 0.4 && Math.abs(h.t.k - h.k) < 0.003) {
        h.x = h.t.x;
        h.y = h.t.y;
        h.k = h.t.k;
        h.vx = h.vy = 0;
        continue;
      }
      busy = true;
      /* Frightened clouds run on legs: a steady pace one can follow with the eye, in a zigzag. */
      if (searching && !calm.matches) {
        const d = Math.hypot(ax, ay) || 1,
          top = gallop() * (h.pace ?? 1),
          v = Math.min(top, d * 3.5),
          z = Math.sin(performance.now() / 210 + h.t.y) * top * 0.5 * Math.min(1, d / 140),
          f = 1 - Math.exp(-e * 8);
        h.vx += ((ax / d) * v - (ay / d) * z - h.vx) * f;
        h.vy += ((ay / d) * v + (ax / d) * z - h.vy) * f;
        h.x += h.vx * e;
        h.y += h.vy * e;
        h.k += (h.t.k - h.k) * (1 - Math.exp(-dt / 900));
        continue;
      }
      for (let i = 0; i < 4; i++) {
        const q = e / 4;
        h.vx += ((h.t.x - h.x) * 34 - h.vx * 8.6) * q;
        h.vy += ((h.t.y - h.y) * 34 - h.vy * 8.6) * q;
        h.x += h.vx * q;
        h.y += h.vy * q;
      }
      h.k += (h.t.k - h.k) * (1 - Math.exp(-dt / 190));
    }
    if (busy) docks();
    return busy;
  }
  /* ---------- volume: the sun, by night the moon. It slides along the sky only: farther right is louder and bigger, a tap mutes it. ---------- */
  let grip = null,
    before = 0.5,
    size_ = 0.5,
    east = 0.7,
    night = false,
    said = -9e9;
  const PAD = () => Math.max(34, HZ * 0.42),
    RIGHT = () => W - PAD() - 124,
    sunX = () => PAD() + east * (RIGHT() - PAD()); // the right end leaves room for the two buttons
  function setVol(v) {
    vol = Math.round(Math.max(0, Math.min(1, v)) * 100) / 100;
    if (vol) before = vol;
    onVolume(vol);
    wake();
  }
  /* iPhone sets its volume with the side buttons only, there the sun just moves the shadows. */
  function moveSun(f) {
    east = Math.max(0, Math.min(1, f));
    if (ios) wake();
    else {
      said = performance.now();
      setVol(east);
    }
  }
  {
    const sp = $("note");
    listen(sp, "pointerdown", (e) => {
      if (e.button) return;
      e.preventDefault();
      grip = { x: e.clientX, dx: sunX() - e.clientX, moved: false };
      sp.setPointerCapture(e.pointerId);
      wake();
    });
    listen(sp, "pointermove", (e) => {
      if (!grip) return;
      if (!grip.moved && Math.abs(e.clientX - grip.x) < 6) return;
      grip.moved = true;
      moveSun((e.clientX + grip.dx - PAD()) / (RIGHT() - PAD()));
    });
    listen(sp, "pointerup", () => {
      if (grip && !grip.moved && !ios) setVol(vol ? 0 : before);
      else if (grip && !vol) before = 0.5;
      grip = null;
      wake();
    });
    listen(sp, "pointercancel", () => {
      grip = null;
      wake();
    });
    listen(sp, "wheel", (e) => moveSun(east - Math.sign(e.deltaY) * 0.04), { passive: true });
  }
  /** After sunset? Worked out for the middle of Poland, where these stations come from. #noc and #dzien force it. */
  function dark(d = new Date()) {
    if (location.hash === "#noc") return true;
    if (location.hash === "#dzien") return false;
    const n = (d - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5,
      dec = -0.409 * Math.cos((TAU * (n + 10)) / 365),
      half = (Math.acos(-Math.tan(0.909) * Math.tan(dec)) * 12) / Math.PI;
    return Math.abs(d.getUTCHours() + d.getUTCMinutes() / 60 - 10.7) > half;
  }
  function dusk() {
    if (W && dark() !== night) resize();
  }
  const clock_ = setInterval(dusk, 60000);
  listen(window, "hashchange", dusk);

  /* ---------- the canvas ---------- */
  let W,
    H,
    D = 1,
    Q = 2,
    amp = 0,
    frame = 0,
    last = 0,
    slow = 0,
    weak = false,
    level = 0.6,
    goal = 0.6,
    tx = 0,
    ty = 0,
    px = 0,
    py = 0;
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)),
    mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k),
    css = (c) => `rgb(${c.map(Math.round)})`,
    BLACK = [12, 12, 20];
  function size() {
    night = dark();
    root.classList.toggle("sky-night", night);
    tint_(night ? "#0c1738" : "#5fb2f7");
    W = innerWidth;
    H = innerHeight;
    D = Math.min(devicePixelRatio || 1, Q);
    cv.width = W * D;
    cv.height = H * D;
    wipe();
    layout();
    build();
  }
  /* ---------- flat lettering: every glyph is baked once into one atlas, so letters can move on their own ---------- */
  const atlas = document.createElement("canvas"),
    ag = atlas.getContext("2d"),
    ink = new Map();
  let shelf = [0, 0, 0],
    epoch = 0;
  atlas.width = atlas.height = 2048;
  function wipe() {
    ag.setTransform(1, 0, 0, 1, 0, 0);
    ag.clearRect(0, 0, 2048, 2048);
    ink.clear();
    shelf = [0, 0, 0];
    epoch++;
  }
  const FONT = (z) => `800 ${z}px Anybody, Inter, sans-serif`;
  const VY = 0.62;
  const HALO = "halo";
  function glyph(c, z, front) {
    /* front: a colour, or HALO for the pale rim that keeps the title readable over the land. */
    const key = [c, z, front].join();
    let q = ink.get(key);
    if (q) return q;
    const f = Math.min(D, 230 / z);
    ag.font = FONT(z);
    const adv = ag.measureText(c).width,
      pad = z * 0.14,
      w = adv + pad * 2,
      h = z * 1.5,
      pw = Math.ceil(w * f) + 2,
      ph = Math.ceil(h * f) + 2,
      b = z * 1.12;
    if (shelf[0] + pw > 2048) {
      shelf[0] = 0;
      shelf[1] += shelf[2];
      shelf[2] = 0;
    }
    if (shelf[1] + ph > 2048) wipe();
    const [x, y] = shelf;
    shelf[0] += pw;
    shelf[2] = Math.max(shelf[2], ph);
    ag.save();
    ag.setTransform(f, 0, 0, f, x, y);
    ag.beginPath();
    ag.rect(0, 0, w, h);
    ag.clip();
    ag.font = FONT(z);
    if (front === HALO) {
      ag.lineJoin = "round";
      ag.lineWidth = z * 0.26;
      ag.strokeStyle = "#fff";
      ag.strokeText(c, pad, b);
    } else {
      ag.fillStyle = front;
      ag.fillText(c, pad, b);
    }
    ag.restore();
    q = { x, y, pw, ph, w, adv, b, f };
    ink.set(key, q);
    return q;
  }
  const ease = (k) => {
      k = Math.max(0, Math.min(1, k)) - 1;
      return 1 + 2.4 * k * k * k + 1.4 * k * k;
    },
    rnd = (i) => {
      const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
      return v - Math.floor(v);
    };
  /** o: front colour, size factor k, alpha, loose (letters come apart), wave. */
  function letters(text, cx, base, z, o) {
    const k = o.k ?? 1,
      loose = o.loose ?? 0,
      chars = [...text];
    /* A full atlas is wiped and started again, so letters cut before that are cut once more. */
    let L, was;
    do {
      was = epoch;
      L = chars.map((c) => glyph(c, z, o.front));
    } while (was !== epoch);
    let u = -L.reduce((a, q) => a + q.adv, 0) / 2;
    const set = L.map((q, i) => {
      const c = u + q.adv / 2;
      u += q.adv;
      return {
        q,
        x: cx + c * k + loose * (rnd(i + 3) - 0.5) * z * 1.5,
        y: base - z * 0.36 * k + loose * (rnd(i + 5) - 0.5) * z * 1.3 - (o.wave ? Math.sin(o.wave[0] * 3.4 - i * 0.55) * o.wave[1] : 0),
        t: loose * (rnd(i + 9) - 0.5) * 1.5,
        al: o.alpha ?? 1,
      };
    }).filter((e) => e.q.adv && e.al);
    for (const { q, x, y, t, al } of set) {
      g.globalAlpha = al;
      const co = D * k * Math.cos(t),
        si = D * k * Math.sin(t);
      g.setTransform(co, si, -si, co, D * x, D * y);
      g.drawImage(atlas, q.x, q.y, q.pw, q.ph, -q.w / 2, z * 0.36 - q.b, q.pw / q.f, q.ph / q.f);
    }
    g.setTransform(D, 0, 0, D, 0, 0);
    g.globalAlpha = 1;
  }
  const NAVY = "#0f2a52";

  /** What is going on, under the cloud in the middle. While the radio plays there is nothing to say. */
  function lettering(t, A) {
    const text = mode === "connecting" ? "Łączenie…" : mode === "error" ? "Stacja nie odpowiada" : "";
    if (!text || searching || aside) return;
    const h = home[cur],
      z = W < 700 || H < 520 ? 17 : 24;
    for (const front of [HALO, NAVY]) letters(text, h.cx, h.cy + CW * h.k * 0.27 + z * 1.8, z, { front, wave: calm.matches ? null : [t / 1000, 2] });
  }

  /* ---------- clouds: balls of mist lit from the upper left, baked once per size ---------- */
  let puff = null;
  const BASE = [
    [-0.36, 0.07, 0.115],
    [0.37, 0.06, 0.12],
    [-0.22, -0.05, 0.16],
    [0.24, -0.04, 0.16],
    [0.03, -0.11, 0.2],
    [-0.28, 0.1, 0.13],
    [0.27, 0.1, 0.13],
    [-0.1, 0.08, 0.165],
    [0.11, 0.09, 0.165],
  ];
  /* Every station has a cloud of its own: another summit, other shoulders, sometimes a tuft more. The middle stays full, the name lies there. */
  const shapes = [],
    shape = (i) =>
      (shapes[i] ??= (() => {
        const q = (k) => rnd(i * 13 + k + 4),
          side = i % 2 ? 1 : -1,
          top = side * (0.02 + q(1) * 0.13),
          p = BASE.map(([x, y, s], k) =>
            k === 4
              ? [top, -0.1 - q(2) * 0.035, 0.17 + q(3) * 0.045]
              : k > 6
                ? [x, y, s]
                : [x * (0.86 + q(k + 10) * 0.2), y + (q(k + 20) - 0.5) * 0.045, s * (0.8 + q(k + 30) * 0.42)],
          );
        if (i % 3 !== 1) p.splice(2, 0, [-side * (0.1 + q(5) * 0.1), -0.1 - q(6) * 0.04, 0.1 + q(7) * 0.05]);
        if (i % 3 === 2) p.push([side * (0.39 + q(8) * 0.03), 0.12, 0.07 + q(9) * 0.02]);
        return { p, top };
      })());
  function bake() {
    const k = CW * 1.32 * D,
      make = (f) => {
        const c = document.createElement("canvas");
        c.width = k * 1.2;
        c.height = k * 0.8;
        const q = c.getContext("2d");
        q.translate(k * 0.6, k * 0.42);
        f(q);
        return c;
      };
    const tint = (i, hi, mid, low, edge, under) =>
      make((q) => {
        for (const [x, y, r] of shape(i).p) {
          const l = q.createRadialGradient((x - r * 0.35) * k, (y - r * 0.5) * k, r * 0.1 * k, x * k, y * k, r * 1.04 * k);
          l.addColorStop(0, "#ffffff");
          l.addColorStop(0.5, hi);
          l.addColorStop(0.82, mid);
          l.addColorStop(1, low);
          q.fillStyle = l;
          q.beginPath();
          q.arc(x * k, y * k, r * k, 0, TAU);
          q.fill();
        }
        /* A soft bright middle joins the balls into one body and gives the name a clean ground. */
        const m = q.createRadialGradient(0, 0.06 * k, 0, 0, 0.06 * k, 0.36 * k);
        m.addColorStop(0, `rgb(${edge}/.95)`);
        m.addColorStop(0.6, `rgb(${edge}/.8)`);
        m.addColorStop(1, `rgb(${edge}/0)`);
        q.globalCompositeOperation = "source-atop";
        q.save();
        q.scale(1, 0.5);
        q.fillStyle = m;
        q.fillRect(-k, -k, 2 * k, 2 * k);
        q.restore();
        const b = q.createLinearGradient(0, 0.08 * k, 0, 0.25 * k);
        b.addColorStop(0, `rgb(${under}/0)`);
        b.addColorStop(1, `rgb(${under}/.5)`);
        q.fillStyle = b;
        q.fillRect(-k, -k, 2 * k, 2 * k);
      });
    const dark = make((q) => {
      q.scale(1, 0.7);
      const l = q.createRadialGradient(0, 0, 0.1 * k, 0, 0, 0.5 * k);
      l.addColorStop(0, "rgb(16 60 120/.34)");
      l.addColorStop(0.65, "rgb(16 60 120/.2)");
      l.addColorStop(1, "rgb(16 60 120/0)");
      q.fillStyle = l;
      q.fillRect(-k, -k, 2 * k, 2 * k);
    });
    const sizes = [];
    puff = {
      white: [],
      body: (i) =>
        (puff.white[i] ??= night
          ? tint(i, "#dfe8fb", "#a9bbe4", "#6a7fb8", "226 234 252", "52 70 130")
          : tint(i, "#f7fbff", "#d9eafc", "#a9cdf3", "255 255 255", "88 150 220")),
      gold: [],
      grey: [],
      storm: (i) => (puff.grey[i] ??= tint(i, "#c3cfdf", "#93a5bf", "#5d7597", "214 223 235", "50 72 106")),
      sun: (i) => (puff.gold[i] ??= tint(i, "#ffefa6", "#ffdc66", "#eeb02c", "255 238 160", "226 140 20")),
      dark,
      size: (i) =>
        (sizes[i] ??= ((ag.font = FONT(100)), Math.min(CW * (S[i].c[1] ? 0.135 : 0.2), ...S[i].c.map((l) => (CW * 72) / ag.measureText(l).width)))),
    };
  }
  const NOTE = new Path2D(
    "M.005 -.5L.08 -.5C.1 -.31 .38 -.25 .29 .09C.285 -.05 .2 -.13 .08 -.16L.08 .33C.08 .43 -.03 .5 -.15 .5C-.26 .5 -.33 .44 -.33 .365C-.33 .27 -.22 .195 -.105 .195C-.065 .195 -.025 .205 .005 .22Z",
  );
  /** The sun or the moon: a glowing ball. The surprise "slonce" puts its shades on. */
  function sun(t, A, dt) {
    const still = calm.matches;
    size_ += (vol - size_) * (still ? 1 : 1 - Math.exp(-dt / 90));
    const cool = fx && fx.name === "slonce" ? pulse(t - fx.t, 0, fx.T) : 0,
      x = sunX(),
      y = HZ * 0.48,
      s = still ? 0 : t / 1000,
      R = HZ * (0.2 + 0.14 * size_) * (1 + A * level * 0.1 + cool * 0.28),
      hit = Math.max(52, R * 2.5);
    Object.assign($("note").style, {
      width: hit + "px",
      height: hit + "px",
      translate: `${(x - hit / 2).toFixed(1)}px ${(y - hit / 2).toFixed(1)}px`,
    });
    const tell = !ios && (grip?.moved || t - said < 900),
      mute = vol < 0.005 && !ios && !tell,
      glow = g.createRadialGradient(x, y, R * 0.6, x, y, R * (night ? 3.4 : 4.4));
    glow.addColorStop(0, night ? "rgb(214 226 255/.5)" : "rgb(255 236 150/.85)");
    glow.addColorStop(0.35, night ? "rgb(170 196 255/.16)" : "rgb(255 226 130/.3)");
    glow.addColorStop(1, "rgb(255 230 150/0)");
    g.fillStyle = glow;
    g.fillRect(x - R * 4.4, y - R * 4.4, R * 8.8, R * 8.8);
    pose(x, y, R, night ? -0.2 : 0, () => {
      if (!night && !mute) {
        g.save();
        g.rotate(s * 0.25);
        for (let a = 0; a < 14; a++) {
          g.rotate(TAU / 14);
          g.fillStyle = a % 2 ? "#ffb938" : "#ffd75a";
          g.beginPath();
          g.moveTo(-0.15, -1.1);
          g.lineTo(0, -1.36 - (a % 2 ? 0.1 : 0) - A * level * 0.22);
          g.lineTo(0.15, -1.1);
          g.fill();
        }
        g.restore();
      }
      const q = g.createRadialGradient(-0.35, -0.4, 0.08, 0, 0, 1);
      (night ? ["#ffffff", "#e9eefb", "#b3c0de"] : mute ? ["#fffdf0", "#f3e6b8", "#d9c27c"] : ["#fffbe0", "#ffdb4d", "#f59a1b"]).forEach((c, i) =>
        q.addColorStop(i ? i * 0.5 : 0, c),
      );
      g.fillStyle = q;
      g.beginPath();
      g.arc(0, 0, 1, 0, TAU);
      g.fill();
      if (night)
        for (const [a, b, c] of [
          [0.35, -0.35, 0.2],
          [-0.3, 0.3, 0.26],
          [0.4, 0.42, 0.14],
          [-0.5, -0.25, 0.12],
          [0.02, -0.62, 0.1],
        ]) {
          dot(a, b, c, c * 0.92, "rgb(120 138 180/.45)");
          dot(a + c * 0.14, b + c * 0.16, c * 0.82, c * 0.74, "rgb(214 222 242/.7)");
        }
      if (cool) {
        g.globalAlpha = cool;
        g.translate(0, (cool - 1) * 0.8);
        g.fillStyle = "#14233f";
        g.beginPath();
        g.roundRect(-0.78, -0.36, 0.66, 0.42, 0.14);
        g.roundRect(0.12, -0.36, 0.66, 0.42, 0.14);
        g.rect(-0.2, -0.3, 0.4, 0.08);
        g.fill();
        g.fillStyle = "rgb(255 255 255/.55)";
        g.fillRect(-0.66, -0.28, 0.2, 0.07);
        g.fillRect(0.24, -0.28, 0.2, 0.07);
        g.strokeStyle = night ? "#5b6a92" : "#b4540a";
        g.lineCap = "round";
        g.lineWidth = 0.09;
        g.beginPath();
        g.arc(0, 0.1, 0.46, 0.25, Math.PI - 0.25);
        g.stroke();
        g.globalAlpha = 1;
      }
      if (mute) {
        g.lineCap = "round";
        g.strokeStyle = NAVY;
        g.lineWidth = 0.2;
        g.beginPath();
        g.moveTo(-0.34, -0.34);
        g.lineTo(0.34, 0.34);
        g.moveTo(0.34, -0.34);
        g.lineTo(-0.34, 0.34);
        g.stroke();
        g.lineCap = "butt";
      }
    });
    /* While it is being moved, the ball says how loud it is. */
    if (tell) {
      g.font = FONT(Math.max(13, R * 0.6));
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillStyle = night ? NAVY : "#6b3000";
      g.fillText(Math.round(vol * 100) + "%", x, y + 1);
      g.textAlign = "left";
      g.textBaseline = "alphabetic";
    }
    return tell || Math.abs(vol - size_) > 0.004;
  }
  /* ---------- surprises: each tap sets off one, a few seconds long. Every particle is a pure function of time, so nothing is stored. ---------- */
  const ALL = { deszcz: 4200, snieg: 5200, grad: 4200, tecza: 4200, pioruny: 3600, pegazy: 5200, slonce: 4600, kaczki: 4800, wiatr: 3600, ufo: 4600 };
  let fx = null,
    bag = [];
  /** Rises to 1 after `from`, falls back to 0 before `to`; milliseconds. */
  const pulse = (e, from, to) => Math.max(0, Math.min(1, (e - from) / 400, (to - e) / 500));
  function surprise(i) {
    /* No repeats until all have been seen. With reduced motion only a still rainbow shows up. */
    if (!bag.length) bag = Object.keys(ALL).sort(() => Math.random() - 0.5);
    const asked = location.hash.slice(1),
      name = calm.matches ? "tecza" : ALL[asked] ? asked : bag.pop();
    fx = { name, i, t: performance.now() + (calm.matches ? 0 : 150), T: ALL[name], seed: (Math.random() * 900) | 0 };
    if (calm.matches)
      setTimeout(() => {
        fx = null;
        wake();
      }, 3000);
  }
  const dot = (x, y, a, b, c, turn = 0) => {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, y, Math.max(0, a), Math.max(0, b), turn, 0, TAU);
    g.fill();
  };
  function pose(x, y, k, turn, f) {
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    g.scale(k, k);
    f();
    g.restore();
  }
  /** Calls back for everything that falls out of the cloud: x, height, seconds after landing (negative while falling), ground level, number. */
  function fall(n, e, h, speed, pull, f) {
    const w = CW * h.k * 0.72,
      y0 = h.cy + CW * h.k * 0.1;
    for (let p = 0; p < n; p++) {
      const q = (k) => rnd(p * 7 + k + fx.seed),
        a = (e - q(1) * fx.T * 0.62) / 1000;
      if (a < 0) continue;
      const ground = Math.min(H - 6, y0 + CW * 0.55 + q(2) * (H - y0) * 0.75),
        d = ground - y0,
        land = pull ? (Math.sqrt(speed * speed + 2 * pull * d) - speed) / pull : d / speed;
      f(h.cx + (q(3) - 0.5) * w, a < land ? y0 + speed * a + 0.5 * pull * a * a : ground, a - land, ground, p, q);
    }
  }
  /** Height above the ground after landing, in three shrinking bounces. */
  const bounce = (u, top, d) => {
    for (let k = 0; k < 3; k++) {
      if (u < d) return top * (1 - ((2 * u) / d - 1) ** 2);
      u -= d;
      top *= 0.35;
      d *= 0.6;
    }
    return 0;
  };
  function duck() {
    dot(0, 0.08, 0.5, 0.34, "#f7b500");
    dot(-0.03, 0.04, 0.46, 0.3, "#ffd83a");
    dot(-0.45, -0.1, 0.16, 0.1, "#ffd83a", 0.7);
    dot(0.3, -0.34, 0.27, 0.26, "#ffd83a");
    dot(-0.06, 0.06, 0.24, 0.15, "#f9c21a", -0.25);
    dot(0.6, -0.3, 0.16, 0.075, "#ff7a1a");
    dot(0.38, -0.41, 0.055, 0.065, "#14233f");
    dot(0.4, -0.43, 0.02, 0.02, "#fff");
    dot(0.2, -0.44, 0.09, 0.05, "rgb(255 255 255/.7)", -0.5);
  }
  function pegasus(flap, run) {
    const EDGE = "#3f6fb0",
      limb = (x, y, a) => {
        const kx = x + Math.sin(a) * 0.17,
          ky = y + Math.cos(a) * 0.17,
          fx_ = kx + Math.sin(a - 0.7) * 0.15,
          fy = ky + Math.cos(a - 0.7) * 0.15;
        for (const [c, w] of [
          [EDGE, 0.095],
          ["#ffffff", 0.06],
        ]) {
          g.strokeStyle = c;
          g.lineWidth = w;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(kx, ky);
          g.lineTo(fx_, fy);
          g.stroke();
        }
        dot(fx_, fy, 0.04, 0.035, "#f2b233");
      };
    const wing = (c, turn) => {
      g.save();
      g.translate(0.06, -0.1);
      g.rotate(turn);
      g.fillStyle = c;
      g.strokeStyle = EDGE;
      g.lineWidth = 0.022;
      g.beginPath();
      g.moveTo(0.1, 0.02);
      g.bezierCurveTo(0.08, -0.3, -0.12, -0.56, -0.46, -0.62);
      g.quadraticCurveTo(-0.34, -0.5, -0.42, -0.45);
      g.quadraticCurveTo(-0.28, -0.38, -0.36, -0.3);
      g.quadraticCurveTo(-0.22, -0.25, -0.29, -0.16);
      g.quadraticCurveTo(-0.16, -0.12, -0.16, 0.02);
      g.closePath();
      g.fill();
      g.stroke();
      g.restore();
    };
    g.lineCap = g.lineJoin = "round";
    wing("#cfe0f7", flap * 0.8 + 0.35);
    g.lineWidth = 0.1;
    ["#ff7eb6", "#b98cff", "#6fd3ff"].forEach((c, i) => {
      g.strokeStyle = c;
      g.beginPath();
      g.moveTo(-0.28, -0.06 + i * 0.03);
      g.bezierCurveTo(-0.45, -0.2 + i * 0.08, -0.5, 0.06 + i * 0.07, -0.68, -0.04 + i * 0.09 + Math.sin(run + i) * 0.03);
      g.stroke();
    });
    limb(0.2, 0.1, Math.sin(run) * 0.9 + 0.35);
    limb(-0.22, 0.1, Math.sin(run + 2.4) * 0.9);
    g.strokeStyle = EDGE;
    g.lineWidth = 0.21;
    g.beginPath();
    g.moveTo(0.2, -0.04);
    g.lineTo(0.4, -0.34);
    g.stroke();
    dot(0, 0, 0.335, 0.185, EDGE);
    dot(0.51, -0.37, 0.155, 0.095, EDGE, 0.35);
    g.strokeStyle = "#ffffff";
    g.lineWidth = 0.17;
    g.beginPath();
    g.moveTo(0.2, -0.04);
    g.lineTo(0.4, -0.34);
    g.stroke();
    dot(0, 0, 0.315, 0.165, "#ffffff");
    dot(0.51, -0.37, 0.135, 0.077, "#ffffff", 0.35);
    dot(-0.02, 0.07, 0.24, 0.08, "#e3edfb");
    g.fillStyle = "#ffffff";
    g.strokeStyle = EDGE;
    g.lineWidth = 0.02;
    g.beginPath();
    g.moveTo(0.37, -0.42);
    g.lineTo(0.38, -0.57);
    g.lineTo(0.46, -0.45);
    g.fill();
    g.stroke();
    [
      [0.13, -0.2, "#6fd3ff"],
      [0.2, -0.31, "#b98cff"],
      [0.28, -0.42, "#ff7eb6"],
      [0.37, -0.48, "#ffb84d"],
    ].forEach(([x, y, c], i) => dot(x + Math.sin(run + i) * 0.012, y, 0.09, 0.06, c, -0.7));
    limb(0.14, 0.12, Math.sin(run + 1) * 0.9 + 0.35);
    limb(-0.16, 0.12, Math.sin(run + 3.6) * 0.9);
    wing("#f4f8ff", flap * 0.8);
    dot(0.5, -0.39, 0.02, 0.026, "#14233f");
    dot(0.6, -0.335, 0.011, 0.011, EDGE);
  }
  /** One frame of the running surprise, behind the cloud or in front of it. Returns true while it lasts. */
  function weather(t, front) {
    if (!fx) return false;
    const still = calm.matches,
      e = still ? fx.T / 2 : t - fx.t,
      h = home[fx.i],
      { name, T } = fx,
      u = CW * h.k,
      cx = h.cx,
      cy = h.cy;
    if (e > T) {
      if (front) fx = null;
      return false;
    }
    if (e < 0) return true;
    const show_ = pulse(e, 0, T),
      s = e / 1000;
    g.save();
    g.globalAlpha = 1;
    g.lineCap = g.lineJoin = "round";
    if (!front) {
      if (name === "deszcz") {
        fall(170, e, h, CW * 2.2, CW * 5, (x, y, u2, gy) => {
          if (u2 < 0) {
            g.strokeStyle = "#2f7fe0";
            g.lineWidth = 3;
            g.beginPath();
            g.moveTo(x, y - CW * 0.13);
            g.lineTo(x, y);
            g.stroke();
          } else if (u2 < 0.4) {
            g.globalAlpha = 1 - u2 / 0.4;
            g.strokeStyle = "#2f7fe0";
            g.lineWidth = 2;
            g.beginPath();
            g.ellipse(x, gy, 4 + u2 * 55, 2 + u2 * 24, 0, 0, TAU);
            g.stroke();
            g.globalAlpha = 1;
          }
        });
      }
      if (name === "snieg")
        fall(70, e, h, CW * 0.75, 0, (x, y, u2, gy, p, q) => {
          const z = CW * (0.035 + q(4) * 0.04),
            sway = u2 < 0 ? Math.sin(s * 2 + p) * CW * 0.12 : Math.sin((s - u2) * 2 + p) * CW * 0.12;
          g.globalAlpha = show_;
          pose(x + sway * (1 + q(5)), y, z, u2 < 0 ? s * (q(6) - 0.5) * 3 + p : p, () => {
            for (const [c, w] of [
              ["#5f9be0", 0.55],
              ["#ffffff", 0.3],
            ]) {
              g.strokeStyle = c;
              g.lineWidth = w;
              g.beginPath();
              for (let a = 0; a < 3; a++) {
                const c_ = Math.cos((a * Math.PI) / 3),
                  s_ = Math.sin((a * Math.PI) / 3);
                g.moveTo(-c_, -s_);
                g.lineTo(c_, s_);
              }
              g.stroke();
            }
          });
        });
      if (name === "grad")
        fall(46, e, h, CW * 2, CW * 7, (x, y, u2, gy, p, q) => {
          const z = CW * (0.03 + q(4) * 0.035),
            hop = u2 > 0 ? bounce(u2, CW * 0.4, 0.42) : 0,
            side = u2 > 0 ? (q(5) - 0.5) * CW * 0.7 * Math.min(u2, 0.9) : 0;
          g.globalAlpha = u2 > 1.1 ? Math.max(0, 1 - (u2 - 1.1) * 2.5) : 1;
          dot(x + side, gy + z * 0.8, z * 1.1, z * 0.4, "rgb(16 60 120/.18)");
          dot(x + side, y - hop, z, z, "#6d9fd6");
          dot(x + side - z * 0.12, y - hop - z * 0.12, z * 0.84, z * 0.84, "#e9f4ff");
          dot(x + side - z * 0.3, y - hop - z * 0.35, z * 0.3, z * 0.25, "#ffffff");
        });
      if (name === "kaczki")
        fall(15, e, h, CW * 1.2, CW * 5, (x, y, u2, gy, p, q) => {
          const z = CW * (0.19 + q(4) * 0.1),
            hop = u2 > 0 ? bounce(u2, CW * 0.7, 0.6) : 0,
            side = (q(5) - 0.5) * CW * 1.5 * Math.max(0, Math.min(u2, 1.2)),
            flip = q(6) < 0.5 ? -1 : 1;
          g.globalAlpha = u2 > 1.5 ? Math.max(0, 1 - (u2 - 1.5) * 3) : 1;
          dot(x + side, gy + z * 0.36, z * 0.45, z * 0.12, "rgb(16 60 120/.2)");
          pose(x + side, y - hop, z, u2 < 0 ? Math.sin(s * 5 + p) * 0.5 : Math.sin(u2 * 9) * 0.22 * Math.max(0, 1.4 - u2), () => {
            g.scale(flip, 1);
            duck();
          });
          if (p % 3 === 0 && u2 > 0 && u2 < 0.8)
            letters("KWA!", Math.max(34, Math.min(W - 34, x + side)), y - hop - z * 0.75 - u2 * 18, 15, {
              front: NAVY,
              alpha: Math.min(1, (0.8 - u2) * 4),
            });
        });
      if (name === "tecza") {
        const grow = still ? 1 : ease(e / 1300) * 0.999,
          y0 = cy + u * 0.2;
        g.globalAlpha = 0.92 * show_;
        g.lineCap = "butt";
        ["#f25c6e", "#ff9f43", "#ffd93b", "#5ecb74", "#3fb3f2", "#5a6ff0", "#a565e8"].forEach((c, j) => {
          g.strokeStyle = c;
          g.lineWidth = u * 0.052;
          g.beginPath();
          g.arc(cx, y0, u * (0.92 - j * 0.05), Math.PI, Math.PI * (1 + Math.max(0.001, Math.min(1, grow))));
          g.stroke();
        });
      }
      /* Three bolts in as many seconds and only a soft local glow: no flashing screen. */
      if (name === "pioruny")
        [250, 1350, 2500].forEach((b, j) => {
          const a = 1 - (e - b) / 520;
          if (a < 0 || a > 1) return;
          let x = cx + (j - 1) * u * 0.22,
            y = cy + u * 0.12;
          const pts = [[x, y]];
          for (let k = 0; k < 7; k++) {
            x += (rnd(fx.seed + j * 9 + k) - 0.5) * u * 0.34;
            y += u * 0.13;
            pts.push([x, y]);
          }
          const glow = g.createRadialGradient(cx, cy + u * 0.3, 0, cx, cy + u * 0.3, u * 0.9);
          glow.addColorStop(0, `rgb(255 240 150/${0.4 * a})`);
          glow.addColorStop(1, "rgb(255 240 150/0)");
          g.fillStyle = glow;
          g.fillRect(cx - u, cy - u, u * 2, u * 2.4);
          g.globalAlpha = Math.min(1, a * 1.6);
          for (const [c, w] of [
            ["#e08a00", 0.075],
            ["#ffd62e", 0.05],
            ["#fffbe0", 0.018],
          ]) {
            g.strokeStyle = c;
            g.lineWidth = u * w;
            g.lineJoin = "miter";
            g.beginPath();
            pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
            g.stroke();
          }
        });
    } else {
      if (name === "pegazy")
        for (let p = 0; p < 5; p++) {
          const q = (k) => rnd(p * 11 + k + fx.seed),
            z = CW * (0.5 + q(1) * 0.35),
            dir = p % 2 ? -1 : 1,
            w = (e - p * 420) / 2900;
          if (w < 0 || w > 1) continue;
          const x = dir > 0 ? -z + w * (W + 2 * z) : W + z - w * (W + 2 * z),
            lane = H * (0.14 + ((p * 0.37 + q(2) * 0.2) % 1) * 0.66),
            y = (o) => lane + Math.sin((w - o) * 9 + p) * H * 0.045;
          ["#ff7eb6", "#ffd93b", "#7fe08f", "#6fd3ff", "#b98cff"].forEach((c, j) => {
            g.strokeStyle = c;
            g.globalAlpha = 0.75;
            g.lineWidth = z * 0.05;
            g.beginPath();
            for (let k = 0; k < 9; k++) {
              const X_ = x - dir * (z * 0.5 + k * z * 0.16),
                Y_ = y((k * z * 0.16) / (W + 2 * z)) + (j - 2) * z * 0.05;
              k ? g.lineTo(X_, Y_) : g.moveTo(X_, Y_);
            }
            g.stroke();
          });
          g.globalAlpha = 1;
          pose(x, y(0), z, dir * Math.cos(w * 9 + p) * 0.16, () => {
            g.scale(dir, 1);
            pegasus(Math.sin(s * 13 + p), s * 11 + p);
          });
        }
      if (name === "wiatr") {
        g.globalAlpha = show_;
        for (let k = 0; k < 11; k++) {
          const f = k / 10,
            y = cy + u * (0.24 + f * 0.95),
            rx = u * (0.42 - f * 0.34),
            x = cx + Math.sin(s * 4 - f * 3) * u * 0.13 * f;
          g.strokeStyle = k % 2 ? "#ffffff" : "#5b93dc";
          g.lineWidth = u * 0.03;
          g.beginPath();
          g.ellipse(x, y, rx, rx * 0.28, 0, s * 9 + k, s * 9 + k + 4.6);
          g.stroke();
        }
        for (let p = 0; p < 16; p++) {
          const f = (rnd(p + fx.seed) + s * 0.3) % 1,
            a = s * 6 + p * 1.7,
            rx = u * (0.2 + f * 0.6);
          dot(
            cx + Math.cos(a) * rx,
            cy + u * (1.1 - f * 1.2) + Math.sin(a) * rx * 0.3,
            u * 0.045,
            u * 0.02,
            ["#6cbf5a", "#f2a33a", "#e0653f"][p % 3],
            a * 2,
          );
        }
      }
      if (name === "ufo") {
        const come = ease(e / 1100),
          go = Math.max(0, (e - 3500) / 900) ** 2,
          x = cx - (1 - come) * (W * 0.7 + CW) + go * (W + CW),
          y = cy - u * 0.82 + Math.sin(s * 4) * 5 - go * H * 0.2,
          z = u * 0.42,
          beam = pulse(e, 1100, 3400);
        if (beam) {
          const q = g.createLinearGradient(0, y, 0, cy + u * 0.3);
          q.addColorStop(0, `rgb(190 255 140/${0.75 * beam})`);
          q.addColorStop(1, "rgb(190 255 140/.05)");
          g.fillStyle = q;
          g.beginPath();
          g.moveTo(x - z * 0.35, y);
          g.lineTo(x + z * 0.35, y);
          g.lineTo(x + u * 0.52, cy + u * 0.3);
          g.lineTo(x - u * 0.52, cy + u * 0.3);
          g.fill();
        }
        pose(x, y, z, go ? 0.25 : Math.sin(s * 3) * 0.06, () => {
          dot(0, -0.2, 0.46, 0.44, "#7fb9ea");
          dot(0, -0.22, 0.42, 0.4, "#d8f1ff");
          dot(0, -0.2, 0.2, 0.24, "#6cc04a");
          dot(-0.08, -0.26, 0.055, 0.08, "#14233f", 0.3);
          dot(0.08, -0.26, 0.055, 0.08, "#14233f", -0.3);
          g.strokeStyle = "#14233f";
          g.lineWidth = 0.03;
          g.beginPath();
          g.arc(0, -0.14, 0.07, 0.3, 2.8);
          g.stroke();
          dot(0, 0.06, 1, 0.3, "#44597a");
          dot(0, 0, 1, 0.28, "#9fb3cf");
          dot(0, -0.05, 0.8, 0.17, "#cfdcec");
          for (let k = 0; k < 5; k++)
            dot((k - 2) * 0.38, 0.1 - Math.abs(k - 2) * 0.035, 0.07, 0.06, (k + ((s * 2.5) | 0)) % 2 ? "#ffd62e" : "#ff6b6b");
        });
      }
    }
    g.restore();
    return true;
  }

  /** Returns true while a cloud is still swelling or settling. */
  function sky(t, A, dt) {
    if (!puff) bake();
    const still = calm.matches,
      s = t / 1000;
    let busy = false;
    const open = searching ? 1 : 0;
    fear = still ? open : fear + (open - fear) * (1 - Math.exp(-dt / 140));
    if (Math.abs(open - fear) > 0.01) busy = true;
    home.forEach((h, i) => {
      const on = i === cur && active() ? 1 : 0;
      if (still) h.sw = on;
      else {
        h.sw += (on - h.sw) * (1 - Math.exp(-dt / 130));
        if (Math.abs(on - h.sw) > 0.01) busy = true;
      }
      if (h.hop) {
        h.hop = still ? 0 : Math.max(0, h.hop - dt / 480);
        busy = true;
      }
      h.bob =
        A * level * (i === cur ? 7 : 3.5) * Math.sin(s * 1.9 + i * 1.7) +
        h.sw * 2 +
        Math.sin((h.hop || 0) * Math.PI) * 9 -
        (fx && fx.i === i && fx.name === "ufo" ? pulse(t - fx.t, 1300, 3300) * CW * 0.22 : 0);
      const fav = favs.has(i) ? 1 : 0;
      if (still) h.f = fav;
      else {
        h.f += (fav - h.f) * (1 - Math.exp(-dt / 160));
        if (Math.abs(fav - h.f) > 0.01) busy = true;
        else h.f = fav;
      }
      h.cx = h.x - (still ? 0 : px * (5 + (i % 3) * 3));
      h.cy = h.y + h.bob - (still ? 0 : py * 4);
      /* Running in leaps, then trembling in the huddle. */
      h.run = still ? 0 : Math.min(1, (Math.hypot(h.vx, h.vy) / gallop()) * 1.5) * fear;
      if (fear > 0.02 && !still) {
        h.cx += Math.sin(s * 47 + i * 2) * 1.3 * fear;
        h.cy -= Math.abs(Math.sin(s * 10 + i * 1.9)) * CW * 0.2 * h.run;
      }
    });
    home.forEach((h, i) => {
      if (h.out) return;
      const c = CW * h.k;
      g.globalAlpha = i === cur ? 0.55 : 1;
      g.drawImage(puff.dark, h.cx - c * (0.6 + (east - 0.5) * 0.75), h.y + c * 0.14, c * 1.2, c * 0.8);
    });
    g.globalAlpha = 1;
    const order = [...crew].sort((a, b) => (a === cur) - (b === cur) || home[a].y - home[b].y);
    for (const i of order) {
      const h = home[i],
        c = CW * h.k * (1 + h.sw * 0.04),
        rush = Math.min(0.14, Math.hypot(h.vx, h.vy) / 9000),
        w = c * 1.2 * (1 + Math.sin((h.hop || 0) * Math.PI) * 0.08 + rush),
        v = c * 0.8 * (1 - rush),
        put = (img) => g.drawImage(img, h.cx - w / 2, h.cy - v * 0.525, w, v);
      if (i === cur) weather(t, false);
      if (fear > 0.02) {
        const step_ = (n) => Math.sin(s * 20 + i + n * 2.2) * 0.1 * h.run;
        g.globalAlpha = fear;
        g.lineCap = "round";
        for (let n = 0; n < 4; n++) {
          const x = h.cx + c * (-0.2 + n * 0.13),
            y = h.cy + c * 0.17;
          stick("#3b3f4c", c * 0.045, [x, y], [x + c * step_(n), y + c * (0.14 - Math.abs(step_(n)) * 0.4)]);
        }
        g.globalAlpha = 1;
      }
      if (h.f < 1) put(puff.body(i));
      if (h.f) {
        g.globalAlpha = h.f;
        put(puff.sun(i));
        g.globalAlpha = 1;
      }
      const gloom = fx && fx.i === i && ["deszcz", "grad", "pioruny"].includes(fx.name) ? pulse(t - fx.t, 0, fx.T) : 0;
      if (gloom) {
        g.globalAlpha = gloom;
        put(puff.storm(i));
        g.globalAlpha = 1;
      }
      const z = puff.size(i),
        L = S[i].c;
      L.forEach((l, n) =>
        letters(l, h.cx, h.cy + c * 0.085 + z * (0.36 + (n - (L.length - 1) / 2) * 1.02) * h.k, z, {
          front: i === cur && active() && !favs.has(i) && gloom < 0.3 ? BLUE : NAVY,
          k: h.k,
          loose: fx && fx.i === i && fx.name === "wiatr" ? pulse(t - fx.t, 200, fx.T - 300) * 0.8 : 0,
        }),
      );
      /* Wide eyes, fixed on whatever frightened them. */
      if (fear > 0.02) {
        const ex = h.cx + c * (shape(i).top + 0.02),
          ey = h.cy - c * 0.15,
          blink = !still && Math.sin(s * 1.3 + i * 4) > 0.985 ? 0.15 : 1;
        g.globalAlpha = fear;
        for (const d of [-1, 1]) {
          dot(ex + d * c * 0.058, ey, c * 0.058, c * 0.07 * blink, "#23355f");
          dot(ex + d * c * 0.058, ey, c * 0.047, c * 0.059 * blink, "#fff");
          if (blink === 1) dot(ex + d * c * 0.058 + c * 0.018, ey + c * 0.006, c * 0.02, c * 0.026, "#14233f");
        }
        g.globalAlpha = 1;
        const cry = t - bolt - 200 - (i % 5) * 420;
        if (i % 3 === cur % 3 && cry > 0 && cry < 1500) {
          const al = Math.min(1, (1500 - cry) / 300);
          for (const front of [HALO, NAVY]) letters("Beee!", Math.max(34, h.cx + c * 0.2), h.cy - c * 0.34 - cry * 0.012, 16, { front, alpha: al });
        }
      }
      /* On the air: notes rise from the playing cloud. With less motion they hang there. */
      if (i === cur && mode === "playing" && !searching)
        for (let n = 0; n < 3; n++) {
          const up = still ? 0.3 + n * 0.12 : (s * 0.35 + n / 3) % 1;
          g.globalAlpha = still ? 1 : Math.min(1, up * 4, (1 - up) * 2.5);
          pose(h.cx + c * ((n - 1) * 0.3 + Math.sin(up * 6 + n) * 0.04), h.cy - c * (0.3 + up * 0.45), c * 0.17, (n - 1) * 0.2, () => {
            g.lineJoin = "round";
            g.lineWidth = 0.16;
            g.strokeStyle = NAVY;
            g.stroke(NOTE);
            g.fillStyle = "#fff";
            g.fill(NOTE);
          });
          g.globalAlpha = 1;
        }
      /* Favourites wear a solid heart, the middle cloud at least an empty one. */
      if (i === cur || favs.has(i)) {
        const on = favs.has(i);
        beat[i] = still ? 0 : Math.max(0, (beat[i] || 0) - dt / 450);
        if (beat[i]) busy = true;
        const q = (Math.max(22, CW * 0.17) / 24) * (1 + Math.sin(beat[i] * Math.PI) * 0.45);
        pose(h.cx + c * HX, h.cy - c * HY, q, 0.16, () => {
          g.translate(-12, -12.5);
          g.lineJoin = "round";
          g.lineWidth = 2;
          for (let d = 4; d > 0; d--) {
            g.save();
            g.translate(-d * 0.45, d * 0.45);
            g.fillStyle = g.strokeStyle = on ? "#a3123f" : "#8fb4e6";
            g.fill(heart);
            g.stroke(heart);
            g.restore();
          }
          g.fillStyle = on ? "#f0386b" : "#fff";
          g.strokeStyle = on ? "#ff9db8" : "#1b4fae";
          g.fill(heart);
          g.stroke(heart);
          if (on) {
            g.strokeStyle = "rgb(255 255 255/.85)";
            g.lineCap = "round";
            g.beginPath();
            g.arc(8, 9.2, 2.6, Math.PI * 0.95, Math.PI * 1.5);
            g.stroke();
          }
        });
      }
    }
    if (weather(t, true)) busy = true;
    return busy;
  }
  /* ---------- the land from a bird's eye: fields, a river and a road, with a small town along the bottom. Everything that stands still is baked once. ---------- */
  const M = 8; // spare edge for the camera to move over
  let U = 1,
    TY = 500,
    XM = 200,
    YB = 300,
    folk = [],
    lots = [],
    town = new Set(),
    busy_ = new Map(),
    land = null,
    homes = [],
    mill = null,
    mist = 1;
  let shady = [],
    shade_ = null,
    cast_ = -1,
    woods = null,
    glow_ = null,
    dome = null,
    SX = 0,
    SY = 0.4;
  const depth_ = (y) => (y > TY ? 1 : 0.28 + (0.72 * Math.max(0, y - HZ)) / (TY - HZ)); // things get smaller towards the far edge
  const road = (y) => XM + (y < TY ? Math.sin(((TY - y) / TY) * 5.2) * Math.min(W * 0.2, TY * 0.3) * Math.min(1, (TY - y) / (TY * 0.25)) : 0);
  const river = (x) => HZ + (TY - HZ) * (0.45 + (0.33 * x) / W + Math.sin((x / W) * 7 + 1) * 0.07);
  const pick = (a, v) => a[Math.floor(v * a.length) % a.length];
  function tree(q, x, y, r, v) {
    const c = pick(
        [
          ["#4f9a58", "#76bd6c"],
          ["#3f8a5c", "#63ad74"],
          ["#68a94f", "#92cb6b"],
        ],
        v,
      ),
      o = (dx, dy, a, b, f) => {
        q.fillStyle = f;
        q.beginPath();
        q.ellipse(x + dx * r, y + dy * r, a * r, b * r, 0, 0, TAU);
        q.fill();
      };
    shady.push({ x, y: y + r * 0.8, r: r * 0.95, h: r * 1.1 });
    o(0, 0, 1, 1, c[0]);
    o(-0.2, -0.24, 0.7, 0.66, c[1]);
    o(-0.36, -0.42, 0.28, 0.24, "rgb(255 255 255/.28)");
  }
  /* The town stands on a slanted grid: a runs down to the right, b down to the left, z up. Lengths are in units of U. */
  const CX = 0.87,
    SN = 0.55,
    ZK = 0.95,
    LOT = 60,
    HALF = 17,
    PITCH = LOT + 2 * HALF;
  const P = (a, b, z = 0) => [XM + (a - b) * CX * U, TY + (a + b) * SN * U - z * ZK * U],
    unP = (x, y) => {
      const m = (x - XM) / (CX * U),
        n = (y - TY) / (SN * U);
      return [(n + m) / 2, (n - m) / 2];
    };
  const poly = (q, pts, c) => {
    q.fillStyle = c;
    q.beginPath();
    pts.forEach((p, i) => {
      const [x, y] = P(...p);
      i ? q.lineTo(x, y) : q.moveTo(x, y);
    });
    q.closePath();
    q.fill();
  };
  const rect = (q, a, b, wa, wb, c, z = 0) =>
    poly(
      q,
      [
        [a, b, z],
        [a + wa, b, z],
        [a + wa, b + wb, z],
        [a, b + wb, z],
      ],
      c,
    );
  let LT = 0,
    RT = 0.26; // how much the walls facing left and right lie in the shade
  const dim = (c, k) => css(mix(rgb(c), [24, 34, 70], k)),
    lit = (c, k) => css(mix(rgb(c), [255, 255, 255], k));
  /** Paints on an upright wall: x runs to the right along it, y is minus the height. */
  function wall(q, left, a, b, f) {
    q.save();
    const [x, y] = P(a, b);
    q.transform(CX * U, (left ? SN : -SN) * U, 0, ZK * U, x, y);
    f();
    q.restore();
  }
  const bar = (q, x, z, w, h, c) => {
    q.fillStyle = c;
    q.fillRect(x, -z - h, w, h);
  };
  /** Rows of windows; `door` is the number of the bay that gets a door. */
  let lamp_ = 0; // while the night lights are baked, numbers the windows
  const shine = (q, x, z, w, h, c = "#ffd978") => {
    q.globalCompositeOperation = "source-over";
    bar(q, x, z, w, h, c);
    q.globalCompositeOperation = "destination-out";
  };
  const panes =
    (n, rows, o = {}) =>
    (q, len, h) => {
      const s = len / n,
        fl = (h - 1) / rows,
        w = Math.min(4.6, s * 0.56);
      for (let r = 0; r < rows; r++)
        for (let k = 0; k < n; k++) {
          const x = s * (k + 0.5) - w / 2;
          if (r === 0 && k === o.door) {
            bar(q, x - 0.6, 0, w + 1.2, Math.min(8.5, fl * 0.82), o.ink ?? "#8a5a3c");
            bar(q, x - 1.4, Math.min(8.5, fl * 0.82), w + 2.8, 0.9, "#fff");
            continue;
          }
          bar(q, x - 0.6, r * fl + fl * 0.3 - 0.6, w + 1.2, fl * 0.5 + 1.2, "#fff");
          bar(q, x, r * fl + fl * 0.3, w, fl * 0.5, "#5d8fc0");
          bar(q, x, r * fl + fl * 0.58, w, fl * 0.22, "#a9d2f0");
          if (lamp_ && rnd(lamp_++) < 0.6) shine(q, x, r * fl + fl * 0.3, w, fl * 0.5, lamp_ % 4 ? "#ffd978" : "#ffeebb");
        }
    };
  const sign = (q, t, x, z, s, bg, fg = "#fff") => {
    q.font = `800 ${s}px Inter, sans-serif`;
    const w = q.measureText(t).width + s * 0.7;
    bar(q, x - w / 2, z, w, s * 1.25, bg);
    q.fillStyle = fg;
    q.textAlign = "center";
    q.fillText(t, x, -z - s * 0.28);
    q.textAlign = "left";
  };
  const clock = (q, x, z, r) => {
    q.fillStyle = "#fff";
    q.strokeStyle = "#33527c";
    q.lineWidth = r * 0.25;
    q.beginPath();
    q.arc(x, -z, r, 0, TAU);
    q.fill();
    q.stroke();
    q.beginPath();
    q.moveTo(x, -z - r * 0.65);
    q.lineTo(x, -z);
    q.lineTo(x + r * 0.5, -z + r * 0.2);
    q.stroke();
  };
  /** A solid block with a roof. o: a,b corner; wa,wb size; h height; z0 floor; c wall; roof "a"|"b" ridge along that axis, "tip", or flat; r roof height; col roof colour; left,right paint the two walls in view. */
  function solid(q, o) {
    const { a, b, wa, wb, h, z0 = 0, c, r = 0, col = "#8793a6" } = o,
      A = a + wa,
      B = b + wb,
      t = z0 + h,
      am = a + wa / 2,
      bm = b + wb / 2,
      e = o.e ?? 1.6;
    poly(
      q,
      [
        [a, B, z0],
        [A, B, z0],
        [A, B, t],
        [a, B, t],
      ],
      dim(c, LT),
    );
    poly(
      q,
      [
        [A, B, z0],
        [A, b, z0],
        [A, b, t],
        [A, B, t],
      ],
      dim(c, RT),
    );
    if (o.left)
      wall(q, true, a, B, () => {
        q.translate(0, -z0);
        o.left(q, wa, h);
        q.fillStyle = `rgb(24 34 70/${LT * 0.6})`;
        q.fillRect(0, -h, wa, h);
      });
    if (o.right)
      wall(q, false, A, B, () => {
        q.translate(0, -z0);
        o.right(q, wb, h);
        q.fillStyle = `rgb(24 34 70/${RT * 0.6})`;
        q.fillRect(0, -h, wb, h);
      });
    const tiles = (p, n) => {
      const [A0, A1, B1, B0] = p.map((v) => P(...v));
      q.strokeStyle = "rgb(24 34 70/.16)";
      q.lineWidth = 0.7 * U;
      for (let k = 1; k < n; k++) {
        const f = k / n;
        q.beginPath();
        q.moveTo(A0[0] + (B0[0] - A0[0]) * f, A0[1] + (B0[1] - A0[1]) * f);
        q.lineTo(A1[0] + (B1[0] - A1[0]) * f, A1[1] + (B1[1] - A1[1]) * f);
        q.stroke();
      }
    };
    const w = t - (e * r) / Math.max(1, (o.roof === "a" ? wb : wa) / 2);
    if (o.roof === "a") {
      poly(
        q,
        [
          [a - e, b - e, w],
          [A + e, b - e, w],
          [A + e, bm, t + r],
          [a - e, bm, t + r],
        ],
        dim(col, RT * 0.9),
      );
      poly(
        q,
        [
          [A, b, t],
          [A, B, t],
          [A, bm, t + r],
        ],
        dim(c, RT),
      );
      const p = [
        [a - e, bm, t + r],
        [A + e, bm, t + r],
        [A + e, B + e, w],
        [a - e, B + e, w],
      ];
      poly(q, p, dim(col, LT * 0.9));
      tiles(p, 5);
    } else if (o.roof === "b") {
      poly(
        q,
        [
          [a - e, b - e, w],
          [a - e, B + e, w],
          [am, B + e, t + r],
          [am, b - e, t + r],
        ],
        dim(col, LT * 0.9),
      );
      poly(
        q,
        [
          [a, B, t],
          [A, B, t],
          [am, B, t + r],
        ],
        dim(c, LT),
      );
      const p = [
        [am, b - e, t + r],
        [am, B + e, t + r],
        [A + e, B + e, w],
        [A + e, b - e, w],
      ];
      poly(q, p, dim(col, RT * 0.9));
      tiles(p, 5);
    } else if (o.roof === "tip") {
      const T = [am, bm, t + r];
      poly(q, [[a - e, b - e, t], [A + e, b - e, t], T], dim(col, 0.2));
      poly(q, [[a - e, b - e, t], [a - e, B + e, t], T], dim(col, 0.1));
      poly(q, [[a - e, B + e, t], [A + e, B + e, t], T], dim(col, LT));
      poly(q, [[A + e, B + e, t], [A + e, b - e, t], T], dim(col, RT));
    } else {
      rect(q, a, b, wa, wb, lit(c, 0.45), t);
      rect(q, a + 1.4, b + 1.4, wa - 2.8, wb - 2.8, col, t);
    }
  }
  /** A tree with a trunk: round, or a spruce. */
  function plant(q, a, b, r, v) {
    const [x, y] = P(a, b),
      u = U;
    q.fillStyle = "#8a5f42";
    q.fillRect(x - 0.9 * u, y - r * 1.1 * u, 1.8 * u, r * 1.1 * u);
    if (v > 0.72) {
      for (let k = 0; k < 3; k++) {
        const w = r * (1 - k * 0.22) * u,
          y0 = y - (r * 0.55 + k * r * 0.75) * u;
        q.fillStyle = "#2f7d5b";
        q.beginPath();
        q.moveTo(x - w, y0);
        q.quadraticCurveTo(x, y0 + w * 0.45, x + w, y0);
        q.lineTo(x, y0 - r * 1.25 * u);
        q.fill();
        q.fillStyle = "#4fa374";
        q.beginPath();
        q.moveTo(x - w, y0);
        q.quadraticCurveTo(x - w * 0.4, y0 + w * 0.3, x - w * 0.1, y0 + w * 0.22);
        q.lineTo(x, y0 - r * 1.25 * u);
        q.fill();
      }
      return;
    }
    const c = pick(
        [
          ["#4f9a58", "#76bd6c"],
          ["#3f8a5c", "#63ad74"],
          ["#68a94f", "#92cb6b"],
          ["#5d9f45", "#b5d35f"],
        ],
        v * 1.38,
      ),
      o = (dx, dy, k, f) => {
        q.fillStyle = f;
        q.beginPath();
        q.arc(x + dx * r * u, y - r * 1.75 * u + dy * r * u, k * r * u, 0, TAU);
        q.fill();
      };
    o(0, 0, 1, c[0]);
    o(0.45, 0.3, 0.62, c[0]);
    o(-0.2, -0.22, 0.7, c[1]);
    o(-0.36, -0.42, 0.27, "rgb(255 255 255/.3)");
  }
  const ROOFS = ["#e2694f", "#d98245", "#5f86b8", "#cf5a68", "#4fa39a", "#8a6bb0"],
    WALLS = ["#fff1d6", "#ffe0cf", "#e3eefc", "#fdeeb0", "#dff2df", "#ffffff"];
  /** Fills one lot. Flat things go to the ground, upright ones to the picture that can hide those who walk behind it. */
  function lot(kind, i, j, flat, up, alive) {
    const a0 = i * PITCH + HALF,
      b0 = j * PITCH + HALF,
      q_ = (k) => rnd(i * 41 + j * 67 + k * 5.3 + 3);
    const area = (a, b, wa, wb, c) => flat.push((q) => rect(q, a0 + a, b0 + b, wa, wb, c)),
      shade = (a, b, wa, wb, h) => shady.push({ p: [P(a, b), P(a + wa, b), P(a + wa, b + wb), P(a, b + wb)], h: h * ZK * U });
    const bld = (o) => {
        o = { ...o, a: a0 + o.a, b: b0 + o.b };
        if (!o.z0) shade(o.a, o.b, o.wa, o.wb, o.h + (o.r ?? 0) * 0.5);
        up.push((q) => solid(q, o));
      },
      green = (a, b, r = 5, v = q_(a + b * 3)) => {
        {
          const [x, y] = P(a0 + a, b0 + b);
          shady.push({ x, y, r: r * U, h: r * 1.75 * U });
        }
        up.push((q) => plant(q, a0 + a, b0 + b, r, v));
      };
    const parked = (a, b, turn, o) => up.push((q) => wagon(q, a0 + a, b0 + b, turn, 1, o)),
      ring = (a, b, ra, c, k = 1) =>
        flat.push((q) => {
          const [x, y] = P(a0 + a, b0 + b);
          q.fillStyle = c;
          q.beginPath();
          q.ellipse(x, y, ra * CX * 1.41 * U, ra * SN * 1.41 * U * k, 0, 0, TAU);
          q.fill();
        });
    const chimney = (a, b, z) => {
      bld({ a, b, wa: 3.4, wb: 3.4, h: 8, z0: z, c: "#b9675a", col: "#f3e3d8" });
      homes.push(P(a0 + a + 1.7, b0 + b + 1.7, z + 10));
    };
    up.lamp = (q) => {
      const [x, y] = P(a0 + LOT + 4, b0 + LOT + 4);
      q.strokeStyle = "#5a6780";
      q.lineWidth = 1.1 * U;
      q.beginPath();
      q.moveTo(x, y);
      q.lineTo(x, y - 17 * U);
      q.stroke();
      q.fillStyle = "#fff3c4";
      q.beginPath();
      q.ellipse(x, y - 18 * U, 2.3 * U, 1.7 * U, 0, 0, TAU);
      q.fill();
    };
    area(0, 0, LOT, LOT, kind === "ratusz" ? "#eadfca" : kind === "park" ? "#a9d982" : "#bcde96");
    if (kind === "kosciol") {
      area(20, 44, 10, 16, "#efe6d3");
      green(8, 8, 6);
      green(52, 7, 6.5, 0.9);
      green(7, 50, 5);
      bld({
        a: 14,
        b: 22,
        wa: 34,
        wb: 20,
        h: 19,
        c: "#fff6e2",
        roof: "a",
        r: 14,
        col: "#d0604c",
        left: (q, l) => {
          for (let k = 0; k < 4; k++) {
            const x = 9 + k * 6.6;
            q.fillStyle = "#6d9fd6";
            q.beginPath();
            q.moveTo(x, -4);
            q.lineTo(x, -12);
            q.arc(x + 1.8, -12, 1.8, Math.PI, 0);
            q.lineTo(x + 3.6, -4);
            q.fill();
          }
        },
        right: (q) => {
          bar(q, 7, 0, 6, 9, "#8a5a3c");
          q.fillStyle = "#8a5a3c";
          q.beginPath();
          q.arc(10, -9, 3, Math.PI, 0);
          q.fill();
          q.fillStyle = "#6d9fd6";
          q.beginPath();
          q.arc(10, -19, 3.2, 0, TAU);
          q.fill();
        },
      });
      bld({
        a: 10,
        b: 38,
        wa: 13,
        wb: 13,
        h: 40,
        c: "#fff6e2",
        roof: "tip",
        r: 24,
        col: "#4f78ad",
        left: (q, l) => {
          clock(q, l / 2, 31, 4);
          bar(q, 4.5, 0, 4, 8, "#8a5a3c");
          bar(q, 4.8, 16, 3.4, 7, "#6d9fd6");
        },
        right: (q, l) => {
          clock(q, l / 2, 31, 4);
          bar(q, 4.8, 16, 3.4, 7, "#6d9fd6");
        },
      });
      up.push((q) => {
        const [x, y] = P(a0 + 16.5, b0 + 44.5, 64);
        q.strokeStyle = "#e0a92e";
        q.lineWidth = 1.5 * U;
        q.beginPath();
        q.moveTo(x, y + 2 * U);
        q.lineTo(x, y - 8 * U);
        q.moveTo(x - 3 * U, y - 5 * U);
        q.lineTo(x + 3 * U, y - 5 * U);
        q.stroke();
      });
      green(46, 52, 5.5);
      green(55, 42, 5);
    } else if (kind === "szkola") {
      area(4, 36, 52, 21, "#d9794f");
      area(7, 39, 46, 15, "#7cc06a");
      flat.push((q) => {
        q.strokeStyle = "#fff";
        q.lineWidth = 0.9 * U;
        const l = (...p) => {
          q.beginPath();
          p.forEach((v, k) => {
            const [x, y] = P(a0 + v[0], b0 + v[1]);
            k ? q.lineTo(x, y) : q.moveTo(x, y);
          });
          q.stroke();
        };
        l([8, 40], [52, 40], [52, 53], [8, 53], [8, 40]);
        l([30, 40], [30, 53]);
        l([8, 44], [13, 44], [13, 49], [8, 49]);
        l([52, 44], [47, 44], [47, 49], [52, 49]);
      });
      bld({ a: 5, b: 5, wa: 50, wb: 17, h: 25, c: "#ffe08a", roof: "a", r: 9, col: "#c9523c", left: panes(9, 2), right: panes(3, 2) });
      bld({
        a: 21,
        b: 20,
        wa: 18,
        wb: 7,
        h: 29,
        c: "#fff3cf",
        roof: "b",
        r: 8,
        col: "#c9523c",
        left: (q, l) => {
          sign(q, "SZKOŁA", l / 2, 14, 4, "#2d5fa8");
          bar(q, 5, 0, 8, 10, "#7a4b34");
          bar(q, 8.7, 0, 0.6, 10, "#fff");
          clock(q, l / 2, 26, 3.2);
        },
      });
      green(5, 30, 4);
      green(55, 30, 4.5);
      alive.push({ a: a0 + 30, b: b0 + 46, kind: "ball" });
    } else if (kind === "policja") {
      area(4, 36, 52, 20, "#b9c1cc");
      flat.push((q) => {
        for (let k = 0; k < 5; k++) rect(q, a0 + 8 + k * 11, b0 + 40, 0.8, 14, "#fff");
      });
      bld({
        a: 8,
        b: 8,
        wa: 42,
        wb: 22,
        h: 33,
        c: "#eef4fc",
        col: "#9fb0c6",
        left: (q, l, h) => {
          panes(7, 2, { door: 3, ink: "#22467e" })(q, l, 25);
          bar(q, 0, 11.6, l, 2.6, "#2d6fd0");
          sign(q, "POLICJA", l / 2, 25.4, 5.2, "#1c4f9f");
        },
        right: (q, l, h) => {
          panes(4, 2)(q, l, 25);
          bar(q, 0, 11.6, l, 2.6, "#2d6fd0");
        },
      });
      bld({ a: 14, b: 13, wa: 9, wb: 8, h: 5, z0: 33, c: "#cfd9e6", col: "#8b9cb2" });
      parked(14, 47, 1, { ink: "police" });
      parked(36, 47, 1, { ink: "police" });
      green(54, 6, 5);
      alive.push({ a: a0 + 46, b: b0 + 26, z: 35, kind: "beacon" });
    } else if (kind === "straz") {
      area(4, 34, 52, 24, "#c4c9d0");
      const gate = (q, x) => {
        bar(q, x - 0.8, 0, 12.6, 14.6, "#fff");
        for (let k = 0; k < 6; k++) bar(q, x, k * 2.2, 11, 1.9, k === 4 ? "#8fc4ea" : "#e9eef5");
      };
      bld({
        a: 6,
        b: 6,
        wa: 11,
        wb: 11,
        h: 50,
        c: "#e8584a",
        col: "#8f3a33",
        left: (q, l) => {
          for (let k = 0; k < 4; k++) bar(q, l / 2 - 1.7, 9 + k * 10, 3.4, 5.5, "#ffe9c9");
        },
        right: (q, l) => {
          for (let k = 0; k < 4; k++) bar(q, l / 2 - 1.7, 9 + k * 10, 3.4, 5.5, "#ffe9c9");
        },
      });
      bld({
        a: 8,
        b: 16,
        wa: 46,
        wb: 16,
        h: 23,
        c: "#e2483f",
        col: "#a9483f",
        left: (q, l) => {
          gate(q, 2.6);
          gate(q, 17.6);
          gate(q, 32.6);
          sign(q, "STRAŻ POŻARNA", l / 2, 16.2, 4.2, "#fff", "#c22f28");
        },
        right: panes(3, 2),
      });
      parked(24, 47, 1, { ink: "fire", len: 27 });
      green(55, 9, 5);
    } else if (kind === "park") {
      ring(30, 30, 25, "#efe3c4");
      ring(30, 30, 19.5, "#a9d982");
      ring(30, 30, 14.8, "#e2d6ac");
      ring(30, 30, 13.4, "#4f9fe0");
      ring(29, 29, 10.5, "#7fc0f2");
      flat.push((q) => {
        for (let k = 0; k < 26; k++) {
          const f = (k / 26) * TAU,
            [x, y] = P(a0 + 30 + Math.cos(f) * 17, b0 + 30 + Math.sin(f) * 17);
          q.fillStyle = pick(["#f0525f", "#ffd23b", "#ffffff", "#b07be0"], (k * 0.27) % 1);
          q.beginPath();
          q.arc(x, y, 1.3 * U, 0, TAU);
          q.fill();
        }
      });
      [
        [4, 4, 7],
        [17, 3, 5.5],
        [30, 2, 6.5],
        [44, 4, 6],
        [57, 5, 6],
        [3, 17, 6],
        [2, 31, 6.5],
        [4, 45, 5.5],
        [5, 57, 5],
      ].forEach(([a, b, r_]) => green(a, b, r_));
      green(57, 20, 4);
      green(21, 58, 4, 0.2);
      green(57, 57, 4.5, 0.4);
      alive.push({ a: a0 + 30, b: b0 + 30, kind: "pond" });
    } else if (kind === "ratusz") {
      flat.push((q) => {
        q.strokeStyle = "rgb(140 110 70/.18)";
        q.lineWidth = 0.6 * U;
        for (let k = 6; k < LOT; k += 6)
          for (const [m, n] of [
            [
              [k, 0],
              [k, LOT],
            ],
            [
              [0, k],
              [LOT, k],
            ],
          ]) {
            q.beginPath();
            q.moveTo(...P(a0 + m[0], b0 + m[1]));
            q.lineTo(...P(a0 + n[0], b0 + n[1]));
            q.stroke();
          }
      });
      bld({ a: 8, b: 6, wa: 42, wb: 18, h: 28, c: "#ffd9c4", roof: "a", r: 11, col: "#4fa39a", left: panes(8, 3), right: panes(3, 3) });
      bld({
        a: 22,
        b: 17,
        wa: 13,
        wb: 11,
        h: 46,
        c: "#fff0e4",
        roof: "tip",
        r: 17,
        col: "#3c8a82",
        left: (q, l) => {
          bar(q, l / 2 - 3, 0, 6, 10, "#7a4b34");
          sign(q, "RATUSZ", l / 2, 14, 2.9, "#3c8a82");
          clock(q, l / 2, 36, 4);
        },
        right: (q, l) => clock(q, l / 2, 36, 3.6),
      });
      ring(30, 45, 9, "#cdbf9f");
      ring(30, 45, 7.6, "#6fb6ee");
      green(6, 52, 4.5);
      green(54, 36, 4.5);
      alive.push({ a: a0 + 30, b: b0 + 45, kind: "fountain" });
    } else if (kind === "szpital") {
      area(6, 40, 50, 16, "#c4c9d0");
      const cross = (q, x, z, s) => {
        bar(q, x - s / 2, z - s / 6, s, s / 3, "#e0374a");
        bar(q, x - s / 6, z - s / 2, s / 3, s, "#e0374a");
      };
      bld({ a: 6, b: 6, wa: 20, wb: 30, h: 30, c: "#f6f9fd", col: "#b5c3d4", left: panes(4, 3), right: panes(6, 3) });
      bld({
        a: 24,
        b: 12,
        wa: 30,
        wb: 20,
        h: 40,
        c: "#ffffff",
        col: "#b5c3d4",
        left: (q, l, h) => {
          panes(6, 4, { door: 3, ink: "#4d8fcf" })(q, l, 30);
          sign(q, "SZPITAL", l / 2 - 3, 32, 4.4, "#2d8a6a");
          cross(q, l - 4, 35, 6);
        },
        right: (q, l, h) => {
          panes(4, 4)(q, l, 30);
          cross(q, l / 2, 35, 7);
        },
      });
      parked(20, 49, 1, { ink: "medic" });
      green(55, 55, 4);
      green(55, 6, 5);
    } else if (kind === "rynek") {
      const shop = (a, b, wa, wb, h, k, name) => {
        const c = pick(["#ffd98f", "#ffc2b0", "#cfe3fb", "#d9efcf"], k),
          c2 = pick(["#e8486b", "#2f7fe0", "#36a56b", "#ff8f3f"], k);
        bld({
          a,
          b,
          wa,
          wb,
          h,
          c,
          roof: "a",
          r: 8,
          col: pick(ROOFS, k),
          left: (q, l) => {
            bar(q, 2, 1, l - 9, 8, "#9cc9ea");
            if (lamp_) shine(q, 2, 1, l - 9, 8, "#ffe9a8");
            bar(q, l - 6, 0, 4.4, 9, "#7a4b34");
            for (let s = 0; s < 8; s++) bar(q, (s * l) / 8, 9.5, l / 8 + 0.1, 3.6, s % 2 ? "#fff" : c2);
            sign(q, name, l / 2, 14, 3.1, c2);
            q.save();
            q.translate(0, -18);
            panes(4, Math.round((h - 18) / 10))(q, l, h - 18);
            q.restore();
          },
          right: panes(3, Math.round(h / 11)),
        });
      };
      shop(4, 6, 25, 20, 38, 0.1, "KAWA");
      shop(31, 6, 25, 20, 29, 0.6, "KSIĄŻKI");
      shop(4, 35, 25, 19, 29, 0.85, "PIEKARNIA");
      shop(31, 35, 25, 19, 38, 0.3, "LODY");
      green(58, 30, 3.6);
    } else {
      const spot = [
        [5, 5],
        [34, 5],
        [5, 35],
        [34, 35],
      ];
      spot.forEach(([a, b], k) => {
        const v = q_(k),
          c = pick(WALLS, (v * 7) % 1),
          col = pick(ROOFS, (v * 13) % 1),
          two = (v * 5) % 1 < 0.45,
          wa = 17 + ((v * 3) % 1) * 4,
          wb = 14 + ((v * 11) % 1) * 4,
          h = two ? 21 : 12,
          ax = (v * 17) % 1 < 0.5 ? "a" : "b",
          r = 8 + ((v * 19) % 1) * 3;
        if (v < 0.13) {
          green(a + 5, b + 5, 6);
          green(a + 16, b + 8, 5);
          green(a + 9, b + 17, 5);
          return;
        }
        area(a + wa * 0.4, b + wb, 4, LOT / 2 - (b % 30) - wb, "#efe6d3");
        green(a + wa + 4, b + 3, 3.6 + v * 2);
        bld({
          a,
          b,
          wa,
          wb,
          h,
          c,
          roof: ax,
          r,
          col,
          left: panes(3, two ? 2 : 1, { door: 1, ink: pick(["#8a5a3c", "#2f6fb0", "#b8443a"], (v * 23) % 1) }),
          right: panes(2, two ? 2 : 1),
        });
        chimney(a + wa * (ax === "a" ? 0.2 : 0.62), b + wb * (ax === "a" ? 0.6 : 0.2), h + r * 0.55);
        if ((v * 29) % 1 < 0.6) green(a + wa + 3, b + wb + 4, 3.2);
      });
    }
  }
  function build() {
    U = Math.max(0.8, Math.min(1.7, Math.min(W / 390, H / (W > H ? 600 : 760))));
    TY = H * 0.665;
    XM = W * (W > H ? 0.5 : 0.47);
    homes = [];
    lots = [];
    town.clear();
    busy_.clear();
    YB = HZ + (TY - HZ) * 0.6;
    for (let i = 0; i < 30; i++) YB += (river(road(YB)) - YB) * 0.4;
    land = document.createElement("canvas");
    land.width = (W + 2 * M) * D;
    land.height = (H + 2 * M) * D;
    const q = land.getContext("2d");
    q.setTransform(D, 0, 0, D, M * D, M * D);
    q.fillStyle = "#a8d58a";
    q.fillRect(-M, -M, W + 2 * M, H + 2 * M);
    /* Fields: a crooked grid, smaller far away, each with its own crop and furrows. */
    const rows = 8,
      cols = Math.max(4, Math.round(W / (95 * U))),
      at_ = (c, r) => {
        const f = (r / rows) ** 1.35,
          k = c * 31 + r * 7;
        return [
          (c / cols - 0.5) * W * (1.15 + 0.35 * f) + W / 2 + (((rnd(k) - 0.5) * W) / cols) * 0.5 + (f - 0.5) * W * 0.12,
          HZ - 14 + f * (TY + 54 * U - HZ) + (((rnd(k + 3) - 0.5) * TY) / rows) * 0.3 * f,
        ];
      };
    for (let r = 0; r < rows; r++)
      for (let c = -1; c <= cols; c++) {
        const v = rnd(c * 17 + r * 53 + 5),
          p = [at_(c, r), at_(c + 1, r), at_(c + 1, r + 1), at_(c, r + 1)];
        q.save();
        q.beginPath();
        p.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y)));
        q.closePath();
        const [a, b] = pick(
          [
            ["#b5dc8c", "#a5d07c"],
            ["#f3dc86", "#e7cb6b"],
            ["#9fd08a", "#8fc47b"],
            ["#cfe59a", "#bfd988"],
            ["#e9c98f", "#dcb877"],
            ["#8cc587", "#7db97a"],
            ["#c9b7e6", "#b8a3dc"],
          ],
          v,
        );
        q.fillStyle = a;
        q.fill();
        q.clip();
        q.strokeStyle = b;
        q.lineWidth = 2.2 * U * (0.5 + r / rows);
        const [x0, y0] = p[0],
          g_ = (5 + v * 4) * U * (0.4 + r / rows),
          ang = rnd(c + r * 9) * Math.PI,
          R = Math.max(W / cols, TY / rows) * 2.2;
        q.translate(x0, y0);
        q.rotate(ang);
        if ((v * 5) % 1 < 0.75)
          for (let k = -R; k < R; k += g_) {
            q.beginPath();
            q.moveTo(-R, k);
            q.lineTo(R, k);
            q.stroke();
          }
        q.restore();
        q.strokeStyle = "#7fb873";
        q.lineWidth = 2.4 * U * (0.5 + r / rows);
        q.lineJoin = "round";
        q.beginPath();
        p.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y)));
        q.closePath();
        q.stroke();
      }
    const along = (f, a, b, n = 90) => {
      q.beginPath();
      for (let i = 0; i <= n; i++) {
        const [x, y] = f(a + ((b - a) * i) / n);
        i ? q.lineTo(x, y) : q.moveTo(x, y);
      }
    };
    q.lineCap = "round";
    for (const [c, w] of [
      ["#e9ddae", 34],
      ["#62aee8", 27],
      ["#86c6f4", 17],
    ]) {
      q.strokeStyle = c;
      q.lineWidth = w * U;
      along((x) => [x, river(x)], -30, W + 30);
      q.stroke();
    }
    /* The road narrows with distance, so it is laid in short pieces. */
    const lay = (c, w) => {
      q.strokeStyle = c;
      for (let y = HZ - 10; y < TY + 10; y += 3) {
        q.lineWidth = w * U * depth_(y);
        q.beginPath();
        q.moveTo(road(y), y);
        q.lineTo(road(y + 5), y + 5);
        q.stroke();
      }
    };
    q.fillStyle = "#c8b79a";
    {
      const k = depth_(YB) * U;
      q.save();
      q.translate(road(YB), YB);
      q.rotate(-Math.atan2(road(YB + 4) - road(YB - 4), 8));
      q.fillRect(-21 * k, -21 * U, 42 * k, 42 * U);
      q.restore();
    }
    lay("#f4eddc", 28);
    lay("#8d98a8", 21);
    q.strokeStyle = "#fff";
    for (let y = HZ; y < TY; y += 13 * U * depth_(y) + 3) {
      const k = depth_(y);
      q.lineWidth = 1.5 * U * k;
      q.beginPath();
      q.moveTo(road(y), y);
      q.lineTo(road(y + 6 * U * k), y + 6 * U * k);
      q.stroke();
    }
    /* Woods, kept off the road and the water. */
    const wood = [];
    for (let k = 0; k < 26; k++) {
      const bx = rnd(k * 3 + 1) * W,
        by = HZ + rnd(k * 5 + 2) * (TY - HZ) * 0.95;
      for (let j = 0; j < 9; j++) {
        const y = by + (rnd(k * 19 + j) - 0.5) * 46 * U,
          x = bx + (rnd(k * 23 + j) - 0.5) * 78 * U,
          z = depth_(y) * U;
        if (y < HZ + 4 || y > TY - 8 * U || Math.abs(x - road(y)) < 30 * z || Math.abs(y - river(x)) < 30 * U) continue;
        wood.push([y, x, (6 + rnd(k + j * 7) * 5) * z, rnd(j + k * 2)]);
      }
    }
    shady = [];
    cast_ = -1;
    woods = document.createElement("canvas");
    woods.width = land.width;
    woods.height = land.height;
    const wq = woods.getContext("2d");
    wq.setTransform(D, 0, 0, D, M * D, M * D);
    wood.sort((a, b) => a[0] - b[0]).forEach(([y, x, r, v]) => tree(wq, x, y, r, v));
    /* Sheep on a meadow. */
    for (let k = 0; k < 9; k++) {
      const x = W * 0.83 + (rnd(k + 60) - 0.5) * 60 * U,
        y = TY * 0.955 + (rnd(k + 80) - 0.5) * 26 * U;
      for (const [a, b, r1, r2, c] of [
        [1, 2.4, 4.4, 1.6, "rgb(20 60 60/.2)"],
        [0, 0, 4, 2.9, "#fff"],
        [-3.8, -0.8, 1.6, 1.4, "#3b3f4c"],
      ]) {
        q.fillStyle = c;
        q.beginPath();
        q.ellipse(x + a * U, y + b * U, r1 * U, r2 * U, 0, 0, TAU);
        q.fill();
      }
    }
    /* Haze: the far end fades into the light. */
    const hz = q.createLinearGradient(0, HZ - 4, 0, TY);
    hz.addColorStop(0, "rgb(206 232 255/.82)");
    hz.addColorStop(0.6, "rgb(206 232 255/.36)");
    hz.addColorStop(1, "rgb(206 232 255/0)");
    wq.fillStyle = hz;
    wq.fillRect(-M, HZ - 12, W + 2 * M, TY - HZ + 12);
    /* The town: streets first, then whatever lies on the lots, then one picture per lot for all that stands up. */
    const span = Math.ceil(Math.max(W, H) / (PITCH * SN * U)) + 2,
      cells = [];
    for (let i = -span; i <= span; i++)
      for (let j = -span; j <= span; j++) {
        if (i + j < 0) continue;
        const [x, y] = P((i + 0.5) * PITCH, (j + 0.5) * PITCH),
          m = PITCH * CX * U * 1.1;
        if (x > -m && x < W + m && y < H + PITCH * SN * U * 1.1) {
          town.add(i + "," + j);
          cells.push({ i, j, x, y, key: (i + j + 1) * PITCH });
        }
      }
    for (const [g_, c] of [
      [32, "#efe6d3"],
      [27, "#8d98a8"],
      [7, "#efe6d3"],
    ])
      for (const { i, j } of cells) rect(q, i * PITCH + HALF - g_, j * PITCH + HALF - g_, LOT + 2 * g_, LOT + 2 * g_, c);
    for (const n of nodes())
      for (let d = 0; d < 4; d++)
        if (open_(n[0], n[1], d)) {
          const [da, db] = DIR[d],
            o = (s, w, l, k) => {
              const a = n[0] * PITCH + da * s - db * w,
                b = n[1] * PITCH + db * s + da * w;
              rect(q, a, b, da * l - db * k, db * l + da * k, "#fff");
            };
          for (let k = 0; k < 4; k++) o(12, -8.6 + k * 4.7, 5, 2.8);
          if (d < 2) for (let s = 22; s < PITCH - 24; s += 11) o(s, -0.6, 6, 1.2);
        }
    /* The best seen lots get the buildings everyone should find, the rest are homes. */
    const seen = cells
      .filter((c) => c.x > 44 * U && c.x < W - 44 * U && c.y < H - 26 * U)
      .sort((a, b) => Math.abs(a.y - (H + TY) / 2) - Math.abs(b.y - (H + TY) / 2) || Math.abs(a.x - W / 2) - Math.abs(b.x - W / 2));
    ["park", "kosciol", "szkola", "straz", "policja", "ratusz", "rynek", "szpital"].forEach((k, n) => {
      if (seen[n]) seen[n].kind = k;
    });
    for (const c of cells) {
      const flat = [],
        up = [],
        alive = [];
      lot(c.kind ?? (rnd(c.i * 5 + c.j * 11) < 0.16 ? "rynek" : "domy"), c.i, c.j, flat, up, alive);
      c.up = up;
      up.push(up.lamp);
      flat.forEach((f) => f(q));
      lots.push(c);
      alive.forEach((o) => lots.push({ ...o, key: c.key + 0.5 }));
    }
    for (const c of lots) {
      if (!c.up) continue;
      const w = (LOT * CX + 14) * U,
        top = c.y - (LOT * SN + 78) * U,
        h = (LOT * SN * 2 + 88) * U;
      if (c.x + w < 0 || c.x - w > W || top > H) continue;
      const shot = (l, r_) => {
        LT = l;
        RT = r_;
        const k = document.createElement("canvas");
        k.width = w * 2 * D;
        k.height = h * D;
        const z = k.getContext("2d");
        z.setTransform(D, 0, 0, D, -(c.x - w) * D, -top * D);
        c.up.forEach((f) => f(z));
        return k;
      };
      Object.assign(c, { pic: shot(0, 0.3), pic2: shot(0.3, 0), px: c.x - w, py: top, pw: w * 2, ph: h });
    }
    glow_ = null;
    if (night) {
      glow_ = document.createElement("canvas");
      glow_.width = land.width;
      glow_.height = land.height;
      const z = glow_.getContext("2d"),
        show = lots.filter((c) => c.pic).sort((a, b) => a.key - b.key);
      z.setTransform(D, 0, 0, D, M * D, M * D);
      z.globalCompositeOperation = "destination-out";
      lamp_ = 1;
      for (const c of show) c.up.forEach((f) => f(z));
      lamp_ = 0;
      z.globalCompositeOperation = "source-over";
      for (const c of show) {
        const [x, y] = P((c.i + 1) * PITCH - HALF + 4, (c.j + 1) * PITCH - HALF + 4);
        for (const [yy, R, k, al] of [
          [y, 30 * U, 0.55, 0.42],
          [y - 18 * U, 11 * U, 1, 0.95],
        ]) {
          z.save();
          z.translate(x, yy);
          z.scale(1, k);
          const l = z.createRadialGradient(0, 0, 0, 0, 0, R);
          l.addColorStop(0, `rgb(255 226 150/${al})`);
          l.addColorStop(1, "rgb(255 214 120/0)");
          z.fillStyle = l;
          z.fillRect(-R, -R, 2 * R, 2 * R);
          z.restore();
        }
      }
    }
    for (const c of lots) c.up = null;
    /* The sky above the horizon, with hills far away. */
    dome = document.createElement("canvas");
    dome.width = land.width;
    dome.height = (HZ + 14 + M) * D;
    const k = dome.getContext("2d");
    k.setTransform(D, 0, 0, D, M * D, M * D);
    const l = k.createLinearGradient(0, -M, 0, HZ);
    (night ? ["#0c1738", "#1d2f66", "#46599a"] : ["#5fb2f7", "#a5d8ff", "#e9f6ff"]).forEach((c, i) => l.addColorStop(i / 2, c));
    k.fillStyle = l;
    k.fillRect(-M, -M, W + 2 * M, HZ + M);
    if (night)
      for (let i = 0; i < W / 6; i++) {
        k.fillStyle = `rgb(255 255 255/${0.3 + rnd(i + 2) * 0.7})`;
        k.beginPath();
        k.arc(rnd(i * 3 + 1) * W, rnd(i * 7 + 5) * HZ * 0.8, 0.4 + rnd(i * 5) * 0.9, 0, TAU);
        k.fill();
      }
    for (const [c, hh, f, o] of night
      ? [
          ["#2c3c74", 0.26, 5, 1],
          ["#24356a", 0.15, 8, 4],
        ]
      : [
          ["#a9cdea", 0.26, 5, 1],
          ["#93c3c9", 0.15, 8, 4],
        ]) {
      k.fillStyle = c;
      k.beginPath();
      k.moveTo(-M, HZ + 5);
      for (let x = -M; x <= W + M; x += 6)
        k.lineTo(x, HZ - HZ * hh * (0.5 + 0.3 * Math.sin((x / W) * f + o) + 0.2 * Math.sin((x / W) * f * 2.7 + o * 2)));
      k.lineTo(W + M, HZ + 5);
      k.fill();
    }
    people();
  }
  /* ---------- those who live there ---------- */
  const DIR = [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ],
    has = (i, j) => town.has(i + "," + j),
    open_ = (i, j, d) =>
      d === 0
        ? has(i, j) || has(i, j - 1)
        : d === 1
          ? has(i, j) || has(i - 1, j)
          : d === 2
            ? has(i - 1, j) || has(i - 1, j - 1)
            : has(i, j - 1) || has(i - 1, j - 1);
  function nodes() {
    const m = new Map();
    for (const c of town) {
      const [i, j] = c.split(",").map(Number);
      for (const n of [
        [i, j],
        [i + 1, j],
        [i, j + 1],
        [i + 1, j + 1],
      ])
        m.set(n + "", n);
    }
    return [...m.values()];
  }
  const TURN = 24,
    LANE = 5,
    WALK = LOT + 8,
    edge = (n, d, s) => {
      const [a, b] = DIR[d];
      return [n[0] * PITCH + a * s - b * LANE, n[1] * PITCH + b * s + a * LANE];
    },
    lane_ = (y, d) => unP(road(y) - d * 5.5 * U * depth_(y) * Math.hypot(1, (road(y + 1) - road(y - 1)) / 2), y);
  function people() {
    folk = [];
    let n = 0;
    const q = (k) => rnd(n * 13.7 + k * 3.1 + 2),
      add = (o) => {
        folk.push({ seed: q(9), go: 1, ...o });
        n++;
      },
      near = lots.filter((c) => c.pic);
    for (const c of near) {
      const walk = (kind, o) =>
        add({ kind, i: c.i, j: c.j, s: q(2) * 4 * WALK, d: q(1) < 0.5 ? -1 : 1, off: q(3) * 2.4 - 1.2, v: 9 + q(4) * 7, ...o });
      for (let k = 0; k < 2; k++) {
        walk("man");
        if (q(7) < 0.45) walk("dog", { lead: folk.at(-1) });
      }
      if (q(6) < 0.5) walk("cat", { v: 16 });
      if (q(8) < 0.22) walk("dog", { v: 24 });
      if (c.kind === "park") for (let k = 0; k < 3; k++) walk("man", { pond: true, s: k * 2 + q(2), v: 9 });
    }
    const all = nodes().filter((v) => {
        const [x, y] = P(v[0] * PITCH, v[1] * PITCH);
        return x > -60 && x < W + 60 && y < H + 40;
      }),
      kinds = ["car", "car", "police", "car", "bus", "car", "bike", "fire", "car", "bike", "car", "car"];
    const many = Math.min(26, Math.round(all.length * 0.75));
    for (let k = 0; k < many; k++) {
      const v = all[(k * 7) % all.length],
        d = [0, 1, 2, 3].find((d) => open_(v[0], v[1], (d + k) % 4));
      if (d === undefined) continue;
      const dir = (d + k) % 4;
      if (folk.some((f) => f.n && f.n + "" === v + "" && f.d === dir)) continue;
      const m = kinds[k % 12];
      add({
        car: true,
        kind: m === "bike" ? "bike" : "car",
        n: v,
        d: dir,
        s: 34 + q(1) * 20,
        v: m === "bike" ? 24 : m === "bus" ? 32 : 40,
        len: m === "bus" ? 34 : m === "fire" ? 29 : 22,
        ink: m === "car" ? q(7) : m,
      });
    }
    for (let k = 0; k < 4; k++) add({ car: true, kind: "car", out: k % 2 ? -1 : 1, y: HZ + (TY - HZ) * (0.1 + k * 0.2), v: 40, len: 22, ink: q(7) });
    folk.forEach((f) => place(f));
  }
  /** Where someone is on the ground, which way they face and who stands before whom. */
  function place(f) {
    let a, b, da, db;
    f.k = 1;
    if (!f.car) {
      const A0 = f.i * PITCH + HALF,
        B0 = f.j * PITCH + HALF;
      if (f.pond) {
        const t = f.s * f.d;
        a = A0 + 30 + Math.cos(t) * 22.3;
        b = B0 + 30 + Math.sin(t) * 22.3;
        da = -Math.sin(t) * f.d;
        db = Math.cos(t) * f.d;
      } else {
        const L = 4 * WALK,
          s = ((f.s % L) + L) % L,
          k = Math.floor(s / WALK),
          u = s - k * WALK - 4,
          o = 4 + f.off;
        [a, b] = [
          [u, -o],
          [LOT + o, u],
          [LOT - u, LOT + o],
          [-o, LOT - u],
        ][k];
        a += A0;
        b += B0;
        [da, db] = DIR[k].map((v) => v * f.d);
      }
      f.key = f.pond ? (f.i + f.j + 1) * PITCH + 1 + Math.sin(f.s * f.d + 0.8) * 0.4 : a + b;
    } else if (f.out) {
      [a, b] = lane_(f.y, f.out);
      const [c, d] = lane_(f.y + f.out * 2, f.out);
      da = c - a;
      db = d - b;
      f.k = depth_(f.y);
      f.key = a + b;
    } else if (f.way) {
      const [p0, p1, p2] = f.way,
        t = f.t,
        m = 1 - t;
      a = m * m * p0[0] + 2 * m * t * p1[0] + t * t * p2[0];
      b = m * m * p0[1] + 2 * m * t * p1[1] + t * t * p2[1];
      da = m * (p1[0] - p0[0]) + t * (p2[0] - p1[0]);
      db = m * (p1[1] - p0[1]) + t * (p2[1] - p1[1]);
      f.key = a + b;
    } else {
      [a, b] = edge(f.n, f.d, f.s);
      [da, db] = DIR[f.d];
      f.key = a + b;
    }
    const l = Math.hypot(da, db) || 1;
    f.a = a;
    f.b = b;
    f.dir = [da / l, db / l];
    [f.x, f.y_] = P(a, b);
    const sx = da - db;
    if (Math.abs(sx) > 0.05) f.side = sx > 0 ? 1 : -1;
  }
  /** One step. Only one car at a time may be on a crossing, and only when its way out is free. */
  function step(f, t, e) {
    if (f.lead) {
      Object.assign(f, { s: f.lead.s + f.lead.d * 12, d: f.lead.d, off: f.lead.off, go: f.lead.go });
      return place(f);
    }
    let want = 1;
    const drive = () => {
      f.go += (want - f.go) * (1 - Math.exp(-e * 9));
      return f.v * f.go * e;
    };
    if (!f.car) {
      if (f.kind === "cat" && Math.sin(t / 2600 + f.seed * 40) > 0.35) want = 0;
      f.s += f.pond ? drive() / 22 : f.d * drive();
      return place(f);
    }
    const cars = folk.filter((o) => o.car && o !== f),
      free = (n, d) =>
        !cars.some((o) => !o.out && !o.way && o.n + "" === n + "" && o.d === d && o.s < TURN + f.len / 2 + o.len / 2 + 4) &&
        !cars.some((o) => o.way && o.to && o.to.n + "" === n + "" && o.to.d === d);
    if (f.way) {
      f.t += drive() / f.far;
      if (f.t >= 1) {
        busy_.delete(f.lock);
        const g_ = f.to;
        f.way = null;
        f.out = g_.out;
        if (g_.out) f.y = TY - 26 * U;
        else {
          f.n = g_.n;
          f.d = g_.d;
          f.s = TURN;
        }
      }
      return place(f);
    }
    const enter = (n, p0, opts) => {
      const id = n + "";
      if (busy_.has(id) || !opts.length) return false;
      const g_ = opts[Math.floor(Math.random() * opts.length)];
      busy_.set(id, f);
      const p2 = g_.out ? lane_(TY - 26 * U, -1) : edge(n, g_.d, TURN),
        h = f.dir,
        w = g_.out ? [-0.71, -0.71] : DIR[g_.d],
        x = h[0] * w[1] - h[1] * w[0];
      let p1 = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2];
      if (Math.abs(x) > 0.2) {
        const m = ((p2[0] - p0[0]) * w[1] - (p2[1] - p0[1]) * w[0]) / x;
        p1 = [p0[0] + h[0] * m, p0[1] + h[1] * m];
      }
      Object.assign(f, {
        way: [p0, p1, p2],
        t: 0,
        lock: id,
        to: g_,
        out: 0,
        far: Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1,
      });
      return true;
    };
    if (f.out) {
      if (cars.some((o) => o.out === f.out && (o.y - f.y) * f.out > 0 && (o.y - f.y) * f.out < 34 * U * f.k)) want = 0;
      if (f.out > 0 && f.y >= TY - 26 * U) {
        if (
          enter(
            [0, 0],
            [f.a, f.b],
            [0, 1].filter((d) => free([0, 0], d)).map((d) => ({ n: [0, 0], d })),
          )
        )
          return place(f);
        want = 0;
        f.go = 0;
      }
      f.y += ((f.out * drive() * U * f.k) / Math.hypot(1, (road(f.y + 2) - road(f.y - 2)) / 4)) * 0.75;
      if (f.y < HZ - 12) f.out = 1;
      return place(f);
    }
    if (cars.some((o) => !o.way && !o.out && o.n + "" === f.n + "" && o.d === f.d && o.s > f.s && o.s - f.s < f.len / 2 + o.len / 2 + 6)) want = 0;
    if (f.s >= PITCH - TURN) {
      const n = [f.n[0] + DIR[f.d][0], f.n[1] + DIR[f.d][1]],
        opts = [0, 1, 2, 3].filter((d) => d !== (f.d + 2) % 4 && open_(n[0], n[1], d) && free(n, d)).map((d) => ({ n, d }));
      if (!n[0] && !n[1] && f.d > 1 && f.kind !== "bike" && !cars.some((o) => o.out === -1 && o.y > TY - 70 * U)) opts.push({ out: -1 }, { out: -1 });
      if (enter(n, edge(f.n, f.d, f.s), opts)) return place(f);
      want = 0;
      f.go = 0;
    }
    f.s = Math.min(PITCH - TURN, f.s + drive());
    place(f);
  }
  const stick = (c, w, ...p) => {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  };
  const SHADE = "rgb(20 40 70/.22)",
    cast = (h, w) => stick("rgb(20 40 80/.26)", w, [0, 0], [SX * h, SY * h]);
  /** All that stands still throws its shadow away from the sun; drawn anew only when the sun has moved. */
  function shadows() {
    if (Math.abs(cast_ - east) < 0.004) return;
    cast_ = east;
    const k = D / 2;
    shade_ ??= document.createElement("canvas");
    shade_.width = Math.ceil((W + 2 * M) * k);
    shade_.height = Math.ceil((H + 2 * M) * k);
    const q = shade_.getContext("2d");
    q.setTransform(k, 0, 0, k, M * k, M * k);
    q.fillStyle = "#14285a";
    for (const o of shady) {
      const dx = SX * o.h,
        dy = SY * o.h;
      if (o.p) {
        const far = o.p.map(([x, y]) => [x + dx, y + dy]),
          f = (...p) => {
            q.beginPath();
            p.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y)));
            q.closePath();
            q.fill();
          };
        f(...far);
        for (let i = 0; i < 4; i++) {
          const j = (i + 1) % 4;
          f(o.p[i], o.p[j], far[j], far[i]);
        }
      } else {
        q.beginPath();
        q.ellipse(o.x + dx, o.y + dy, o.r * 1.1, o.r * 0.75, Math.atan2(dy, dx) * 0.3, 0, TAU);
        q.fill();
        q.lineWidth = o.r * 0.3;
        q.strokeStyle = "#14285a";
        q.beginPath();
        q.moveTo(o.x, o.y);
        q.lineTo(o.x + dx, o.y + dy);
        q.stroke();
      }
    }
  }
  function man(f, t, A, wet) {
    const v = (k) => (f.seed * k) % 1,
      run = f.go > 0.2 ? Math.sin((t / 1000) * 9 + v(50) * 6) : 0,
      skin = pick(["#f6cfae", "#e0a67c", "#9a6546", "#ffdcc0"], v(31)),
      top = pick(["#e8486b", "#2f7fe0", "#ffb020", "#36a56b", "#8a5be0", "#ff7a3d", "#17a2b8"], v(17)),
      leg = pick(["#27406b", "#4a4f63", "#7a4b34"], v(23)),
      small = v(41) < 0.2 ? 0.72 : 1;
    cast(15 * small, 5);
    g.scale(f.side * small, small);
    g.translate(0, -Math.abs(Math.sin(t / 190 + v(50) * 6)) * A * 5);
    stick(leg, 2.3, [0, -7], [run * 2.8, -0.4]);
    stick(leg, 2.3, [0, -7], [-run * 2.8, -0.4]);
    if (v(61) < 0.35) {
      g.fillStyle = top;
      g.beginPath();
      g.moveTo(-1.6, -13);
      g.lineTo(1.6, -13);
      g.lineTo(4, -4.5);
      g.lineTo(-4, -4.5);
      g.fill();
    } else stick(top, 5.4, [0, -11.4], [0, -8]);
    if (A > 0.25 && !wet) {
      const u2 = Math.sin(t / 190 + v(50) * 6) * 2;
      stick(skin, 1.6, [-2, -12], [-5, -16 - u2]);
      stick(skin, 1.6, [2, -12], [5, -16 + u2]);
    } else stick(skin, 1.6, [0, -12], [run * -2.6 + 1, -7.4]);
    dot(0, -16.4, 2.9, 3, skin);
    dot(-0.6, -17.6, 3, 2.1, pick(["#3a2a20", "#7a4a24", "#e2b24a", "#22242e", "#b9bcc6"], v(71)));
    if (wet) {
      stick("#4a4f63", 0.8, [2, -9], [2, -23]);
      g.fillStyle = top;
      g.beginPath();
      g.arc(2, -21, 8.5, Math.PI, TAU);
      g.fill();
      g.fillStyle = "rgb(255 255 255/.35)";
      g.beginPath();
      g.ellipse(2, -21, 3, 8.5, 0, Math.PI, TAU);
      g.fill();
    } else if (small < 1) {
      stick("#8a93a5", 0.6, [3, -9], [5, -27]);
      dot(5, -30, 3.6, 4.2, top);
      dot(4, -31.4, 1, 1.3, "rgb(255 255 255/.6)");
    }
  }
  function beast(f, t) {
    const cat = f.kind === "cat",
      v = (k) => (f.seed * k) % 1,
      c = cat ? pick(["#f0943a", "#3a3d4a", "#b9bcc6", "#ffffff"], v(19)) : pick(["#a5683a", "#f2e3cc", "#4a3a34", "#d99a55"], v(19)),
      r = f.go > 0.2 ? (t / 1000) * (cat ? 13 : 15) + v(9) * 6 : 0,
      z = cat ? 0.8 : 1;
    cast(7, 4.5);
    g.scale(f.side * z, z);
    if (cat && f.go <= 0.2) {
      dot(0, -3.2, 2.8, 3.4, c);
      stick(c, 1.4, [-2, -1], [-5, -0.8], [-6.5, -2.5]);
    } else {
      for (const [x, p] of [
        [-3.6, 0],
        [-2.6, 3],
        [2.8, 1.6],
        [3.8, 4.6],
      ])
        stick(c, 1.5, [x, -4], [x + (r ? Math.sin(r + p) * 2 : 0), -0.2]);
      dot(0, -5, 5, 2.3, c);
      if (cat) stick(c, 1.4, [-4.6, -5.6], [-6.4, -9], [-5.6 + Math.sin(t / 300), -12]);
      else stick(c, 1.6, [-4.6, -5.8], [-7, -8.6 + Math.sin(t / 60) * 1.3]);
    }
    const hx = cat && f.go <= 0.2 ? 0.8 : 5.2;
    dot(hx, -8, 2.5, 2.2, c);
    if (cat) {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(hx - 2.2, -9);
      g.lineTo(hx - 1.6, -12);
      g.lineTo(hx, -9.8);
      g.lineTo(hx + 1.6, -12);
      g.lineTo(hx + 2.2, -9);
      g.fill();
    } else {
      dot(hx + 2.3, -7.4, 1.7, 1.2, c);
      dot(hx + 3.8, -7.8, 0.7, 0.6, "#22242e");
      dot(hx - 1.2, -7.4, 1, 2, "rgb(50 30 20/.5)");
    }
    dot(hx + 0.8, -8.4, 0.5, 0.6, "#22242e");
  }
  /** A car as a solid, seen from any side. turn: which of the four ways, or a direction on the ground. */
  function wagon(q, a, b, turn, k, o) {
    const [ux, uy] = Array.isArray(turn) ? turn : DIR[turn],
      L = o.len ?? 22,
      wd = 9.5,
      ink = o.ink,
      c =
        ink === "police"
          ? "#f4f8ff"
          : ink === "fire"
            ? "#e2382f"
            : ink === "medic"
              ? "#ffffff"
              : ink === "bus"
                ? "#ffc93b"
                : pick(["#f0525f", "#3f8cf0", "#ffffff", "#35b58a", "#ff8f3f", "#9a6be8"], ink),
      [X0, Y0] = P(a, b);
    const pt = (l, w, z) => {
        const m = l * ux - w * uy,
          n = l * uy + w * ux;
        return [X0 + (m - n) * CX * U * k, Y0 + (m + n) * SN * U * k - z * ZK * U * k];
      },
      fill = (p, f) => {
        q.fillStyle = f;
        q.beginPath();
        p.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y)));
        q.closePath();
        q.fill();
      };
    const box = (l0, l1, w, z0, z1, side, top) => {
      const cs = [
        [l0, -w],
        [l1, -w],
        [l1, w],
        [l0, w],
      ];
      for (let i = 0; i < 4; i++) {
        const p = cs[i],
          r = cs[(i + 1) % 4],
          A0 = pt(...p, z0),
          B0 = pt(...r, z0);
        if (A0[0] <= B0[0]) continue;
        const tone = Math.abs(B0[1] - A0[1]) < 1 ? 0.12 : B0[1] > A0[1] ? 0.26 * east : 0.26 * (1 - east);
        fill([A0, B0, pt(...r, z1), pt(...p, z1)], css(mix(rgb(side), [24, 34, 70], tone)));
      }
      fill(
        cs.map((p) => pt(...p, z1)),
        top,
      );
    };
    const h = L / 2,
      w = wd / 2,
      tall = ink === "bus" || ink === "fire" || ink === "medic";
    {
      const v = ([x, y]) => [x + SX * 6 * U * k, y + SY * 6 * U * k];
      fill([pt(-h, -w, 0), pt(h, -w, 0), pt(h, w, 0), pt(-h, w, 0)].map(v), "rgb(20 40 80/.3)");
    }
    box(-h, h, w, 0.4, 1.6, "#2b3346", "#2b3346");
    if (tall) {
      box(-h, h, w, 1.6, 6, c, c);
      box(-h + 0.6, h - 0.6, w - 0.2, 6, 9.4, "#4a6d92", c);
      box(-h, h, w, 9.4, 11, c, lit(c, 0.35));
      if (ink === "fire") {
        box(-h + 2, h - 9, 1.6, 11, 12.4, "#d9dee6", "#f3f6fa");
      }
      if (ink === "medic") {
        const z = 11.1;
        fill([pt(-4, -1, z), pt(4, -1, z), pt(4, 1, z), pt(-4, 1, z)], "#e0374a");
        fill([pt(-1, -3.6, z), pt(1, -3.6, z), pt(1, 3.6, z), pt(-1, 3.6, z)], "#e0374a");
      }
    } else {
      box(-h, h, w, 1.6, 5.4, c, lit(c, 0.12));
      if (ink === "police") box(-h + 0.1, h - 0.1, w + 0.05, 2.6, 4, "#2d6fd0", "#f4f8ff");
      box(-h * 0.62, h * 0.36, w - 0.7, 5.4, 8.6, "#3c5878", lit(c, 0.35));
    }
    for (const s of [-1, 1])
      fill(
        [
          pt(h + 0.05, s * w * 0.75 - 1, 3),
          pt(h + 0.05, s * w * 0.75 + 1, 3),
          pt(h + 0.05, s * w * 0.75 + 1, 4.6),
          pt(h + 0.05, s * w * 0.75 - 1, 4.6),
        ],
        ux + uy > -0.2 ? "#fff6b8" : "#0000",
      );
    if (ink === "police" || ink === "fire" || ink === "medic") {
      const z = tall ? 11 : 8.6,
        l = tall ? h - 5 : -1;
      box(l - 1, l + 1, 3.2, z, z + 1.6, "#2f7fff", o.blink ? "#b9dcff" : "#2f7fff");
    }
  }
  function bike(f, t) {
    cast(16, 5);
    g.scale(f.side, 1);
    g.strokeStyle = "#2b3346";
    g.lineWidth = 1.1;
    for (const x of [-5, 5]) {
      g.beginPath();
      g.arc(x, -3.4, 3.3, 0, TAU);
      g.stroke();
    }
    stick("#e8486b", 1.3, [-5, -3.4], [-1, -8], [4, -8], [5, -3.4]);
    const a = (t / 110) * f.go;
    stick("#27406b", 2, [-1.5, -10], [1.6 + Math.cos(a), -6.5], [Math.cos(a) * 1.6, -3 + Math.sin(a) * 1.6]);
    stick("#36a56b", 4.4, [-1, -11], [1, -15]);
    stick("#f6cfae", 1.5, [1, -14.5], [4.4, -9.4]);
    dot(2, -19, 2.8, 2.9, "#f6cfae");
    dot(1.8, -20.4, 3.1, 2, "#ffb020");
  }
  /** Small things that move on the lots themselves. */
  function living({ kind, a, b, z }, s) {
    const [x, y] = P(a, b, z);
    if (kind === "pond")
      for (let k = 0; k < 3; k++) {
        const f = s * 0.25 + k * 2.1,
          r = (k ? 7 : 9.5) * U;
        pose(x + Math.cos(f) * r * 1.2, y + Math.sin(f) * r * 0.75 - 2 * U, 7 * U, 0, () => {
          dot(0, 0.32, 0.62, 0.12, "rgb(255 255 255/.6)");
          g.scale(Math.sin(f) > 0 ? -1 : 1, 1);
          duck();
        });
      }
    if (kind === "fountain") {
      for (let k = 0; k < 14; k++) {
        const f = (s * 0.9 + k / 14) % 1,
          w = k * 2.4;
        dot(
          x + Math.cos(w) * f * 9 * U,
          y + Math.sin(w) * f * 5 * U - Math.sin(f * Math.PI) * 15 * U,
          1.4 * U,
          1.6 * U,
          k % 2 ? "#ffffff" : "#bfe2fb",
        );
      }
    }
    if (kind === "beacon") {
      const on = Math.sin(s * 9) > 0;
      if (on) dot(x, y, 6 * U, 6 * U, "rgb(90 160 255/.35)");
      dot(x, y, 2.4 * U, 2.6 * U, on ? "#9fd0ff" : "#2f6fe0");
    }
    if (kind === "ball") {
      const bx = Math.sin(s * 0.9) * 17,
        by = Math.sin(s * 1.7) * 4,
        [X_, Y_] = P(a + bx, b + by);
      for (let k = 0; k < 4; k++) {
        const [mx, my] = P(
          a + Math.sin(s * 0.9 - 0.25 - k * 0.2) * (16 - k * 3) + (k % 2 ? 5 : -4),
          b + Math.sin(s * 1.7 - 0.3 - k * 0.4) * 4 + (k - 1.5) * 2.4,
        );
        pose(mx, my, U * 0.8, 0, () =>
          man({ seed: [0.13, 0.06, 0.21, 0.33][k], go: 1, side: Math.cos(s * 0.9 - 0.25) > 0 ? 1 : -1 }, s * 1000, 0, false),
        );
      }
      dot(X_, Y_, 2 * U, 0.8 * U, SHADE);
      dot(X_, Y_ - (2 + Math.abs(Math.sin(s * 5)) * 5) * U, 1.9 * U, 1.9 * U, "#fff");
    }
  }
  /** Draws the land and moves everyone on it. A: how strongly they feel the music. */
  function ground(t, dt, A) {
    const still = calm.matches,
      s = still ? 3 : t / 1000,
      e = dt / 1000,
      wet = fx && (fx.name === "deszcz" || fx.name === "grad") && t > fx.t + 300 && t < fx.t + fx.T;
    g.save();
    g.translate(-px * 3, -py * 2);
    SX = -(east - 0.5) * 2.5;
    SY = 0.5;
    g.drawImage(land, -M, -M, W + 2 * M, H + 2 * M);
    shadows();
    g.globalAlpha = night ? 0.45 : 0.36;
    g.drawImage(shade_, -M, -M, W + 2 * M, H + 2 * M);
    g.globalAlpha = 1;
    g.drawImage(woods, -M, -M, W + 2 * M, H + 2 * M);
    g.lineCap = g.lineJoin = "round";
    /* A boat on its stretch of the river, a windmill, a tractor at work. */
    const from = road(YB) + 45 * U,
      to = W - 18 * U,
      w = (Math.sin(s * 0.12) + 1) / 2,
      bx = from + (to - from) * w,
      dir = Math.cos(s * 0.12) < 0 ? -1 : 1;
    if (to > from)
      pose(bx, river(bx) + Math.sin(s * 2), U * 0.8, Math.sin(s * 1.6) * 0.05, () => {
        g.scale(dir, 1);
        dot(0, 3, 13, 3, "rgb(255 255 255/.5)");
        g.fillStyle = "#a5532f";
        g.beginPath();
        g.moveTo(-11, -2);
        g.lineTo(11, -2);
        g.lineTo(7, 4);
        g.lineTo(-8, 4);
        g.fill();
        stick("#6b3a22", 1.3, [0, -2], [0, -22]);
        g.fillStyle = "#fff";
        g.beginPath();
        g.moveTo(1, -21);
        g.lineTo(11, -5);
        g.lineTo(1, -5);
        g.fill();
        g.fillStyle = "#f0525f";
        g.beginPath();
        g.moveTo(-1, -18);
        g.lineTo(-8, -5);
        g.lineTo(-1, -5);
        g.fill();
      });
    pose(W * 0.1, TY * 0.93, U * 1.05, 0, () => {
      cast(34, 11);
      g.fillStyle = "#fff4df";
      g.beginPath();
      g.moveTo(-8, 0);
      g.lineTo(-5, -27);
      g.lineTo(5, -27);
      g.lineTo(8, 0);
      g.fill();
      g.fillStyle = "#c9523c";
      g.beginPath();
      g.arc(0, -27, 6, Math.PI, TAU);
      g.fill();
      g.fillStyle = "#7a4b34";
      g.fillRect(-2.2, -8, 4.4, 8);
      g.translate(0, -28);
      g.rotate(s * (0.6 + A));
      for (let k = 0; k < 4; k++) {
        g.rotate(Math.PI / 2);
        stick("#7a4b34", 1.2, [0, 0], [0, -20]);
        g.fillStyle = "rgb(255 255 255/.92)";
        g.fillRect(0.6, -20, 5, 14);
      }
    });
    {
      const a = (Math.sin(s * 0.16) + 1) / 2,
        d = Math.cos(s * 0.16) < 0 ? -1 : 1;
      pose(W * 0.2 + a * W * 0.16, TY * 0.985, U * 0.85, 0, () => {
        g.scale(d, 1);
        stick("rgb(20 40 80/.26)", 9, [-5, 0], [-5 + SX * 14 * d, SY * 14]);
        g.fillStyle = "#e2483f";
        g.fillRect(-7, -12, 18, 8);
        g.fillStyle = "#9cc9ea";
        g.fillRect(-7, -20, 9, 8);
        g.fillStyle = "#c93a33";
        g.fillRect(-8, -21.5, 11, 2.4);
        stick("#4a4f63", 1.4, [8, -12], [8, -17]);
        dot(-5, -4, 5.2, 5.2, "#2b3346");
        dot(-5, -4, 2.2, 2.2, "#ffd23b");
        dot(8, -2.6, 3.2, 3.2, "#2b3346");
        dot(8, -2.6, 1.3, 1.3, "#ffd23b");
      });
    }
    if (!still) folk.forEach((f) => step(f, t, e));
    for (const f of [...lots, ...folk].sort((m, n) => m.key - n.key)) {
      if (f.pic) {
        if (east < 0.97) g.drawImage(f.pic, f.px, f.py, f.pw, f.ph);
        if (east > 0.03) {
          g.globalAlpha = east < 0.97 ? east : 1;
          g.drawImage(f.pic2, f.px, f.py, f.pw, f.ph);
          g.globalAlpha = 1;
        }
      } else if (f.v === undefined) {
        if (f.a !== undefined) living(f, s);
      } else if (f.x < -50 * U || f.x > W + 50 * U || f.y_ > H + 40 * U) continue;
      else if (f.kind === "car") wagon(g, f.a, f.b, f.dir, f.k, { len: f.len, ink: f.ink, blink: !still && Math.sin(s * 9) > 0 });
      else {
        if (f.lead) stick("#4a4f63", 0.9 * U, [f.lead.x + f.side * 2 * U, f.lead.y_ - 9 * U], [f.x - f.side * U, f.y_ - 6 * U]);
        pose(f.x, f.y_, U * f.k * 0.92, 0, () => (f.kind === "man" ? man(f, t, A, wet) : f.kind === "bike" ? bike(f, t) : beast(f, t)));
      }
    }
    if (night) {
      g.globalCompositeOperation = "multiply";
      g.fillStyle = "#5565a8";
      g.fillRect(-M, HZ - 12, W + 2 * M, H - HZ + 12 + M);
      g.globalCompositeOperation = "source-over";
      g.drawImage(glow_, -M, -M, W + 2 * M, H + 2 * M);
      for (const f of folk)
        if (f.kind === "car" && f.x > -30 * U && f.x < W + 30 * U && f.y_ < H + 30 * U) {
          const [u1, u2] = f.dir,
            c = (l, w) => P(f.a + (u1 * l - u2 * w) * f.k, f.b + (u2 * l + u1 * w) * f.k, 2 * f.k),
            p = c(f.len / 2, 0),
            e2 = c(f.len / 2 + 26, 0),
            l = g.createLinearGradient(...p, ...e2);
          l.addColorStop(0, "rgb(255 240 180/.75)");
          l.addColorStop(1, "rgb(255 240 180/0)");
          g.fillStyle = l;
          g.beginPath();
          [c(f.len / 2, -3), c(f.len / 2, 3), c(f.len / 2 + 26, 10), c(f.len / 2 + 26, -10)].forEach(([x, y], i) =>
            i ? g.lineTo(x, y) : g.moveTo(x, y),
          );
          g.fill();
        }
    }
    g.drawImage(dome, -M, -M, W + 2 * M, HZ + 14 + M);
    if (night && !still)
      for (let i = 0; i < 9; i++)
        dot(rnd(i * 11 + 3) * W, rnd(i * 13 + 1) * HZ * 0.6, 1.6, 1.6, `rgb(255 255 255/${0.5 + 0.5 * Math.sin(s * 2 + i * 2)})`);
    /* Music comes out of the chimneys, birds cross the valley. */
    if (A > 0.02 && !still)
      homes.forEach(([x, y], i) => {
        if (i % 3) return;
        const f = (s * 0.32 + i * 0.37) % 1;
        g.globalAlpha = Math.min(1, A * 2) * Math.sin(f * Math.PI);
        pose(x + Math.sin(f * 7 + i) * 6 * U, y - f * 34 * U, 11 * U, Math.sin(f * 6 + i) * 0.35, () => {
          g.fillStyle = pick(["#1b6fe0", "#e8486b", "#8a5be0"], (i * 0.31) % 1);
          g.fill(NOTE);
        });
      });
    g.globalAlpha = 1;
    {
      const f = (s * 0.035) % 1,
        x = -60 + f * (W + 160),
        y = TY * (0.5 - 0.25 * f);
      for (let k = 0; k < 5; k++) {
        const bx = x - Math.abs(k - 2) * 13 * U,
          by = y + (k - 2) * 9 * U,
          fl = Math.sin(s * 9 + k) * 3;
        dot(bx + 10 * U, by + 32 * U, 4 * U, 1.5 * U, "rgb(20 60 60/.14)");
        stick("#ffffff", 2.2 * U, [bx - 3 * U, by - (5 + fl) * U], [bx, by], [bx - 3 * U, by + (5 + fl) * U]);
      }
    }
    g.restore();
    /* A morning mist lies over the land until the radio plays. */
    const aim = mode === "playing" ? 0 : 1;
    mist = still ? aim : mist + (aim - mist) * (1 - Math.exp(-dt / 500));
    if (mist > 0.01) {
      g.fillStyle = night ? `rgb(12 20 52/${0.3 * mist})` : `rgb(232 243 255/${0.34 * mist})`;
      g.fillRect(0, 0, W, H);
    }
    /* Low sun at either end of the sky: warm light. */
    const low = Math.abs(east - 0.5) * 2;
    if (!night && low > 0.4) {
      g.fillStyle = `rgb(255 150 60/${(0.16 * (low - 0.4)) / 0.6})`;
      g.fillRect(0, 0, W, H);
    }
  }
  let SAFE = 0;
  /* The camera follows the mouse, a finger on the relief, or the tilt of an Android phone. */
  listen(
    window,
    "pointermove",
    (e) => {
      if (calm.matches) return;
      tx = (e.clientX / W) * 2 - 1;
      ty = (e.clientY / H) * 2 - 1;
      stir();
    },
    { passive: true },
  );
  let rest = null;
  listen(window, "deviceorientation", (e) => {
    if (calm.matches || e.gamma === null) return;
    rest ??= e.beta;
    const c = (v) => Math.max(-1, Math.min(1, v));
    rest += (e.beta - rest) * 0.01;
    const a = c(e.gamma / 28),
      b = c((e.beta - rest) / 22);
    if (Math.abs(a - tx) + Math.abs(b - ty) > 0.03) {
      tx = a;
      ty = b;
      wake();
    }
  });
  function wake() {
    if (!frame && W && !life.signal.aborted) frame = requestAnimationFrame(draw);
  }
  /** Somebody is here: the town may move for another minute. */
  function stir() {
    stirred = performance.now();
    wake();
  }
  function draw(t) {
    frame = 0;
    const raw = last ? t - last : 16,
      dt = Math.min(50, raw);
    last = t;
    /* A weak device gets a smaller canvas. */
    if (!weak) {
      slow = slow * 0.95 + raw * 0.05;
      if (slow > 26) {
        weak = true;
        Q = 1;
        size();
        cancelAnimationFrame(frame);
        frame = 0;
      }
    }
    const still = calm.matches,
      on = mode === "playing",
      s = t / 1000;
    amp += ((on ? 0.15 + 0.85 * vol : 0) - amp) * (1 - Math.exp(-dt / 200));
    const gx = still ? 0 : tx + (on ? Math.sin(s * 0.5) * 0.25 : 0),
      gy = still ? 0 : ty * 0.8 + (on ? Math.cos(s * 0.4) * 0.2 : 0),
      follow = 1 - Math.exp(-dt / 180);
    px += (gx - px) * follow;
    py += (gy - py) * follow;
    if (Math.random() < dt / 260) goal = 0.25 + Math.random() * 0.75;
    level += (goal - level) * (1 - Math.exp(-dt / 110));
    g.setTransform(D, 0, 0, D, 0, 0);
    g.globalAlpha = 1;
    const A = still ? 0 : amp;
    drift(dt);
    ground(t, dt, A);
    const c = sun(t, A, dt),
      a = sky(t, A, dt),
      b = lettering(t, A);
    /* With the radio off the town falls asleep after a minute, to spare the battery. With less motion asked for it stands still. */
    if (still ? a || c : active() || searching || a || c || t - stirred < REST) wake();
    else last = 0;
  }
  SAFE = parseFloat(getComputedStyle($("app")).paddingTop) || 0;
  const resize = () => {
    if (W && !life.signal.aborted) {
      size();
      stir();
    }
  };
  listen(window, "resize", resize);
  listen(window, "keydown", stir);
  listen(calm, "change", wake);
  document.fonts.load("800 40px Anybody", "aŚ").then(resize, () => {});
  return {
    update,
    moveSun,
    destroy() {
      life.abort();
      cancelAnimationFrame(frame);
      clearInterval(clock_);
      tint_("#ffffff");
      clouds.replaceChildren();
      hearts.replaceChildren();
    },
  };
}
