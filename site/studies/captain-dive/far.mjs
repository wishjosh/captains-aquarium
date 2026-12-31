import { nextStage, farMode, farStore, chapter4Finished, chapter4Key, stage, advanceFar } from "./far-gate.mjs?v=kid72";
import { dialogue } from "./far-dialogue.mjs?v=kid72";
import { talkBox } from "./reef-talk.mjs?v=kid72";
import { createCall } from "./reef-call.mjs?v=kid72";
import { farWorld } from "./far-world.mjs?v=kid72";
import { STICK_RANGE, stickAxes, stickCenter } from "./reef-controls.mjs?v=kid72";
import { newSwimmer } from "./reef-motion.mjs?v=kid72";
import { hullView } from "./far-hull-view.mjs?v=kid72";
import { SOUNDS as hullSounds } from "./far-hull-work.mjs?v=kid72";
import { turtleView } from "./far-turtle-view.mjs?v=kid72";
import { buoyFilm } from "./far-dolphin-view.mjs?v=kid72";
import { deckView } from "./far-deck-view.mjs?v=kid72";
import { CaptureAudio } from "../faceted-habitat/audio.mjs?v=kid72";
import { digitalTank } from "./far-exhibit.mjs?v=kid72";
import { farGuide, pastTalks, guideStore, words as guideWords } from "./reef-guide.mjs?v=kid72";
import { guideView, guideCard, guideNote, pageOver, toolButton, backCloses } from "./reef-guide-view.mjs?v=kid72";
import { pastEntry } from "./reef-past.mjs?v=kid72";
import { farNotePage } from "./far-notebook.mjs?v=kid72";
import { forestNotePage } from "./forest-note.mjs?v=kid72";
import { reefSpecies, speciesIdFrom, notebookCollection } from "./reef-species.mjs?v=kid72";
import { seasonalVisit } from "./reef-season.mjs?v=kid72";
import { chapterNotebookKey } from "./reef-compare-lines.mjs?v=kid72";
import { journeyKey } from "./reef-settings.mjs?v=kid72";
import { visit, visitEnds } from "./jeju-visit.mjs?v=kid72";
import { SAIL, nextShot, sailOver } from "./far-sail-rules.mjs?v=kid72";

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
  const practiceArt = window.captainPractice?.frame.frameElement?.dataset.farPicture === "1";
  const canvas = $("water"), ui = $("hud"), text = $("line"), picture = $("picture");
  const startTalk = talkBox(document.getElementById("talk"));
  const paused = $("paused"), stick = document.getElementById("stick");
  const clock = { previous: 0, age: 0, time: 0, saved: 0 };
  const save = () => { store.save(state); clock.saved = clock.time; };
  const world = await farWorld(canvas);
  const player = newSwimmer();
  const art = $("art").querySelector("img");
  const pictureNext = document.getElementById("far-picture-next");
  pictureNext.onclick = () => next();
  const deck = visit?.map ?? "reef.html?deck=1";
  for (const exit of [$("return"), $("back"), paused.querySelector("a")]) exit.href = deck;
  let current, ocean, dolphin, turtle, hull, exhibit, timer;
  const audio=new CaptureAudio();
  let turnInput, savedPhoto, takePhoto, displayBadges, talkDone = false;
  let repairFace;
  // Between two views of the boat setting out the picture dips to dark.
  const sailShade = document.createElement("div");
  sailShade.id = "far-sail-shade";
  canvas.after(sailShade);
  const keys = new Set();
  const resetPointer = () => {
    if (turnInput && canvas.hasPointerCapture(turnInput.id)) canvas.releasePointerCapture(turnInput.id);
    turnInput = null;
    hull?.letGo();
    stick.hidden = true;
    player.rearTime = 0;
    player.driving = false;
  };
  const stopInput = () => {
    resetPointer();
    keys.clear();
  };
  const gameStage = () => [stage.ship,stage.turtle,stage.dolphin].includes(current);
  // The strip, its card, the notebook and the aquarium stop the sea like the pause does.
  const back = backCloses();
  const calls = createCall({
    back,
    stop() { stopInput(); audio.update(0, false); },
  });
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
    const note = own ? saved(chapterNotebookKey) : null;
    const counts = Array.isArray(record.counts) ? record.counts : [];
    noteBook.show({
      guide: { ...guide, tip },
      cards: reefSpecies.map((s,id) => ({ id, name: s.name, got: counts[id] > 0, visit: seasonalVisit(id) })),
      total: notebookCollection(counts),
      pages: [farNotePage(storage,mode.trial), !mode.trial && forestNotePage(storage)].filter(Boolean),
      talks: pastTalks({ record: own ? record : {}, note,
        restore: own ? saved(chapter4Key) : null, far: state }).map(name => pastEntry(name, note)),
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
  function cue(type, power = 0) {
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
    } else if (hullSounds[type]) {
      const gain = power ? .65 + .48 * power : 1;
      for (const [voice, ...values] of hullSounds[type]) {
        values[voice === "tone" ? 3 : 1] *= gain;
        audio[voice](...values);
      }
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
    art.src = file + "?v=kid72";
    picture.hidden = false;
    $("jeju").hidden = kind !== "map";
    $("title").hidden = kind !== "cover";
  }
  function setStage() {
    stopInput();
    current = state.stage;
    if (!mode.revisit && current >= stage.coverTalk && !(practiceArt && [stage.cover, stage.map].includes(current))) {
      finishSummer();
      return;
    }
    clock.age = 0;
    $("return").hidden=current>=stage.grandpa;
    paused.querySelector("a").hidden=current>=stage.grandpa;
    $("resume").textContent=[stage.ship,stage.turtle].includes(current) ? "계속 잠수" : "계속하기";
    calls.reset();
    if (current !== stage.turtle && current !== stage.dolphinTalk) {
      turtle?.dispose();
      turtle = null;
    }
    if (current !== stage.ship && current !== stage.repair) {
      hull?.dispose();
      hull = null;
    }
    if (current !== stage.dolphin) {
      dolphin?.dispose();
      dolphin = null;
    }
    if (!turtle && !hull && !dolphin) delete document.body.dataset.swim;
    timer = null;
    talkDone = false;
    savedPhoto = false;
    takePhoto = false;
    document.body.dataset.ending = "false";
    // Shown again before a scene is made below: a hidden canvas has no size to fit the view to.
    canvas.hidden = true;
    sailShade.style.opacity = "0";
    // The boat's setting out is made ready while the talk before it is read, so it opens without a pause.
    if (current === stage.repair) setTimeout(() => { if (current === stage.repair) world.prepare("departure"); }, 250);
    displayBadges = null;
    $("progress").replaceChildren();
    $("back").hidden = true;
    picture.hidden = true;
    pictureNext.hidden = true;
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
      canvas.hidden = false;
      ocean = world.show("ship");
      document.body.dataset.swim = "ship";
      // Come close, press, and the captain takes hold: the finger does the work, and the view never turns.
      if (current === stage.ship) repairFace = null;
      else if (repairFace) Object.assign(player,repairFace);
      hull ??= hullView({
        sea: ocean, hud: ui, canvas, state, player, fresh: !repairFace,
        axis: readAxis, line, badges, stop: stopInput, save, cue,
        soundOn: () => audio.enabled && audio.ctx?.state === "running",
        hum: level => audio.update(halted() || document.hidden ? 0 : level, false),
        point: (turn, distance) => strip.point(turn, distance),
        top: () => (text.hidden ? strip.root : text).getBoundingClientRect().bottom,
        greet: (words, speaker) => calls.add(words, { speaker, valid: () => current === stage.ship && !hull.working }),
      });
      if (current === stage.repair) talk(dialogue.repair, next);
    } else if (current === stage.departure || current === stage.turtleTalk) {
      ocean = world.show("departure");
      canvas.hidden = false;
      if (current === stage.turtleTalk) talk(dialogue.turtle,next);
    } else if (current === stage.turtle || current === stage.dolphinTalk) {
      canvas.hidden = false;
      ocean = world.show("turtle");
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
      canvas.hidden = false;
      ocean = world.show("dolphin");
      document.body.dataset.swim = "deck";
      // Walk to the rail on the dolphin's side, press, look: the boat lies still and the view never turns.
      dolphin ??= deckView({
        sea: ocean, hud: ui, state, axis: readAxis, line, badges, stop: stopInput, save, whistle, cue,
        point: (turn, distance) => strip.point(turn, distance),
        radio() {
          if (talkDone) return;
          talkDone = true;
          talk(dialogue.finRadio, () => { state.finRadio = true; save(); });
        },
        keep(photo) { if (!savedPhoto) savedPhoto = !!store.photo("dolphin",photo); },
        top: () => (text.hidden ? strip.root : text).getBoundingClientRect().bottom,
      });
    } else if (current === stage.buoy || current === stage.grandpa) {
      ocean = world.show("buoy");
      canvas.hidden = false;
      if (current === stage.grandpa) talk(dialogue.grandpa,next);
    } else if (current === stage.exhibit) {
      world.hide();
      $("gallery").hidden = false;
      exhibit = digitalTank($("gallery"));
    } else if (practiceArt && [stage.cover, stage.map].includes(current)) {
      world.hide();
      const cover = current === stage.cover;
      displayArt(cover ? "cover" : "map", cover ? "note-cover.webp" : "world-map.webp");
      pictureNext.hidden = false;
    } else if (current === stage.done) {
      location.replace(deck);
    }
  }
  function finishSummer() {
    while (state.stage < stage.done) if (!advanceFar(state, state.stage + 1)) return;
    save();
    location.replace(deck);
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
    if (!canPlay() || turnInput || e.button !== 0 || dolphin?.looking) return;
    e.preventDefault();
    activateSound();
    // With a job in hand under the boat the touch is the hand's, and the stick rests.
    if (hull?.grasp(e)) return;
    turnInput={id:e.pointerId,left:e.clientX,top:e.clientY,x:0,z:0};
    const center=stickCenter(e.clientX,e.clientY,canvas.clientWidth,canvas.clientHeight,{
      map:ui.querySelector(".far-header").getBoundingClientRect(),
      notes:!text.hidden ? text.getBoundingClientRect() : strip.hidden ? null : strip.root.getBoundingClientRect(),
      wand:(turtle ?? hull ?? dolphin)?.shutter?.getBoundingClientRect() ?? null,
    });
    stick.style.left=center.x+"px";
    stick.style.top=center.y+"px";
    canvas.setPointerCapture(e.pointerId);
    stick.hidden=false;
    pointStick(e);
  });
  canvas.addEventListener("pointermove",pointStick);
  // The boat setting out is only watched: a tap goes on to the next view.
  const onward = () => {
    if (current!==stage.departure || halted() || document.hidden || clock.age<.4) return false;
    clock.age=nextShot(clock.age);
    return true;
  };
  canvas.addEventListener("pointerdown",e=>{ if (e.button===0) onward(); });
  for (const event of ["pointerup","lostpointercapture","pointercancel"]) canvas.addEventListener(event,e=>{
    if (e.pointerId===turnInput?.id) resetPointer();
  });
  document.addEventListener("pointerdown",activateSound,{once:true,capture:true});
  document.addEventListener("keydown",e=>{
    if ((e.code==="Space" || e.key==="Enter") && onward()) return e.preventDefault();
    if (!canPlay()) return;
    if (e.key.startsWith("Arrow")) { e.preventDefault(); keys.add(e.key); }
    if (e.code==="Space" && (turtle ?? hull ?? dolphin)?.press()) e.preventDefault();
  });
  document.addEventListener("keyup",e=>{ keys.delete(e.key); });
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
    if (calls.advance(Math.min(elapsed, .125), () => !document.querySelector("dialog[open]") &&
        (current === stage.departure || current === stage.ship && !hull?.working && !turnInput && !keys.size))) return;
    const talking=document.getElementById("talk").open;
    const dt=talking ? 0 : Math.min(elapsed,.125);
    clock.time+=dt;
    clock.age+=dt;
    let done=false;
    if (current===stage.harbor && timer!==null && (timer-=dt)<=0) {
      timer=null;
      talk(dialogue.harborCrew,next);
    } else if (current===stage.ship || current===stage.repair) done=shipFrame(dt,current===stage.ship && !talking);
    else if (current===stage.departure || current===stage.turtleTalk) {
      // The talk comes over the last view, which stays as the film left it.
      const sailing=current===stage.departure;
      sailShade.style.opacity=String(ocean.frame(sailing ? clock.age : SAIL.seconds));
      if (sailing) {
        calls.add("꼬마 선장, 이제 먼 바다로 가 보자꾸나!");
        done=sailOver(clock.age);
      }
    } else if (current===stage.turtle || current===stage.dolphinTalk) done=turtle.frame(dt,current===stage.turtle && !talking,clock.time);
    else if (current===stage.dolphin) done=dolphin.frame(dt,!talking,clock.time);
    else if (current===stage.buoy || current===stage.grandpa) {
      buoyFilm(world,ocean,current===stage.grandpa ? 3.1 : clock.age,dt);
      done=current===stage.buoy && clock.age>=6;
    } else if (current===stage.exhibit) {
      line(clock.age<2.65 ? "수족관에 디지털 수조가 생겼어요." : "손님들이 제주 바다의 큰 생물을 만나요.");
      done=clock.age>=5.65;
    }
    if (!canvas.hidden) {
      world.draw(clock.time);
      if (done && takePhoto && !savedPhoto) {
        store.photo(takePhoto,world.snap());
        savedPhoto=true;
      }
    }
    if (done && !talking) next();
    refreshGuide();
    if (clock.time-clock.saved>=1.5 && gameStage()) save();
  }
  requestAnimationFrame(frame);
}
