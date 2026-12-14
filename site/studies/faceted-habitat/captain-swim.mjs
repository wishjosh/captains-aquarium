import * as T from './runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1';
import {createCaptain} from './runtime/pirate.js?v=adventurer1';
import {damp,clamp} from './core.mjs';
import {fitCaptainEquipment} from './captain-equipment.mjs?v=adventurer3';
import {DepthPose} from './depth-pose.mjs?v=2026-11-02-stroke-1';
import {strokePose,STROKE_PERIOD,travelPitch,PULLOUT,pulloutAngles,approachAngles,backHand,captainPose,CAPTAIN_PERIOD} from './stroke-cycle.mjs?v=2026-11-02-stroke-1';
import {TurnStroke,turnArm} from './turn-stroke.mjs?v=2026-11-02-turn-1';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
// PolyOne's rounded leg ends are weighted entirely to LowerLeg. Use the existing
// vertex rings as foot and toe, retaining the bind silhouette and all 21 bones.
function bindStickFeet(mesh,bones){
 const {boneInverses,bones:joints}=mesh.skeleton;
 const {position,skinIndex,skinWeight}=mesh.geometry.attributes;
 for(const side of ['L','R']){
  const shin=joints.indexOf(bones['LowerLeg'+side]);
  const foot=joints.indexOf(bones['Foot'+side]),toe=joints.indexOf(bones['Toe'+side]);
  // This rig's bind axes are aligned with the mesh. Place pivots inside the leg.
  const knee=V().setFromMatrixPosition(boneInverses[shin]).negate();
  const ankle=V(knee.x,.172,.018),ball=V(knee.x,.072,.017);
  joints[foot].position.subVectors(ankle,knee);
  joints[toe].position.subVectors(ball,ankle);
  boneInverses[foot].setPosition(ankle.negate());
  boneInverses[toe].setPosition(ball.negate());
  for(let i=0;i<position.count;i++){
   if(skinIndex.getX(i)!==shin||position.getY(i)>.20)continue;
   const y=position.getY(i);
   const heel=T.MathUtils.smoothstep(y,.107,.209);
   const tip=1-T.MathUtils.smoothstep(y,.036,.108);
   skinIndex.setXYZW(i,shin,foot,toe,0);
   skinWeight.setXYZW(i,heel,1-heel-tip,tip,0);
  }
 }
 skinIndex.needsUpdate=skinWeight.needsUpdate=true;
}
export class Swimmer{
 constructor(asset,scene,floor=()=>-Infinity,fitEquipment=fitCaptainEquipment){
  this.floor=floor;this.source=asset.parser?.json.asset.extras?.author || 'original captain rig';
  this.actor=createCaptain(asset);this.actor.userData.controller.update(0,false);this.root=new T.Group();this.tilt=new T.Group();this.root.add(this.tilt);this.tilt.add(this.actor);this.actor.position.y=-1.06;scene.add(this.root);this.bones={};this.actor.traverse(n=>{if(n.isBone)this.bones[n.name]=n;});
  this.stick=!!this.actor.getObjectByName('SM_StickMan');
  if(this.stick)bindStickFeet(this.actor.getObjectByName('SM_StickMan'),this.bones);
  this.period=this.stick?STROKE_PERIOD:CAPTAIN_PERIOD;
  this.pose=this.stick?strokePose:captainPose;
  this.autoLook=new URLSearchParams(globalThis.location?.search).get('look')==='auto';
  this.base=Object.values(this.bones).map(b=>[b,b.position.clone(),b.quaternion.clone()]);this.depthPose=new DepthPose(this.period);this.turnStroke=new TurnStroke();this.turn={signed:0,amount:0,phase:0};this.depth={rise:0,sink:0,amount:0,blend:0};this.phase=0;this.look=0;this.approach=0;this.stand=0;this.back=0;this.pushAge=0;this.pushing=false;this.stroke=this.pose(0);this.swimAmount=0;this.lean=.16;this.bank=0;this.lastHands={};this.equipment=fitEquipment?.(this) ?? {report: () => ({})};
  if(this.stick){
   const mesh=this.actor.getObjectByName('SM_StickMan');
   mesh.material.color.set('#c9cfd1');mesh.material.roughness=.9;mesh.material.metalness=0;
   // Keep the hidden crown transform for the air bubble.
   for(const node of [this.equipment.motor,this.equipment.perch])if(node)node.visible=false;
   this.actor.traverse(n=>{if(/^Weapon_|^Ernest/.test(n.name))n.visible=false;});
   this.shoulder=this.shoulderCenter();
  }
 }
 shoulderCenter(){
  const {UpperArmL:l,UpperArmR:r,Hips:h}=this.bones;
  return h.parent.worldToLocal(l.getWorldPosition(V()).lerp(r.getWorldPosition(V()),.5));
 }
 pulloutBody(dt,w,pose,depth,turn){
  const l=PULLOUT.look;
  const periodic=this.autoLook && w.time%l.every>=l.every-l.hold;
  this.look=damp(this.look,periodic?1:depth.rise,Math.LN2/l.halfLife,dt);
  const a=pulloutAngles(pose,this.look),m=this.swimAmount*(1-this.stand)*(1-this.back);
  if(this.approach>0){
   const small=approachAngles(w.time,this.look);
   for(const key in a)a[key]=T.MathUtils.lerp(a[key],small[key],this.approach);
  }
  const {Hips:h,Abdomen:b,Torso:t,Neck:n,Head:head}=this.bones;
  // In tilt space +Y is forward and +Z is down. Subtract the parent's absolute pitch.
  h.rotation.set(-a.pelvis*m,0,0);
  b.rotation.set((a.pelvis-a.waist)*m,0,0);
  t.rotation.set((a.waist-a.chest)*m+.12*Math.max(0,depth.dive-depth.trail),-w.turnRate*.06,0);
  n.rotation.set((a.chest-a.neck)*m,-turn.signed*.06,0);
  head.rotation.set(-a.head*m,-turn.signed*.08,0);
  // Anchor the shoulders in rig space, leaving only the small heave of the reference.
  const correction=this.shoulder.clone().sub(this.shoulderCenter());
  correction.z+=a.heave*1.74*m;
  h.position.add(correction);
  return a;
 }
 pulloutLeg(side,a,w,active,depth){
  const s=side==='L'?1:-1,m=this.swimAmount*(1-this.stand)*(1-this.back);
  const upper=this.bones['UpperLeg'+side],lower=this.bones['LowerLeg'+side];
  const foot=this.bones['Foot'+side],toe=this.bones['Toe'+side];
  // The mesh is straight in bind space, though the knee pivot is offset forward.
  const back=PULLOUT.back,step=s*Math.sin(w.time*2*Math.PI*back.rate);
  const pitch=(a.pelvis-a.thigh)*m+.12*(1-active)+this.back*(step*back.thigh-.2)+
    w.turnRate*s*.06+(depth.trail-depth.dive)*.65;
  upper.rotation.set(pitch,0,s*(.035*(1-m)+m*a.spread),'ZXY');
  lower.rotation.set((a.thigh-a.calf)*m+.22*(1-active)+this.back*back.knee*(1+step)*.5,0,0);
  foot.rotation.set((a.calf-a.foot)*m,0,s*a.turnout*m,'ZXY');
  toe.rotation.set((a.foot-a.toe)*m,0,0);
 }
 approachTarget(w){
  const a=PULLOUT.approach,b=w.buoy;
  if(!this.stick||!b)return 0;
  const dx=b[0]-w.position[0],dz=b[1]-w.position[2],d=Math.hypot(dx,dz);
  const speed=Math.hypot(w.velocity[0],w.velocity[2]);
  const toward=d<a.hold||speed<.05?1:T.MathUtils.smoothstep((w.velocity[0]*dx+w.velocity[2]*dz)/(speed*d),a.aim[0],a.aim[1]);
  return (1-T.MathUtils.smoothstep(d,a.near,a.far))*toward;
 }
 aim(bone,from,to){const q=bone.getWorldQuaternion(new T.Quaternion()),parent=bone.parent.getWorldQuaternion(new T.Quaternion());const delta=new T.Quaternion().setFromUnitVectors(from.normalize(),to.normalize());bone.quaternion.copy(parent.invert().multiply(delta).multiply(q));this.root.updateMatrixWorld(true);}
 arm(side,target,pole){const upper=this.bones['UpperArm'+side],lower=this.bones['LowerArm'+side],tip=this.bones['Middle1'+side];if(!upper||!lower||!tip)return;
  const a=upper.getWorldPosition(V()),b=lower.getWorldPosition(V()),c=tip.getWorldPosition(V()),l1=a.distanceTo(b),l2=b.distanceTo(c);const direction=target.clone().sub(a),d=clamp(direction.length(),Math.abs(l1-l2)+.02,l1+l2-(this.stick ? .0005 : .02));direction.normalize();const end=a.clone().addScaledVector(direction,d),along=(l1*l1-l2*l2+d*d)/(2*d),height=Math.sqrt(Math.max(0,l1*l1-along*along));const bend=pole.clone().sub(a);bend.addScaledVector(direction,-bend.dot(direction)).normalize();const elbow=a.clone().addScaledVector(direction,along).addScaledVector(bend,height);
  this.aim(upper,b.sub(a),elbow.clone().sub(a));const now=lower.getWorldPosition(V());this.aim(lower,tip.getWorldPosition(V()).sub(now),end.clone().sub(now));this.lastHands[side]=tip.getWorldPosition(V()).toArray();
 }
 update(dt,w){
  for(const[b,p,q]of this.base){b.position.copy(p);b.quaternion.copy(q);}
  if(dt===0&&w.time===0){this.depthPose=new DepthPose(this.period);this.turnStroke=new TurnStroke();this.turn={signed:0,amount:0,phase:0};this.phase=0;this.look=0;this.approach=0;this.stand=0;this.back=0;this.pushAge=0;this.pushing=false;this.stroke=this.pose(0);this.swimAmount=0;this.lean=.16;}
  const size=this.root.scale.x;
  let floor=-Infinity;for(const [dx,dz]of [[0,0],[.8,0],[-.8,0],[0,.8],[0,-.8]])floor=Math.max(floor,this.floor(w.position[0]+dx*size,w.position[2]+dz*size));
  const depth=this.depth=this.depthPose.update(dt,w.velocity[1],w.cruise,(w.position[1]-floor)/size);
  const turn=this.turn=this.turnStroke.update(dt,w.turnRate);
  const toward=this.approachTarget(w);
  const swim=Math.max(w.cruise,toward*T.MathUtils.smoothstep(w.cruise,.03,.28)),reverse=clamp(-w.forwardSpeed/.45,0,1),brake=w.state==='brake'?1:0;
  const active=Math.max(swim,depth.amount);this.swimAmount=damp(this.swimAmount,active,5,dt);
  const ap=this.approach=damp(this.approach,toward,PULLOUT.approach.ease,dt);
  const {rope,back}=PULLOUT;
  const distance=w.buoy?Math.hypot(w.buoy[0]-w.position[0],w.buoy[1]-w.position[2]):Infinity;
  const climbing=this.stick&&w.rope!=null;
  const reach=(1-T.MathUtils.smoothstep(distance,rope.upright,rope.start))*toward;
  this.stand=climbing?1-(w.release??0):damp(this.stand,this.stick?reach:0,rope.ease,dt);
  if(reverse&&!this.pushing)this.pushAge=0;
  this.pushing=reverse>0;
  this.pushAge=Math.min(back.push+back.recover,this.pushAge+dt);
  this.back=climbing?0:damp(this.back,reverse,reverse?back.ease:back.relax,dt);
  this.phase+=dt*(2*Math.PI/this.period)*Math.max(.10,active)*(1-ap)*(1-this.back);
  if(ap>.98)this.phase=0;
  const pose=this.stroke=this.pose(this.phase);
  const pitch=(.16+swim*(this.stick?Math.PI/2-.16:1.32))*(1-depth.dive-depth.rise)+travelPitch(w.forwardSpeed,w.velocity[1])*(depth.dive+depth.rise)-brake*.20;
  this.lean=damp(this.lean,T.MathUtils.lerp(T.MathUtils.lerp(pitch,rope.lean,this.stand),back.lean,this.back),4,dt);
  this.bank=damp(this.bank,clamp(-w.turnRate*swim*.16-turn.signed*.08,-.25,.25),5,dt);
  this.root.position.fromArray(w.position);this.root.position.y+=Math.sin(w.time*1.6)*.018;this.root.rotation.y=Math.PI-w.heading;
  // Lean into the first grip when the stick is released at the outer rim.
  const extra=climbing&&!w.release?clamp(distance-rope.reach,0,rope.extra)*rope.bend:0;
  const upright=T.MathUtils.lerp(this.lean,rope.lean+extra,this.stand);
  this.tilt.rotation.set(T.MathUtils.lerp(upright,back.lean,this.back),0,this.bank*(1-this.back));
  let angles;
  if(this.stick)angles=this.pulloutBody(dt,w,pose,depth,turn);
  else{
   this.bones.Abdomen?.rotateX(-.02*active);this.bones.Torso?.rotateX(-.04*active);
   const forwardLook=swim*(1-.6*depth.amount);
   this.bones.Neck?.rotateX(-.14*forwardLook-.30*depth.rise);this.bones.Head?.rotateX(-.24*forwardLook-.40*depth.rise);
   this.bones.Torso?.rotateX(.12*Math.max(0,depth.dive-depth.trail));this.bones.Torso?.rotateY(-w.turnRate*.06);this.bones.Neck?.rotateY(-turn.signed*.06);this.bones.Head?.rotateY(-turn.signed*.08);
  }
  this.root.updateMatrixWorld(true);
  for(const side of ['L','R']){
   const sign=side==='L'?1:-1,upper=this.bones['UpperLeg'+side],lower=this.bones['LowerLeg'+side],foot=this.bones['Foot'+side];if(!upper||!lower||!foot)continue;
   const flutter=Math.sin(w.time*2.3+(side==='L'?0:Math.PI));
   if(this.stick)this.pulloutLeg(side,angles,w,active,depth);
   else{
    const kick=pose.kick,assisted=side==='R' && this.equipment.motor != null;
    const before=lower.matrixWorld.clone(),footBefore=foot.matrixWorld.clone();
    upper.rotateX(.12*(1-active)+active*(assisted?.035:.12)*kick+reverse*.10*flutter+w.turnRate*sign*.06);
    upper.rotateZ(sign*(.035+active*(assisted?.025:.12)*kick));
    lower.rotateX(-(.22*(1-active)+active*(assisted?.09:.52)*kick+reverse*.12*(1+flutter)));
    upper.rotateX((depth.trail-depth.dive)*.65);
    this.root.updateMatrixWorld(true);
    // Only detached foot controls need to inherit the shin transform manually.
    if (foot.parent !== lower) {
     const delta = lower.matrixWorld.clone().multiply(before.invert());
     const local = foot.parent.matrixWorld.clone().invert().multiply(delta).multiply(footBefore);
     local.decompose(foot.position, foot.quaternion, foot.scale);
     this.root.updateMatrixWorld(true);
    }
   }
   const floatX=.43+Math.sin(w.time*2.1)*.05,floatY=-.22+Math.cos(w.time*2.1)*.04;
   const hand=V(sign*floatX,floatY,.27);
   const goal=pose.hand.map((v,i)=>v+(PULLOUT.arm.reach[i]-v)*ap),fold=(pose.fold||0)*(1-ap);
   hand.lerp(V(sign*goal[0],goal[1],goal[2]),this.swimAmount);
   const paddle=turnArm(side,turn);hand.lerp(V(...paddle.hand),turn.amount*.82);
   hand.y+=brake*.12;
   // Move the wrists from overhead to chest height as the hips swing underneath.
   // Let go toward the floating pose, without reaching overhead again.
   if(climbing)hand.set(sign*floatX,floatY,.27);
   if(this.stand>0){
    const [width,height,forward]=rope.hand;
    const target=V(sign*width,height,forward);
    if(w.buoy){
     const y=w.position[1]+(height+sign*rope.stagger)*size;
     const line=this.tilt.worldToLocal(V(w.buoy[0],y,w.buoy[1]));
     target.x+=line.x;target.z=line.z;target.y=line.y;
    }
    hand.lerp(target,this.stand);
   }
   if(this.back>0){
    const [width,height,forward]=backHand(this.pushAge);
    hand.lerp(V(sign*width,height,forward),this.back);
   }
   const pole=this.stick?V(sign*(.94-.39*fold),.38-.44*fold,.16-.12*fold)
    :V(sign*(pose.stage==='recover'?.48:.90),.10+.30*active,.40);
   this.arm(side,this.tilt.localToWorld(hand),this.tilt.localToWorld(pole));
  }
  this.root.updateMatrixWorld(true);this.equipment.update?.(dt,w);
 }
 report(){return {equipment:this.equipment.report(),source:this.source,swimPose:'authored reach-catch-pull-glide-recover cycle',stroke:{...this.stroke,period:this.period,look:this.look,amount:this.swimAmount},turn:{...this.turn,leftRole:turnArm('L',this.turn).role,rightRole:turnArm('R',this.turn).role},lean:this.lean,bank:this.bank,depth:{...this.depth},phase:this.phase,landmarks:Object.fromEntries(['Head','Abdomen','FootL','FootR'].filter(n=>this.bones[n]).map(n=>[n,this.bones[n].getWorldPosition(V()).toArray()])),hands:this.lastHands,bones:Object.keys(this.bones)};}
}
