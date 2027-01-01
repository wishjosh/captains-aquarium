import { bubbleBodyRadius, bubbleFishScale } from "./reef-size.mjs?v=kid75";
import { bowlPlace, bowlRadius } from "./reef-delivery.mjs?v=kid75";
import { blend, deltaAngle, initialRecord, registerReturn, slideRocks, smooth, rocks } from "./reef-motion.mjs?v=kid75";
import { seaOpen, GOAL } from "./reef-story.mjs?v=kid75";
import { HALF_WIDTH, LIMIT_Z, plungeAt } from "./reef-sea.mjs?v=kid75";

export const FULL = "물방울이 가득 찼어요. 가까운 부표에서 큰 어항으로 옮겨요.";
export const JOIN_SECONDS = .42;
export const FLIGHT = 1.18, INTERVAL = .51;
const distance = (a,b) => Math.hypot(a.x-b.x, a.y-b.y, a.z-b.z);
const mix = (a,b,t) => a + (b-a)*t;
const point = ({x,y,z}) => ({x,y,z});

// The first stored entries are in the bowl. Keep the entire roster until
// boarding, so both groups exclude the same species on the next dive.
export class Outing {
  constructor(capacity = GOAL) {
    this.capacity = capacity;
    this.fish = [];
    this.stored = 0;
    this.trail = [];
  }
  get count() { return this.fish.length - this.stored; }
  get full() { return this.count >= this.capacity; }
  has(id) { return this.fish.some(f => f.s === id); }
  canJoin(id) { return !this.full && !this.has(id); }
  join(f, time, limited = true) {
    if (limited && !this.canJoin(f.s)) return false;
    f.caught = true;
    f.orb = { ...point(f.node.position), joined: time, index: this.count,
      radius: Math.max(.76, (bubbleBodyRadius(f.s) ?? 0) / .96), scale: 1, heading: f.heading,
      species: f.s };
    f.orb.startRadius = f.orb.radius;
    this.fish.push(f);
    return true;
  }
  unload(time) {
    this.batch = this.count;
    for (let i=0; i<this.batch; i++) {
      const orb = this.fish[this.stored+i].orb;
      orb.before = this.stored + i;
      orb.depart = time + .18 + INTERVAL*i;
    }
  }
  // Commit once, exactly at contact. Redraws and the result never add fish.
  arrive(record,time) {
    const f = this.fish[this.stored];
    if (!f || f.orb.depart == null || time+1e-8 < f.orb.depart+FLIGHT) return null;
    f.bowlAt = f.orb.depart + FLIGHT;
    f.bowlSlot = this.stored++;
    f.orb = null;
    const next = initialRecord(record);
    next.counts[f.s] = Math.min(999999,next.counts[f.s]+1);
    if (!seaOpen(record) && seaOpen(next)) next.awaitingBoard = true;
    return next;
  }
  // A scene of the story can ask for a species whose every resident came along on this outing.
  // Another of its kind is then met at home: the first stays on the roster, in the record and,
  // seen from above, in the bowl. One still following in its bubble is put down before that.
  comesHome(id, animals) {
    const kind = animals.filter(f => f.s === id);
    return kind.every(f => f.caught) && kind.find(f => f.bowlSlot != null && !f.orb) || null;
  }
  // The bubble that has to be put down first.
  holds(id, animals) {
    const kind = animals.filter(f => f.s === id);
    return kind.some(f => f.orb) && kind.every(f => f.caught);
  }
  meet(f) {
    f.caught = false;
    f.again = true;
  }
  // At the surface the bowl has all its fish again.
  gather() {
    for (const f of this.fish) if (f.again) {
      f.caught = true;
      f.again = false;
    }
  }
  end(record) {
    if (this.count) throw new Error("Wait for the last bubble");
    const next = registerReturn(record,[]);
    delete next.awaitingBoard;
    return next;
  }
}

// Sample metres travelled, not frames or instantaneous facing. Even a long
// pause or a thrashing opponent leaves the bends in the trail intact.
function sample(trail, player, lag) {
  let a = player;
  for (const b of trail) {
    const len = distance(a,b);
    if (lag <= len && len > 0) {
      const k = lag/len;
      return {x:mix(a.x,b.x,k),y:mix(a.y,b.y,k),z:mix(a.z,b.z,k),
        angle:Math.atan2(a.x-b.x,b.z-a.z)};
    }
    lag -= len;
    a = b;
  }
  return {x:a.x-Math.sin(a.heading)*lag, y:a.y, z:a.z+Math.cos(a.heading)*lag, angle:a.heading};
}

function separate(p,other,minimum) {
  const dx = p.x-other.x, dz = p.z-other.z, d = Math.hypot(dx,dz);
  if (d >= minimum || Math.abs(p.y-other.y) > minimum) return;
  const shift = minimum-d;
  p.x += d ? dx/d*shift : shift;
  p.z += d ? dz/d*shift : 0;
}

function follower(group, orb, player, focus) {
  const i=orb.index, sign=i%2 ? -1 : 1;
  const q = sample(group.trail,player,1.76+.55*i);
  const slope = plungeAt(player.x,player.z);
  const side = sign*(.66+.75*slope);
  q.x += Math.cos(q.angle)*side;
  q.z += Math.sin(q.angle)*side;
  if (focus) {
    // Leave the sector clear. Use the swimmer's steady heading, not the fish's shake.
    const back = 1.65 + .58*i;
    q.x = player.x - Math.sin(player.heading)*back + Math.cos(player.heading)*sign*1.08;
    q.z = player.z + Math.cos(player.heading)*back + Math.sin(player.heading)*sign*1.08;
  }
  separate(q,player,1.75);
  for (let j=group.stored; j<group.stored+i; j++)
    separate(q, group.fish[j].orb, 1.09);
  return q;
}

// A tight reverse turn can take the swimmer straight through a past position.
// Resolve clearance on the moving bubble too, after interpolating the bend.
function clearPath(p,player,terrain,cliffs,age) {
  separate(p,player,1.72*smooth((age-.18)/.44));
  p.x = Math.max(-HALF_WIDTH+.55,Math.min(HALF_WIDTH-.55,p.x));
  p.z = Math.max(LIMIT_Z+.55,Math.min(16,p.z));
  slideRocks(p,.53,cliffs);
  // A sideways turn can swing the last bubble back towards the rock.
  // Allow for the steepest grade (~2.2 vertical metres per metre).
  const clearance = .57 + .83 * plungeAt(p.x,p.z);
  p.y = Math.min(-.57,Math.max(p.y,terrain.bottom(p.x,p.z)+clearance));
}

// Around the line: sideways, forward, and the row below the swimmer. The float
// hangs in shallow water, so the later fish wait outward instead of deeper.
const LINE = [[-1.64,-.86,0],[-1.64,-.86,1],[2.62,-1.27,0],[2.62,-1.27,1],
  [3.45,-.15,.5],[-2.50,.22,.5],[1.40,-.15,.55]];
function besideLine(home,i,y) {
  const [x,z,row] = LINE[i];
  return {x:home.x+x, z:home.z+z, y:y-.37-1.14*row};
}

// Two staggered rows in the portrait shot. The outside fish go first.
// The third value bends each path around the flag and the parrot.
const QUEUE = [
  [-1,-1.60, .50], [.24,-1.54,-.45], [1.02,-2.75,.10],
  [2.01,-1.97,-.92], [3.18,-1.54,-1.88],
  [-.10,-2.72,.30], [2.15,-3.05,-.55],
];
export function surfaceSlot(home,i) {
  const [x,z] = QUEUE[i];
  return {x:home.x+x, z:home.z+z, y:-.23};
}

// Approach the actual moving bowl from the water side, clear of the hull.
export function transfer(orb,route,time) {
  const u = smooth((time-orb.depart)/FLIGHT), arc = 4*u*(1-u);
  const end = bowlPlace(route,time,bowlRadius(orb.before ?? 0)), start = orb.from;
  const r = mix(.43,.23,u);
  return {x:mix(start.x,end.x,u)+arc*QUEUE[orb.index][2],
    z:mix(start.z,end.z,u)-arc*(orb.index===4 ? 1.32 : .80),
    y:mix(start.y,end.y,u)+arc*1.42,
    radius:r, scale:r*1.13};
}

export function companionSize(orb, age, gather) {
  const t = smooth(age / JOIN_SECONDS);
  const radius = .51 - .08 * gather;
  const scale = bubbleFishScale(orb.species, .60 - .11 * gather, radius, .039);
  return { radius: mix(orb.startRadius ?? .76, radius, t), scale: mix(1, scale, t) };
}

export function followGroup(group,player,t,dt,terrain,cliffs=rocks,focus=false,route) {
  const trail = group.trail;
  if (player.rope == null && player.surface == null && player.dip == null && !player.deck) {
    if (!trail.length || distance(player,trail[0]) >= .16) {
      trail.unshift({...point(player),heading:player.heading});
      if (trail.length>42) trail.pop();
    }
  }
  for (let j=group.stored; j<group.fish.length; j++) {
    const orb = group.fish[j].orb;
    const i=orb.index, age=t-orb.joined, home=route?.target;
    const oldX=orb.x, oldZ=orb.z;
    if (orb.depart != null && t>=orb.depart) {
      orb.from ??= point(orb);
      Object.assign(orb,transfer(orb,route,t));
    } else {
      let q, gather=0;
      if (orb.depart != null) {
        q=surfaceSlot(home,i);
        gather=1;
      } else if (home && player.rope != null) {
        q=besideLine(home,i,player.y);
        const wait=surfaceSlot(home,i);
        gather=player.sideAt == null ? smooth((player.rope-.50)/.40)
          : smooth((player.ropeSeconds-player.sideAt)/(player.ropeSeconds+player.surfaceIn-player.sideAt));
        for (const key of ["x","y","z"]) q[key]=mix(q[key],wait[key],gather);
        // Keep the inside pair low while the swimmer passes around the float.
        if (player.sideAt != null) {
          q.y -= (i < 2 ? 1.10 : .50) * 4*gather*(1-gather);
        }
        // The lowest pair waits above the sand until the swimmer has risen.
        q.y = Math.min(-.23,Math.max(q.y,terrain.bottom(q.x,q.z)+.62));
      } else q=follower(group,orb,player,focus);
      const k=blend(player.rope!=null || orb.depart!=null ? 9 : 6.8,dt)*smooth((age-.1)/.34);
      orb.x=mix(orb.x,q.x,k);
      orb.z=mix(orb.z,q.z,k);
      orb.y=mix(orb.y,q.y+.065*Math.sin(2.6*t+1.65*i),k);
      if (orb.depart == null && player.rope == null && age > .1) clearPath(orb,player,terrain,cliffs,age);
      Object.assign(orb,companionSize(orb,age,gather));
    }
    const dx=orb.x-oldX, dz=orb.z-oldZ, step=Math.hypot(dx,dz);
    if (step>.0001) orb.heading+=deltaAngle(orb.heading,Math.atan2(dx,dz))*blend(8,dt)*Math.min(1,step/(dt*.85));
  }
}
