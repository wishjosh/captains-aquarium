// The village goes down to the water. Nagi's single skin and the captain's bones, dressed for a day out.
import { T } from "./yaeyama-view.mjs?v=kid68";
import { clone } from "../faceted-habitat/runtime/vendor/SkeletonUtils.js?v=kid68";
import { sceneModule } from "./yaeyama-load.mjs?v=kid68";
import { CAPTAIN } from "./reef-motion.mjs?v=kid68";

const { ARM, dress, wardrobe } = await sceneModule(new URL("./yaeyama4-wardrobe.mjs?v=kid68", import.meta.url));

const { sin, cos, max, min, abs, hypot, sqrt, PI } = Math;
const mix = (a,b,k) => a+(b-a)*k, near = a => Math.atan2(sin(a),cos(a));
const ramp = (a,b,x) => { const k = T.MathUtils.clamp((x-a)/(b-a),0,1); return k*k*(3-2*k); };

// ---- The walk ----
// Lengths are shares of the body's height. One cycle is a step of each foot, and it turns by the ground that is covered:
// a foot that is down stays where it was set. Slow people take shorter steps and keep both feet down for longer.
// `LAP`: where the wrists of the one who sits on the stone rest, on her knees.
const LAP = [.052,.335,.125];
const LEG = .316, STROLL = .64, HEEL = -.045, TOE = .1, TIP = .119;
// Feet that stand apart have the hips down already. What a stance lets them down besides stays below this, or both knees are bent as before a leap.
const GIVE = .003;
const strideAt = pace => 2*LEG*T.MathUtils.clamp(.732*Math.pow(pace/LEG,.55),.3,1.15);
const dutyAt = (pace,stride) => T.MathUtils.clamp(1-.5*pace/stride,.54,.74);

// `stance`: how the person stands and swings the arms, as people-stance.mjs makes it. Without one they stand as in the model.
export function createVillager(asset, { who = 0, clothes, stance = null } = {}) {
  if (!Number.isInteger(who) || !wardrobe[who]) throw RangeError("villager who: 0..5");
  const actor = clone(asset.scene), root = new T.Group(), bones = {}, rest = {};
  const height = wardrobe[who][0] * CAPTAIN.height;
  root.name = "villager-" + who;
  root.add(actor);
  let skin;
  actor.traverse(node => {
    if (node.isBone) bones[node.name] = node;
    if (node.isSkinnedMesh) { skin = node; dress(node,who,clothes); }
  });
  // A grown-up's arms are longer than the child's. The hands and shoulders stay as they are.
  if (who < 3) for (const id of ["lowerarm_l","hand_l","lowerarm_r","hand_r"]) bones[id].position.multiplyScalar(ARM);
  root.updateMatrixWorld(true);
  const vector = () => new T.Vector3(), quat = () => new T.Quaternion();
  for (const [name,b] of Object.entries(bones)) rest[name] = {
    local:b.quaternion.clone(), parent:b.parent.getWorldQuaternion(quat()).invert(),
    world:b.getWorldQuaternion(quat()), at:b.getWorldPosition(vector()),
  };
  const way = (a,b) => vector().subVectors(rest[b].at,rest[a].at).normalize();
  const sides = ["l","r"].map((id,i) => {
    const [arm, forearm, hand, thigh, calf, foot] = ["upperarm_", "lowerarm_", "hand_", "thigh_", "calf_", "foot_"].map(k => k+id);
    const long = (a,b) => rest[b].at.distanceTo(rest[a].at);
    return { id, sign:1-2*i, arm, forearm, hand, thigh, calf, foot, first:way(arm,forearm), second:way(forearm,hand), reach:[long(arm,forearm), long(forearm,hand)],
      upper:way(thigh,calf), lower:way(calf,foot), long:[long(thigh,calf), long(calf,foot)],
      hip:rest[thigh].at, ankle:rest[foot].at, collar:"clavicle_"+id,
      // Where the foot belongs in a stand.
      home:stance ? stance.feet[id] : { x:rest[foot].at.x, z:0, yaw:0 },
      // Where the foot is set in the world, and how far on its way it is while it is lifted (-1: it is down).
      x:0, z:0, yaw:0, air:-1, way:0, off:0, pitch:0, high:0, free:-.012, big:1, on:null };
  });
  actor.scale.setScalar(height);
  const v = vector(), way1 = vector(), way2 = vector(), to = vector(), palm = vector(), q = quat(), local = quat(), above = quat(), back = quat();
  const upright = Object.fromEntries(sides.map(({id,collar}) => [id,rest[collar].parent]));
  const X = vector().set(1,0,0), Y = vector().set(0,1,0), Z = vector().set(0,0,1);
  const hinge = (name, axis, angle) => {
    v.copy(axis).applyQuaternion(rest[name].parent);
    bones[name].quaternion.premultiply(q.setFromAxisAngle(v,angle));
  };
  // Arms keep reaching for the water even as the back bends. Work in the actor's space: `q` is the turn from the rest pose.
  function lay(name, weight) {
    const b = bones[name];
    q.multiply(rest[name].world).premultiply(b.parent.getWorldQuaternion(local).premultiply(above).invert());
    b.quaternion.slerp(q,weight);
    b.updateMatrixWorld(true);
  }
  function aim(name, way, x, y, z, weight = 1) {
    q.setFromUnitVectors(way,v.set(x,y,z).normalize());
    lay(name,weight);
  }

  // Where the elbow or the knee is when a limb of two bones, `a` and `b` long, goes to (x, y, z) and bends toward (px, py, pz).
  const joint = { x:0, y:0, z:0 };
  function bent(a, b, x, y, z, px, py, pz) {
    const l = hypot(x,y,z), d = T.MathUtils.clamp(l,abs(a-b)+1e-5,a+b-1e-5), along = (a*a-b*b+d*d)/(2*d), out = sqrt(max(0,a*a-along*along));
    const lean = (px*x+py*y+pz*z)/(l*l), n = hypot(px-lean*x,py-lean*y,pz-lean*z) || 1;
    joint.x = x/l*along+(px-lean*x)/n*out; joint.y = y/l*along+(py-lean*y)/n*out; joint.z = z/l*along+(pz-lean*z)/n*out;
    return joint;
  }

  let t = who * 1.12, wash = 0, sit = 0, look = 0, turn = 0, carry = 0, low = false;
  // `legs`: how far the feet are led by the walk, `go`: how far the body goes with it, `afoot`: until the last foot is home.
  // `since`: seconds since the person set out, stopped or went on again. With the feet apart they have farther to go then, and take it more gently.
  let legs = +!!stance, go = 0, afoot = false, homing = false, since = 9, phase = 0, pace = STROLL, stride = strideAt(STROLL), duty = .6, spin = 0, dip = 0, was = null, tall = 1;
  const here = { x:0, z:0, yaw:0 }, spot = { x:0, z:0 };
  // A point beside the body: `side` to its left and `ahead` of it, `turned` further round.
  function beside(side, ahead, turned = 0) {
    const a = here.yaw+turned;
    spot.x = here.x+tall*(cos(a)*side+sin(a)*ahead);
    spot.z = here.z+tall*(cos(a)*ahead-sin(a)*side);
    return spot;
  }
  const down = foot => { foot.air = -1; foot.big = 1; };
  const stood = foot => { Object.assign(foot,beside(foot.home.x,foot.home.z),{ yaw:here.yaw+foot.home.yaw, pitch:0 }); down(foot); };
  // `way`: the share of its way it has done, `off`: how the sole stood as it left.
  const lift = (foot, big) => { foot.air = foot.way = 0; foot.big = big; foot.off = foot.pitch; };
  // Set down as if the person had walked for a while already.
  function begin() {
    for (const [i,foot] of sides.entries()) {
      const f = (phase+.5*i)%1, up = f >= duty;
      Object.assign(foot,beside(foot.sign*.068,(up ? -.5*duty : .5*duty-f)*stride),{ yaw:here.yaw, pitch:up ? .5 : 0 });
      down(foot);
      if (up) lift(foot,1);
    }
  }
  // What is left of the way is shared out over what is left of the time, so the place it goes to may move.
  function swing(foot, side, ahead, turned, toes = 0) {
    const way = ramp(0,1,foot.air), k = foot.way < 1 ? (way-foot.way)/(1-foot.way) : 1, to = beside(side,ahead,turned);
    foot.x += (to.x-foot.x)*k; foot.z += (to.z-foot.z)*k;
    foot.yaw += near(here.yaw+turned+toes-foot.yaw)*k;
    foot.way = way;
  }
  // Called on again before both feet are home: the foot in the air goes on from there, or the one behind sets out.
  function resume() {
    let i = sides.findIndex(foot => foot.air >= 0);
    if (i >= 0) { const foot = sides[i]; foot.air = min(foot.air,stance ? .25 : .5); foot.way = ramp(0,1,foot.air); foot.big = 1; phase = duty+(1-duty)*foot.air; }
    else {
      const [l,r] = sides.map(foot => sin(here.yaw)*foot.x+cos(here.yaw)*foot.z);
      i = +(r < l); phase = duty;
    }
    phase = (phase+.5*i)%1;
  }
  function tread(dt, step, walking) {
    root.updateWorldMatrix(true,false);
    const e = root.matrixWorld.elements, calm = ramp(1.06,1.2,(tall = hypot(e[4],e[5],e[6])*height)/CAPTAIN.height), last = { ...here };
    here.x = e[12]; here.z = e[14]; here.yaw = Math.atan2(e[8],e[10]);
    let dx = here.x-last.x, dz = here.z-last.z, far = hypot(dx,dz)/tall;
    const turned = was ? near(here.yaw-last.yaw) : 0, away = !was || far > .15 || abs(turned) > 1.2;
    was = here;
    since += step;
    spin += ((step ? turned/max(dt,step) : 0)-spin)*(1-Math.exp(-14*step));
    if (walking) {
      if (away) far = 0;
      // Walking where it stands, the ground goes by under it.
      if (far < 1e-5) {
        far = STROLL*step;
        dx = sin(here.yaw)*far*tall; dz = cos(here.yaw)*far*tall;
        for (const foot of sides) { foot.x -= dx; foot.z -= dz; }
      }
      const speed = step ? min(far/max(dt,step),1.2) : pace;
      if (!afoot) { pace = away ? speed : .5*speed; phase = away ? phase : dutyAt(speed,strideAt(speed))+.5; }
      pace += (speed-pace)*(1-Math.exp(-6*step));
      stride = strideAt(max(.05,pace)); duty = dutyAt(pace,stride);
      if (!afoot || homing) since = 0;
      if (afoot && homing && !away) resume();
      homing = false;
      phase = (phase+far/stride)%1;
      // A foot that was left farther behind than its turn allows, after setting out from a stand or backwards, leaves sooner.
      const long = hypot(dx,dz);
      if (afoot && !away && long > 1e-6) {
        let late = 0;
        for (const [i,foot] of sides.entries()) if (foot.air < 0) late = max(late,.5*duty+((here.x-foot.x)*dx+(here.z-foot.z)*dz)/(long*tall*stride)-(phase+.5*i)%1);
        phase = (phase+T.MathUtils.clamp(late-.06,0,.3)*min(1,9*step)*(stance ? max(ramp(0,.3,since),ramp(.55,.95,speed)) : 1))%1;
      }
      if (away) begin();
      else if (!afoot) for (const foot of sides) stood(foot);
      afoot = true;
    } else if (afoot && away) { afoot = false; go = 0; legs = +!!stance; }
    else if (stance && !low && !away && abs(spin) > .3) afoot = true; // turning on the spot, the feet step round
    if (!afoot && !stance) return;
    if (!afoot) for (const foot of sides) stood(foot);
    // Heel first, then flat, then over the toes; small people lift their feet higher.
    const most = (stance ? mix(4,17,ramp(.04,.3,since)) : 17)*max(step,.01);
    const rise = mix(.15,1.5,ramp(.04,.3,since))*max(step,.01);
    const tip = (foot, a) => { foot.pitch += T.MathUtils.clamp(a-foot.pitch,-most,most); };
    const heel = mix(.36,.27,calm)*min(1,stride*2.4), off = mix(.72,.56,calm), kick = mix(1.12,.82,calm)*min(1,.35+1.5*stride);
    for (const [i,foot] of sides.entries()) {
      if (!walking) continue;
      const f = (phase+.5*i)%1;
      if (f < duty) {
        if (foot.air >= 0) { foot.air = 1; swing(foot,foot.sign*.068,(.5*duty-f)*stride,0); down(foot); }
        const s = f/duty;
        tip(foot,-heel*(1-ramp(0,.17,s))+off*Math.pow(max(0,s-.46)/.54,1.7));
      } else {
        if (foot.air < 0) lift(foot,mix(.45,1,ramp(.3,.9,go)));
        foot.air = (f-duty)/(1-duty);
        swing(foot,foot.sign*.068,(1-f+.5*duty)*stride,0);
      }
    }
    if (!walking && afoot) {
      // Stopped with a foot in the air: it has time left to come home, or, all but down already, it comes down there first.
      if (stance && !homing) for (const foot of sides) if (foot.air > .88) down(foot); else if (foot.air > .5) { foot.air = .5; foot.way = ramp(0,1,.5); }
      if (!homing) since = 0;
      homing = true;
      // The one in the air comes home, then the other follows; whoever turns about goes round in small steps.
      const quick = 1/mix(mix(.34,.42,calm),.24,min(1,abs(spin)/4)), lead = T.MathUtils.clamp(spin*.24,-.6,.6);
      let up = sides.find(foot => foot.air >= 0), worst = abs(spin) > .3 ? .05 : .02;
      if (!up) {
        let next = null;
        for (const foot of sides) {
          const to = beside(foot.home.x,foot.home.z), wrong = hypot(to.x-foot.x,to.z-foot.z)/tall+.12*abs(near(here.yaw+foot.home.yaw-foot.yaw));
          if (wrong > worst) { worst = wrong; next = foot; }
        }
        if (next) lift(up = next,T.MathUtils.clamp(worst*4,.3,1)); else afoot = abs(spin) > .3;
      }
      if (up) {
        up.air = min(1,up.air+step*quick);
        swing(up,up.home.x,up.home.z,lead*(1-up.air),up.home.yaw);
        if (up.air === 1) { down(up); up.pitch = 0; }
      }
      for (const foot of sides) if (foot.air < 0 && (foot.pitch < 0 || !up)) foot.pitch *= Math.exp(-11*step);
    }
    // The hips are lowest halfway between the heel coming down before them and the toes leaving behind them.
    const { ankle:{ y:up }, long:[thigh,shin], hip } = sides[0], full = .997*(thigh+shin);
    const need = [[-heel,HEEL,.5],[off,TOE,-.5]].map(([a,on,half]) => up*cos(a)+on*sin(a)+sqrt(max(.01,full*full-(half*duty*stride+on+up*sin(a)-on*cos(a))**2))-hip.y);
    const swell = at => .5+.5*cos(4*PI*(at-.5*duty+.25));
    dip = min(0,...need)*swell(phase)/max(.5,swell(0));
    for (const foot of sides) {
      // Nobody stands with the feet wrung round: past that the sole turns on the ground.
      const over = near(foot.yaw-here.yaw), extra = over-T.MathUtils.clamp(over,-.8,.8);
      if (extra && foot.air < 0) {
        const x = foot.x-here.x, z = foot.z-here.z, c = cos(-extra), s = sin(-extra);
        foot.x = here.x+c*x+s*z; foot.z = here.z+c*z-s*x; foot.yaw -= extra;
      }
      if (foot.air < 0) foot.high = 0;
      else {
        const u = foot.air, land = walking ? -heel : 0;
        tip(foot,mix(mix(foot.off,max(foot.off,kick*foot.big),sin(min(1,u/.34)*PI/2)),land,ramp(.18,.9,u)));
        foot.high += T.MathUtils.clamp(foot.big*mix(.034,.022,calm)*sin(PI*u)-foot.high,-.5*step,.5*step);
      }
      // The ankle over the heel or over the toes, seen from the body.
      const a = foot.pitch, on = foot.air < 0 ? (a > 0 ? TOE : HEEL) : mix(TOE,HEEL,ramp(.2,.75,foot.air)), up = foot.ankle.y;
      const x = (foot.x-here.x)/tall, z = (foot.z-here.z)/tall, c = cos(here.yaw), s = sin(here.yaw), ahead = on+up*sin(a)-on*cos(a), yaw = near(foot.yaw-here.yaw);
      let y = up*cos(a)+on*sin(a)+foot.high;
      // The tip of the shoe presses into the sand as it leaves, and comes free at once.
      const free = foot.air < 0 ? -.012 : mix(-.012,.012*foot.big,ramp(0,.16,foot.air))*(1-ramp(.7,.95,foot.air));
      foot.free = stance ? foot.free+T.MathUtils.clamp(free-foot.free,-rise,rise) : free;
      y -= min(0,y-up*cos(a)-TIP*sin(a)-foot.free);
      foot.on = { x:c*x-s*z+sin(yaw)*ahead, y, z:c*z+s*x+cos(yaw)*ahead, yaw };
    }
  }
  function draw() {
    const lean = stance?.beat(t), breath = lean ? lean.breath : sin(t*1.8), scrub = sin(t*8.5)*wash, beat = go*cos(2*PI*(phase-.03));
    // Standing at ease: how far the hips are turned, and over which foot they are.
    const ease = stance ? (1-go)*legs : 0, aside = ease ? stance.turn*ease : 0, tilt = ease ? lean.tilt*ease : 0;
    const pelvis = -.17*stride*beat+aside, chest = .32*stride*beat+aside;
    for (const [name,b] of Object.entries(bones)) b.quaternion.copy(rest[name].local);
    // The tallest adult washes at the shallow edge. Reach the water and keep looking at the hands.
    const reach = who === 1 ? .305*wash : 0;
    const bend = reach + 1.34 * wash + (who ? .09 * sit : 0) + .16 * look + .014 * breath + .03 * go;
    hinge("pelvis",Y,pelvis);
    hinge("spine_01",X,bend*.69); hinge("spine_02",X,bend*.22); hinge("spine_03",X,bend*.09);
    hinge("spine_02",Y,.5*(chest-pelvis)); hinge("spine_03",Y,.5*(chest-pelvis));
    if (tilt) { hinge("pelvis",Z,tilt); hinge("spine_01",Z,-1.5*tilt); hinge("Head",Z,.5*tilt); }
    hinge("spine_02",Z,(stance ? 0 : .028*sin(t*.78)) + .06*stride*go*sin(2*PI*phase));
    hinge("neck_01",Y,turn*.38-.6*chest); hinge("Head",Y,turn*.62-.4*chest);
    hinge("Head",X,-reach+.15*look-.52*wash+.025*breath-.02*go);
    hinge("Head",Z,.042*look+.02*cos(t*.9));
    // Use the lower of the two ankles as the floor. This keeps both feet down throughout the squat.
    let drop = 1;
    // The grandmother sits on a stone with her soles on the sand; the others sit on the ground with their legs before them.
    const [over,under,toes] = who ? [1.72,1.51,.79] : [1.8,.2,0];
    for (const {id} of sides) {
      const thigh = -1.35*wash - over*sit, shin = 1.06*wash - under*sit;
      hinge("thigh_"+id,X,thigh);
      hinge("calf_"+id,X,shin-thigh);
      hinge("foot_"+id,X,-shin - toes*sit);
      drop = min(drop,.145*(1-cos(thigh))+.171*(1-cos(shin))+.009*sin(shin)-(who ? .016*sit : 0));
    }
    const sway = .013*go*sin(2*PI*phase) + (ease ? lean.shift*ease : 0);
    if (legs > .001) {
      // No higher than the foot that is farthest away allows.
      const [a,b] = sides.map(foot => {
        const x = foot.hip.x*cos(pelvis)+foot.hip.z*sin(pelvis)+sway, z = foot.hip.z*cos(pelvis)-foot.hip.x*sin(pelvis), long = foot.hip.distanceTo(foot.ankle)*(1-.003*go);
        foot.hang = { x, z };
        return foot.on.y+sqrt(max(.01,long*long-(foot.on.x-x)**2-(foot.on.z-z)**2))-foot.hip.y;
      }), soft = max(1e-6,.012*go), k = max(0,soft-abs(a-b))/soft;
      drop = mix(drop,-min(dip*go,min(a,b)-k*k*soft*.25)+(stance ? min(GIVE,stance.sink)*(1-go) : 0),legs);
    }
    actor.position.set(sway*legs*height,-drop*height,-.031*wash*height);
    root.updateWorldMatrix(true,true);
    root.getWorldQuaternion(above).invert();
    if (legs > .001) for (const {thigh,calf,foot,upper,lower,long:[a,b],hip,hang,on,pitch} of sides) {
      // The knee bends the way the toes point.
      const x = on.x-hang.x, y = on.y-hip.y+drop, z = on.z-hang.z, knee = bent(a,b,x,y,z,sin(on.yaw*.5),0,cos(on.yaw*.5));
      aim(thigh,upper,knee.x,knee.y,knee.z,legs);
      aim(calf,lower,x-knee.x,y-knee.y,z-knee.z,legs);
      q.setFromAxisAngle(Y,on.yaw).multiply(local.setFromAxisAngle(X,pitch));
      lay(foot,legs);
    }
    for (const {id,sign,arm,forearm,hand,collar,first,second,reach:[a,b]} of sides) {
      const held = sign < 0 ? carry : 0, swing = -sign*beat*stride*.86*(1-.7*held), rest = 1-wash-sit;
      // Whoever carries something holds it out from the legs.
      const side = mix(who === 2 ? .415 : .31,.5,held);
      way1.set(sign*(side*rest+.16*sit+.02*wash),-.96,swing+.48*sit+.5*wash+.24*look).normalize();
      way2.set(sign*(mix(.19,.5,held)*rest-.56*sit-.55*wash)+.25*scrub,-1+.58*sit,
        .2*rest*(1-held)+1.06*sit+1.1*swing+.2*max(0,swing)+.05*go+.68*wash+.23*sign*scrub+.35*look).normalize();
      const work = who < 3 ? max(wash,sit) : 0;
      if (work > .001) {
        // The hands go where the work is, however long the arms: what is too much is taken up at the elbow.
        const k = mix(1,1/ARM,work), lap = who ? 0 : sit;
        to.copy(way1).multiplyScalar(a*k).addScaledVector(way2,b*k);
        if (lap) {
          root.worldToLocal(bones[arm].getWorldPosition(v)).divideScalar(height);
          to.lerp(v.set(sign*LAP[0]-v.x,LAP[1]+.004*breath-v.y,LAP[2]-v.z),lap);
          way1.lerp(v.set(sign*.9,-.7,-.35),lap);
        }
        // The palms lie as they did, whatever the forearm has to do for it.
        palm.copy(way2);
        const elbow = bent(a,b,to.x,to.y,to.z,way1.x,way1.y,way1.z);
        way2.set(to.x-elbow.x,to.y-elbow.y,to.z-elbow.z);
        way1.set(elbow.x,elbow.y,elbow.z);
        palm.lerp(to.copy(way2).normalize(),lap);
      }
      // With a stance of its own an arm that has nothing to do hangs and swings as that says.
      const free = stance ? rest*(1-held) : 0, far = go*min(1.1,stride/.62), by = free > .001 && stance.arm(id,go,far*cos(2*PI*phase),far*sin(2*PI*phase));
      if (by) {
        // The collar bone's turn is in the body's space too: as its parent lies at rest.
        q.copy(upright[id]).multiply(local.identity().slerp(by.collar,free)).multiply(back.copy(upright[id]).invert());
        bones[collar].quaternion.premultiply(q);
        bones[collar].updateMatrixWorld(true);
      }
      // Sitting on the ground at ease the hands lie on the thighs and the elbows are out.
      if (stance && who && sit > .001) {
        way1.lerp(v.set(sign*.46,-.80,.24+.02*breath).normalize(),sit);
        way2.lerp(v.set(sign*.02,-.42,.86).normalize(),sit);
        palm.copy(way2);
      }
      aim(arm,first,way1.x,way1.y,way1.z);
      if (by) { q.copy(by.upper); lay(arm,free); }
      aim(forearm,second,way2.x,way2.y,way2.z);
      if (by) { q.copy(by.lower); lay(forearm,free); }
      if (work > .001) aim(hand,second,palm.x,palm.y,palm.z);
      if (by) { q.copy(by.hand); lay(hand,free); }
    }
  }
  function update(dt,state="stand") {
    const s = typeof state === "string" ? { pose:state } : state;
    const step = min(.1,dt), blend = 1-Math.exp(-6*step), ease = (a,b) => a+(b-a)*blend;
    t += step;
    const walking = s.pose === "walk";
    low = s.pose === "wash" || s.pose === "sit";
    if (low) afoot = false;
    tread(dt,step,walking);
    go = ease(go,+walking);
    legs += ((afoot || stance && !low ? 1 : 0)-legs)*(1-Math.exp(-(afoot ? 24 : 8)*step));
    wash = ease(wash,+(s.pose==="wash"));
    sit = ease(sit,+(s.pose==="sit")); look = ease(look,+(s.pose==="look"));
    carry = ease(carry,s.carry ?? 0);
    turn = ease(turn,T.MathUtils.clamp(s.look ?? look*(.48+.24*sin(t*1.14)),-1,1));
    draw();
  }
  Object.assign(root.userData, { who, bones, height, update,
    inspect: () => ({ who, height, draws:1, triangles:skin.geometry.index.count/3 }),
    dispose() { skin.geometry.dispose(); skin.material.dispose(); skin.skeleton.dispose(); },
  });
  if (stance) tread(0,0,false);
  draw();
  return root;
}
