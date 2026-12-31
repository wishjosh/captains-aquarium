// Dress the cloned Nagi rig in its bind pose. Keep the hands, sleeves, shoes and joint weights.
// The replacement faces, hair, hats and clothes go into that same skin, with no extra draw.
import { T } from "./yaeyama-view.mjs?v=kid68";
import { paint as P } from "./palette.mjs?v=kid68";

const L = P.okinawaLife, H = P.okinawaHands;
const colour = value => new T.Color(value);
// How much longer a grown-up's upper arm and forearm are than the child's: the haenyeo's measure.
export const ARM = 1.18;
// Height, head radius, warmth, top, bottoms, trim, shoes, hat (if worn).
export const wardrobe = [
  [1.23, .100,  .11, L.clam.lips[2].main, P.den.mouth, P.coral, P.coral],
  [1.35, .087, -.24, H.ruler.zero, P.den.wall, P.mint, P.paper, P.butter],
  [1.29, .090,  .06, L.getto.lipRed, P.den.hollow, P.butter, P.butter],
  [ .87, .122,  .03, P.butter, P.den.wall, P.coral, L.getto.lipRed],
  [ .97, .109, -.13, P.mint, P.den.mouth, P.paper, P.deep, L.cleaner.side],
  [ .73, .143,  .17, P.coral, P.den.cap, P.butter, P.butter, P.kelp[0]],
];

// The bones of a grown-up's arms are moved apart (yaeyama4-villager.mjs). Draw the skin and the sleeves out along them.
function sleeves(mesh) {
  const { bones, boneInverses } = mesh.skeleton, at = {}, limbs = {}, own = new T.Matrix4(), off = new T.Vector3(), from = new T.Vector3();
  bones.forEach((b,i) => { at[b.name] = new T.Vector3().setFromMatrixPosition(own.copy(boneInverses[i]).invert()); });
  for (const s of ["l","r"]) for (const [a,b] of [["upperarm_","lowerarm_"],["lowerarm_","hand_"]]) {
    const way = at[b+s].clone().sub(at[a+s]), long = way.length();
    limbs[bones.findIndex(o => o.name === a+s)] = { at:at[a+s], way:way.normalize(), long };
  }
  return (v,joints,weights) => {
    from.copy(v); off.set(0,0,0);
    for (let j=0; j<4; j++) {
      const limb = limbs[joints.getComponent(j)], w = weights.getComponent(j);
      if (limb && w) off.addScaledVector(limb.way,w*(ARM-1)*T.MathUtils.clamp(from.sub(limb.at).dot(limb.way),0,limb.long)), from.copy(v);
    }
    v.add(off);
  };
}

// The source's vertex colours identify its panels and supply the base skin, hair and ink.
function body(mesh, add, who, skin, shirt, shorts, trim, shoes) {
  const g = mesh.geometry;
  const swatches = {
    d8874a: skin, ffd169: colour(shirt), f2b84b: colour(shirt).multiplyScalar(.77),
    fff6e0: colour(who < 3 ? shirt : trim),
    "5677b0": colour(shorts), "48659a": colour(shorts).multiplyScalar(.7),
    a9c1e4: colour(shorts).lerp(colour(P.paper), who === 2 ? .13 : .46),
    "5cc4bd": colour(shoes), "3f9f9b": colour(shoes).multiplyScalar(.68), f7efdc: colour(P.okinawa.wet),
  };
  const { position:p, color, normal, skinIndex, skinWeight } = g.attributes;
  const remap = new Int32Array(p.count).fill(-1), v = new T.Vector3(), n = new T.Vector3(), c = colour();
  const index = [], joints = new T.Vector4(), weights = new T.Vector4(), accent = colour(trim);
  const lengthen = who < 3 ? sleeves(mesh) : null;
  for (let k=0; k<g.index.count; k+=3) {
    const first = g.index.getX(k), key = c.fromBufferAttribute(color,first).getHexString();
    const shade = swatches[key];
    if (!shade) continue;
    // Keep both sides of elbows and knees even where they overlap the shirt and shorts in the bind pose.
    if (key === "d8874a") {
      const bone = mesh.skeleton.bones[skinIndex.getX(first)].name;
      const y = p.getY(first);
      if (bone === "Head" || bone === "pelvis" || (bone.startsWith("spine") && y<.638) ||
          (bone.startsWith("upperarm") && y>.602) || (bone.startsWith("thigh") && y>.29)) continue;
    }
    if (who === 0 && (key === "5677b0" || key === "a9c1e4" || key === "48659a")) continue;
    for (let j=0; j<3; j++) {
      const i = g.index.getX(k+j);
      if (remap[i] < 0) {
        v.fromBufferAttribute(p,i);
        n.fromBufferAttribute(normal,i);
        const top = key === "ffd169" || key === "f2b84b" || key === "fff6e0";
        let tint = shade;
        if (top) {
          if (who === 1) v.x *= 1 + .16*T.MathUtils.smoothstep(v.y,.46,.58);
          if (who === 2) {
            // Fitted waist and flared tunic over the shorts.
            const skirt = T.MathUtils.smoothstep(.51-v.y,0,.067);
            v.x *= 1 - .10*Math.max(0,1-Math.abs(v.y-.51)*13) + .21*skirt;
            v.y -= .045*skirt*(1-T.MathUtils.smoothstep(v.z,-.11,.08));
            v.z *= 1 + .20*skirt;
          }
          if (who === 5) v.x *= 1.08;
          if (key === "f2b84b" && (who === 0 || who === 2)) tint = accent;
        }
        if (who === 2 && key === "5677b0") v.x *= 1 - .09*T.MathUtils.smoothstep(v.y,.305,.409);
        if (who === 1 && (key === "5677b0" || key === "48659a")) {
          // Bent over the wash stone, the shirt folds past the belt: the top of the shorts goes further in under it.
          const under = T.MathUtils.smoothstep(v.y,.415,.455);
          v.x *= 1 - .15*under; v.z *= 1 - .35*under; v.y -= .012*under;
        }
        joints.fromBufferAttribute(skinIndex,i); weights.fromBufferAttribute(skinWeight,i);
        lengthen?.(v,joints,weights);
        remap[i] = add(v,n,tint,joints,weights);
      }
      index.push(remap[i]);
    }
  }
  return index;
}

// `clothes`: top, bottoms, trim, shoes and hat of someone else with the body of `who`.
export function dress(mesh, who, clothes) {
  const [,radius,warmth,...own] = wardrobe[who], [shirt,shorts,trim,shoes,hat] = clothes ?? own;
  const skin = colour(0xd8874a).lerp(colour(warmth<0 ? P.text : P.sand),Math.abs(warmth));
  const hair = who === 0 ? colour(P.paper).lerp(colour(P.cloud),.4) : colour(0x4b3a34).multiplyScalar([1,.53,.75,1.1,.84,1.35][who]);
  const ink = colour(0x33261f), brow = who === 0 ? colour(P.den.wall) : hair;
  const joints = Object.fromEntries(mesh.skeleton.bones.map((b,i) => [b.name,i]));
  const positions=[], normals=[], colors=[], ids=[], weights=[];
  function add(p,n,c,bones,blend) {
    positions.push(p.x,p.y,p.z); normals.push(n.x,n.y,n.z); colors.push(c.r,c.g,c.b);
    ids.push(...bones); weights.push(...blend);
    return positions.length/3-1;
  }
  const indices = body(mesh,add,who,skin,shirt,shorts,trim,shoes);
  const v = new T.Vector3(), n = new T.Vector3(), center = .660+radius;
  // Author the head in units of the person's own head radius. All the features turn with it.
  function head(g,tint) {
    const start = positions.length/3, c = colour(tint);
    for (let i=0; i<g.attributes.position.count; i++) {
      v.fromBufferAttribute(g.attributes.position,i).multiplyScalar(radius);
      v.y += center; v.z += .014;
      n.fromBufferAttribute(g.attributes.normal,i);
      add(v,n,c,[joints.Head,0,0,0],[1,0,0,0]);
    }
    for (const i of g.index.array) indices.push(start+i);
    g.dispose();
  }
  function oval(tint,x,y,z,w,h,d,angle=0,segments=8,rows=5,tilt=0) {
    head(new T.SphereGeometry(1,segments,rows).scale(w,h,d).rotateZ(angle).rotateX(tilt).translate(x,y,z),tint);
  }
  const face = (x,y) => new T.Vector3(x,y,Math.sqrt(1-x*x-y*y));
  function arc(tint,x,y,w,rise,thickness) {
    const curve = new T.QuadraticBezierCurve3(face(x-w,y),face(x,y+2*rise),face(x+w,y));
    const mid = face(x,y+rise);
    curve.v1.z = 2*mid.z - (curve.v0.z+curve.v2.z)*.5;
    head(new T.TubeGeometry(curve,6,thickness,4),tint);
  }
  oval(skin,0,0,0,1,1,1,0,18,13);
  for (const s of [-1,1]) {
    oval(skin,s*.97,-.12,-.03,.17,.19,.13);
    if (who === 0) arc(ink,s*.39,.016,.136,.065,.029);
    else oval(ink,s*.38,.012,.919,.081,who === 1 ? .126 : .167,.061);
    arc(brow,s*.39,.313,.132,who === 1 ? .021 : .056,who === 1 ? .048 : .028);
  }
  arc(0x8a4527,0,-.38,who === 5 ? .13 : .193,-.058,.021);

  // Swept hairline from the forehead to the nape. Lower the sides behind the ears.
  const cap = new T.SphereGeometry(1,18,8,0,2*Math.PI,0,Math.PI*.95), p = cap.attributes.position;
  for (let i=0; i<p.count; i++) {
    const az = (i%19)*Math.PI/9, t = Math.min(1,Math.floor(i/19)/7);
    const edge = -.18 + .78*Math.sin(az);
    const polar = t*Math.acos(edge), r = 1.057*Math.sin(polar);
    p.setXYZ(i,-r*Math.cos(az),1.086*Math.cos(polar)+.034,r*Math.sin(az)-.049);
    if (i >= 8*19) p.setXYZ(i,p.getX(i)*.88,p.getY(i)*.88,p.getZ(i)*.88);
  }
  cap.computeVertexNormals();
  head(cap,hair);
  const sheen = hair.clone().multiplyScalar(who === 0 ? .88 : 1.23);
  if (who === 0) {
    for (const s of [-1,1]) oval(sheen,.46*s,.665,.54,.61,.245,.32,-s*.49,12,6);
    oval(trim,0,.5,-.99,.41,.37,.21);
    oval(hair,0,.58,-1.28,.57,.55,.51,0,14,9);
  } else if (who === 2) {
    oval(sheen,-.39,.70,.55,.76,.29,.35,.53,12,7);
    oval(hair,.73,.39,.46,.29,.56,.32,.35);
    oval(trim,0,.27,-1.06,.37,.31,.23);
    oval(hair,0,-.26,-1.34,.44,.88,.33,0,12,7,.25);
  } else if (who === 3) {
    for (const s of [-1,1]) {
      oval(hair,s*.49,.66,.57,.59,.26,.32,-s*.32);
      oval(L.getto.lipRed,s*.99,.06,-.43,.25,.25,.28);
      oval(trim,s*1.07,.25,-.52,.11,.21,.12,-s*.58);
      oval(sheen,s*1.23,-.32,-.54,.31,.54,.33,s*.41,10,6);
    }
  } else {
    for (const s of [-1,1]) oval(hair,s*.88,.29,.27,.17,.39,.33,s*.25);
    if (who !== 1) oval(sheen,-.37,.64,.62,.56,.19,.24,.33);
    head(new T.SphereGeometry(1,16,6,0,2*Math.PI,0,Math.PI/2).scale(1.12,.73,1.13).translate(0,.55,0),hat);
    if (who === 5) {
      head(new T.CylinderGeometry(.99,1.44,.32,16).translate(0,.56,0),hat);
      head(new T.CylinderGeometry(.98,1.045,.12,16).translate(0,.96,0),trim);
    } else {
      const forward = who === 1 ? 1 : -1;
      head(new T.CylinderGeometry(1.12,1.10,.112,16).translate(0,.507,0),who===1 ? P.bedSand : P.deep);
      oval(hat,0,.508,forward*.887,.96,.071,.79,0,14,5,forward*.085);
      oval(trim,0,1.29,0,.12,.06,.12);
    }
  }

  // The flared skirt goes over both thighs as the grandmother sits, bends at the knees and hangs down before the shins.
  // Each ring: its height, half its width and depth, how much of it goes with the legs, and of that with the shins.
  if (who === 0) {
    const start = positions.length/3, count = 20;
    const rings = [[.148,.178,.115,1,1],[.17,.175,.112,1,1],[.212,.166,.109,1,.8],[.246,.158,.106,1,.36],[.30,.147,.104,1,0],[.36,.132,.102,.63,0],[.434,.099,.087,0,0]];
    rings.forEach(([y,w,d,leg,shin],row) => {
      for (let i=0; i<count; i++) {
        const a = i*2*Math.PI/count, x = Math.sin(a), z = Math.cos(a);
        const left = .14+.72*T.MathUtils.smoothstep(x,-.8,.8);
        v.set(w*x,y,d*z); n.set(x,-.22,z*w/d).normalize();
        add(v,n,colour(row===0 ? P.den.cap : shorts),shin ? [joints.thigh_l,joints.thigh_r,joints.calf_l,joints.calf_r] : [joints.pelvis,joints.thigh_l,joints.thigh_r,0],
          shin ? [(1-shin)*left,(1-shin)*(1-left),shin*left,shin*(1-left)] : [1-leg,leg*left,leg*(1-left),0]);
        if (row) {
          const a = start+row*count+i, b = start+row*count+(i+1)%count;
          indices.push(a-count,b-count,a,b-count,b,a);
        }
      }
    });
  }
  const g = mesh.geometry = new T.BufferGeometry();
  g.setIndex(indices);
  g.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  g.setAttribute("normal",new T.Float32BufferAttribute(normals,3));
  g.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  g.setAttribute("skinIndex",new T.Uint16BufferAttribute(ids,4));
  g.setAttribute("skinWeight",new T.Float32BufferAttribute(weights,4));
  mesh.material = mesh.material.clone();
  mesh.frustumCulled = false;
}
