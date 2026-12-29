// The season of the sea. One bundle holds everything a season changes in the picture, and the scene reads only this.
// Summer is the sea as it has always been drawn: every number below is the one the scene used to write itself.
// The item names are meant for any sea (Jeju now, Yaeyama later). A sea with no use for an item keeps summer's value.
//   tones   the colours, by the role names of palette.mjs: water over the floor, mist, light from above, off the floor and from the sun, weed
//   sun     power: how strong; from: where it stands, as [east, up, south]
//   sky     power: how strong the light from all of the sky is
//   mist    near, far: added to the distances at which the water begins to hide things and hides them fully (shallow sea only)
//   ripple  how strong the net of sunlight on the floor is (1 = summer)
//   weed    amount, length: of the kelp (1 = summer); reach: how wide a forest spreads; gulfweed: the length of the gulfweed
//   fish    shoal: how many young swim with each grown fish (1 = summer); shoals: the same for one species by its number;
//           away: species not in this sea this season; grown: a species drawn larger; escorts: grown fish that follow one,
//           as seconds behind and metres aside; passing: shoals crossing the water, which nobody collects
// The species keep their numbers and the record keeps its shape: what a season holds is listed here, apart from both.
// An address can select an open season or visit a locked season without changing the journey.
import { readYearRecords, seasonVisit } from "./reef-year.mjs?v=kid57";
import { paint } from "./palette.mjs?v=kid57";

import { YELLOWTAIL_ID as YELLOWTAIL, GREATER_AMBERJACK_ID, HORSE_MACKEREL_ID } from "./reef-species.mjs?v=kid57";

const DAMSEL = 0;
const tones = id => Object.freeze({ ...paint, ...paint.seasons[id] });
const summer = {
  id: "summer", name: "여름", tones: paint,
  sun: { power: 1.92, from: [-6, 13, 2.5] }, sky: { power: 1.65 }, mist: { near: 0, far: 0 }, ripple: 1,
  weed: { amount: 1, length: 1, reach: 1, gulfweed: 1 },
  fish: { shoal: 1, shoals: {}, away: [], grown: {}, escorts: {}, passing: [] },
};
// A shoal that passes: fish of one `kind` (a name the seasonal fish models know), `count` of them, each `size` long.
// It circles `x`, `d` metres offshore, `rx` wide and `rz` long, `up` above the floor; `pace` is turns of the angle a second.
const shoal = (kind, count, size, x, d, rx, rz, up, pace, phase) => ({ kind, count, size, x, d, rx, rz, up, pace, phase });
const MACKEREL = "horseMackerel", ANCHOVY = "anchovy";
const presets = {
  summer,
  // The water is still warm and the sea is at its busiest. The sun stands low; the kelp is at its fewest and shortest.
  autumn: {
    ...summer, id: "autumn", name: "가을", tones: tones("autumn"),
    sun: { power: 4.2, from: [-12, 4.6, 4.5] }, sky: { power: 2.3 }, mist: { near: 0, far: 2 }, ripple: 1.5,
    weed: { amount: .42, length: .5, reach: .86, gulfweed: .7 },
    // The wide water past the forest belongs to the shoal of the game (reef-mackerel.mjs): no other shoal passes there.
    fish: { ...summer.fish, shoal: 2.3, away: [YELLOWTAIL], passing: [
      shoal(MACKEREL, 9, 1.05, -20.5, 37.6, 3.3, 1.5, 2.6, .2, 1.1), shoal(MACKEREL, 8, 1.05, -9, 27, 3, 4.5, 2.6, -.17, 4.4),
    ] },
  },
  // Quiet and even. Damsels keep their shoal. The yellowtail now come through the gates of their winter play.
  // The kelp has begun to grow: many plants, all of them still short.
  winter: {
    ...summer, id: "winter", name: "겨울", tones: tones("winter"),
    sun: { power: 1.45, from: [-4, 10, 7] }, sky: { power: 2 }, mist: { near: 1, far: 3 }, ripple: .5,
    weed: { amount: 1.15, length: .6, reach: 1, gulfweed: .9 },
    fish: { ...summer.fish, shoal: .5, shoals: { [DAMSEL]: .7 }, away: [YELLOWTAIL] },
  },
  // Soft light on pale jade. The weed forest is at its thickest and tallest; fish are few.
  spring: {
    ...summer, id: "spring", name: "봄", tones: tones("spring"),
    sun: { power: 1.6, from: [-3, 13, 5] }, sky: { power: 1.85 }, mist: { near: 0, far: -3 }, ripple: .8,
    weed: { amount: 1.6, length: 1.36, reach: 1.18, gulfweed: 1.35 },
    // The wide water past the forest would be empty: a ball of anchovy crosses it.
    fish: { ...summer.fish, shoal: .45, away: [YELLOWTAIL], passing: [shoal(ANCHOVY, 40, .7, 3.6, 62.5, 3, 1.8, 3, .17, 5.2)] },
  },
};
// Seasonal residents add to each preset's exclusions. Their two IDs keep
// independent cards and can share a story slot without sharing a swim.
const seasons = Object.fromEntries(Object.values(presets).map(preset => {
  const absent = preset.id === "summer" ? YELLOWTAIL : GREATER_AMBERJACK_ID;
  return [preset.id, { ...preset, fish: { ...preset.fish, away: [...preset.fish.away, absent] } }];
}));
export const SEASON_IDS = Object.keys(seasons);
export const seasonOf = word => Object.hasOwn(seasons, word ?? "") ? seasons[word] : seasons.summer;
const query = new URLSearchParams(globalThis.location?.search ?? "");
export const visitedSeason = seasonVisit(query, readYearRecords({
  getItem: key => typeof window !== "undefined" ? window.localStorage.getItem(key) : null,
}));
export const SEASON = seasonOf(visitedSeason.id);
export function seasonalVisit(id, season = SEASON) {
  if (id === HORSE_MACKEREL_ID) return "가을에 만나요";
  if (id === YELLOWTAIL) return season.id === "winter" ? "" : "겨울에 만나요";
  if (id === GREATER_AMBERJACK_ID) return season.id === "summer" ? "" : "여름에 만나요";
  return "";
}
// The young that swim with one grown fish this season: fewer by leaving out the last, more by adding places round the shoal.
export function shoalOf(entry, season = SEASON) {
  const share = season.fish.shoals[entry.s] ?? season.fish.shoal, school = entry.school;
  if (share === 1 || !school?.length) return entry;
  const count = Math.round(school.length * share);
  const more = Array.from({ length: Math.max(0, count - school.length) }, (_, i) => {
    const turn = (school.length + i) * 2.4, reach = 1.05 + .36 * Math.sqrt(i + 1);
    return [reach * Math.sin(turn), reach * Math.cos(turn)];
  });
  return { ...entry, school: [...school.slice(0, count), ...more] };
}
