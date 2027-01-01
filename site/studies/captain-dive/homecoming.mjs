import { CaptureAudio } from "../faceted-habitat/audio.mjs?v=kid76";
import { readYearRecords, yearProgress, yearSeason } from "./reef-year.mjs?v=kid76";
import { careStore } from "./care-rules.mjs?v=kid76";
import { chapterNotebookKey } from "./reef-compare-lines.mjs?v=kid76";
import { restoreKey } from "./reef-restore-state.mjs?v=kid76";
import { afterKeyPress } from "./button.mjs?v=kid76";
import { edgeMark } from "./reef-compare.mjs?v=kid76";
import { finger } from "./gesture-finger.mjs?v=kid76";
import { gestureHint, homeParts, homeRecord, matchNote, notes, route, safePhoto } from "./homecoming-rules.mjs?v=kid76";

const $ = id => document.getElementById("home-" + id);
const query = new URLSearchParams(location.search);
const trial = query.get("try") === "1";
const storage = () => localStorage;
const store = careStore(storage);
const audio = new CaptureAudio();
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const button = (classes,label) => {
  const el = document.createElement("button");
  el.type = "button";
  el.className = classes;
  el.setAttribute("aria-label",label);
  return el;
};
const art = name => name + "?v=kid76";
const fallback = art("compare-grouper-past.png");
const records = readYearRecords({ getItem: key => localStorage.getItem(key) });
const progress = yearProgress(records.farDone, records.year, records.care);
const allowed = trial || progress.open.includes("homecoming");
const visit = trial || progress.finished;
let care = visit ? { ...records.care, cared: [true, true, true, true], released: false, homecoming: homeRecord(null) } : store.read();
let state = homeRecord(care.homecoming), sea, loading;
let switching=false;
let touch = null, drag = null, selected = null, previous, shotLeft = 0, snapped = false, message = "";
const keys = new Set();
const cards = new Map(), slots = new Map();
const homeFinger = $("finger"), action = $("action"), filmLeft = $("film-left");
homeFinger.innerHTML = finger;
let lastAction = -Infinity;

function copyState(apply, released = false) {
  const update = current => {
    const homecoming = apply(homeRecord(current.homecoming));
    return { ...current, homecoming, ...(released ? { released: true } : {}) };
  };
  care = visit ? update(care) : store.update(update);
  state = care.homecoming;
}
const fixture = query.get("part");
if (trial && homeParts.includes(fixture) && history.state?.part !== fixture) {
  history.replaceState({ part: fixture },"");
  copyState(() => homeRecord({ part: fixture, matched: fixture === "note" ? [] : notes.map(n=>n.id) }));
}

function photo(id) {
  try {
    const source = storage();
    const compare = JSON.parse(source.getItem(chapterNotebookKey))?.seen;
    const restored = key => safePhoto(source.getItem(restoreKey + "-" + key));
    return ({
      white: restored("after"),
      abalone: safePhoto(compare?.abalone),
      young: safePhoto(compare?.young),
      grouper: safePhoto(compare?.grouper),
    })[id];
  } catch { return null; }
}

function decoration(src, name = "") {
  const img = document.createElement("img");
  img.src = src;
  img.alt = name;
  img.draggable = false;
  return img;
}

function notePicture(id) {
  const illustration = art("home-note-" + id + ".webp");
  const photoImage = decoration(photo(id) ?? illustration);
  photoImage.addEventListener("error", () => { photoImage.src = illustration; }, { once: true });
  return photoImage;
}

function notePage() {
  for (const n of notes) {
    const pair = document.createElement("div");
    pair.className = "home-pair";
    const slot = button("key card compact home-place", n.name + " 그림 옆");
    slot.dataset.slot = n.id;
    slot.onclick = () => { if (selected) attach(selected,n.id); };
    slot.textContent = "＋";
    pair.append(decoration(art(n.past),n.name),slot);
    $("pages").append(pair);
    slots.set(n.id,slot);
  }
  for (const i of [2,0,3,1]) {
    const n = notes[i], key = button("key card hand compact home-print","사진 " + (i+1) + " · " + n.name);
    key.append(notePicture(n.id));
    key.dataset.photo = n.id;
    key.addEventListener("pointerdown",beginDrag);
    key.addEventListener("pointermove",moveDrag);
    for (const event of ["pointerup","pointercancel","lostpointercapture"]) key.addEventListener(event,endDrag);
    key.addEventListener("click",e=>{
      if (e.detail === 0) select(n.id);
    });
    $("tray").append(key);
    cards.set(n.id,key);
  }
  showMatched();
}

function select(id) {
  selected = id;
  for (const [name,card] of cards) card.setAttribute("aria-pressed", String(name === id));
}

function showMatched() {
  for (const id of state.matched) {
    const slot = slots.get(id), key = cards.get(id);
    if (!slot || slot.classList.contains("placed")) continue;
    slot.classList.add("placed");
    slot.replaceChildren(notePicture(id));
    slot.disabled = true;
    key.classList.add("used");
  }
  const done = state.matched.length === notes.length;
  $("dive").hidden = !done;
  $("tray").hidden = done;
}

function attach(id,slot) {
  const next = matchNote(state,id,slot);
  if (next === state) return false;
  copyState(current=>matchNote(current,id,slot));
  select(null);
  $("note-line").textContent = notes.find(n=>n.id===id).line;
  audio.unlock();
  audio.noise(.13,.092,650);
  audio.tone(420,285,.10,.053);
  showMatched();
  return true;
}

function beginDrag(e) {
  if (drag || !e.isPrimary || e.button!==0) return;
  const key=e.currentTarget, img=key.firstElementChild.cloneNode();
  img.className="home-drag";
  img.hidden=true;
  document.body.append(img);
  key.setPointerCapture(e.pointerId);
  drag={ key, img, pointer:e.pointerId, x:e.clientX, y:e.clientY, moved:false };
}

function moveDrag(e) {
  if (drag?.pointer!==e.pointerId) return;
  if (!drag.moved && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6) return;
  drag.moved=true;
  drag.img.hidden=false;
  drag.img.style.left=e.clientX-48+"px";
  drag.img.style.top=e.clientY-33+"px";
}

function endDrag(e) {
  if (!drag || (e && e.pointerId!==drag.pointer)) return;
  const { key,img,pointer,moved }=drag;
  drag=null;
  if (key.hasPointerCapture(pointer)) key.releasePointerCapture(pointer);
  if (e?.type==="pointerup") {
    const id=key.dataset.photo;
    if (!moved) select(selected===id?null:id);
    else {
      const target=document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-slot]");
      if (!attach(id,target?.dataset.slot) && !motion.matches) {
        const b=key.getBoundingClientRect();
        const anim=img.animate([{left:img.style.left,top:img.style.top},{left:b.left+"px",top:b.top+"px",opacity:.3}],
          {duration:210,easing:"ease-out"});
        anim.finished.then(()=>img.remove(),()=>img.remove());
        return;
      }
    }
  }
  img.remove();
}

function resetTouch() {
  const held = touch;
  touch=null;
  if (held?.surface.hasPointerCapture(held.id)) held.surface.releasePointerCapture(held.id);
  keys.clear();
  $("touch").hidden=true;
}

function at(e) {
  const b=e.currentTarget.getBoundingClientRect();
  return { x:e.clientX-b.left, y:e.clientY-b.top };
}
function pressSea(e) {
  if (!sea || switching || touch || shotLeft || !e.isPrimary || e.button!==0 || $("rest").open) return;
  audio.unlock();
  const p=at(e);
  if (sea.close && sea.release.wear<1 && !sea.hit(p)) return;
  touch={ id:e.pointerId, x:p.x, y:p.y, ox:p.x, oy:p.y, surface:e.currentTarget };
  touch.surface.setPointerCapture(e.pointerId);
}

function moveSea(e) {
  if (!touch || touch.id!==e.pointerId) return;
  const p=at(e), last=touch;
  if (sea.close) {
    const delta=Math.min(38,Math.hypot(p.x-last.x,p.y-last.y));
    const before = sea.release.wear;
    sea.rub(p,last,delta);
    if (sea.release.wear > before) lastAction = performance.now();
    if (before < 1 && sea.release.wear >= 1) audio.tone(435,270,.14,.075);
  }
  last.x=p.x;
  last.y=p.y;
  $("touch").hidden=sea.ready;
  $("touch").style.left=p.x+"px";
  $("touch").style.top=p.y+"px";
}

function letSea(e) {
  if (touch?.id!==e.pointerId) return;
  resetTouch();
}

function line(text) {
  if (message!==text) $("sea-line").textContent=message=text;
}

function showGesture(now) {
  const close = sea.close, width = $("water").clientWidth, height = $("water").clientHeight;
  const remaining = close ? 1 - sea.release.wear : 0;
  action.hidden = false;
  homeFinger.hidden = (close && remaining <= 0) || !gestureHint(now, lastAction);
  homeFinger.classList.toggle("rub", !!close);
  filmLeft.hidden = !close || remaining <= 0;
  if (close) {
    const { x, y, ry } = sea.bubbleBox();
    action.style.left = Math.max(118, Math.min(width - 118, x)) + "px";
    action.style.top = Math.min(height - 64, y + ry + 14) + "px";
    homeFinger.style.left = x + "px";
    homeFinger.style.top = y + "px";
    filmLeft.value = Math.ceil(remaining * 100);
    line(remaining <= 0 ? "손을 떼고 기다려 줘요." : "물방울을 살살 문질러요.");
  } else {
    action.style.left = homeFinger.style.left = width * .5 + "px";
    action.style.top = height * .76 + "px";
    homeFinger.style.top = (height * .76 - 78) + "px";
    const next = route[sea.waypoint], dx = next.x - sea.player.x, dy = next.z - sea.player.z;
    const gap = Math.hypot(dx, dy) || 1;
    homeFinger.style.setProperty("--swim-x", 28 * dx / gap + "px");
    homeFinger.style.setProperty("--swim-y", 28 * dy / gap + "px");
    line("손가락을 밀어 함께 헤엄쳐요.");
  }
}

function seaMarker() {
  const marker=$("bearing");
  if (sea.close) { marker.hidden=true;return; }
  const points=sea.target();
  marker.hidden=false;
  const edge=edgeMark(points,innerWidth,innerHeight,94);
  marker.style.left=edge.x+"px";
  marker.style.top=Math.max(100,Math.min(innerHeight-48,edge.y))+"px";
  const box=marker.lastElementChild;
  box.textContent=route[sea.waypoint].name;
  marker.style.setProperty("--bearing", edge.away ? edge.turn+"rad" : "1.57rad");
}

async function beginSea() {
  if (loading) return;
  $("note").hidden=true;
  $("water").hidden=false;
  loading=true;
  try {
    if (state.part==="release") await enterClose(false);
    else {
      const { homeSea }=await import("./homecoming-sea.mjs?v=kid76");
      sea=await homeSea($("canvas"),state.waypoint);
      // Fetch the front view's code while the captain walks through the kelp.
      import("./homecoming-close.mjs?v=kid76").catch(()=>{});
    }
    sea.resize();
    sea.draw(0,0,0,false);
    $("loading").hidden=true;
    requestAnimationFrame(frame);
  } catch(error) {
    console.error(error);
    $("loading").textContent="바다를 불러오지 못했어요. 새로고침해 주세요.";
  }
}

async function enterClose(wave) {
  switching=true;
  resetTouch();
  lastAction = -Infinity;
  action.hidden = homeFinger.hidden = true;
  const curtain=$("wave");
  if(wave&&!motion.matches){curtain.hidden=false;curtain.dataset.flow="in";}
  try {
    const {openCloseView}=await import("./homecoming-close.mjs?v=kid76");
    const placement=openCloseView($("close"),$("film"));
    if (wave&&!motion.matches) await Promise.all([placement,new Promise(done=>setTimeout(done,425))]);
    sea=await placement;
    $("canvas").hidden=true;
    $("close").hidden=$("film").hidden=false;
    sea.resize();
    sea.draw(0,0,0,false);
    $("bearing").hidden=true;
    if(wave&&!motion.matches){
      curtain.dataset.flow="out";
      setTimeout(()=>{curtain.hidden=true;},600);
    }
    previous=undefined;
  } catch(error) {
    curtain.hidden=true;
    $("loading").hidden=false;
    $("loading").textContent="바다를 불러오지 못했어요. 새로고침해 주세요.";
    sea=null;
    throw error;
  } finally { switching=false; }
}

function frame(now) {
  if (!sea || $("water").hidden) return;
  requestAnimationFrame(frame);
  const dt=Math.min(.08,Math.max(0,(now-(previous??now))/1000));
  previous=now;
  if (switching || $("rest").open || document.hidden) return;
  const dx=(touch?touch.x-touch.ox:0)/32+Number(keys.has("ArrowRight"))-Number(keys.has("ArrowLeft"));
  const dz=(touch?touch.y-touch.oy:0)/32+Number(keys.has("ArrowDown"))-Number(keys.has("ArrowUp"));
  const length=Math.max(1,Math.hypot(dx,dz));
  if (!sea.close && Math.hypot(dx,dz) >= .18) lastAction = now;
  sea.draw(dx/length,dz/length,dt,!!touch);
  if (sea.waypoint!==state.waypoint && state.part==="sea") copyState(current=>({...current,waypoint:sea.waypoint}));
  if (sea.ready && state.part==="sea") {
    copyState(current=>({...current,part:"release"}));
    enterClose(true).catch(console.error);
    return;
  }
  showGesture(now);
  seaMarker();
  if (!snapped && sea.close && sea.release.done) {
    snapped=true;
    const photo=sea.photograph();
    copyState(current=>({...current,part:"cover",ending:0,speech:0,photo}),true);
    audio.tone(610,520,.115,.07);
    audio.noise(.065,.105,1800);
    $("flash").hidden=motion.matches;
    shotLeft=1.05;
  }
  if (shotLeft>0) {
    shotLeft-=dt;
    if (shotLeft<.88) $("flash").hidden=true;
    if (shotLeft<=0) showEnding();
  }
}

const farewell = [
  ["할아버지", "잘 자라서 잘 갔구나."],
  ["선장", "다음에 또 만나겠죠?"],
  ["할아버지", "다음 여름에 바위틈을 같이 살펴보자꾸나. 이 노트, 이제 우리 둘의 노트구나."],
];

function showEnding() {
  resetTouch();
  $("water").hidden=$("note").hidden=true;
  $("ending").hidden=false;
  const page=state.finished?3:state.ending;
  const talking = page===0;
  $("ending").dataset.page=String(page);
  $("art").dataset.kind=page===3?"map":page===2?"cover":"photo";
  const img=$("image");
  const src=[state.photo??fallback,state.photo??fallback,art("note-cover.webp"),art("world-map.webp")][page];
  if(img.getAttribute("src")!==src)img.src=src;
  img.alt=page>=2?(page===2?"바다 생물 노트 표지":"세계지도"):"바위틈에서 마지막으로 찍은 사진";
  img.onload=()=>{if(img.naturalHeight)$("picture").style.setProperty("--picture-ratio",img.naturalWidth/img.naturalHeight);};
  if(img.complete&&img.naturalHeight)img.onload();
  $("art").hidden=talking;
  $("talk").hidden=!talking;
  if(talking){
    const [speaker,text]=farewell[state.speech];
    $("speaker").textContent=speaker;
    $("speech-line").textContent=text;
    $("talk").dataset.speaker=speaker==="선장"?"captain":"grandpa";
  }
  $("caption").hidden=page!==2;
  $("jeju").hidden=page!==3;
  $("end-line").hidden=page!==3;
  $("end-line").textContent="세계 바다가 꼬마 선장을 기다려요.";
  $("next").hidden=page===3;
  $("boat").hidden=page!==3;
  if (page===3 && !state.finished) copyState(current=>({...current,finished:true}));
  (page===3?$("boat"):$("next")).focus({preventScroll:true,focusVisible:false});
}

function bindKey(key, action) {
  let touchId, lastTouch = -Infinity;
  key.onpointerdown = event => {
    if (event.isPrimary && event.pointerType === "touch") touchId = event.pointerId;
  };
  key.onpointercancel = () => { touchId = undefined; };
  key.onpointerup = event => {
    if (event.pointerId !== touchId || !key.contains(document.elementFromPoint(event.clientX,event.clientY))) return;
    touchId = undefined;
    lastTouch = performance.now();
    afterKeyPress(key, action);
  };
  key.onclick = event => {
    if (event.detail && performance.now() - lastTouch < 380) return;
    afterKeyPress(key, action);
  };
}
if (trial) {
  for (const link of document.querySelectorAll('a[href="reef.html"]')) {
    link.href = "jeju.html?at=seasons";
    link.textContent = link.id === "home-leave" ? "지도로" : "지도로 돌아가기";
    link.removeAttribute("aria-label");
  }
}
bindKey($("dive"),()=>{
  if (state.part !== "note" || state.matched.length !== notes.length) return;
  audio.unlock();
  copyState(current=>({...current,part:"sea"}));
  beginSea();
});
bindKey($("next"),()=>{
  copyState(current=>current.ending===0&&current.speech<2?{...current,speech:current.speech+1}:{...current,ending:Math.min(3,current.ending+1)});
  showEnding();
});
bindKey($("pause"),()=>{resetTouch();if (!$("rest").open) $("rest").showModal();});
bindKey($("resume"),()=>$("rest").close());
for (const surface of [$("canvas"),$("close")]) {
  surface.addEventListener("pointerdown",pressSea);
  surface.addEventListener("pointermove",moveSea);
  for (const name of ["pointerup","pointercancel","lostpointercapture"]) surface.addEventListener(name,letSea);
}
for(const event of ["visibilitychange","pagehide","blur"]) {
  const root=event==="visibilitychange"?document:window;
  root.addEventListener(event,()=>{resetTouch();endDrag();previous=undefined;});
}
window.addEventListener("resize",()=>{resetTouch();endDrag();sea?.resize();});
window.addEventListener("keydown",e=>{
  if (!$("water").hidden && !$("rest").open && e.key.startsWith("Arrow")) { e.preventDefault();keys.add(e.key); }
});
window.addEventListener("keyup",e=>keys.delete(e.key));

if (!allowed) location.replace("reef.html?deck=1");
else if (state.part==="note") {
  notePage();
  $("arrival-line").textContent = yearSeason("homecoming").line;
  $("note").hidden=false;
}
else if (state.part==="cover") showEnding();
else beginSea();
