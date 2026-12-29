import { zones, HALF_WIDTH, LIMIT_Z, FOREST_EDGE, offshore, rocks, forests, corals,
  pool, sargassum, wall, DEEP_Z, FOOT_Z } from "./reef-sea.mjs?v=kid58";
import { BUOYS } from "./reef-buoys.mjs?v=kid58";
import { HABITATS, homeOf, reefSpecies as species, storyIds, collectionProgress, collectionText } from "./reef-species.mjs?v=kid58";
import { forestSpecies, GOAL, shoreDone, story } from "./reef-story.mjs?v=kid58";
import { paint } from "./palette.mjs?v=kid58";
import { SEASON } from "./reef-season.mjs?v=kid58";

const width = HALF_WIDTH * 2, length = offshore(LIMIT_Z);
const yAt = d => length - d;
export const chartPoint = ({x,z}) => [HALF_WIDTH + x, yAt(offshore(z))];
const middle = ([a,b]) => (a + b) / 2;
export function habitatOval(id) {
  const { x, z } = homeOf(id);
  return { x: middle(x), z: middle(z), rx: (x[1]-x[0])/2, rz: (z[1]-z[0])/2 };
}

// Measure to the edge of the habitat, breaking ties by its centre. No live fish positions.
// The species grandpa only left a clue for wait until every other one is home.
// A species that is not in the sea this season is never pointed at.
export function nextFamily(player, seen, locked, current = null, beyondFirst = false, gone = SEASON.fish.away) {
  const reachable = id => !locked || homeOf(id).z[1] > FOREST_EDGE;
  const pending = ({ id, got, here }) => !got && here && reachable(id);
  if (current != null && !seen.has(current) && !gone.includes(current) && reachable(current)) return current;
  // A species that arrived after the story waits until the story's own are home.
  const counts = seenCounts(seen);
  const storyLeft = collectionProgress(counts, { ids: storyIds, away: gone }).slots.filter(pending);
  const available = new Set((storyLeft.length ? storyLeft : collectionProgress(counts, { away: gone }).slots.filter(pending))
    .map(slot => slot.id));
  const gap = (v,[a,b]) => Math.max(a-v, v-b, 0);
  let best = null, distance = Infinity, centre = Infinity, hidden = true;
  for (const h of HABITATS) {
    if (beyondFirst && h.z[1] > FOREST_EDGE) continue;
    const d = Math.hypot(gap(player.x,h.x), gap(player.z,h.z));
    const c = Math.hypot(player.x-middle(h.x), player.z-middle(h.z));
    for (const id of h.ids) {
      if (!available.has(id)) continue;
      const clue = !!species[id].clue;
      if (clue !== hidden ? clue : d > distance || (d === distance && c >= centre)) continue;
      best = id;
      hidden = clue;
      distance = d;
      centre = c;
    }
  }
  return best ?? (beyondFirst ? nextFamily(player, seen, locked, null, false, gone) : null);
}

const seenCounts = seen => species.map((_, id) => Number(seen.has(id)));
const shoreCount = seen => collectionProgress(seenCounts(seen), { ids: forestSpecies }).count;
export function expedition(record, player, locked) {
  const seen = new Set([...species.keys()].filter(id => record.counts[id]));
  // The gift explicitly invites the first visit beyond the forest.
  const firstVisit = !locked && shoreDone(record) && !record.kelpRadioSeen &&
    collectionProgress(record.counts).count === shoreCount(seen);
  return { seen, next: nextFamily(player, seen, locked, record.target, firstVisit), locked };
}

// The chart is drawn in the screen, so its lines take the screens' names; each band takes the colour the sea itself has there.
const ink = "var(--text)", paper = "var(--paper)", red = "var(--coral-text)";
// The sea's bed colours are printed thin, as ink on the chart's paper: half the sea's colour, half the paper's.
const wash = hex => "#" + [1, 3, 5].map(i => Math.round((parseInt(hex.slice(i, i + 2), 16) + parseInt(paint.paper.slice(i, i + 2), 16)) / 2).toString(16).padStart(2, "0")).join("");
const tints = [paint.sand, paint.shallows, ...paint.beds.map(bed => wash(bed[1]))];
const translate = (x,y) => `translate(${x} ${y})`;
const oval = (x,y,rx,ry,fill) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
const join = (items,fn) => items.map(fn).join("");
const float = '<path d="M0 0l-2-7 5 1-4 2" stroke="var(--text)" stroke-width=".85" fill="var(--coral)"/><circle r="2.3" fill="var(--coral)" stroke="var(--text)" stroke-width=".9"/>';
const hull = '<path d="M0 0l5 4m-5-1 2 3h6l2-3Z" fill="var(--butter-edge)" stroke="var(--text)" stroke-width="1" stroke-linejoin="round"/>';
// Seconds between two radar pings. The stylesheet fades the blip over the same time.
export const PING = 2.4;
const blip = '<circle class="blip-wave" r="13" fill="none" stroke="var(--coral-text)" stroke-width="1.7"/><circle class="blip-dot" r="4.8" fill="var(--butter)" stroke="var(--coral-text)" stroke-width="1.3"/>';
const captain = '<path d="M0-5 3.6 3.2 0 2-3.6 3.2Z" fill="var(--text)" stroke="var(--paper)" stroke-width="1.25" stroke-linejoin="round"/>';

function weed([x,d,w,r],coral = false) {
  const colour = coral ? "var(--coral-text)" : "var(--mint-text)";
  const sprig = coral ? "M0 2V-2M0 1Q-2 1-2-1M0 0Q2 0 2-2" : "M0 2Q1 0 0-2M0 2L-1.6-1M0 2L2-1";
  return `<g transform="${translate(x+HALF_WIDTH,yAt(d))}">
    ${oval(0,0,w,r,coral ? "var(--coral)" : paint.kelp[0])}
    ${join([-.54,0,.54], k=>`<path transform="${translate(k*w,k*r*.55)}" d="${sprig}" stroke="${colour}" stroke-width=".95" fill="none"/>`)}</g>`;
}

// One static drawing for each side of the gift. All positions use metres.
function sea(locked) {
  const edge = yAt(offshore(FOREST_EDGE));
  const bands = zones.map(([d],i) => {
    const top = yAt(zones[i+1]?.[0] ?? length);
    return `<rect y="${top}" width="${width}" height="${yAt(d)-top}" fill="${tints[i]}"/>`;
  }).join("");
  const ledge = Array.from({length:width},(_,i)=>i).filter(i=>wall(i-HALF_WIDTH)>.5);
  const compass = `<g transform="translate(${width/2} ${edge*.47})" stroke="var(--text-soft)" stroke-width=".7" fill="none">
    <circle r="12" stroke-dasharray="1 2"/><circle r="9"/>
    <path d="M0-17 3-3 13 0 3 3 0 14-3 3-13 0-3-3Z" fill="var(--paper-deep)"/>
    <path d="M0 0V-17L3-3ZM0 0H13L3 3ZM0 0V14L-3 3ZM0 0H-13L-3-3Z" fill="var(--line)"/></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-5 -6 ${width+10} ${length+12}" aria-hidden="true" stroke-linecap="round">
    ${bands}
    ${oval(pool[0]+HALF_WIDTH,yAt(pool[1]),4,2.4,paint.surface)}
    ${join(ledge.filter(i=>i%3===0),i=>`<path stroke="${paint.basalt[0]}" stroke-width="1.6" d="M${i} ${yAt(offshore(FOOT_Z))}L${i-2} ${yAt(offshore(DEEP_Z))}"/>`)}
    ${join(rocks,([x,z,w,r])=>`<g transform="${translate(...chartPoint({x,z}))} rotate(-18)">${oval(0,0,w,r,paint.stone[2])}${oval(0,-.45,w*.76,r*.62,paint.stone[1])}</g>`)}
    ${join([...forests,sargassum],h=>weed(h))}${join(corals,h=>weed(h,true))}
    ${locked ? `<rect width="${width}" height="${edge}" fill="${paper}"/>${compass}` : ""}
    ${join([.25,.5,.75],n=>`<path stroke="${ink}" opacity=".24" stroke-width=".42" stroke-dasharray="1 2" d="M${n*width} 0V${length} M0 ${n*length}H${width}"/>`)}
    <rect width="${width}" height="${length}" fill="none" stroke="var(--text-soft)" stroke-width=".8"/>
    <path d="M0 ${length} q${width/12} -3 ${width/6} -1${`t${width/6} 0`.repeat(5)}" fill="none" stroke="var(--text-soft)" stroke-width="1.1"/>
    <path d="M0 ${edge}h${width}" stroke="${locked?red:paper}" stroke-width="1.2" stroke-dasharray="3 3"/>
    <circle class="chart-port" r="8" stroke="var(--coral-text)" stroke-width="1.6" fill="var(--butter)" visibility="hidden"/>
    ${join(BUOYS,b=>`<g transform="${translate(...chartPoint(b))}" opacity="${locked && b.z < FOREST_EDGE ? .35 : 1}">${float}</g>`)}
    <g class="chart-ink"></g><g class="chart-aim"></g><g class="chart-blip"></g>
    <g class="chart-boat"><circle class="boat-ring" r="8" stroke="var(--coral-text)" stroke-width="1.6" fill="var(--butter)" visibility="hidden"/>${hull}</g><g class="chart-me">${captain}</g></svg>`;
}
// A clue takes the place of the blip and portrait until the first stamp.
export function chartTarget({seen,next,full}) {
  return full || (!seen.has(next) && species[next]?.clue) ? null : next;
}
function annotation({seen}) {
  return join([...seen],id=>{
    const h = homeOf(id), [x,y] = chartPoint(habitatOval(id));
    const shift = (h.ids.indexOf(id) - (h.ids.length-1)/2)*8;
    return `<g transform="${translate(x+shift,y)}"><circle r="${id >= 9 ? 4.5 : 3.75}" fill="${red}" stroke="${paper}" stroke-width=".7"/>
      <text text-anchor="middle" y="1.85" font-size="5.4" font-weight="bold" fill="var(--paper)">${id+1}</text></g>`;
  });
}

export function createChart(root) {
  const get = id => root.querySelector("#" + id);
  const small = get("small-map"), button = get("open-map"), dialog = get("big-map");
  const hint = get("next-family"), count = get("shore-count");
  const icon = content => `<svg width="21" height="19" viewBox="-7 -8 18 16" aria-hidden="true">${content}</svg>`;
  get("chart-key").innerHTML = `<span>${icon(captain)}나</span><span>${icon(float)}부표</span>
    <span>${icon(hull)}배</span><span>${icon('<circle cx="1" r="6.5" stroke="var(--coral-text)" stroke-opacity=".4" stroke-width="1.3" fill="none"/><circle cx="1" r="3.7" fill="var(--butter)" stroke="var(--coral-text)" stroke-width="1.3"/>')}다음 물고기</span>`;
  let book, boat, me, ink, port, pictured, spot, pinged, goal, boatRing, aimed, aimKey = "", goalText = null;
  function print(portrait) {
    const {seen,next,locked} = book;
    aimKey = "?";
    ink.innerHTML = annotation(book);
    spot.innerHTML = "";
    pinged = -Infinity;
    const n = shoreCount(seen), progress = collectionProgress(seenCounts(seen));
    count.textContent = `앞바다 ${n}/${forestSpecies.length}종`;
    port.setAttribute("visibility",book.full ? "visible" : "hidden");
    const fish = species[chartTarget(book)];
    const clue = species[next]?.clue;
    const text = book.full ? "가까운 부표로 가요 · 큰 어항에 옮기기" : fish ? `${fish.name} · ${fish.habitat}` :
      clue ? "메모 · " + clue : locked ? "일곱 종을 모두 수집했어요 · 부표로 가요" :
        progress.count < progress.total ? "이 계절에 만날 물고기는 모두 만났어요" : progress.total + "종을 모두 수집했어요";
    get("family-copy").textContent = text;
    get("fish-sketch").hidden = !fish;
    get("chart-key").lastElementChild.hidden = !fish;
    if (fish && next !== pictured) {
      portrait(next, get("fish-sketch"));
      pictured = next;
    }
    hint.classList.toggle("complete", !fish);
    hint.classList.toggle("clue", !book.full && !!clue);
    get("chart-goal").textContent = goalText ?? (fish ? "다음 물고기　" + text : !book.full && clue ? story.memo + "　" + clue : text);
    get("chart-count").textContent = `앞바다 ${n}/${forestSpecies.length}종　전체 ${collectionText(progress)}종`;
    get("chart-stamps").innerHTML = join([...seen].sort((a,b)=>a-b),id=>
      `<li><b>${id+1}</b><span>${species[id].name}<small>${species[id].habitat}</small></span></li>`);
    get("chart-blank").hidden = seen.size !== 0;
    get("chart-limit").textContent = !locked ? "점선 너머 문섬까지 갈 수 있어요."
      : n >= GOAL ? (goalText === null ? "부표에서 큰 어항으로 옮기고 배에 올라요." : "")
      : "점선까지 갈 수 있어요. 앞바다 물고기를 모두 수집하고 부표로 가요.";
  }
  function start(record,player,locked,portrait) {
    if (book?.locked !== locked) {
      small.innerHTML = sea(locked);
      port = small.querySelector(".chart-port");
      boat = small.querySelector(".chart-boat");
      me = small.querySelector(".chart-me");
      ink = small.querySelector(".chart-ink");
      spot = small.querySelector(".chart-blip");
      goal = small.querySelector(".chart-aim");
      boatRing = small.querySelector(".boat-ring");
      aimKey = "";
      get("chart-zones").innerHTML = zones.map(([d,name],i)=>{
        const far = zones[i+1]?.[0] ?? length;
        const blank = locked && yAt(d) <= yAt(offshore(FOREST_EDGE));
        return `<li style="top:${100*(6+yAt((d+far)/2))/(length+12)}%;--sea:${blank ? paper : tints[i]}">${name}</li>`;
      }).join("");
    }
    book = expedition(record,player,locked);
    print(portrait);
  }
  function joined(id,player,portrait,full) {
    book.full = full;
    book.seen.add(id);
    book.next = nextFamily(player,book.seen,book.locked,book.next);
    print(portrait);
  }
  // Like a radar, each ping marks where the fish is at that moment and then fades.
  function ping(time,where) {
    if (time >= pinged && time - pinged < PING) return;
    // A guided dive pings what the task names; a clue or a place has its own mark.
    const id = aimed === undefined ? chartTarget(book) : aimed?.kind === "fish" ? aimed.id : null;
    const fish = id == null ? null : where(id);
    pinged = time;
    spot.innerHTML = fish ? blip : "";
    if (fish) spot.setAttribute("transform", translate(...chartPoint(fish)));
  }
  // The same mark for every chapter: a blinking point, a buoy or the boat.
  // An area has no point until the player has been looking for a while.
  function mark(aim) {
    const key = !aim ? "" : [aim.kind, aim.id, aim.x, aim.z, aim.rx, aim.rz].map(v => typeof v === "number" ? v.toFixed(1) : v ?? "").join("|") + (aim.urge ? "!" : "");
    if (key === aimKey) return;
    if (aimed?.kind !== aim?.kind || aimed?.id !== aim?.id) pinged = -Infinity;
    aimKey = key;
    aimed = aim;
    const [x,y] = aim?.x == null ? [] : chartPoint(aim);
    goal.innerHTML = aim?.kind === "point" || (aim?.kind === "area" && aim.urge) ? `<g transform="${translate(x,y)}">${blip}</g>` : "";
    port.setAttribute("visibility", book.full || aim?.kind === "buoy" ? "visible" : "hidden");
    boatRing.setAttribute("visibility", aim?.kind === "boat" ? "visible" : "hidden");
    small.firstElementChild.classList.toggle("urge", !!aim?.urge);
    if (aim?.kind !== "fish") spot.innerHTML = "";
  }
  function update(player,route,show,time,where,aim) {
    if (button.hidden === show) button.hidden = hint.hidden = !show;
    if (!show) return;
    if (aim !== undefined) mark(aim);
    ping(time,where);
    if (book.full || aimed?.kind === "buoy") port.setAttribute("transform", translate(...chartPoint(route.target)));
    const facing = translate(...chartPoint(player)) + ` rotate(${player.heading*180/Math.PI})`;
    if (me.getAttribute("transform") !== facing) me.setAttribute("transform",facing);
    const location = translate(...chartPoint(route));
    if (boat.getAttribute("transform") !== location) boat.setAttribute("transform",location);
  }
  function open() {
    get("large-map").replaceChildren(small.firstElementChild.cloneNode(true));
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  return { start, joined, update, open,
    resume(portrait) { book.full = false; aimKey = "?"; print(portrait); },
    // What the task strip says is also the chart's heading.
    goal(text) {
      if (text === goalText) return;
      goalText = text;
      if (book) get("chart-goal").textContent = text;
    },
    prefer(id, portrait) {
      if (id != null && !book.seen.has(id) && !SEASON.fish.away.includes(id) && (!book.locked || homeOf(id).z[1] > FOREST_EDGE)) book.next = id;
      print(portrait);
    },
    get next() { return book?.next ?? null; },
    get count() { return shoreCount(book.seen); },
    get nextName() { return species[chartTarget(book)]?.name; }
  };
}
