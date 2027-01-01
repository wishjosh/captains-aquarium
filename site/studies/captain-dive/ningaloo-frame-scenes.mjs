// Which scene of ningaloo-rules.mjs is played by which file, and at what moments of it the talks lie. Each scene fills the screen and is opened with
//   open(host, { reduced, again, audio, onDone, onLeave, onMoment, ...inputOf(id, record) }) -> { close(), state }
// It waits for the promise of onMoment(id, result?). `first`: before he may do anything: here the opening talk is heard. `last`: all is done and the scene
// still stands; `result` is what onDone will bring. The talk after it, the new pages and the next curtain are laid over it, and it is closed behind that.
const swim = file => ({ file, first: file.includes("first") ? "drop" : "start" });
export const files = Object.freeze({
  tracks: { file: "./ningaloo1-tracks.mjs?v=kid74", first: "dark", last: "end" },
  loggerhead: { file: "./ningaloo1-loggerhead.mjs?v=kid74", first: "start", last: "end" },
  slow: { file: "./ningaloo1-slow.mjs?v=kid74", first: "start", last: "radio" },
  first: { ...swim("./ningaloo2-first.mjs?v=kid74"), last: "onward" },
  nestcheck: { file: "./ningaloo-shore-nestcheck.mjs?v=kid74", first: "start", last: "water" },
  left: { ...swim("./ningaloo2-left.mjs?v=kid74"), last: "given" },
  calendar: { file: "./ningaloo3-calendar.mjs?v=kid74", first: "start", last: "end" },
  bundle: { file: "./ningaloo3-calendar-bundle.mjs?v=kid74", first: "start", last: "bundle" },
  hatch: { file: "./ningaloo3-hatch.mjs?v=kid74", first: "stir", last: "sea" },
  farewell: { ...swim("./ningaloo4-farewell.mjs?v=kid74"), last: "gone" },
  quiet: { ...swim("./ningaloo4-quiet.mjs?v=kid74"), last: "gone" },
  // He walks to Joey first. The talk is heard and the `leaves` change hands while the two of them stand there: a scene of paper laid over this one.
  sunset: { file: "./ningaloo-shore-sunset.mjs?v=kid74", last: "together", leaves: "./ningaloo-frame-swap.mjs?v=kid74" },
});
/** What the frame does when a scene names a moment: "begin" (the opening talk), "leaves" (they change hands, then it is over), "finish", or "say" (what
 *  is said there, if anything). A scene with leaves is not over at its last moment, whether it brings a result or not. */
export function atMoment(id, name, result) {
  const { first, last, leaves } = files[id];
  if (name === first) return "begin";
  if (name !== last) return "say";
  return leaves ? "leaves" : result ? "finish" : "say";
}
