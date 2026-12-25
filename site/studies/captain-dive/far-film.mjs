// How near the turtle lets a swimmer come before it glides aside.
export const TURTLE_RANGE = [2.9, 7.1];
export function blocksAscent(player, turtle, heading) {
  const dx = player.x - turtle.x, dz = player.z - turtle.z;
  const forward = dx * Math.cos(heading) + dz * Math.sin(heading);
  const side = dz * Math.cos(heading) - dx * Math.sin(heading);
  return forward > -.3 && forward < 3.2 && Math.abs(side) < 1.35 && player.y > turtle.y - .75;
}
// `near` and `far` are the two distances inside which an approach counts as crowding.
export function turtleAvoids(player,place,heading,near=4.6,far=6.5) {
  const x=place.x-player.x, z=place.z-player.z;
  const distance=Math.hypot(x,z);
  return distance<far && (distance<near || x*Math.cos(heading)+z*Math.sin(heading)>.12) &&
    (player.vx*x+player.vz*z)>.48;
}
export function turtleClearance(player,place,heading,close=TURTLE_RANGE[0]+.018) {
  const y=place.y-player.y;
  const reach=Math.sqrt(Math.max(0,close**2-y*y));
  const x=place.x-player.x,z=place.z-player.z,distance=Math.hypot(x,z);
  if (distance>=reach) return place;
  const angle=distance>.001 ? Math.atan2(z,x) : heading;
  return {...place,x:player.x+reach*Math.cos(angle),z:player.z+reach*Math.sin(angle)};
}
