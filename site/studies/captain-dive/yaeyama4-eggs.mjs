// Each peach-pink grain represents a buoyant bundle. The current gathers the grains at the surface.
// 'rise' is a seekable 0..1 sequence, independent of frame rate. Only the current and sway use dt.
import { T } from "./yaeyama-view.mjs?v=kid76";
import { CORALS, seed } from "./yaeyama-sea.mjs?v=kid76";
import { paint } from "./palette.mjs?v=kid76";

// Each blunt twig in branchingCoral ends in a fan of four triangles sharing their centre.
// Read the mesh once, so the beads follow the real planted branches and their varying heights.
function branchTips(branches, centre, radius, thickets) {
  const list = [], tips = [], { position:p, normal } = branches.geometry.attributes;
  const v = new T.Vector3(), other = new T.Vector3(), m = new T.Matrix4();
  for (let i = 2; i+9 < p.count; i += 3) {
    v.fromBufferAttribute(p,i);
    if (normal.getY(i) > .5 && [3,6,9].every(k => other.fromBufferAttribute(p,i+k).equals(v))) {
      tips.push(v.clone()); i += 9;
    }
  }
  const health = branches.geometry.attributes.health;
  // Same order as the instanced branching coral in yaeyama-view. An explicit list is exhaustive:
  // [] leaves every thicket quiet, [0,2] lets only those two thickets spawn.
  const planted = CORALS.filter(c => c.kind === 0);
  for (let i = 0; i < branches.count; i++) {
    const thicket = planted[i]?.thicket;
    if (thickets && !thickets.has(thicket)) continue;
    branches.getMatrixAt(i,m);
    const d = Math.hypot(m.elements[12]-centre.x, m.elements[14]-centre.z);
    // Leave some bushes quiet. Crumbled or badly bleached coral is not used as a source.
    if (d > radius || health?.getY(i) > 0 || health?.getX(i) >= .6 || (!thickets && d > 1 && seed(i+21) < .32)) continue;
    for (const tip of tips) list.push(Object.assign(tip.clone().applyMatrix4(m), {thicket}));
  }
  return list;
}

// Local coordinates for a free-standing preview. Pass tips or branches to fit a planted bed.
function sampleBed() {
  return Array.from({length:240},(_,i) => {
    const a = i*2.4, r = Math.sqrt((i%40)/40), bush = Math.floor(i/40);
    return new T.Vector3(2*(bush%3-1)+Math.cos(a)*r*.91, .68-.31*r*r+.15*seed(i), Math.floor(bush/3)*1.8-.9+Math.sin(a)*r*.83);
  });
}

const vertexShader = `
  attribute vec3 start;
  attribute vec4 grain;
  attribute vec2 tide;
  uniform float rise, time, level, drift;
  uniform vec2 centre;
  uniform vec4 swimmers;
  uniform bool touring;
  varying vec2 bead;
  varying float blush;
  void main() {
    float phase=grain.x, loose=rise-grain.y;
    float u=clamp(loose/grain.z,0.,1.), letGo=smoothstep(0.,.085,u);
    float lift=u*u*(2.-u), wash=smoothstep(.53,1.,u);
    float gather=smoothstep(grain.z-.04,grain.z+.123,loose);
    vec3 p=start;
    float swell=sin(phase+time*1.6);
    p.y=mix(start.y,level,lift);
    p.xz+=letGo*(.16*vec2(sin(phase+time*.86),cos(phase*.8+time*.71)) + vec2(.49,.07)*u);
    float x=tide.x+drift+.1*sin(.78*time+phase);
    float curve=.59*sin(x*.98+time*.24)+.18*sin(2.16*x-.3*time);
    float width=.74+.26*cos(2.*x+.3*time);
    vec2 lane=centre+vec2(x,curve+tide.y*width+.046*sin(phase+time));
    p.xz=mix(p.xz,lane,gather);
    p.y+=.018*swell*wash;
    vec4 at=modelViewMatrix*vec4(p,1.);
    float size=grain.w*(.82+.18*letGo)*(1.-.33*gather);
    // The same room as in the flowing band, only on a return visit, never during the story.
    if(touring) {
      vec2 scale=vec2(1.,.68);
      float d=min(length((at.xy-swimmers.xy)*scale),length((at.xy-swimmers.zw)*scale));
      size*=smoothstep(.5,1.26,d);
    }
    at.xy+=position.xy*size;
    gl_Position=projectionMatrix*at;
    bead=position.xy;
    blush=.5+.5*sin(phase);
  }
`;
const fragmentShader = `
  varying vec2 bead;
  varying float blush;
  uniform vec3 rose, pale, pearl;
  uniform float seen;
  void main(){
    float r=length(bead);
    if(r>1.) discard;
    vec3 shell=mix(rose,pale,blush*.56+bead.y*.19);
    float shine=1.-smoothstep(.02,.59,length(bead-vec2(-.26,.35)));
    gl_FragColor=vec4(mix(shell,pearl,shine*.72),seen*(1.-smoothstep(.71,1.,r)));
    #include <colorspace_fragment>
  }
`;

// branches: view.scene.getObjectByName("coral-branching"). centre is the first bush and the midpoint
// of the floating band. Coordinates are local to the returned mesh. drift is its distance along +X.
export function createEggs({ count = 6600, branches, centre = {x:0,z:0}, thickets, radius, tips, level = 2.8,
  length = 9.6, width = .84, size = .07, rise = 0 } = {}) {
  const selected = thickets == null ? null : new Set(thickets);
  const reach = radius ?? (selected ? Infinity : 4.5);
  const sources = tips ?? (branches ? branchTips(branches,centre,reach,selected) : sampleBed());
  const span = Number.isFinite(reach) ? reach : sources.reduce((r,p) => Math.max(r,Math.hypot(p.x-centre.x,p.z-centre.z)),0);
  if (!sources.length) count = 0;
  const g = new T.InstancedBufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
  g.setIndex([0,1,2,0,2,3]);
  const start = [], grain = [], tide = [];
  for (let i=0; i<count; i++) {
    const j = count < sources.length ? Math.floor(i*sources.length/count) : i%sources.length;
    const {x,y,z} = sources[j], ring = Math.floor(i/sources.length);
    const phase = seed(i*8.91)*6.283, r = size*(.66+.57*seed(i*5.74)), off = Math.min(1,ring*.36)*.06;
    start.push(x+off*Math.sin(phase), y+.43*r-.45*off, z+off*Math.cos(phase));
    const away = Math.min(1,Math.hypot(x-centre.x,z-centre.z)/Math.max(.01,span));
    const release = .032+.25*away+.109*seed(j*7.3)+.13*seed(i*3.47);
    grain.push(phase,release,.246+.097*seed(i*6.7),r);
    const lane = seed(i*5.01), cross = seed(i*14.2)+seed(i*23.2)-1;
    tide.push(length*(lane-.5),width*(cross + (i%5 ? 0 : Math.sign(cross)*.48)));
  }
  // Nearby grains mostly stay together as they enter the current. Keep a few loose strands on the edges.
  const order = Array.from({length:count}, (_,i) => i);
  const across = i => start[i*3]+.23*tide[i*2];
  order.sort((a,b) => across(a)-across(b));
  order.forEach((i,k) => { tide[i*2] = length*((k+.5)/count-.5); });
  for (const [key,data,n] of [["start",start,3],["grain",grain,4],["tide",tide,2]])
    g.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(data),n));
  g.instanceCount = count;
  const uniforms = {
    swimmers:{value:new T.Vector4()}, touring:{value:false},
    centre:{value:new T.Vector2(centre.x,centre.z)}, time:{value:0}, rise:{value:0}, level:{value:level}, drift:{value:0}, seen:{value:1},
    rose:{value:new T.Color(paint.corals[1])}, pale:{value:new T.Color(paint.chalk[1])}, pearl:{value:new T.Color(paint.paper)},
  };
  const material = new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent:true, depthWrite:false });
  const mesh = new T.Mesh(g,material);
  mesh.name = "coral-spawn";
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  function update(dt, state = {}) {
    const u = typeof state === "number" ? state : state.rise;
    if (Number.isFinite(u)) uniforms.rise.value = T.MathUtils.clamp(u,0,1);
    if (Number.isFinite(state.level)) uniforms.level.value = state.level;
    if (Number.isFinite(state.drift)) uniforms.drift.value = state.drift;
    if (Number.isFinite(state.seen)) uniforms.seen.value = state.seen; // 0 while a lamp still hides them
    uniforms.touring.value = !!state.swimmers;
    if (state.swimmers) uniforms.swimmers.value.copy(state.swimmers);
    else uniforms.swimmers.value.set(0,0,0,0);
    uniforms.time.value += Math.min(dt,.1);
  }
  Object.assign(mesh.userData, { count, update, getTips: () => sources,
    inspect: () => ({ count, tips:sources.length, draws:1, triangles:count*2, rise:uniforms.rise.value }),
    dispose() { g.dispose(); material.dispose(); },
  });
  update(0,{rise});
  return mesh;
}
