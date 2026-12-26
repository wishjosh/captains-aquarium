// What chapter four's one button says at a bed. Planting wears the forest's own name and picture.
// Kept apart from the rules: the forest's modules reach back to chapter three, which loads chapter four.
import { jobNames } from "./forest-rules.mjs?v=kid49";
import { icons, round } from "./forest-view.mjs?v=kid49";

export const nearWords = { flag: "깃발 꽂기", fish: "작은 물고기", press: "꾹 누르기" };
const flagIcon = `<path d="M-27 30c2-10 11-15 25-15s23 5 25 15z" fill="var(--paper-deep)" stroke="var(--text)" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="M-8 17V-33" stroke="var(--text)" stroke-width="8" stroke-linecap="round"/><path d="M-8 17V-33" stroke="var(--paper)" stroke-width="3.6" stroke-linecap="round"/>
  <path d="M-6 -32h33l-9 11 9 11h-33z" fill="var(--butter)" stroke="var(--text)" stroke-width="2.4" stroke-linejoin="round"/>`;
const face = (icon, label) => `<svg viewBox="-52 -52 104 104" aria-hidden="true">${round}${icon}</svg><b>${label}</b>`;
// The three jobs: the name over the place, its faint glow, and the button. The photo keeps the camera.
// `press`: the button held down at the bed while the young kelp takes root.
export const nearJobs = () => ({
  find: { name: jobNames.p.name, size: 3.4, light: .15, button: face(flagIcon, nearWords.flag) },
  plant: { name: jobNames.p.name, size: 3.4, light: .15, button: face(icons.p, jobNames.p.press) },
  photo: { name: nearWords.fish, size: 4.4, light: .15 },
  press: { button: face(icons.p, nearWords.press) },
});
