import { T } from "./reef-world.mjs?v=kid43";
import { mesh, vec } from "./far-sea.mjs?v=kid43";

export function jumpSpray(scene) {
  const count=26, shape=new T.ConeGeometry(1,2,5), pivot=new T.Object3D(), up=vec(0,1,0), motion=vec();
  const seed=i=> ((Math.sin(i*78.233)*43758.5453)%1+1)%1;
  const ranks=Array.from({length:8},()=>{
    const cloud=new T.Group();
    scene.add(cloud);
    const shards=mesh(cloud,new T.CylinderGeometry(.40,.74,1,17,1,true),new T.ShaderMaterial({
      transparent:true,side:T.DoubleSide,depthWrite:false,uniforms:{opacity:{value:0},wave:{value:0}},
      vertexShader:`
        varying vec2 tex;
        uniform float wave;
        void main(){
          tex=uv;
          vec3 p=position;
          p.y+=tex.y*.22*sin(tex.x*83.+wave*7.)+tex.y*.16*sin(tex.x*45.-wave*9.);
          p.xz*=1.+tex.y*.2*sin(tex.x*60.+wave*7.);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        varying vec2 tex;
        uniform float wave, opacity;
        void main(){
          float streak=.52+.48*sin(tex.x*99.+wave*9.+tex.y*5.);
          float fade=sin(tex.y*3.14159);
          gl_FragColor=vec4(mix(vec3(.40,.77,.82),vec3(1.,.96,.84),streak),opacity*fade*(.25+.7*streak));
          #include <colorspace_fragment>
        }`,
    }));
    const beads=Array.from({length:2},(_,j)=>{
      const group=new T.InstancedMesh(shape,new T.MeshBasicMaterial({
        color:j===0 ? "#ffefd1" : "#bdeff1",transparent:true,opacity:j===0 ? .90 : .38,depthWrite:false,
      }),count/2);
      group.frustumCulled=false;
      cloud.add(group);
      return group;
    });
    return {cloud,shards,beads};
  });
  function fixed(index,x,z,age,strength=1) {
    const {cloud,shards,beads}=ranks[index];
    const active=age>=0 && age<1.15;
    cloud.visible=active;
    if(!active)return;
    cloud.position.set(x,.015,z);
    const phase=age/1.15, crest=Math.sin(Math.PI*phase)**.7;
    shards.position.y=.38*crest*strength;
    shards.scale.set(.6+phase*1.5,.93*crest*strength,.49+phase*1.22);
    shards.material.uniforms.opacity.value=.66*(1-phase)*strength;
    shards.material.uniforms.wave.value=age;
    for(let i=0;i<count;i++){
      const a=6.283*seed(i+index*44), v=.56+seed(i+12)*2.05, lift=2.4+seed(i+235)*2.65;
      const t=Math.max(0,age-seed(i+233)*.18), xVel=v*Math.cos(a), zVel=v*Math.sin(a)*.63;
      const height=t*lift-4.2*t*t;
      pivot.position.set(t*xVel,height*strength,t*zVel);
      motion.set(xVel,(lift-8.4*t)*strength,zVel).normalize();
      pivot.quaternion.setFromUnitVectors(up,motion);
      const size=(.028+seed(i+543)*.07)*strength*(1-phase);
      pivot.scale.set(size, height>0 ? size*(1.45+seed(i+55)*4.8) : 0,size);
      pivot.updateMatrix();
      beads[i%2].setMatrixAt(i>>1,pivot.matrix);
    }
    for(const group of beads)group.instanceMatrix.needsUpdate=true;
  }
  function dripping(x,y,z,u,sign) {
    const {cloud,shards,beads}=ranks[6];
    cloud.visible=u>.045 && u<.94;
    if(!cloud.visible)return;
    cloud.position.set(x,y,z);
    shards.visible=false;
    for(let i=0;i<count;i++){
      const t=(u*3.6+seed(i+140))%1;
      const dx=(seed(i+204)-.55)*1.86;
      const feather=(.012+seed(i+512)*.026)*(1-t)*Math.min(1,u*10);
      pivot.position.set(dx-t*.73*sign,-.13-t*t*(.47+seed(i)*2.5), (seed(i+86)-.5)*.49);
      motion.set(-.27*sign,-.94,.03).normalize();
      pivot.quaternion.setFromUnitVectors(up,motion);
      pivot.scale.set(feather,feather*(2.1+seed(i+87)*6.8),feather*.75);
      pivot.updateMatrix();
      beads[i%2].setMatrixAt(i>>1,pivot.matrix);
    }
    for(const group of beads)group.instanceMatrix.needsUpdate=true;
  }
  return {fixed,dripping};
}
