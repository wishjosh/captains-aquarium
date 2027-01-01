// What Joey's wall is made of: the wall in the morning sun, the paper calendar with its five years, the cord with its pegs, the photographs as sheets
// of paper that bend, the tape, the note with the question mark and the window onto the sea that stands where there is no photograph.
// One unit is one pixel of the screen; the middle of the free part of the screen is 0,0 and up is +y.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { colour, pieces, put } from "./yaeyama-hands-shapes.mjs?v=kid74";
import { clamp, mix, seed } from "./yaeyama-hands-rules.mjs?v=kid74";
import { stampOn } from "./ningaloo3-calendar-photo.mjs?v=kid74";
import { paint } from "./palette.mjs?v=kid74";

export const LOOK = paint.ningalooRoom;
export const Z = Object.freeze({ wall: -39, light: -38, sheet: -34, slot: -33, tag: -31, up: -26, cord: -19, hung: -14, peg: -6, held: 14, veil: 20, near: 26, ring: 38 });
const flat = () => new T.MeshBasicMaterial({ vertexColors: true });

// A flat with round corners, its middle at (x, y).
export function card(b, x, y, w, h, r, tint, z = 0) {
  const s = new T.Shape(), l = x - w / 2, d = y - h / 2;
  r = Math.min(r, w / 2, h / 2);
  s.moveTo(l + r, d).lineTo(l + w - r, d).quadraticCurveTo(l + w, d, l + w, d + r).lineTo(l + w, d + h - r).quadraticCurveTo(l + w, d + h, l + w - r, d + h).lineTo(l + r, d + h).quadraticCurveTo(l, d + h, l, d + h - r).lineTo(l, d + r).quadraticCurveTo(l, d, l + r, d);
  b.add(new T.ShapeGeometry(s, 5), tint, put(0, 0, z));
}
const quad = (b, points, tint, z) => {
  const g = new T.BufferGeometry(), [a, c, d, e] = points;
  g.setAttribute("position", new T.Float32BufferAttribute([...a, z, ...c, z, ...d, z, ...d, z, ...e, z, ...a, z], 3));
  b.add(g, tint);
};

// ---- The wall, the sheet and its empty years ----
export function wallMesh(l) {
  const b = pieces(), { W, H, top, bottom, screen } = l, wide = screen.w * 1.2, tall = screen.h * 1.4;
  b.add(new T.PlaneGeometry(wide, tall), LOOK.wall, put(0, 0, Z.wall));
  // Broad boards of the wall, just told from each other.
  for (let i = -6; i <= 6; i++) b.add(new T.PlaneGeometry(2, tall), LOOK.wallLow, put(i * Math.max(74, screen.w / 6.5), 0, Z.wall + .2));
  // The morning sun through the window: four slanted panes.
  const x = l.landscape ? W * .12 : W * .2, y = top - H * .24, u = Math.min(W, H) * .3;
  for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    const px = x + i * u * 1.06 + j * -u * .3, py = y - j * u * 1.06 - i * u * .22;
    quad(b, [[px, py], [px - u * .3, py - u], [px - u * .3 + u, py - u * 1.2], [px + u, py - u * .2]], LOOK.patch, Z.light);
  }
  // The sheet of the calendar: paper on the wall, a strip of wood above it.
  const s = l.sheet;
  card(b, s.x + 4, s.y - 6, s.w, s.h, 14, LOOK.shade, Z.sheet - .4);
  card(b, s.x, s.y, s.w, s.h, 14, LOOK.sheet, Z.sheet);
  for (let i = 0; i < 5; i++) {
    const c = l.cells[i], r = l.rows[i];
    if (i) l.landscape ? b.add(new T.PlaneGeometry(2, s.h - 22), LOOK.sheetLow, put(r.edge, s.y, Z.sheet + .2)) : b.add(new T.PlaneGeometry(s.w - 22, 2), LOOK.sheetLow, put(s.x, r.edge, Z.sheet + .2));
    card(b, c.x, c.y, l.cell.w + 2, l.cell.h + 2, 7, LOOK.slot, Z.slot);
    // A dashed line round the place, as in an album.
    const dash = (from, to, across, along) => { const n = Math.max(3, Math.round((to - from) / 13)), d = (to - from) / n; for (let k = 0; k < n; k++) b.add(new T.PlaneGeometry(along ? d * .52 : 1.8, along ? 1.8 : d * .52), LOOK.slotEdge, along ? put(from + d * (k + .5), across, Z.slot + .3) : put(across, from + d * (k + .5), Z.slot + .3)); };
    const hw = l.cell.w / 2 - 3, hh = l.cell.h / 2 - 3;
    for (const side of [-1, 1]) { dash(c.x - hw, c.x + hw, c.y + side * hh, true); dash(c.y - hh, c.y + hh, c.x + side * hw, false); }
  }
  const mesh = new T.Mesh(b.geometry(), flat());
  mesh.name = "wall";
  return mesh;
}
/** The shadow of leaves in the window, over wall and paper: they stir a little. */
export function leaves(l) {
  const b = pieces(), u = Math.min(l.W, l.H) * .3, x = l.landscape ? l.W * .12 : l.W * .2, y = l.top - l.H * .24;
  for (let i = 0; i < 11; i++) {
    const a = -.5 - .22 * seed(i * 3.1), px = x + u * (.2 + 1.5 * seed(i * 5.3)) - u * .3, py = y - u * (.1 + 1.9 * seed(i * 7.7));
    b.add(new T.CircleGeometry(1, 9), LOOK.leaf, put(px, py, 0, 0, 0, a, u * (.13 + .06 * seed(i)), u * .032, 1));
  }
  const mesh = b.mesh({ transparent: true, opacity: .5, depthWrite: false });
  mesh.material.dispose();
  mesh.material = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .55, depthWrite: false });
  mesh.position.z = Z.light + .5;
  mesh.name = "leaves";
  return mesh;
}

// ---- Written things ----
function drawn(w, h, draw, k = 3) {
  const canvas = document.createElement("canvas"), c = canvas.getContext("2d");
  canvas.width = Math.ceil(w * k);
  canvas.height = Math.ceil(h * k);
  c.scale(k, k);
  draw(c);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
/** The name of a year on a paper tag, with the year's stamp once it is known. */
export function yearTag(text, stamp, w, h, font, soft = false) {
  const across = w > h * 1.6 && stamp;
  const map = drawn(w, h, c => {
    c.beginPath(); c.roundRect(1, 1, w - 2, h - 2, 9); c.fillStyle = soft ? LOOK.sheetLow : LOOK.note; c.fill();
    c.fillStyle = soft ? LOOK.soft : LOOK.ink;
    c.textAlign = "center"; c.textBaseline = "middle";
    const fit = (across ? w - h : w) - 9;
    c.font = `800 15px ${font}`;
    c.font = `800 ${Math.min(15, 15 * fit / c.measureText(text).width)}px ${font}`;
    const line = stamp && !across ? 12 : h / 2;
    c.fillText(text, across ? (w - h * .9) / 2 : w / 2, line + .5);
    if (stamp) stampOn(c, stamp, across ? w - h * .5 - 1 : w / 2, across ? h / 2 : 20 + (h - 21) / 2, across ? h * .42 : Math.min((h - 24) / 2, w * .4));
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, transparent: true }));
  mesh.renderOrder = 1;
  return mesh;
}
/** The little yellow note: a question mark, drawn by hand. */
export function noteCanvas(font) {
  const canvas = document.createElement("canvas"), c = canvas.getContext("2d");
  canvas.width = 320; canvas.height = 300;
  c.beginPath(); c.moveTo(6, 6); c.lineTo(314, 6); c.lineTo(314, 236); c.lineTo(256, 294); c.lineTo(6, 294); c.closePath(); c.fillStyle = LOOK.note; c.fill();
  c.beginPath(); c.moveTo(314, 236); c.lineTo(256, 294); c.lineTo(262, 244); c.closePath(); c.fillStyle = LOOK.noteFold; c.fill();
  c.strokeStyle = LOOK.ink; c.lineWidth = 23; c.lineCap = c.lineJoin = "round";
  c.beginPath(); c.moveTo(104, 104); c.bezierCurveTo(104, 36, 216, 36, 214, 108); c.bezierCurveTo(212, 156, 158, 152, 158, 200); c.stroke();
  c.beginPath(); c.arc(157, 246, 14, 0, 7); c.fillStyle = LOOK.ink; c.fill();
  return canvas;
}

// ---- Paper ----
const PAPER = {
  vertexShader: `uniform vec2 size;uniform vec4 bend;varying vec2 vAt;varying vec3 vN;
    void main(){vAt=uv;vec2 p=position.xy,q=p*size;
      // It curls about an upright and a level line, and its lower corners lift.
      float z=(bend.x*p.x*p.x+bend.y*p.y*p.y+bend.z*p.x*p.y)*size.x+bend.w*sin(p.y*7.+bend.w*3.)*size.x*.1;
      vN=normalize(vec3(-(2.*bend.x*p.x+bend.z*p.y),-(2.*bend.y*p.y+bend.z*p.x)-bend.w*.7*cos(p.y*7.+bend.w*3.),1.));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(q,z,1.);}`,
  fragmentShader: `uniform sampler2D map,lines;uniform float look,sheen,dim,pale;varying vec2 vAt;varying vec3 vN;
    void main(){vec4 c=texture2D(map,vAt);if(c.a<.02)discard;
      vec4 l=texture2D(lines,vAt);
      c.rgb=mix(c.rgb,c.rgb*.72,look*.55*step(.0375,vAt.x)*step(vAt.x,.9625)*step(.1234,vAt.y)*step(vAt.y,.949));
      c.rgb=mix(c.rgb,l.rgb/max(l.a,.001),l.a*look);
      const vec3 L=vec3(-.42,.5,.757);
      float light=1.+1.15*(dot(normalize(vN),L)-L.z);
      float band=smoothstep(.16,0.,abs(vAt.x*.8+vAt.y*.5-sheen));
      c.rgb=c.rgb*light+band*.42;
      c.rgb=mix(c.rgb,vec3(1.),pale);
      gl_FragColor=vec4(c.rgb*(1.-dim),c.a);
      #include <colorspace_fragment>
    }`,
};
let sheetShape = null, softShade = null;
const clear = () => { const t = new T.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); t.needsUpdate = true; return t; };
function shadeMap() {
  const c = document.createElement("canvas"), g = c.getContext("2d");
  c.width = 96; c.height = 72;
  g.filter = "blur(5px)";
  g.fillStyle = "#000";
  g.fillRect(12, 12, 72, 48);
  return new T.CanvasTexture(c);
}
/** A sheet of paper with a picture on it. `size(w, h)`, `at(x, y, z, turn, lift)`; its uniforms: bend, look, sheen, dim. */
export function sheetOf(canvas, lines) {
  sheetShape ??= new T.PlaneGeometry(1, 1, 14, 10);
  softShade ??= shadeMap();
  const map = new T.CanvasTexture(canvas), over = lines ? new T.CanvasTexture(lines) : clear();
  for (const t of [map, over]) { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; }
  const uniforms = { map: { value: map }, lines: { value: over }, size: { value: new T.Vector2(100, 74) }, bend: { value: new T.Vector4(.05, 0, 0, 0) }, look: { value: 0 }, sheen: { value: -1 }, dim: { value: 0 }, pale: { value: 0 } };
  const paper = new T.Mesh(sheetShape.clone(), new T.ShaderMaterial({ ...PAPER, uniforms, transparent: true }));
  const shade = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: softShade.clone(), color: LOOK.shade, transparent: true, opacity: .5, depthWrite: false }));
  shade.material.map.needsUpdate = true;
  const node = new T.Group();
  node.add(shade, paper);
  paper.frustumCulled = shade.frustumCulled = false;
  let w = 100, h = 74;
  return {
    node, uniforms, paper, shade,
    size(a, b) { w = a; h = b; uniforms.size.value.set(a, b); },
    at(x, y, z, turn = 0, lift = 0) {
      node.position.set(x, y, z);
      node.rotation.z = turn;
      const away = 3 + lift * 15;
      shade.position.set(Math.sin(turn) * away + away * .5 * Math.cos(turn), -away * Math.cos(turn) + away * .5 * Math.sin(turn), -.6);
      shade.scale.set(w * 1.33, h * 1.5, 1);
      shade.material.opacity = .52 - .2 * lift;
      const order = 10 + Math.round((z + 40) * 4);
      shade.renderOrder = order;
      paper.renderOrder = order + 1;
    },
  };
}

// ---- Tape, pegs, rings ----
export function tapeMesh(hex) {
  const b = pieces(), pale = colour(hex).lerp(colour(LOOK.sheet), .45), n = 9;
  for (let i = 0; i < n; i++) b.add(new T.PlaneGeometry(1 / n + .002, 1), i % 2 ? pale.getHex() : hex, put((i + .5) / n, 0, 0));
  // Torn ends: small teeth.
  for (const [x, s] of [[0, -1], [1, 1]]) for (let i = 0; i < 4; i++) {
    const g = new T.BufferGeometry(), y = -.5 + i / 4;
    g.setAttribute("position", new T.Float32BufferAttribute(s > 0 ? [x, y, 0, x + .035, y + .125, 0, x, y + .25, 0] : [x, y + .25, 0, x - .035, y + .125, 0, x, y, 0], 3));
    b.add(g, s > 0 ? hex : hex);
  }
  const mesh = new T.Mesh(b.geometry(), new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .86, side: T.DoubleSide, depthWrite: false }));
  mesh.name = "tape";
  return mesh;
}
/** A wooden clothes peg, its mouth at 0,0 and its legs up; 1 is its length. */
export function pegMesh() {
  const group = new T.Group();
  for (const side of [-1, 1]) {
    const b = pieces(), shape = new T.Shape([[.015, -.24], [.075, -.2], [.1, .1], [.125, .55], [.2, .76], [.115, .76], [.02, .5], [.02, .06]].map(([x, y]) => new T.Vector2(x * side, y)));
    b.add(new T.ExtrudeGeometry(shape, { depth: .12, bevelEnabled: true, bevelSize: .016, bevelThickness: .02, bevelSegments: 1 }), side > 0 ? LOOK.peg : LOOK.pegLight, put(0, 0, 0, 0, 0, 0, 1));
    const leg = new T.Mesh(b.geometry(), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
    leg.renderOrder = 200;
    group.add(leg);
  }
  const b = pieces();
  for (let i = 0; i < 3; i++) b.add(new T.TorusGeometry(.085 - i * .004, .016, 5, 10), LOOK.spring, put(0, .28 + i * .035, .15, .5));
  b.add(new T.BoxGeometry(.26, .034, .03), LOOK.spring, put(0, .3, .16));
  const coil = new T.Mesh(b.geometry(), new T.MeshLambertMaterial({ vertexColors: true }));
  coil.renderOrder = 201;
  group.add(coil);
  // `open`: how far its mouth stands open, 0 to 1.
  group.userData.open = value => { group.children[0].rotation.z = -.3 * value; group.children[1].rotation.z = .3 * value; };
  return group;
}
export function ringMesh() {
  const mesh = new T.Mesh(new T.RingGeometry(.86, 1, 40), new T.MeshBasicMaterial({ color: LOOK.ring, transparent: true, depthWrite: false, depthTest: false }));
  mesh.renderOrder = 400;
  mesh.visible = false;
  return mesh;
}
/** The cord: through the places where the pegs hold, hanging down a little between them; `lay(points)` moves it. */
export function cordMesh() {
  const many = 64, g = new T.BufferGeometry(), at = new T.Float32BufferAttribute(new Float32Array((many + 1) * 6), 3), tint = [], a = colour(LOOK.cord), d = colour(LOOK.pegDark), index = [];
  for (let i = 0; i <= many; i++) { const c = i % 2 ? a : a.clone().lerp(d, .3); tint.push(c.r, c.g, c.b, c.r, c.g, c.b); if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); }
  g.setAttribute("position", at);
  g.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
  g.setIndex(index);
  const mesh = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  mesh.name = "cord";
  mesh.userData.lay = (points, thick = 2.6) => {
    const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(p.x, p.y, Z.cord)), false, "catmullrom", .35), p = new T.Vector3(), t = new T.Vector3();
    for (let i = 0; i <= many; i++) { curve.getPoint(i / many, p); curve.getTangent(i / many, t); at.setXYZ(i * 2, p.x - t.y * thick / 2, p.y + t.x * thick / 2, p.z); at.setXYZ(i * 2 + 1, p.x + t.y * thick / 2, p.y - t.x * thick / 2, p.z); }
    at.needsUpdate = true;
  };
  return mesh;
}
/** Where there is no photograph: a window onto the open sea, dark blue, with lights that make no figure. `share`: how far it has opened. */
export function windowMesh(time) {
  const [top, mid, low] = LOOK.night.map(colour), uniforms = { time, pass: { value: 0 }, share: { value: 0 }, top: { value: top }, mid: { value: mid }, low: { value: low }, star: { value: colour(LOOK.nightStar) }, ratio: { value: 1.36 } };
  const mesh = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ uniforms, transparent: true, depthWrite: false,
    vertexShader: "varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `uniform float time,share,ratio,pass;uniform vec3 top,mid,low,star;varying vec2 at;
      float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
      void main(){vec2 p=(at-.5)*vec2(ratio,1.);
        // It opens from its middle, and its edge is soft like water.
        float r=length(p*vec2(.8,1.))-share*1.05+.03*sin(atan(p.y,p.x)*5.+time*.8);
        float a=smoothstep(.02,-.03,r)*step(.001,share);
        vec2 e=abs(at-.5);a*=smoothstep(.5,.485,e.x)*smoothstep(.5,.48,e.y);
        vec3 c=mix(low,mid,smoothstep(0.,.55,at.y));c=mix(c,top,smoothstep(.5,1.05,at.y+.06*sin(at.x*6.+time*.3)));
        c+=top*.35*smoothstep(.75,1.,sin(at.x*9.+at.y*4.+time*.25)*sin(at.x*4.-at.y*2.-time*.18))*at.y;
        vec2 g=p*7.+vec2(time*.05,-time*.03),id=floor(g),f=fract(g)-.5;float h=hash(id);
        vec2 o=(vec2(hash(id+3.1),hash(id+7.7))-.5)*.6;
        float s=smoothstep(.13+.06*h,.02,length(f-o))*step(.5,h)*(.45+.55*sin(time*(.8+h)+h*30.));
        c=mix(c,star,clamp(s,0.,1.)*.9);
        // Far off in the deep someone passes, too dim to say who.
        if(pass>0.){vec2 q=p-vec2(mix(-1.25,1.25,fract(time/15.)),.1+.03*sin(time*.4));q.y-=.012*sin(q.x*7.-time*1.6);
          float b=.052*smoothstep(-.4,.1,q.x)*sqrt(max(0.,1.-pow(max(q.x-.1,0.)/.2,2.)))+.006;
          float s=max(smoothstep(.02,-.012,abs(q.y)-b)*smoothstep(-.4,-.36,q.x)*smoothstep(.31,.29,q.x),
            smoothstep(.018,-.01,abs(q.x+.4+abs(q.y)*.55)-.022)*smoothstep(.13,.1,abs(q.y)));
          s=max(s,smoothstep(.016,-.008,abs(q.x-.02+(q.y-.05)*.7)-.03*smoothstep(.12,.05,q.y))*step(.03,q.y)*step(q.y,.12));
          c=mix(c,low*.55,s*pass*.8);}
        gl_FragColor=vec4(c,a);
        #include <colorspace_fragment>
      }` }));
  mesh.renderOrder = 6;
  mesh.visible = false;
  mesh.name = "window";
  return { mesh, uniforms };
}
export const veilMesh = () => {
  const mesh = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: LOOK.ink, transparent: true, opacity: 0, depthWrite: false }));
  mesh.renderOrder = 235;
  mesh.visible = false;
  mesh.name = "veil";
  return mesh;
};

// ---- Where everything is ----
export const SHAPE = 640 / 470;
/** Places for a screen of `size`, whose free part (`room`) begins under the key at `head`. `stage`: the middle of the stage's own free part, in pixels. */
export function layoutOf(size, room, head, slots = 5) {
  const { width, height } = size, landscape = width >= height, W = Math.min(room.right - room.left, landscape ? 1080 : 560), mid = (room.top + room.bottom) / 2;
  const top = mid - head, bottom = mid - (height - 10), H = top - bottom, cells = [], rows = [], tags = [], minis = [], cord = [], side = landscape ? W / 2 : 0;
  let cell, tag, mini, sheet, hung;
  if (landscape) {
    const step = W / 5, tall = 27, room = (H - tall - 20 - 24) / 2, w = Math.min(step - 14, room * SHAPE, 190);
    cell = { w, h: w / SHAPE };
    tag = { w: Math.min(step - 44, 96), h: tall };
    mini = { w: 36, h: 36 / SHAPE };
    const y = top - 7 - tall - cell.h / 2 - 3;
    for (let i = 0; i < 5; i++) {
      const x = -W / 2 + step * (4.5 - i);
      cells.push({ x, y });
      rows.push({ edge: x + step / 2 });
      tags.push({ x: x - (cell.w - tag.w) / 2, y: top - 7 - tall / 2 });
      minis.push({ x: x + cell.w / 2 - mini.w / 2, y: top - 7 - tall / 2 });
    }
    sheet = { x: 0, y: (top + y - cell.h / 2 - 8) / 2, w: W, h: top - (y - cell.h / 2) + 8 };
    const under = sheet.y - sheet.h / 2, left = under - bottom, hw = Math.min(cell.w, (left - 26) * SHAPE);
    hung = { w: hw, h: hw / SHAPE };
    for (let i = 0; i < slots; i++) cord.push({ x: -W / 2 + W / slots * (i + .5), y: under - 17 - 4 * Math.sin((i + .5) / slots * Math.PI) - hung.h / 2 });
  } else {
    const step = H / 5, narrow = W < 330, name = narrow ? 47 : 58, gap = narrow ? 5 : 8, w = Math.min((W - name - gap * 5) / 2, (step - 9) * SHAPE, 210);
    cell = { w, h: w / SHAPE };
    const used = name + gap * 3 + w, left = -Math.min(W, used + w + gap * 5) / 2;
    tag = { w: name, h: 24, tall: Math.min(58, cell.h * .62) };
    mini = { w: name - 5, h: (name - 5) / SHAPE };
    for (let i = 0; i < 5; i++) {
      const y = top - step * (i + .5);
      cells.push({ x: left + gap * 1.5 + name + gap / 2 + w / 2, y });
      rows.push({ edge: y + step / 2 });
      tags.push({ x: left + gap + name / 2, y, top: y + cell.h / 2 });
      minis.push({ x: left + gap + name / 2, y: y - cell.h / 2 + mini.h / 2 });
    }
    sheet = { x: left + used / 2, y: (top + bottom) / 2, w: used, h: H };
    hung = { w: w * .97, h: w * .97 / SHAPE };
    for (let i = 0; i < slots; i++) cord.push({ x: left + used + gap * 1.5 + w / 2, y: top - H / slots * (i + .5) - 5 });
  }
  return { landscape, W, H, top, bottom, cells, rows, tags, minis, cord, cell, tag, mini, sheet, hung, screen: { w: width, h: height }, middle: (top + bottom) / 2 };
}
/** Two photographs beside each other, as large as they can be. */
export function pairOf(l) {
  const { W, H, landscape, middle } = l, w = landscape ? Math.min(W * .485, (H - 12) * SHAPE) : Math.min(W * .95, (H / 2 - 14) * SHAPE), h = w / SHAPE;
  return landscape ? [{ x: -w / 2 - 5, y: middle, w }, { x: w / 2 + 5, y: middle, w }] : [{ x: 0, y: middle + h / 2 + 7, w }, { x: 0, y: middle - h / 2 - 7, w }];
}
export { clamp, mix, seed };
