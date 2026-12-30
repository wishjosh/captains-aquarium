// Dress a private copy of Yaeyama's short-haired villager. Keep Nagi's joint weights,
// sleeves, water shoes and face. The hair, sun hat and nose join the same skin.
import { T } from "./yaeyama-view.mjs?v=kid63";
import { paint as P } from "./palette.mjs?v=kid63";
import { meshBuilder } from "./far-mesh.mjs?v=kid63";

const color = tint => new T.Color(tint);
const fabric = P.okinawaLife;
const straw = color(fabric.goatfish.back).lerp(color(P.bedSand),.55);
const trim = P.lantern.brass;

export function outfit(mesh, adult) {
  const bones=mesh.skeleton.bones, joints=Object.fromEntries(bones.map((b,i)=>[b.name,i]));
  const g=mesh.geometry, {position:p,normal:n,color:c,skinIndex:ids,skinWeight:w}=g.attributes;
  // Match the portraits' warm skin, Sils's two-tone swim top and Grandma's mauve jersey.
  const tan=color(P.dinghy.belly).lerp(color(fabric.parrot.plain.face),adult ? .35 : .49);
  const hair=color(fabric.goatfish.ink).lerp(color(P.text),.43).multiplyScalar(.42);
  const shirt=adult ? color(P.okinawaKume.mauve).lerp(color(P.okinawaKume.pale),.34) : color(P.kelp[2]).lerp(color(P.mint),.29);
  const arm=adult ? shirt.clone().multiplyScalar(.8) : color(fabric.clam.lips[1].deep).lerp(color(P.kelp[2]),.22);
  const pants=adult ? color(P.den.mouth).multiplyScalar(.69) : color(P.den.mouth);
  // Match the source's swatches before changing the face, hair and clothing.
  const skinKey=color(0xd8874a).lerp(color(P.text),.13).getHexString();
  const hairKey=color(0x4b3a34).multiplyScalar(.84);
  const curls=new Set([hairKey.getHexString(),hairKey.multiplyScalar(1.23).getHexString()]);
  const cap=new Set([fabric.cleaner.side,P.deep,P.paper].map(hex=>color(hex).getHexString()));
  const swatches=new Map([
    [P.mint,shirt], [P.paper,shirt], [P.den.mouth,pants], [P.deep,arm],
    [color(P.mint).multiplyScalar(.77),arm], [color(P.deep).multiplyScalar(.68),pants],
    [color(P.den.mouth).multiplyScalar(.7),pants], [color(P.den.mouth).lerp(color(P.paper),.46),arm],
  ].map(([key,tint])=>[color(key).getHexString(),tint]));

  const indices=[], remap=new Int32Array(p.count).fill(-1);
  const position=[],normal=[],colors=[],skinIndex=[],skinWeight=[];
  const v=new T.Vector3(), up=new T.Vector3(), tint=color(), joint=new T.Vector4(), weights=new T.Vector4();
  for (let k=0;k<g.index.count;k++) {
    const i=g.index.getX(k);
    if (remap[i]===-1) {
      const key=tint.fromBufferAttribute(c,i).getHexString(), bone=bones[ids.getX(i)].name;
      if (bone==="Head" && cap.has(key)) continue;
      v.fromBufferAttribute(p,i); up.fromBufferAttribute(n,i);
      let paint=swatches.get(key)??tint;
      if (key===skinKey) paint=tan;
      if (bone==="Head") {
        if (curls.has(key)) paint=hair;
        if (adult) {
          v.y=.66+(v.y-.66)*.945;
          v.x*=.95;
        } else if (v.y<.779) {
          v.x*=1+.085*Math.max(0,1-Math.abs(v.y-.738)*20);
        }
      }
      if (bone==="spine_03" && key===P.mint.slice(1) && v.y>.583 && Math.abs(v.x)>.052) paint=arm;
      if (!adult && (bone==="spine_03" || bone==="neck_01") && key!==skinKey && v.y>.644) paint=color(P.sand);
      if (bone.includes("arm_")) {
        // Cover both sides of the elbow all the way down to the original wrist seam.
        paint=arm;
        if (key===skinKey) {
          const side=Math.sign(v.x);
          v.x+=.003*side; v.z=(v.z+.015)*1.16-.015;
        }
      }
      remap[i]=position.length/3;
      position.push(...v);normal.push(...up);colors.push(...paint);
      skinIndex.push(...joint.fromBufferAttribute(ids,i));
      skinWeight.push(...weights.fromBufferAttribute(w,i));
    }
    indices.push(remap[i]);
  }
  function add(shape,shade,joint=joints.Head) {
    const start=position.length/3, rgb=color(shade);
    for (let i=0;i<shape.attributes.position.count;i++) {
      position.push(...v.fromBufferAttribute(shape.attributes.position,i));
      normal.push(...up.fromBufferAttribute(shape.attributes.normal,i));
      colors.push(...rgb);skinIndex.push(joint,0,0,0);skinWeight.push(1,0,0,0);
    }
    for (const i of shape.index.array) indices.push(start+i);
    shape.dispose();
  }
  function oval(shade,x,y,z,a,b,d,angle=0) {
    add(new T.SphereGeometry(1,8,5).scale(a,b,d).rotateZ(angle).translate(x,y,z),shade);
  }
  // Nagi's rounded hand opens one finger to point. Skin it to the first index joint.
  const finger=new T.SphereGeometry(1,8,6).scale(.014,.04,.014).rotateZ(-.503).translate(-.221,.359,-.006);
  add(finger,tan,joints.index_01_r);
  const y=adult ? .763 : .769;
  const nose=new T.ConeGeometry(.014,.017,5).rotateX(Math.PI*.5).translate(0,y-.019,.126);
  add(nose,tan.clone().multiplyScalar(1.08));
  if (adult) {
    const grey=color(P.chalk[2]).lerp(hair,.61);
    for (const s of [-1,1]) {
      oval(grey,.087*s,y+.019,.066,.036,.017,.028,-s*.42);
      oval(grey,.093*s,y+.011,-.051,.023,.021,.064,-s*.23);
      oval(hair,.047*s,y+.064,.079,.07,.024,.032,-s*.53);
    }
    add(new T.SphereGeometry(1,18,7,0,2*Math.PI,0,Math.PI/2).scale(.128,.091,.129).translate(0,.818,.004),straw);
    add(new T.CylinderGeometry(.13,.133,.021,18).translate(0,.836,.004),trim);
    // Drooping flexible brim, clear of the eyes on the front.
    const profile=[[.096,.827],[.136,.824],[.181,.811],[.202,.795],[.202,.79],[.181,.805],[.136,.818],[.096,.821]];
    const brim=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),24);
    add(brim.rotateX(-.063).translate(0,.002,.056),straw);
  } else {
    // Short interlocking curls above the hairline.
    for (const [r,h,count] of [[.099,.046,15],[.071,.085,11],[.03,.101,5]]) {
      for (let i=0;i<count;i++) {
        const a=2*Math.PI*i/count+r*4, z=Math.cos(a);
        oval(hair.clone().multiplyScalar(1+.14*Math.sin(7*i)),Math.sin(a)*r,
          y+h+.008*Math.cos(5*a)+.018*z, .009+r*z,.035,.031,.036,.42*Math.sin(3*a));
      }
    }
  }
  g.setIndex(indices);
  for (const [name,list] of Object.entries({position,normal,color:colors,skinWeight}))
    g.setAttribute(name,new T.Float32BufferAttribute(list,name==="skinWeight"?4:3));
  g.setAttribute("skinIndex",new T.Uint16BufferAttribute(skinIndex,4));
  g.computeBoundingBox();g.computeBoundingSphere();
}

// The handle hangs from the hand. Orient it in the upright actor's space while walking.
export function makeBasket() {
  const b=meshBuilder(T);
  b.part(new T.CylinderGeometry(.115,.089,.112,14,1,true).translate(0,-.154,0),straw);
  b.part(new T.CylinderGeometry(.091,.088,.009,14).translate(0,-.21,0),trim);
  for (const y of [-.1,-.132,-.166,-.201]) {
    b.part(new T.TorusGeometry(.116+(y+.1)*.225,.005,5,14).rotateX(Math.PI/2).translate(0,y,0),trim);
  }
  b.part(new T.TorusGeometry(.11,.008,6,15,Math.PI).rotateY(Math.PI/2).translate(0,-.11,0),trim);
  const basket=new T.Mesh(b.finish(),new T.MeshStandardMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide}));
  basket.name="basket";
  return basket;
}
