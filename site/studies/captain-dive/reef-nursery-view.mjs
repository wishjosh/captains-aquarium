import { paint } from "./palette.mjs?v=kid58";

const LIFE = .72;
const stones = [1, .84, 1.15, .91, 1.03];
const sizes = [128, 209, 301, 392];
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function nurseryView(canvas) {
  const ctx = canvas.getContext("2d");
  const rings = [];
  let background, w = 0, h = 0, leafScale = 1;
  let fingerX = .5, fingerY = .48, targetX = 0, targetY = 0, bend = 0, rake = 0, open = 0, lastRing = -Infinity;
  const reduced = reducedMotion();

  function face(ink, points, color) {
    ink.fillStyle = color;
    ink.beginPath();
    ink.moveTo(...points[0]);
    for (const point of points.slice(1)) ink.lineTo(...point);
    ink.closePath();
    ink.fill();
  }
  function resize() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const newWidth = Math.max(620, Math.round(550 * width / height));
    const newHeight = Math.round(newWidth * height / width);
    if (w === newWidth && h === newHeight) return;
    w = canvas.width = newWidth;
    h = canvas.height = newHeight;
    leafScale = Math.min(w / 620, h / 690);
    background = document.createElement("canvas");
    background.width = w;
    background.height = h;
    const ink = background.getContext("2d");
    const water = ink.createLinearGradient(0, 0, 0, h);
    water.addColorStop(0, paint.sky);
    water.addColorStop(.31, paint.surface);
    water.addColorStop(1, paint.deep);
    ink.fillStyle = water;
    ink.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) {
      const x = w * (.1 + i * .18);
      face(ink, [[x, 0], [x + 30, 0], [x + 142, h * .86], [x + 85, h * .9]], paint.paper + "25");
    }
    face(ink, [[0, h * .83], [w * .21, h * .88], [w * .63, h * .91], [w, h * .83], [w, h], [0, h]], paint.sand);
    face(ink, [[0, h * .95], [w * .4, h * .97], [w * .8, h * .93], [w, h * .96], [w, h], [0, h]], paint.gravel.plate);
    ink.fillStyle = paint.paper;
    for (let i = 0; i < 38; i++) ink.fillRect((i * 103.3) % w, h * (.93 + .058 * ((i * .471) % 1)), 4 + i % 5, 2);
    ink.strokeStyle = paint.paper + "ae";
    ink.lineWidth = 2.5;
    for (const [y, spread] of [[.06, .85], [.085, .6], [.112, .4]]) {
      ink.beginPath();
      ink.moveTo(w * .04, h * y);
      ink.bezierCurveTo(w * .29, h * (y - .029), w * .53, h * (y + .017), w * spread, h * (y - .02));
      ink.stroke();
    }
  }
  function blade(x, y, reach, rise, width, color) {
    face(ctx, [[x, y], [x + reach * .20 - width * .7, y - rise * .38],
      [x + reach * .58 - width, y - rise * .77], [x + reach, y - rise],
      [x + reach * .72 + width, y - rise * .54], [x + reach * .38 + width * .63, y - rise * .25]], color);
    ctx.strokeStyle = paint.weed[1] + "af";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + reach * .48, y - rise * .60);
    ctx.lineTo(x + reach * .85, y - rise * .89);
    ctx.stroke();
  }
  function tuft(i, height, stage, time, pulse) {
    const x = w * (.11 + .195 * i), y = h * (.86 - .028 * (i % 2)), s = leafScale;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    face(ctx, [[-43, 28], [-39, 2], [-14, -16], [20, -15], [40, 4], [41, 25]], paint.stone[2]);
    face(ctx, [[-39, 2], [-14, -16], [20, -15], [40, 4], [-9, 14]], paint.stone[1]);
    face(ctx, [[-43, 28], [-9, 14], [40, 4], [41, 25]], paint.stone[0]);

    const near = Math.max(.28, 1 - Math.hypot((x / w - fingerX) * 1.24, (y / h - fingerY - .22) * .85));
    const lean = bend * near + rake * (i < 2 ? -.24 : .24) + .045 * Math.sin(i * 1.2);
    const spread = .52 + open * .49 + pulse * .14;
    const extent = height * stones[i];
    ctx.rotate(Math.max(-1.32, Math.min(1.32, lean)));
    ctx.strokeStyle = paint.care.root;
    ctx.lineWidth = 4.5 + stage;
    ctx.beginPath();
    ctx.moveTo(0, 3);
    ctx.quadraticCurveTo(-8, -extent * .36, 2, -extent * .83);
    ctx.stroke();
    for (let j = 0; j < 3 + (stage > 1); j++) {
      const from = .22 + j * .15;
      for (const side of [-1, 1]) {
        const reach = extent * (.25 - j * .039) * side * spread;
        blade(-3, -extent * from, reach, extent * (.31 - j * .032),
          (9 + stage * 2.5 - j) * spread, side < 0 ? paint.kelp[0] : paint.kelp[2]);
      }
    }
    blade(0, -extent * .51, 10, extent * .49, (12 + stage * 2) * spread, open > .45 ? paint.weed[1] : paint.kelp[1]);
    if (open > .3 || pulse > 0) {
      for (let k = 0; k < 3; k++) {
        const beat = reduced ? .65 : (1 + Math.sin(time * 6 + i * 2.3 + k * 2)) / 2;
        const sx = (k - 1) * extent * .15, sy = -extent * (.48 + k * .20);
        const radius = (2 + 4 * beat + 4 * pulse) * Math.max(open, pulse);
        face(ctx, [[sx - radius, sy], [sx, sy - radius * 1.6], [sx + radius, sy], [sx, sy + radius * 1.6]], paint.sun);
      }
    }
    ctx.restore();
  }
  return {
    stir(x, y, dx, dy, time, flow) {
      fingerX = x;
      fingerY = y;
      targetX = flow === "strong" ? Math.sign(dx || .01) * 1.5 : Math.max(-.63, Math.min(.63, dx * 10));
      targetY = Math.max(-.7, Math.min(.7, dy * 7));
      if (time - lastRing < .064) return;
      lastRing = time;
      rings.push({ x, y, dx, dy, time, strong: flow === "strong" });
    },
    draw({ time, dt, flow, size, stage, bloom }) {
      resize();
      if (!background) return;
      const calm = flow === "still", more = flow !== "strong";
      const age = time - bloom;
      const pulse = age < .65 && !reduced ? Math.sin(Math.PI * Math.min(age / .65, 1)) : 0;
      const jump = age < .37 && !reduced ? (1 - age / .37) ** 2 : 0;
      const height = sizes[stage] + (size - stage) * ((sizes[stage + 1] ?? sizes[stage]) - sizes[stage]) - 56 * jump;
      // A quick bend follows the contact. Leaving it lets the leaves spring back and settle.
      const damp = 1 - Math.exp(-dt * 13);
      const since = time - lastRing;
      const recoil = calm && !reduced && since < 1.4 ? .18 * Math.sin(since * 20) * Math.exp(-since * 4) : 0;
      bend += ((calm ? .29 + recoil : targetX) - bend) * damp;
      rake += ((calm ? 0 : targetY) - rake) * damp;
      open += ((stage === 3 || !calm && more ? 1 : 0) - open) * damp;
      ctx.drawImage(background, 0, 0);
      for (let i = 0; i < stones.length; i++) tuft(i, height, stage, time, pulse);
      while (rings.length && time - rings[0].time >= LIFE) rings.shift();
      for (const ring of rings) {
        const t = (time - ring.time) / LIFE;
        const x = (ring.x + ring.dx * t * 1.7) * w, y = (ring.y + ring.dy * t * 1.1) * h;
        const r = leafScale * (15 + t * (ring.strong ? 138 : 102));
        ctx.globalAlpha = (1 - t) ** 1.45 * .87;
        ctx.strokeStyle = paint.paper;
        ctx.lineWidth = ring.strong ? 4 : 2.8;
        ctx.beginPath();
        ctx.ellipse(x, y, r, r * .39, -.24 + ring.dy * 2, .05, Math.PI * 1.88);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },
  };
}
