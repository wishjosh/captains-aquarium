// Where a point of the sea falls on the screen, from -1 to 1 both ways.
// Behind a perspective camera the plain projection comes out mirrored, and an arrow drawn from it points
// away from its goal. Such a point is put far off the screen, on the side the captain would swim to.
export const BEYOND = 50;
export function toScreen(point, eye) {
  point.applyMatrix4(eye.matrixWorldInverse);
  const behind = !!eye.isPerspectiveCamera && point.z > 0;
  point.applyMatrix4(eye.projectionMatrix);
  if (behind) {
    const away = -BEYOND / (Math.hypot(point.x, point.y) || 1);
    point.x *= away;
    point.y *= away;
  }
  return point;
}
