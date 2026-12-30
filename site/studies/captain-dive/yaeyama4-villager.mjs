// The village goes down to the water. Nagi's single skin and the captain's bones, dressed for a day out.
import { T } from "./yaeyama-view.mjs?v=kid62";
import { clone } from "../faceted-habitat/runtime/vendor/SkeletonUtils.js?v=kid62";
import { sceneModule } from "./yaeyama-load.mjs?v=kid62";
import { CAPTAIN } from "./reef-motion.mjs?v=kid62";

const { dress, wardrobe } = await sceneModule(new URL("./yaeyama4-wardrobe.mjs?v=kid62", import.meta.url));

const { sin, cos, max, min } = Math;

export function createVillager(asset, { who = 0 } = {}) {
  if (!Number.isInteger(who) || !wardrobe[who]) throw RangeError("villager who: 0..5");
  const actor = clone(asset.scene), root = new T.Group(), bones = {}, rest = {};
  const height = wardrobe[who][0] * CAPTAIN.height;
  root.name = "villager-" + who;
  root.add(actor);
  let skin;
  actor.traverse(node => {
    if (node.isBone) bones[node.name] = node;
    if (node.isSkinnedMesh) { skin = node; dress(node,who); }
  });
  root.updateMatrixWorld(true);
  const vector = () => new T.Vector3(), quat = () => new T.Quaternion();
  for (const [name,b] of Object.entries(bones)) rest[name] = {
    local:b.quaternion.clone(), parent:b.parent.getWorldQuaternion(quat()).invert(),
    world:b.getWorldQuaternion(quat()), at:b.getWorldPosition(vector()),
  };
  const sides = ["l","r"].map((id,i) => {
    const [arm, forearm, hand] = ["upperarm_", "lowerarm_", "hand_"].map(k => k+id);
    return { id, sign:1-2*i, arm, forearm, first:vector().subVectors(rest[forearm].at,rest[arm].at).normalize(),
      second:vector().subVectors(rest[hand].at,rest[forearm].at).normalize() };
  });
  actor.scale.setScalar(height);
  const v = vector(), q = quat(), local = quat(), above = quat();
  const X = vector().set(1,0,0), Y = vector().set(0,1,0), Z = vector().set(0,0,1);
  const hinge = (name, axis, angle) => {
    v.copy(axis).applyQuaternion(rest[name].parent);
    bones[name].quaternion.premultiply(q.setFromAxisAngle(v,angle));
  };
  // Arms keep reaching for the water even as the back bends. Work in the actor's space.
  function aim(name, way, x, y, z) {
    const b = bones[name];
    q.setFromUnitVectors(way,v.set(x,y,z).normalize()).multiply(rest[name].world);
    b.quaternion.copy(b.parent.getWorldQuaternion(local).premultiply(above).invert()).multiply(q);
    b.updateMatrixWorld(true);
  }

  let t = who * 1.12, walk = 0, wash = 0, sit = 0, look = 0, turn = 0;
  function draw() {
    const breath = sin(t*1.8), beat = sin(t*6.5), scrub = sin(t*8.5)*wash;
    for (const [name,b] of Object.entries(bones)) b.quaternion.copy(rest[name].local);
    const stoop = who === 0 ? .218*(1-wash) : 0;
    // The tallest adult washes at the shallow edge. Reach the water and keep looking at the hands.
    const reach = who === 1 ? .305*wash : 0;
    const bend = stoop + reach + 1.34 * wash + .09 * sit + .16 * look + .014 * breath;
    hinge("spine_01",X,bend*.69); hinge("spine_02",X,bend*.22); hinge("spine_03",X,bend*.09);
    hinge("spine_02",Z,.028*sin(t*.78) + .045*beat*walk);
    hinge("neck_01",Y,turn*.38); hinge("Head",Y,turn*.62);
    hinge("Head",X,-.63*stoop-reach+.15*look-.52*wash+.025*breath);
    hinge("Head",Z,.042*look+.02*cos(t*.9));
    // Use the lower of the two ankles as the floor. This keeps both feet down throughout the squat.
    let drop = 1;
    for (const {id,sign} of sides) {
      const step = sign * beat * walk, lift = max(0, sign*cos(t*6.5))*walk;
      const thigh = -1.35*wash - 1.72*sit - .42*step - .24*lift;
      const shin = 1.06*wash - 1.51*sit - .42*step + .38*lift;
      hinge("thigh_"+id,X,thigh);
      hinge("calf_"+id,X,shin-thigh);
      hinge("foot_"+id,X,-shin - .79*sit + .2*lift);
      drop = min(drop,.145*(1-cos(thigh))+.171*(1-cos(shin))+.009*sin(shin)-.016*sit);
    }
    actor.position.set(0,-drop*height,-.031*wash*height);
    root.updateWorldMatrix(true,true);
    root.getWorldQuaternion(above).invert();
    for (const {sign,arm,forearm,first,second} of sides) {
      const swing = -sign*beat*walk, rest = 1-wash-sit;
      const lap = who === 0 ? sit : 0;
      const side = who === 2 ? .415 : .31;
      aim(arm,first,sign*(side*rest+.16*sit+.02*wash),-.96,.41*swing+.48*sit+.5*wash+.24*look+.28*lap);
      aim(forearm,second,sign*(.19*rest-.56*sit-.55*wash)+.25*scrub,-1+.58*sit+.43*lap,
        .2*rest+1.06*sit+.41*swing+.68*wash+.23*sign*scrub+.35*look);
    }
  }
  function update(dt,state="stand") {
    const s = typeof state === "string" ? { pose:state } : state;
    const step = min(.1,dt), blend = 1-Math.exp(-6*step), ease = (a,b) => a+(b-a)*blend;
    t += step;
    walk = ease(walk,+(s.pose==="walk")); wash = ease(wash,+(s.pose==="wash"));
    sit = ease(sit,+(s.pose==="sit")); look = ease(look,+(s.pose==="look"));
    turn = ease(turn,T.MathUtils.clamp(s.look ?? look*(.48+.24*sin(t*1.14)),-1,1));
    draw();
  }
  Object.assign(root.userData, { who, bones, height, update,
    inspect: () => ({ who, height, draws:1, triangles:skin.geometry.index.count/3 }),
    dispose() { skin.geometry.dispose(); skin.material.dispose(); skin.skeleton.dispose(); },
  });
  draw();
  return root;
}
