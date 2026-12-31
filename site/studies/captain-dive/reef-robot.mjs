import { bottom } from "./reef-sea.mjs?v=kid67";
import { eckloniaGeometry, urchinGeometry } from "../faceted-habitat/jeju-life-geometry.mjs?v=kid67";
import { paint } from "./palette.mjs?v=kid67";

const add = (root, T, geometry, material, x = 0, y = 0, z = 0) => {
  const item = new T.Mesh(geometry, material);
  item.position.set(x, y, z);
  root.add(item);
  return item;
};
const flat = (T, color) => new T.MeshStandardMaterial({ color, flatShading: true, roughness: .82 });
const glass = T => new T.MeshPhysicalMaterial({
  color: paint.robot.film, transparent: true, opacity: .29, depthWrite: false, roughness: .21, metalness: .18,
});

export function restorationKelp(T) {
  const geometry = eckloniaGeometry(1);
  const pos = geometry.getAttribute("position"), color = geometry.getAttribute("color");
  const root = new T.Color(paint.robot.leafRoot), ribbon = new T.Color(paint.robot.leaf), tip = new T.Color(paint.robot.leafTip);
  const shade = new T.Color();
  for (let i = 0; i < pos.count; i++) {
    const height = pos.getY(i), edge = Math.abs(pos.getX(i));
    shade.copy(root).lerp(ribbon, T.MathUtils.smoothstep(height, .2, 1.08));
    shade.lerp(tip, Math.max(T.MathUtils.smoothstep(edge, .23, .55), T.MathUtils.smoothstep(height, 1.30, 1.67)) * .80);
    shade.multiplyScalar(.90 + .12 * color.getX(i));
    color.setXYZ(i, shade.r, shade.g, shade.b);
  }
  const clock = { value: 0 };
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, forceSinglePass: true });
  material.onBeforeCompile = shader => {
    shader.uniforms.restorationKelpClock = clock;
    shader.vertexShader = "uniform float restorationKelpClock;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nfloat swayPhase = instanceMatrix[3].x*4. + instanceMatrix[3].z*5.; float bladeTip=max(position.y-.28,0.); transformed.x += bladeTip*bladeTip*.11*sin(restorationKelpClock*1.8+swayPhase); transformed.z += bladeTip*.095*cos(restorationKelpClock*1.45+swayPhase);",
    );
  };
  const form = new T.Object3D();
  return {
    clock, geometry, material,
    shrub(parent, phase) {
      const group = new T.InstancedMesh(geometry, material, 6);
      for (let i = 0; i < 6; i++) {
        const angle = i * Math.PI * .40 + phase * .74;
        const radius = i === 5 ? 0 : .36 + .052 * (i % 2);
        form.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
        form.rotation.set(Math.sin(angle) * .19, angle+.51, -Math.cos(angle) * .21);
        const scale = [.80,.71,.75,.67,.76,.90][i];
        form.scale.set(scale * 1.15, scale, scale);
        form.updateMatrix();
        group.setMatrixAt(i, form.matrix);
      }
      parent.add(group);
      return group;
    },
  };
}

// From the middle of his helmet to the middle of Buoy: both are round there, and a hand's breadth of water stays between them.
const HELMET_CLEAR = 1.34;
export function makeRobot(root, T) {
  const body = new T.Group();
  body.name = "helper-robot";
  const cream = flat(T, paint.robot.cream), blue = flat(T, paint.robot.blue), deep = flat(T, paint.robot.navy);
  root.add(body);
  body.scale.setScalar(1.25);
  const ripple = add(root, T, new T.RingGeometry(.73, .90, 36),
    new T.MeshBasicMaterial({ color: paint.robot.beam, opacity: 0, transparent: true, depthWrite: false, side: T.DoubleSide }));
  ripple.rotation.x = -.78;
  ripple.visible = false;
  add(body, T, new T.SphereGeometry(.40, 12, 8), cream).scale.set(1, .83, .95);
  const band = add(body, T, new T.CylinderGeometry(.38, .40, .125, 12), blue, 0, -.028);
  band.scale.z = .96;
  const light = new T.MeshStandardMaterial({ color: paint.robot.lampBody, emissive: paint.robot.lamp, emissiveIntensity: .25, flatShading: true });
  const lamp = add(body, T, new T.SphereGeometry(.115, 10, 6), light, 0, .307, .035);
  const halo = add(body, T, new T.SphereGeometry(.167, 10, 6),
    new T.MeshBasicMaterial({ color: paint.robot.lamp, transparent: true, opacity: 0, depthWrite: false }), 0, .307, .035);
  const hubs = [-1,1].map(side => {
    const ring = add(body, T, new T.TorusGeometry(.137, .035, 5, 10), blue, side * .447, -.006);
    ring.rotation.y = Math.PI / 2;
    const rotor = new T.Group();
    rotor.position.copy(ring.position);
    body.add(rotor);
    for (let i = 0; i < 3; i++) {
      const blade = add(rotor, T, new T.BoxGeometry(.043, .235, .036), cream);
      blade.rotation.x = i * Math.PI / 3;
    }
    return rotor;
  });
  add(body, T, new T.CylinderGeometry(.17,.138,.14,8), deep, 0,-.36);
  add(body, T, new T.CylinderGeometry(.172,.172,.038,8), blue, 0,-.29);
  let appeared = 0;
  return {
    body, lamp, halo, hubs, ripple,
    pose(player, dt, time, { aim, lead, lightOn, flashAge, working, waiting, warning, detour, sailSignal, round }) {
      if (!body.visible) { appeared = 0; ripple.visible = false; return; }
      appeared += dt;
      // At screen left and a little aft, away from the fan and fish bubbles.
      const yaw = aim ? Math.atan2(aim.x - player.x, aim.z - player.z) : -player.heading;
      const into = (working || waiting) && aim;
      let x = player.x - 1.77, z = player.z + .82, y = player.y + .50;
      if (lead) {
        x += Math.sin(yaw) * .95;
        z += Math.cos(yaw) * .95;
      }
      if (into) {
        x = aim.x + (aim.side ?? (aim.x > 0 ? 1 : -1)) * .66;
        z = aim.z - .21;
        y = aim.y + .64;
      }
      if (warning) y -= .29;
      const gain = appeared <= dt ? 1 : 1 - Math.exp(-dt * 5);
      const pos = body.position;
      pos.x += (x - pos.x) * gain;
      pos.z += (z - pos.z) * gain;
      pos.y += (Math.max(bottom(x,z)+.56, y + .065*Math.sin(time*3.3)) - pos.y) * gain;
      // On its way to the other side of him it goes round his helmet (`round`: the middle of it), never through it.
      if (round) {
        const dx = pos.x - round.x, dz = pos.z - round.z, far = Math.hypot(dx, dz);
        const clear = Math.sqrt(Math.max(0, HELMET_CLEAR ** 2 - (pos.y - round.y) ** 2));
        if (far > .001 && far < clear) {
          pos.x = round.x + dx / far * clear;
          pos.z = round.z + dz / far * clear;
        }
      }
      body.rotation.set(.10 * Math.sin(time * 4) - (warning ? .16 : 0),
        appeared < 1.15 ? yaw + (1 - appeared / 1.15) * 2 * Math.PI : yaw,
        aim && !into ? Math.sin(yaw) * (detour ? -.43 : -.22) : .09 * Math.sin(time * 4.5));
      lamp.material.emissiveIntensity = lightOn ? 2.15 : .035;
      lamp.scale.setScalar(lightOn ? 1.22 : .86);
      halo.material.opacity = lightOn ? .46 : 0;
      if (sailSignal != null) {
        lamp.material.emissiveIntensity = .09 + 1.94 * sailSignal;
        lamp.scale.setScalar(.90 + .32 * sailSignal);
        halo.material.opacity = .42 * sailSignal;
      }
      ripple.visible = flashAge < .27;
      if (ripple.visible) {
        const spread = Math.min(1, flashAge / .27);
        ripple.position.copy(body.position);
        ripple.position.y += .26;
        ripple.scale.setScalar(.48 + spread * 1.02);
        ripple.material.opacity = .74 * (1 - spread);
      }
      for (const rotor of hubs) rotor.rotation.x += dt * (working ? 18 : 10);
    },
  };
}

export function restoreScenery({ scene, T }, sites, outcrops) {
  const bedUrchins = new T.Group();
  bedUrchins.name = "restoration-bed-urchins";
  const beds = new T.Group(), mobile = new T.Group(), returnSchool = new T.Group();
  returnSchool.name = "returned-school";
  scene.add(beds, bedUrchins, mobile, returnSchool);
  const limestone = flat(T, paint.robot.limestone), dark = flat(T, paint.robot.block), flagMaterial = flat(T, paint.robot.flag);
  const stoneShape = new T.IcosahedronGeometry(1, 0);
  const kelpShapes = restorationKelp(T);
  const nurseryLeaf = flat(T, paint.robot.sprout);
  nurseryLeaf.side = T.DoubleSide;
  const urchin = urchinGeometry(), urchinMaterial = flat(T, paint.robot.urchin);
  const root = sites.map((site, i) => {
    const at = new T.Group();
    beds.add(at);
    at.position.set(site.x, site.y - .21, site.z);
    for (const side of [-1,1]) {
      const x = site.x + side*.64, z = site.z + side*.24;
      add(bedUrchins, T, urchin, urchinMaterial, x, bottom(x,z)+.10, z);
    }
    add(at, T, stoneShape, limestone, 0, .05).scale.set(.65, .23, .55);
    const flag = new T.Group();
    at.add(flag);
    add(flag, T, new T.CylinderGeometry(.027,.031,.79,6), dark, 0,.42);
    add(flag, T, new T.BoxGeometry(.29,.19,.037), flagMaterial, .104,.72);
    const tablet = add(at, T, stoneShape, dark, .28,.11,0);
    tablet.scale.set(.19,.26,.17);
    const mount = add(at, T, new T.CylinderGeometry(.176,.21,.105,7), dark, 0,.18);
    const kelp = kelpShapes.shrub(at, i);
    kelp.position.y = .15;
    return { flag, tablet, kelp, mount };
  });
  const shade = new T.MeshBasicMaterial({ color: paint.robot.shade, transparent: true, opacity: .34, depthWrite: false });
  const footprint = new T.CircleGeometry(1, 16);
  for (const [x, z, w, r, h] of outcrops) {
    const y = bottom(x, z);
    const shadow = add(beds, T, footprint, shade, x+.10,y+.075,z+.12);
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.set(w*1.18,r*1.18,1);
    add(beds, T, stoneShape, dark, x,y+h*.21,z).scale.set(w,h*.69,r);
    add(beds, T, stoneShape, limestone, x,y+h*.73,z-.10).scale.set(w*.91,h*.32,r*.89);
  }
  const robot = makeRobot(mobile, T);
  const shell = new T.SphereGeometry(.234, 12, 8), water = glass(T);
  const cargo = sites.map(() => {
    const bubble = new T.Group();
    mobile.add(bubble);
    add(bubble, T, shell, water);
    const leaf = add(bubble, T, kelpShapes.geometry, nurseryLeaf, 0, -.168);
    leaf.scale.setScalar(.205);
    return bubble;
  });
  const schoolBody = new T.InstancedMesh(stoneShape, flat(T, paint.robot.schoolBody), 15);
  const tailShape = new T.ConeGeometry(.102, .20, 3).rotateZ(-Math.PI / 2).translate(-.213,0,0);
  const schoolTail = new T.InstancedMesh(tailShape, flat(T, paint.robot.schoolTail), 15);
  const fishPose = new T.Object3D();
  schoolBody.frustumCulled = schoolTail.frustumCulled = false;
  returnSchool.add(schoolBody, schoolTail);
  mobile.visible = returnSchool.visible = false;
  return {
    root, robot, cargo, mobile, returnSchool, bedUrchins,
    sway(time) { kelpShapes.clock.value = time; },
    // `spread`: how wide the fish swim, 1 as they are. `size`: how large each is drawn.
    school(site, complete, time, spread = 1, size = 1) {
      const beds = complete ? [0, 1, 2] : [site];
      const count = complete ? 5 : 12;
      schoolBody.count = schoolTail.count = beds.length * count;
      for (const [group, index] of beds.entries()) {
        const spot = sites[index];
        for (let i = 0; i < count; i++) {
          const id = group * count + i;
          const angle = i * (Math.PI * 2 / count) + time * (.9 + i%3 * .05);
          const orbit = (1.05 + .56 * Math.sin(angle * 2 + i * 1.6)) * spread;
          const y = .76 + (i % 4) * .19 + .22 * Math.sin(angle + i);
          fishPose.position.set(spot.x + Math.cos(angle)*orbit, spot.y + y, spot.z + Math.sin(angle)*orbit*.85);
          fishPose.rotation.set(0, -angle - Math.PI / 2, .09*Math.sin(time*8+i));
          fishPose.scale.set(size,size,size);
          fishPose.updateMatrix();
          schoolTail.setMatrixAt(id, fishPose.matrix);
          fishPose.scale.set(.22*size,.113*size,.103*size);
          fishPose.updateMatrix();
          schoolBody.setMatrixAt(id, fishPose.matrix);
        }
      }
      schoolTail.instanceMatrix.needsUpdate = schoolBody.instanceMatrix.needsUpdate = true;
    },
  };
}
