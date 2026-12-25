import { blade, marker, meshBuilder, modelMaterial } from "./far-mesh.mjs?v=kid44";

const assets = new WeakMap();
const PROPELLER = [-6.90,-1.84,0];
// station = deck x, half-beam, sheer, inward rake at the deepest plank
export const stations = [
  [-8.22,1.47,.43,1.12],[-7.67,1.79,.3,1.00],[-6.04,2.13,.12,.44],
  [-3.64,2.26,.02,.10],[-.78,2.30,0,0],[2.08,2.21,.03,-.14],
  [4.39,1.83,.13,-.45],[6.21,1.15,.34,-.77],[7.65,.49,.67,-1.15],[8.47,.015,.93,-1.24],
];
export const cross = [[0,-1.59],[.26,-1.50],[.49,-1.34],[.681,-1.095],[.82,-.78],
  [.933,-.37],[.972,-.02],[.986,.17],[.996,.49],[1,.76],[1,.89]];

function sample(station, band, side) {
  const [x, beam, rise, rake] = station;
  const [width, y] = band;
  return [x+rake*(1-width), y+rise, side*beam*width];
}

function fittings(T, builder, propeller) {
  const cream = "#f7e5bb", rust = "#93502f", orange = "#f67f3b", trim = "#15565f";
  const glass = "#245268", lightGlass = "#54808b", oak = "#af7349", wood = "#79462e";
  function box(x,y,z,length,height,width,color) {
    builder.part(new T.BoxGeometry(length,height,width).translate(x,y,z),color);
  }
  function pane(a,b,c,d) {
    builder.quad(a,b,c,d,glass);
    builder.triangle(a,d,b,lightGlass);
  }
  box(-2.20,1.18,0,3.65,.75,2.56,cream);
  box(-2.37,1.06,0,3.7,.13,2.59,orange);
  const cabin = [[-4.025,1.53,1.28],[-.375,1.53,1.28],[-.93,2.77,1.09],[-3.91,2.77,1.09]];
  for (const side of [-1,1]) {
    const mirror = ([x,y,z]) => [x,y,side*z];
    builder.quad(...cabin.map(mirror), cream);
    for (const [x0,x1,x2,x3] of [[-3.69,-2.97,-2.97,-3.63],[-2.74,-1.88,-1.88,-2.74],[-1.67,-.78,-1.11,-1.67]]) {
      pane([x0,1.66,side*1.273],[x1,1.66,side*1.273],[x2,2.55,side*1.132],[x3,2.55,side*1.132]);
    }
  }
  builder.quad(cabin[1],[-.375,1.53,-1.28],[-.93,2.77,-1.09],cabin[2],cream);
  for (const side of [-1,1]) {
    pane([-.451,1.71,.105*side],[-.451,1.71,1.125*side],
      [-.839,2.594,.985*side],[-.839,2.594,.105*side]);
  }
  builder.quad(cabin[0],[-4.025,1.53,-1.28],[-3.91,2.77,-1.09],cabin[3],cream);
  box(-2.42,2.76,0,3.28,.16,2.43,trim);
  box(-2.53,2.88,0,3.03,.105,2.22,cream);

  builder.part(new T.CylinderGeometry(.072,.15,2.1,8).translate(-1.96,3.96,0), wood);
  box(-1.96,4.26,0,.15,.13,1.55,wood);
  box(-1.96,5.04,0,.21,.13,.26,trim);
  box(-1.96,5.13,0,.13,.095,.145,"#ffd695");
  box(2.41,1.02,0,1.43,.30,1.42,oak);
  box(2.41,1.20,0,1.53,.11,1.51,wood);
  box(-5.52,1.04,0,.82,.45,1.45,wood);

  for (const side of [-1,1]) {
    for (let i = 1; i < stations.length - 1; i++) {
      const station = stations[i];
      const [x,y,z] = sample(station,[.98,.92],side);
      box(x,y+.255,z,.095,.52,.095,oak);
      const next = sample(stations[i+1],[.98,.92],side);
      bar(T,builder,[x,y+.5,z],[next[0],next[1]+.5,next[2]],.059,wood,5);
    }
  }
  // Long keel and exposed stern gear.
  const keel = stations.slice(1).map(station => sample(station, cross[0], 1));
  for (let i = 1; i < keel.length; i++) {
    const [xa,ya] = keel[i-1], [xb,yb] = keel[i];
    const dropA = i === 1 ? .33 : .32, dropB = i === keel.length-1 ? .02 : .32;
    for (const side of [-1,1]) {
      builder.quad([xa,ya+.078,.172*side],[xb,yb+.078,.172*side],
        [xb,yb-dropB,.102*side],[xa,ya-dropA,.102*side],side === 1 ? "#945a38" : "#845135");
    }
    builder.quad([xa,ya-dropA,-.102],[xb,yb-dropB,-.102],[xb,yb-dropB,.102],[xa,ya-dropA,.102],rust);
  }
  const [x,y] = PROPELLER;
  bar(T,builder,[-5.22,-1.17,0],[x-.38,y,0],.17,"#785f4d",8);
  bar(T,builder,[x+.19,-1.22,0],[x+.17,y-.058,0],.12,"#533a2e",8);
  bar(T,builder,[-7.65,-.125,0],[-7.68,-1.79,0],.098,"#84634a",8);
  blade(builder,[[-7.68,-.53,0],[-8.38,-.75,0],[-8.05,-2.25,0],[-7.40,-2.21,0],
    [-7.42,-1.28,0]],[-7.77,-1.39,.127],[-7.77,-1.39,-.127],"#916147","#734933");
  const brass = "#efbc62";
  propeller.part(new T.CylinderGeometry(.235,.172,.58,10).rotateZ(Math.PI/2), brass);
  for (let i = 0; i < 3; i++) {
    const rotor = meshBuilder(T);
    blade(rotor, [[0,.095,-.063],[.074,.416,-.18],[.116,.749,-.102],[.092,.831,.041],
      [0,.722,.261],[-.052,.508,.238],[-.065,.235,.095]],
    [.127,.512,.04],[-.074,.512,.045], "#dca747","#aa752d");
    propeller.part(rotor.finish().scale(1.22,1.1,1.1).rotateX(i*Math.PI*2/3+.68), brass);
  }
  for (const side of [-1,1]) {
    builder.part(new T.TorusGeometry(.174,.049,6,12).translate(7.21,.866,.683*side), wood);
    builder.part(new T.CircleGeometry(.159,12).translate(7.21,.866,.661*side),"#302820");
  }
}

function bar(T,builder,a,b,r,color,sides=5) {
  const from = new T.Vector3(...a), to = new T.Vector3(...b);
  const delta = to.clone().sub(from);
  const rotation = new T.Quaternion().setFromUnitVectors(T.Object3D.DEFAULT_UP,delta.clone().normalize());
  builder.part(new T.CylinderGeometry(r,r,delta.length()+r*.6,sides,1,true)
    .applyQuaternion(rotation).translate(...from.lerp(to,.5).toArray()),color);
}

function hull(T, repaired) {
  const builder = meshBuilder(T);
  const wood = repaired
    ? ["#734932","#85563d","#925d42","#7e5338","#905b3c","#e18341","#fa863f","#ffefca","#c58954","#f8ce96"]
    : ["#603c2e","#805135","#895839","#6d4632","#805033","#c86c37","#e98044","#e3ceaa","#b47b4a","#d6ad76"];
  const seam = repaired ? "#452c23" : "#3f2c23";
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i-1], b = stations[i];
    for (const side of [-1,1]) {
      for (let j = 1; j < cross.length; j++) {
        const lower = cross[j-1], upper = cross[j];
        const lip = j < 6 ? upper.map((v,k) => lower[k]+.89*(v-lower[k])) : upper;
        builder.quad(sample(a,lower,side),sample(b,lower,side),sample(b,lip,side),sample(a,lip,side),wood[j-1]);
        if (j < 6) {
          builder.quad(sample(a,lip,side),sample(b,lip,side),sample(b,upper,side),sample(a,upper,side),seam);
        }
      }
    }
    for (let j = 0; j < 10; j++) {
      function deck(station, fraction) {
        return [station[0], .84+station[2], station[1]*fraction];
      }
      const left = j*.196-.98, right = left+.18;
      builder.quad(deck(a,left),deck(b,left),deck(b,right),deck(a,right),
        ["#b87f46","#be8550","#ae7241","#c08a54"][j%4]);
      builder.quad(deck(a,right),deck(b,right),deck(b,right+.016),deck(a,right+.016),seam);
    }
  }
  for (const station of [stations[0],stations.at(-1)]) {
    for (let j = 1; j < cross.length; j++) {
      const lower = cross[j-1], upper = cross[j];
      if (j === 1) builder.triangle(sample(station,lower,1),sample(station,upper,-1),sample(station,upper,1),wood[0]);
      else builder.quad(sample(station,lower,-1),sample(station,upper,-1),
        sample(station,upper,1),sample(station,lower,1),wood[j-1]);
    }
  }
  const propeller = meshBuilder(T);
  fittings(T,builder,propeller);
  return { body: builder.finish(), propeller: propeller.finish() };
}

const knots = [[-6.76,-1.68,-.30],[-7.63,-2.34,.94],[-8.90,-2.67,1.03]];
const colonies = [[-5.66,-1.35,1.004],[-3.81,-1.53,-.64],[-.95,-1.15,1.55],
  [2.73,-1.31,-1.03],[5.49,-.9,.61]];
const anchorTip = [7.43,-2.9,1.05];

function obstacles(T, hullMesh) {
  const net = meshBuilder(T), anchor = meshBuilder(T);
  const rope = "#b7bf83", darkRope = "#85a37f";
  // A strip of remains, swept aft around the shaft. The two sets form the mesh diamonds.
  const grid = [
    [[-6.39,-1.29,-.45],[-6.54,-1.42,-.23],[-6.69,-1.37,.05],[-6.84,-1.46,.30],[-7.04,-1.45,.5]],
    [[-6.60,-1.57,-.56],[-6.76,-1.68,-.30],[-6.91,-1.63,.13],[-7.05,-1.72,.39],[-7.13,-1.80,.60]],
    [[-6.58,-1.88,-.52],[-6.77,-1.89,-.20],[-6.87,-1.88,.15],[-7.02,-1.95,.43],[-7.04,-2.03,.72]],
    [[-6.45,-2.12,-.38],[-6.56,-2.14,-.05],[-6.67,-2.21,.19],[-6.81,-2.26,.44],[-6.93,-2.23,.71]],
    [[-6.33,-2.28,-.31],[-6.45,-2.4,-.04],[-6.53,-2.42,.27],[-6.76,-2.52,.488],[-6.83,-2.50,.678]],
  ];
  const skirt = [
    [grid[0].at(-1),[-7.47,-1.61,.74],[-7.89,-1.88,.88],[-8.34,-2.09,.95]],
    [grid[1].at(-1),[-7.54,-1.89,.82],[-8.00,-2.11,.94],[-8.50,-2.30,1.02],[-8.94,-2.47,.95]],
    [grid[2].at(-1),[-7.58,-2.11,.91],[-8.02,-2.32,1.00],[-8.52,-2.53,1.10],[-9.06,-2.64,1.11]],
    [grid[3].at(-1),[-7.63,-2.34,.94],[-8.05,-2.49,1.07],[-8.48,-2.57,1.06],[-8.90,-2.67,1.03]],
    [grid[4].at(-1),[-7.51,-2.59,.96],[-7.95,-2.63,1.06],[-8.35,-2.66,1.01],[-8.62,-2.82,.98]],
  ];
  function weave(rows, firstCrossing = 0) {
    for (const [i,row] of rows.entries()) {
      for (const [j,point] of row.entries()) {
        const cross = rows[i+1]?.[j];
        if (cross && j >= firstCrossing) bar(T,net,point,cross,.043,darkRope);
        if (row[j+1]) bar(T,net,point,row[j+1],.04,rope);
      }
    }
  }
  weave(grid);
  weave(skirt,1);
  for (const [start,end] of [[skirt[0].at(-1),[-8.59,-2.05,.88]],
    [skirt[2].at(-1),[-9.13,-2.82,1.20]],[skirt[4].at(-1),[-8.87,-2.85,.89]]]) {
    bar(T,net,start,end,.034,rope);
  }
  for (const [x,y,z] of knots) {
    net.part(new T.TorusGeometry(.106,.048,5,9).rotateY(.68).translate(x,y,z), "#c3bb7e");
    net.part(new T.TorusGeometry(.09,.037,5,8).rotateX(1.32).translate(x+.052,y+.015,z), rope);
  }
  const patches = [];
  const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0,1,0));
  const colonyScale = 2.2;
  const feet = [];
  for (const [x,y,z] of colonies) {
    const barnacles = meshBuilder(T);
    for (const [dx,dz,radius,height] of [[0,0,.11,.16],[-.158,.07,.092,.11],[.137,.117,.076,.10],
      [.24,-.03,.088,.137],[-.054,-.14,.062,.091],[-.22,-.09,.055,.09],[.201,.225,.053,.076]]) {
      const px = x+dx*colonyScale, pz = z+dz*colonyScale;
      ray.ray.origin.set(px,-4,pz);
      const base = ray.intersectObject(hullMesh,false)[0]?.point.y ?? y;
      const r = radius*colonyScale, h = height*1.3;
      const center = [px,base-h*.34,pz];
      if (!dx && !dz) feet.push([px,base-h*.85,pz]);
      barnacles.part(new T.CylinderGeometry(r*.97,r*.66,h,6,1,true).translate(...center),"#e1c7a0");
      barnacles.part(new T.RingGeometry(r*.27,r*.67,6).rotateX(Math.PI/2)
        .translate(center[0],center[1]-h/2,center[2]),"#fff2cc");
      barnacles.part(new T.CircleGeometry(r*.29,6).rotateX(Math.PI/2)
        .translate(center[0],center[1]-h*.41,center[2]),"#746454");
    }
    patches.push(barnacles.finish());
  }
  const line = [[7.21,.865,.686],[7.34,.43,.83],[7.44,.02,.95],[7.49,-.54,1.04],[7.46,-1.11,1.12],
    [7.37,-1.70,1.12],[7.34,-2.19,1.08],[7.43,-2.56,1.05]];
  for (let i = 1; i < line.length; i++) {
    bar(T,anchor,line[i-1],line[i],.066,i%2 ? "#c4a372" : "#b88f61",7);
  }
  const metal = "#546570";
  bar(T,anchor,line.at(-1),[7.46,-3.36,1.05],.085,metal,7);
  bar(T,anchor,[7.15,-2.68,1.05],[7.74,-2.68,1.05],.054,metal,6);
  for (const side of [-1,1]) {
    bar(T,anchor,[7.46,-3.36,1.05],[7.46+side*.25,-3.26,1.05],.069,metal);
    blade(anchor, [[7.46+side*.24,-3.28,1.05],[7.46+side*.456,-2.96,1.05],[7.46+side*.2,-3.016,1.05]],
      [7.46+side*.3,-3.118,1.14],[7.46+side*.3,-3.118,.99],metal);
  }
  return { net: net.finish(), barnacles: patches, anchor: anchor.finish(), feet };
}

// The accessories start visible on the fouled hull. Toggle each object independently.
export function createShip(T, { repaired = false } = {}) {
  if (!assets.has(T)) {
    const material = modelMaterial(T);
    const weathered = hull(T,false);
    assets.set(T, {
      material, obstacles: obstacles(T,new T.Mesh(weathered.body,material)), hulls: new Map([[false,weathered]]),
    });
  }
  const a = assets.get(T);
  const clean = Boolean(repaired);
  if (!a.hulls.has(clean)) a.hulls.set(clean, hull(T,clean));

  const root = new T.Group();
  root.name = "할아버지의 큰 배";
  const meshes = a.hulls.get(clean);
  const body = new T.Mesh(meshes.body,a.material);
  const propeller = new T.Mesh(meshes.propeller,a.material);
  propeller.position.set(...PROPELLER);
  body.name = "Hull and fittings";
  root.add(body, propeller);
  function accessory(name) {
    const mesh = new T.Mesh(a.obstacles[name],a.material);
    mesh.name = name;
    mesh.visible = !clean;
    root.add(mesh);
    return mesh;
  }
  const net = accessory("net"), anchor = accessory("anchor");
  const barnacles = new T.Group();
  barnacles.name = "barnacles";
  const patches = a.obstacles.barnacles.map(geometry => new T.Mesh(geometry,a.material));
  barnacles.add(...patches);
  barnacles.visible = !clean;
  root.add(barnacles);
  const points = {
    net: knots.map((p,i) => marker(T,net,"knot "+(i+1),...p)),
    barnacles: a.obstacles.feet.map((p,i) => marker(T,barnacles,"barnacles "+(i+1),...p)),
    anchor: marker(T,anchor,"anchor",...anchorTip),
  };
  return { root, net, barnacles, anchor, points, patches, propeller };
}
