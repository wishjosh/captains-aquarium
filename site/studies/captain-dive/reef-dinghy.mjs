import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { BOAT } from "./reef-motion.mjs?v=kid69";
import { paint } from "./palette.mjs?v=kid69";
import { makeRobot } from "./reef-robot.mjs?v=kid69";
import { DINGHY_LAYOUT, hullStations as stations, nearGunwale, railHeight } from "./reef-dinghy-layout.mjs?v=kid69";
import { reducedWaterMotion, sailingSignal } from "./reef-boat-light.mjs?v=kid69";

const point = (x, y, z) => Object.freeze([x, y, z]);
const seat = DINGHY_LAYOUT.deck + BOAT.seat / BOAT.scale;

// Hull-local units before BOAT.scale. The nominal water surface is y = 0.
// These are contact points for the next animation pass.
export const DINGHY = Object.freeze({
  length: DINGHY_LAYOUT.length,
  beam: DINGHY_LAYOUT.beam,
  floor: DINGHY_LAYOUT.deck,
  seat,
  nearRail: point(0.60, nearGunwale(0.60).y, nearGunwale(0.60).z),
  mooring: DINGHY_LAYOUT.mooring,
  motor: point(-1.99, 0.455, -0.327),
  perch: point(-0.334803, seat + 0.235, 0.194223),
});

// Traverse the entire perimeter, including the transom and the narrow bow end.
const perimeter = [...stations.map(([x, w, up]) => [x, -w, up]),
  ...stations.toReversed().map(([x, w, up]) => [x, w, up])];
const belly = [-0.345, 0.46, 0.46, 0.31, 0], lower = [-0.11, 0.773, 0.59, 0.24, 0];
const middle = [0.177, 0.939, 0.79, 0.17, 0], shoulder = [0.474, 0.988, 0.98, 0.041, 0];

function place([x, width, rise], [height, spread, sheer, rake, transom]) {
  return [x > 0 ? x * (1 - rake) : x + transom * (-x / 1.78),
    height + rise * sheer, width * spread];
}

export function dinghyWaterline(height, roll) {
  return perimeter.map(station => {
    const target = height - Math.sin(roll) * station[0];
    let a = place(station, belly), b = place(station, lower);
    for (const row of [middle, shoulder]) {
      if (target <= b[1]) break;
      a = b;
      b = place(station, row);
    }
    const u = T.MathUtils.clamp((target - a[1]) / (b[1] - a[1]), 0, 1);
    return [T.MathUtils.lerp(a[0], b[0], u), T.MathUtils.lerp(a[2], b[2], u)];
  });
}

function belt(quad, low, high, color) {
  for (let i = 0; i < perimeter.length; i++) {
    const a = perimeter[i], b = perimeter[(i + 1) % perimeter.length];
    quad(place(a, low), place(b, low), place(b, high), place(a, high), color);
  }
}

function addStem(quad, body, edge) {
  const rings = [
    [0.075, 1.26, 1.401, 0.054], [0.43, 1.46, 1.688, 0.110],
    [0.968, 1.66, 1.88, 0.153], [1.054, 1.699, 1.842, 0.119],
  ].map(([y, heel, toe, w]) => [
    [heel, y, -w], [toe - 0.03, y, -w], [toe, y, -w * 0.65],
    [toe, y, w * 0.65], [toe - 0.03, y, w], [heel, y, w],
  ]);
  for (let j = 1; j < rings.length; j++) {
    for (let i = 0; i < 6; i++) {
      const k = (i + 1) % 6;
      quad(rings[j - 1][i], rings[j - 1][k], rings[j][k], rings[j][i],
        j === rings.length - 1 || i === 2 ? edge : body);
    }
  }
  for (const loop of [rings[0], rings.at(-1)]) {
    quad(loop[0], loop[1], loop[4], loop[5], body);
    quad(loop[1], loop[2], loop[3], loop[4], body);
  }
}

function addBench(part, wood) {
  const { floor, seat, perch } = DINGHY;
  function board(profile, top, color) {
    const shape = new T.Shape(profile.map(([x, z]) => new T.Vector2(x, -z)));
    const plank = new T.ExtrudeGeometry(shape, {
      depth: 0.042, bevelEnabled: true, bevelSize: 0.024, bevelThickness: 0.026,
      bevelSegments: 1, steps: 1,
    }).rotateX(-Math.PI / 2);
    part(plank, 0, top - 0.068, 0, color);
  }
  board([[-0.10, 0.102], [1.00, 0.07], [1.08, 0.13], [1.08, 0.33],
    [1.00, 0.41], [-0.10, 0.395]], seat, wood.seat);
  const [x, y, z] = perch;
  part(new T.CylinderGeometry(0.076, 0.064, 0.30, 8).rotateZ(Math.PI / 2).rotateX(Math.PI / 8),
    x, y - 0.069, z, wood.perch);
  const seatLeg = seat - floor - 0.065;
  part(new T.BoxGeometry(0.12, seatLeg, 0.26), 0.88, floor + seatLeg / 2, 0.255, wood.inside);
  const perchLeg = y - floor - 0.089;
  part(new T.CylinderGeometry(0.042, 0.064, perchLeg, 6),
    x, floor + perchLeg / 2, z, wood.inside);
}

export function dinghyHull(build, silhouette = false) {
  const { quad, part, finish } = build();
  const wood = paint.dinghy;
  const tint = color => silhouette ? "#b3b9b8" : color;
  // The upper edge of each broad strake changes angle as the hull flares.
  // A rolled rim joins the shell to the inside over the full perimeter.
  const layers = [
    [...belly, wood.belly],
    [...lower, wood.lowerPlank],
    [...middle, wood.plank],
    [...shoulder, wood.railSide],
    [0.524, 1, 1, 0.015, 0, wood.railSide],
    [railHeight, 0.998, 1, 0.007, 0.012, wood.railTop],
    [railHeight, 0.864, 1, 0.084, 0.112, wood.railSide],
    [0.527, 0.842, 1, 0.112, 0.143, wood.inside],
    [0.241, 0.797, 0.69, 0.178, 0.168, wood.inside],
    [DINGHY.floor, 0.705, 0, 0.238, 0.188],
  ];
  for (let i = 1; i < layers.length; i++) {
    belt(quad, layers[i - 1], layers[i], tint(layers[i - 1][5]));
  }
  const [bottom] = layers, floor = layers.at(-1);
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1], b = stations[i];
    const across = ([x, w, u], fraction, row) => place([x, fraction * w, u], row);
    quad(across(a, -1, bottom), across(b, -1, bottom),
      across(b, 1, bottom), across(a, 1, bottom), tint(wood.belly));
    for (let j = 0; j < 4; j++) {
      const edge = j / 2 - 1;
      quad(across(a, edge, floor), across(b, edge, floor),
        across(b, edge + 0.5, floor), across(a, edge + 0.5, floor), tint(wood.floorboards[j]));
    }
  }
  addStem(quad, tint(wood.railSide), tint(wood.railTop));
  if (!silhouette) addBench(part, wood);
  return finish();
}

export function fitDinghy(boat, build) {
  const wood = paint.dinghy;
  const [x, y, z] = DINGHY.motor;
  const pod = profile => new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), 10);
  const mesh = (name, batch, material = boat.material) => {
    const item = new T.Mesh(batch.finish(), material);
    item.name = name;
    return item;
  };
  const leg = build();
  leg.part(new T.BoxGeometry(0.34, 0.181, 0.31).rotateZ(-0.17), x + 0.175, y - 0.064, z, wood.motor);
  leg.part(pod([[0, -0.235], [0.098, -0.235], [0.139, -0.166], [0.151, 0.181],
    [0.141, 0.296], [0, 0.296]]).rotateZ(-0.17), x + 0.048, y - 0.257, z, wood.motor);
  boat.add(mesh("Stern motor", leg));

  const steer = new T.Group();
  steer.name = "Steering cradle";
  steer.position.set(x, y + 0.053, z);
  boat.add(steer);
  const cup = build();
  // Return down the inside wall so the empty cradle has a visible bowl.
  cup.part(pod([[0, -0.083], [0.145, -0.083], [0.232, -0.05], [0.282, 0.03],
    [0.28, 0.091], [0.236, 0.091], [0.193, -0.015], [0, -0.015]]).scale(1.06, 1, 0.95),
    0, 0, 0, wood.motor);
  steer.add(mesh("Pilot seat", cup));
  const { body, lamp: pilotLamp, halo, hubs, ripple } = makeRobot(steer, T);
  ripple.removeFromParent();
  ripple.geometry.dispose();
  ripple.material.dispose();
  body.name = "Buoy pilot";
  body.scale.multiplyScalar(0.58);
  body.position.y = 0.19;
  boat.userData.pilotPresent = true;
  const materials = new Set();
  body.traverse(node => {
    if (node.isMesh && node !== halo) materials.add(node.material);
  });
  for (const material of materials) material.transparent = true;

  const lamp = build(), bow = 1.484;
  lamp.part(pod([[0, 0], [0.108, 0], [0.127, 0.041], [0.118, 0.071], [0, 0.071]]),
    bow, 0.704, 0, wood.motor);
  lamp.part(pod([[0, 0], [0.131, 0], [0.141, 0.026], [0.084, 0.058], [0, 0.058]]),
    bow, 1.016, 0, wood.motorCap);
  const glass = build();
  glass.part(pod([[0, 0], [0.105, 0], [0.137, 0.04], [0.126, 0.218], [0.106, 0.245], [0, 0.245]]),
    bow, 0.774, 0, wood.lens);
  const light = new T.MeshBasicMaterial({ transparent: true });
  boat.add(mesh("Bow lantern", lamp), mesh("Guide lights", glass, light));

  function pilotPower(way, spin, route, time) {
    let turn = 0;
    let power = way;
    if (route?.moving) {
      // The route already has its future headings. Look into the turn before the hull reaches it.
      const ahead = route.read(route.clock + 0.80);
      const lead = ahead.yaw - route.yaw;
      turn = T.MathUtils.clamp(Math.atan2(Math.sin(lead), Math.cos(lead)), -0.95, 0.95);
      power = Math.max(way, 0.68 * (1 - T.MathUtils.smoothstep(route.clock, 0.20, 1.18)));
    }
    steer.rotation.set(-turn * 0.30, Math.PI / 2 + turn,
      -power * 0.19 + (reducedWaterMotion() ? 0 : 0.032 * Math.sin(time * 2.8) * (1 - power)), "ZXY");
    body.visible = boat.userData.pilotPresent;
    pilotLamp.material.emissiveIntensity = 0.09 + 1.94 * power;
    halo.material.opacity = 0.22 * power * boat.material.opacity;
    for (const material of materials) {
      material.opacity = boat.material.opacity;
      material.depthWrite = boat.material.depthWrite;
    }
    for (let i = 0; i < hubs.length; i++) hubs[i].rotation.x = (i === 0 ? 1 : -1) * spin * 1.3;
    return power;
  }
  const idle = new T.Color(wood.lens).multiplyScalar(0.68), lit = new T.Color(wood.lit);
  return (way, spin, route, time) => {
    const pilot = pilotPower(way, spin, route, time);
    const power = route?.moving && !boat.userData.pilotPresent ? sailingSignal(time) : pilot;
    light.color.copy(idle).lerp(lit, power);
    light.opacity = boat.material.opacity;
    light.depthWrite = boat.material.depthWrite;
    return power;
  };
}

export function dinghyShadow(scale) {
  const outline = perimeter.map(([x, z]) => [x === 1.785 ? 1.88 : x, z]);
  // Continue the transom around the portion of the motor visible from above.
  const [x, , z] = DINGHY.motor;
  outline.push([-1.78, z + 0.275]);
  for (let i = 0; i <= 8; i++) {
    const angle = Math.PI * (0.5 + i / 8);
    outline.push([x + 0.30 * Math.cos(angle), z + 0.30 * Math.sin(angle)]);
  }
  outline.push([-1.78, z - 0.275]);
  return new T.Shape(outline.map(([x, z]) => new T.Vector2(x * scale, -z * scale)));
}
