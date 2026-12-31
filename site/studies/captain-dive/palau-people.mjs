// Import this module with sceneModule when the scene needs people. Both factories are synchronous.
import { strokes, turnChest } from "./palau-people-motion.mjs?v=kid70";
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid70";
import { createVillager } from "./yaeyama4-villager.mjs?v=kid70";
import { createStance } from "./people-stance.mjs?v=kid70";
import { T } from "./yaeyama-view.mjs?v=kid70";
import { CAPTAIN } from "./reef-motion.mjs?v=kid70";
import { PEOPLE, makeBasket } from "./palau-people-clothes.mjs?v=kid70";
import { dressed, lengthen } from "./ningaloo-people-clothes.mjs?v=kid70";

const asset=await new GLTFLoader().loadAsync(new URL("../faceted-habitat/assets/nagi-rigged.glb?v=kid70",import.meta.url).href);
const { sin }=Math;
const shapes=new Map();
function shapeOf(who) {
  if (!shapes.has(who)) { let source; asset.scene.traverse(o=>{if(o.isSkinnedMesh) source=o;}); shapes.set(who,dressed(source,PEOPLE[who])); }
  return shapes.get(who);
}
const gestures={
  shade:[[-.40,.81,.49],[.23,.92,.38],[.95,.05,.22]],
  sky:[[-.64,.73,.29],[-.39,.86,.33],[-.28,.9,.32]],
  water:[[-.65,-.53,.73],[-.47,-.62,.77],[-.42,-.67,.73]],
  point:[[-.43,-.06,.91],[-.14,.02,1],[-.1,.04,1]],
};
// How each stands (people-stance.mjs). Sils is of the captain's age and stands as freely as he does, the other foot ahead; the grandmother is quiet, her
// feet close together, and breathes slowly. Beside him no two of the three move in one beat.
const EASE={ sils:{loose:.95,legs:.8,mirror:true,wait:2.3,slow:1.06}, grandma:{loose:.68,legs:.28,wait:5.4,slow:1.22} };
const alias={pointSky:"sky",pointWater:"water","point-sky":"sky","point-water":"water"};

// `clips`: those of the captain, for whoever swims. The pose "swim" then takes `time`, that of the stroke.
export const makeSils=(clips)=>person(false,clips);
export const makeGrandma=()=>person(true);

function person(adult,clips) {
  const who=adult?"grandma":"sils", root=new T.Group(), base=createVillager(asset,{who:4,stance:createStance(EASE[who])}), rig=base.userData, bones=rig.bones;
  const unit=CAPTAIN.height*PEOPLE[who].tall;
  root.name=adult?"할머니":"실스";
  root.add(base);base.scale.setScalar(unit/rig.height);
  let skin;
  base.traverse(o=>{if(o.isSkinnedMesh) skin=o;});
  skin.geometry.dispose();
  skin.geometry=shapeOf(who).clone();
  lengthen(skin,PEOPLE[who].arms);
  const basket=adult && makeBasket();
  if (basket) {root.add(basket);basket.scale.setScalar(unit);}
  const from=new T.Vector3(), to=new T.Vector3(), target=new T.Vector3();
  const delta=new T.Quaternion(), parent=new T.Quaternion(), turn=new T.Quaternion();
  const aim=(a,b,dir,weight)=>{
    a.getWorldPosition(from); b.getWorldPosition(to);
    target.set(...dir).applyQuaternion(turn).normalize();
    delta.setFromUnitVectors(to.sub(from).normalize(),target);
    a.getWorldQuaternion(parent);
    delta.multiply(parent);
    a.parent.getWorldQuaternion(parent).invert();
    a.quaternion.slerp(delta.premultiply(parent),weight);
    a.updateWorldMatrix(false,true);
  };
  const arm=(s,[upper,lower,hand],weight)=>{
    aim(bones["upperarm_"+s],bones["lowerarm_"+s],upper,weight);
    aim(bones["lowerarm_"+s],bones["hand_"+s],lower,weight);
    aim(bones["hand_"+s],bones["middle_01_"+s],hand,weight);
  };
  const gesture=gestures.shade.map(p=>p.slice()), swim=clips && strokes(bones,clips), Y=new T.Vector3(0,1,0);
  let time=0,nod=0,weight=0,lift=0,point=0,aside=0,chest=0,swims=false;
  function update(dt,state="stand") {
    const s=typeof state==="string"?{pose:state}:state;
    const pose=alias[s.pose]??s.pose??"stand", step=Math.min(.1,dt), blend=1-Math.exp(-9*step);
    time+=step;
    if (pose==="swim") {
      // In the water the origin is at the hips. The finger for pointing is kept in.
      if (!swims) base.children[0].position.set(0,0,0);
      swims=true;
      swim.draw(s.time,s.look);
      bones.index_01_r.scale.setScalar(.01);
      return;
    }
    if (swims) {swim.drop();swims=false;}
    const next=Object.hasOwn(gestures,pose)?gestures[pose]:null;
    lift+=((pose==="shade"?1:0)-lift)*blend;
    point+=((next && pose!=="shade"?1:0)-point)*blend;
    weight+=((next?1:0)-weight)*blend;
    if (next) for (let i=0;i<3;i++) for(let j=0;j<3;j++)
      gesture[i][j]+=(next[i][j]-gesture[i][j])*(weight<.12?1:blend);
    const pitch=s.nod??(pose==="water" ? .31 : pose==="sky" ? -.29 : pose==="shade" ? -.057 : 0);
    nod+=(T.MathUtils.clamp(pitch,-.45,.53)-nod)*blend;
    // The shoulders go a little of the way with the head. `aside`: how far beside the way he stands he points.
    const look=T.MathUtils.clamp(s.look??0,-1.2,1.2);
    aside+=((s.aside??0)-aside)*(weight<.12?1:blend);
    rig.update(dt,{pose,look:look*.84});
    chest+=(look*.16-chest)*(1-Math.exp(-5*step));
    turnChest(base,bones,chest);
    bones.Head.rotateX(nod);
    base.updateWorldMatrix(true,true);base.getWorldQuaternion(turn).multiply(parent.setFromAxisAngle(Y,aside));
    // Raise the shoulder as the palm reaches the brow, leaving both eyes visible.
    if (lift>.001) aim(bones.clavicle_r,bones.upperarm_r,[-.806,.565,-.17],lift);
    bones.index_01_r.scale.setScalar(Math.max(.01,point));
    if (weight>.001) arm("r",gesture,weight);
    base.getWorldQuaternion(turn);
    if (basket) {
      arm("l",[[.66,-.72,.22],[.62,-.40,.68],[.06,-1,.08]],1);
      from.lerpVectors(bones.hand_l.getWorldPosition(from),bones.middle_01_l.getWorldPosition(to),.75);
      basket.position.copy(root.worldToLocal(from));
      basket.rotation.z=.046*sin(time*1.8);
    }
  }
  const triangles=skin.geometry.index.count/3+(basket?basket.geometry.attributes.position.count/3:0);
  Object.assign(root.userData,{
    bones,height:unit*(adult ? .91 : .93),update,
    inspect:()=>({kind:who,draws:adult?2:1,triangles}),
    dispose(){
      rig.dispose();
      if(basket){basket.geometry.dispose();basket.material.dispose();}
    },
  });
  update(0);
  return root;
}
