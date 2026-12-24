// Bomok (1997) and Munseom (2024), joined by a fictional stretch of water.
// Distances are metres offshore. Only this conversion knows the world origin.
export const zAt = d => 21 - d, offshore = z => 21 - z;
export const HALF_WIDTH = 33, LIMIT_Z = zAt(135), FOREST_EDGE = zAt(52);
export const WHITE_Z = zAt(16), RADIO_Z = zAt(57);
export const DEEP_Z = zAt(94), FOOT_Z = zAt(100);
export const zones = [
  [0, "물가와 모자반"], [16, "밝은 바위와 모래 물길"], [35, "남은 감태숲"],
  [52, "넓은 바다"], [85, "섬 바위 옆길"], [112, "산호 옆 그늘"],
];
const ramp = (a,b,x) => {
  const t = Math.max(0, Math.min(1,(x-a)/(b-a)));
  return t*t*(3-2*t);
};
export const wall = x => ramp(-33,-29,x) * (1-ramp(4,8,x));
export const pale = x => 1-ramp(6,11,Math.abs(x));
export const brightRock = (x,z) => Math.abs(x) <= 8 && z <= WHITE_Z && z > zAt(35);
// The swimmer follows a parallel route out in the water. The bed and
// the chart still break at 94 and 100 m, the steep swim at 96 and 102 m.
export const LEAD = 2;
export const swimFoot = x => FOOT_Z - LEAD * wall(x);
export const plungeAt = (x,z) => wall(x)*ramp(90,94,offshore(z))*(1-ramp(100+LEAD,105+LEAD,offshore(z)));
export const cliffPitch = amount => {
  const level = Math.atan2(13.6, 13);
  return level + (Math.PI / 3 - level) * amount;
};
export const sameLayer = (p,q) => (p.z >= DEEP_Z && q.z >= DEEP_Z) ||
  (p.z <= swimFoot(p.x) && q.z <= swimFoot(q.x));

// The central limestone-covered shelf is shallower than the two sand gutters.
// The two paths rejoin at 20 m. Continue drawing the bottom below the swim limit.
export function bedDepth(x,d) {
  if (d < 16) return 4.9*ramp(-3,13,d) + Math.min(0,d)*.16;
  if (d < 35) {
    const chalk = 4.9 - 1.48*ramp(16,22,d) + 1.58*ramp(22,32,d);
    const sand = 4.9 + 1.63*ramp(16,21,d);
    const shelf = sand + (chalk-sand)*pale(x);
    return shelf + (6.35-shelf)*ramp(32,35,d);
  }
  if (d < 52) return 6.35 + .65*ramp(35,52,d);
  if (d < 85) return 7 + ramp(52,56,d) + 2*ramp(56,85,d);
  if (d < 112) {
    const bypass = ramp(85,112,d);
    return 10 + 10*(bypass + wall(x)*.85*(ramp(94,100,d)-bypass));
  }
  return 20 + 4.7*ramp(112,117,d) + 5.3*ramp(125,135,d);
}
export const bottom = (x,z) => -bedDepth(x,offshore(z));
export function routeDepth(z,x=0) {
  // On a steep face, vertical clearance alone puts the hat against the
  // rock. Sample the shallower point inshore and lift the course as well.
  const amount = plungeAt(x,z);
  return Math.max(.6,Math.min(24,-bottom(x,z+LEAD*amount)-1.83-1.04*amount));
}
export const reef = { bottom, routeDepth, coastMix:z=>ramp(19,22,z),
  waterPose:(x,z)=>ramp(.12,1.74,-bottom(x,z)) };

// Draw and collide against the same ellipses. Low crusts are floor decoration.
const rock = (x,d,w,r,h) => [x,zAt(d),w,r,h];
export const GROTTO = rock(16,26,3.2,2.4,3.5), EAVE = rock(19.6,11.6,2.5,1.8,2.9);
export const DEN = rock(12,125.6,3.7,2.35,3.9);
export const SHARK_ROCK = rock(3,108.5,1.9,1.6,3.4);
export const jambs = [GROTTO,DEN].flatMap(([x,z,w])=>[-1,1].map(s=>[x+s*(w-.74),z+2,.8,1.1,2.5]));
export const seaweedRocks = [rock(-20,12,2,1.6,1.8),rock(-16,9,1.6,1.4,1.5),rock(-25,9,2,1.6,2)];
export const offshoreRocks = [
  rock(-29,84,3,3,5),rock(-16,86,2.5,2,5.3),rock(-8,86,2.8,2,6),
  rock(5,85,2.5,2.4,6.4),rock(16,88,3,2,6),rock(28,86,3.5,2,4),
  rock(-29,94,2,1.6,3),rock(-17,93,2,2,3),rock(-26,104,2,2,3.2),
  rock(-16,109,2.6,2,4),rock(27,100,3.2,3,4),rock(30,112,3,3,5),
  rock(-6,121,3.2,2.6,4),rock(15.08,120.6,2.03,2.4,2.85),rock(5,126,3,2,3.8),
  rock(-12,130,3,2,5.4),rock(23,129,3,3,5.2),
  SHARK_ROCK,
];
export const rocks = [GROTTO,EAVE,DEN,...jambs,...seaweedRocks,...offshoreRocks.slice(0,-1),
  rock(-28,25,2.8,2.5,3),rock(-18,30,2,1.5,2.8),rock(-12,32,1.3,1.7,2.3),
  rock(23,25,3,3,3.1),rock(13,33,1.8,1.4,2.5),rock(24,8,2,2,2.5),
  rock(-14,44,1.4,1.3,2),rock(10,43,1.5,1.6,2.1),rock(24,48,1.8,1.3,2.1),
  SHARK_ROCK];
export const urchins = [[1,20,.18],[1.55,20.4,.12],[-2,23,.16],[2.1,26,.17],
  [2.6,26.3,.11],[-.65,30,.15],[-.2,30.1,.2]];
// Centres and radii used by both the field guide map and the instanced scenery.
export const forests = [[-23,42,10,6],[-7,45,6,6],[8,42,7,6],[24,45,8,6],
  [-21,87,6,2],[11,94,4,3],[24,106,4,3]];
export const corals = [[-23,93,7,3],[-23,99,7,4],[-22,107,7,4],[17,95,3,2],
  [21,111,3,2],[-6,118,6,3],[5.2,120.6,2.1,1.7],[19.6,120,3.9,3],[1,129,7,4],[26,130,6,4]];
export const pool = [-25,5], sargassum = [17,9,6,4];
