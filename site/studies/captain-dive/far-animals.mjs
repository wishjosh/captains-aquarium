// The cards of the animals that are filmed, not brought: what the digital tank says when one is touched.
// Same two sides as a fish's card (reef-species.mjs, tank.mjs): the real animal, and what the captain did.
export const filmed = Object.freeze({
  turtle: {
    slot: "turtle",
    name: "바다거북",
    // NOAA Fisheries, green turtle: 3 to 4 feet, 300 to 350 pounds, algae and seagrasses.
    size: "크면 1m 안팎까지 자라요. 무게는 140kg쯤이에요.",
    livesIn: "따뜻한 바다의 얕은 바닷가. 서귀포 앞바다에서도 만난 기록이 있어요.",
    trait: "노처럼 긴 앞지느러미로 헤엄쳐요. 숨을 쉬러 물 위로 올라오고, 바다풀을 먹어요.",
    why: "버려진 그물에 다치기도 한다는 걸 알리고 싶어요.",
    place: "문섬 바깥 바다",
    how: "떨어져서 머리, 앞발, 등딱지를 한 장씩 찍었어요.",
  },
  dolphin: {
    slot: "dolphin",
    name: "남방큰돌고래",
    size: "크면 2.7m까지 자라요.",
    livesIn: "제주 바닷가에서 일 년 내내 살아요.",
    trait: "무리 지어 헤엄쳐요. 머리에 난 숨구멍으로 숨을 쉬고, 등지느러미에 난 자국이 저마다 달라요.",
    why: "쫓아가지 않고 기다리면 만날 수 있다는 걸 알리고 싶어요.",
    place: "더 먼 바다, 큰 배 위",
    how: "배를 멈추고 기다려서 찍었어요.",
  },
});
