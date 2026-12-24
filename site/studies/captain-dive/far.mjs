import { nextStage, farMode, farStore, chapter4Finished, chapter4Key, stage, advanceFar } from "./far-gate.mjs?v=kid43";
import { dialogue } from "./far-dialogue.mjs?v=kid43";
import { talkBox } from "./reef-talk.mjs?v=kid43";
import { farWorld } from "./far-world.mjs?v=kid43";
import { STICK_RANGE, stickAxes, stickCenter } from "./reef-controls.mjs?v=kid43";
import { newSwimmer } from "./reef-motion.mjs?v=kid43";
import { hullView } from "./far-hull-view.mjs?v=kid43";
import { turtleView } from "./far-turtle-view.mjs?v=kid43";
import { dolphinView, buoyFilm } from "./far-dolphin-view.mjs?v=kid43";
import { CaptureAudio } from "../faceted-habitat/audio.mjs";
import { digitalTank } from "./far-exhibit.mjs?v=kid43";
import { farGuide, pastTalks, guideStore, words as guideWords } from "./reef-guide.mjs?v=kid43";
import { guideView, guideCard, guideNote, pageOver, toolButton, backCloses } from "./reef-guide-view.mjs?v=kid43";
import { pastEntry } from "./reef-past.mjs?v=kid43";
import { farNotePage } from "./far-notebook.mjs?v=kid43";
import { reefSpecies, speciesIdFrom } from "./reef-species.mjs?v=kid43";
import { chapterNotebookKey } from "./reef-compare-lines.mjs?v=kid43";
import { journeyKey } from "./reef-settings.mjs?v=kid43";
import { visit, visitEnds } from "./jeju-visit.mjs?v=kid43";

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
  const world = await farWorld(canvas);
  const player = newSwimmer();
  const art = $("art").querySelector("img");
  const deck = visit?.map ?? "reef.html";
  for (const exit of [$("return"), $("back"), paused.querySelector("a")]) exit.href = deck;
  let current, ocean, dolphin, turtle, hull, exhibit, timer;
  const audio=new CaptureAudio();
  let turnInput, pressId, savedPhoto, queuedPhoto, takePhoto, displayBadges, talkDone = false;
  let repairFace;
  const keys = new Set();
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
  // `always`: the reason a button is missing stays up for as long as it is true.
  const line = (value, always = false) => {
    let shown = value;
    if (gameStage() && value && !always && !value.endsWith("!")) {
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
  // Grandpa's line on the radio: his words as the boat sails, or others given for a moment.
  const radioNode = $("radio"), sailing = [radioNode.firstChild.textContent, radioNode.lastChild.textContent];
  function radio(words, speaker) {
    if (radioNode.hidden === !words && (!words || radioNode.lastChild.textContent === words)) return;
    radioNode.firstChild.textContent = words ? speaker : sailing[0];
    radioNode.lastChild.textContent = words || sailing[1];
    radioNode.hidden = !words;
    refreshGuide(true);
  }
  let guide = null, guideDue = 0;
  function refreshGuide(force) {
    // Real time: the sea's own clock stands still during a talk.
    const stamp = performance.now();
    if (!force && stamp < guideDue && guide) return;
    guideDue = stamp+250;
    guide = farGuide(state);
    // Between two tasks the page tells its own story; the strip waits for the next task.
    const playing = gameStage() && !guide.talk && !document.getElementById("talk").open, show = playing && text.hidden && !(hull && !$("radio").hidden);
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
    art.src = file + "?v=kid43";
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
    radio(null);
    if (current !== stage.turtle && current !== stage.dolphinTalk) {
      turtle?.dispose();
      turtle = null;
    }
    if (current !== stage.ship && current !== stage.repair) {
      hull?.dispose();
      hull = null;
    }
    if (!turtle && !hull) delete document.body.dataset.swim;
    timer = null;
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
      document.body.dataset.swim = "ship";
      // Come close, press, and the captain mends it: the view follows and never turns.
      if (current === stage.ship) repairFace = null;
      else if (repairFace) Object.assign(player,repairFace);
      hull ??= hullView({
        sea: ocean, hud: ui, state, player, fresh: !repairFace,
        axis: readAxis, line, badges, stop: stopInput, save, cue,
        point: (turn, distance) => strip.point(turn, distance),
        top: () => ($("radio").hidden ? text.hidden ? strip.root : text : $("radio")).getBoundingClientRect().bottom,
        greet: radio,
      });
      if (current === stage.repair) talk(dialogue.repair, next);
    } else if (current === stage.departure || current === stage.turtleTalk) {
      ocean = world.show("departure");
      canvas.hidden = false;
      if (current === stage.turtleTalk) talk(dialogue.turtle,next);
    } else if (current === stage.turtle || current === stage.dolphinTalk) {
      ocean = world.show("turtle");
      canvas.hidden = false;
      document.body.dataset.swim = "turtle";
      // Come close, press, look: the camera of chapter three, on a turtle that swims on.
      turtle ??= turtleView({
        sea: ocean, hud: ui, state, player, fresh: current === stage.turtle || !(player.y < -1),
        axis: readAxis, line, badges, stop: stopInput, save,
        point: (turn, distance) => strip.point(turn, distance),
        flash: () => cue("secured"),
        keep(photo) { if (!savedPhoto) savedPhoto = !!store.photo("turtle",photo); },
        top: () => (text.hidden ? strip.root : text).getBoundingClientRect().bottom,
      });
      if (current === stage.dolphinTalk) talk(dialogue.dolphinGrandpa, () => talk(dialogue.dolphinMorgan,next));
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
    if (visitEnds(current)) return;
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
  function shipFrame(dt, playable) {
    if (!hull.frame(dt,playable,clock.time)) return false;
    repairFace={...player};
    takePhoto="ship";
    return true;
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
    turnInput={id:e.pointerId,left:e.clientX,top:e.clientY,x:0,z:0};
    const center=stickCenter(e.clientX,e.clientY,canvas.clientWidth,canvas.clientHeight,{
      map:ui.querySelector(".far-header").getBoundingClientRect(),
      notes:!text.hidden ? text.getBoundingClientRect() : strip.hidden ? null : strip.root.getBoundingClientRect(),
      wand:(hold.hidden ? (turtle ?? hull)?.shutter : hold)?.getBoundingClientRect() ?? null,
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
    if (e.code==="Space" && (turtle ?? hull)?.press()) e.preventDefault();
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
    } else if (current===stage.turtle || current===stage.dolphinTalk) done=turtle.frame(dt,current===stage.turtle && !talking,clock.time);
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
