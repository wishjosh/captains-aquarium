import { T } from "./reef-world.mjs?v=kid45";
import { mesh, vec } from "./far-sea.mjs?v=kid45";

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
