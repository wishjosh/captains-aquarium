// The closing dawn. From the grandmother's boat at the edge of the resting sea the three of them watch the great bumphead parrotfish gather
// in the water below, rise together and go. There is little to do: point to where they come from, and take one picture while the school rises. It ends
// with the sun.
import { T, reefStage } from "./palau2-swim.mjs?v=kid74";
import { reefFish } from "./palau2-fish.mjs?v=kid74";
import { ease } from "./palau2-land.mjs?v=kid74";
import { BOAT_AT, DAWN, MIDDLE, allSeen, canShoot, lightAt, nearness, newDawn, pointTo, stepDawn } from "./palau5-rules.mjs?v=kid74";
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid74";
import { KidCaptain } from "./kid-captain.mjs?v=kid74";
import { LandCaptain } from "./harbor-captain.mjs?v=kid74";
import { sceneModule } from "./yaeyama-load.mjs?v=kid74";
import { seaCamera } from "./yaeyama-photo.mjs?v=kid74";
import { boat } from "./palau-frame-land.mjs?v=kid74";
import { newStance, stand } from "./palau-friend-rules.mjs?v=kid74";
import { reefWords } from "./palau2-words.mjs?v=kid74";

const words = reefWords.dawn;
// How far the boat lies back from its place and to the side of it, being longer than the one the place was reckoned for.
const ASTERN = .6, ASIDE = .35;

// Where the sun stands on the water: a soft round of gold that grows and trembles.
function sunOnWater(shared) {
  const mesh = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...shared, up: { value: 0 } },
    vertexShader: "varying vec2 at;void main(){at=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `uniform float up,clock;uniform vec3 goldTone,roseTone,glintTone;varying vec2 at;void main(){
      float r=length(at),low=max(0.,at.y*-1.),wave=sin(at.y*34.+2.*sin(at.x*5.+clock*.9)+clock*1.3),up2=up*up;
      vec2 p=vec2(at.x+.012*wave*(.4+3.*low),at.y);
      float disc=smoothstep(.27,.245,length(p)),strips=smoothstep(.1,.7,wave)*smoothstep(.36,.2,abs(at.x)*(1.+.8*low))*smoothstep(-.98,-.2,at.y)*step(at.y,-.2);
      float halo=pow(max(0.,1.-r),2.2)*.6,light=max(disc,strips*.85);
      gl_FragColor=vec4(mix(mix(roseTone,goldTone,smoothstep(1.,.25,r)),mix(goldTone,glintTone,.55),disc),max(up2*light*.96,up*halo));
      #include <colorspace_fragment>
    }` }));
  mesh.renderOrder = 5;
  return mesh;
}

// `onSun`: called once when the sun comes up, for the words that are said then.
export async function open(host, { reduced = false, audio, onDone, onLeave, onSun } = {}) {
  let fish = null, sils = null, grandma = null, camera = null;
  const stage = await reefStage(host, { name: words.name, reduced, audio, onLeave: () => { release(); onLeave?.(); } });
  const { reef, scene, box, project } = stage;
  const release = () => { fish?.close(); sils?.userData.dispose(); grandma?.userData.dispose(); camera?.dispose(); };
  let asset, people;
  [asset, people, fish] = await Promise.all([
    new GLTFLoader().loadAsync(new URL("../faceted-habitat/runtime/assets/pirate/kid-captain-rigged.glb?v=kid74", import.meta.url).href),
    sceneModule(new URL("./palau-people.mjs?v=kid74", import.meta.url)),
    reefFish(reef, scene, ["bumphead"]),
  ]);
  const hull = boat(), rig = new KidCaptain(asset, scene), land = new LandCaptain(asset, scene, rig), dawn = newDawn(), school = fish.enter(fish.make("bumphead", { count: DAWN.count, length: 1 }));
  sils = people.makeSils();
  grandma = people.makeGrandma();
  scene.add(hull, sils, grandma);
  for (const node of [hull, rig.root, sils, grandma]) reef.wet(node, { keep: node === hull ? .35 : .6 });
  const sun = sunOnWater(reef.shared), o = new T.Object3D(), across = new T.Vector3(), seat = new T.Vector3();
  scene.add(sun);
  o.rotation.order = "YXZ";
  camera = seaCamera({ hud: box, view: { still: stage.still, project: v => project(v.x, v.y, v.z) }, audio: stage.audio, start() {}, hidden: () => [] });
  let taken = false, sent = false, risen = false, hold = 0;

  // ---- Pointing to where they come from ----
  // His arm goes where the finger of the child is, and stays there for a moment after it.
  const arm = [rig.bones.upperarm_r, rig.bones.lowerarm_r], rest = arm.map(b => b.quaternion.clone()), shoulder = new T.Vector3(), bend = new T.Vector3(0, -1, 0);
  const finger = { x: 0, z: 0, held: false, until: 0, weight: 0, turn: 0, tried: false };
  let told = null, until = 0, posed = false, shown = false;
  function point(h, first) {
    if (dawn.time > DAWN.rise) return;
    const at = stage.onto(h.x, h.y, "y", 0);
    Object.assign(finger, { x: at.x, z: at.z, held: true, until: stage.time + 1.6, tried: true });
    const what = pointTo(dawn, at.x, at.z);
    if (what === "new") { stage.audio.tone(440, 444, .35, .09); stage.audio.tone(587, 590, .5, .07, .12); stage.hint(null); told = words.there; until = stage.time + 2.6; }
    if (what === "new" || first) stage.pulse(h.x, h.y, what);
  }
  function reachOut(dt) {
    if (posed) arm.forEach((b, i) => b.quaternion.copy(rest[i]));
    if (finger.held) finger.until = stage.time + 1.6;
    finger.weight += ((stage.time < finger.until ? 1 : 0) - finger.weight) * (reduced ? 1 : 1 - Math.exp(-7 * dt));
    return finger.weight;
  }
  function stretch() {
    posed = finger.weight > .01;
    if (!posed) return;
    rig.root.updateMatrixWorld(true);
    arm[0].getWorldPosition(shoulder);
    across.set(finger.x - shoulder.x, 0, finger.z - shoulder.z).normalize().multiplyScalar(.9).setY(-.12).add(shoulder);
    arm.forEach((b, i) => rest[i].copy(b.quaternion));
    const count = rig.body.count;
    rig.body.reach("r", across, bend, finger.weight);
    rig.body.count = count;
  }
  // The boat of the talks before and after, and each in the same place in it: Sils in the bow, the grandmother astern. They look out over the water.
  const watch = newStance(Math.PI - .95);
  // The boards rise and sink under each of them as the boat rocks, and the feet with them.
  const stands = (x, z) => hull.localToWorld(seat.set(x, .08, z));
  function lay(dt, time) {
    const t = dawn.time, roll = reduced ? 0 : .025 * Math.sin(time * .9), light = lightAt(t);
    hull.position.set(BOAT_AT.x + ASIDE - ASTERN * Math.sin(BOAT_AT.heading), reduced ? 0 : .03 * Math.sin(time * .7), BOAT_AT.z + ASTERN * Math.cos(BOAT_AT.heading));
    hull.rotation.set(roll, Math.PI / 2 - BOAT_AT.heading, .012 * Math.sin(time * .6));
    hull.updateMatrixWorld(true);
    const a = stands(-.1, .34).clone(), out = reachOut(dt), way = Math.atan2(finger.x - a.x, a.z - finger.z);
    finger.turn += (Math.max(-.2, Math.min(2.3, way)) - finger.turn) * (out > .02 ? reduced ? 1 : 1 - Math.exp(-6 * dt) : 1);
    land.draw({ x: a.x, z: a.z, heading: .75 + (finger.turn - .75) * out, phase: 0, moving: 0, jog: 0, speed: 0, snap: !dt }, time);
    rig.root.position.y = a.y;
    stretch();
    const b = stands(.79, -.2);
    sils.position.copy(b);
    sils.rotation.y = Math.PI - .85;
    sils.userData.update(dt, t > DAWN.sun ? "shade" : t > DAWN.rise + 1 && t < DAWN.part ? "point" : "water");
    // The grandmother watches the fish, and now and then the children; at the end she too turns to the sun.
    const c = stands(-.81, -.05), to = t > DAWN.sun ? sun.position : t % 7 > 5.4 && t < DAWN.rise ? a : MIDDLE;
    grandma.position.copy(c);
    grandma.rotation.y = stand(watch, Math.atan2(to.x - c.x, to.z - c.z), dt, { body: to === a ? watch.turn : Math.atan2(to.x - c.x, to.z - c.z), far: 9, slow: .7 }).turn;
    grandma.userData.update(dt, { pose: "stand", look: watch.look, nod: to === MIDDLE ? .14 : 0 });
    school.userData.update(dt, { hold: true, speed: .85 + .5 * ease(DAWN.rise, DAWN.high, t) });
    dawn.fish.forEach((f, i) => { o.position.set(f.x, f.y, f.z); o.rotation.set(f.pitch, f.heading, 0); o.scale.setScalar(f.size); o.updateMatrix(); school.userData.setMatrixAt(i, o.matrix); });
    school.userData.commit();
    reef.light(light.dark, light.dawn, light.violet);
    reef.draw(time, sun.position, 0);
    const up = ease(DAWN.sun - 3, DAWN.sun + 6, t);
    sun.material.uniforms.up.value = up;
    sun.scale.set(5 + 1.6 * up, 1, 7 + 2.4 * up);
    // On a wide screen as on a tall one the boat lies below and the sun stands high on the right.
    const { width, height } = stage.size, tall = stage.unit ? height / stage.unit : 18, half = Math.min(9, width / stage.unit / 2);
    stage.gaze(BOAT_AT.x + Math.min(3.4, 1.9 * half / 4.8), BOAT_AT.z - .29 * tall, dt, true);
    sun.position.set(stage.centre.x + .56 * half, .02, stage.centre.z - .48 * tall);
  }
  stepDawn(dawn, 0);
  lay(0, 0);
  // Where the group that is coming now can be seen, for the finger that shows how.
  const middleOf = k => { const own = dawn.fish.filter(f => f.group === k), mean = key => own.reduce((sum, f) => sum + f[key], 0) / own.length; return project(mean("x"), 0, mean("z")); };
  const coming = () => {
    const k = dawn.groups.findIndex(g => !g.seen && nearness(g, dawn.time) > .1 && nearness(g, dawn.time) < .9), p = k < 0 ? null : middleOf(k), { width, height } = stage.size;
    return p && p.x < width - 20 && p.y < height - 40 && p.y > 90 ? p : null;
  };
  stage.play({
    take: h => point(h, true),
    move: h => { if (finger.held) point(h); },
    drop() { finger.held = false; },
    frame(dt, time) {
      // Time does not run on while a picture is being taken: whoever aims has the moment.
      hold = camera.held && dawn.time > DAWN.high - 1 ? Math.min(1, hold + dt * 4) : Math.max(0, hold - dt * 4);
      stepDawn(dawn, dt * (1 - .85 * hold));
      lay(dt, time);
      const t = dawn.time, may = !taken && canShoot(t);
      across.set(MIDDLE.x, -1.6, MIDDLE.z);
      if (camera.step(dt, { name: words.fish, on: may, ready: may, at: across, shot: () => ({ eye: [MIDDLE.x - 1.2, 8.2, MIDDLE.z + 8], look: [MIDDLE.x + .2, -1.7, MIDDLE.z + .1], fov: 31 }), hide: [reef.face], taken() {} })) { taken = true; stage.audio.tone(523, 526, .5, .07); }
      if (!risen && t > DAWN.sun) { risen = true; stage.audio.tone(392, 394, 1.2, .06); stage.audio.tone(587, 590, 1.6, .05, .3); onSun?.(); }
      if (!shown && !finger.tried && t > 6.5) { shown = true; stage.hint(coming, coming, true); }
      const pointing = t < DAWN.gather && !allSeen(dawn);
      if (shown && !pointing) { shown = false; finger.tried = true; stage.hint(null); }
      stage.say(t > DAWN.sun ? words.sun : t > DAWN.rise + .6 ? words.rise : told && time < until ? told : pointing ? t < .8 ? "" : dawn.groups.some(g => g.seen) ? words.more : words.where : words.task);
      if (!sent && t > DAWN.end) { sent = true; onDone?.({ photo: taken }); }
    },
    close: release,
  });
  return { close() { stage.close(); }, get state() { return { time: dawn.time, groups: dawn.groups.map((g, k) => ({ side: g.side, seen: g.seen, near: nearness(g, dawn.time), ...middleOf(k) })), photo: taken, can: canShoot(dawn.time) && !taken, info: stage.renderer.info.render }; }, set time(v) { while (dawn.time < v) stepDawn(dawn, .05); } };
}
