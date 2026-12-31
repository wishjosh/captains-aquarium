import { notebookPhotos } from "./reef-compare.mjs?v=kid73";
import { initialRecord } from "./reef-motion.mjs?v=kid73";
import {
  HABITATS,
  reefSpecies,
  speciesIdFrom,
  methodText,
  collectionProgress,
  collectionSlot,
} from "./reef-species.mjs?v=kid73";

export function tankCollection(raw, arrivals = "", notebook = { seen: {} }) {
  const { counts, photos = [] } = initialRecord(raw);
  const fresh = new Set((arrivals || "").split(",").map(speciesIdFrom));
  return reefSpecies.map(({ name, habitat, size, livesIn, trait, tip, memo, why, shoal = 3, ...species }, id) => ({
    name,
    habitat,
    size,
    livesIn,
    trait,
    tip,
    memo,
    observation: counts[id] ? species.observation : undefined,
    why,
    id,
    count: counts[id],
    photos: (photos[id] ?? 0) + notebookPhotos(notebook, id),
    visible: Math.min(shoal, counts[id]),
    fresh: counts[id] > 0 && fresh.has(id),
    method: methodText(species),
  }));
}

// x and y are fractions of the glass. Each home owns its swim spots in
// HABITATS order, so the tank and dive always use the same species list.
export const tanks = [
  { sea: "제주", name: "바위 물살", scene: "surf", homes: [
    { name: "해조류 난 갯바위", spots: [[.285, .578, .098]] },
    { name: "바위턱 위", spots: [[.713, .303, .131]] },
  ] },
  { sea: "제주", name: "바위 그늘", scene: "rock", homes: [
    { name: "큰 돌 밑 그늘", spots: [[.236, .469, .077]] },
    { name: "큰 바위 틈과 입구", spots: [[.741, .366, .078], [.697, .726, .075]] },
  ] },
  { sea: "제주", name: "모래 물길", scene: "sand", homes: [
    { name: "모래 물길", spots: [[.418, .64, .138]] },
    { name: "자갈과 돌 가장자리", spots: [[.765, .365, .104]] },
  ] },
  { sea: "제주", name: "숲 너머", scene: "deep", homes: [
    { name: "섬 바위턱", spots: [[.247, .487, .091]] },
    { name: "넓은 바다", spots: [[.54, .189, .27]] },
    { name: "감태숲 가장자리", spots: [[.71, .30, .075]] },
    { name: "가을 물길", spots: [[.38, .34, .12]] },
    // The lionfish hovers by itself, low on the left.
    { name: "산호 벽", spots: [[.47, .74, .04]] },
    { name: "깊은 바위의 그늘진 틈", spots: [[.724, .713, .115]] },
  ] },
  { sea: "제주", name: "모래 바닥", scene: "seabed", homes: [
    { name: "깊은 모래 바닥", spots: [[.34, .73, .15]] },
    { name: "깊은 바위 둘레", spots: [[.68, .44, .14]] },
    { name: "고운 모래밭", spots: [[.73, .74, .085]] },
  ] },
].map((tank) => {
  const places = tank.homes.flatMap(({ name, spots }) =>
    HABITATS.find((h) => h.name === name).ids.map((id, i) => {
      const [x, y, range] = spots[i];
      return { id, x, y, range };
    }),
  );
  const ids = places.map(p => p.id);
  return { ...tank, ids, places };
});

export function tankSummary(group, cards) {
  const { count, total } = collectionProgress(cards.map(card => card.count), { ids: group.ids });
  return { count, total, complete: count === total };
}

export function openingTank(cards, arrivals) {
  // Keep the order in the return link, not the numerical order in the guide.
  const id = (arrivals || "").split(",").map(speciesIdFrom).find(id => cards[id]?.count);
  return tanks.find(t => t.ids.includes(id)) ?? null;
}

export function tankCount(tank, cards) {
  return tankSummary(tank, cards).count;
}

// A shoal's members are drawn smaller, so three fit at one marker. Two or three share one
// scale: with every species collected, the shoals of all tanks keep the sea's order too.
export const shoalScale = members => members === 1 ? 1 : .65;

// How long each species in one tank is drawn, as a share of the longest fish of all.
// `shown` lists { id, sea, members }, with `sea` the length in the dive. Lengths follow the
// square root of the sea length: the order of the dive stays and the smallest fish stay easy
// to see. A species shorter in the sea is never drawn longer than a longer one beside it,
// even when the longer one swims as a shoal.
export function tankLengths(shown, longestSea) {
  const lengths = {};
  let cap = Infinity;
  for (const { id, sea, members } of [...shown].sort((a, b) => b.sea - a.sea))
    cap = lengths[id] = Math.min(cap, Math.sqrt(sea / longestSea) * shoalScale(members));
  return lengths;
}

// Keep the school near its marker. Spread extra fish along a diagonal so
// even a group of three doesn't mask its neighbours or the label beneath it.
export function homePose(place, slot, members, time) {
  const { id, x, y, range } = place;
  const speed = id === 5 ? 1.12 : id === 2 ? .88 : id === 4 ? .58 : collectionSlot(id) === 9 ? .68 : id === 0 ? .76 : id === 8 ? .26 : id === 11 ? .34 : id === 13 ? .2 : .38;
  const a = speed * time + (id === 1 || id === 5 || id === 8 || id === 0 ? Math.PI : 0) - slot * .37;
  const spread = slot - (members - 1) / 2;
  return {
    x: x + spread * .103 + range * Math.sin(a) / members,
    y: y - spread * .043 + .014 * Math.sin(a * 2),
    z: .38 + .18 * Math.cos(a) - .1 * slot,
    heading: Math.atan2(Math.cos(a), -.28 * Math.sin(a)),
    size: shoalScale(members) *
      (id === 1 ? 1 + .25 * Math.max(0, Math.cos(a * 2 - .8)) ** 26 : 1),
  };
}
