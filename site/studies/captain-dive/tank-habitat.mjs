// Draw each habitat as one static mesh behind the swimming plane. The glass
// and the swim spots use the same fractions, including on shorter phones.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";

export function habitatFloor(kind) {
  const rock = kind === "rock";
  const points = [], colors = [];
  let seed = 17;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function tri(a, b, c, color) {
    const tint = new T.Color(color);
    for (const [x,y,z] of [a,b,c]) {
      points.push(x - .5, .5 - y, z);
      colors.push(tint.r,tint.g,tint.b);
    }
  }
  const basalt = new T.DodecahedronGeometry(1,0);
  function stone(x,y,w,h,z,base,angle=0) {
    const geom = basalt.clone().rotateY(random()*3).rotateZ(angle);
    const pos = geom.attributes.position;
    for (let i=0;i<pos.count;i+=3) {
      const face = [0,1,2].map(k=>new T.Vector3().fromBufferAttribute(pos,i+k));
      const normal = T.Triangle.getNormal(...face,new T.Vector3());
      const shade = .64 + .56*normal.y - .16*normal.x + .06*normal.z;
      const tone = new T.Color(base).multiplyScalar(Math.max(.25,shade));
      tri(...face.map(p=>[x+w*p.x,y-h*p.y,z+Math.min(.23,w)*p.z]),tone);
    }
    geom.dispose();
  }
  function kelp(x,y,h,z) {
    for (let j=-2;j<=2;j++) {
      const tone = ["#248a88","#70c16b","#338e76","#99ce63","#45ac90"][j+2];
      let prev;
      for(let i=0;i<=10;i++) {
        const t=i/10, u=x+h*(j*.16*t+.075*Math.sin(t*6+j)), v=y-h*t*(1-.125*Math.abs(j));
        const dx=h*(.01+.068*Math.sin(Math.PI*t))*(i===10?0:1);
        const pair=[[u-dx,v,z],[u+dx,v,z]];
        if(prev) {
          tri(prev[0],prev[1],pair[1],tone);
          tri(prev[0],pair[0],pair[1],new T.Color(tone).multiplyScalar(.89));
        }
        prev=pair;
      }
    }
  }
  // Curving sand fading towards the far end of the channel.
  const bank = x => rock ? .77+.024*Math.sin(x*5) : .265+.19*(x-.46)**2+.012*Math.sin(18*x);
  const bed = (x,u) => [x,bank(x)*(1-u)+1.05*u+.009*Math.sin(x*10+u*16),-3.5+u];
  for(let i=0;i<20;i++) for(let j=0;j<15;j++){
    const x=i/20,v=(i+1)/20,u=j/15,t=(j+1)/15;
    const tone = new T.Color(rock?"#cdb686":"#50bdd6").lerp(new T.Color("#fff1c9"),Math.min(1,u*1.68+.01)).multiplyScalar(.95+random()*.07);
    tri(bed(x,u),bed(v,u),bed(v,t),tone);
    tri(bed(x,u),bed(x,t),bed(v,t),tone);
  }
  for(let i=0;i<112;i++){
    const x=random(), y=bank(x)+(1-bank(x))*random(), r=(.005+random()*.014)*y;
    stone(x,y,r,r*.42,-2.39, i%3?"#e4d4a8":"#fffbe5");
  }
  if(rock) {
    // A projecting slab on the left, a dark notch framed by two basalt
    // pillars on the right. Both openings stay behind the fish.
    stone(.087,.51,.258,.356,-3.84,"#135b7b");
    stone(.015,.54,.134,.42,-2.02,"#205272");
    stone(-.03,.285,.31,.205,-1.64,"#376988",-.18);
    stone(.142,.179,.364,.141,-1.15,"#4686a0",.12);
    stone(.021,.117,.209,.081,-.87,"#6396a0");
    stone(.81,.55,.31,.36,-2.13,"#0b2d44");
    stone(.786,.46,.23,.358,-1.84,"#123d58");
    stone(.59,.55,.094,.285,-1.47,"#387092",-.12);
    stone(.546,.71,.104,.159,-1.08,"#2e5873",.2);
    stone(.96,.524,.136,.38,-1.41,"#316583");
    stone(.816,.18,.261,.106,-1.15,"#447d96",-.14);
    stone(.636,.217,.079,.101,-.87,"#6391a0");
    stone(.965,.15,.147,.113,-.83,"#487585");
    for (const x of [.03,.1,.19,.35,.49,.87,.98])stone(x,.824+random()*.023,.068,.042+random()*.058,-1.2,"#477488");
    stone(.436,.758,.056,.055,-2.29,"#337891");
    kelp(.448,.778,.165,-1.81);
    kelp(.051,.871,.291,-.66);kelp(.356,.833,.136,-.7);kelp(.951,.879,.266,-.62);
  } else {
    for(const side of [-1,1]){
      for(let i=0;i<11;i++){
        const t=i/10, y=.312+t*.68, r=.065+t*.105;
        const x=.46+.035*Math.sin(t*6.3)+side*(.164+t*.448+.023*Math.sin(t*8));
        stone(x+side*.15,y,.206,.06+.078*t,-2.11,"#487e97");
        stone(x,y,r,r*.68,-1.61,i%2?"#6695a0":"#558396",.25*side);
        for(let j=0;j<5;j++){
          const k=(.02+.035*random())*(.45+t);
          stone(x-side*(r*.78+random()*.099),y+random()*.062,k,k*.67,-1.3-j*.044,j%3?"#87a6a4":"#bfb79e");
        }
      }
    }
    kelp(.11,.429,.163,-.83);kelp(.052,.767,.234,-.9);
    kelp(.94,.57,.278,-.84);kelp(.846,.783,.125,-.94);
  }
  for(const [x,y,w,h] of [[.02,1,.21,.11],[.161,.981,.094,.056],[.93,1,.17,.1],[.773,1,.051,.036]])
    stone(x,y,w,h,-.62,"#375e75");
  kelp(.09,1.04,.205,-.39);kelp(.955,1.04,.236,-.39);
  // Distant basalt behind the opening and a seam of light at the surface.
  if (rock) {
    stone(.38,.77,.22,.199,-4.16,"#227da0");
    stone(.421,.775,.118,.086,-3.85,"#276c85");
  } else {
    stone(.2,.285,.18,.077,-4,"#5ac2d7");
    stone(.883,.272,.26,.109,-4,"#50b3ca");
  }
  basalt.dispose();
  const mesh = new T.BufferGeometry();
  mesh.setAttribute("position",new T.Float32BufferAttribute(points,3));
  mesh.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  return new T.Mesh(mesh,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
}
