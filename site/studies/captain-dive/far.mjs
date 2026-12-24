import { nextStage, farMode, farStore, chapter4Finished, chapter4Key, stage, advanceFar, shipDone, turtleDone } from "./far-gate.mjs?v=kid38";
import { dialogue } from "./far-dialogue.mjs?v=kid38";
import { talkBox } from "./reef-talk.mjs?v=kid38";
import { farWorld } from "./far-world.mjs?v=kid38";
import { STICK_RANGE, stickAxes, stickCenter } from "./reef-controls.mjs?v=kid38";
import { newSwimmer, swim, deltaAngle, blend } from "./reef-motion.mjs?v=kid38";
import { steerFine, swimGain } from "./reef-aim.mjs?v=kid38";
import { shipHints, nextKnot, shipTask, stepShip, angleTo, withinFan } from "./far-ship-dive.mjs?v=kid38";
import { TURTLE_RANGE, stepFilm, blocksAscent, turtlePartAngle, turtlePath, turtleAvoids, turtleClearance } from "./far-film.mjs?v=kid38";
import { dolphinView, buoyFilm } from "./far-dolphin-view.mjs?v=kid38";
import { vec } from "./far-sea.mjs?v=kid38";
import { CaptureAudio } from "../faceted-habitat/audio.mjs";
import { digitalTank } from "./far-exhibit.mjs?v=kid38";
import { farGuide, pastTalks, guideStore, words as guideWords } from "./reef-guide.mjs?v=kid38";
import { guideView, guideCard, guideNote, pageOver, toolButton, backCloses } from "./reef-guide-view.mjs?v=kid38";
import { pastEntry } from "./reef-past.mjs?v=kid38";
import { farNotePage } from "./far-notebook.mjs?v=kid38";
import { reefSpecies, speciesIdFrom } from "./reef-species.mjs?v=kid38";
import { chapterNotebookKey } from "./reef-compare-lines.mjs?v=kid38";
import { journeyKey } from "./reef-settings.mjs?v=kid38";

const $ = id => document.getElementById("far-" + id);
const mode = farMode(new URLSearchParams(location.search));
const storage = () => mode?.trial ? sessionStorage : localStorage;
if (!mode || !mode.trial && !chapter4Finished(storage,false) || mode.revisit && farStore(storage,{}).read().stage !== stage.done) {
  location.replace("reef.html");
} else {
  open().catch(error => {
    console.error(error);
    location.replace("reef.html");
  });
}

async function open() {
  const store = farStore(storage,mode), state = store.read();
  const canvas = $("water"), ui = $("hud"), text = $("line"), hold = $("hold"), picture = $("picture");
  const startTalk = talkBox(document.getElementById("talk"));
  const paused = $("paused"), stick = document.getElementById("stick");
  const clock = { previous: 0, age: 0, time: 0, saved: 0 };
  const marks = new Map(), save = () => { store.save(state); clock.saved = clock.time; };
  const terrain = { bottom: () => -6.4, waterPose: () => 1, routeDepth: () => 3.79 };
  const clearCliffs = [];
  const world = await farWorld(canvas);
  const player = newSwimmer();
  const art = $("art").querySelector("img");
  const deck = "reef.html";
  for (const exit of [$("return"), $("back"), paused.querySelector("a")]) exit.href = deck;
  let current, ocean, dolphin, exhibit, partAge = 0, timer, active, lastRobot, releasedAt, blockedTime;
  const audio=new CaptureAudio();
  let turnInput, pressId, savedPhoto, queuedPhoto, takePhoto, displayBadges, talkDone = false;
  let roamAge, shyX, shyZ, shyUntil=0, shipFinish, repairFace;
  const keys = new Set();
  const point = vec();
  const resetPointer = () => {
    if (turnInput && canvas.hasPointerCapture(turnInput.id)) canvas.releasePointerCapture(turnInput.id);
    turnInput = null;
    stick.hidden = true;
    player.rearTime = 0;
    player.driving = false;
  };
  const stopInput = () => {
    resetPointer();
    pressId = undefined;
    hold.dataset.down = "false";
    dolphin?.cancel();
    keys.clear();
  };
  const gameStage = () => [stage.ship,stage.turtle,stage.dolphin].includes(current);
  // The strip, its card, the notebook and the aquarium stop the sea like the pause does.
  const back = backCloses();
  const afterOverlay = run => {
    back.closed();
    clock.previous = 0;
    syncSound();
    run?.();
  };
  const strip = guideView({ host: $("guide"), onPress: openCard });
  const guideBox = guideCard({ onClose: afterOverlay });
  const noteBook = guideNote({ onClose: afterOverlay });
  const over = pageOver({
    onClose: afterOverlay,
    onMessage(data, close) {
      if (data?.type === "captain-hunt") {
        // The fish lives in the near sea: keep the choice and go back to the small boat.
        const id = speciesIdFrom(String(data.id)), leave = !mode.trial && !$("return").hidden;
        close();
        if (id === null || !leave) return;
        const memo = guideStore(storage);
        memo.save({ ...memo.read(), pick: id });
        save();
        location.href = deck;
      } else if (data?.type === "captain-tank-lost") close();
    },
  });
  const tools = document.createElement("div"), tankTool = toolButton("guide-tank","tank"), noteTool = toolButton("guide-note-open","note");
  tools.className = "guide-tools";
  tools.hidden = true;
  tools.append(tankTool,noteTool);
  ui.append(tools);
  const halted = () => paused.open || guideBox.open || noteBook.open || over.open;
  const canPlay = () => gameStage() && !halted() && !document.hidden && !document.getElementById("talk").open;
  // How to do it shows when it changes and again after a quiet while. The card always has it.
  const HINT = { show: 6, every: 20 }, hintAt = new Map();
  let tip = "";
  const line = value => {
    let shown = value;
    if (gameStage() && value && !value.endsWith("!")) {
      tip = value;
      const last = hintAt.get(value);
      if (last === undefined || clock.time-last >= HINT.every) hintAt.set(value,clock.time);
      if (clock.time-hintAt.get(value) >= HINT.show) shown = "";
    } else tip = "";
    if (shown && text.textContent !== shown) text.textContent = shown;
    if (text.hidden === !shown) return;
    text.hidden = !shown;
    // One line at the bottom, as before: the page's own line takes the strip's place while it shows.
    refreshGuide(true);
  };
  let guide = null, guideDue = 0;
  function refreshGuide(force) {
    // Real time: the sea's own clock stands still during a talk.
    const stamp = performance.now();
    if (!force && stamp < guideDue && guide) return;
    guideDue = stamp+250;
    guide = farGuide(state);
    // Between two tasks the page tells its own story; the strip waits for the next task.
    const playing = gameStage() && !guide.talk && !document.getElementById("talk").open, show = playing && text.hidden;
    if (show) strip.render(guide,false);
    strip.hidden = !show;
    tools.hidden = !playing;
    document.body.dataset.guide = String(show);
  }
  const stopFor = open => {
    if (!gameStage() || halted() || document.hidden || document.getElementById("talk").open) return false;
    stopInput();
    save();
    refreshGuide(true);
    back.opened(open);
    return true;
  };
  function openCard() {
    if (!stopFor(() => guideBox.close())) return;
    guideBox.show({ ...guide, tip }, [[guideWords.go, null, true]]);
    syncSound();
  }
  const saved = key => {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  };
  function openNote() {
    if (!stopFor(() => noteBook.close())) return;
    // The near sea's records are only read here, and only where they are the captain's own.
    const record = saved(journeyKey) ?? {}, own = !mode.trial;
    const counts = Array.isArray(record.counts) ? record.counts : [];
    noteBook.show({
      guide: { ...guide, tip },
      cards: reefSpecies.map((s,id) => ({ id, name: s.name, got: counts[id] > 0 })),
      total: reefSpecies.filter((_,id) => counts[id] > 0).length + "/" + reefSpecies.length,
      pages: [farNotePage(storage,mode.trial)].filter(Boolean),
      talks: pastTalks({ record: own ? record : {}, note: own ? saved(chapterNotebookKey) : null,
        restore: own ? saved(chapter4Key) : null, far: state }).map(pastEntry),
      onCard: id => openTank(id),
      // Seeing a talk again changes no record: it only plays and returns to the notebook.
      onTalk: ({ scene }) => talk(scene,openNote),
    });
    syncSound();
  }
  function openTank(id) {
    if (!stopFor(() => over.close())) return;
    over.show("tank.html?embed=1" + (id == null ? "" : "&card=" + id), guideWords.tank);
    syncSound();
  }
  tankTool.onclick = () => openTank();
  noteTool.onclick = openNote;
  const frameOn = value => { $("frame").hidden = !value; };
  const showHold = value => {
    hold.hidden = !value;
    document.body.dataset.hold = String(value);
  };
  function badges(kinds, values, flash, profiles = []) {
    const finIcons = kinds === "fin";
    const list = finIcons ? ["fin","fin","fin"] : kinds;
    const key = list.join("|");
    const root = $("progress");
    if (displayBadges !== key) {
      displayBadges = key;
      root.replaceChildren(...list.map(kind => {
        const item = document.createElement("span");
        item.className = "far-badge " + kind;
        const icon = document.createElement("i");
        if (kind === "anchor") icon.textContent = "⚓";
        item.append(icon);
        return item;
      }));
    }
    Array.from(root.children).forEach((item,i) => {
      item.style.setProperty("--fill", 100*values[i] + "%");
      item.dataset.full = String(values[i] === 1);
      item.dataset.flash = String(i === flash);
      if (finIcons) item.firstElementChild.style.clipPath=profiles[i] ?? "";
    });
  }
  function marker(id, pos, { value = 0, opacity = 1, size, kind = "ring", edge = false } = {}) {
    if (pos.behind && !edge) return;
    if (!edge && (Math.abs(pos.x) > 1 || Math.abs(pos.y) > 1)) return;
    let item = marks.get(id);
    if (!item) {
      item = document.createElement("span");
      item.className = "far-marker";
      $("targets").append(item);
      marks.set(id,item);
    }
    const off = pos.behind || Math.abs(pos.x) > .90 || Math.abs(pos.y) > .79;
    const sign = pos.behind ? -1 : 1;
    const limit = (v,max) => Math.max(-max,Math.min(max,v));
    item.hidden = false;
    item.dataset.kind = off && edge ? "edge" : kind;
    item.style.left = 50 + 50*limit(pos.x*sign,.91) + "%";
    item.style.top = 50 - 50*limit(pos.y,.72) + "%";
    item.style.opacity = opacity;
    if (kind === "dorsal") item.style.top = 50 - 50*limit(pos.y+.065,.72) + "%";
    item.style.setProperty("--fill",value*100+"%");
    if (size) item.style.setProperty("--size",size+"px");
  }
  function bearingCue(heading, mode) {
    const cue=$("bearing");
    cue.hidden=false;
    cue.dataset.mode=mode;
    cue.firstElementChild.style.transform="rotate("+heading+"rad)";
  }
  function cue(type) {
    if (halted() || document.hidden || audio.ctx?.state!=="running") return;
    if (type==="lift") {
      audio.noise(.22,.12,1250);
      audio.tone(340,680,.15,.08);
    } else if (type==="splash") {
      audio.noise(.49,.24,890);
      audio.tone(240,90,.26,.11);
    } else if (type==="whistle") {
      audio.tone(1410,2380,.26,.115);
      audio.tone(2380,1610,.27,.099,.24);
    } else audio.cue(type);
  }
  function activateSound() {
    if (halted() || document.hidden) return;
    const first=!audio.ctx;
    audio.unlock();
    if (first && current===stage.dolphin && !state.found) {
      audio.ctx?.resume().then(()=>cue("whistle")).catch(()=>{});
    }
  }
  function syncSound() {
    if (halted() || document.hidden) audio.ctx?.suspend().catch(()=>{});
    else audio.ctx?.resume().catch(()=>{});
  }
  const whistle=()=>cue("whistle");

  function talk(scene, after) {
    stopInput();
    startTalk(scene,after);
  }
  function displayArt(kind, file) {
    picture.dataset.art = kind;
    art.src = file + "?v=kid38";
    picture.hidden = false;
    $("jeju").hidden = kind !== "map";
    $("title").hidden = kind !== "cover";
  }
  function setStage() {
    stopInput();
    current = state.stage;
    clock.age = 0;
    $("return").hidden=current>=stage.grandpa;
    paused.querySelector("a").hidden=current>=stage.grandpa;
    $("resume").textContent=[stage.ship,stage.turtle].includes(current) ? "계속 잠수" : "계속하기";
    $("radio").hidden=true;
    partAge = 0;
    timer = null;
    active = null;
    lastRobot = null;
    releasedAt = null;
    shipFinish = null;
    talkDone = false;
    savedPhoto = false;
    queuedPhoto = false;
    takePhoto = false;
    document.body.dataset.ending = "false";
    canvas.hidden = true;
    frameOn(false);
    showHold(false);
    displayBadges = null;
    $("progress").replaceChildren();
    for (const item of marks.values()) item.hidden = true;
    $("frame").dataset.captured = "false";
    $("back").hidden = true;
    $("bearing").hidden=true;
    picture.hidden = true;
    $("gallery").hidden = true;
    exhibit?.dispose();
    exhibit = null;
    $("gallery").replaceChildren();
    hintAt.clear();
    line("");

    if (current === stage.harbor) {
      displayArt("harbor","harbor-repair.webp");
      talk(dialogue.harborGrandpa, () => { timer = 1.05; });
    } else if (current === stage.ship || current === stage.repair) {
      ocean = world.show("ship");
      canvas.hidden = false;
      if (current === stage.ship) {
        Object.assign(player,newSwimmer(),{x: .35,y:-3.79,z:11.45,heading:0});
        player.aimBase = undefined;
        player.driveX = player.driveZ = 0;
        repairFace = null;
      } else {
        if (repairFace) Object.assign(player,repairFace);
        else Object.assign(player,newSwimmer(),{x: .35,y:-3.79,z:10.7,heading:0});
        talk(dialogue.repair, next);
      }
    } else if (current === stage.departure || current === stage.turtleTalk) {
      ocean = world.show("departure");
      canvas.hidden = false;
      if (current === stage.turtleTalk) talk(dialogue.turtle,next);
    } else if (current === stage.turtle || current === stage.dolphinTalk) {
      ocean = world.show("turtle");
      canvas.hidden = false;
      if (current === stage.turtle) {
        Object.assign(player,newSwimmer(),{x: -1.28,y:-3.79,z:5.30,heading:1.68,driveX:0,driveZ:0,aimBase:undefined});
        roamAge = 0;
        shyX = shyZ = shyUntil = blockedTime = 0;
      } else {
        if (!Number.isFinite(roamAge)) roamAge = shyX = shyZ = 0;
        if (player.y > -1) Object.assign(player,{x:-.8,y:-3.79,z:4.5,heading:0});
        talk(dialogue.dolphinGrandpa, () => talk(dialogue.dolphinMorgan,next));
      }
    } else if (current === stage.dolphin) {
      ocean = world.show("dolphin");
      canvas.hidden = false;
      frameOn(true);
      dolphin = dolphinView(world,ocean,state,{
        marker, badges, line, hold: showHold, save, whistle, cue,
        lens: value => { $("frame").dataset.lens = value; },
        radio() {
          if (talkDone) return;
          talkDone = true;
          talk(dialogue.finRadio, () => { state.finRadio = true; save(); });
        },
        captured: value => { $("frame").dataset.captured = String(value); },
        willSavePhoto() { stopInput(); },
        takePhoto() { if (!savedPhoto) queuedPhoto = true; },
      });
    } else if (current === stage.buoy || current === stage.grandpa) {
      ocean = world.show("buoy");
      canvas.hidden = false;
      if (current === stage.grandpa) talk(dialogue.grandpa,next);
    } else if (current === stage.exhibit || current === stage.coverTalk) {
      world.hide();
      $("gallery").hidden = false;
      exhibit = digitalTank($("gallery"));
      if (current === stage.coverTalk) talk(dialogue.cover,next);
    } else if (current === stage.cover) {
      displayArt("cover","note-cover.webp");
    } else if (current === stage.map || current === stage.done) {
      displayArt("map","world-map.webp");
      $("back").hidden = false;
      if (current===stage.map) cue("recovered");
      document.body.dataset.ending = "true";
      if (current === stage.done) line("세계 바다가 꼬마 선장을 기다려요.");
    }
  }
  function next() {
    const to = nextStage(current,mode.revisit);
    while (state.stage < to) if (!advanceFar(state,state.stage+1)) return;
    save();
    setStage();
    refreshGuide(true);
  }
  function readAxis() {
    const keyX = Number(keys.has("ArrowRight"))-Number(keys.has("ArrowLeft"));
    const keyZ = Number(keys.has("ArrowDown"))-Number(keys.has("ArrowUp"));
    return turnInput ? [turnInput.x,turnInput.z] : [keyX,keyZ];
  }
  function stepSwim(dt, ship) {
    let [ax,az] = readAxis();
    const heading = turnInput?.bearing ?? 0;
    const x = ax*Math.cos(heading)-az*Math.sin(heading);
    const z = ax*Math.sin(heading)+az*Math.cos(heading);
    ax=x; az=z;
    if (steerFine(player,ax,az,dt)) ax=az=0;
    else if (player.driving) {
      const m = Math.hypot(ax,az);
      if (m > 0 && m < 1) { const gain = swimGain(m); ax *= gain; az *= gain; }
    }
    const last = {x:player.x,z:player.z};
    swim(player,ax,az,dt,undefined,clearCliffs,ship ? -11.8 : -12.0,12.2,terrain);
    if (ship && Math.hypot((player.x-1.03)/1.17,(player.z+7.49)/1.05) < 1) {
      player.x=last.x;
      player.z=last.z;
    }
  }
  function sweepPoint(center, index) {
    const bearing = angleTo(player, center);
    const offset = (index - 1) * .48;
    return center.clone().add(vec(Math.cos(bearing) * offset, -.08, Math.sin(bearing) * offset));
  }
  function shipCue(targets, work, activeTarget) {
    const anchorRoom = item => player.x >= item.point.x+.84;
    const pending=targets.filter(target=>!target.done && (target.kind!=="net" || target.index===nextKnot(work)));
    const nearest = pending.reduce((best,item)=>{
      const distance = Math.hypot(item.point.x-player.x,item.point.z-player.z);
      const rank = distance + (item.visible ? 0 : .65) + (item.kind==="anchor" && !anchorRoom(item) ? .22 : 0);
      return !best || rank<best.rank ? {item,rank} : best;
    },null);
    const target=activeTarget ?? nearest?.item;
    if(!target){$("bearing").hidden=true;return;}
    const {kind,index,point}=target;
    const distance=Math.hypot(point.x-player.x,point.z-player.z);
    let aim=distance<4.0 && target.visible;
    let mark=point;
    if(kind==="anchor" && (!anchorRoom(target) || !aim)){
      aim=false;
      mark=vec(point.x+2.35,point.y,point.z+1.38);
    }
    if(kind==="barnacles"){
      if(!aim || Math.abs(player.x-point.x)<.30){
        aim=false;
        mark=vec(Math.sign(point.x)*2.46,point.y,point.z+1.55);
      } else {
        const indexToSweep=work.barnacles[index].findIndex(v=>v<1);
        if(indexToSweep>=0)mark=sweepPoint(point,indexToSweep);
      }
    }
    bearingCue(deltaAngle(player.heading,angleTo(player,mark)),aim?"aim":"move");
  }
  function shipFrame(dt, playable) {
    const work = state.ship;
    if (playable && dt > 0 && shipFinish === null) stepSwim(dt,true);
    world.setupCamera({p:player,time:clock.time,dt});
    for (const target of ocean.targets) {
      const {index,kind,point} = target;
      target.done = kind === "net" ? work.knots[index] === 1 : kind === "anchor" ? work.anchor === 1 : work.barnacles[index].every(v => v === 1);
      target.visible = kind !== "barnacles" || point.x*player.x >= -.31;
      const reach = Math.hypot(player.x-point.x,player.z-point.z);
      if (target.done || !target.visible || reach > 6.3) continue;
      const pos = world.project(point);
      if (kind === "net") {
        const next = index === nextKnot(work);
        marker(kind+index,pos,{kind:next ? "next":"wrong",value:work.knots[index],edge:next && reach<4.4,opacity:next ? 1 : .56});
      } else if (kind === "barnacles") {
        // Three points across the shell bed make a small lateral sweep visible.
        for (let i=0; i<3; i++) {
          const q = sweepPoint(point,i), clean=work.barnacles[index][i]===1;
          marker(kind+index+"-"+i,world.project(q),{kind:"sweep",size:clean ? 11 : 25,value:work.barnacles[index][i],opacity:clean ? .21 : 1});
        }
      } else marker(kind,pos,{value:work.anchor,edge:reach<4.8, kind:player.x>=point.x+.82 ? "next" : "wrong"});
    }
    const task = shipTask(player,ocean.targets,work);
    const target = task.active;
    let sweep = -1;
    if (target?.kind === "barnacles") {
      const near = [0,1,2].map(i => ({
        i, d: Math.abs(deltaAngle(player.heading,angleTo(player,sweepPoint(target.point,i)))),
      })).sort((a,b)=>a.d-b.d)[0];
      if (near.d < .16) sweep=near.i;
    }
    const working = !!target && !task.wrong && (target.kind !== "barnacles" || sweep >= 0 && work.barnacles[target.index][sweep]<1);
    const netDone = work.knots.every(v=>v===1);
    if (playable && working) {
      const complete=stepShip(work,task,dt,sweep);
      if (complete || target.kind==="barnacles" && work.barnacles[target.index][sweep]===1) {
        cue(target.kind==="anchor" ? "dock" : "secured");
        save();
      }
      if (!netDone && work.knots.every(v=>v===1)) releasedAt=clock.time;
    }
    active = working ? target : null;
    if (target && working) lastRobot=target;
    const robotSpot = active?.point ?? lastRobot?.point;
    ocean.robot.pose(player,dt,clock.time,{aim:robotSpot, lightOn:working, working, waiting:!working && !!robotSpot});
    ocean.cargo.visible = work.knots.every(v=>v===1);
    const ship = ocean.ship;
    ship.net.visible = !ocean.cargo.visible;
    ship.net.scale.setScalar(task.wrong ? .989+.011*Math.sin(clock.time*11) : 1);
    for (const [i,item] of ocean.targets.filter(q=>q.kind==="net").entries()) {
      item.loop.visible = !item.done;
      item.loop.position.copy(item.point);
      if (i === nextKnot(work)) item.loop.position.y += Math.sin(clock.time*6)*.10;
      item.loop.rotation.y = -player.heading;
    }
    ship.patches.forEach((patch,i)=>{ patch.visible=!work.barnacles[i].every(v=>v===1); });
    ship.anchor.visible = work.anchor < 1;
    if (releasedAt !== null) ship.propeller.rotation.x=Math.min(1,(clock.time-releasedAt)/1.15)*Math.PI*2;
    ocean.beam(player, target?.point,working);
    if (playable) shipCue(ocean.targets,work,working ? target : null);
    badges(["net","barnacles","anchor"],[
      work.knots.reduce((sum,v)=>sum+v,0)/3,
      work.barnacles.flat().reduce((sum,v)=>sum+v,0)/15,
      work.anchor,
    ]);
    if (shipDone(work)) {
      line("배 밑이 깨끗해졌어요!");
      shipFinish ??= clock.age;
      if (playable && clock.age-shipFinish>2.05) {
        repairFace={...player};
        takePhoto="ship";
        return true;
      }
    } else line(shipHints[target?.kind ?? task.nearest?.kind] ?? "배 밑을 살펴봐요.");
    return false;
  }
  function turtleFrame(dt, playable) {
    if (playable && dt > 0 && !turtleDone(state.turtle)) stepSwim(dt,false);
    const animal = ocean.turtle;
    const route = turtlePath(roamAge);
    const blocked = route.rising && blocksAscent(player,animal.root.position,route.heading);
    blockedTime = blocked ? blockedTime+dt : 0;
    const place={x:route.x+shyX,y:route.y-Math.min(.61,blockedTime*.30),z:route.z+shyZ};
    if (dt>0 && turtleAvoids(player,place,route.heading)) shyUntil=clock.time+.72;
    const avoiding=clock.time<shyUntil;
    if (avoiding) {
      place.x+=Math.cos(route.heading)*dt*1.1;
      place.z+=Math.sin(route.heading)*dt*1.1;
    } else {
      place.x=route.x+shyX*(1-blend(.52,dt));
      place.z=route.z+shyZ*(1-blend(.52,dt));
    }
    const safe=turtleClearance(player,place,route.heading);
    shyX=safe.x-route.x;
    shyZ=safe.z-route.z;
    const distance=Math.hypot(player.x-safe.x,player.y-safe.y,player.z-safe.z);
    if (!blocked) roamAge += dt;
    animal.root.position.set(safe.x,safe.y,safe.z);
    animal.root.rotation.y=-route.heading;
    animal.update(clock.time,dt,{speed:avoiding ? 1 : .66, turn: blocked ? .86 : .15});
    ocean.ring.position.copy(animal.root.position);
    ocean.ring.position.y -= .66;
    ocean.outerRing.position.copy(ocean.ring.position);
    ocean.ring.material.opacity = .23 - .14*(distance<TURTLE_RANGE[0]);
    ocean.sectorParent.position.set(player.x,player.y,player.z);
    ocean.sectorParent.rotation.y=-player.heading;
    world.setupCamera({p:player,time:clock.time,dt});
    const v=player.x-animal.root.position.x, w=player.z-animal.root.position.z;
    const d=Math.max(.01,Math.hypot(v,w));
    const along=(v*Math.cos(route.heading)+w*Math.sin(route.heading))/d;
    const side=Math.abs(w*Math.cos(route.heading)-v*Math.sin(route.heading))/d;
    let visibleFace=false;
    for (const [i,node] of Object.values(animal.points).entries()) {
      const q=node.getWorldPosition(point);
      if (i===1 && w*Math.cos(route.heading)-v*Math.sin(route.heading)<0) {
        const center=animal.root.position;
        q.x=2*center.x-q.x;
        q.z=2*center.z-q.z;
      }
      const mark=world.project(q);
      const visible=turtlePartAngle(i,along,side,player.y-animal.root.position.y);
      const aimed=!mark.behind && Math.abs(mark.x)<.82 && Math.abs(mark.y)<.80 && withinFan(player,q,.44);
      const bright=visible && !blocked && !avoiding && distance>=TURTLE_RANGE[0] && distance<=TURTLE_RANGE[1];
      if (bright && state.turtle[i]<1) visibleFace=true;
      if (playable && stepFilm(state.turtle,i,{distance,aimed,blocked:blocked||avoiding,visible},dt)) {cue("secured");save();}
      marker("turtle"+i,mark,{ value:state.turtle[i], size: [22,27,30][i],
        opacity: bright ? 1 : .24,kind:state.turtle[i]===1 ? "recorded":"ring"});
    }
    badges(["head","flipper","shell"],state.turtle);
    if(playable && !turtleDone(state.turtle)){
      const close=distance<TURTLE_RANGE[0]+.17 || avoiding;
      const bearing=angleTo(player,animal.root.position)+(close ? Math.PI : 0);
      const delta=deltaAngle(player.heading,bearing);
      bearingCue(delta,close ? "near" : distance>13.1 ? "move" : visibleFace || Math.abs(delta)>.24 ? "aim" : "wait");
    } else $("bearing").hidden=true;
    if (turtleDone(state.turtle)) {
      line("바다거북을 영상에 담았어요!");
      partAge += dt;
      if (partAge>.26 && !savedPhoto) { queuedPhoto = true; takePhoto = "turtle"; }
      return playable && partAge>1.9;
    }
    line(distance > 9 ? "바다거북을 찾아봐요." : "거북이 올 자리에서 기다려 봐요.");
    if (distance > 7.7) marker("turtle-direction",world.project(animal.root.position),{kind:"edge",edge:true,opacity:.65});
    return false;
  }

  function pointStick(e) {
    if (e.pointerId !== turnInput?.id) return;
    const a=stickAxes(e.clientX-turnInput.left,e.clientY-turnInput.top);
    turnInput.x=a.x;
    turnInput.z=a.z;
    stick.firstElementChild.style.transform="translate("+ a.x*STICK_RANGE +"px,"+ a.z*STICK_RANGE +"px)";
  }
  canvas.addEventListener("pointerdown", e => {
    if (!canPlay() || turnInput || e.button !== 0) return;
    e.preventDefault();
    activateSound();
    turnInput={id:e.pointerId,left:e.clientX,top:e.clientY,x:0,z:0,bearing:player.heading};
    const center=stickCenter(e.clientX,e.clientY,canvas.clientWidth,canvas.clientHeight,{
      map:ui.querySelector(".far-header").getBoundingClientRect(),
      notes:!text.hidden ? text.getBoundingClientRect() : strip.hidden ? null : strip.root.getBoundingClientRect(),
      wand:hold.hidden ? null : hold.getBoundingClientRect(),
    });
    stick.style.left=center.x+"px";
    stick.style.top=center.y+"px";
    canvas.setPointerCapture(e.pointerId);
    stick.hidden=false;
    pointStick(e);
  });
  canvas.addEventListener("pointermove",pointStick);
  for (const event of ["pointerup","lostpointercapture","pointercancel"]) canvas.addEventListener(event,e=>{
    if (e.pointerId===turnInput?.id) resetPointer();
  });
  document.addEventListener("pointerdown",activateSound,{once:true,capture:true});
  hold.onpointerdown = e => {
    if (!canPlay() || pressId!==undefined) return;
    e.preventDefault();
    hold.setPointerCapture(e.pointerId);
    pressId=e.pointerId;
    hold.dataset.down="true";
    dolphin.press();
  };
  hold.onpointerup = e => {
    if (pressId!==e.pointerId) return;
    pressId=undefined;
    hold.dataset.down="false";
    if (canPlay()) dolphin.release();
  };
  hold.onpointercancel = hold.onlostpointercapture = e => {
    if (pressId!==e.pointerId) return;
    pressId=undefined;
    hold.dataset.down="false";
    dolphin.cancel();
  };
  document.addEventListener("keydown",e=>{
    if (!canPlay()) return;
    if (e.key.startsWith("Arrow")) { e.preventDefault(); keys.add(e.key); }
    if (e.code==="Space" && !hold.hidden && !e.repeat) { e.preventDefault(); dolphin.press(); hold.dataset.down="true"; }
  });
  document.addEventListener("keyup",e=>{
    keys.delete(e.key);
    if (e.code==="Space" && hold.dataset.down==="true") {
      hold.dataset.down="false";
      if (canPlay()) dolphin.release();
    }
  });
  document.getElementById("pause").onclick=()=>{
    stopInput();
    save();
    paused.showModal();
    syncSound();
  };
  $("resume").onclick=()=>paused.close();
  paused.addEventListener("close",syncSound);
  document.addEventListener("visibilitychange",()=>{ stopInput(); save(); clock.previous=0; syncSound(); });
  addEventListener("resize",stopInput);
  // A second picture can take the graphics away. Give them back by closing it.
  canvas.addEventListener("webglcontextlost",event=>{ event.preventDefault(); over.close(); });
  addEventListener("pagehide",()=>{
    save();
    stopInput();
    exhibit?.dispose();
    world.dispose();
    audio.ctx?.close().catch(()=>{});
  },{once:true});
  addEventListener("pageshow",event=>{ if (event.persisted) location.reload(); });
  $("back").onclick=()=>{
    if (current===stage.map) {
      advanceFar(state,stage.done);
      save();
    }
  };
  ui.hidden=false;
  $("loading").hidden=true;
  setStage();
  save();
  refreshGuide(true);
  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = clock.previous ? (now-clock.previous)/1000 : 0;
    clock.previous=now;
    if (document.hidden || halted()) return;
    const talking=document.getElementById("talk").open;
    const dt=talking ? 0 : Math.min(elapsed,.125);
    clock.time+=dt;
    clock.age+=dt;
    for (const item of marks.values()) item.hidden=true;
    let done=false;
    if (current===stage.harbor && timer!==null && (timer-=dt)<=0) {
      timer=null;
      talk(dialogue.harborCrew,next);
    } else if (current===stage.ship || current===stage.repair) done=shipFrame(dt,current===stage.ship && !talking);
    else if (current===stage.departure || current===stage.turtleTalk) {
      ocean.ship.root.position.z=-12-Math.min(4,clock.age)*2.5;
      ocean.ship.root.position.x= -.55*clock.age;
      ocean.ship.root.position.y=.075*Math.sin(clock.time*2.1);
      world.setupCamera({time:clock.time,dt});
      if (current===stage.departure) {
        $("radio").hidden=false;
        done=clock.age>=4;
      }
    } else if (current===stage.turtle || current===stage.dolphinTalk) done=turtleFrame(dt,current===stage.turtle && !talking);
    else if (current===stage.dolphin && !talking) done=dolphin.tick(dt,readAxis()[0],clock.time);
    else if (current===stage.buoy || current===stage.grandpa) {
      buoyFilm(world,ocean,current===stage.grandpa ? 3.1 : clock.age,dt);
      done=current===stage.buoy && clock.age>=6;
    } else if (current===stage.exhibit) {
      line(clock.age<2.65 ? "수족관에 디지털 수조가 생겼어요." : "손님들이 제주 바다의 큰 생물을 만나요.");
      done=clock.age>=5.65;
    } else if (current===stage.cover) done=clock.age>=5.1;
    else if (current===stage.map) {
      line(clock.age<2.35 ? "제주 바다 이야기를 마쳤어요." : "세계 바다가 꼬마 선장을 기다려요.");
      done=clock.age>=5.1;
    }
    if (!canvas.hidden && (!talking || current!==stage.dolphin)) {
      world.draw(clock.time);
      if ((queuedPhoto || done && takePhoto) && !savedPhoto) {
        store.photo(takePhoto || "dolphin",world.snap());
        queuedPhoto=false;
        savedPhoto=true;
      }
    }
    if (done && !talking) next();
    refreshGuide();
    if (clock.time-clock.saved>=1.5 && gameStage()) save();
  }
  requestAnimationFrame(frame);
}
