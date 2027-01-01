import { blade, bounded, loft, marker, meshBuilder } from "./far-mesh.mjs?v=kid76";
import { seaEyeGeometry, seaEyeMaterial } from "../faceted-habitat/sea-eye.mjs?v=kid76";

const assets = new WeakMap();
// The trailing edge runs from tip to the aft attachment at negative X.
export const finProfiles = [
  [[.13,.249],[.015,.332],[-.124,.458],[-.252,.526],[-.411,.553],[-.351,.493],
    [-.329,.425],[-.379,.322],[-.581,.184],[-.689,.126]],
  [[.13,.249],[.006,.340],[-.149,.473],[-.295,.534],[-.439,.547],[-.371,.488],
    [-.346,.440],[-.221,.411],[-.354,.378],[-.409,.307],[-.683,.129]],
  [[.13,.249],[.014,.334],[-.138,.464],[-.284,.528],[-.426,.543],[-.369,.493],
    [-.258,.475],[-.354,.442],[-.354,.416],[-.211,.390],[-.374,.355],[-.450,.275],[-.689,.125]],
  [[.13,.249],[.001,.342],[-.117,.447],[-.224,.494],[-.363,.501],[-.409,.473],
    [-.39,.434],[-.383,.379],[-.427,.297],[-.682,.129]],
  [[.13,.249],[.01,.331],[-.148,.433],[-.182,.492],[-.115,.551],[-.230,.541],
    [-.338,.469],[-.367,.370],[-.494,.254],[-.685,.127]],
  [[.16,.245],[.02,.324],[-.204,.396],[-.402,.423],[-.561,.406],[-.551,.35],
    [-.612,.267],[-.813,.114]],
];
const finTargets = [[-.255,.449],[-.256,.454],[-.233,.454],[-.275,.433],[-.237,.475],[-.384,.365]];
const sides = 20;
// x, centre height, vertical radius and width. The last five rings form the rostrum.
const bodySections = [
  [-1.232,-.004,.040,.060],[-1.103,-.024,.066,.080],[-.949,-.033,.092,.097],
  [-.777,-.024,.122,.115],[-.563,-.012,.163,.140],[-.308,.003,.217,.180],
  [-.045,.007,.265,.225],[.217,.016,.291,.254],[.437,.023,.286,.247],
  [.622,.036,.255,.220],[.769,.055,.226,.196],[.878,.057,.201,.174],
  [.957,.052,.172,.148],[1.022,.041,.143,.126],[1.066,.025,.117,.111],
  [1.096,.012,.099,.102],[1.162,.007,.090,.093],[1.235,.007,.081,.081],
  [1.281,.008,.067,.065],[1.31,.010,.038,.042],
];

function sideSurface(x, y) {
  function radiusAt(section) {
    const [, center, height, width] = section;
    const angle = Math.acos(Math.max(-1,Math.min(1,(y-center)/height)));
    const band = Math.max(0,Math.min(sides/2-2,Math.floor(angle*sides/(2*Math.PI)-.5)));
    const a = (band+.5)*2*Math.PI/sides, b = (band+1.5)*2*Math.PI/sides;
    const t = (Math.cos(angle)-Math.cos(a))/(Math.cos(b)-Math.cos(a));
    return width*(Math.sin(a)+t*(Math.sin(b)-Math.sin(a)));
  }
  const i = bodySections.findIndex(section => section[0] >= x);
  const a = bodySections[i-1], b = bodySections[i];
  const t = (x-a[0])/(b[0]-a[0]);
  return radiusAt(a)*(1-t)+radiusAt(b)*t;
}

function bendWeights(x) {
  return [Math.max(0, -x / 1.31) ** 1.7, (x / 1.31) ** 2 - .16];
}

function flexible(geometry, T) {
  const position = geometry.getAttribute("position");
  const swim = new Float32Array(position.count * 3), leap = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const [tail, arch] = bendWeights(position.getX(i));
    swim[3*i+1] = tail;
    leap[3*i+1] = -arch;
  }
  geometry.morphTargetsRelative = true;
  geometry.morphAttributes.position = [
    new T.BufferAttribute(swim, 3), new T.BufferAttribute(leap, 3),
  ];
  // Cover interpolated poses as well as the widest legal deformation.
  geometry.boundingSphere.radius += .54;
  return geometry;
}

function makeAssets(T) {
  const dolphin = meshBuilder(T);
  loft(dolphin, bodySections, sides, (side, ring) => {
    const band = Math.min(side,sides-1-side);
    // Blue back, pale stripe, white belly. The stripe ends in front of the eye.
    if (band <= 3) return "#3f6480";
    if (ring >= 11) return band === 4 || ring === 18 ? "#3f6480" : "#fbf9ef";
    if (band <= 5) return "#8fb2c4";
    return "#fbf9ef";
  });

  // Slightly swept pectorals, and flukes that lie flat across the tail as a dolphin's do: two
  // swept-back lobes with a notch between them, a little larger than life. The tail stock
  // thins and turns up into them, they go on along that line, and each lobe rises a little
  // toward its tip. From the side they are thin; a leaning body shows the near lobe and the far.
  const fluke = ([x,z], lift = 0) => [x, -.02 + (-.995-x)*.17 + z*.16 + lift, z];
  for (const side of [-1,1]) {
    const mirror = ([x,y,z]) => [x,y,z*side];
    blade(dolphin, [[.371,-.09,.127],[.301,-.128,.241],[.169,-.204,.365],
      [-.072,-.281,.443],[-.137,-.284,.429],[-.054,-.233,.317],[-.017,-.119,.151]].map(mirror),
    mirror([.123,-.155,.24]), mirror([.117,-.185,.234]), "#3f6480", "#8fb2c4", { at: [2,3,5], width: .013, color: "#7fa4b8" });
    blade(dolphin, [[-.995,.03],[-1.06,.17],[-1.155,.31],[-1.285,.45],[-1.318,.425],[-1.298,.29],
      [-1.255,.15],[-1.22,.05],[-1.205,0]].map(p => mirror(fluke(p))), mirror(fluke([-1.172,.2],.024)),
    mirror(fluke([-1.172,.2],-.024)), "#3f6480", "#8fb2c4", { at: [2,3,5], width: .012, color: "#7fa4b8" });

    const mouth = [[.899,-.006],[.957,-.031],[1.022,-.044],[1.066,-.046],[1.096,-.047],
      [1.162,-.046],[1.235,-.043],[1.281,-.037],[1.305,-.024]];
    const mouthPoint = ([x,y], lift) => mirror([x,y+lift,sideSurface(x,y+lift)+.0035]);
    for (let i = 1; i < mouth.length; i++) {
      dolphin.quad(mouthPoint(mouth[i-1],.006),mouthPoint(mouth[i],.006),
        mouthPoint(mouth[i],-.006),mouthPoint(mouth[i-1],-.006),"#3d4b56");
    }
  }
  const fins = finProfiles.map((profile,index) => {
    const fin = meshBuilder(T);
    const outline = profile.map(([x,y]) => [x,y,0]);
    // Keep the indented outline and give each side one continuous bevel.
    const shape = profile.map(([x,y]) => new T.Vector2(x,y));
    const faces = T.ShapeUtils.triangulateShape(shape, []);
    const center = shape.reduce((sum,p) => sum.add(p),new T.Vector2()).divideScalar(shape.length);
    const within=(x,y)=>shape.reduce((inside,a,i)=>{
      const b=shape[(i+1)%shape.length];
      return (a.y>y)!==(b.y>y) && x < a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y) ? !inside : inside;
    },false);
    const clipScar=([x,y])=>{
      // Bring scratch endpoints inside the bevel, including the short sixth fin.
      for(let step=0;step<8 && !within(x,y);step++){
        x=x*.83+center.x*.17;
        y=y*.83+center.y*.17;
      }
      return [x,y];
    };
    for (const side of [-1,1]) {
      const face = shape.map(point => {
        const p = center.clone().lerp(point,.978);
        return [p.x,p.y,side*Math.max(.008,.050-(p.y-.20)*.13)];
      });
      const color = side > 0 ? "#3f6480" : "#456b87";
      for (const indices of faces) fin.triangle(...indices.map(i=>face[i]),color);
      // Faded scratches on each side leave the scalloped trailing edge readable.
      for (let j=0; j<=index%3; j++) {
        const x=-.28+.052*j-.019*(index%2), y=.278+.034*j+.009*(index%3);
        const at=(a,b)=>[a,b,side*(Math.max(.008,.050-(b-.20)*.13)+.003)];
        const end=index%2 ? .082 : .060;
        const corners=[[x,y],[x+end,y+.064],[x+end+.018,y+.067],[x+.013,y-.004]].map(clipScar);
        if(corners.every(([a,b])=>within(a,b)))fin.quad(...corners.map(([a,b])=>at(a,b)),
          j===0 ? "#a6b3b6" : "#899a9f");
      }
      for (let i = 0; i < outline.length; i++) {
        const j = (i+1)%outline.length;
        fin.quad(outline[i],outline[j],face[j],face[i],color);
      }
    }
    return flexible(fin.finish(), T);
  });
  // The breams' round eyes (sea-eye.mjs). They bend with the body like the rest of the head.
  const eyeX = .80, eyeY = .088;
  const eyes = seaEyeGeometry(T, [-1, 1].map(side => ({ at: [eyeX,eyeY,(sideSurface(eyeX,eyeY)-.002)*side],
    out: [.03,.06,side], front: [1,0,0], radius: [.08,.102,.07], rim: "#345570" })));
  return { body: flexible(dolphin.finish(), T), eyes: flexible(eyes, T), eyeMaterial: seaEyeMaterial(T), fins, tones: new Map() };
}

// fin = 0..5 (order in the brief), tone = brightness 0..1, scale = multiplier.
export function createDolphin(T, { fin = 0, tone = .5, scale = 1 } = {}) {
  if (!assets.has(T)) assets.set(T, makeAssets(T));
  const a = assets.get(T);
  const finIndex = Math.trunc(bounded(fin, 0, 0, finProfiles.length - 1));
  const shade = Math.round(bounded(tone, .5, 0, 1) * 4);
  if (!a.tones.has(shade)) {
    const material = new T.MeshStandardMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide,roughness:.68,metalness:0});
    material.color.setRGB(.76 + shade*.065, .79 + shade*.0575, .82 + shade*.05);
    a.tones.set(shade, material);
  }
  const root = new T.Group();
  root.name = "남방큰돌고래";
  root.scale.setScalar(bounded(scale, 1, .05, 10));
  const body = new T.Mesh(a.body, a.tones.get(shade));
  const dorsal = new T.Mesh(a.fins[finIndex], body.material);
  dorsal.name = "Dorsal fin";
  const eyes = new T.Mesh(a.eyes, a.eyeMaterial);
  eyes.name = "eyes";
  root.add(body, dorsal, eyes);
  const base = [[.943,.089,0], [...finTargets[finIndex],0], [-1.204,-.008,0]];
  const points = Object.fromEntries(["head","fin","tail"].map((name, i) =>
    [name, marker(T, root, name, ...base[i])]));
  const targets = Object.values(points).map((point, i) => [point, base[i][1], bendWeights(base[i][0])]);
  // Match the limits of the visible silhouette, including the nose and both flukes.
  const outline = [[1.31, .010, 0], [-1.318, .105, .425], [-1.318, -.031, -.425], [-.072, -.28, .443]]
    .map(([x, y, z]) => {
      const point = marker(T, root, "camera outline", x, y, z);
      targets.push([point, y, bendWeights(x)]);
      return point;
    });
  const [tipX, tipY] = finProfiles[finIndex].reduce((highest, point) => point[1] > highest[1] ? point : highest);
  const finTip = marker(T, root, "fin tip", tipX, tipY, 0);
  targets.push([finTip, tipY, bendWeights(tipX)]);
  outline.push(finTip);

  // `roll` leans the back toward the eye in a view from the side, so that both flukes show.
  function update(time, dt, { speed = 1, turn = 0, pitch = 0, leap = 0, roll = 0 } = {}) {
    const t = bounded(time, 0, -1e6, 1e6);
    const thrust = .55 + .45*bounded(speed, 1, 0, 1);
    const bank = bounded(turn, 0, -1, 1);
    const jump = bounded(leap, 0, 0, 1);
    const stroke = Math.sin(t*5.8)*.172*thrust*(1-.45*jump);
    const arch = jump*.364;
    root.rotation.x = -.24 * bank + bounded(roll, 0, -1, 1);
    root.rotation.z = bounded(pitch, 0, -1.25, 1.25) - .042*Math.sin(t*5.8);
    body.morphTargetInfluences[0] = dorsal.morphTargetInfluences[0] = eyes.morphTargetInfluences[0] = stroke;
    body.morphTargetInfluences[1] = dorsal.morphTargetInfluences[1] = eyes.morphTargetInfluences[1] = arch;
    for (const [point, y, [tail, curve]] of targets) point.position.y = y + tail*stroke - curve*arch;
  }
  update(0,0);
  return { root, update, points, finTip, outline };
}
