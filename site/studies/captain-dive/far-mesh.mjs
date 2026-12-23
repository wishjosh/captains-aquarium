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
export function blade(builder, outline, front, back, upper, lower = upper) {
  for (let i = 0; i < outline.length; i++) {
    const next = outline[(i + 1) % outline.length];
    builder.triangle(front, outline[i], next, upper);
    builder.triangle(back, next, outline[i], lower);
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
