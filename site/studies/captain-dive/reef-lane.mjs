import { paint } from "./palette.mjs?v=kid49";
// The way the grouper is about to run: a band of light with ripples that run
// along it from the fish to where it is making for, and a pool of the same
// light at that door. It only draws what the rules hand it, so what shows is
// the run itself. The band lies in the water just under the fish, at the
// depth the two of them swim at: seen from above, standing on it is standing
// in its way. (On the bed far below, the slant of the view would put it aside.)
// Under a captain on guard lies a bar of the same light, as wide as the open
// arms: from any side it shows how much of the way is shut.
const MOST = 72, WIDTH = .78;

export function createLane({ T, scene }) {
  const positions = new Float32Array(MOST * 2 * 3), marks = new Float32Array(MOST * 2 * 2);
  const index = [];
  for (let i = 0; i < MOST - 1; i++) index.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
  const shape = new T.BufferGeometry();
  shape.setAttribute("position", new T.BufferAttribute(positions, 3));
  shape.setAttribute("mark", new T.BufferAttribute(marks, 2)); // across (-1 to 1), and how far along
  shape.setIndex(index);
  const uniforms = { time: { value: 0 }, show: { value: 0 }, reach: { value: 0 }, tint: { value: new T.Color(paint.lane.glow) }, rim: { value: new T.Color(paint.lane.rim) } };
  const band = new T.Mesh(shape, new T.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: `attribute vec2 mark; varying vec2 at;
      void main() { at = mark; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float time, show, reach; uniform vec3 tint, rim; varying vec2 at;
      void main() {
        float across = abs(at.x);
        float inside = 1. - smoothstep(.6, .8, across);
        // A line down each side keeps it apart from pale sand.
        float edge = smoothstep(.6, .78, across) * (1. - smoothstep(.86, 1., across));
        // Ripples shaped like the bow wave of something going that way: each one
        // brightens to a clear front, the middle of it ahead of its ends.
        float f = fract((at.y + .95 * across) / 1.9 - time * 1.05);
        float ripple = f * f * (1. - smoothstep(.9, 1., f));
        float begun = smoothstep(0., .9, at.y), grown = 1. - smoothstep(reach - 1.4, reach, at.y);
        gl_FragColor = vec4(mix(tint, rim, edge), show * begun * grown * (inside * (.2 + .5 * ripple) + edge * .55));
      }`,
  }));
  band.frustumCulled = false;
  band.renderOrder = 1;
  band.visible = false;
  const pool = new T.Mesh(new T.CircleGeometry(1.25, 28).rotateX(-Math.PI / 2), new T.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: `varying vec2 at; void main() { at = position.xz / 1.25; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float time, show; uniform vec3 tint; varying vec2 at;
      void main() {
        float rim = length(at), glow = (1. - smoothstep(.15, 1., rim));
        gl_FragColor = vec4(tint, show * glow * (.6 + .14 * sin(time * 5.2)));
      }`,
  }));
  pool.renderOrder = 1;
  pool.visible = false;
  const shut = { open: { value: 0 }, time: uniforms.time, tint: uniforms.tint, rim: uniforms.rim };
  const bar = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new T.ShaderMaterial({
    uniforms: shut, transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: `varying vec2 at; void main() { at = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float open, time; uniform vec3 tint, rim; varying vec2 at;
      void main() {
        // Round at the hands, a firm line round it, a slow breath in the middle.
        float off = length(vec2(max(0., abs(at.x) - .72) / .28, at.y));
        float body = 1. - smoothstep(.55, .8, off), edge = smoothstep(.55, .78, off) * (1. - smoothstep(.84, 1., off));
        gl_FragColor = vec4(mix(tint, rim, edge), open * (body * (.36 + .08 * sin(time * 4.)) + edge * .7));
      }`,
  }));
  bar.renderOrder = 1;
  bar.visible = false;
  scene.add(band, pool, bar);

  let length = 0, shown = 0, wanted = false, laid = null, age = 0;
  function lay(points) {
    const count = Math.min(MOST, points.length);
    let along = 0;
    for (let i = 0; i < count; i++) {
      const p = points[i], a = points[Math.max(0, i - 1)], b = points[Math.min(count - 1, i + 1)];
      const dx = b.x - a.x, dz = b.z - a.z, size = Math.hypot(dx, dz) || 1;
      if (i) along += Math.hypot(p.x - points[i - 1].x, p.z - points[i - 1].z);
      for (const side of [-1, 1]) {
        const k = 2 * i + (side > 0 ? 1 : 0), x = p.x + side * WIDTH * dz / size, z = p.z - side * WIDTH * dx / size;
        positions.set([x, p.y, z], 3 * k);
        marks.set([side, along], 2 * k);
      }
    }
    shape.setDrawRange(0, 6 * (count - 1));
    shape.attributes.position.needsUpdate = shape.attributes.mark.needsUpdate = true;
    length = along;
  }
  return {
    // `points`: the run from the fish on, at least two of them. `door`: where it ends, if that is a way in.
    // A new run shows itself from the fish outwards; the same run, shortened as the fish goes, just stays.
    show(points, door, fresh) {
      if (!points || points.length < 2) return void (wanted = false);
      if (fresh || (!wanted && shown < .05)) age = 0;
      wanted = true;
      if (points !== laid || fresh) lay(laid = points);
      pool.visible = !!door;
      if (door) pool.position.set(door.x, (door.y ?? points.at(-1).y) + .02, door.z);
    },
    hide() { wanted = false; },
    // The bar under a captain on guard: `at` the feet, `across` the heading they face, `half` its length, `open` 0 to 1.
    stand(at, across, half, open) {
      bar.visible = !!at && open > 0;
      if (!bar.visible) return;
      bar.position.set(at.x, at.y, at.z);
      bar.rotation.y = -across;
      bar.scale.set(half * (.35 + .65 * open), 1, .42);
      shut.open.value = open;
    },
    draw(dt, time) {
      shown = Math.max(0, Math.min(1, shown + (wanted ? dt / .25 : -dt / .3)));
      band.visible = shown > 0;
      uniforms.time.value = time;
      if (!band.visible) return void (pool.visible = false);
      age += dt;
      uniforms.show.value = shown;
      // The light runs out along the way at a swim, then stays.
      uniforms.reach.value = Math.min(length + 1.5, 1.2 + 16 * age);
    },
  };
}
