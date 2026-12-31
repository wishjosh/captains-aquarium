import { T } from "./yaeyama-view.mjs?v=kid67";
import { paint as P } from "./palette.mjs?v=kid67";
import { createLongAnemone } from "../faceted-habitat/yaeyama2-anemone.mjs?v=kid67";

const {sin,cos,PI}=Math, tau=2*PI;
const pearl=P.okinawaKume.panda;

// Use the existing swaying disc, with fewer, slender translucent-looking arms.
// All corners of the same tentacle in the original mesh share a sway phase.
export function makeAnemone({size=.83,length=size,phase=0,calm=0}={}) {
  const colours={foot:P.okinawaLife.anemoneLong.foot,disc:P.chalk[3],mouth:P.butter,
    low:pearl.rimLow,arm:pearl.sheath,pale:pearl.face,near:P.cloud,tip:pearl.rim};
  const node=createLongAnemone({size:length,colours,calm});
  const {mesh,setTime}=node.userData, g=mesh.geometry;
  const {position:p,sway}=g.attributes, index=[], arms=new Map();
  for (let i=0;i<p.count;i+=3) {
    const tip=sway.getX(i)+sway.getX(i+1)+sway.getX(i+2);
    if (!tip) { index.push(i,i+1,i+2); continue; }
    const phase=sway.getY(i);
    if (!arms.has(phase)) arms.set(phase,{keep:arms.size%3===0,rings:new Map()});
    const {keep,rings}=arms.get(phase);
    if (!keep) continue;
    for (let j=i;j<i+3;j++) {
      const u=sway.getX(j);
      if (!rings.has(u)) rings.set(u,[]);
      rings.get(u).push(j);
      index.push(j);
    }
  }
  for (const {rings} of arms.values()) for (const [reach,ring] of rings) {
    const centre=new T.Vector3(), v=new T.Vector3();
    for (const i of ring) centre.add(v.fromBufferAttribute(p,i));
    centre.divideScalar(ring.length);
    for (const i of ring) {
      v.fromBufferAttribute(p,i).lerp(centre,.46);
      p.setXYZ(i,v.x,v.y+.125*reach,v.z);
    }
  }
  g.setIndex(index);g.computeVertexNormals();g.computeBoundingSphere();
  node.name="해파리를 먹는 말미잘"; mesh.name="anemone";setTime(phase);
  node.userData.inspect=()=>({kind:"anemone",latin:"Entacmaea medusivora",length,draws:1,triangles:index.length/3});
  return node;
}

function moonShape() {
  const positions=[],colors=[],indices=[];
  function point(x,y,z,shade,opacity) {
    positions.push(x,y,z); colors.push(...new T.Color(shade),opacity);
    return positions.length/3-1;
  }
  function quad(a,b,c,d){indices.push(a,b,c,a,c,d);}
  // Four trailing, gently folded oral arms inside the fringe.
  for (let k=0;k<4;k++) {
    const a=k*PI/2;
    let last;
    for (let j=0;j<7;j++) {
      const u=j/6, r=.047+.079*u+.029*sin(8*u), w=.053*(1-.62*u);
      const row=[-1,0,1].map(s=>{
        const t=a+.45*sin(9*u), x=r*cos(a),z=r*sin(a);
        return point(x+w*s*cos(t),.096-.393*u+.018*Math.abs(s),z+w*s*sin(t),s?pearl.sheath:P.cloud,.74);
      });
      if (last) for (let i=0;i<2;i++) quad(last[i],last[i+1],row[i+1],row[i]);
      last=row;
    }
  }
  for (let j=0;j<64;j++) {
    const a=tau*j/64, r=.482;
    const edge=d=>point(r*cos(a+d),-.047,r*sin(a+d),pearl.rim,.67);
    indices.push(edge(-.025),edge(.025),point(.495*cos(a),-.118-.037*cos(19*a),.495*sin(a),P.mint,.25));
  }
  const N=32;
  let last;
  for (const [r,y,shade,alpha] of [[.485,-.058,pearl.rim,.98],[.5,-.022,pearl.rim,.98],[.479,.042,pearl.rim,.9],[.446,.075,pearl.rim,.5],
    [.404,.105,P.sky,.36],[.285,.152,pearl.veil,.34],[.16,.18,P.sky,.3],[.065,.193,pearl.rim,.32]]) {
    const row=Array.from({length:N},(_,i)=>{
      const a=tau*i/N;
      return point(r*cos(a),y+.012*r*cos(8*a),r*sin(a),shade,alpha);
    });
    if (last) for(let i=0;i<N;i++){
      const j=(i+1)%N;quad(last[i],row[i],row[j],last[j]);
    }
    last=row;
  }
  const centre=point(0,.195,0,pearl.rim,.32);
  for (let i=0;i<N;i++) indices.push(last[i],centre,last[(i+1)%N]);
  // The four horseshoes, drawn over the flat bell: with the white rim they are what is known of it from above.
  for (let k=0;k<4;k++) {
    const a=k*PI/2+PI/4;
    let last;
    for (let j=0;j<=15;j++) {
      const t=(j/15-.5)*4.96;
      const row=[.05,.108].map(r=>{
        const x=.137+r*cos(t),z=r*sin(t);
        return point(x*cos(a)-z*sin(a),.146-.55*(x*x+z*z),z*cos(a)+x*sin(a),P.chalk[1],1);
      });
      if (last) quad(last[0],last[1],row[1],row[0]);
      last=row;
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  g.setAttribute("color",new T.Float32BufferAttribute(colors,4));
  g.setIndex(indices);g.computeVertexNormals();return g;
}

export function makeMoon({count=1,size=.77,length=size,phase=0}={}) {
  if (!Number.isInteger(count) || count<1) throw RangeError("moon jelly count");
  const node=new T.Group(),g=moonShape();
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false});
  m.forceSinglePass=true;
  const mesh=new T.InstancedMesh(g,m,count),pose=new T.Object3D();
  mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  node.name="보름달물해파리";mesh.name="moonjelly";node.add(mesh);
  const cols=Math.ceil(Math.sqrt(count)), rows=Math.ceil(count/cols);
  let t=phase;
  function update(dt,state={}) {
    t+=Math.min(.1,dt)*(state.speed??1);
    for (let i=0;i<count;i++) {
      const a=t*2.3+2.4*i, close=Math.pow(.5+.5*cos(a),2);
      const row=Math.floor(i/cols), col=i%cols;
      // Pulse vertically. The horizontal positions never drift with the golden flock.
      pose.position.set(1.22*(col-(cols-1)/2),.105*sin(a-.65)+.16*sin(2.4*i),1.16*(row-(rows-1)/2)).multiplyScalar(length);
      pose.scale.set(1-.15*close,1+.21*close,1-.15*close).multiplyScalar(length);
      pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);
    }
    mesh.instanceMatrix.needsUpdate=true;
  }
  Object.assign(node.userData,{update,count,length,inspect:()=>({kind:"moonjelly",latin:"Aurelia sp.",count,length,draws:1,triangles:g.index.count/3*count}),
    dispose(){mesh.dispose();g.dispose();m.dispose();}});
  update(0);
  return node;
}
