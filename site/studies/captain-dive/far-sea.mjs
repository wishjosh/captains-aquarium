import { T } from "./reef-world.mjs?v=kid47";
import { paint, glsl } from "./palette.mjs?v=kid47";

export const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const flat = (color, more) => new T.MeshStandardMaterial({ color, flatShading: true, roughness: .87, ...more });
export function mesh(root, geometry, material, x = 0, y = 0, z = 0) {
  const item = new T.Mesh(geometry, material);
  item.position.set(x, y, z);
  root.add(item);
  return item;
}
export function light(scene) {
  scene.add(new T.HemisphereLight(paint.daylight, paint.far.bounce, 2.05));
  const sun = new T.DirectionalLight(paint.sun, 2.0);
  sun.position.set(-8, 18, -5);
  scene.add(sun);
}
export function surface(scene, underwater, quay = false) {
  const uniforms = { time: { value: 0 }, warm: { value: 0 }, sun: { value: -.1 } };
  const water = new T.ShaderMaterial({
    uniforms, side: T.DoubleSide,
    vertexShader: `
      varying vec3 p;
      void main() {
        vec4 world = modelMatrix * vec4(position,1.);
        p = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      uniform float time, warm, sun;
      varying vec3 p;
      void main() {
        vec2 q = p.xz;
        float a = sin(q.x*.23 + q.y*.57 - time*1.8);
        float b = sin(q.x*.83 - q.y*.19 + time*1.08);
        float c = sin(q.x*.62 + q.y*.31 + a*.85 + time*.9);
        float shine = pow(max(0.,(a+b+c+3.)/6.),10.);
        float glint = pow(max(0., a*.55+b*.45),15.);
        float distanceToEye = length(cameraPosition.xz-q);
        float air = smoothstep(28.,480.,distanceToEye);
        vec3 color = mix(${glsl(paint.beds[0][1])},${glsl(paint.mist)},.5+.23*a+.21*b);
        color = mix(color,${glsl(paint.sky)},air*.60);
        float path = exp(-pow((q.x+17.)/(8.+distanceToEye*.29),2.));
        float sunset=exp(-pow((q.x + sun*q.y)/(1.05+distanceToEye*.032),2.));
        color += mix(.22,.58,path)*shine + .34*path*glint;
        color=mix(color, color*vec3(.92,.83,.75)+vec3(.045,.026,.009),warm*.8);
        color+=vec3(.98,.60,.22)*warm*sunset*(.11+shine*1.34+glint*1.31);
        ${underwater ? `color=mix(color,${glsl(paint.surface)},.3); color=mix(color,${glsl(paint.deep)},smoothstep(7.,56.,distanceToEye));`
          : `color=mix(color,${glsl(paint.sky)},smoothstep(85.,690.,distanceToEye)*.48);`}
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  });
  const plane = mesh(scene, new T.PlaneGeometry(1600, 1600), water, 0, quay ? -.08 : 0, -100);
  plane.rotation.x = -Math.PI / 2;
  return Object.assign(uniforms.time,{warm:uniforms.warm,sun:uniforms.sun});
}
export function rocks(scene, list) {
  const stone = new T.DodecahedronGeometry(1, 0);
  const group = new T.InstancedMesh(stone, flat(0xffffff), list.length);
  const pivot = new T.Object3D();
  list.forEach(([x, y, z, sx, sy, sz], i) => {
    pivot.position.set(x,y,z);
    pivot.scale.set(sx,sy,sz);
    pivot.rotation.set(i * .21, i * 1.7, i * .54);
    pivot.updateMatrix();
    group.setMatrixAt(i,pivot.matrix);
    group.setColorAt(i,new T.Color(paint.stone[i%3]));
  });
  scene.add(group);
  return group;
}
export function seaBed(scene, ship) {
  scene.background = new T.Color(ship ? paint.surface : paint.beds[2][1]);
  scene.fog = new T.FogExp2(ship ? paint.mist : paint.beds[1][1], ship ? .045 : .049);
  const sand=flat(ship ? paint.bedSand : paint.shade,{transparent:true});
  sand.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",
      "diffuseColor.a *= 1.0-smoothstep(10., 35., length(vViewPosition));\n#include <opaque_fragment>");
  };
  const bed = mesh(scene,new T.PlaneGeometry(105,95),sand,0,-6.4,-7);
  bed.rotation.x = -Math.PI / 2;
  const entries = ship
    ? [[1.1,-4.78,-7.52,1.2,1.65,1.1],[.12,-5.05,-8.2,.7,1.2,1.05],
      ...Array.from({length:44}, (_, i) => [11.7 - (i % 4) * .55, -5.7 + (i % 4) * 1.25, i * .82 - 18, 1.2, .98, 1.35])]
    : [[-5.6,-5.55,-3.5,1.1,.95,1.3],[5.8,-5.52,-1.3,1.3,1.22,1.3],[-.7,-5.6,-7,1.5,.93,1.6],
      [7.4,-4.2,-8.8,2.4,2.4,3.2],[-7.2,-3.4,-8.2,2.15,3.15,3.3]];
  for (let i=0; i<60; i++) entries.push([Math.sin(i*70.1)*11,-6.35,Math.cos(i*31.6)*14,.19+i%4*.15,.12+i%3*.15,.23+i%5*.07]);
  const obstacles = rocks(scene, entries);
  const seeds = Array.from({length:75}, (_, i) => [Math.sin(i*40.2)*14,-.4-(i%29)*.19,Math.cos(i*24)*16]).flat();
  const geo = new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(seeds,3));
  const dust = new T.Points(geo, new T.PointsMaterial({color: paint.dust, size: .034, transparent: true, opacity: .55}));
  scene.add(dust);
  return obstacles;
}
export function coast(scene) {
  scene.background = new T.Color(paint.sky);
  scene.fog = new T.Fog(paint.cloud, 65, 250);
  const ground = new T.Group();
  const colors = paint.basalt;
  for (let i = 0; i < 19; i++) {
    const peak = mesh(ground, new T.IcosahedronGeometry(1,1), flat(colors[i%3]), -117+i*14, -.25, -165 + Math.sin(i*.56)*14);
    // Tall enough to meet the horizon from the bow, so no sea shows above the land.
    const hill = 4.7 + Math.max(0, Math.sin(i*.45)) * (i < 8 ? 4.1 : 2.4);
    peak.scale.set(25 + i%3 * 4, hill, 7 + i%4 * 2);
    peak.rotation.y = i*.72;
  }
  const haze = new T.MeshBasicMaterial({color: paint.daylight, fog: false, transparent: true, opacity: .72});
  for (let i=0;i<7;i++) {
    const cloud = mesh(ground, new T.IcosahedronGeometry(1,1), haze, -154+i*54, 28+(i%3)*9, -211);
    cloud.scale.set(18+(i%4)*6, 1.8+i%3, 4);
  }
  scene.add(ground);
}
export function foam(scene, count = 3) {
  const groups = Array.from({length: count}, () => {
    const root = new T.Group();
    const rings = [1,.65].map(scale => {
      const node = mesh(root, new T.RingGeometry(.9,1,30), new T.MeshBasicMaterial({
        color: paint.foam, transparent: true, side: T.DoubleSide, depthWrite: false,
      }));
      node.rotation.x = -Math.PI/2;
      node.scale.setScalar(scale);
      return node;
    });
    const shape = new T.IcosahedronGeometry(.095,1);
    const drops = new T.InstancedMesh(shape, new T.MeshBasicMaterial({color: paint.foam}), 50);
    drops.frustumCulled = false;
    root.add(drops);
    const shadow = mesh(root, new T.CircleGeometry(1,20), new T.MeshBasicMaterial({
      color: paint.cast, transparent: true, opacity: .42, depthWrite: false, side: T.DoubleSide,
    }), 0,-.02,0);
    shadow.rotation.x = -Math.PI/2;
    shadow.scale.set(1.6,.65,1);
    shadow.position.y = .014;
    scene.add(root);
    return { root, rings, drops, shadow };
  });
  const pivot = new T.Object3D();
  return (index, x, z, t, strength, plume = false) => {
    const { root, rings, drops, shadow } = groups[index];
    root.visible = strength > .005;
    if (!root.visible) return;
    root.position.set(x,.032,z);
    shadow.visible = !plume;
    for (const [i, ring] of rings.entries()) {
      const age = (t * .72 + i*.39) % 1;
      ring.scale.setScalar((.63 + age * (plume ? 2.7 : 1.5)) * (.7 + strength*.5));
      ring.material.opacity = (1-age)*.82;
    }
    for (let i=0; i<50; i++) {
      const age = (t * (plume ? .47 : .82) + i*.071) % 1;
      const a = i*2.399;
      const r = age * (plume ? 2.85 : 1.55) * (1+(i%5)*.14);
      const h = Math.sin(Math.PI*age) * (plume ? 1.35 : .25) * strength;
      pivot.position.set(Math.cos(a)*r,h+.04,Math.sin(a)*r);
      // The camera is zoomed in here, so keep droplets fine rather than coin-sized.
      pivot.scale.setScalar((1.1-age)*(.7+i%4*.45)*strength*(plume ? .30 : .55));
      pivot.updateMatrix();
      drops.setMatrixAt(i,pivot.matrix);
    }
    drops.instanceMatrix.needsUpdate = true;
  };
}
