// Draw each habitat as one static mesh behind the swimming plane. The glass
// and the swim spots use the same fractions, including on shorter phones.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { paint } from "./palette.mjs?v=kid49";

export function habitatFloor(kind) {
  const rock = kind === "rock", { rock: rockTone, haze, kelp: kelpTone, pebble } = paint.tank;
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
      const tone = kelpTone[j+2];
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
  function surf() {
    // Breakers taper away from the exposed rock. Keep open water above
    // the lower shelf to the right, where the small school circles.
    stone(.08,.74,.36,.52,-3.6,haze[1]);
    stone(.94,.83,.45,.32,-3.5,haze[1]);
    stone(.73,.877,.47,.28,-2.54,rockTone[4]);
    stone(.92,.683,.34,.16,-1.88,rockTone[5],-.12);
    stone(.975,.566,.235,.092,-1.3,rockTone[7]);
    kelp(.968,.557,.133,-.83);
    stone(.072,.763,.236,.42,-2.6,rockTone[2]);
    stone(-.07,.482,.251,.292,-2.23,rockTone[4]);
    stone(.019,.302,.222,.102,-1.8,rockTone[5],.11);
    stone(.052,.854,.493,.172,-1.56,rockTone[4],.12);
    stone(.045,.974,.402,.139,-1.26,rockTone[2]);
    kelp(.051,.281,.21,-1.31);
    kelp(.098,.76,.379,-1.06);
    kelp(.428,.81,.173,-.99);
    kelp(.8,.997,.206,-.74);
    for (let i=0;i<16;i++) {
      const x=random(), r=.044+random()*.082;
      stone(x,1.019-r*.37,r,r*.66,-.65,i%2?rockTone[3]:rockTone[4]);
    }
    kelp(.14,1.02,.193,-.4);
    kelp(.966,1.04,.34,-.38);
    for (const [x,y,length,thickness] of [
      [-.01,.234,.52,.027],[.18,.196,.45,.01],[.41,.144,.46,.009],
      [.008,.319,.4,.014],[.19,.348,.33,.006],[.61,.485,.4,.012],
      [.496,.512,.373,.006],[.056,.136,.279,.007],
    ]) {
      let prev;
      for (let i=0;i<=28;i++) {
        const t=i/28, u=x+t*length;
        const v=y+.012*Math.sin(20*u+9*y)+.007*Math.cos(30*u)-t*.038;
        const pair=[[u,v,-.36],[u,v+Math.sin(t*Math.PI)*thickness,-.36]];
        if (prev) {
          tri(prev[0],prev[1],pair[0],paint.foam);
          tri(prev[1],pair[0],pair[1],paint.foam);
        }
        prev=pair;
      }
    }
  }
  function deep() {
    // Leave the top third unbroken. A foreground lip and a roof frame
    // the dark crevice on the right, below the sunlit island shelf.
    stone(.27,.95,.408,.405,-4.2,haze[0]);
    stone(.042,.74,.283,.422,-3.87,haze[0]);
    stone(.04,.82,.286,.297,-3.1,rockTone[2]);
    stone(.161,.684,.326,.089,-2.24,rockTone[5],.09);
    stone(-.042,.528,.206,.165,-1.84,rockTone[4],-.21);
    stone(-.06,.38,.181,.083,-1.41,rockTone[6]);
    kelp(.048,.4,.139,-1.1);
    kelp(.107,.68,.135,-1.1);
    stone(.79,.8,.408,.328,-2.88,rockTone[0]);
    stone(.942,.485,.388,.115,-2.15,rockTone[3],.12);
    stone(.92,.418,.202,.083,-1.82,rockTone[4]);
    stone(.539,.713,.102,.182,-1.75,rockTone[3],-.12);
    stone(.996,.693,.126,.283,-1.68,rockTone[2],.23);
    stone(.755,.987,.417,.11,-1.2,rockTone[2],-.09);
    stone(.404,.894,.186,.143,-.88,rockTone[3]);
    stone(.167,.967,.285,.104,-.69,rockTone[2]);
    stone(.924,.98,.209,.156,-.59,rockTone[1]);
    kelp(.981,.497,.146,-1.4);
    kelp(.047,1.018,.226,-.38);
    kelp(.399,.855,.131,-.38);
    kelp(.975,.958,.215,-.35);
  }
  function seabed() {
    const sand = new T.Color(paint.tank.sand), blue = new T.Color(paint.beds[1][1]);
    const bed = (x, y) => [x, .39 + .67 * y + .04 * Math.sin(4.8 * x), -4 + y * 3.5];
    for (let i = 0; i < 20; i++) for (let j = 0; j < 14; j++) {
      const x = i / 20, u = (i + 1) / 20, y = j / 14, v = (j + 1) / 14;
      const tone = blue.clone().lerp(sand, Math.min(1, y * 1.48))
        .multiplyScalar(.94 + .055 * random());
      tri(bed(x,y), bed(u,y), bed(u,v), tone);
      tri(bed(x,y), bed(u,v), bed(x,v), tone);
    }
    for (let row = 0; row < 12; row++) {
      let before;
      for (let i = 0; i <= 24; i++) {
        const x = i / 24, y = .13 + row * .075 + .017 * Math.sin(x * 13 + row * .97);
        const a = bed(x, y), b = bed(x, y + .012 * Math.sin(Math.PI * x));
        a[2] += .012;
        b[2] += .012;
        if (before) {
          const tone = blue.clone().lerp(sand, Math.min(1, y * 1.48)).multiplyScalar(1.13);
          tri(before[0], before[1], a, tone);
          tri(before[1], b, a, tone);
        }
        before = [a, b];
      }
    }
    for (const [x,y,w,h] of [[.02,.64,.11,.06],[.86,.45,.18,.08],[.73,.49,.11,.055],[.95,.89,.072,.043]])
      stone(x,y,w,h,-1.2,rockTone[3]);
  }
  function shallows() {
    // Curving sand fading towards the far end of the channel.
    const bank = x => rock ? .77+.024*Math.sin(x*5) : .265+.19*(x-.46)**2+.012*Math.sin(18*x);
    const bed = (x,u) => [x,bank(x)*(1-u)+1.05*u+.009*Math.sin(x*10+u*16),-3.5+u];
    for(let i=0;i<20;i++) for(let j=0;j<15;j++){
      const x=i/20,v=(i+1)/20,u=j/15,t=(j+1)/15;
      const tone = new T.Color(rock?paint.tank.sandShade:paint.surface).lerp(new T.Color(paint.sand),Math.min(1,u*1.68+.01)).multiplyScalar(.95+random()*.07);
      tri(bed(x,u),bed(v,u),bed(v,t),tone);
      tri(bed(x,u),bed(x,t),bed(v,t),tone);
    }
    for(let i=0;i<112;i++){
      const x=random(), y=bank(x)+(1-bank(x))*random(), r=(.005+random()*.014)*y;
      stone(x,y,r,r*.42,-2.39, i%3?pebble[0]:pebble[1]);
    }
    if(rock) {
      // A projecting slab on the left, a dark notch framed by two basalt
      // pillars on the right. Both openings stay behind the fish.
      stone(.087,.51,.258,.356,-3.84,haze[0]);
      stone(.015,.54,.134,.42,-2.02,rockTone[3]);
      stone(-.03,.285,.31,.205,-1.64,rockTone[4],-.18);
      stone(.142,.179,.364,.141,-1.15,rockTone[5],.12);
      stone(.021,.117,.209,.081,-.87,rockTone[5]);
      stone(.81,.55,.31,.36,-2.13,rockTone[1]);
      stone(.786,.46,.23,.358,-1.84,rockTone[2]);
      stone(.59,.55,.094,.285,-1.47,rockTone[4],-.12);
      stone(.546,.71,.104,.159,-1.08,rockTone[3],.2);
      stone(.96,.524,.136,.38,-1.41,rockTone[3]);
      stone(.816,.18,.261,.106,-1.15,rockTone[4],-.14);
      stone(.636,.217,.079,.101,-.87,rockTone[5]);
      stone(.965,.15,.147,.113,-.83,rockTone[4]);
      for (const x of [.03,.1,.19,.35,.49,.87,.98])stone(x,.824+random()*.023,.068,.042+random()*.058,-1.2,rockTone[4]);
      stone(.436,.758,.056,.055,-2.29,rockTone[4]);
      kelp(.448,.778,.165,-1.81);
      kelp(.051,.871,.291,-.66);kelp(.356,.833,.136,-.7);kelp(.951,.879,.266,-.62);
    } else {
      for(const side of [-1,1]){
        for(let i=0;i<11;i++){
          const t=i/10, y=.312+t*.68, r=.065+t*.105;
          const x=.46+.035*Math.sin(t*6.3)+side*(.164+t*.448+.023*Math.sin(t*8));
          stone(x+side*.15,y,.206,.06+.078*t,-2.11,rockTone[4]);
          stone(x,y,r,r*.68,-1.61,i%2?rockTone[5]:rockTone[5],.25*side);
          for(let j=0;j<5;j++){
            const k=(.02+.035*random())*(.45+t);
            stone(x-side*(r*.78+random()*.099),y+random()*.062,k,k*.67,-1.3-j*.044,j%3?rockTone[6]:rockTone[7]);
          }
        }
      }
      kelp(.11,.429,.163,-.83);kelp(.052,.767,.234,-.9);
      kelp(.94,.57,.278,-.84);kelp(.846,.783,.125,-.94);
    }
    for(const [x,y,w,h] of [[.02,1,.21,.11],[.161,.981,.094,.056],[.93,1,.17,.1],[.773,1,.051,.036]])
      stone(x,y,w,h,-.62,rockTone[3]);
    kelp(.09,1.04,.205,-.39);kelp(.955,1.04,.236,-.39);
    // Distant basalt behind the opening and a seam of light at the surface.
    if (rock) {
      stone(.38,.77,.22,.199,-4.16,haze[1]);
      stone(.421,.775,.118,.086,-3.85,haze[0]);
    } else {
      stone(.2,.285,.18,.077,-4,haze[2]);
      stone(.883,.272,.26,.109,-4,haze[2]);
    }
  }
  if (kind === "surf") surf();
  else if (kind === "deep") deep();
  else if (kind === "seabed") seabed();
  else shallows();
  basalt.dispose();
  const mesh = new T.BufferGeometry();
  mesh.setAttribute("position",new T.Float32BufferAttribute(points,3));
  mesh.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  return new T.Mesh(mesh,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
}
