// What chapter four's one button says at a bed. Planting wears the forest's own name and picture.
// Kept apart from the rules: the forest's modules reach back to chapter three, which loads chapter four.
import { jobNames } from "./forest-rules.mjs?v=kid54";
import { icons, round } from "./forest-view.mjs?v=kid54";

import { finger } from "./gesture-finger.mjs?v=kid54";

export const nearWords = { fish: "작은 물고기", press: "꾹 누르기" };
const flagGesture = `<span class="restore-flag-path" aria-hidden="true"></span>
  <span class="restore-flag-finger" aria-hidden="true">${finger}</span>
  <svg class="restore-flag-arrow" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 3v15m-7-7 7 7 7-7" fill="none" stroke="var(--text)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M12 3v15m-7-7 7 7 7-7" fill="none" stroke="var(--butter)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
const face = (icon, label) => `<svg viewBox="-52 -52 104 104" aria-hidden="true">${round}${icon}</svg><b>${label}</b>`;
// The three jobs: the name over the place, its faint glow, and the button. The photo keeps the camera.
// `press`: the button held down at the bed while the young kelp takes root.
export const nearJobs = () => ({
  find: { grip: flagGesture },
  plant: { name: jobNames.p.name, size: 3.4, light: .15, button: face(icons.p, jobNames.p.press) },
  photo: { name: nearWords.fish, size: 4.4, light: .15 },
  press: { button: face(icons.p, nearWords.press) },
});
