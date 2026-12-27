// A braced kick on the existing captain rig. The swim pose resets these joints each frame.
export function bracePullFeet(captain, right, heading, force) {
  if (!(force > 0)) return;
  const { body, bones } = captain;
  right.set(Math.cos(heading), 0, Math.sin(heading));
  body.turnAbout(bones.thigh_l, right, -.25 * force);
  body.turnAbout(bones.thigh_r, right, -.35 * force);
  body.turnAbout(bones.calf_l, right, .43 * force);
  body.turnAbout(bones.calf_r, right, .56 * force);
}
