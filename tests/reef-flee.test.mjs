import test from "node:test";
import assert from "node:assert/strict";

// Use the production kid stroke, including its kick and glide.
globalThis.location = {search:"?who=kid"};
const m = await import("../site/studies/captain-dive/reef-motion.mjs?v=kid42");
const {steerFine, swimGain} = await import("../site/studies/captain-dive/reef-aim.mjs?v=kid42");
delete globalThis.location;
const dt = 1/60;
function thumb(c, x, z, runner) {
  const r = Math.hypot(x,z);
  x /= Math.max(48,r);
  z /= Math.max(48,r);
  if (steerFine(c,x,z,dt,runner)) x=z=0;
  else if (c.driving && r<48) {
    const k = swimGain(r/48);
    x*=k;
    z*=k;
  }
  m.swimFromBoat(c,x,z,dt);
}

test("kid turns on an arc, resists jitter and can ease a pursuit into the aiming band", () => {
  const c = {...m.newSwimmer(),x:0,z:-5,y:-4};
  const runner = {x:5,z:-5};
  for (let i=0;i<60;i++) {
    thumb(c,48,0,runner);
    assert.ok(Math.abs(c.vx*Math.cos(c.heading)+c.vz*Math.sin(c.heading))<1e-7);
    if (i===20) assert.ok(c.heading<.9*Math.PI/2);
    if (i===35) assert.ok(c.heading>.9*Math.PI/2);
  }
  for (let i=0;i<60;i++) {
    thumb(c,48,3*Math.sin(i*Math.PI/5),runner);
    assert.ok(Math.abs(c.heading-Math.PI/2)<.015);
  }
  thumb(c,-10,0,runner);
  assert.ok(c.driving && !c.reverse);
  thumb(c,0,0,runner);
  assert.ok(!c.driving);
  thumb(c,10,0,runner);
  assert.ok(!c.driving);
});

const FOLLOWERS = [0,2,4,5,6,7], full = m.SPEED.water*m.SPEED.factor;
// One chase with a thumb that is late by `lag` frames. `ahead` aims where the
// lean says the sprint will end; otherwise the thumb only trails the fish.
function chase(e, {lag = 24, ahead = false, seconds = 45, bearing = 0, time = 0, distance = 5.2, each} = {}) {
  const s = e.s, profile = m.FOLLOW_SWIM[s];
  let patrol = {time}, p = m.fishPlace(e,time);
  const n = m.fishPlace(e,time+.03);
  let face = Math.atan2(n.x-p.x,n.z-p.z), fill = 0, off = 0, inside = false;
  const c = {...m.newSwimmer(),x:p.x+distance*Math.sin(bearing),z:p.z+distance*Math.cos(bearing),heading:-bearing};
  c.y = -m.routeDepth(c.z,c.x);
  const angles = [], out = {caught:0, leaves:0, sprints:0, frames:0};
  for (let i=0; i<seconds*60 && !out.caught; i++) {
    let x = p.x, z = p.z;
    if (ahead && (patrol.beat === "tell" || patrol.beat === "dash")) {
      const from = patrol.beat === "dash" ? patrol.since : 0;
      const base = patrol.beat === "dash" ? patrol.dashCourse : Math.atan2(p.x-c.x,p.z-c.z)+patrol.dashSide*profile.veer;
      for (let t=from; t<profile.burst; t+=.05) {
        const dir = profile.swerve && t > profile.swerve*profile.burst ? base-2*patrol.dashSide*profile.veer : base;
        x += Math.sin(dir)*full*profile.dash*.9*.05;
        z += Math.cos(dir)*full*profile.dash*.9*.05;
      }
    }
    const seen = !m.rockBlocksTrack(c,p,0,.9);
    angles.push(seen ? Math.atan2(x-c.x,-(z-c.z)) : angles.at(-1) ?? 0);
    const a = angles[Math.max(0,i-lag)];
    const d = Math.hypot(p.x-c.x,p.z-c.z);
    thumb(c,48*Math.sin(a),-48*Math.cos(a),d<m.FOLLOW_TRACK.lost ? p : null);
    c.offset += (-m.routeDepth(c.z,c.x)-p.y-c.offset)*m.blend(4,dt);
    const before = patrol;
    patrol = m.shyFish(e,patrol,c,dt,face);
    const q = patrol.position;
    face = patrol.turnInPlace ?? face+m.deltaAngle(face,Math.atan2(q.x-p.x,q.z-p.z))*m.blend(8,dt);
    each?.({i, before, patrol, from:p, to:q, face, captain:c});
    p = q;
    const now = !m.rockBlocksTrack(c,p,0,.9) &&
      m.inTrackRange("duel",p.x-c.x,p.z-c.z,c.heading,m.FOLLOW_TRACK.reach,m.DUEL_HALF_ANGLES[s]);
    if (inside && !now) out.leaves++;
    inside = now;
    ({fill,off} = m.followTrackStep(fill,off,inside,dt,!!c.driving));
    out.frames++;
    out.sprints = patrol.dashes ?? out.sprints;
    if (fill >= m.FOLLOW_TRACK.seconds-1e-9) out.caught = (i+1)*dt;
  }
  return {...out, patrol, place:p, face, captain:c, fill};
}
const median = list => list.sort((a,b)=>a-b)[list.length>>1];

test("each follower sprints out of the fan, and a thumb that only trails it still collects it", () => {
  for (const s of FOLLOWERS) {
    const times = [];
    for (const e of m.duelEntries.filter(entry=>entry.s===s)) for (let j=0;j<6;j++) {
      const anchor = {};
      const run = chase(e,{bearing:j*Math.PI/3, time:3.1, each: e.school ? ({patrol,to,face}) => {
        m.stepSchoolAnchor(anchor,to,m.fishPlace(e,patrol.time),face,dt);
        assert.ok(Math.hypot(anchor.x-to.x,anchor.z-to.z)<1.5,"school left behind for "+s);
      } : ({to,captain,i}) => { if (i>90) assert.ok(Math.hypot(captain.x-to.x,captain.z-to.z)>.8,"run over "+s); }});
      assert.ok(run.caught,"species "+s+" was not collected in 45 seconds");
      assert.ok(run.leaves>=1 && run.sprints>=1,"species "+s+" never left the fan");
      times.push(run.caught);
    }
    // Easy kinds within about ten seconds, the hard ones within about twenty.
    const middle = median(times);
    assert.ok(middle>4.5 && middle<([0,6].includes(s) ? 10 : [5,7].includes(s) ? 15 : 20),"species "+s+" median "+middle);
  }
});

test("aiming where the lean points collects sooner than trailing the fish", () => {
  for (const s of FOLLOWERS) {
    const trail = [], cut = [];
    for (const e of m.duelEntries.filter(entry=>entry.s===s)) for (let j=0;j<6;j++) {
      trail.push(chase(e,{bearing:j*Math.PI/3, time:3.1}).caught || 45);
      cut.push(chase(e,{bearing:j*Math.PI/3, time:3.1, ahead:true}).caught || 45);
    }
    const a = median(trail), b = median(cut);
    assert.ok(b < .85*a,"species "+s+": ahead "+b+", trailing "+a);
  }
});

// The shape of the trailing chases of one kind: how straight the captain's own
// path was, how far round him the fish went in all, and what each sprint gained.
function shapes(s) {
  const straight = [], round = [], gains = [];
  let top = 0;
  for (const e of m.duelEntries.filter(entry=>entry.s===s)) for (const time of [3.1,11.7]) for (let j=0;j<6;j++) {
    let path = 0, turned = 0, first, last, bearing, gap, start;
    chase(e,{bearing:j*Math.PI/3, time, each({i, before, patrol, from, to, captain}) {
      const wide = Math.hypot(to.x-captain.x,to.z-captain.z);
      if (before.beat === "tell" && patrol.beat === "dash") start = gap;
      if (patrol.beat === "dash") top = Math.max(top,Math.hypot(to.x-from.x,to.z-from.z)/dt);
      if (before.beat === "dash" && patrol.beat === "jog") gains.push(wide-start);
      gap = wide;
      if (i < 8) return;
      const here = {x:captain.x, z:captain.z}, now = Math.atan2(to.x-captain.x,to.z-captain.z);
      if (last) {
        path += Math.hypot(here.x-last.x,here.z-last.z);
        turned += m.deltaAngle(bearing,now);
      }
      first ??= here;
      last = here;
      bearing = now;
    }});
    straight.push(Math.hypot(last.x-first.x,last.z-first.z)/path);
    round.push(Math.abs(turned));
  }
  return {straight:median(straight), round:median(round), gain:median(gains), top};
}

test("trailing a fish leads the captain on ahead, not round in a ring", () => {
  for (const s of FOLLOWERS) {
    const {straight, round} = shapes(s);
    // The way made good is most of the way swum, and the fish does not circle the captain.
    // Only the kind that lives against the shore has to turn along it more often than not.
    assert.ok(straight >= ([2,4].includes(s) ? .6 : .7),"species "+s+" led the captain "+straight+" of the way");
    assert.ok(round <= (s === 4 ? 2 : Math.PI/2),"species "+s+" went "+round+" round the captain");
  }
});

test("each sprint opens the gap by a unit or more, well above the captain's speed", () => {
  for (const s of FOLLOWERS) {
    const {gain, top} = shapes(s);
    assert.ok(gain >= 1,"species "+s+" gained "+gain);
    assert.ok(top >= 1.3*full,"species "+s+" sprinted at "+top);
  }
});

test("a lean and a hard tail beat come before every sprint, to the side the fish then takes", () => {
  for (const s of FOLLOWERS) {
    const profile = m.FOLLOW_SWIM[s], e = m.duelEntries.find(entry=>entry.s===s);
    let right = 0, sprints = 0, top = 0, slow = Infinity, start = null, leaned = 0, kicked = 0, speed = null;
    const jumps = [];
    chase(e,{bearing:.4, time:3.1, each({before, patrol, from, to, captain}) {
      const v = Math.hypot(to.x-from.x,to.z-from.z)/dt;
      if (speed != null && patrol.place && before.place) jumps.push(Math.abs(v-speed)/dt);
      speed = v;
      if (patrol.beat === "tell") {
        // The lean grows on the side of the coming sprint and never shows on the other.
        assert.ok(patrol.lean*patrol.dashSide >= -.02,"leaned the wrong way "+s);
        leaned = Math.max(leaned,Math.abs(patrol.lean));
        kicked = Math.max(kicked,patrol.kick);
      }
      if (before.beat === "tell" && patrol.beat === "dash") {
        assert.ok(Math.abs(before.since-profile.tell) < 2*dt,"tell of "+before.since+" for "+s);
        assert.ok(leaned > .3 && kicked > .9,"no visible tell for "+s);
        start = {x:to.x, z:to.z, away:Math.atan2(to.x-captain.x,to.z-captain.z), side:patrol.dashSide};
        leaned = kicked = 0;
      }
      if (patrol.beat === "dash") top = Math.max(top,v);
      if (before.beat === "dash" && patrol.beat === "jog" && start) {
        sprints++;
        const went = m.deltaAngle(start.away,Math.atan2(to.x-start.x,to.z-start.z));
        // A swerve ends back across the line, so only its first leg is to the leaned side.
        if (profile.swerve || went*start.side > 0) right++;
        start = null;
      }
      if (patrol.beat === "jog" && patrol.since > .3 && patrol.dashes && captain.driving) slow = Math.min(slow,v);
      assert.ok(Math.abs(patrol.lean ?? 0) <= .62+1e-9 && (patrol.kick ?? 0) >= 0 && (patrol.kick ?? 0) <= 1);
    }});
    assert.ok(sprints >= 2,"too few sprints for "+s);
    assert.ok(right >= sprints-1,"sprinted away from the lean "+s);
    // The sprint is 1.5 to 1.9 times the captain's speed; spent, the fish is slower than the captain.
    assert.ok(top > .93*profile.dash*full && top <= 1.001*profile.dash*full,"sprint of "+top+" for "+s);
    assert.ok(profile.dash >= 1.5 && profile.dash <= 1.9 && slow < .8*full,"spent speed "+slow+" for "+s);
    // It darts off over several frames, not in one, and loses speed more slowly still.
    assert.ok(jumps.sort((a,b)=>a-b)[Math.floor(.98*(jumps.length-1))] <= 18.5,"abrupt change of speed for "+s);
  }
  // Easy kinds sprint slower and give a longer warning than the hard ones.
  const [easy, hard] = [[0,6],[2,4]].map(kinds => kinds.map(s => m.FOLLOW_SWIM[s]));
  for (const a of easy) for (const b of hard) assert.ok(a.dash < b.dash && a.tell > b.tell);
});

test("a missed fish stays in view and the gauge sinks slowly; a swimmer who stops collects nothing", () => {
  // Eight seconds outside the fan cost well under a third of a full gauge.
  let fill = m.FOLLOW_TRACK.seconds, off = 0;
  for (let i=0;i<480;i++) ({fill,off} = m.followTrackStep(fill,off,false,dt));
  assert.ok(fill > .7*m.FOLLOW_TRACK.seconds && fill < m.FOLLOW_TRACK.seconds);
  assert.equal(m.followTrackStep(1,0,true,.5,false).fill < 1, true);
  for (const s of FOLLOWERS) {
    const e = m.duelEntries.find(entry=>entry.s===s);
    // Chase through the first sprint, then let go of the stick.
    let patrol, p, face, c, far = 0;
    const first = chase(e,{bearing:1.1, time:3.1, seconds:12, each(step) {
      if (step.patrol.dashes) far = Math.max(far,Math.hypot(step.to.x-step.captain.x,step.to.z-step.captain.z));
    }});
    assert.ok(far < m.FOLLOW_TRACK.lost,"species "+s+" ran out of view: "+far);
    ({patrol, place:p, face, captain:c} = first);
    let resting = 1, restOff = 0, moved = 0;
    for (let i=0;i<360;i++) {
      thumb(c,0,0,p);
      patrol = m.shyFish(e,patrol,c,dt,face);
      const q = patrol.position;
      face = patrol.turnInPlace ?? face+m.deltaAngle(face,Math.atan2(q.x-p.x,q.z-p.z))*m.blend(8,dt);
      if (i >= 240) moved = Math.max(moved,Math.hypot(q.x-p.x,q.z-p.z)/dt);
      p = q;
      ({fill:resting,off:restOff} = m.followTrackStep(resting,restOff,true,dt,c.driving));
    }
    // Nothing is gained without swimming, and the fish idles close by instead of leaving.
    assert.ok(!c.driving && resting < 1 && resting > .4,"gauge after a rest "+resting);
    const gap = Math.hypot(c.x-p.x,c.z-p.z);
    assert.ok(gap > 2.6 && gap < m.FOLLOW_TRACK.wait+.3 && moved < 2.4,"waiting species "+s+" at "+gap+", moving "+moved);
    assert.ok(patrol.place && patrol.fleeing);
    // Left alone, it goes home.
    for (let i=0;i<900 && patrol.place;i++) {
      patrol = m.shyFish(e,patrol,null,dt,face);
      face = patrol.lastBearing ?? face;
    }
    assert.ok(!patrol.place,"species "+s+" did not go home");
  }
});

test("a sprinting fish stays on the phone screen and stays the one pursued", () => {
  // 390 px across shows 4.8 units to either side of the swimmer.
  for (const s of FOLLOWERS) {
    let aside = 0, frames = 0, out = 0;
    for (const e of m.duelEntries.filter(entry=>entry.s===s)) for (let j=0;j<6;j++)
      chase(e,{bearing:j*Math.PI/3, time:3.1, seconds:20, each({to,captain,patrol}) {
        if (!patrol.dashes) return;
        const x = Math.abs(to.x-captain.x);
        aside = Math.max(aside,x);
        frames++;
        if (x > 4.8) out++;
      }});
    // A sprint aslant may touch the edge for a moment, no more.
    assert.ok(aside < 5.3 && out <= .02*frames,"species "+s+" went "+aside+" to the side, out of view "+out+" of "+frames);
  }
  // Outside the fan the gauge is kept far longer than a sprint lasts before another fish may take over.
  assert.ok(m.FOLLOW_TRACK.swap >= 6 && m.FOLLOW_TRACK.swap*m.FOLLOW_TRACK.decay < .3*m.FOLLOW_TRACK.seconds);
});

test("full thrust lets the captain kick while each runner keeps its own pace", () => {
  let crossed = false;
  for (const s of FOLLOWERS) {
    const e = m.duelEntries.find(entry=>entry.s===s);
    const origin = m.fishPlace(e,0), next = m.fishPlace(e,dt);
    let p = origin, patrol = {time:0}, face = Math.atan2(next.x-p.x,next.z-p.z);
    const c = {...m.newSwimmer(),x:p.x,z:p.z+4.5,y:-m.routeDepth(p.z+4.5,p.x)};
    const speed = [], gap = [];
    let distance = 0;
    for (let i=0;i<240;i++) {
      const a = Math.atan2(p.x-c.x,c.z-p.z);
      const x=c.x, z=c.z;
      thumb(c,48*Math.sin(a),-48*Math.cos(a),p);
      distance += Math.hypot(c.x-x,c.z-z);
      patrol = m.shyFish(e,patrol,c,dt,face);
      const q = patrol.position;
      face = patrol.turnInPlace ?? face+m.deltaAngle(face,Math.atan2(q.x-p.x,q.z-p.z))*m.blend(8,dt);
      assert.ok(m.escapeClear(p,q,s));
      if (!m.fishClear(p,q,s)) crossed = true;
      if (i>=90) {
        speed.push(Math.hypot(q.x-p.x,q.z-p.z)/dt);
        gap.push(Math.hypot(q.x-c.x,q.z-c.z));
      }
      p=q;
    }
    // The swimmer eases off only when it has closed on a spent fish.
    assert.ok(distance/4>=2.3,"slow captain "+s);
    // Its speed is its own: never above the sprint, whatever the captain's kick.
    assert.ok(Math.max(...speed) <= 1.001*m.FOLLOW_SWIM[s].dash*full,"copied kick "+s);
    assert.ok(Math.max(...gap)-Math.min(...gap)>.3,"rigid gap "+s);
    for (let i=0;i<720 && patrol.place;i++) {
      patrol = m.shyFish(e,patrol,null,dt,face);
      face = patrol.lastBearing;
    }
    assert.deepEqual(patrol.position,origin,"failed to return "+s);
  }
  assert.ok(crossed,"no excursion beyond a normal habitat");
});
