// Sils and Grandma, dressed on the body of Nagi's model with the tools of the Ningaloo people: the same cheeks, chin and ears as the other friends,
// told apart by the skin, the brows, the breadth of the cheeks and new hair. Their colours follow the talking pictures.
import { T } from "./yaeyama-view.mjs?v=kid77";
import { paint as P } from "./palette.mjs?v=kid77";
import { meshBuilder } from "./far-mesh.mjs?v=kid77";
import { brim, ease, folded, hairline, lathe, lock, mass, mix, setHat } from "./ningaloo-people-clothes.mjs?v=kid77";

const color = tint => new T.Color(tint);
const fabric = P.okinawaLife;
const straw = color(fabric.goatfish.back).lerp(color(P.bedSand),.55);
const trim = P.lantern.brass;
const ink = color(fabric.goatfish.ink).lerp(color(P.text),.43);
const warm = share => color(P.dinghy.belly).lerp(color(fabric.parrot.plain.face),share);

function person(skin, hair, shirt, sleeve, pants, more) {
  return { skin, ear:skin.clone().multiplyScalar(.80), hair, ink:color(P.text).multiplyScalar(.35), mouth:skin.clone().multiplyScalar(.46),
    top:shirt, topLow:sleeve, legs:pants, waist:pants, cuff:sleeve, shoe:sleeve, sock:pants, sole:color(P.okinawa.wet), ...more };
}
const swim = color(P.kelp[2]).lerp(color(P.mint),.29), teal = color(fabric.clam.lips[1].deep).lerp(color(P.kelp[2]),.22);
const wool = P.palauPeople.grandma, jersey = color(wool.top);
export const PEOPLE = {
  // The swim top has a pale body, and dark sleeves that begin at the collar.
  sils:person(warm(.49),ink.clone().multiplyScalar(.42),swim,teal,color(P.den.mouth),{
    tall:1.075, head:1, brow:ink.clone().multiplyScalar(.30), collar:color(P.sand), sleeves:teal, raglan:teal, face:boy, haired:curly }),
  grandma:person(warm(.35),ink.clone().multiplyScalar(.62),jersey,color(wool.topLow),color(P.den.mouth).multiplyScalar(.69),{
    tall:1.27, head:.90, brow:ink.clone().multiplyScalar(.75), sleeves:jersey, arms:1.18, face:elder, haired:swept, hatted:sunHat, extra:lines }),
};

// `v` is a corner of Nagi's face, and `key` the colour that tells which part of it.
const near = (x, at, wide) => Math.max(0,1-((x-at)/wide)**2);
const BROW = "3d2f2a", EYE = "33261f", MOUTH = "8a4527";
// Broad cheeks and jaw, wider eyes, and thick level brows close above them.
function boy(v, key) {
  if (key===BROW) { v.y=.8215+(v.y-.8245)*1.12+.10*(Math.abs(v.x)-.047); v.x+=(v.x-.047*Math.sign(v.x))*.16; v.z+=.0006; }
  if (key===EYE) v.x+=(v.x-.0465*Math.sign(v.x))*.16;
  if (key===MOUTH) { v.x*=.92; v.y=.731+(v.y-.731)*.6; }
  v.x*=1+.030*near(v.y,.722,.045)-.02*near(v.y,.85,.05);
  v.y-=.008*(1-ease(.69,.74,v.y));
}
// Full low cheeks under a narrower brow, smaller eyes, larger ears and a wide smile.
function elder(v, key) {
  if (key===BROW) { v.y=.8130+(v.y-.8245)*.90-.20*(Math.abs(v.x)-.047); v.z+=.0008; }
  if (key===EYE) { v.y=.785+(v.y-.785)*.76; v.x+=(v.x-.0465*Math.sign(v.x))*-.08; }
  if (key===MOUTH) { v.y=.732+(v.y-.732)*1.15; v.x*=1.28; v.z-=.0022*near(Math.abs(v.x),.03,.02); }
  if (Math.abs(v.x)>.105 && v.z<.03) { v.y=.757+(v.y-.757)*1.12; v.x*=1.02; }
  else v.x*=1+.042*near(v.y,.712,.036)-.035*ease(.765,.84,v.y);
}

// One mass of short curls, high on the head, with a clear hairline round the ears.
function curly(add, look) {
  const line = hairline([[0,.852],[.66,.850],[.92,.830],[1.16,.790],[1.36,.778],[1.52,.806],[2.02,.804],[2.24,.758],[2.55,.716],[Math.PI,.706]]);
  const [shape,deep] = mass({ lumps:3, fine:4, high:.030, seed:5, line, thick:over=>mix(.013,.026,ease(0,.05,over)) });
  const light = look.hair.clone().multiplyScalar(1.6), dark = look.hair.clone().multiplyScalar(.62), tone = color();
  add(shape,(m,i,j)=>deep(i,j)<0 ? look.skin : tone.lerpColors(light,dark,ease(.05,.75,deep(i,j))),"Head",true);
}
// Grey hair under the hat: parted at one side, swept over the brow and the temples, and drawn down in broad locks behind the ears to the neck.
function swept(add, look) {
  const line = hairline([[0,.846],[.6,.842],[.9,.812],[1.14,.778],[1.34,.772],[1.54,.806],[2.02,.803],[2.24,.752],[2.6,.706],[Math.PI,.700]]);
  const grey = color(P.chalk[2]).lerp(look.hair,.42).lerp(color(P.okinawaKume.seam),.16), soft = look.hair.clone().lerp(grey,.40);
  const [shape,deep] = mass({ lumps:2, fine:5, high:.020, comb:11, seed:2, line, pressed:()=>.842, thick:()=>.021 });
  const tone = color();
  add(shape,(m,i,j)=>deep(i,j)<0 ? look.skin : tone.lerpColors(soft,look.hair,ease(.25,.85,deep(i,j))),"Head",true);
  // [from, to, width, shade], each place [angle, height].
  for (const [a,b,w,tint] of [
    [[.42,.848],[-.34,.832],.052,grey], [[.10,.848],[-.86,.818],.056,soft], [[.46,.848],[.90,.822],.056,grey],
    [[-.62,.846],[-1.26,.772],.058,grey], [[.74,.846],[1.26,.768],.056,soft],
  ]) add(lock(a,b,w,{ thick:.014, tip:.30, off:.004 }),tint);
}

// A sun hat of soft straw. Its wide brim droops, and is lifted off the eyes.
function sunHat(add) {
  const TILT=-.13, LIFT=.010;
  const hat = { hat:straw, hatLow:straw.clone().lerp(color(trim),.34) };
  add(setHat(lathe([[0,.952],[.062,.946],[.103,.918],[.126,.868],[.131,.846]],14),TILT,LIFT),folded(hat.hat,hat.hatLow,3));
  add(setHat(lathe([[.122,.876],[.1305,.873],[.1345,.846]],14),TILT,LIFT),trim);
  brim(add,[[.112,.856],[.158,.846],[.202,.826],[.232,.800],[.231,.792],[.200,.816],[.158,.836],[.104,.848]],hat,{ depth:.006, back:TILT, up:LIFT, sides:18 });
}
// One line of a smile beside each corner of the mouth.
function lines(add, look, front) {
  const shade = look.skin.clone().multiplyScalar(.80);
  for (const s of [-1,1]) {
    const row = [[.0375,.7535],[.0425,.746],[.0440,.738],[.0425,.731]].map(([x,y])=>{ const q=[x*look.head*s,.668+(y-.668)*look.head]; return [x*s,y,(front(...q)-.008)/look.head+.008]; }), list=[];
    for (let i=1;i<row.length;i++) {
      const [a,b]=[row[i-1],row[i]], half=k=>.0017*(k===0 || k===row.length-1 ? .3 : 1), at=(q,k,d)=>[q[0]+d*half(k),q[1],q[2]+.0012];
      const [p,q,r,t]=[at(a,i-1,-1),at(a,i-1,1),at(b,i,1),at(b,i,-1)];
      list.push(...p,...r,...q,...p,...t,...r);
    }
    add(new T.BufferGeometry().setAttribute("position",new T.Float32BufferAttribute(list,3)),shade);
  }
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
