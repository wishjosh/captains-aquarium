// Bake small scenery and creatures into faceted, vertex-coloured meshes.
export function meshBuilder(T) {
  const positions = [], colors = [];
  const palette = new Map();
  function triangle(a, b, c, color) {
    if (!palette.has(color)) palette.set(color, new T.Color(color).toArray());
    positions.push(...a, ...b, ...c);
    const rgb = palette.get(color);
    colors.push(...rgb, ...rgb, ...rgb);
  }
  function quad(a, b, c, d, color) {
    triangle(a, b, c, color);
    triangle(a, c, d, color);
  }
  function part(geometry, color) {
    const positions = geometry.getAttribute("position");
    const index = geometry.getIndex();
    const count = index?.count ?? positions.count;
    function at(i) {
      const vertex = index ? index.getX(i) : i;
      return [positions.getX(vertex), positions.getY(vertex), positions.getZ(vertex)];
    }
    for (let i = 0; i < count; i += 3) triangle(at(i), at(i + 1), at(i + 2), color);
    geometry.dispose();
  }
  function finish() {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    return geometry;
  }
  return { triangle, quad, part, finish };
}

// Each section is [x, centre y, half-height, half-width].
export function loft(builder, sections, sides, color) {
  const rings = sections.map(([x, y, height, width]) =>
    Array.from({ length: sides }, (_, i) => {
      const angle = (i + .5) * 2 * Math.PI / sides;
      return [x, y + height * Math.cos(angle), width * Math.sin(angle)];
    }));
  for (let i = 1; i < rings.length; i++) {
    for (let j = 0; j < sides; j++) {
      const k = (j + 1) % sides;
      builder.quad(rings[i - 1][j], rings[i - 1][k], rings[i][k], rings[i][j], color(j, i - 1));
    }
  }
  for (let j = 1; j < sides - 1; j++) {
    builder.triangle(rings[0][0], rings[0][j + 1], rings[0][j], color(j, 0));
    const last = rings.at(-1);
    builder.triangle(last[0], last[j], last[j + 1], color(j, rings.length - 2));
  }
}

// Closed fin with a slight ridge, using an ordered outline and two face centres.
// `ribs` draws pale rays from the root towards those outline points, as on the fish fins.
export function blade(builder, outline, front, back, upper, lower = upper, ribs) {
  for (let i = 0; i < outline.length; i++) {
    const next = outline[(i + 1) % outline.length];
    builder.triangle(front, outline[i], next, upper);
    builder.triangle(back, next, outline[i], lower);
  }
  if (!ribs) return;
  // Height of the flat-lying fin at (x, z), read off the fan of faces around `center`.
  const heightAt = (center, x, z) => {
    for (let i = 0; i < outline.length; i++) {
      const [a, b] = [outline[i], outline[(i + 1) % outline.length]];
      const ax = a[0] - center[0], az = a[2] - center[2], bx = b[0] - center[0], bz = b[2] - center[2];
      const px = x - center[0], pz = z - center[2], area = ax * bz - bx * az;
      const u = (px * bz - bx * pz) / area, v = (ax * pz - px * az) / area;
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6)
        return center[1] + u * (a[1] - center[1]) + v * (b[1] - center[1]);
    }
    return null;
  };
  const [first, last] = [outline[0], outline.at(-1)];
  const root = [(first[0] + last[0]) / 2, (first[2] + last[2]) / 2];
  for (const i of ribs.at) {
    const dx = outline[i][0] - root[0], dz = outline[i][2] - root[1], length = Math.hypot(dx, dz);
    const half = ribs.width / 2, nx = -dz / length * half, nz = dx / length * half;
    for (const [center, lift] of [[front, .004], [back, -.004]]) {
      let before = null;
      for (let step = 0; step <= 6; step++) {
        const t = .3 + step * .1, x = root[0] + dx * t, z = root[1] + dz * t;
        const y = [heightAt(center, x - nx, z - nz), heightAt(center, x + nx, z + nz)];
        const pair = y.includes(null) ? null
          : [[x - nx, y[0] + lift, z - nz], [x + nx, y[1] + lift, z + nz]];
        if (before && pair) builder.quad(before[0], before[1], pair[1], pair[0], ribs.color);
        before = pair;
      }
    }
  }
}
export function marker(T, parent, name, x, y, z) {
  const point = new T.Object3D();
  point.name = name;
  point.position.set(x, y, z);
  parent.add(point);
  return point;
}

export function modelMaterial(T) {
  return new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide });
}

export function bounded(value, fallback, min, max) {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

// Gives one animal its own body colour. The eyes keep their material, which draws the pupils.
export function brighten(root, change) {
  const bright = root.children[0].material.clone();
  change(bright.color);
  root.traverse(node => { if (node.isMesh && node.name !== "eyes") node.material = bright; });
}
