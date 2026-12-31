import { toScreen } from "./reef-project.mjs?v=kid72";
import { JOIN_SECONDS } from "./reef-companions.mjs?v=kid72";
import { reefSizes, schoolSize, bubbleFishScale } from "./reef-size.mjs?v=kid72";
import { newStingray, stingraySand } from "./reef-stingray.mjs?v=kid72";
import { GURNARD_ID, CATSHARK_ID, STINGRAY_ID, LIONFISH_ID } from "./reef-species.mjs?v=kid72";
import { LION, lionfishResidents, newLionfish, lionfishReadingPose } from "./reef-lionfish.mjs?v=kid72";
import { gurnardResidents, gurnardSpread, newGurnard, sandPatch } from "./reef-gurnard.mjs?v=kid72";
import { newCatshark } from "./reef-catshark.mjs?v=kid72";
import { youngBody, youngEyeMaterial, youngEyes, youngTail } from "./reef-field-memos.mjs?v=kid72";
import { yardSand } from "./reef-grouper.mjs?v=kid72";
import { clearedUrchin } from "./reef-restore-state.mjs?v=kid72";
import { DEN, zAt, offshore, forests, corals, sargassum, pool, urchins, pale, brightRock, wall, plungeAt, cliffPitch, FOREST_EDGE } from "./reef-sea.mjs?v=kid72";
import { makeBowl } from "./reef-bowl.mjs?v=kid72";
import { BUOYS } from "./reef-buoys.mjs?v=kid72";
import { paint, glsl } from "./palette.mjs?v=kid72";
import { SEASON, shoalOf } from "./reef-season.mjs?v=kid72";
import { KidCaptain } from "./kid-captain.mjs?v=kid72";
import { rootFan } from "./kid-body.mjs?v=kid72";
import { makeKidHelmet } from "./kid-helmet.mjs?v=kid72";
import { Parrot } from "./kid-parrot.mjs?v=kid72";
import { SwimCamera } from "./kid-camera.mjs?v=kid72";
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid72";
import { Swimmer } from "../faceted-habitat/captain-swim.mjs?v=kid72";
import { loadReefModels } from "./reef-fish.mjs?v=kid72";
import { makeBoat, makeLighthouse } from "./reef-boat.mjs?v=kid72";
import { eckloniaGeometry } from "../faceted-habitat/jeju-life-geometry.mjs?v=kid72";
import {
  reef,
  beach as beachTerrain,
  DEPTH_SHIFT,
  BOAT,
  boatPlace,
  CAPTAIN,
  helmetFit,
  rocks,
  GROTTO, EAVE, seaweedRocks, jambs, offshoreRocks, shoreLimit, schoolFormation, schoolMember, stepSchoolAnchor,
  comparisonRocks,
  boatCamera,
  splashAt,
  entries,
  duelEntries,
  HOME,
  blend, smooth,
  fishPlace,
  TRACK_RADIUS,
  SECTOR_REACH,
  SECTOR_HALF_ANGLE,
  isSector,
} from "./reef-motion.mjs?v=kid72";

export { T };
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const asset = (name) =>
  new URL("../faceted-habitat/" + name, import.meta.url).href;
const seed = (i) => {
  const x = Math.sin(i * 78.233 + 19.31) * 43758.5453;
  return x - Math.floor(x);
};
const mat = (color) => new T.MeshLambertMaterial({ color, flatShading: true });
function mesh(root, geometry, material, x, y, z) {
  const m = new T.Mesh(geometry, material);
  m.position.set(x, y, z);
  root.add(m);
  return m;
}
function batch(scene, geometry, material, items) {
  const instances = new T.InstancedMesh(geometry, material, items.length),
    o = new T.Object3D();
  items.forEach(([x, y, z, sx, sy, sz, angle, color, roll=0], i) => {
    o.position.set(x, y, z);
    o.scale.set(sx, sy, sz);
    o.rotation.set(0,angle,roll);
    o.updateMatrix();
    instances.setMatrixAt(i, o.matrix);
    if (color) instances.setColorAt(i, new T.Color(color));
  });
  scene.add(instances);
  return instances;
}
function makeBeachFloor(scene, { bottom, coastMix }) {
  const rows = 78, columns = 65;
  const length = 64 * rows / 78;
  const g = new T.PlaneGeometry(56 * columns / 65, length, columns, rows);
  g.rotateX(-Math.PI / 2);
  g.translate(0, 0, 28 - length / 2);
  const p = g.attributes.position,
    colors = [],
    beach = new T.Color("#e7c183"),
    sand = new T.Color("#b9d5bd"),
    outer = new T.Color("#347d78"),
    deep = new T.Color("#7fbcb3"),
    c = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i);
    p.setY(i, bottom(x, z));
    const lane = Math.abs(x - 0.77 * Math.sin(z * 0.32));
    c.copy(sand)
      .lerp(deep, T.MathUtils.smoothstep(-z, 1, 16) * 0.9)
      .lerp(outer, T.MathUtils.smoothstep(lane, 0.8, 5.2));
    c.lerp(beach, coastMix(z));
    const grain = i;
    c.multiplyScalar(
      0.94 + 0.06 * Math.sin(z * 0.92 + x * 0.5) + seed(grain) * 0.045,
    );
    colors.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  const floorMat = new T.MeshLambertMaterial({ vertexColors: true });
  const time = { value: 0 }, cutaway = { value: false };
  floorMat.onBeforeCompile = (s) => {
    s.uniforms.waterTime = time;
    s.uniforms.cutaway = cutaway;
    s.vertexShader =
      "uniform bool cutaway; varying vec2 sandXZ;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nsandXZ=position.xz;\n" +
        "if (cutaway && position.z > 10.4) transformed.y = min(position.y, -6.6);",
      );
    s.fragmentShader =
      "uniform float waterTime;varying vec2 sandXZ;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        "#include <color_fragment>\nfloat waves=sin(sandXZ.x*2.55+sin(sandXZ.y*2.0+waterTime*.46))+sin(sandXZ.y*2.15+sin(sandXZ.x*2.55-waterTime*.28));diffuseColor.rgb*=.97+.135*smoothstep(1.46,1.91,waves)*(1.-smoothstep(9.,13.,sandXZ.y));",
      );
  };
  scene.add(new T.Mesh(g, floorMat));
  return { time, cutaway };
}
function makeCliffs(scene, rockAsset, cliffs, shelf, bottom) {
  const formations = cliffs;
  const templates = [];
  rockAsset.scene.traverse((n) => {
    if (n.isMesh && ["rocks-2", "rocks-3"].includes(n.name))
      templates.push(n.geometry);
  });
  const darks = paint.stone, chalk = paint.chalk, basalt = paint.basalt;
  for (const [i, source] of templates.entries()) {
    const g = source.clone();
    g.computeBoundingBox();
    const box = g.boundingBox,
      center = box.getCenter(v()),
      size = box.getSize(v());
    g.translate(-center.x, -box.min.y, -center.z);
    g.scale(1 / size.x, 1 / size.y, 1 / size.z);
    const items = [];
    formations.forEach((rock, index) => {
      if (rock === GROTTO || rock === EAVE || rock === DEN || jambs.includes(rock)) return;
      const [x, z, rx, rz, h] = rock;
      // Preserve the original stone type and palette along the deep channel.
      const offshore = offshoreRocks.indexOf(rock);
      const j = offshore >= 0 ? offshore + comparisonRocks.length - 2 : index;
      if (j % 2 !== i) return;
      const colors = cliffs === comparisonRocks ? darks : brightRock(x,z) ? chalk : z < zAt(80) ? basalt : darks;
      items.push([
        x,
        bottom(x, z) - 0.12,
        z,
        rx * 2,
        h,
        rz * 2,
        0,
        colors[j % 4],
      ]);
      const a = (j % 2 ? 1 : -1) * 0.72,
        xx = x + a * rx,
        zz = z + 0.64 * rz;
      items.push([
        xx,
        bottom(xx, zz) - 0.1,
        zz,
        rx * 0.88,
        h * 0.42,
        rz * 0.9,
        0.31,
        colors[(j + 1) % 4],
      ]);
    });
    patches(shelf ?? scene,shelf ? grounded(g,.02,.8) : g,shelf ? paintedRock() : mat("#ffffff"),items);
  }
}
function makeKelp(scene, cliffs, bottom) {
  // How much kelp there is, how tall it stands and how far a forest spreads are the season's.
  const tint = sea.kelp, { amount, length, reach } = SEASON.weed;
  // Kelp taller than summer's would close over the swimmer. The blades that stand between him and the eye bow down
  // as he comes by: those rooted just to the shore side of him, in a strip as wide as he is.
  const bow = length > 1 ? "float before=(1.0-smoothstep(.55,1.5,abs(away.x)))*smoothstep(-.2,.5,away.y)*(1.0-smoothstep(" +
    (2 * length).toFixed(2) + "," + (3.2 * length).toFixed(2) + ",away.y));transformed.y*=1.0-" + Math.min(.7, 1.6 * (length - 1) + .12).toFixed(2) + "*before;" : "";
  const time = { value: 0 },
    captain = { value: v() };
  for (let kind = 0; kind < 2; kind++) {
    const plant = new T.MeshLambertMaterial({
      color: "#ffffff",
      side: T.DoubleSide,
      forceSinglePass: true, // Avoid drawing every blade twice as the ledge fades.
      vertexColors: true,
    });
    plant.onBeforeCompile = (s) => {
      s.uniforms.kelpClock = time;
      s.uniforms.swimmerAt = captain;
      s.vertexShader =
        "uniform float kelpClock;uniform vec3 swimmerAt;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvec3 rootPos=instanceMatrix[3].xyz;vec2 away=rootPos.xz-swimmerAt.xz;float tip=max(position.y,0.0);transformed.x+=tip*tip*.068*sin(kelpClock*1.2+rootPos.z+rootPos.x*.4);float nearPlayer=(1.0-smoothstep(.2,1.5,length(away)))*(1.0-smoothstep(.7,2.5,abs(rootPos.y+1.0-swimmerAt.y)));transformed.xz+=normalize(away+.0001)*tip*tip*.18*nearPlayer;" + bow,
        );
    };
    const items = [];
    for (let j = 0; cliffs !== rocks && j < 81; j++) {
      const z = -18 + seed(j * 5 + kind) * 30,
        side = j % 2 ? 1 : -1;
      const x = side * (2.55 + seed(j * 5 + 2 + kind) * 5.15);
      const h = 0.53 + seed(j * 9 + 4 + kind) * 0.83;
      const onRock = cliffs.some(
        ([rx, rz, w, d]) => ((x - rx) / w) ** 2 + ((z - rz) / d) ** 2 < 0.74,
      );
      if (!onRock && bottom(x, z) < -1.8)
        items.push([
          x,
          bottom(x, z) - 0.04,
          z,
          h,
          h * (1 + seed(j + kind) * 0.34),
          h,
          seed(j * 3 + kind) * 6.28,
          tint[j % 4],
        ]);
    }
    const blade = eckloniaGeometry(kind);
    if (cliffs === rocks) {
      for (const [x, z, w, d, h] of seaweedRocks) {
        for (let i = 0; i < Math.round(5 * amount); i++) {
          const angle = i * 1.25 + kind * 0.61;
          const k = (0.42 + 0.36 * seed(i + x)) * length;
          items.push([x + w * 0.48 * Math.sin(angle), bottom(x, z) + h * 0.71 - 0.19,
            z + d * 0.5 * Math.cos(angle), k, k, k, angle, sea.weed[i % 3]]);
        }
      }
      for (const [cx,cd,w,r] of forests) {
        for (let j=0;j<w*7*amount;j++) {
          const a=j*2.4+kind, k=Math.sqrt(seed(j+cx+kind))*reach;
          const x=cx+w*k*Math.sin(a),z=zAt(cd+r*k*Math.cos(a));
          const h=(.68+seed(j+cd)*.84)*length;
          items.push([x,bottom(x,z)+.06,z,h,h*1.16,h,j,tint[j%4]]);
        }
      }
      patches(scene,blade,plant,items);
    } else batch(scene, blade, plant, items);
  }
  return { time, captain };
}
// Rocks painted darker and bluer toward the foot, so they sit in the floor, not on it. Each face keeps mostly
// one shade of its own, so the cut stays crisp. The paint is in the shape itself: nothing more to draw.
// `foot` and `clear` are the heights in the shape between which the shade fades.
function grounded(source, foot, clear) {
  const g = source.index ? source.toNonIndexed() : source.clone(), p = g.attributes.position, colors = [];
  const shade = y => .66*(1-T.MathUtils.smoothstep(y,foot,clear));
  for (let i=0;i<p.count;i+=3) {
    const face=shade((p.getY(i)+p.getY(i+1)+p.getY(i+2))/3);
    for (let j=i;j<i+3;j++) {
      const k=.7*face+.3*shade(p.getY(j));
      colors.push(1-k,1-k*.86,1-k*.68);
    }
  }
  g.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  return g;
}
// The dark line where a loose stone meets the floor: a ring that fades outward and follows the floor's own slope.
// It leans a little to the lower right, away from the light.
function makeContacts(root, bottom, stones) {
  const sides=12, groups=new Map();
  for (const [x,y,z,w,,r,turn] of stones) {
    if (Math.min(w,r)<=.3 || y-bottom(x,z)>=.2) continue;
    const key=Math.floor((x+6)/12)+":"+Math.floor((z+8)/16);
    if (!groups.has(key)) groups.set(key,{at:[],shade:[],index:[]});
    const {at,shade,index}=groups.get(key), first=at.length/3, cos=Math.cos(turn), sin=Math.sin(turn);
    for (const [reach,dark] of [[.6,.5],[.98,.42],[1.4,0]]) for (let i=0;i<sides;i++) {
      const a=i/sides*Math.PI*2, u=w*reach*Math.cos(a), t=r*reach*Math.sin(a);
      const px=x+.07*w+u*cos+t*sin, pz=z+.05*r-u*sin+t*cos;
      at.push(px,bottom(px,pz)+.05,pz); shade.push(1,1,1,dark);
    }
    for (let ring=0;ring<2;ring++) for (let i=0;i<sides;i++) {
      const a=first+ring*sides+i, b=first+ring*sides+(i+1)%sides;
      index.push(a,b,a+sides, b,b+sides,a+sides);
    }
  }
  const material = new T.MeshBasicMaterial({ color:paint.contact, vertexColors:true, transparent:true, depthWrite:false,
    side:T.DoubleSide, forceSinglePass:true, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2 });
  for (const {at,shade,index} of groups.values()) {
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(at,3));
    g.setAttribute("color",new T.Float32BufferAttribute(shade,4));
    g.setIndex(index);
    const m=new T.Mesh(g,material); m.name="contacts"; root.add(m);
  }
}
const paintedRock = () => new T.MeshLambertMaterial({ color:"#ffffff", flatShading:true, vertexColors:true });
// Split repeated geometry into small patches so a portrait camera only draws
// nearby blades and rocks. All positions come from the same bed as the swimmer.
function patches(root, geometry, material, items) {
  const groups = new Map();
  for (const p of items) {
    const key = Math.floor((p[0]+6)/12)+":"+Math.floor((p[2]+8)/16);
    if (!groups.has(key)) groups.set(key,[]);
    groups.get(key).push(p);
  }
  for (const group of groups.values()) batch(root,geometry,material,group);
}
// The sea's colours come from the one set, as the season wears them. Mix the deep swatch with scattered light for broad fields.
// Surface and floor colours combine in the deck view. Leave models alone.
const sea = SEASON.tones;
// Sunlight on the floor: thin bright lines that cross and part like a net, dimmer as the water deepens.
// The lines lie where two bent waves cancel, so they always join; one finer layer breaks up the cells.
const sunNet = `vec2 bent=bed+.42*vec2(sin(bed.y*1.13+tide*.41)+.5*sin(bed.y*2.3-tide*.3),sin(bed.x*1.27-tide*.35)+.5*sin(bed.x*2.1+tide*.27));
float broad=abs(sin(bent.x*2.05)+sin(bent.y*1.85)+.3*sin(bent.x*.7-bent.y*.9+tide*.2));
float fine=abs(sin(bent.x*3.3+bent.y*1.4+1.7)+sin(bent.y*3.1-bent.x*1.2));
float sunlit=((1.-smoothstep(.02,.34,broad))*.30+(1.-smoothstep(0.,.3,fine))*.09-.05)*mix(1.,.5,smoothstep(-20.,-75.,bed.y));
` + (SEASON.ripple === 1 ? "" : `sunlit*=${SEASON.ripple.toFixed(3)};
`);
// The net brightens the floor's own colour. Where the season names a colour for the net, its lines turn to that colour as well.
const netGlow = sea.net ? `diffuseColor.rgb=mix(diffuseColor.rgb,${glsl(sea.net)},clamp(sunlit*2.,0.,.85)*mix(.62,.14,smoothstep(-6.,-34.,bed.y)));` : "";
function makeSeaFloor(root,bottom) {
  const time = {value:0}, cutaway = {value:false};
  const material = new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  material.onBeforeCompile = s=>{
    s.uniforms.tide=time;
    s.vertexShader="varying vec2 bed;\n"+s.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\nbed=position.xz;");
    s.fragmentShader="uniform float tide;varying vec2 bed;\n"+s.fragmentShader.replace("#include <color_fragment>",
      "#include <color_fragment>\n"+sunNet+"float edge=3.25+.9*sin((bed.y+100.)*.48)+.28*sin((bed.y+100.)*1.09);float sandAmount=smoothstep(0.,3.25,edge-bed.x)*smoothstep(0.,1.7,min(bed.x+13.,min(bed.y+104.,-96.-bed.y)));float ripple=sin(bed.y*10.+sin(bed.x*1.7)+.4*sin(bed.x*4.));diffuseColor.rgb*=(1.+sunlit)*(1.+sandAmount*.095*ripple);"+netGlow);
  };
  const slate = new T.Color(sea.shade), shelf = new T.Color(sea.shelf);
  // Pale streaks in the floor seen through the water, not the rock meshes.
  const chalk = new T.Color(sea.shallows);
  const sand = new T.Color(sea.sand).lerp(shelf, .20);
  const seabedSand = new T.Color(paint.bedSand);
  const raySand = new T.Color(paint.raySand);
  for(let left=-48;left<48;left+=16) for(let near=-16;near<160;near+=16) {
    const g = new T.PlaneGeometry(16,16,20,20).rotateX(-Math.PI/2);
    g.translate(left+8,0,zAt(near+8));
    const pos=g.attributes.position, colors=[];
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i),d=offshore(z);
      pos.setY(i,bottom(x,z));
      const c=shelf.clone();
      for (const [edge,color] of [...sea.beds,...sea.bedsDeep])
        c.lerp(new T.Color(color),T.MathUtils.smoothstep(d+.8*Math.sin(x),edge-4,edge+4));
      const grain=seed(x*13+z*7);
      if (d<38 && d>0) {
        const lane=Math.abs(x+12.5*T.MathUtils.smoothstep(d,2,22));
        const shelf=1-T.MathUtils.smoothstep(d,32,38);
        c.lerp(sand,shelf*(1-T.MathUtils.smoothstep(lane,2,5)));
        c.lerp(chalk,shelf*T.MathUtils.smoothstep(d,14,19)*pale(x+.5*Math.sin(z))*(.86+.14*grain));
      }
      if(d>=35&&d<52)c.lerp(chalk,.42*Math.max(0,Math.sin(x+z)+.45*Math.cos(z*2)));
      const face = wall(x) * T.MathUtils.smoothstep(d,80,90);
      c.lerp(slate,face*.5);
      // Light along the lip, cool shadow on the drop. Fade to the right lane.
      c.lerp(shelf, face * .48 * (1-T.MathUtils.smoothstep(Math.abs(d-94),.2,1.3)));
      c.lerp(slate, face * .72 * T.MathUtils.smoothstep(d,94,96) * (1-T.MathUtils.smoothstep(d,99,101)));
      for (const [rx,rz,w,r,h] of rocks) {
        if(Math.abs(z-rz)>r+4) continue;
        const u=Math.hypot((x-rx-.24*h)/w,(z-rz+.1*h)/r);
        c.lerp(slate,.84*(1-T.MathUtils.smoothstep(u,.72,1.75)));
      }
      c.lerp(seabedSand, sandPatch(x, z) * .78);
      // The grouper's yard: pale open sand from its door out to its round, so the whole fish reads against it.
      c.lerp(seabedSand, yardSand(x, z) * .82);
      const fineSand = stingraySand(x, z);
      if (fineSand) {
        c.lerp(raySand, fineSand * .6);
        c.multiplyScalar(1 + .098 * fineSand * Math.sin(z * 2.75 + Math.sin(x * .61)));
      }
      c.multiplyScalar(.92+.09*grain+.045*Math.sin(z*1.2+x*.42));
      colors.push(c.r,c.g,c.b);
    }
    g.setAttribute("color",new T.Float32BufferAttribute(colors,3));
    g.computeVertexNormals();
    root.add(new T.Mesh(g,material));
  }
  return {time,cutaway};
}
function makeBanks(root,bottom,bareRocks) {
  const stones=[],branches=[],lights=[],{den,gravel}=paint;
  const stone=(x,d,w,h,r,color,offset=0,turn=0)=>
    stones.push([x,bottom(x,zAt(d))+offset,zAt(d),w,h,r,turn,color]);
  for (const [x,z,w,r,h] of [GROTTO,DEN,EAVE,...jambs]) {
    const d=offshore(z);
    stone(x,d,w,h*.59,r,den.wall,h*.38);
    if(w<1)continue;
    stone(x,d-r*.56,w*.55,h*.45,r*.66,den.hollow,h*.33);
    stone(x,d-.62,w*1.08,h*.25,r*.97,den.cap,h*.81,.09);
    for(const s of [-1,1])stone(x+s*w*.73,d-1,w*.32,h*.48,r*.64,den.side,h*.38,s*.28);
  }
  // Recessed mouth beneath the offshore ledge, between its two basalt jambs.
  const [cx,cz,,radius] = DEN, lip = offshore(cz) - radius;
  stone(cx,lip,1.56,1.08,.77,den.mouth,.91);
  for (const side of [-1,1]) {
    stone(cx+side*1.56,lip,.56,1.1,.65,den.jamb,.87);
    stone(cx+side*1.06,lip+.05,.8,.48,.68,den.sill,1.92,side*.22);
  }
  stone(cx,lip+.08,.67,.46,.63,den.step,2.18);
  for(let i=0;i<1120;i++) {
    const x=seed(i+1)*66-33,d=3+seed(i+911)*131;
    const bright=brightRock(x,zAt(d));
    if(d>52&&d<80&&i%6)continue;
    const r=.08+seed(i+72)**3*(bright ? .74 : d<35 ? .36 : d<80 ? .6 : 1.25);
    // A broad horizontal patch of gravel would hang out of the steep face.
    if (wall(x) > .1 && Math.abs(d-97) < 3 + 1.4*r && r > .28) continue;
    const z = zAt(d);
    if (d > 114 && d < 127 && (sandPatch(x, z) > .3 || yardSand(x, z) > .25 || gurnardResidents.some(home =>
      Math.hypot(x - home.x, z - home.z) < home.radius + reefSizes[GURNARD_ID].radius + 1.4*r))) continue;
    stone(x,d,r*1.4,r*.34,r,bright?gravel.bright[i%3]:
      d<35?gravel.near:d<52&&i%3===0?gravel.pale:gravel.far,.03,i);
  }
  for(let i=0;i<70;i++){
    const x=-21+seed(i+45)*7-3.5,d=25+seed(i+84)*6-3;
    stone(x,d,1,.36,.96,gravel.crust,.12,i);
  }
  for(const [x,d,r] of urchins)stone(x,d,.58,.16,.47,gravel.plate,0,x);
  for(let i=0;i<26;i++){
    const a=i*.225+.36;
    stone(pool[0]+3*Math.sin(a),pool[1]+2*Math.cos(a),.83,.87,.71,gravel.rim,.24,i);
  }
  stone(...pool,2.9,.12,1.72,paint.pool,.16);
  for(const [cx,cd,w,r] of forests)
    for(let i=0;i<42;i++)stone(cx+w*seed(i+cd)*2-w,cd+r*seed(i+cx)*2-r,.93,.26,.81,i%4?gravel.forest:gravel.forestPale,.03,i);
  for (const patch of [sargassum,...corals]){
    const [cx,cd,w,r]=patch,weed=patch===sargassum;
    for(let i=0;i<(weed?65:29);i++){
      const a=i*2.4,k=Math.sqrt(seed(i+cx)),x=cx+w*k*Math.sin(a),d=cd+r*k*Math.cos(a);
      const h=(.46+.92*seed(i+cd))*(weed?1.3*SEASON.weed.gulfweed:1),z=zAt(d),floor=bottom(x,z);
      // The lionfish hovers over bare ground: its red bands would be lost among the coral.
      if(!weed&&lionfishResidents.some(home=>Math.hypot(x-home.x,z-home.z)<LION.bare))continue;
      const color=weed?sea.sargassum[i%3]:paint.corals[i%4];
      if(!weed)stone(x,d,.65,.34,.6,paint.coralFoot,.06,a);
      branches.push([x,floor+h*.46,z,.095,h,.095,0,color]);
      for (const side of [-1,1]) {
        branches.push([x+side*h*.19,floor+h*.68,z,.078,h*.64,.078,side*-.66,color]);
        lights.push([x+side*h*.37,floor+h*.92,z,.12,.16,.12,0,weed?sea.sargassumTip:paint.coralTip]);
      }
    }
  }
  for(const [x,d,w,h,r,color] of bareRocks)stone(x,d,w,h,r,color,.06,x+d);
  const white=mat("#ffffff");
  patches(root,grounded(new T.DodecahedronGeometry(1),-.1,.95),paintedRock(),stones);
  makeContacts(root,bottom,stones);
  patches(root,new T.OctahedronGeometry(1),white,lights);
  patches(root,new T.CylinderGeometry(.6,1,1,5),white,branches.map(([x,y,z,w,h,r,roll,c])=>[x,y,z,w,h,r,0,c,roll]));
  const marks=[];
  for(let x=-33;x<=33;x++)marks.push([x,bottom(x,FOREST_EDGE)+.28,FOREST_EDGE,.69,.09,.14,0]);
  return batch(root,new T.BoxGeometry(),new T.MeshBasicMaterial({color:paint.edge}),marks);
}

// Young fish share three instanced meshes. The larger fish lead each group,
// so sending one fish never moves the whole shoal.
function makeSchools(shelf, animals) {
  const colors = {
    9: ["#5889a5","#f6d664"], 0: ["#948774", "#735247"], 4: ["#ffcd49", "#362a36"],
    5: ["#2685eb", "#ffda39"], 6: ["#ec816e", "#ffbb82"], 7: ["#2b485c", "#223547"],
  };
  const schools = animals.filter(f=>f.e.school).map(f => ({
    f,
    anchor: { x: 0, y: 0, z: 0, heading: 0, spread: 1, lagging: false, init: false },
    members:schoolFormation(shoalOf(f.e)).map((slot,i)=>({
      slot, paint:colors[f.s].map(c=>new T.Color(c)), rim:new T.Color(colors[f.s][0]).multiplyScalar(.86),
      // The young stay under three quarters of the adult's length, so the one to follow is clear.
      size:Math.min(schoolSize*(.61+i%3*.048)*(f.s===5 || f.s===6 ? .81 : 1), .75*reefSizes[f.s].length/.99),
    })),
  }));
  const young = schools.flatMap(({f,members})=>members.map(()=>f));
  const parts = (geometry, index) => batch(shelf, geometry, mat("#ffffff"),
    young.map(f => [0, 0, 0, 1, 1, 1, 0, colors[f.s][index]]));
  const body = parts(youngBody(T), 0);
  const tail = parts(youngTail(T), 1);
  // The grown fishes' eyes: still one mesh for the whole shoal. Sizes are for a fish of size 1.
  const eye = batch(shelf, youngEyes(T, [.108, .03, .25], [.092, .112, .08]), youngEyeMaterial(T), young.map(() => [0, 0, 0, 1, 1, 1, 0, "#ffffff"]));
  const o = new T.Object3D();
  for (const m of [body, tail, eye]) {
    m.frustumCulled = false;
    m.name = "young";
  }
  return (t, dt = 1 / 60) => {
    let count = 0;
    for (const {f,anchor,members} of schools) {
      if (f.caught || !f.node.visible) {
        anchor.init = false;
        continue;
      }
      const away = !!(f.patrol.fleeing || f.patrol.place);
      const home = away
        ? fishPlace(f.e, f.patrol.time) : f.node.position;
      stepSchoolAnchor(anchor, f.node.position, home, f.heading, dt);
      for (const {slot,size,paint,rim} of members) {
        const q = schoolMember(anchor, slot, t, anchor.spread);
        const a = t*1.55+slot.phase;
        o.rotation.y = anchor.heading + .17*Math.sin(a*3);
        o.position.copy(q);
        const part = (mesh, w, h, length) => {
          o.scale.set(size * w, size * h, size * length);
          o.updateMatrix();
          mesh.setMatrixAt(count, o.matrix);
          mesh.setColorAt(count, paint[mesh === tail ? 1 : 0]);
        };
        part(body, 0.15, 0.23, 0.44);
        o.scale.setScalar(size);
        o.updateMatrix();
        eye.setMatrixAt(count, o.matrix);
        eye.setColorAt(count, rim);
        o.translateZ(-size * 0.44);
        o.translateX(0.063 * Math.sin(t * 9 + slot.phase));
        part(tail, 0.047, 0.17, 0.22);
        count++;
      }
    }
    for (const m of [body, tail, eye]) {
      m.count = count;
      m.visible = count > 0;
      m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
    }
  };
}

// The fish only a season brings, which nobody collects: grown fish that follow one of the residents, and shoals
// crossing the water. Summer has neither, and then nothing is made here.
// `passers` makes one baked school of a kind: a single swim, every fish of the kind drawn together.
function makeSeasonFish(scene, animals, makeFish, bottom, passers) {
  const { escorts, passing } = SEASON.fish;
  const followers = animals.filter(f => escorts[f.s] && !f.away).flatMap(f => escorts[f.s].map(([behind, aside], i) => {
    const node = makeFish(f.s);
    node.scale.copy(f.baseScale);
    scene.add(node);
    return { f, node, behind, aside, phase: i * 2.1, shadow: shadow(scene) };
  }));
  // Where each followed fish has been, so that those behind swim its path and not a rigid frame.
  const trails = new Map(followers.map(({ f }) => [f, []]));
  // A shoal keeps the room of its fish: longer fish swim further apart.
  const members = passing.flatMap((shoal, n) => Array.from({ length: shoal.count }, (_, i) => ({
    shoal, behind: 3.4 * shoal.size * seed(n * 97 + i * 3 + 1) * Math.sqrt(shoal.count / 10), aside: (seed(n * 97 + i * 3 + 2) - .5) * 2.6 * shoal.size,
    up: (seed(n * 97 + i * 3 + 3) - .5) * 1.5 * shoal.size, phase: i * 2.1 + n, size: shoal.size * (.9 + .2 * seed(n * 31 + i)),
  })));
  const tide = { value: 0 };
  const kinds = passers ? [...new Set(passing.map(shoal => shoal.kind))].map(kind => {
    const mine = members.filter(m => m.shoal.kind === kind), school = passers(kind, mine.length, tide);
    for (const m of school.meshes) m.name = "passing";
    scene.add(school.group);
    return { school, mine };
  }) : [];
  const o = new T.Object3D();
  return (p, t, dt, shadowAt) => {
    for (const [f, trail] of trails) {
      const { x, y, z } = f.node.position;
      trail.push({ t, x, y, z, heading: f.heading });
      while (trail.length > 2 && trail[1].t < t - 4) trail.shift();
    }
    for (const { f, node, behind, aside, phase, shadow } of followers) {
      node.visible = shadow.visible = f.node.visible && !f.caught;
      if (!node.visible) continue;
      const trail = trails.get(f), was = trail.find(q => q.t >= t - behind) ?? trail.at(-1);
      node.position.set(was.x + aside * Math.cos(was.heading), was.y + .22 * Math.sin(t * .9 + phase), was.z - aside * Math.sin(was.heading));
      node.rotation.y = was.heading;
      node.userData.update?.(dt);
      const size = reefSizes[f.s].scale * (SEASON.fish.grown[f.s] ?? 1);
      shadowAt(shadow, node.position, .36 * size, .2 * size, was.heading);
    }
    tide.value = t;
    for (const { school, mine } of kinds) {
      // Only the shoals near the swimmer are worked out and drawn: the screen shows some ten metres either way.
      let count = 0;
      for (const { shoal, behind, aside, up, phase, size } of mine) {
        const z0 = zAt(shoal.d);
        if (Math.abs(z0 - p.z) > shoal.rz + 13) continue;
        // Each fish is a little behind the first on the same round, so the shoal bends with its path.
        const turn = Math.sign(shoal.pace), a = t * shoal.pace + shoal.phase - turn * behind / Math.max(shoal.rx, shoal.rz);
        const dx = turn * shoal.rx * Math.cos(a), dz = -turn * shoal.rz * Math.sin(a), speed = Math.hypot(dx, dz) || 1;
        const sway = aside + .12 * Math.sin(t * 1.7 + phase);
        const x = shoal.x + shoal.rx * Math.sin(a) + sway * dz / speed, z = z0 + shoal.rz * Math.cos(a) - sway * dx / speed;
        o.position.set(x, bottom(x, z) + shoal.up + up + .09 * Math.sin(t * 1.3 + phase), z);
        o.rotation.set(0, Math.atan2(dx, dz) + .06 * Math.sin(t * 1.1 + phase), .05 * Math.sin(t * .7 + phase));
        o.scale.setScalar(size);
        o.updateMatrix();
        school.setMatrixAt(count++, o.matrix);
      }
      for (const m of school.meshes) {
        m.count = count;
        m.visible = count > 0;
      }
      school.commit();
    }
  };
}

function makeUrchins(scene, bottom) {
  // Each triangle of a small icosahedron rises to a single spine.
  const faces = new T.IcosahedronGeometry(1).attributes.position;
  const points = [];
  for (let i = 0; i < faces.count; i += 3) {
    const a = v().fromBufferAttribute(faces, i), b = v().fromBufferAttribute(faces, i + 1),
      c = v().fromBufferAttribute(faces, i + 2), tip = a.clone().add(b).add(c).setLength(1.85);
    points.push(a, b, tip, b, c, tip, c, a, tip);
  }
  const spikes = new T.BufferGeometry().setFromPoints(points);
  spikes.computeVertexNormals();
  const items = [];
  for(const [x,d,r] of urchins)
    items.push([x,bottom(x,zAt(d))+.16+r*.55,zAt(d),r,r,r,d,paint.urchin]);
  const removable = items.filter(([x,,z]) => clearedUrchin(x,z));
  const permanent = items.filter(([x,,z]) => !clearedUrchin(x,z));
  if (permanent.length) batch(scene, spikes, mat("#ffffff"), permanent);
  const whiteRock = batch(scene, spikes, mat("#ffffff"), removable);
  whiteRock.name = "white-rock-urchins";
  return whiteRock;
}
export function makeBuoy(scene, home, bottom) {
  const buoy = new T.Group();
  scene.add(buoy);
  buoy.position.set(home.x, 0, home.z);
  const { buoy: tone } = paint, orange = mat(tone.float),
    cream = mat(tone.band),
    dark = mat(tone.sinker);
  const float = new T.Group();
  buoy.add(float);
  // Roll around the float's center, always directly above the sinker.
  mesh(float, new T.SphereGeometry(0.42, 12, 8), orange, 0, 0, 0).scale.y =
    0.9;
  mesh(
    float,
    new T.CylinderGeometry(0.408, 0.408, 0.13, 12),
    cream,
    0,
    0.02,
    0,
  );
  mesh(float, new T.CylinderGeometry(0.025, 0.025, 0.86, 6), cream, 0, 0.68, 0);
  const flag = mesh(
    float,
    new T.PlaneGeometry(0.5, 0.27),
    new T.MeshBasicMaterial({ color: tone.flag, side: T.DoubleSide }),
    0.23,
    0.94,
    0,
  );
  flag.rotation.y = -0.25;
  const low = bottom(home.x, home.z);
  if (home !== HOME) {
    // Orange and cream beads mark the rope at swimming depth.
    batch(buoy, new T.SphereGeometry(1, 10, 6), mat("#ffffff"), [
      [0, low + 1.8, 0, 0.29, 0.29, 0.29, 0, tone.float],
      [0, low + 2.35, 0, 0.14, 0.14, 0.14, 0, tone.band],
      [0, low + 2.8, 0, 0.17, 0.17, 0.17, 0, tone.float],
    ]);
  }
  mesh(
    buoy,
    new T.CylinderGeometry(0.028, 0.033, -low, 7),
    mat(tone.line),
    0,
    low / 2,
    0,
  );
  mesh(
    buoy,
    new T.DodecahedronGeometry(0.43),
    dark,
    0,
    low + 0.15,
    0,
  ).scale.set(1, 0.48, 0.8);
  const zone = mesh(
    buoy,
    new T.TorusGeometry(1.02, 0.036, 5, 54),
    new T.MeshBasicMaterial({
      color: tone.ring,
      transparent: true,
      opacity: 0.76,
    }),
    0,
    low + 0.16,
    0,
  );
  zone.rotation.x = -Math.PI / 2;
  function update(t) {
    float.position.y = Math.sin(t * 1.7) * 0.075 - 0.05;
    float.rotation.z = Math.sin(t * 0.96) * 0.06;
    zone.scale.setScalar(1 + Math.sin(t * 2) * 0.035);
  }
  return { home, root: buoy, float, update };
}
function shadow(scene) {
  const m = mesh(
    scene,
    new T.CircleGeometry(1, 20),
    new T.MeshBasicMaterial({
      color: paint.cast,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    }),
    0,
    0,
    0,
  );
  m.matrixAutoUpdate = false; // laid by `layShadow`
  return m;
}
export const SHADOW_GAP = 0.048;
// A shadow lies on the slope of the bed under it, its long way along `heading` (0 toward +z, a quarter turn toward +x).
// The slopes are taken over the shadow's own reach, and it is lifted until no part of it is under the bed.
export function layShadow(s, bottom, { x, z }, length, width, heading) {
  const sin = Math.sin(heading), cos = Math.cos(heading), y = bottom(x, z);
  const fore = bottom(x + sin * length, z + cos * length), aft = bottom(x - sin * length, z - cos * length);
  const left = bottom(x - cos * width, z + sin * width), right = bottom(x + cos * width, z - sin * width);
  const rise = (fore - aft) / 2, tilt = (left - right) / 2;
  s.matrix.set(
    -cos * width, sin * length, 0, x,
    tilt, rise, 1, Math.max(y, (fore + aft) / 2, (left + right) / 2) + SHADOW_GAP,
    sin * width, cos * length, 0, z,
    0, 0, 0, 1,
  );
  s.matrixWorldNeedsUpdate = true;
}
export function shoreStones(bottom) {
  const stones = [];
  const palette = paint.shore;
  for (let i = 0; i < 78; i++) {
    const x = i % 26 - 12.5 + 0.44 * seed(i);
    const z = 21.36 + Math.floor(i / 26) * 1.38 + seed(i + 17) * 0.8;
    const size = 0.5 + seed(i + 21) * 0.72;
    stones.push([x, bottom(x, z) - 0.14, z, size * 1.48, size * 0.8, size, i, palette[i % 4]]);
  }
  return stones;
}
function basalt(scene, bottom) {
  batch(scene, new T.DodecahedronGeometry(1), mat("#ffffff"), shoreStones(bottom));
  const beacon = new T.Group();
  scene.add(beacon);
  beacon.position.z = 9;
  makeLighthouse(beacon);
}
function beachProps(scene, bottom) {
  const pebbles = [];
  for (let i = 0; i < 37; i++) {
    const x = (seed(i + 21) - 0.5) * 18,
      z = 12.4 + seed(i + 84) * 5;
    const size = 0.1 + seed(i + 43) * 0.23;
    pebbles.push([
      x,
      bottom(x, z) + 0.07,
      z,
      size * 1.5,
      size * 0.8,
      size,
      i,
      "#655d59",
    ]);
  }
  batch(scene, new T.DodecahedronGeometry(1), mat("#ffffff"), pebbles);
  const post = mat("#98663f"),
    cap = mat("#fff0c9");
  for (const x of [-2.1, 2.2]) {
    const z = 13.4,
      y = bottom(x, z);
    mesh(
      scene,
      new T.CylinderGeometry(0.092, 0.11, 0.82, 8),
      post,
      x,
      y + 0.39,
      z,
    );
    mesh(
      scene,
      new T.CylinderGeometry(0.098, 0.098, 0.11, 8),
      cap,
      x,
      y + 0.68,
      z,
    );
  }
  const ring = mesh(
    scene,
    new T.TorusGeometry(0.28, 0.07, 8, 24),
    mat("#f07b47"),
    -2.1,
    bottom(-2.1, 13.4) + 0.4,
    13.46,
  );
  ring.rotation.y = 0.15;
}
function shoreline(scene, bottom, duelStudy) {
  const water = mesh(
    scene,
    new T.PlaneGeometry(120, 208),
    new T.MeshBasicMaterial({
      color: sea.surface,
      transparent: true,
      depthWrite: false,
      opacity: 0.36,
    }),
    0,
    0.012,
    -47,
  );
  water.rotation.x = -Math.PI / 2;
  if (duelStudy) {
    water.material.side = T.DoubleSide;
    water.material.forceSinglePass = true;
  }
  water.renderOrder = 1;
  const surfaceTime = { value: 0 };
  const bowlSection = { value: new T.Vector3() };
  water.material.onBeforeCompile = (shader) => {
    shader.uniforms.surfaceTime = surfaceTime;
    shader.uniforms.bowlSection = bowlSection;
    shader.vertexShader =
      "varying vec2 waveXY, waterXZ;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nwaveXY = position.xy + vec2(0.,20.); waterXZ = (modelMatrix * vec4(position,1.)).xz;",
      );
    shader.fragmentShader =
      "varying vec2 waveXY, waterXZ; uniform float surfaceTime; uniform vec3 bowlSection;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
       // Clearer water inside the membrane, especially looking up from below.
       if (distance(waterXZ, bowlSection.xy) < bowlSection.z) diffuseColor.a *= .32;
       float crest = sin(waveXY.y*5.2 + sin(waveXY.x*1.1 + surfaceTime*.5) + surfaceTime*1.2);
       float rippleMask = sin(waveXY.x*2.1 + waveXY.y*.7) + sin(waveXY.y*1.3 - surfaceTime*.4);
       float glint = smoothstep(.94,.995,crest)*smoothstep(.6,1.5,rippleMask);
       if (!gl_FrontFacing) diffuseColor.rgb = vec3(.33,.77,1.);
       diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.), glint*.85);`,
      );
  };
  const foam = new T.Group();
  scene.add(foam);
  const foamMat = new T.MeshBasicMaterial({
    color: sea.foam,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
  });
  const froth = [];
  for (let i = 0; i < 27; i++) {
    const x = (i - 13) * 0.87;
    const z = (duelStudy ? 21.06 : 11.85) + Math.sin(x * 0.7) * 0.13;
    froth.push([x, 0.045, z, 0.48 + seed(i) * 0.3, 1, 0.055 + seed(i + 1) * (duelStudy ? 0.23 : 0.035), 0]);
  }
  batch(foam, new T.CircleGeometry(1, 12).rotateX(-Math.PI / 2), foamMat, froth).renderOrder = 2;
  const coast = new T.Group();
  scene.add(coast);
  if (duelStudy) basalt(coast, bottom);
  else beachProps(coast, bottom);
  const wakes = [0, 1].map(() => {
    const wake = mesh(
      scene,
      new T.RingGeometry(0.93, 1, 24),
      new T.MeshBasicMaterial({
        color: sea.foam,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
      0,
      0.048,
      0,
    );
    wake.rotation.x = -Math.PI / 2;
    wake.renderOrder = 2;
    return wake;
  });
  return { water, foam, wakes, surfaceTime, coast, bowlSection };
}
export function makeSector(parent, reach = SECTOR_REACH, halfAngle = SECTOR_HALF_ANGLE) {
  const fan = new T.Group();
  parent.add(fan);
  const arc = [];
  for (let i = 0; i <= 48; i++) {
    const angle = halfAngle * ((2 * i) / 48 - 1);
    arc.push(
      v(reach * Math.sin(angle), 0, -reach * Math.cos(angle)),
    );
  }
  const points = [v(), ...arc];
  const surface = new T.BufferGeometry().setFromPoints(points);
  const indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  surface.setIndex(indices);
  mesh(
    fan,
    surface,
    new T.MeshBasicMaterial({
      color: sea.signal,
      transparent: true,
      opacity: 0.24,
      side: T.DoubleSide,
      depthWrite: false,
    }),
    0,
    0,
    0,
  );
  const edge = new T.LineLoop(
    new T.BufferGeometry().setAttribute("position", surface.attributes.position),
    new T.LineBasicMaterial({
      color: sea.fanRim,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
    }),
  );
  edge.renderOrder = 2;
  fan.add(edge);
  // The outline and surface share vertices, with different draw indices.
  function reshape(length, angle) {
    if (length === reach && angle === halfAngle) return;
    reach = length;
    halfAngle = angle;
    const positions = surface.attributes.position;
    for (let i = 0; i <= 48; i++) {
      const a = angle * (2 * i / 48 - 1);
      positions.setXYZ(i + 1, length * Math.sin(a), 0, -length * Math.cos(a));
    }
    positions.needsUpdate = true;
    surface.boundingSphere = edge.geometry.boundingSphere = null;
  }
  return { fan, reshape };
}
// Release from the rim over 90 ms, then leave the trail behind in world space.
function makeEdgeBubbles(scene, bead) {
  const burst = new T.Group();
  burst.name = "Boundary bubbles";
  burst.visible = false;
  scene.add(burst);
  const angles = [-1.25, .29, 1.17, -.55, 1.55, -.16, -.96, .76];
  for (let i = 0; i < angles.length; i++) burst.add(bead.clone());
  let start;
  return (effect, head, eye, radius) => {
    burst.visible = !!effect;
    if (!effect) return;
    if (start !== effect.start || effect.age < .09) {
      start = effect.start;
      burst.position.copy(head);
      burst.quaternion.copy(eye.quaternion);
    }
    const { age, count } = effect;
    burst.children.forEach((drop, i) => {
      const t = (age - (i % 3) * .023) / (.87 + (i * 3 % 5) * .065);
      drop.visible = i < count && t > 0 && t < 1;
      if (!drop.visible) return;
      const a = angles[i], drift = Math.sin(t * 8 + i) * t * .28;
      drop.position.set(Math.sin(a) * (1 + 1.55 * t) + drift,
        Math.cos(a) * .76 + t * (2.6 + (i % 3) * 1.22), .32).multiplyScalar(radius);
      const size = .14 + (i * 3 % 4) * .036;
      drop.scale.setScalar(radius * size * Math.min(1, t * 10, (1 - t) * 3.5));
    });
  };
}
export function makeBreath(scene) {
  const kidHelmet = CAPTAIN.model === "kid";
  const hands = [v(), v()];
  const film = new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { handL: { value: hands[0] }, handR: { value: hands[1] } },
    vertexShader: `
      varying vec3 n, eye, viewPoint;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.);
        viewPoint = p.xyz;
        eye = isOrthographic ? vec3(0.,0.,1.) : -p.xyz;
        n = normalMatrix * normal;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      varying vec3 n, eye, viewPoint;
      #ifdef KID_HELMET
        uniform vec3 handL, handR;
        uniform float rimPulse;
        float handDistance(vec3 hand) {
          vec2 atHand = viewPoint.xy * (isOrthographic ? 1. : hand.z / viewPoint.z);
          return distance(atHand, hand.xy);
        }
      #endif
      void main() {
        vec3 N = normalize(n);
        float edge = 1. - clamp(dot(N, normalize(eye)), 0., 1.);
        float rim = pow(edge, 2.1);
        float band = sin(8. * N.x - 5. * N.y + edge * 6.);
        vec3 film = mix(vec3(.18,.75,1.), vec3(1.,.72,.92), .45 + .4 * band);
        vec2 arc = vec2(.87 * N.x + .5 * N.y, .5 * N.x - .87 * N.y);
        float glint = 1. - smoothstep(.68, 1., length((arc - vec2(-.1,-.75)) * vec2(4.4,15.)));
        glint += 1. - smoothstep(.6, 1., length((arc - vec2(.22,-.73)) * vec2(18.,21.)));
        float sheen = pow(max(N.y,0.), 4.) * .3;
        float alpha = min(.95, .04 + rim * .95 + sheen + glint * .82 + edge * .15);
        #ifdef KID_HELMET
          // Fade only the film over the palms. Opaque hat depth is respected.
          float hand = min(handDistance(handL), handDistance(handR));
          alpha = min(.84, .024 + rim * .83 + sheen * .68 + glint * .78 + edge * .09)
            * mix(.08, 1., smoothstep(.20, .32, hand));
        #endif
        // Reflect white sky light at the rim against the bright shallows.
        float reflection = min(1., glint + rim * 1.45 + sheen + edge * .4);
        vec3 tint = mix(film, vec3(1.), reflection);
        #ifdef KID_HELMET
          float light = rimPulse * smoothstep(.18, .57, edge);
          tint = mix(tint, vec3(1., .64448, .04971), sqrt(light)); // #ffd23f in linear RGB
          alpha = max(alpha, light);
        #endif
        gl_FragColor = vec4(tint, alpha);
        #include <colorspace_fragment>
      }`,
  });
  const helmetFilm = kidHelmet ? film.clone() : film;
  if (kidHelmet) {
    helmetFilm.defines = { KID_HELMET: 1 };
    helmetFilm.uniforms = { ...film.uniforms, rimPulse: { value: 0 } };
  }
  const collar = kidHelmet ? makeKidHelmet(helmetFilm) : null;
  const breath = collar?.mesh ?? new T.Mesh(new T.SphereGeometry(1, 40, 28), helmetFilm);
  breath.renderOrder = kidHelmet ? 2 : 3;
  const bead = new T.Mesh(new T.SphereGeometry(1, 12, 9), film);
  bead.renderOrder = 3;
  scene.add(breath, bead);
  const bubbles = kidHelmet ? makeEdgeBubbles(scene, bead) : null;
  const head = v(), crown = v();
  return {
    breath, film,
    update(captain, p, eye, t, size, shake, seal, pressure) {
      captain.bones[CAPTAIN.head].getWorldPosition(head);
      if (kidHelmet) {
        captain.equipment.center.getWorldPosition(head);
        crown.copy(head);
        captain.equipment.hands.forEach((point, i) =>
          point.getWorldPosition(hands[i]).applyMatrix4(eye.matrixWorldInverse));
      } else captain.equipment[CAPTAIN.crown].getWorldPosition(crown);
      const fit = helmetFit(head.toArray(), crown.toArray(), size * (kidHelmet ? 1 : p.air));
      const wave = p.y < 0 ? 0.016 * Math.sin(3.6 * t) : 0;
      if (collar) {
        helmetFilm.uniforms.rimPulse.value = pressure?.flash ?? 0;
        collar.update(captain.bones, head, fit.radius * (1 + wave), seal, pressure?.squeeze, eye);
        bubbles(pressure, head, eye, fit.radius);
      } else {
        breath.visible = fit.radius > 0.001;
        breath.position.fromArray(fit.center);
        breath.position.x += shake * fit.radius * 0.2;
        breath.quaternion.copy(eye.quaternion);
        const stretch = wave + (p.y < 0 ? 0.14 * shake : 0);
        breath.scale.set(1 + stretch, 1 - stretch, 1).multiplyScalar(fit.radius);
      }
      const age = t % 3.6;
      bead.visible = !pressure && age < 1.1 && p.y < -2.4 && breath.visible;
      if (bead.visible) {
        bead.position.copy((captain.kid || captain.stick) ? breath.position : head).addScaledVector(eye.up, fit.radius * 0.76 + age * 1.53);
        bead.position.x += fit.radius * 0.4 + 0.11 * Math.sin(age * 5);
        bead.scale.setScalar(((captain.kid || captain.stick) ? 0.16 * fit.radius : 0.106) * Math.sin(Math.PI * age / 1.1));
      }
    },
  };
}
export async function createWorld(canvas, singleChromis = false, duelStudy = false, bareRocks = []) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: false,
    powerPreference: "low-power",
  });
  renderer.localClippingEnabled = true;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.35));
  renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene();
  scene.background = new T.Color(sea.sky);
  scene.fog = new T.Fog(sea.mist, 14, 39);
  const camera = new T.OrthographicCamera(-5, 5, 9, -9, -12, 85),
    center = v(),
    projected = v(),
    view = v(),
    // Down the cliff the view follows from behind, where things ahead look smaller.
    chase = new T.PerspectiveCamera(),
    aimRay = new T.Raycaster();
  scene.add(new T.HemisphereLight(sea.daylight, sea.bounce, SEASON.sky.power));
  const light = new T.DirectionalLight(sea.sun, SEASON.sun.power);
  light.position.set(...SEASON.sun.from);
  scene.add(light);
  const roster = singleChromis ? entries.slice(0, 1) : duelStudy ? duelEntries : entries;
  const loader = new GLTFLoader();
  const kid = CAPTAIN.model === "kid";
  const [captainAsset, stones, makeFish, parrotAsset] = await Promise.all([
    loader.loadAsync(asset("runtime/assets/pirate/" + (kid ? "kid-captain-rigged.glb?v=kid72" : CAPTAIN.model + ".gltf"))),
    loader.loadAsync(asset("assets/rock-modules.glb")),
    loadReefModels(roster.map((e) => e.s), { sea: true }),
    kid ? loader.loadAsync(asset("runtime/assets/pirate/parrot-ernest.glb")) : null,
  ]);
  // The shoals a season sends by are the seasonal fish on the snapper's rig, each kind as its lighter school fish:
  // at the size they pass on a phone it looks the same. A sea with no such shoal loads none of it.
  const winter = SEASON.id === "winter";
  const passers = (SEASON.fish.passing.length || winter) ? await Promise.all([
    loader.loadAsync(asset("assets/RedSnapper-source.glb")),
    import("../faceted-habitat/seasonal-fish-models.mjs?v=kid72"),
    winter ? import("../faceted-habitat/coastal-fish-school.mjs?v=kid72") : null,
  ]).then(([snapper, models, coastal]) => (kind, count, time) => kind === "amberjack"
    ? coastal.createCoastalSchool(snapper, { kind, count, time })
    : models.createSeasonalSchool(snapper, { kind, count, time, length: 1, light: true })) : null;
  const cliffs = duelStudy ? rocks : comparisonRocks;
  const shelf = duelStudy ? new T.Group() : null;
  if (shelf) scene.add(shelf);
  const terrain = duelStudy ? reef : beachTerrain;
  const { bottom, waterPose } = terrain;
  const seabed = shelf ? makeSeaFloor(shelf,bottom) : makeBeachFloor(scene,terrain);
  makeCliffs(scene, stones, cliffs, shelf, bottom);
  const restoreUrchins = shelf && makeUrchins(shelf, bottom);
  const boundary = shelf && makeBanks(shelf, bottom, bareRocks);
  const shore = shoreline(scene, bottom, duelStudy);
  const radar = new T.Group();
  scene.add(radar);
  const ring = mesh(
    radar,
    new T.RingGeometry(TRACK_RADIUS - 0.038, TRACK_RADIUS, 64),
    new T.MeshBasicMaterial({
      color: paint.reach,
      transparent: true,
      opacity: 0.9,
      side: T.DoubleSide,
      depthWrite: false,
    }),
    0,
    0,
    0,
  );
  ring.rotation.x = -Math.PI / 2;
  const sector = makeSector(radar);
  const fanRoot = kid && rootFan(sector);
  sector.fan.visible = false;
  radar.visible = false;
  const kelp = makeKelp(shelf ?? scene, cliffs, bottom),
    buoys = (duelStudy ? BUOYS : [HOME]).map(home => makeBuoy(scene, home, bottom));
  const drawBoat = duelStudy ? makeBoat(scene, buoys) : null;
  const pebbles = [];
  for (let i = 0; !shelf && i < 130; i++) {
    const x = seed(i * 3) * 16 - 8,
      z = seed(i * 3 + 1) * 30 - 19,
      k = 0.045 + 0.12 * seed(i * 3 + 2);
    pebbles.push([
      x,
      bottom(x, z) + k * 0.18,
      z,
      k * 1.5,
      k * 0.45,
      k,
      i,
      ["#909b84", "#bac2a3", "#68928a"][i % 3],
    ]);
  }
  if (!shelf) batch(scene,new T.DodecahedronGeometry(1,0),mat("#ffffff"),pebbles);
  const particles = new Float32Array(96 * 3);
  for (let i = 0; i < 96; i++) {
    particles[i * 3] = seed(i * 3) * 18 - 9;
    particles[i * 3 + 1] = -seed(i * 3 + 1) * 5.6 - (duelStudy ? DEPTH_SHIFT : 0);
    particles[i * 3 + 2] = seed(i * 3 + 2) * 33 - 21;
  }
  const dustGeo = new T.BufferGeometry();
  dustGeo.setAttribute("position", new T.BufferAttribute(particles, 3));
  const dust = new T.Points(
    dustGeo,
    new T.PointsMaterial({
      color: paint.dust,
      size: 0.04,
      transparent: true,
      opacity: 0.57,
      depthWrite: false,
    }),
  );
  scene.add(dust);
  const captain = kid
    ? new KidCaptain(captainAsset, scene)
    : new Swimmer(captainAsset, scene, bottom),
    captainShadow = shadow(scene);
  captain.root.scale.setScalar(CAPTAIN.scale);
  const parrot = kid ? new Parrot(scene, buoys, parrotAsset) : null;
  const walkPose = kid ? [] : captain.base.map(([bone]) => ({
    bone,
    position: v(),
    rotation: new T.Quaternion(),
  }));
  const seaTint = new T.Color(sea.mist),
    deepTint = new T.Color(sea.deep).lerp(new T.Color(sea.sky),.10),
    abyssTint = new T.Color(sea.abyss),
    skyTint = new T.Color(sea.sky);
  function raySandCover(node) {
    const disc = node.getObjectByName("disc").geometry;
    const rim = disc.userData.rim;
    const position = disc.attributes.restPos, width = reefSizes[STINGRAY_ID].width * 2;
    const vertices = [], triangles = [];
    for (const side of [0, 1]) {
      for (const [start, end] of side ? [[5, 10], [12, 14]] : [[3, 7], [9, 12]]) {
        const startIndex = vertices.length / 3;
        for (let i = start; i <= end; i++) {
          const x = position.getX(rim[i][side]) * width, z = position.getZ(rim[i][side]) * width;
          const shape = Math.sin(Math.PI * (i - start) / (end - start));
          vertices.push(x - Math.sign(x) * .046 * shape, .027 * shape + .003, z,
            x + Math.sign(x) * .09, .002, z);
          const a = startIndex + (i - start) * 2;
          if (i > start) triangles.push(a - 2, a - 1, a, a - 1, a + 1, a);
        }
      }
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(triangles);
    geometry.computeVertexNormals();
    const cover = new T.Mesh(geometry, new T.MeshStandardMaterial({
      color: paint.bedSandCover, flatShading: true, side: T.DoubleSide, roughness: 1,
    }));
    cover.visible = false;
    scene.add(cover);
    return cover;
  }
  const animals = roster.map(
    (e, i) => {
      const node = makeFish(e.s);
      if (SEASON.fish.grown[e.s]) node.scale.multiplyScalar(SEASON.fish.grown[e.s]);
      const gurnard = e.s === GURNARD_ID ? newGurnard(e, node.userData.footY) : null;
      const catshark = e.s === CATSHARK_ID ? newCatshark(e, node.userData.bellyY) : null;
      const stingray = e.s === STINGRAY_ID ? newStingray(e, node.userData.bellyY) : null;
      const sandCover = stingray ? raySandCover(node) : null;
      const lionfish = e.s === LIONFISH_ID ? newLionfish(e) : null;
      const p = gurnard?.position ?? catshark?.position ?? stingray?.position ?? lionfish?.position ?? fishPlace(e, 0, terrain);
      node.position.set(p.x, p.y, p.z);
      scene.add(node);
      return {
        e,
        gurnard,
        catshark,
        stingray,
        sandCover,
        lionfish,
        s: e.s,
        i,
        node,
        baseScale: node.scale.clone(),
        shadow: shadow(scene),
        caught: false,
        // Not in this sea this season: it keeps its place in the list and is never drawn or met.
        away: SEASON.fish.away.includes(e.s),
        delivery: null,
        heading: 0,
      };
    },
  );
  // Photograph one resident when the notebook changes. Borrow the existing
  // model between frames, preserving its pose and the shared drawing buffer.
  function portrait(id, canvas2d) {
    const fish = animals.find(a => a.s === id);
    if (!fish) return;
    const node = fish.node, position = node.position.clone(), rotation = node.rotation.clone();
    const scale = node.scale.clone(), visible = node.visible;
    const photo = new T.Scene(), sun = new T.DirectionalLight(paint.card.sun,2.1);
    sun.position.set(-3,6,5);
    photo.background = new T.Color(paint.card.back);
    photo.add(new T.HemisphereLight(paint.card.sky,paint.card.ground,2.1),sun,node);
    node.visible = true;
    node.position.set(0,0,0);
    node.scale.copy(fish.baseScale);
    node.rotation.set(0,-1.18,fish.catshark ? -.14 : 0);
    if (fish.gurnard) node.userData.setSpread(1);
    if (fish.swell) node.userData.setSwell(0);
    if (fish.catshark) node.userData.setTurn(0);
    const lionPose = fish.lionfish ? node.userData.inspect() : null;
    if (lionPose) {
      // Three quarters from the front, fans open: the view the note shows.
      node.rotation.set(.16, -.72, 0);
      node.userData.setPose(.4, 1, 0, 0);
    }
    const rayPose = fish.stingray ? node.userData.inspect() : null;
    if (rayPose) {
      node.rotation.set(.60, -.57, .30);
      node.userData.setPose(.2, .62, 0, 1);
    }
    node.updateMatrixWorld(true);
    node.traverse(o => o.skeleton?.update());
    const box = new T.Box3().setFromObject(node,true);
    node.position.sub(box.getCenter(v()));
    const size = box.getSize(v()), w = canvas2d.width, h = canvas2d.height;
    const a = Math.max(size.x,size.y*w/h)*.54, b = a*h/w;
    const lens = new T.OrthographicCamera(-a,a,b,-b,.05,10);
    lens.position.z = 3;
    const ratio = renderer.getPixelRatio(), old = renderer.getViewport(new T.Vector4());
    renderer.setViewport(0,0,w/ratio,h/ratio);
    renderer.setScissor(0,0,w/ratio,h/ratio);
    renderer.setScissorTest(true);
    renderer.render(photo,lens);
    canvas2d.getContext("2d").drawImage(canvas,0,canvas.height-h,w,h,0,0,w,h);
    renderer.setScissorTest(false);
    renderer.setViewport(old);
    scene.add(node);
    node.visible = visible;
    node.position.copy(position);
    node.rotation.copy(rotation);
    node.scale.copy(scale);
    if (fish.gurnard && !fish.caught) node.userData.setSpread(gurnardSpread(fish.gurnard));
    if (fish.swell) node.userData.setSwell(fish.swell);
    if (fish.catshark && !fish.caught) node.userData.setTurn(fish.catshark.turn);
    if (rayPose) node.userData.setPose(rayPose.time, rayPose.lift, rayPose.turn, rayPose.tuck, rayPose.translate);
    if (lionPose) node.userData.setPose(lionPose.time, lionPose.spread, lionPose.turn, lionPose.swim);
    node.updateMatrixWorld(true);
  }
  // An instanced strip can span the whole screen vertically but be entirely
  // outside its narrow sides. Test its box before submitting all its triangles.
  const clip = new T.Frustum(), projection = new T.Matrix4();
  const rayClip = new T.Sphere(v(), reefSizes[STINGRAY_ID].radius);
  const strips = shelf?.children.filter(m => m !== boundary && m !== restoreUrchins) ?? [];
  for (const m of strips) {
    if (m.isInstancedMesh) m.computeBoundingBox();
    else { m.geometry.computeBoundingBox(); m.boundingBox=m.geometry.boundingBox; }
    m.boundingBox.expandByScalar(0.85);
  }
  const schools = shelf && makeSchools(shelf, animals);
  const seasonFish = shelf && makeSeasonFish(scene, animals, makeFish, bottom, passers);
  // Three tapering streaks fan out behind the tail before the sprint.
  const runner = animals.find(f => f.e.lap && !f.away);
  const wake = new T.Group();
  if (runner) {
    scene.add(wake);
    const foam = new T.MeshBasicMaterial({ color: paint.wake, transparent: true, depthWrite: false });
    const trail = new T.ConeGeometry(.05, 1, 5);
    for (const side of [-1,0,1]) {
      const line = mesh(wake, trail, foam, side*.29, .05, side ? -1.03 : -1.32);
      line.rotation.set(-Math.PI / 2, -side * .22, 0, "YXZ");
      line.scale.y = side ? .77 : 1.13;
    }
  }
  const sphere = new T.SphereGeometry(1, 12, 9);
  const bubbleMaterial = new T.MeshPhongMaterial({
    color: paint.bubble,
    emissive: paint.bubbleGlow,
    shininess: 90,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
  });
  const bubble = mesh(scene, sphere, bubbleMaterial, 0, 0, 0);
  bubble.visible = false;
  const edge = mesh(
    bubble,
    new T.TorusGeometry(0.93, 0.043, 5, 32),
    new T.MeshBasicMaterial({
      color: paint.bubbleRim,
      transparent: true,
      opacity: 0.88,
    }),
    0,
    0,
    0,
  );
  const helmet = duelStudy ? makeBreath(scene) : null;
  const breath = helmet?.breath;
  // The film is the same as the captain's breath bubble, without the hand mask.
  // Share a clear film and one sphere mesh per active companion.
  const film = helmet?.film ?? bubbleMaterial;
  const glass = new T.SphereGeometry(1, 28, 20);
  const companions = [];
  const drawBowl = duelStudy ? makeBowl(scene, glass, film, animals.length, shore.bowlSection.value) : null;
  let resultAge = 0;
  function drawCompanions(t, dt, route) {
    for (const orb of companions) orb.visible = false;
    let active = 0;
    for (const f of animals) {
      if (!f.caught) continue;
      const { node, orb:pose } = f;
      f.shadow.visible = node.visible = false;
      if (!pose) continue;
      const orb = companions[active] ??= mesh(scene, glass, film, 0, 0, 0);
      orb.name = "Companion " + active++;
      orb.visible = true;
      orb.renderOrder = 3;
      orb.scale.setScalar(pose.radius);
      orb.position.copy(pose);
      const age = t - pose.joined;
      node.position.copy(pose);
      const bob = Math.min(.039 * smooth(age / JOIN_SECONDS), .065 * pose.scale) * Math.sin(6 * age);
      node.position.y += bob;
      node.rotation.set(0, pose.heading + 0.28 * Math.sin(age * 3.4), 0);
      node.scale.copy(f.baseScale).multiplyScalar(bubbleFishScale(f.s, pose.scale, pose.radius, Math.abs(bob)));
      if (f.gurnard) node.userData.setSpread(1);
      node.visible = true;
      if (f.stingray) node.userData.setPose(age, .59, 0, 1);
      // In the bubble the fans stay folded, so the whole fish fits inside the film.
      else if (f.lionfish) node.userData.setPose(age, .1, 0, .35);
      else if (f.catshark) node.userData.update?.(dt, 0);
      else node.userData.update?.(dt);
    }
    drawBowl?.(animals, route, t, dt);
  }
  // Sand thrown up while the grouper drives its head into the rock.
  const sandGrain = new T.IcosahedronGeometry(1, 1);
  const sand = Array.from({ length: 12 }, () => {
    const puff = mesh(scene, sandGrain, new T.MeshBasicMaterial({
      color: paint.puff, transparent: true, depthWrite: false, fog: false }), 0, 0, 0);
    // Draw over the bubble, which would otherwise wash the sand out.
    puff.renderOrder = 3;
    puff.visible = false;
    return puff;
  });
  const sandSource = v();
  let sandStrength = 0, sandWidth = 1;
  function stirSand(place, strength, width = 1) {
    if (place) sandSource.copy(place);
    sandStrength = strength;
    sandWidth = width;
  }
  function drawSand(t) {
    for (const [i, puff] of sand.entries()) {
      const age = (t * 1.5 + i / sand.length) % 1, angle = i * 2.4;
      puff.visible = sandStrength > 0.05;
      if (!puff.visible) continue;
      const spread = (0.2 + 0.7 * age) * sandWidth;
      puff.position.set(sandSource.x + Math.cos(angle) * spread,
        sandSource.y - 0.3 + 0.75 * age, sandSource.z + Math.sin(angle) * spread * 0.8);
      puff.scale.setScalar(0.08 + 0.15 * age);
      puff.material.opacity = 0.95 * sandStrength * (1 - age);
    }
  }
  let eye = camera, plunge = 0, recede = 0;
  const swimCamera = new SwimCamera();
  const ropeMist = new T.Color(sea.rope);
  function resize() {
    const { width: w, height: h } = canvas.getBoundingClientRect();
    renderer.setSize(Math.max(1, w), Math.max(1, h), false);
    const aspect = w / Math.max(h, 1),
      sy = T.MathUtils.clamp(9.65 / aspect, 9.9, 21.6);
    camera.left = (-sy * aspect) / 2;
    camera.right = -camera.left;
    camera.top = sy / 2;
    camera.bottom = -sy / 2;
    camera.updateProjectionMatrix();
  }
  function follow(p, dt, snap = false, intro = null) {
    // Pitch only. North and the two sides of the stick never exchange places.
    plunge = duelStudy ? plungeAt(p.x,p.z) : 0;
    const angle = cliffPitch(plunge);
    const distance = Math.hypot(13.6, 13);
    offset.set(0, Math.sin(angle), Math.cos(angle)).multiplyScalar(distance);
    view.set(p.x + 0.12 * p.vx, p.y, p.z - 0.56 + 0.15 * p.vz);
    const shot = duelStudy && boatCamera(p, camera.top);
    if (kid && !shot && !p.deck && p.jump == null && p.cruise != null) {
      // Return to the original framing before the cliff camera takes over.
      const amount = 1 - plunge;
      const aim = swimCamera.follow(p, dt, snap, amount);
      view.x += (aim.x - view.x) * amount;
      view.z += (aim.z - view.z) * amount;
    } else if (kid) {
      swimCamera.reset(p);
    }
    if (snap || shot || p.jump !== undefined) center.copy(view);
    else center.lerp(view, blend(8, dt));
    if (shot) {
      eye = chase;
      recede = shot.reach ? shot.reach - distance : 0;
      chase.aspect = camera.right / camera.top;
      chase.fov = shot.fov;
      chase.near = shot.near ?? Math.max(0.1, (shot.reach ?? 0) - 18);
      chase.far = (shot.reach ?? 0) + 85;
      chase.position.fromArray(shot.eye);
      chase.lookAt(...shot.look);
      // Translate the lens without changing the direction of the deck view.
      if (intro) {
        const { width, height, dx, dy, zoom, weight } = intro;
        chase.zoom = 1 + (zoom - 1) * weight;
        chase.setViewOffset(width, height, -dx * weight, -dy * weight, width, height);
      } else {
        // Leave room off the stern for the full bowl on the way back aboard.
        const boarding = p.deck && animals.some(f => f.bowlSlot != null) ? 1 : T.MathUtils.smoothstep(p.surface ?? 0, 0, 1);
        const fit = Math.min(1, chase.aspect / .52);
        chase.zoom = kid ? T.MathUtils.lerp(1, fit, boarding) : 1;
        if (chase.view?.enabled) chase.clearViewOffset();
        else chase.updateProjectionMatrix();
      }
      chase.updateMatrixWorld();
      return;
    }
    camera.position.copy(center).add(offset);
    camera.lookAt(center);
    camera.updateMatrixWorld();
    eye = plunge < 0.01 ? camera : chase;
    recede = 0;
    if (eye === camera) return;
    // Seen from far off, perspective matches the flat view. Coming closer brings it in
    // gradually while the captain keeps nearly the same size.
    const reach = 10 / plunge;
    recede = reach - distance;
    chase.fov = 2 * T.MathUtils.radToDeg(Math.atan(camera.top * (1 - 0.2 * plunge) / reach));
    chase.aspect = camera.right / camera.top;
    chase.near = Math.max(0.3, reach - 18);
    chase.far = reach + 60;
    chase.updateProjectionMatrix();
    chase.position.copy(center).addScaledVector(offset, reach / distance);
    chase.quaternion.copy(camera.quaternion);
    chase.updateMatrixWorld();
  }
  const offset = v(0, 13.6, 13.0);
  function project(pos) {
    toScreen(projected.set(pos.x, pos.y, pos.z), eye);
    return {
      x: ((projected.x + 1) * canvas.clientWidth) / 2,
      y: ((1 - projected.y) * canvas.clientHeight) / 2,
      depth: projected.z,
    };
  }
  function inView(pos, margin) {
    const { x, y } = project(pos);
    return x > margin && y > margin && x < canvas.clientWidth - margin && y < canvas.clientHeight - margin;
  }
  const shotPlane = new T.Plane(v(0, 1, 0), 0),
    hit = v(),
    cursor = new T.Vector2();
  function aimAt(x, y, height) {
    cursor.set(
      (2 * x) / canvas.clientWidth - 1,
      1 - (2 * y) / canvas.clientHeight,
    );
    aimRay.setFromCamera(cursor, camera);
    shotPlane.constant = -height;
    if (!aimRay.ray.intersectPlane(shotPlane, hit)) return null;
    return { x: hit.x, y: hit.y, z: hit.z };
  }
  const shadowAt = (s, p, length, width, heading) => layShadow(s, bottom, p, length, width, heading);
  const fadedMaterials = new WeakMap();
  function faded(material) {
    if (!fadedMaterials.has(material)) {
      const dim = material.clone();
      dim.transparent = true;
      dim.depthWrite = false;
      fadedMaterials.set(material, dim);
    }
    const dim = fadedMaterials.get(material);
    dim.opacity = material.opacity * .16;
    return dim;
  }
  function draw(p, t, dt, locked = false, size = 1, shake = 0, route, seal = p.air, pressure, revealBed = false) {
    if (kid) p = swimCamera.display(p);
    seabed.time.value = t;
    // Cut away the near bank only when looking down through it.
    seabed.cutaway.value = duelStudy && (p.jump >= BOAT.cut || (!p.deck && p.rope === undefined && p.surface == null));
    shore.coast.visible = !seabed.cutaway.value;
    kelp.time.value = t;
    kelp.captain.value.set(p.x, p.y, p.z);
    for (const buoy of buoys) buoy.update(t);
    if(duelStudy)dust.position.set(Math.round(p.x/12)*12,p.y+5.9,Math.round(p.z/20)*20);
    else dust.position.y = Math.sin(t * 0.22) * 0.24;
    const swimPose = p.pose ?? waterPose(p.x, p.z);
    const submerge = T.MathUtils.smoothstep(-p.y, 0.15, 1.4);
    scene.fog.color.copy(skyTint).lerp(seaTint, submerge);
    // Beyond the cliff only the way up the buoy line leads out of the dark.
    const deep = submerge * T.MathUtils.smoothstep(-p.y, 8, 19);
    if (shelf) {
      boundary.visible = locked;
      clip.setFromProjectionMatrix(projection.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse));
      for(const strip of strips) strip.visible=clip.intersectsBox(strip.boundingBox);
    }
    // The open channel gets bluer with distance, before the final descent.
    const distanceBlue = duelStudy ? .74 * submerge * T.MathUtils.smoothstep(offshore(p.z),35,100) : 0;
    scene.fog.color.lerp(deepTint, Math.max(deep,distanceBlue)).lerp(abyssTint, deep);
    // Hide the far channel in blue while keeping nearby markings distinct.
    // The season moves the mist in the shallow sea only: down the cliff the animals need every bit of the view.
    scene.fog.near = 25 - 10 * submerge + 4 * deep + recede + SEASON.mist.near * submerge * (1 - deep);
    scene.fog.far = 39 - 8 * deep + 9 * Math.sin(Math.PI * deep) + 11 * plunge + recede + SEASON.mist.far * submerge * (1 - deep);
    if (locked) {
      const mist = T.MathUtils.smoothstep(FOREST_EDGE - p.z, -7, 0);
      scene.fog.near += 2.5 * mist;
      scene.fog.far -= 12 * mist;
    }
    const below = p.rope === undefined ? 0 : kid ? T.MathUtils.smoothstep(p.surfaceIn, 0, 0.90) : 1;
    if (below) {
      scene.fog.near = T.MathUtils.lerp(scene.fog.near, 7, below);
      scene.fog.far = T.MathUtils.lerp(scene.fog.far, 32, below);
      scene.fog.color.lerp(ropeMist, below);
    }
    bubbleMaterial.opacity = 0.46 - 0.2 * deep;
    scene.background.copy(scene.fog.color);
    shore.surfaceTime.value = t;
    shore.water.material.opacity = T.MathUtils.lerp(0.63 * (1 - submerge), 0.08 + 0.86 * submerge, below);
    shore.water.visible = p.rope !== undefined || submerge < 0.99;
    shore.foam.position.z = 0.18 * Math.sin(t * 1.4);
    shore.foam.visible = submerge < 0.94;
    const splash = p.spray === undefined ? null : splashAt(p.berth);
    for (const [i, wake] of shore.wakes.entries()) {
      if (splash) {
        const phase = (p.spray - i * 0.12) / 0.64;
        wake.visible = phase >= 0 && phase < 1;
        wake.position.set(splash.x, 0.052, splash.z);
        wake.scale.setScalar(0.3 + phase * 1.58);
        wake.material.opacity = 0.92 * (1 - phase);
        continue;
      }
      const phase = (t * 1.1 + i * 0.5) % 1;
      wake.visible = swimPose > 0.02 && submerge < 0.8 && p.cruise > 0.06;
      if (wake.visible) {
        wake.position.set(
          p.x - p.vx * phase * 0.2,
          0.052,
          p.z - p.vz * phase * 0.2,
        );
        wake.scale.setScalar(0.23 + 0.74 * phase);
        wake.material.opacity = (1 - phase) * p.cruise * 0.45 * (1 - submerge);
      }
    }
    dust.visible = submerge > 0.25;
    radar.position.set(p.x, p.y, p.z);
    radar.rotation.y = -p.heading;
    if (kid) {
      captain.body.animals = animals;
      captain.body.inView = inView;
      captain.body.size = size;
      captain.draw(p, t, dt, swimPose, plunge);
      // Bent down to a bed of chapter four: the gliding body tips forward, hands first.
      if (p.bend) {
        captain.tilt.rotation.x += p.bend;
        captain.root.updateMatrixWorld(true);
        // Tipped, the arms take their places on the rock.
        p.hands?.(captain);
      }
      fanRoot.root(captain.body.offset.x, captain.body.offset.z, p.heading);
      parrot.draw(p, t, route);
    } else {
      if (swimPose < 1) {
        captain.actor.userData.controller.update(dt, !duelStudy && p.cruise > 0.09);
        for (const joint of walkPose) {
          joint.position.copy(joint.bone.position);
          joint.rotation.copy(joint.bone.quaternion);
        }
      }
      const slope = plunge;
      captain.update(dt, {
        position: [p.x, p.y, p.z],
        velocity: [p.vx, p.vy, p.vz],
        heading: p.heading,
        turnRate: p.turn,
        forwardSpeed: (p.reverse ? -1 : 1) * Math.hypot(p.vx, p.vz * (1 - 0.78 * slope)),
        time: t,
        cruise: p.cruise,
        buoy: p.buoy ?? null,
        rope: p.rope,
        release: p.release,
        effort: 0.65 + p.cruise * 0.35,
        state: "swim",
      });
      if (swimPose < 1) {
        captain.tilt.rotation.x *= swimPose;
        captain.tilt.rotation.z *= swimPose;
        for (const joint of walkPose) {
          joint.bone.position.lerp(joint.position, 1 - swimPose);
          joint.bone.quaternion.slerp(joint.rotation, 1 - swimPose);
        }
      }
      if (breath) {
        // Swim along the slope, head first either way, and float upright when still.
        const north = Math.cos(p.heading);
        const along = Math.PI / 2 + (north > 0 ? 1.08 : 0.4) * plunge * north;
        captain.tilt.rotation.x += (along - captain.tilt.rotation.x) *
          (1 - captain.back) * T.MathUtils.smoothstep(plunge, 0.02, 0.35) * T.MathUtils.smoothstep(p.cruise, 0.1, 0.6);
        if (p.pitchWeight) captain.tilt.rotation.x += (p.pitch - captain.tilt.rotation.x) * p.pitchWeight;
        if (p.roll !== undefined) {
          captain.tilt.rotation.z += p.roll;
          captain.root.position.y -= Math.sin(t * 1.6) * 0.018 * (1 - swimPose);
        }
      }
    }
    if (p.winterHide) {
      captain.root.position.y -= .42 * p.winterHide;
      captain.tilt.rotation.x += .31 * p.winterHide;
    }
    if (breath) {
      helmet.update(captain, p, eye, t, size, shake, seal, pressure);
    }
    drawBoat?.(p, t, breath, route);
    captainShadow.visible = !duelStudy || p.y < 0;
    // The captain's heading turns the other way round from the fishes'.
    shadowAt(captainShadow, p, 0.51 * CAPTAIN.scale, 0.31 * CAPTAIN.scale, -p.heading);
    resultAge = 0;
    drawCompanions(t, dt, route);
    if (runner) {
      const { winding, darting } = runner.patrol;
      wake.visible = !runner.caught && !runner.away && !!(winding || darting);
      if (wake.visible) {
        wake.position.copy(runner.node.position);
        wake.rotation.y = runner.heading;
        wake.scale.z = darting ? 1.55 : .94 + .14 * Math.sin(t*21);
        wake.children[0].material.opacity = darting ? .88 : .72;
      }
    }
    for (const f of animals) {
      if (f.sandCover) f.sandCover.visible = false;
      if (f.caught) continue;
      // Skinned fish can still submit draws when the whole shoal is offscreen.
      f.node.visible = f.shadow.visible = !f.away && !f.den?.hidden && Math.abs(f.node.position.z - p.z) < 20 &&
        (eye !== camera || Math.abs(f.node.position.x - center.x) < camera.right + 2.8);
      if (p.rope !== undefined && eye.position.distanceToSquared(f.node.position) < 25)
        f.node.visible = f.shadow.visible = false;
      if (f.stingray && f.node.visible) {
        rayClip.center.copy(f.node.position);
        f.node.visible = f.shadow.visible = clip.intersectsSphere(rayClip);
      }
      if (!f.node.visible) continue;
      const size = reefSizes[f.s].scale * (SEASON.fish.grown[f.s] ?? 1);
      shadowAt(f.shadow, f.node.position, .36 * size, .2 * size, f.heading);
      // Fish far beyond the screen keep their place but skip the swim animation.
      if (f.gurnard) {
        f.node.userData.setTime(f.gurnard.clock, gurnardSpread(f.gurnard), f.gurnard.fanLead);
      } else if (f.stingray) {
        const ray = f.stingray;
        f.node.userData.setPose(ray.clock, ray.lift, ray.turn, ray.tuck);
        f.sandCover.visible = ray.lift < .15;
        if (f.sandCover.visible) {
          f.sandCover.position.set(ray.position.x, bottom(ray.position.x, ray.position.z), ray.position.z);
          f.sandCover.rotation.y = ray.position.heading;
        }
      } else if (f.catshark) {
        f.node.userData.setTime(f.catshark.clock, f.catshark.turn);
      } else if (f.lionfish) {
        const lion = f.lionfish;
        const fins = lionfishReadingPose(lion);
        f.node.userData.setPose(lion.clock, fins.fans, lion.turn, lion.moving, fins.dorsal);
      } else if (Math.abs(f.node.position.z - p.z) < 11) {
        // Before it bolts a follower tips its back to the side it will take and beats its tail harder.
        if (f.patrol?.lean != null) f.node.rotation.z = -f.patrol.lean;
        f.node.userData.update?.(dt * (f.struggling ? 2.8 : f.patrol?.darting || f.patrol?.winding ? 2.2 : 1 + 1.5 * (f.patrol?.kick ?? 0)));
      }
    }
    schools?.(t, dt);
    seasonFish?.(p, t, dt, shadowAt);

    drawSand(t);
    // The rim faces the camera even when the bubble is turned and stretched.
    if (bubble.visible) edge.quaternion.copy(bubble.quaternion).invert().multiply(eye.quaternion);
    const original = [];
    if (revealBed) captain.root.traverse(node => {
      if (!node.isMesh || !node.material) return;
      original.push([node, node.material]);
      node.material = Array.isArray(node.material) ? node.material.map(faded) : faded(node.material);
    });
    try { renderer.render(scene, eye); }
    finally { for (const [node, material] of original) node.material = material; }
  }
  resize();
  const onRadarPlane = (p, y) => ({
    x: p.x,
    z: p.z + ((y - p.y) * offset.z) / offset.y,
  });
  // The first of the `openings` from which no rock or weed stands before the spot; null, from above, if none is.
  const sight = new T.Raycaster();
  function clearOpening(spot, openings) {
    const ground = strips.filter(m => m.name !== "young");
    return openings.find(side => {
      const across = { x: Math.cos(side), z: -Math.sin(side) }, way = v(5.8 * Math.sin(side), .75, 5.8 * Math.cos(side));
      sight.far = way.length();
      way.normalize();
      return [0, -.45, .45].every(aside => {
        sight.set(v(spot.x + across.x * aside, spot.y + .05, spot.z + across.z * aside), way);
        return !sight.intersectObjects(ground, false).length;
      });
    }) ?? null;
  }
  // `alone`: the one animal the picture is of. The others with their young, the bubbles of those that came
  // along, the robot and chapter four's shoal stay out of it. `opening`: a side, none (from above), or a list to choose from.
  function compareFrame(spot, opening, { halfWidth = 3.5, restoration = false, extraHidden = [], alone = null } = {}) {
    if (Array.isArray(opening)) opening = clearOpening(spot, opening);
    const width = 480, height = 288;
    const halfHeight = halfWidth * height / width;
    const lens = new T.OrthographicCamera(-halfWidth, halfWidth, halfHeight, -halfHeight, .1, 25);
    if (restoration) {
      const side = opening ?? 0;
      lens.position.set(spot.x + 4.4 * Math.sin(side), spot.y + 6.8, spot.z + 4.4 * Math.cos(side));
    } else if (opening == null) lens.position.set(spot.x, spot.y + 4.6, spot.z + 4.4);
    else lens.position.set(spot.x + 5.8 * Math.sin(opening), spot.y + .75, spot.z + 5.8 * Math.cos(opening));
    lens.lookAt(spot.x, spot.y + (restoration ? .48 : -.15), spot.z);
    lens.updateMatrixWorld();
    const target = new T.WebGLRenderTarget(width, height);
    target.texture.colorSpace = T.SRGBColorSpace;
    const view = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse),
    );
    const hidden = [captain.root, captainShadow, breath, radar, bubble, shore.water, ...extraHidden];
    if (alone) {
      const chapterFour = ["helper-robot", "returned-school"].map(name => scene.getObjectByName(name)).filter(Boolean);
      hidden.push(...animals.filter(f => f !== alone).flatMap(f => [f.node, f.shadow]).filter(Boolean), ...companions,
        ...strips.filter(m => m.name === "young"), ...chapterFour);
    }
    if (restoration) {
      hidden.push(...buoys.map(buoy => buoy.root));
      if (parrot) hidden.push(parrot.root);
    }
    const visibility = [...strips, ...hidden].map(node => [node, node.visible]);
    const pixels = new Uint8Array(width * height * 4);
    const previousTarget = renderer.getRenderTarget();
    try {
      for (const strip of strips) strip.visible = view.intersectsBox(strip.boundingBox);
      for (const node of hidden) node.visible = false;
      renderer.setRenderTarget(target);
      renderer.render(scene, lens);
      renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels);
    } finally {
      renderer.setRenderTarget(previousTarget);
      for (const [node, visible] of visibility) node.visible = visible;
      target.dispose();
    }
    const picture = document.createElement("canvas");
    picture.width = width;
    picture.height = height;
    const ctx = picture.getContext("2d"), image = ctx.createImageData(width, height);
    const stride = width * 4;
    for (let y = 0; y < height; y++) {
      const source = (height - y - 1) * stride;
      image.data.set(pixels.subarray(source, source + stride), y * stride);
    }
    ctx.putImageData(image, 0, 0);
    return picture.toDataURL("image/jpeg", .87);
  }
  let shining = false;
  return {
    captain, parrot, scene, T, animals, portrait,
    bubble,
    radar,
    stirSand,
    setRangeMode(mode, length = SECTOR_REACH, halfAngle = SECTOR_HALF_ANGLE, light = false) {
      sector.fan.visible = isSector(mode);
      ring.visible = !sector.fan.visible;
      if (sector.fan.visible) sector.reshape(length, halfAngle);
      if (shining !== light) {
        shining = light;
        sector.fan.children[0].material.color.set(light ? paint.lamp : sea.signal);
        sector.fan.children[0].material.opacity = light ? .36 : .24;
        sector.fan.children[1].material.color.set(light ? paint.lampRim : sea.fanRim);
      }
    },
    onRadarPlane,
    follow,
    resize,
    draw,
    compareFrame,
    setRestoreUrchins(cleared) { if (restoreUrchins) restoreUrchins.visible = !cleared; },
    // Leave gameplay frozen while the bowl and its residents keep moving.
    drawResult(p, t, size, seal, dt, route) {
      resultAge += dt;
      helmet.update(captain, p, eye, t, size, 0, seal);
      drawBowl(animals, route, t + resultAge, dt);
      renderer.render(scene, eye);
    },
    project,
    aimAt,
    // A baked school of one of the season's kinds, for a play that moves its fish itself, and the eye its glints turn to.
    passers, get eye() { return eye; },
  };
}
