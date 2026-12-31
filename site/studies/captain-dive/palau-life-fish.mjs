// The captain's fish eye, flat faces and fin lighting. Sections run from the nose to the tail stalk.
// Measurements are fractions of length. Each ring gives z, half-width, back and belly.
import { T, PART, corners, livingMaterial } from "../faceted-habitat/yaeyama3-skin.mjs?v=kid69";
import { paint as P } from "./palette.mjs?v=kid69";

const L = P.okinawaLife, jade = L.parrot.bright, reef = P.okinawaKume;
const SOCKET = 8; // the rim about an eye, beside the parts of yaeyama3-skin.mjs
const round = [[-.28,.055],[-.42,.137],[-.468,.128],[-.494,.077],[-.5,.008],[-.49,-.072],[-.46,-.117],[-.42,-.125],[-.28,-.045]];
const fork = [[-.28,.03],[-.43,.135],[-.50,.155],[-.463,.076],[-.416,0],[-.467,-.082],[-.5,-.145],[-.432,-.126],[-.28,-.035]];
export const fish = {
  wrasse: {
    name: "혹이 난 큰 놀래기", latin: "Cheilinus undulatus", length: 3.78,
    palette: [jade.back,jade.side,jade.belly,L.clam.lips[1].deep,jade.wing,L.goatfish.tail],
    eye: [.112,.057,.292,.069], mouth: [-.032,.054,.023],
    rings: [[.477,.042,-.006,-.055],[.44,.065,.017,-.082],[.389,.082,.048,-.108],
      [.359,.098,.158,-.124],[.323,.116,.239,-.143],[.267,.131,.264,-.159],[.198,.138,.245,-.17],
      [.105,.143,.208,-.176],[-.01,.135,.192,-.155],[-.12,.098,.154,-.102],[-.223,.062,.093,-.061],[-.336,.032,.048,-.044]],
    tail: round, dorsal: [[.19,.18],[.098,.244],[-.065,.238],[-.193,.196],[-.281,.127],[-.295,.085],[-.228,.064]],
    anal: [[-.005,-.1],[-.091,-.158],[-.213,-.139],[-.28,-.077],[-.193,-.052]],
    wing: [.13,-.004,.165,.146],
    markings: `
      float cheek = smoothstep(.13,.24,r.z);
      float lines = sin(127.*r.y+3.1*sin(26.*r.z+sin(39.*r.y))+2.*sin(31.*r.y+16.*r.z));
      float scales = sin(104.*r.z+1.4*cos(58.*r.y));
      float mask = smoothstep(.58,.96,mix(scales,lines,cheek)) * smoothstep(-.15,-.054,r.y);
      col=mix(col,mark,mask*(.21+.28*cheek));
      float trace = abs(r.y-.052-1.1*(r.z-.28)*(r.z-.28));
      float freckles=dot2((r.zy-vec2(.283,.212))*vec2(1.,1.3),.01)
        +dot2((r.zy-vec2(.24,.193))*vec2(1.,1.2),.009)+dot2(r.zy-vec2(.209,.217),.012);
      col=mix(col,bellyTint,freckles*.56);
      col=mix(col,ink,.72*within(trace,.007,.023)*within(r.z,.15,.28));
    `,
  },
  snapper: {
    name: "붉은 큰 돔", latin: "Lutjanus bohar", length: 1.55,
    palette: [reef.coral,P.corals[0],L.lionfish2.light2,reef.brick,reef.pale,P.coral],
    eye: [.079,.057,.332,.067], mouth: [.004,.032,.013],
    rings: [[.48,.019,.023,-.021],[.426,.05,.068,-.062],[.34,.086,.131,-.099],
      [.235,.108,.175,-.138],[.111,.118,.183,-.153],[-.014,.109,.168,-.14],
      [-.136,.082,.129,-.10],[-.247,.044,.063,-.046],[-.34,.023,.049,-.037]],
    tail: fork, dorsal: [[.18,.145],[.088,.246],[-.034,.214],[-.11,.175],[-.142,.19],[-.225,.155],[-.256,.089],[-.195,.077]],
    anal: [[-.05,-.096],[-.118,-.165],[-.208,-.145],[-.24,-.084],[-.182,-.047]],
    wing: [.103,-.016,.214,.141],
    markings: `
      float flank = within(r.z,-.24,.216)*within(r.y,-.08,.108);
      col=mix(col,lip,.27*flank*smoothstep(.64,.96,cos(138.*r.y-2.8*r.z)));
      col=mix(col,ink,.27*within(length((r.zy-vec2(.323,.014))*vec2(1.,.74)),.094,.101));
    `,
  },
  bumphead: {
    name: "이마가 불룩한 비늘돔", latin: "Bolbometopon muricatum", length: 3.22,
    palette: [L.clam.lips[1].deep,P.kelp[2],P.mint,P.cast,L.parrot.plain.face,jade.beak],
    eye: [.115,.063,.275,.066], mouth: [-.074,.053,.021],
    rings: [[.475,.043,.015,-.102],[.453,.075,.157,-.118],[.422,.098,.22,-.137],
      [.36,.109,.241,-.155],[.259,.127,.226,-.174],[.14,.129,.216,-.179],
      [.01,.121,.189,-.147],[-.109,.099,.147,-.115],[-.238,.061,.083,-.071],[-.327,.04,.055,-.051]],
    tail: [[-.29,.055],[-.437,.142],[-.5,.143],[-.483,.08],[-.473,0],[-.483,-.073],[-.5,-.131],[-.437,-.13],[-.29,-.052]],
    dorsal: [[.186,.171],[.11,.247],[-.057,.219],[-.19,.165],[-.279,.105],[-.271,.075],[-.19,.054]],
    anal: [[-.014,-.102],[-.11,-.168],[-.214,-.131],[-.272,-.067],[-.177,-.071]],
    wing: [.122,-.011,.165,.166],
    markings: `
      float brow=smoothstep(.39,.462,r.z+.022*r.y)*smoothstep(-.049,.145,r.y);
      col=mix(col,mark,brow);
      col=mix(col,lip,.72*smoothstep(.451,.47,r.z)*(1.-smoothstep(-.085,-.05,r.y)));
      vec2 uv=r.zy*vec2(14.,18.);
      uv.x+=.5*floor(uv.y);
      float edge=length(vec2(fract(uv.x)-.5,fract(uv.y)*.7));
      col=mix(col,ink,.17*within(edge,.48,.55)*within(r.z,-.26,.14));
    `,
  },
  soldier: {
    name: "큰 눈의 밤 물고기", latin: "Myripristis murdjan", length: .97,
    palette: [reef.coral,P.corals[0],L.goatfish.side,L.lionfish2.dark,P.paper,L.goatfish.tail],
    eye: [.091,.064,.326,.106], mouth: [-.032,.033,.016],
    rings: [[.48,.032,.01,-.058],[.446,.064,.095,-.102],[.36,.096,.154,-.139],
      [.248,.118,.194,-.171],[.12,.124,.205,-.176],[.009,.115,.193,-.146],
      [-.116,.084,.14,-.104],[-.231,.044,.063,-.041],[-.305,.03,.049,-.035]],
    tail: fork, dorsal: [[.202,.14],[.167,.254],[.112,.236],[.075,.261],[.016,.226],[-.097,.167],[-.154,.233],[-.215,.16],[-.23,.065]],
    anal: [[-.036,-.094],[-.099,-.216],[-.194,-.15],[-.223,-.065],[-.167,-.045]],
    wing: [.109,-.01,.158,.124],
    markings: `
      // The dark edge of its gill cover: a sickle that bows toward the tail and runs out thin above and below.
      float rise=(r.y-.022)/.125, sickle=r.z-.160-.052*rise*rise, thick=.021*(1.-rise*rise), w=max(fwidth(sickle),.003);
      col=mix(col,ink,.9*(1.-smoothstep(thick-w,thick+w,abs(sickle)))*step(abs(rise),1.));
      vec2 uv=r.zy*vec2(18.,23.);
      uv.x+=.5*floor(uv.y);
      float edge=length(vec2(fract(uv.x)-.5,fract(uv.y)*.76));
      col=mix(col,mark,.56*(1.-smoothstep(.18,.55,edge))*within(r.z,-.25,.118));
      col=mix(col,ink,.8*within(r.z,.387,.415)*within(r.y,-.085,-.019));
    `,
  },
  mandarin: {
    name: "만다린피시", latin: "Synchiropus splendidus", length: .62,
    palette: [L.clam.lips[1].main,L.parrot.bright.side,L.butterfly.belly,L.cyanea.ink,L.ocellaris.side,L.butterfly.light],
    eye: [.086,.092,.338,.072], mouth: [-.027,.034,.012],
    rings: [[.48,.031,-.002,-.049],[.435,.082,.053,-.081],[.354,.125,.11,-.116],
      [.256,.148,.124,-.135],[.117,.126,.121,-.126],[.002,.102,.117,-.091],
      [-.119,.074,.092,-.056],[-.235,.044,.057,-.032],[-.275,.034,.049,-.026]],
    tail: [[-.246,.04],[-.412,.158],[-.46,.148],[-.493,.085],[-.5,.014],[-.478,-.085],[-.42,-.134],[-.244,-.031]],
    dorsal: [[.27,.085],[.189,.256],[.174,.194],[.105,.164],[.068,.106],[.01,.201],[-.055,.229],[-.136,.205],[-.217,.113],[-.19,.041]],
    anal: [[.044,-.062],[-.038,-.152],[-.146,-.151],[-.226,-.111],[-.197,-.04]],
    wing: [.127,-.056,.263,.216],
    markings: `
      float a=sin(35.*r.z+1.5*sin(r.y*39.+1.7*sin(r.z*15.))+.6*cos(r.x*46.));
      float b=cos(31.*r.y+2.*sin(17.*r.z)+r.x*r.x*44.);
      float band=abs(a+.58*b);
      col=mix(col,ink,1.-smoothstep(.60,.73,band));
      col=mix(col,mark,1.-smoothstep(.30,.46,band));
    `,
    fins: `
      float ray=abs(part-1.)<.5?atan(r.y+.056,r.z-.263):atan(r.y,r.z+.265);
      col=mix(ink,mark,(.57+.42*sin(ray*26.))*smoothstep(.08,.51,reach));
      col=mix(col,backTint,smoothstep(.81,.93,reach));
      col=mix(col,ink,smoothstep(.94,1.,reach));
    `,
  },
};

function geometry(spec) {
  const g = corners(), N = 14;
  let last;
  for (const [z,w,top,low] of spec.rings) {
    const ring = Array.from({ length:N }, (_,i) => {
      const a = 2*Math.PI*i/N;
      return g.put([w*Math.sin(a), (top+low+(top-low)*Math.cos(a))/2, z]);
    });
    if (last) for (let i=0;i<N;i++) {
      const j=(i+1)%N;
      g.quad(last[i],last[j],ring[j],ring[i]);
    }
    if (!last || z === spec.rings.at(-1)[0]) {
      const mid=g.put([0,(top+low)/2,z]);
      for (let i=0;i<N;i++) g.tri(mid,ring[i],ring[(i+1)%N]);
    }
    last=ring;
  }
  // The keel gives each median fin a little breadth even from directly overhead.
  function fan(part, centre, rim) {
    const base=g.put(centre,centre,[part,0]);
    let prev;
    for (const p of rim) {
      const k=g.put(p,p,[part,1]);
      if (prev!=null) g.tri(base,prev,k);
      prev=k;
    }
  }
  const [x,y,z,r]=spec.eye, [ax,ay,az,size]=spec.wing;
  for (const s of [-1,1]) g.eyeWithRim([x*s,y,z],[r,r,r],{ out:[s,.12,.25], rim:[SOCKET] });
  for (const s of [-1,1]) {
    for (const [part,mid,border] of [[PART.tail,[spec.tail[0][0],0],spec.tail],[PART.dorsal,[-.06,.09],spec.dorsal],[PART.anal,[-.139,-.064],spec.anal]])
      fan(part,[s*(part===PART.tail ? .03 : .016),mid[1],mid[0]],border.map(([z,y])=>[0,y,z]));
    fan(PART.pectoral,[ax*s,ay,az],[[0,.26,0],[.69,.41,-.34],[1,.21,-.78],[.88,-.16,-.99],[.52,-.4,-.88],[0,-.21,-.17]]
      .map(([a,b,c])=>[s*(ax+a*size),ay+b*size,az+c*size]));
  }
  // A small soft smile with a rounded upper lip.
  const [h,w,b]=spec.mouth;
  const shape=new T.TorusGeometry(1,.38,5,11);
  const p=shape.attributes.position, start=g.count;
  for (let i=0;i<p.count;i++) {
    const a=p.getX(i);
    g.put([w*a,h+b*(p.getY(i)+.32*a*a),.482+.05*p.getZ(i)-.014*a*a],undefined,[PART.beak]);
  }
  for (let i=0;i<shape.index.count;i+=3) g.tri(...shape.index.array.subarray(i,i+3).map(n=>start+n));
  shape.dispose();
  // Fill the mouth opening, with the same lifted corners as the lips.
  const centre=g.put([0,h,.483],undefined,[PART.rim]);
  for (let i=0;i<12;i++) {
    const a=i*Math.PI/6, u=.85*Math.cos(a);
    g.put([w*u,h+b*(.85*Math.sin(a)+.32*u*u),.483-.014*u*u],undefined,[PART.rim]);
    g.tri(centre,centre+1+i,centre+1+(i+1)%12);
  }
  return g.geometry();
}

// Where the rays of a breast fin start, and what of it lies ahead of them, as numbers of the shader.
const wingAt = ({ wing:[,y,z,size] }) => [y,z+.12*size].map(n=>n.toFixed(4));
function coat(id, spec, clock) {
  const uniforms={ palTime:clock };
  ["backTint","flankTint","bellyTint","ink","mark","lip"].forEach((name,i)=> {
    uniforms[name]={value:new T.Color(spec.palette[i])};
  });
  return livingMaterial({
    name:"palau-"+id, uniforms, aim:[1.23,.20,.87],
    head:`attribute vec4 swim;
      mat2 palTurn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}`,
    shape:`
      if (abs(part-1.)<.5) {
        float beat=palTime*6.2+swim.w;
        p.x+=sign(p.x)*reach*.035*sin(beat);
        p.y+=reach*.046*cos(beat);
      }
      p.xz=palTurn(swim.x*.31)*p.xz;
      vec2 hip=vec2(0.,-.074), tail=vec2(0.,-.285);
      p.xz=hip+palTurn(swim.y*smoothstep(.05,.23,-p.z))*(p.xz-hip);
      p.xz=tail+palTurn(swim.z*smoothstep(.26,.39,-p.z))*(p.xz-tail);
    `,
    paint:`
      col=mix(bellyTint,flankTint,smoothstep(-.145,-.012,r.y));
      col=mix(col,backTint,smoothstep(.035,.185,r.y));
      if(part<.5){${spec.markings}}
      else if(part<4.5){
        // Rays as the breams have them (snapper-appearance.mjs): pale, few, gone where a fin is only a few points of the screen wide.
        float ray=part<1.5?atan(r.y-(${wingAt(spec)[0]}),${wingAt(spec)[1]}-r.z)*3.4:part<2.5?atan(r.y,-.19-r.z)*5.1:(r.z+(part<3.5?.5:-.5)*r.y)*17.;
        float clear=1.-smoothstep(.16,.48,fwidth(ray)), rib=smoothstep(.3,.9,cos(ray*6.2831853))*clear, w=max(fwidth(reach),.008);
        col=mix(ink,backTint,.5+.42*reach)*(1.+.3*rib);
        col=mix(col,mark,.8*smoothstep(.9-w,.9+w,reach));
        {${spec.fins??""}}
      } else if(part<7.5) col=part<6.?mix(ink,lip,.26):lip;
      // The rim about its eye: the colour the head has there, one step darker.
      else col*=.72;
    `,
  });
}

// Same update(dt,"hold"), setMatrixAt and commit convention as the night reef.
// Without caller-supplied transforms, place the fish in loose staggered rows.
export function makeFish(asset,id,{ count=1, length=fish[id].length }={}) {
  if (!Number.isInteger(count) || count<1 || !Number.isFinite(length) || length<=0) throw RangeError("fish count or length");
  const spec=fish[id], node=new T.Group(), g=geometry(spec), clock={value:0};
  const m=coat(id,spec,clock), mesh=new T.InstancedMesh(g,m,count);
  const clip=asset.animations.find(a=>a.name.endsWith("Swimming_Normal"));
  const tracks=[1,4,6].map(n=>clip.tracks.find(t=>t.name==="Main"+n+".quaternion").createInterpolant());
  const swim=new T.InstancedBufferAttribute(new Float32Array(4*count),4).setUsage(T.DynamicDrawUsage);
  g.setAttribute("swim",swim);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false;
  node.name=spec.name; mesh.name=id; node.add(mesh);
  const pose=new T.Object3D(), cols=Math.ceil(Math.sqrt(count*1.45)), rows=Math.ceil(count/cols);
  function update(dt,state={}) {
    const hold=state==="hold" || state.hold;
    clock.value+=Math.min(.1,dt)*(state.speed??1);
    const spread=1+T.MathUtils.clamp(state.scatter??0,0,1)*1.5;
    for (let i=0;i<count;i++) {
      const phase=i*2.4, t=clock.value*(1+.066*Math.sin(phase));
      const k=(t*(spec.length>2 ? .94 : 1.38)+phase)%clip.duration;
      swim.setXYZW(i,2*tracks[0].evaluate(k)[2],2*tracks[1].evaluate(k)[2],2.32*tracks[2].evaluate(k)[2],phase);
      if (hold) continue;
      const row=Math.floor(i/cols), width=Math.min(cols,count-row*cols);
      const x=i%cols-(width-1)/2, z=(rows-1)/2-row;
      if (count>1) {
        pose.position.set(.66*x+.063*Math.sin(t+phase),.13*Math.cos(phase)+.045*Math.sin(t+phase),1.1*z+.18*Math.cos(phase+t*.73)).multiplyScalar(length*spread);
        pose.rotation.set(.049*Math.sin(t+phase),.14*Math.sin(t*.79+phase),.044*Math.cos(t+phase),"YXZ");
      }
      pose.scale.setScalar(length*(count===1?1:.96+.073*Math.cos(phase)));
      pose.updateMatrix(); mesh.setMatrixAt(i,pose.matrix);
    }
    swim.needsUpdate=true;
    if (!hold) mesh.instanceMatrix.needsUpdate=true;
  }
  Object.assign(node.userData,{
    length,count,update, setMatrixAt:(i,matrix)=>mesh.setMatrixAt(i,matrix), commit(){mesh.instanceMatrix.needsUpdate=true;},
    inspect:()=>({kind:id,latin:spec.latin,count,length,draws:1,triangles:g.index.count/3*count}),
    dispose(){mesh.dispose();g.dispose();m.dispose();},
  });
  update(0);
  return node;
}
