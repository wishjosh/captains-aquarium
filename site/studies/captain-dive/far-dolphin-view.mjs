import { filmHeading, filmPan, inFrame, JUMP, jumpAt, catchesJump, stepFin } from "./far-film.mjs?v=kid42";
import { finCount } from "./far-gate.mjs?v=kid42";
import { finProfiles } from "./far-dolphin.mjs?v=kid42";
import { vec } from "./far-sea.mjs?v=kid42";

const limit=(v,min,max)=>Math.max(min,Math.min(max,v));
const smooth=t=>{t=limit(t,0,1);return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
const pointAt=(bearing,y=0,range=64)=>vec(Math.sin(bearing)*range,y,-Math.cos(bearing)*range);
const lanes=[.455,.318,.475,.326,.478,.383];
const intervals=[12,10,9];
const finLens=6.1, jumpLens=10.7;
const passLength=1.54;
const profiles=finProfiles.map(profile=>{
  // Level the sloping back so the icon stands upright like the fin above the water.
  const [front,aft]=[profile[0],profile.at(-1)], slope=(front[1]-aft[1])/(front[0]-aft[0]);
  return "polygon("+profile.map(([x,y])=>(x+.85)*98+"% "+(88-(y-aft[1]-slope*(x-aft[0]))*190)+"%").join(",")+")";
});
const bellyDepth=-.66;

export function dolphinView(world,ocean,state,ui) {
  let age=0, zoomAge=0, jumpAge=0, shotAge=0, yaw=0, shot, findYaw, followYaw;
  let held, hint=0, nudge=0, countMisses=0, jumpMisses=0, heard=-1, lastAttempt=-1;
  let finIndex=0, finAge=0, finInterval=intervals[0], donePass=false, repeated=-1, repeatUntil=0;
  let snapped=false, missUntil=0, jumpSound=0, landingSound=false;
  const landingAt=1.04+(JUMP.length-(JUMP.length/2-.23+1.04*.58))/.97;
  const point=vec(), follow=vec();
  const caught=state.fins.flatMap((value,i)=>value===1 ? [i] : []);

  function release() {
    if (!held || shot) return;
    const jump=jumpAt(jumpAge), frame=world.project(pointAt(jump.bearing,1.21));
    const heldFor=age-held.at;
    if (catchesJump(jump,heldFor,!frame.behind && inFrame(frame.x,frame.y))) {
      shot={...jump};
      ui.cue("shot");
      ui.hold(false);
      ui.willSavePhoto();
    } else if (heldFor>=.25 && jump.time>-.2 && jump.time<JUMP.length+.2) {
      missUntil=age+.8;
      ocean.afterimage(ocean.dolphins[0].root,.33);
    }
    held=null;
  }

  function posePass(t,index,elapsed,lane,direction) {
    const u=limit(elapsed/passLength,0,1);
    const swell=Math.sin(Math.PI*u);
    const lead=pointAt(lane);
    ocean.dolphins.forEach((animal,i)=>{
      const active=i===index;
      const extra=(i-index+6)%6;
      const depth=active ? 0 : .25+Math.max(0,.76-Math.sin(t*2.2+i*4.2))*.61;
      const breathing=active ? swell : Math.max(0,Math.sin(t*2.2+i*4.2))*.42;
      animal.root.position.set(lead.x+extra*1.85*direction,bellyDepth+.63*breathing-depth,lead.z-extra*1.32);
      animal.root.rotation.y=-lane+(direction>0 ? 0 : Math.PI)+.074;
      animal.update(t+i*.3,0,{speed:.67,pitch:active ? .082*Math.cos(Math.PI*u) : .06*Math.sin(t*2.8+i)});
      animal.root.visible=true;
      ocean.foam(i,animal.root.position.x,animal.root.position.z,t+i*.31,active ? swell*.42 : breathing*.31);
    });
    return lead;
  }

  function anticipatePass(elapsed) {
    const next=lanes[finIndex%6], previous=lanes[(finIndex+5)%6];
    const approaching=finIndex===0 ? next : mix(previous,next,smooth((elapsed+.2)/3.8));
    const side=Math.floor(finIndex/2)%2 ? -1 : 1;
    return {bearing:approaching+limit(elapsed-(finInterval-3.6),-.5,1.6)*.010*side,side};
  }

  function leadJump(t,jump,dt) {
    const center=pointAt(jump.bearing);
    const sign=jump.attempt%2 ? -1 : 1, u=jump.u;
    const first=ocean.dolphins[0], x=center.x+(u-.44)*4.2*sign;
    const z=center.z-.54*(u-.5);
    first.root.position.set(x,-.39+jump.height*2.89,z);
    first.root.rotation.y=-jump.bearing+(sign>0 ? .04 : Math.PI+.04);
    first.update(t,dt,{speed:.97,pitch:jump.pitch*.55,leap:jump.height});
    first.root.visible=jump.time<=JUMP.length;
    for(let i=1;i<6;i++) {
      ocean.dolphins[i].root.visible=false;
      ocean.foam(i,0,0,t,0);
    }
    const wakeX=center.x+(jump.time<0 ? -.3+jump.time*.31 : (u-.43)*4.2)*sign;
    ocean.foam(6,wakeX,center.z,t*1.41,jump.time<.29 ? .88 : .12,jump.time>=0);
    ocean.foam(7,center.x+2.35*sign,center.z,t*1.62,Math.max(0,1.21-(jump.time-JUMP.length)*.92)*Number(jump.time>JUMP.length),true);
    ocean.spray.fixed(0,center.x-1.56*sign,center.z,jump.time,.94);
    ocean.spray.fixed(1,center.x+2.3*sign,center.z,jump.time-JUMP.length,1.22);
    ocean.spray.dripping(x,first.root.position.y,z,u,sign);
    return center;
  }

  function schoolJump(t,jump,dt) {
    const center=pointAt(jump.bearing), sign=jump.attempt%2 ? -1 : 1;
    const cx=Math.cos(jump.bearing), cz=Math.sin(jump.bearing);
    ocean.spray.dripping(0,0,0,0,sign);
    for(let i=0;i<6;i++) ocean.foam(i,0,0,t,0);
    ocean.foam(6,0,0,t,0);
    ocean.foam(7,0,0,t,0);
    for(let i=0;i<6;i++) {
      const animal=ocean.dolphins[i];
      const slot=[-.84,.50,-1.16,1.18,-.15,1.37][i];
      const height=[1.37,3.69,2.61,1.68,3.22,2.24][i];
      const lag=[.12,.32,.46,.66,1.07,1.42][i];
      const duration=[1.63,1.98,1.72,1.81,1.64,1.75][i];
      const along=limit((t-lag)/duration,0,1);
      const crest=Math.sin(Math.PI*along);
      const place=pointAt(jump.bearing,0,64+[0,2.9,5.95,9.2,11.5,13][i]);
      const travel=slot+sign*(along-.5)*1.32;
      const x=place.x+cx*travel, z=place.z+cz*travel;
      animal.root.visible=along>0 && along<1;
      animal.root.position.set(x,-.31+crest*height,z);
      animal.root.rotation.y=-jump.bearing+(sign>0 ? .06 : Math.PI+.06);
      animal.update(t+i*.13,dt,{speed:.89,pitch:Math.cos(Math.PI*along)*.47,leap:crest});
      ocean.spray.fixed(i,
        place.x+cx*(slot+(along>.92 ? 1 : -1)*sign*.66),z,
        t-lag-(along>.92 ? duration : 0),.77+(i%3)*.16);
    }
    return center;
  }

  function finBadges() {
    const partial=state.fins.flatMap((value,i)=>value>0&&value<1 ? [i]:[]).sort((a,b)=>state.fins[b]-state.fins[a]);
    const slots=[...caught,...partial].slice(0,3);
    ui.badges("fin",[0,1,2].map(i=>state.fins[slots[i]] ?? 0),
      age<repeatUntil ? caught.indexOf(repeated) : -1,slots.map(i=>profiles[i]));
  }

  return {
    press() { if(!held && !shot && finCount(state.fins)>=3) held={at:age}; },
    cancel() { held=null; },
    release,
    tick(dt,axis,now) {
      age+=dt;
      ocean.afterimage(null,Math.max(0,(missUntil-age)*.41));
      const quota=finCount(state.fins);
      if (!state.found) {
        ui.lens("find");
        yaw=filmHeading(yaw,axis,dt);
        const lane=.455+.022*Math.sin(age*.71);
        const lead=posePass(age,2,.57,lane,-1);
        const visible=age>=.27;
        for(const animal of ocean.dolphins) animal.root.visible=visible;
        if(!visible) for(let i=0;i<6;i++) ocean.foam(i,0,0,age,0);
        world.setupCamera({yaw,time:now,dt});
        const mark=world.project(lead);
        if(visible){
          if(Math.floor(age/5)!==heard){ui.whistle();heard=Math.floor(age/5);}
          ui.marker("cue",mark,{kind:"edge",edge:true});
          if(!mark.behind && inFrame(mark.x,mark.y)){
            findYaw=yaw;
            followYaw=lane;
            state.found=true;
            ui.save();
          }
        }
        ui.line("휘파람 소리가 나는 쪽을 봐요.");
        return false;
      }

      zoomAge+=dt;
      const tele=smooth(zoomAge/1.08);
      if(quota<3) {
        ui.lens("fin");
        if(findYaw!==undefined && tele<1) yaw=mix(findYaw,followYaw,tele);
        else if(findYaw!==undefined){yaw=followYaw;findYaw=undefined;}

        finAge+=dt;
        if(finAge>=finInterval){
          if(!donePass && ++countMisses===3) hint=age+4;
          finAge-=finInterval;
          finIndex++;
          donePass=false;
          finInterval=intervals[Math.min(quota,2)];
        }
        const id=finIndex%6, at=finAge-(finInterval-3.6);
        const {bearing,side}=anticipatePass(finAge);
        const lead=posePass(finAge,id,at,bearing,side);
        const dorsal=ocean.dolphins[id].points.fin.getWorldPosition(point);
        const target=at>=.04 && at<passLength ? dorsal : lead;
        const scale=world.filmScale(mix(29,finLens,tele));
        yaw=filmPan(yaw,axis,Math.atan2(target.x,-target.z),scale.focal,scale.width*.25,dt,.89);
        world.setupCamera({yaw,time:now,dt,tele,lens:finLens});
        const mark=world.project(dorsal);
        const surfaced=at>=.12&&at<=1.45;
        const framed=!mark.behind && Math.abs(mark.x)<=.50 && Math.abs(mark.y)<=.33;
        if(surfaced && tele>.98){
          const result=stepFin(state,id,{framed,surfaced},dt);
          if(result){
            donePass=true;
            repeated=id;
            repeatUntil=age+1.05;
            if(result==="new"){caught.push(id);ui.save();ui.cue("secured");}
          }
          ui.marker("dorsal",mark,{value:state.fins[id],kind:"dorsal",edge:true});
        } else ui.marker("wake",world.project(lead),{kind:"edge",edge:true,size:23});
        finBadges();
        ui.line(age<hint ? "들어간 자리보다 조금 앞을 보고 있으렴." : quota ? "서로 다른 돌고래 셋을 담아 봐요." : "물 위로 나온 등지느러미를 담아요.");
        return false;
      }

      finBadges();
      if(!state.finRadio){ui.radio();return false;}
      ui.lens("jump");
      if(!shot){
        jumpAge+=dt;
        const jump=jumpAt(jumpAge);
        const scale=world.filmScale(jumpLens);
        yaw=filmPan(yaw,axis,jump.bearing,scale.focal,scale.width*.355,dt);
        if(jump.attempt!==lastAttempt){
          if(lastAttempt>=0 && ++jumpMisses===3) nudge=age+4;
          lastAttempt=jump.attempt;
          jumpSound=0;
          ui.whistle();
        }
        if (jump.time>=0 && jumpSound===0) {
          jumpSound=1;
          ui.cue("lift");
        } else if (jump.time>=JUMP.length && jumpSound===1) {
          jumpSound=2;
          ui.cue("splash");
        }
        leadJump(jumpAge,jump,dt);
        world.setupCamera({yaw,time:now,dt,tele:1,lens:jumpLens,tilt:1.35,warm:smooth(jumpAge/2.3)*.82,sun:jump.bearing-.022});
        if(jump.time<=JUMP.length)
          ui.marker("jump",world.project(pointAt(jump.bearing,jump.time>0 ? jump.height*2.89+.42 : .06)),{kind:"foam",edge:true});
        ui.hold(true);
        ui.line(age<nudge ? "거품이 일면 곧 뛰어오른단다." : "거품이 이는 곳을 봐요. 꾹 누르고, 가장 높을 때 놓아요.");
        return false;
      }

      shotAge+=dt;
      if(shotAge<2.39) {
        ui.lens("photo");
        let t=JUMP.length/2-.23+Math.min(shotAge,1.04)*.58+Math.max(0,shotAge-1.04)*.97;
        if (!landingSound && t>=JUMP.length) {landingSound=true;ui.cue("splash");}
        if(!snapped && t>=JUMP.length/2){t=JUMP.length/2;snapped=true;ui.takePhoto();}
        const u=limit(t/JUMP.length,0,1);
        const jump={...shot,time:t,u,height:Math.sin(Math.PI*u),pitch:Math.cos(Math.PI*u)};
        leadJump(t,jump,dt);
        follow.copy(ocean.dolphins[0].root.position);
        follow.y+=.08;
        const close=smooth(shotAge/.36);
        const wide=smooth((shotAge-1.46)/.79);
        world.setupCamera({yaw,time:now*.65,dt,tele:1,lens:mix(mix(jumpLens,6.28,close),10.4,wide),subject:follow,track:close,tilt:1.35,warm:.97,sun:shot.bearing-.022});
      } else {
        ui.lens("jump");
        const after=shotAge-2.39;
        const center=schoolJump(after,shot,dt);
        const sign=shot.attempt%2 ? -1 : 1;
        ocean.spray.fixed(7,center.x+2.30*sign,center.z,(shotAge-landingAt)*.97,1.22);
        if (after>=.12 && after-dt<.12) ui.cue("lift");
        if (after>=1.75 && after-dt<1.75) ui.cue("splash");
        center.y=1.46;
        world.setupCamera({yaw,time:now,dt,tele:1,lens:10.4,subject:center,track:1,warm:1,sun:shot.bearing-.022});
      }
      ui.line(shotAge>1.5 ? "남방큰돌고래를 영상에 담았어요!" : "");
      ui.captured(shotAge<.36);
      if(shotAge<5.78)return false;
      state.leap=true;
      ui.save();
      return true;
    },
  };
}

export function buoyFilm(world,ocean,time,dt) {
  for(const [i,dolphin] of ocean.dolphins.entries()){
    const x=(time-1.10)*3.5-i*1.75;
    dolphin.root.position.set(x,-2.85-i*.15+.13*Math.sin(time*2.7+i),-4.6-(i%3)*1.58);
    dolphin.root.rotation.y=-.23;
    dolphin.update(time+i*.25,dt,{speed:.86});
  }
  world.setupCamera({time,dt});
}
