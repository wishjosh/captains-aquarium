import { T, corners, livingMaterial } from "../faceted-habitat/yaeyama3-skin.mjs?v=kid64";
import { paint as P } from "./palette.mjs?v=kid64";

const tint = key => ({ value:new T.Color(key) });
const unit = v => T.MathUtils.clamp(v,0,1);

// Foot on y=0, head at +Z. The scene owns the route, the animal contracts along it.
// Lowering the front first lets the last little arch vanish into the actual sand.
export function makeCucumber({length=.19,phase=0}={}) {
  const body=corners(), N=14, steps=26;
  for (let i=0;i<=steps;i++) {
    const z=.5*Math.sin(Math.PI*(i/steps-.5));
    const end=Math.max(0,(Math.abs(z)-.325)/.175);
    const r=.156*Math.sqrt(1-end*end)*(1+.046*Math.sin(48*z))*(1-.085*z);
    for (let j=0;j<N;j++) {
      const a=Math.PI*2*j/N;
      const k=body.put([r*Math.sin(a),.12+r*.91*Math.cos(a),z]);
      if (i) {
        const next=k+1-(j===N-1?N:0);
        if (i>1) body.tri(k-N,next-N,k);
        if (i<steps) body.tri(next-N,next,k);
      }
    }
  }
  const g=body.geometry(), back=P.okinawaLife.parrot.plain;
  const m=livingMaterial({
    name:"palau-sandfish", uniforms:{
      stoneTint:tint(back.back), creamTint:tint(P.bedSand), dashTint:tint(P.text),
    }, shape:"", thin:"false",
    paint:`
      float ridge=r.z*7.6+.068*sin(r.x*24.+r.z*6.);
      float d=abs(fract(ridge+.5)-.5);
      float dash=1.-smoothstep(.042,.125,d+1.3*abs(r.x)*abs(r.x));
      float side=abs(r.x)-.094-.024*cos(r.z*45.);
      col=mix(creamTint,stoneTint,smoothstep(.04,.198,r.y));
      col=mix(col,dashTint,dash*smoothstep(.145,.244,r.y)*(1.-smoothstep(-.032,.024,side)));
      vec2 dots=vec2(r.z*18.,abs(r.x)*15.);
      dots.x+=.42*sin(3.*dots.y);dots.y+=.35*cos(4.*dots.x);
      col=mix(col,creamTint,.55*dot2(fract(dots)-.5,.105));
    `,
  });
  const node=new T.Group(), mesh=new T.Mesh(g,m);
  node.name="어린 해삼"; mesh.name="cucumber"; node.add(mesh);
  mesh.scale.setScalar(length);
  const {position:p,rest:r}=g.attributes;
  p.setUsage(T.DynamicDrawUsage);
  g.boundingSphere.radius=.72;
  let t=phase, bury=0, crawl=0;
  function update(dt,state={}) {
    crawl=unit(state==="crawl" ? 1 : Number(state.crawl??0));
    bury=unit(state.bury??0);
    t+=Math.min(dt,.1)*(1.8+4.6*crawl);
    const flex=.17+.83*crawl;
    for (let i=0;i<p.count;i++) {
      const z=r.getZ(i), wave=Math.sin(t-7.8*z)*flex;
      const x=r.getX(i)*(1+.072*wave)+.048*flex*Math.sin(t*.74+5.8*z)+.118*z*z;
      const y=Math.max(0,r.getY(i)*(1+.115*wave)-.015);
      p.setXYZ(i,x,y,z+.032*flex*Math.cos(t-7.8*z));
    }
    p.needsUpdate=true;
    mesh.rotation.x=.26*Math.sin(Math.PI*bury);
    mesh.position.y=-.34*bury*length;
    mesh.visible=bury<1;
  }
  Object.assign(node.userData,{
    update,length,inspect:()=>({kind:"cucumber",latin:"Holothuria scabra",length,crawl,bury,draws:1,triangles:g.index.count/3}),
    dispose(){g.dispose();m.dispose();},
  });
  update(0);
  return node;
}
