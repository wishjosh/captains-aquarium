// What changes during one dive, gathered by what it is about.
// Every file of the dive reads and writes these; none of them keeps such values of its own.
// The dive itself: who is where, on which clock, at which stage.
export const sea = {
  record: undefined, world: undefined, stage: "loading", player: undefined, lastJoined: -Infinity, time: 0, last: 0,
  wentOut: false, homeDwell: 0, landing: 0, riseFrom: null, dock: undefined, launchDock: undefined, pushed: false,
  pausedStage: null, crossing: 0, outing: undefined, locked: undefined, edgeHit: null,
  // A blow between the grouper and the captain: the sea holds still for a moment.
  hitStop: 0, hitWait: 0, splash: null, guard: null,
  // One tip per missed species per outing. Don't overwrite the first crossing's radio.
  arrivalTold: false, lionHelmet: null, introFrame: null, deckStart: 0, firstTransfer: false,
};
// Grandpa's gift and the film over the picture.
export const gift = {
  growth: null, giftNext: null, giftTime: 0, giftAfloat: false, giftWorn: 0, seal: 0,
};
// The helpers of chapters 3 and 4, and of today's sea after them.
export const chapters = {
  compare: undefined, chapterChase: undefined, restore: undefined, garden: undefined, forest: undefined, today: undefined,
};
// Notices: what was last said and until when each kind stays.
export const tips = {
  lastTip: "", tipUntil: 0, noticeUntil: 0, memoUntil: 0, edgeUntil: 0, breathTipUntil: 0,
  turnTipUntil: 0, followTipUntil: 0, routeShown: false, lesson: null, lessonUntil: 0, cutTold: false, chaseUntil: 0,
  // Use a separate flag so a lesson never changes the journey or its save schema.
  explainedTurn: false,
};
// Collecting: the fish being followed and the hold.
export const hunt = {
  tracked: null, trackingTime: 0, trackingOff: 0, lastTrackPlace: null, duel: null, opponent: null, holdPointer: null,
  baitStock: 0, shownReach: undefined, shownAngle: undefined, station: null, chase: null,
  lion: null, // the one lionfish that is being read now
};
// The task strip and what is open over the sea.
export const task = {
  guide: null, guideSaved: undefined, guideDue: 0, homing: false, heldFrom: null, stuckKey: "", stuckSince: 0,
  told: false, tellUntil: 0, pointing: true, farDone: false, seaLost: false, tankFailed: false, lostTimer: 0,
  photoTaken: false,
};
// The finger on the stick.
export const hand = {
  pointerX: 0, pointerZ: 0, stickTouch: null,
};
