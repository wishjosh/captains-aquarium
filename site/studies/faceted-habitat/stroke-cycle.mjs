// PolyOne pullout. Cycle fractions, seconds, degrees and phase lags (radians).
export const PULLOUT = {
 // Restore the previous heel tuck and sweep in place of the second wave.
 useFrog:false, second:{start:.675,duration:.30,strength:.60},
 period:1.8, catch:.22, pull:.30, glide:.44, recover:.70, extend:.84, settle:.94,
 wave:{
  start:.205, duration:.30, phase:-2.4, span:7.6, fadeIn:.25, fadeOut:.70,
  chest:[3,0], waist:[7,.7], pelvis:[10,1.4], thigh:[11,2.1], bias:5,
  knee:25, kneeLead:2.64, ankleLag:.6, toeLag:1.15,
  neck:[2.5,-.7], head:[2,-1.2], neckBase:5, headBase:4, heave:[2/190,.2],
 },
 // Heels draw up and knees part from `start` to `load`, then hold. The knees straighten
 // from `push` to `close` with the legs still apart; the legs squeeze shut from `squeeze`
 // to `shut`, which runs past the end of the cycle into the next glide.
 frog:{start:.76, load:.90, push:.93, close:.985, squeeze:.955, shut:1.04,
       thigh:40, shin:-65, ankle:25, spread:30, turnout:30, tuck:4.3},
 // Near the buoy the stroke stops: arms stay forward and a smaller wave repeats.
 // Distances in world units, `aim` is the cosine between travel and the buoy direction.
 approach:{near:3.5, far:5, hold:1.2, aim:[.3,.8], ease:6, rate:1.25, strength:.45},
 rope:{start:1.85, upright:1.12, ease:18, lean:.06, hand:[.024,.45,.87], stagger:.067, reach:.94, extra:.22, bend:1.9},
 back:{ease:14, relax:7, lean:-.10, rate:1.55, thigh:.58, knee:.50, push:.21, recover:.24,
       chest:[.16,.44,.29], reach:[.47,.32,.86], fold:[.31,.12,.36]},
 look:{neck:16, head:30, chest:6, waist:3, halfLife:.16, every:9, hold:1.6},
 // IK targets in tilt space. The second half of recovery passes below the chin.
 arm:{reach:[.267,1.32,.055], catch:[.60,.98,.42], hip:[.222,-.28,.055],
      chest:[.13,.88,.45], pullDepth:.40, foldDepth:.17},
};
export const STROKE_PERIOD=PULLOUT.period;
const rad=Math.PI/180;
const smooth=x=>ease(Math.min(1,Math.max(0,x)));
function pulse(x,strength){
 const w=PULLOUT.wave;
 return {wave:strength*smooth(x/w.fadeIn)*(1-smooth((x-w.fadeOut)/(1-w.fadeOut))),wavePhase:w.phase+w.span*x};
}
export function approachAngles(time,look){
 const a=PULLOUT.approach;
 return pulloutAngles({...pulse((time*a.rate)%1,a.strength),frog:0,open:0},look);
}
export function backHand(age){
 const {push,recover,chest,reach,fold}=PULLOUT.back;
 if(age<=push)return lerp(chest,reach,age/push);
 const t=Math.min(1,(age-push)/recover);
 return t<.5?lerp(reach,fold,2*t):lerp(fold,chest,2*t-1);
}
export function strokePose(phase,useFrog=PULLOUT.useFrog){
 const f=phase/(2*Math.PI),u=f-Math.floor(f);
 const p=PULLOUT,a=p.arm;
 let stage,hand,fold=0;
 if(u<p.catch){stage='reach';hand=[...a.reach];}
 else if(u<p.pull){stage='catch';hand=lerp(a.reach,a.catch,(u-p.catch)/(p.pull-p.catch));}
 else if(u<p.glide){
  stage='pull';
  const t=(u-p.pull)/(p.glide-p.pull);
  hand=lerp(a.catch,a.hip,t);
  hand[2]+=a.pullDepth*Math.sin(Math.PI*ease(t));
 }else if(u<p.recover){stage='glide';hand=[...a.hip];}
 else if(u<p.extend){
  stage='recover';
  const t=(u-p.recover)/(p.extend-p.recover);
  hand=lerp(a.hip,a.chest,t);
  hand[2]+=a.foldDepth*Math.sin(Math.PI*ease(t));
  fold=smooth(t*2);
 }else{
  stage='extend';
  const t=Math.min(1,(u-p.extend)/(p.settle-p.extend));
  hand=lerp(a.chest,a.reach,t);fold=1-ease(t);
 }
 const {wave:w,frog:g,second}=p;
 const repeat=!useFrog&&u>=second.start;
 const beat=repeat?second:w;
 const {wave,wavePhase}=pulse((u-beat.start)/beat.duration,repeat?second.strength:1);
 const drawn=useFrog?smooth((u-g.start)/(g.load-g.start)):0,late=u<g.shut-1?u+1:u;
 const frog=drawn*(1-smooth((u-g.push)/(g.close-g.push)));
 const open=(useFrog&&late>=1?1:drawn)*(1-smooth((late-g.squeeze)/(g.shut-g.squeeze)));
 return {stage,u,hand,fold,wave,wavePhase,frog,open,kick:Math.max(wave,frog,open),gliding:stage==='glide'||stage==='reach'};
}

// Absolute sagittal angles measured from the swimming axis. Head tilt is relative to the neck.
export function pulloutAngles(pose,look=0){
 const {wave:w,frog:g,look:l}=PULLOUT,{wave:k,frog,open}=pose;
 const ph=pose.wavePhase;
 const sine=([amp,lag],p=ph)=>amp*k*Math.sin(p-lag);
 const thighAt=p=>sine(w.pelvis,p)+w.bias*k+sine(w.thigh,p);
 const calfAt=p=>thighAt(p)-w.knee*k*Math.max(0,Math.sin(p-w.thigh[1]+w.kneeLead));
 return {
  chest:(sine(w.chest)+l.chest*look)*rad, waist:(sine(w.waist)+l.waist*look)*rad,
  pelvis:sine(w.pelvis)*rad, thigh:(thighAt(ph)+g.thigh*frog)*rad,
  calf:(calfAt(ph)+g.shin*frog)*rad,
  foot:(calfAt(ph-w.ankleLag)+(g.shin+g.ankle)*frog)*rad,
  toe:(calfAt(ph-w.toeLag)+(g.shin+g.ankle)*frog)*rad,
  spread:(g.spread*open-g.tuck*(1-open))*rad, turnout:g.turnout*frog*rad,
  neck:(.5*sine(w.chest)+w.neckBase+sine(w.neck)+l.neck*look)*rad,
  head:(w.headBase+sine(w.head)+l.head*look)*rad,
  heave:-sine(w.heave),
 };
}

// Keep the original captain's motor-assisted cycle and other rigs intact.
export const CAPTAIN_PERIOD=2.4;
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>t*t*(3-2*t);
const lerp=(a,b,t)=>a.map((v,i)=>mix(v,b[i],ease(t)));
const reach=[.24,1.12,.42],catchPose=[.65,.63,.26],hip=[.29,-.47,.07],chest=[.22,.40,.34];
// Authored underwater pullout-inspired loop; timing is a game adaptation.
export function captainPose(phase){
 const u=((phase/(2*Math.PI))%1+1)%1;
 let stage,hand;
 if(u<.14){stage='reach';hand=[...reach];}
 else if(u<.28){stage='catch';hand=lerp(reach,catchPose,(u-.14)/.14);}
 else if(u<.43){stage='pull';hand=lerp(catchPose,hip,(u-.28)/.15);}
 else if(u<.72){stage='glide';hand=[...hip];}
 else if(u<.89){stage='recover';hand=lerp(hip,chest,(u-.72)/.17);}
 else{stage='extend';hand=lerp(chest,reach,(u-.89)/.11);}
 const kick=u>.30&&u<.60?Math.sin(Math.PI*(u-.30)/.30)**2:0;
 return {stage,u,hand,kick,gliding:stage==='glide'||stage==='reach'};
}
export function travelPitch(forward,vertical){
 return Math.max(.03,Math.min(2.62,Math.PI/2-Math.atan2(vertical,Math.max(.05,Math.abs(forward)))));
}
