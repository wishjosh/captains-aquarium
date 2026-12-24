import { T } from "./reef-world.mjs?v=kid42";
import { mesh, vec } from "./far-sea.mjs?v=kid42";

export function waterColumn(scene, exhibit = false) {
  const uniforms = { time: {value:0}, light: {value:exhibit ? .72 : .42} };
  const material = new T.ShaderMaterial({
    uniforms, side:T.BackSide, depthWrite:false, fog:false,
    vertexShader: `
      varying vec3 ray;
      void main() {
        ray=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 ray;
      uniform float time, light;
      void main() {
        vec3 d=normalize(ray);
        float y=smoothstep(-.53,.66,d.y);
        vec3 base=mix(vec3(.012,.105,.226),vec3(.032,.422,.555),y);
        float ceiling=pow(clamp(d.y*.56+.56,0.,1.),2.4);
        float columns=pow(.5+.5*sin(22.*(d.x+d.y*.39)+sin(d.y*7.+time*.35)*.55),5.);
        float thin=pow(.5+.5*sin(48.*(d.x+d.y*.42)-time*.56),12.);
        float falloff=smoothstep(-.55,.55,d.y)*exp(-d.x*d.x*2.);
        vec3 color=base+vec3(.13,.39,.43)*ceiling*.62+vec3(.16,.41,.43)*(columns*.55+thin*.24)*falloff*light;
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  });
  const shell = mesh(scene,new T.SphereGeometry(75,16,10),material);
  shell.frustumCulled=false;
  shell.renderOrder=-5;
  return { time:uniforms.time, center: camera => shell.position.copy(camera.position) };
}

export function shipLight(scene) {
  const material = new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    blending:T.AdditiveBlending,
    uniforms:{ clarity:{value:.26} },
    vertexShader:`
      varying vec2 tex;
      varying vec3 normalView, eye;
      void main(){
        tex=uv;
        vec4 p=modelViewMatrix*vec4(position,1.);
        normalView=normalize(normalMatrix*normal);
        eye=normalize(-p.xyz);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 tex;
      varying vec3 normalView, eye;
      uniform float clarity;
      void main(){
        float across=.27+.73*pow(abs(dot(normalize(normalView),normalize(eye))),.62);
        float taper=smoothstep(0.,.16,tex.y)*(1.-smoothstep(.65,1.,tex.y)*.75);
        gl_FragColor=vec4(.78,.94,.83,across*taper*clarity);
      }`,
  });
  const beam=mesh(scene,new T.CylinderGeometry(.035,.69,1,24,1,true),material);
  beam.renderOrder=1;
  const spot=new T.SpotLight(0xffe5ab,28,6.1,.33,.67,1.8);
  scene.add(spot,spot.target);
  const point=new T.PointLight(0xffe9b3,2.5,1.55,1.6);
  scene.add(point);
  const start=vec(), end=vec(), axis=vec(), up=vec(0,1,0);
  return (player,target,working)=>{
    start.set(player.x,player.y-.15,player.z);
    if (target) end.copy(target);
    else end.set(player.x+Math.sin(player.heading)*3.7,player.y+1.57,player.z-Math.cos(player.heading)*3.7);
    axis.subVectors(start,end);
    beam.position.copy(start).lerp(end,.5);
    beam.quaternion.setFromUnitVectors(up,axis.clone().normalize());
    beam.scale.set(1,Math.max(.15,axis.length()),1);
    material.uniforms.clarity.value=working ? .35 : .19;
    spot.position.copy(start);
    spot.target.position.copy(end);
    spot.intensity=working ? 44 : 19;
    point.position.copy(end);
    point.position.y -= .2;
    point.intensity=working ? 6.9 : 1.9;
  };
}



export function afternoonSky(scene) {
  const uniforms={ warmth:{value:0}, sun:{value:vec(0,.03,-1).normalize()} };
  const material=new T.ShaderMaterial({
    uniforms,side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 ray;
      uniform float warmth;
      uniform vec3 sun;
      void main(){
        vec3 d=normalize(ray);
        float sky=smoothstep(-.02,.37,d.y);
        vec3 cool=mix(vec3(.55,.81,.93),vec3(.119,.58,.94),sky);
        vec3 warm=mix(vec3(.96,.68,.38),vec3(.44,.47,.66),smoothstep(.0,.31,d.y));
        float r=length(d-sun);
        float aura=exp(-r*19.);
        float disc=1.-smoothstep(.0051,.0077,r);
        warm+=vec3(1.,.68,.22)*(aura*.29+disc*.90);
        gl_FragColor=vec4(mix(cool,warm,warmth),1.);
        #include <colorspace_fragment>
      }`,
  });
  const dome=mesh(scene,new T.SphereGeometry(600,20,12),material);
  dome.frustumCulled=false;dome.renderOrder=-6;
  return (camera,warmth,bearing)=>{
    dome.position.copy(camera.position);
    uniforms.warmth.value=warmth;
    uniforms.sun.value.set(Math.sin(bearing),.029,-Math.cos(bearing)).normalize();
  };
}
