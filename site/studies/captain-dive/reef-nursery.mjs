import { GROW_SECONDS } from "./reef-restore-state.mjs?v=kid51";
import { restoreWords as words } from "./reef-restore-lines.mjs?v=kid51";
import { paint } from "./palette.mjs?v=kid51";

export function growFrame(grow, flow, time, held, dt) {
  const stage = Math.min(2, Math.floor(grow / 12));
  const band = .51 + Math.sin(time * (.52 + stage * .16)) * (.10 + stage * .038);
  const water = Math.max(0, Math.min(1, flow + dt * (held ? .47 : -.34)));
  return {
    water, band, grow: Math.min(GROW_SECONDS, grow + (Math.abs(water - band) <= .19 ? dt : 0)),
  };
}
export function showNursery(dialog, state, save, finish, enableTap) {
  dialog.className = "restore-scene restore-nursery";
  dialog.innerHTML = `<div class="restore-aquarium"><canvas width="620" height="760" aria-hidden="true"></canvas>
    <div class="restore-letters" aria-live="polite"></div></div>
    <p id="restore-instruction"></p><div class="restore-flow" aria-hidden="true"><i></i><b></b></div>
    <button class="key hand" type="button"></button>`;
  const canvas = dialog.querySelector("canvas"), ctx = canvas.getContext("2d");
  const line = dialog.querySelector("p"), button = dialog.querySelector("button");
  const meter = dialog.querySelector(".restore-flow"), letters = dialog.querySelector(".restore-letters");
  dialog.setAttribute("aria-labelledby", line.id);
  line.textContent = words.grow;
  button.textContent = words.grow;
  line.hidden = true;
  dialog.setAttribute("aria-label", words.grow);
  dialog.removeAttribute("aria-labelledby");
  let held = false, water = .16, time = 0, last = performance.now(), written = -1, checkpoint = state.grow;
  const release = () => { held = false; };
  button.onpointerdown = event => {
    if (state.grow === GROW_SECONDS || event.button !== 0) return;
    button.setPointerCapture(event.pointerId);
    held = true;
  };
  button.onpointerup = button.onpointercancel = button.onlostpointercapture = release;
  button.onkeydown = event => {
    if (state.grow === GROW_SECONDS || ![" ", "Enter"].includes(event.key)) return;
    event.preventDefault();
    held = true;
  };
  button.onkeyup = event => {
    if (state.grow === GROW_SECONDS || ![" ", "Enter"].includes(event.key)) return;
    event.preventDefault();
    release();
  };
  button.onblur = release;
  dialog.setAttribute("closedby", "none");
  dialog.onkeydown = event => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    release();
    if (!event.repeat && state.grow === GROW_SECONDS) finish();
  };
  dialog.oncancel = event => { event.preventDefault(); release(); };
  function blade(x, y, reach, rise, width, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + reach*.33 - width,y - rise*.11,x + reach*.77 - width,y - rise*.68,x + reach,y - rise);
    ctx.bezierCurveTo(x + reach*.76 + width,y - rise*.55,x + reach*.31 + width,y - rise*.19,x,y);
    ctx.fill();
    ctx.strokeStyle = paint.weed[1] + "aa";
    ctx.lineWidth = .7;
    for (let i = 1; i <= 4; i++) {
      const t = i / 5;
      ctx.beginPath();
      ctx.moveTo(x+reach*t-width*Math.sin(t*Math.PI)*.55,y-rise*t*t);
      ctx.lineTo(x+reach*(t+.045)+width*Math.sin(t*Math.PI)*.52,y-rise*(t+.12)*(t+.12));
      ctx.stroke();
    }
  }
  function draw(inBand) {
    const { width: w, height: h } = canvas;
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, paint.sky);
    gradient.addColorStop(.30, paint.surface);
    gradient.addColorStop(1, paint.deep);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 7; i++) {
      const x = i * 95 + 32 * Math.sin(time*.64+i*.63);
      ctx.fillStyle = i % 2 ? paint.paper + "18" : paint.paper + "2a";
      ctx.beginPath();
      ctx.moveTo(x-9,0);
      ctx.lineTo(x+23,0);
      ctx.lineTo(x+138,h*.87);
      ctx.lineTo(x+56,h*.91);
      ctx.fill();
    }
    ctx.fillStyle = paint.paper + "91";
    for (let i = 0; i < 19; i++) {
      const y = 58 + i * 29, x = (i * 135 + time * (13 + water * 105)) % (w + 75) - 55;
      ctx.fillRect(x, y, 14 + water * 40, 2);
    }
    ctx.fillStyle = paint.sand;
    ctx.beginPath();
    ctx.moveTo(0, 625); ctx.lineTo(110, 655); ctx.lineTo(330, 678); ctx.lineTo(w, 631);
    ctx.lineTo(w,h); ctx.lineTo(0,h); ctx.fill();
    ctx.fillStyle = paint.paper;
    for (let i = 0; i < 44; i++) ctx.fillRect((i*103.3)%w,685+(i*8.71)%57,4+i%5,2);
    const stage = Math.floor(state.grow / 12);
    for (let i = 0; i < 5; i++) {
      const x = 68 + 121 * i, y = 637 - 21 * (i % 2);
      ctx.fillStyle = i % 2 ? paint.stone[2] : paint.stone[0];
      ctx.beginPath(); ctx.moveTo(x-43,y+25); ctx.lineTo(x-37,y-8); ctx.lineTo(x+12,y-19);
      ctx.lineTo(x+38,y-2); ctx.lineTo(x+36,y+28); ctx.fill();
      ctx.fillStyle = paint.stone[1];
      ctx.beginPath();ctx.moveTo(x-37,y-8);ctx.lineTo(x+12,y-19);ctx.lineTo(x+38,y-2);ctx.lineTo(x-8,y+5);ctx.fill();
      const size = [94,153,220,292][stage] + (stage < 3 ? state.grow % 12 : 0);
      ctx.save();
      ctx.translate(x,y);
      const droop = inBand ? 0 : water > .51 ? -.68 : .47;
      const room = droop < 0 ? x : w - x;
      const lean = Math.sign(droop) * Math.min(Math.abs(droop), Math.atan2(room - 43, size));
      ctx.rotate(lean + Math.sin(time * (1.6 + water) + i*.95) * (inBand ? .13 : .08));
      const base = i%2 ? paint.kelp[0] : paint.kelp[2], end = inBand ? paint.weed[1] : paint.kelp[3];
      ctx.strokeStyle = paint.kelp[2];
      ctx.lineWidth = 5;
      ctx.beginPath();ctx.moveTo(0,1);ctx.quadraticCurveTo(-5,-size*.32,2,-size*.65);ctx.stroke();
      for (let j = 0; j < 3 + (stage > 1); j++) {
        for (const side of [-1,1]) {
          const spread = (27 + stage*4 - 2.6*j)*side;
          blade(j*.6,-size*(.29+j*.12),spread,size*(.29-j*.026),12+stage*1.4,j%2 ? end : base);
        }
      }
      blade(1,-size*.57,7,size*.43,15+stage*1.4,end);
      ctx.restore();
      if (!inBand) continue;
      for (let j = 0; j < 4; j++) {
        const lift = (time * (56+7*j) + i * 43 + j*65) % (size + 132);
        const offset = Math.sin(i*3+j*3.4+lift*.021)*42;
        ctx.strokeStyle = paint.paper + "b8";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(x+offset,y-lift,3+j*1.2,0,2*Math.PI);
        ctx.stroke();
      }
      const gloss = (1 + Math.sin(time*4.2+i*1.7))*.5;
      ctx.fillStyle = "rgba(255, 242, 153," + gloss*.78 + ")";
      ctx.beginPath();
      ctx.arc(x+Math.sin(time+i)*15,y-size*.86,3+3*gloss,0,2*Math.PI);
      ctx.fill();
    }
  }
  function frame(now) {
    if (!dialog.open || !canvas.isConnected) return;
    const dt = document.hidden ? 0 : Math.min(.08, (now - last) / 1000);
    last = now;
    if (document.hidden) { release(); requestAnimationFrame(frame); return; }
    time += dt;
    const next = growFrame(state.grow, water, time, held, dt);
    water = next.water;
    state.grow = next.grow;
    if (state.grow >= checkpoint + .5 || (state.grow === GROW_SECONDS && checkpoint !== GROW_SECONDS)) {
      checkpoint = state.grow;
      save();
    }
    const stage = Math.floor(state.grow / 12);
    if (stage !== written) {
      written = stage;
      for (const text of words.letters.slice(letters.children.length, stage)) {
        const note = document.createElement("p");
        note.textContent = text;
        letters.append(note);
      }
      if (stage === 3) {
        const next = document.createElement("button");
        next.type = "button";
        next.className = "key";
        next.textContent = words.grown;
        const readyAt = performance.now() + 250;
        let pressed = false;
        next.onpointerdown = () => { pressed = performance.now() >= readyAt; };
        next.onclick = event => {
          if (performance.now() >= readyAt && (pressed || event.detail === 0)) finish();
        };
        enableTap(next);
        button.replaceWith(next);
        next.focus({ preventScroll: true });
        meter.hidden = true;
        release();
      }
    }
    meter.style.setProperty("--band", next.band * 100 + "%");
    meter.style.setProperty("--flow", water * 100 + "%");
    draw(Math.abs(water - next.band) <= .19);
    requestAnimationFrame(frame);
  }
  dialog.showModal();
  button.focus({ preventScroll: true });
  // The growing takes a while and is kept as it goes: the map may hang its own way out here.
  dialog.dispatchEvent(new Event("nursery-open", { bubbles: true }));
  requestAnimationFrame(frame);
}
