// Where Palau's own page stands between the scenes: the grandmother's boat, over the sea grass or over the deep water off the reef, and the
// sand beside it. The meadow, its water and its light are those of the sandfish scenes, so that a talk and what follows it are one place.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { shadow, shallows } from "./palau1-meadow.mjs?v=kid70";
import { stones } from "./palau1-grass-rules.mjs?v=kid70";
import { builder } from "./reef-boat.mjs?v=kid70";
import { dinghyHull } from "./reef-dinghy.mjs?v=kid70";
import { lantern } from "./yaeyama3-lantern.mjs?v=kid70";
import { paint } from "./palette.mjs?v=kid70";
import { clear } from "./palau-frame-view.mjs?v=kid70";
import { newStance, stand as standing } from "./palau-friend-rules.mjs?v=kid70";

const clamp = (v, low, high) => Math.max(low, Math.min(high, v)), P = Math.PI;
const WATER = .55, SIZE = [2.15, 1.7, 1.62], SHORE = { x: 0, z: 5.7 }, DECK = WATER + .08 * SIZE[1];
// The time of the day: how far the sun is up over the shallows, and what is seen beyond the picture's edge.
const TIMES = { dawn: 0, sunrise: 1, morning: 1, noon: 1, afternoon: .8, night: 0 };

// How far round from what they show they stand, so that the face is seen beside the arm.
const SHOWN = .7;

// The boat: the captain's own dinghy drawn out long and broad, without its bench, with two thwarts and a small motor.
export function boat() {
  const hull = dinghyHull(() => ({ ...builder(), part() {} })), wood = paint.dinghy, { part, finish } = builder(), root = new T.Group();
  const material = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide });
  part(new T.BoxGeometry(.3, .05, 1.5), -1.2, .36, 0, wood.seat);
  part(new T.BoxGeometry(.24, .3, .2), -1.2, .2, -.4, wood.inside);
  part(new T.BoxGeometry(.24, .3, .2), -1.2, .2, .4, wood.inside);
  part(new T.BoxGeometry(.3, .4, .3), -1.98, .5, 0, wood.motorCap);
  part(new T.BoxGeometry(.16, .62, .2), -1.98, .1, 0, wood.motor);
  part(new T.CylinderGeometry(.02, .02, .5, 6).rotateZ(P / 2.3), -1.66, .66, 0, wood.motor);
  root.add(new T.Mesh(hull, material), new T.Mesh(finish(), material));
  root.scale.set(...SIZE);
  return root;
}
// Deep blue under the boat, off the reef: slow bands of light, no floor. `line`: how much is seen of the light on it; `much`: how far the bands go to
// the lighter blue; `sky` and `sun`: how bright, `at`: where the sun stands. `risen`: the same dawn once the sun is up.
const SEAS = {
  day: { low: paint.okinawa.depths[5][1], high: paint.okinawa.depths[4][1], foam: paint.okinawa.foam, line: .3, much: 1, at: [-5, 8, -4], from: paint.okinawaMorning.sky, bounce: paint.okinawa.bounce, sky: 1.9, sunny: paint.okinawa.sun, sun: 1.9 },
  dawn: { low: paint.palauReefDawn.low, high: paint.palauReefDawn.high, foam: paint.palauReefDawn.gold, line: .34, much: .5, at: [6, 5, -4], from: paint.palauReefDawn.sky, bounce: paint.palauReefDawn.bounce, sky: 1.55, sunny: paint.palauReefDawn.sun, sun: 1.7 },
  risen: { low: paint.okinawaMorning.depths[6][1], high: paint.okinawaMorning.depths[4][1], foam: paint.palauReefDawn.gold, line: .42, much: 1, at: [6, 5, -4], from: paint.okinawaMorning.sky, bounce: paint.okinawaMorning.bounce, sky: 1.9, sunny: paint.palauReefDawn.sun, sun: 2 },
  night: { low: paint.okinawaNight.shade, high: paint.okinawaNight.deep, foam: paint.okinawa.foam, line: .05, much: .5, from: paint.okinawaNight.sand, bounce: paint.okinawaNight.shade, sky: .5 },
};
function deep(root, time) {
  const tone = () => ({ value: new T.Color() }), beat = { value: 0 }, low = tone(), high = tone(), foam = tone(), line = { value: 0 }, much = { value: 0 }, sky = new T.HemisphereLight(), sun = new T.DirectionalLight();
  const water = new T.Mesh(new T.PlaneGeometry(90, 90).rotateX(-P / 2), new T.ShaderMaterial({ uniforms: { beat, low, high, foam, line, much },
    vertexShader: "varying vec2 at;void main(){at=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `uniform float beat,line,much;uniform vec3 low,high,foam;varying vec2 at;void main(){
      vec2 p=at*.9;float t=beat*.4;
      float a=sin(p.x*.6+1.3*sin(p.y*.5+t))+sin(p.y*.8-t*.7+1.1*sin(p.x*.7));
      vec3 c=mix(low,high,smoothstep(-1.6,1.8,a)*much);
      float light=pow(max(0.,1.-abs(sin(p.x*2.1+.8*sin(p.y*1.7+t))+sin(p.y*2.6-t+.7*sin(p.x*1.9)))*1.6),3.);
      gl_FragColor=vec4(mix(c,foam,light*line),1.);
      #include <colorspace_fragment>
    }` }));
  water.position.y = WATER;
  root.add(water, sky);
  function look(sea) {
    low.value.set(sea.low); high.value.set(sea.high); foam.value.set(sea.foam); line.value = sea.line; much.value = sea.much;
    sky.color.set(sea.from); sky.groundColor.set(sea.bounce); sky.intensity = sea.sky;
    if (sea.sun) { sun.color.set(sea.sunny); sun.intensity = sea.sun; sun.position.set(...sea.at); root.add(sun); }
  }
  look(SEAS[time] ?? SEAS.day);
  return { draw(time) { beat.value = time; }, rise() { look(SEAS.risen); } };
}

// The way the boat came in: from its stern on the grass thins out into open water, to the picture's edge and beyond.
function channel(root) {
  const g = new T.PlaneGeometry(60, 30, 40, 24).rotateX(-P / 2).translate(0, 0, 22), points = g.attributes.position, colours = [], c = new T.Color();
  const near = new T.Color(paint.okinawa.depths[3][1]), far = new T.Color(paint.okinawa.depths[5][1]);
  for (let i = 0; i < points.count; i++) {
    const z = points.getZ(i) + .7 * Math.sin(points.getX(i) * .9) + .4 * Math.sin(points.getX(i) * 2.3);
    c.copy(near).lerp(far, clamp((z - 10) / 7, 0, 1));
    colours.push(c.r, c.g, c.b, clamp((z - 8.4) / 2.6, 0, 1));
  }
  g.setAttribute("color", new T.Float32BufferAttribute(colours, 4));
  const water = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
  water.position.y = .3;
  root.add(water);
}

// `over`: "meadow" or "deep". `aboard`: he stays in the boat; else he is put down on the sand beside it. `people`: { sils, grandma }, of those who are
// there. `ashore`: he is still in the boat and they wait on the sand. `shows`: { who: [x, z] }, of those who point at a place until the talk goes on.
export function palauLand({ time = "dawn", over = "meadow", aboard = false, ashore = false, reduced = false, people = {}, shows = {} } = {}) {
  const root = new T.Group(), night = time === "night", at = over === "meadow" ? SHORE : { x: 0, z: 0 };
  const sea = over === "meadow" ? shallows({ scene: root, reduced }, { night }) : null, off = sea ? null : deep(root, time);
  const hull = boat();
  hull.position.set(at.x, WATER, at.z);
  root.add(hull);
  if (over === "meadow") { shadow(root, 4.1, 1.9, .2).position.set(at.x + .5, .03, at.z + .3); channel(root); }
  // By night there is one lamp: in the boat, or with whoever is on the sand, out of reach of their hands.
  const lamps = night ? [aboard ? [at.x + .8, DECK, at.z - .9] : [.4, .02, -1.35]].map(([x, y, z]) => {
    const lamp = lantern(), light = new T.PointLight(paint.okinawaNight.lamp, 15, 7.5, 1.35);
    lamp.position.set(x, y + .62, z);
    light.position.set(x, y + 1.9, z + 1.3);
    root.add(lamp, light);
    return lamp;
  }) : [];
  // Its warmth comes back from the sand to whoever stands on this side of it, so that he is never a black shape, and the sky gives a little too.
  const glow = night && new T.PointLight(paint.okinawaNight.lamp, 5.6, 6.5, 1.2);
  if (night) {
    const moon = new T.DirectionalLight(paint.okinawaNight.sand, .75);
    moon.position.set(-2, 7, 6);
    root.add(glow, moon, new T.HemisphereLight(paint.okinawaNight.sand, paint.okinawaNight.shade, .7));
  }
  // Where each stands: [x, z]. On the sand so far from each other that the basket goes round clear of Sils, and from the stones that Sils' feet are clear
  // of the one and that he still gets through between the grandmother and the other.
  const far = aboard && !ashore, stand = far ? { sils: [at.x + 1.7, at.z - .35], grandma: [at.x - 1.75, at.z - .25] } : { sils: [-.62, -1.72], grandma: [1.4, -1.08] };
  const start = aboard ? { x: at.x + .1, z: at.z + .45, heading: 0 } : { x: .2, z: 2.6, heading: 0 };
  const persons = Object.entries(people).filter(([id]) => stand[id]).map(([id, node]) => {
    const [x, z] = stand[id];
    node.position.set(x, far ? DECK : 0, z);
    root.add(node);
    if (!far) shadow(root, .42, .3, night ? .1 : .22).position.set(x + .08, .02, z + .05);
    const place = shows[id], way = place && Math.atan2(place[0] - x, place[1] - z);
    return { id, node, x, z, pose: place ? "point" : "stand", way, age: 0, stance: newStance(place ? way + SHOWN : Math.atan2(start.x - x, start.z - z)) };
  });
  const bottom = aboard ? () => DECK : () => 0;
  function keepClear(p) {
    const x = p.x, z = p.z;
    if (aboard) {
      p.x = clamp(p.x, at.x - 1.5, at.x + 2.5);
      const wide = .92 - .3 * Math.max(0, (p.x - at.x - 1.2) / 1.3);
      p.z = clamp(p.z, at.z - wide, at.z + wide);
    } else {
      const far = Math.hypot(p.x / 4.3, p.z / 4.2);
      if (far > 1) { p.x /= far; p.z /= far; }
      p.z = Math.min(p.z, at.z - 2.1);
      for (const [a, b, r] of stones) apart(p, a, b, r + .3);
    }
    // As near as the brim of his hat lets him, also when they lean over to point at something.
    // On the sand he keeps off the grandmother by the length of the basket too, which comes round after her.
    for (const who of persons) apart(p, who.x, who.z, who.id === "grandma" && !aboard ? 1.55 : 1.2);
    return p.x !== x || p.z !== z;
  }
  const before = {};
  return {
    root, level: WATER, ground: { bottom, keepClear }, persons, before,
    back: night ? paint.okinawaNight.shade : time === "dawn" && over === "deep" ? paint.palauReefDawn.low : paint.okinawaMorning.mist,
    start,
    who: id => persons.find(who => who.id === id),
    draw(clock, dt, captain) {
      if (sea) sea(clock, TIMES[time], { x: captain.x + .3, z: captain.z - .4 }); else off.draw(clock);
      for (const lamp of lamps) lamp.userData.update(dt, .9);
      if (glow) glow.position.set(captain.x + .5, (aboard ? DECK : 0) + 2.3, captain.z + 1.9);
      for (const who of persons) {
        // They look at him and turn after, and the grandmother looks a little down at him as he comes near. Whoever points at a place stands
        // toward it, half open to him, and looks there and now and then back at him.
        const him = Math.atan2(captain.x - who.x, captain.z - who.z), far = Math.hypot(captain.x - who.x, captain.z - who.z), points = who.pose === "point" && who.way !== undefined;
        who.age += dt;
        const s = standing(who.stance, points && who.age % 4.4 < 3 ? who.way : him, dt, { body: points ? who.way + SHOWN : him, far, slow: who.id === "grandma" ? .8 : 1 });
        who.node.rotation.y = s.turn;
        who.node.userData.update(reduced ? 0 : dt, { pose: who.pose, look: s.look, aside: points ? -SHOWN : 0, nod: who.pose === "stand" && who.id === "grandma" ? .2 * clamp((4 - far) / 2, 0, 1) : undefined });
      }
    },
    // The scene at dawn is over: the sun is up.
    over() { if (time === "dawn") off?.rise(); },
    // The land after this one is made before this one goes, and has them already: they are only taken out of here.
    dispose() { for (const { node } of persons) if (node.parent === root) root.remove(node); clear(root); },
  };
}
function apart(p, x, z, r) {
  const far = Math.hypot(p.x - x, p.z - z);
  if (far >= r) return;
  const k = far > .001 ? r / far : 0;
  p.x = k ? x + (p.x - x) * k : x;
  p.z = k ? z + (p.z - z) * k : z + r;
}
