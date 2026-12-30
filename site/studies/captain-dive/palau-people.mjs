// Import this module with sceneModule when the scene needs people. Both factories are synchronous.
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid62";
import { createVillager } from "./yaeyama4-villager.mjs?v=kid62";
import { T } from "./yaeyama-view.mjs?v=kid62";
import { CAPTAIN } from "./reef-motion.mjs?v=kid62";
import { outfit, makeBasket } from "./palau-people-clothes.mjs?v=kid62";

const asset=await new GLTFLoader().loadAsync(new URL("../faceted-habitat/assets/nagi-rigged.glb?v=kid62",import.meta.url).href);
const { sin, PI }=Math;
const gestures={
  shade:[[-.38,.779,.521],[.20,.831,.537],[.96,.072,.18]],
  sky:[[-.64,.73,.29],[-.39,.86,.33],[-.28,.9,.32]],
  water:[[-.65,-.53,.73],[-.47,-.62,.77],[-.42,-.67,.73]],
  point:[[-.43,-.06,.91],[-.14,.02,1],[-.1,.04,1]],
};
const alias={pointSky:"sky",pointWater:"water","point-sky":"sky","point-water":"water",swim:"glide"};

export const makeSils=()=>person(false);
export const makeGrandma=()=>person(true);

function person(adult) {
  const root=new T.Group(), base=createVillager(asset,{who:4}), rig=base.userData, bones=rig.bones;
  const unit=CAPTAIN.height*(adult?1.27:1.075);
  root.name=adult?"할머니":"실스";
  root.add(base);base.scale.setScalar(unit/rig.height);
  let skin;
  base.traverse(o=>{if(o.isSkinnedMesh) skin=o;});
  outfit(skin,adult);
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
  const gesture=gestures.shade.map(p=>p.slice());
  let time=0,glide=0,nod=0,weight=0,lift=0,point=0;
  function update(dt,state="stand") {
    const s=typeof state==="string"?{pose:state}:state;
    const pose=alias[s.pose]??s.pose??"stand", step=Math.min(.1,dt), blend=1-Math.exp(-9*step);
    time+=step;
    const next=Object.hasOwn(gestures,pose)?gestures[pose]:null;
    lift+=((pose==="shade"?1:0)-lift)*blend;
    point+=((next && pose!=="shade"?1:0)-point)*blend;
    weight+=((next?1:0)-weight)*blend;
    if (next) for (let i=0;i<3;i++) for(let j=0;j<3;j++)
      gesture[i][j]+=(next[i][j]-gesture[i][j])*(weight<.12?1:blend);
    glide+=((pose==="glide"?1:0)-glide)*blend;
    const pitch=s.nod??(pose==="water" ? .31 : pose==="sky" ? -.29 : pose==="shade" ? -.057 : 0);
    nod+=(T.MathUtils.clamp(pitch,-.45,.53)-nod)*blend;
    // Turn the standing body around its centre to lie face down, head toward +Z.
    base.rotation.x=glide*PI/2;
    base.position.set(0,unit*glide*.009*sin(2*time),-unit*.47*sin(base.rotation.x));
    rig.update(dt,{pose,look:s.look??0});
    bones.Head.rotateX(nod-glide*.48);
    base.updateWorldMatrix(true,true);base.getWorldQuaternion(turn);
    // Raise the shoulder as the palm reaches the brow, leaving both eyes visible.
    if (lift>.001) aim(bones.clavicle_r,bones.upperarm_r,[-.806,.565,-.17],lift);
    bones.index_01_r.scale.setScalar(Math.max(.01,point));
    if (weight>.001) arm("r",gesture,weight);
    if (glide>.001) for (const [side,sign] of [["l",1],["r",-1]]) {
      arm(side,[[sign*.7,.84,.12],[sign*.23,1,.035],[-sign*.08,.98,.02]],glide);
      bones["thigh_"+side].rotateX(sign*.12*glide*sin(time*5));
    }
    if (basket) {
      arm("l",[[.58,-.81,.23],[.56,-.65,.52],[.06,-1,.08]],1);
      from.lerpVectors(bones.hand_l.getWorldPosition(from),bones.middle_01_l.getWorldPosition(to),.75);
      basket.position.copy(root.worldToLocal(from));
      basket.rotation.z=.046*sin(time*1.8);
    }
  }
  const triangles=skin.geometry.index.count/3+(basket?basket.geometry.attributes.position.count/3:0);
  Object.assign(root.userData,{
    bones,height:unit*(adult ? .91 : .93),update,
    inspect:()=>({kind:adult?"grandma":"sils",draws:adult?2:1,triangles}),
    dispose(){
      rig.dispose();
      if(basket){basket.geometry.dispose();basket.material.dispose();}
    },
  });
  update(0);
  return root;
}
