// The sea's side of the one set of colours. The screens' side is palette.css.
export const paint = Object.freeze({
  paper: "#fffaf0", text: "#5a4a42", butter: "#ffe08a", cloud: "#d5effa", coral: "#f4a08c", mint: "#cdeee3",
  sky: "#c4ebf7", surface: "#6dd3ea", deep: "#4fa6dc", sand: "#fff2d6", mist: "#8fdaec", bounce: "#b4bfd2",
  shelf: "#6cd4e8", shallows: "#cdf3f2", shade: "#6fa6c6",
  beds: [[35, "#66cbe6"], [52, "#5fbfe8"], [80, "#58b0e4"], [112, "#52a2dc"]],
  stone: ["#7f88a3", "#8d93aa", "#778ba0", "#8894a6"], basalt: ["#7b8db4", "#8797bb", "#7588b0", "#8a93bb"],
  kelp: ["#7fbf96", "#9ccb8d", "#79bfa8", "#b2d18f"], weed: ["#a5cf7f", "#c9dc8c", "#93c68c"],
  // Roles the sea scenes added. A scene file names a role here; it holds no colour of its own.
  // Light and water.
  foam: "#ffffff", signal: "#ffe36a", fanRim: "#f2b63c", rope: "#7bd4fb", daylight: "#e8f9ff", sun: "#fff7e3",
  // Below the cliff: the water far down, and two more steps of the floor after \`beds\`.
  abyss: "#3f8dd2", bedsDeep: [[90, "#4b97d8"], [104, "#3d82c6"]],
  dust: "#d7ffff", wake: "#c1faff", bubble: "#6fc3e8", bubbleGlow: "#1f7fb5", bubbleRim: "#ffffff",
  // Shade: the ring where a stone meets the floor, and the round shadow under a swimmer.
  contact: "#4a7c9e", cast: "#2f6c8c",
  // Rock: the white rocks, the stones of the waterline, the grouper's den and the loose stones of each stretch.
  chalk: ["#fff6e8", "#ffdbd8", "#f3eae3", "#ffd3ce"], shore: ["#8791a8", "#99a1b3", "#8f98ab", "#a3aaba"],
  den: { wall: "#7584a6", hollow: "#4d5f86", cap: "#94a4bb", side: "#8394b2", mouth: "#46567d", jamb: "#8a9bb8", sill: "#9babc2", step: "#8798b4" },
  gravel: { bright: ["#ffb8b1", "#ffe7da", "#fff2d9"], near: "#b7bcb9", pale: "#ffe6d8", far: "#8fa0bd", crust: "#93a6b6",
    plate: "#fff0dc", rim: "#8fa3ac", forest: "#a3b8bb", forestPale: "#fbe3d6" },
  // Sand beds of the deep floor, the duller fine sand a ray hides in and lies under, and sand thrown up.
  bedSand: "#e0d1aa", raySand: "#a8996f", bedSandCover: "#a89c80", puff: "#f2dca0",
  // Things that grow: the tide pool, gulfweed, coral and the urchins.
  pool: "#7fe3d6", sargassum: ["#e0b04a", "#c9a546", "#f2c95c"], sargassumTip: "#ffe58f",
  corals: ["#ff8f73", "#f47a9c", "#ffb986", "#e58bb3"], coralTip: "#ffe6c2", coralFoot: "#9a86b4", urchin: "#5b4a78",
  // Signs in the water: the sea's edge, the reach ring, the lamp of a lit fan, a buoy.
  edge: "#ffcc33", reach: "#f2b63c", lamp: "#ffb347", lampRim: "#ff9a3c",
  buoy: { float: "#ff8652", band: "#fff1d2", flag: "#ff8956", line: "#c9a878", sinker: "#6f819b", ring: "#f7c94f" },
  // The lighthouse, and the dinghy with its motor, lantern and wash. The boat keeps its own wood.
  beacon: { brick: "#ec6650", iron: "#56697f", ivory: "#fff7e0", foot: "#9aa1b3", lamp: "#fff29c" },
  dinghy: {
    belly: "#c47737", lowerPlank: "#df8540", plank: "#f1984b",
    railSide: "#f1a85a", railTop: "#ffc57e", inside: "#bf7945", seat: "#da9051", perch: "#e3a465",
    floorboards: ["#d29356", "#c58a53", "#d09257", "#c98c53"],
    motor: "#239594", motorCap: "#3fafa7", lens: "#b5eddc", lit: "#d2fff0",
    shadow: "#2f6c8c", spray: "#dfffff", foam: "#e4fff9",
  },
  // The bowl towed behind the boat, the lit lane to a fish, and what the captain's hands throw up.
  bowl: { waterline: "#c9fff1", line: "#d2a164", water: "#3d8fa8", rim: "#a5e6dc", fish: "#2a5d78" },
  lane: { glow: "#ffe58c", rim: "#f0a030" },
  brace: { sand: "#f2dca0", splash: "#aee6fa", ring: "#ffd23f", seal: "#96fff0" },
  // Chapter three's memo places: the bleached rocks, the abalone crevice, the young fish and the coral.
  memo: { bareA: "#fff6e6", bareB: "#ffeede", bareC: "#fff2d9", stone: "#a9b3bd", shadow: "#5f7389", shell: "#5d8f7a", shellRim: "#d8ab7c",
    pores: "#3d4f52", flesh: "#b9b27c", fleshTip: "#f3e8c0", young: "#e4ca83", youngTail: "#adb768", whorl: "#98a07a", youngRim: "#cdb574" },
  // Chapter four: the helper robot and its bed, and the work of the hands in the kelp forest.
  robot: { film: "#a0e5fa", leafRoot: "#6f8a4a", leaf: "#9cb05a", leafTip: "#cfd386", cream: "#fff4d6", blue: "#4fb6dc", navy: "#3f6f9a", beam: "#ffbf47",
    lampBody: "#c17f28", lamp: "#ffd23f", limestone: "#f2e7d6", block: "#b9b8ae", flag: "#ffd23f", sprout: "#a5b662", urchin: "#5b4a78",
    shade: "#2f6c8c", schoolBody: "#efce58", schoolTail: "#f4de87" },
  care: { camera: "#fff1cf", cameraButton: "#ffac72", lens: "#3f6f9a", root: "#5a8a44", shoot: "#b9f07a", guide: "#f2fdff", halo: "#fff3b8", bubble: "#effdff",
    rope: "#f1e9c4", ropeDark: "#c9cfa6", knot: "#e2674a", block: "#b9b8ae", flag: "#ffd23f", limestone: "#f2e7d6", ruler: "#fff1cf", ink: "#5a4a42" },
  // The urchin harvest.
  urchinWork: { big: "#5b4a78", small: "#a37fac", shellRim: "#e9b98f", shell: "#8a9a70", pearl: "#f3ead0", glow: "#fff2a0", crate: "#d8b06a", net: "#5fa9ad",
    cardGround: "#c9b79a", cardSun: "#fff2d6" },
  // Chapter five, the far sea: its sky, the island behind the boat, the turtle's meadow. The big boat and the animals keep their own colours.
  far: { bounce: "#a9cbd0", zenith: "#7fd0f7", skyMid: "#a3daf7", foamGlow: "#a9cbdc", ironDark: "#465a70",
    island: ["#7fb590", "#8cbd97", "#98be9f", "#a3bea6", "#b0c0b8", "#bec8c8"], islandFoot: "#c6d6bd",
    meadow: ["#a9d6cc", "#b9dfcf", "#9fcdc9"], grass: ["#5fb788", "#86cf90", "#6fc28c"] },
  // The tanks: rock in eight steps from the hollows to the lit tops, rock far off in the water, weed, sand and pebbles.
  tank: { rock: ["#4d5f86", "#5f7399", "#7584a6", "#7b8db4", "#8797bb", "#94a4bb", "#a9b6c8", "#c3ced8"], haze: ["#6aaedb", "#7fbde3", "#9fd3ee"],
    kelp: ["#5fb5a6", "#93d391", "#6fbf9c", "#b4dd8b", "#7fcbb0"], sand: "#ecd6ae", sandShade: "#dcc79c", pebble: ["#e4d4a8", "#fffbe5"] },
  // Okinawa, another sea: pale jade over white sand in warm morning light, where Jeju is soda blue over grey rock.
  // The floor seen through the water goes by depth from white sand to jade, then to the same deep blues as Jeju.
  okinawa: { sand: "#fffaf0", wet: "#f7efdc",
    depths: [[0, "#f8f2e2"], [.2, "#e9f8f2"], [.55, "#bdf0ee"], [1.2, "#82e0ea"], [2.4, "#58cde4"], [4.5, "#4fa6dc"], [8, "#3f8dd2"]],
    reefRock: "#b9ab8b", crest: "#b59a76", crestDark: "#9c8a6e", water: "#aeeef6", sea: "#58cde4", mist: "#d8f5f8", foam: "#ffffff",
    sky: "#fffaf0", bounce: "#c8ecea", sun: "#fff0d4", corals: ["#c9966a", "#c3c873", "#7fb0e0", "#b490d4"], tip: "#fbf1d8",
    stones: ["#e2dbc8", "#cdc5b0", "#f0ebdb", "#bcb4a1"], shade: "#2f6c8c",
    soil: "#c9704e", hole: "#8d8068", grass: ["#8fbf7a", "#a7cf86", "#7db07c"], bubble: "#f4fffe", mark: "#ffd97a", net: "#f6fffb", bowl: "#8fd0e6", bowlRim: "#f4fffe" },
  // The same water in the evening, when it comes back over the sand: apricot light and a quiet lilac blue. Only the roles that change.
  okinawaEvening: { sand: "#fff0dc", wet: "#fde3cd",
    depths: [[0, "#ffe6d2"], [.2, "#fbe3d8"], [.55, "#e3dfe6"], [1.2, "#b3d2ea"], [2.4, "#8fbce6"], [4.5, "#789fd8"], [8, "#6288c8"]],
    water: "#ffe3d0", sea: "#8fbce6", mist: "#fbe3d6", foam: "#fff8ef", sky: "#fff0e2", bounce: "#d6cde8", sun: "#ffd3a6",
    // The young spinefoot from above, blue silver so that they stand out from the warm sand; the bowl of water under them.
    shoal: { back: "#5f9fd0", side: "#cfeafa", ink: "#6d93ad", tail: "#a9d3ea", fin: "#c3e2f0" }, bowl: "#5db4dc" },
  // What lives about the weir, and the child of the village. The fish: back, side, belly, dark marks, light marks, tail, other fins.
  okinawaLife: {
    goatfish: { back: "#f0c766", side: "#fbeadb", belly: "#fffaf1", ink: "#43324a", accent: "#ffdf8a", tail: "#f2b8a0", fin: "#f4cdb4", barbel: "#ffc83d" },
    // The tail of the blue damselfish, all that is yellow on it seen from above.
    coelestisTail: "#ffd23c",
    cyanea: { back: "#2a45cf", side: "#3563f2", belly: "#4a80f8", ink: "#141d56", accent: "#6fa6ff", tail: "#2f58ee", fin: "#3155e2", clear: "#cfe9fb" },
    // The young spinefoot of the evening tide: silver, nearly clear.
    rabbitfish: { back: "#a9bcc4", side: "#e3edf2", belly: "#ffffff", ink: "#bccad2", accent: "#dfeaec", tail: "#dfe6e2", fin: "#e4ebe6" },
    // The clam's lips come in three colours. deep: toward the slit, edge: the bright border.
    clam: { shell: "#fff3df", shellShade: "#d9bfa4", band: "#f3cfae", rim: "#fffaf0", inside: "#fdf1ea",
      lips: [{ main: "#3f7df0", deep: "#2747a8", edge: "#8fe3f2" }, { main: "#2fb7b0", deep: "#1c6f86", edge: "#c8f2a8" }, { main: "#8a6be0", deep: "#4c3a9c", edge: "#f2c3ee" }] },
    linckia: { top: "#3f86f2", side: "#3473e4", under: "#8fb8f4", tip: "#6aa5fa", grain: "#9fccff" },
    getto: { leaf: ["#4fae6a", "#5dba70", "#45a267"], light: "#a6dc8a", rib: "#d3efae", stem: "#8cc66e", stemLow: "#b5875f", stalk: "#c9d98a", flower: "#fffaf2", blush: "#f59aa6", lip: "#ffd04a", lipRed: "#ee6a4a", soil: "#c97550", soilDark: "#ae5f3e" },
    field: { soil: "#d8875e", soilDark: "#c4714b", earth: "#d07c54", grass: ["#8fcb74", "#7dbf6c", "#a6d67f"], sand: "#fff3d8", stem: "#c9c077", cane: ["#8ecb6b", "#a5d678", "#79ba66"] },
  },
  // The handwork of Yaeyama's first chapter: a clear tub and a ruler, the colour card (six steps from deep to white for each coral,
  // far apart in lightness), the red earth of a field's edge with its getto plants, and the young giant clams in their rock.
  okinawaHands: {
    tub: { glass: "#e6fbf8", rim: "#ffffff", water: "#9fe6e6", back: "#c6f3ee", floor: "#fbf0d6", shade: "#7cc7c9" },
    ruler: { face: "#fffaf0", edge: "#dcb65a", ink: "#5a4a42", zero: "#5fb7a4", slide: "#ffe08a", slideEdge: "#dcb65a" },
    ramps: { branch: ["#7a4526", "#9b6440", "#ba8a66", "#d4b08f", "#ead6c1", "#fffaf2"], table: ["#6b5a22", "#8a7a3b", "#aa9c62", "#c8bd8d", "#e3dcc0", "#fefbf0"],
      mound: ["#4b7030", "#6c9049", "#93b16f", "#b9cf9a", "#dbe7c8", "#fbfdf4"] },
    meter: { back: "#fffaf0", tube: "#e4f3f3", red: "#ea6a55", ink: "#5a4a42", other: "#4fa6dc" },
    under: { near: "#a9ebe8", far: "#5cc9df", bed: "#fbf1d9", bedFar: "#a3e4e2", line: "#ffffff" },
    soil: { top: "#c9704e", dark: "#9c4c36", wet: "#87402f", clod: "#d98561", furrow: "#b25f42", run: "#9c4228", thin: "#efc3a6" },
    hill: { grass: ["#9fd08c", "#b4dba0", "#8cc484"], crop: "#79bf7c", sand: "#fff6e2", far: "#a9d3cf" },
    can: { body: "#8fd0e6", side: "#6cb4d2", spout: "#b9e4f2" }, drop: "#bfeaf8", rain: "#dff4fb", tray: "#e0b27c",
    rock: { top: "#d8cbb0", side: "#a99a82", hole: "#6f6352", moss: "#b5c08e", basket: "#e7c48f", peg: "#ff9f7a", net: "#f6fffb" },
  },
  // The seasons of Jeju's sea. Summer is the set above; each other season names only the roles it changes.
  // The water over the floor from the shore outward (shelf, beds, bedsDeep), pale streaks and shade in it, sand, the water far off
  // (mist, deep, abyss), the light from above, off the floor and from the sun, the sun's net on the floor where it is not white (net),
  // and the weeds.
  seasons: {
    // Autumn: clear, rather deep blue water far off; gold only where the low sun reaches: the sand and the shallows,
    // the net on the floor and the lit side of the rocks. The weed is worn to its shortest.
    autumn: { sky: "#fdf1d6", mist: "#8fc4ee", deep: "#4a9ae0", abyss: "#3b82d2", shelf: "#74c6ee", shallows: "#ffe9b0", shade: "#5f8fc8",
      sand: "#ffd98a", beds: [[35, "#62b8ee"], [52, "#56aaec"], [80, "#4c9ce6"], [112, "#448fde"]], bedsDeep: [[90, "#3d84d6"], [104, "#3472c6"]],
      daylight: "#e4f0ff", bounce: "#d8c4a8", sun: "#ffc45a", net: "#ffcf5e",
      kelp: ["#b0b47e", "#c3bd7f", "#a2ad8b", "#cdc486"], weed: ["#c2c47c", "#d6cf86", "#b3bd88"], sargassum: ["#d0a04c", "#bb9648", "#dcb65c"], sargassumTip: "#f0d488" },
    // Winter: a quiet, even blue under a pale sun. Young kelp, short and fresh.
    winter: { sky: "#e3ecf8", mist: "#b1d2f3", deep: "#689fe0", abyss: "#5288d2", shelf: "#8cc8f0", shallows: "#dcecf7", shade: "#7a9ecb",
      sand: "#f2eee2", beds: [[35, "#84c0ee"], [52, "#7bb5ec"], [80, "#72a9e8"], [112, "#6a9ee2"]], bedsDeep: [[90, "#6194dc"], [104, "#5282cc"]],
      daylight: "#eaf2ff", bounce: "#b3bedb", sun: "#f1f5ff",
      kelp: ["#6fb39f", "#84bd95", "#69b0aa", "#98c496"], weed: ["#97c488", "#b2cf92", "#88bc94"], sargassum: ["#d6aa52", "#c09e4c", "#e6c062"], sargassumTip: "#f8de8f" },
    // Spring: pale jade in soft light. The weed forest at its tallest, with the yellow green of new blades among the old.
    spring: { sky: "#e8f8ec", mist: "#b7ebd6", deep: "#62b4c6", abyss: "#4e98c2", shelf: "#92e0cc", shallows: "#e0f8e4", shade: "#74adb4",
      sand: "#f9f4d8", beds: [[35, "#89d9ca"], [52, "#7fd0ca"], [80, "#74c4ca"], [112, "#6ab6c8"]], bedsDeep: [[90, "#60a9c6"], [104, "#5092bc"]],
      daylight: "#f0fff2", bounce: "#bcd2c4", sun: "#fffbe6",
      kelp: ["#7fbf96", "#c4e68c", "#79bfa8", "#d8ee9c"], weed: ["#a5cf7f", "#d4ec92", "#93c68c"], sargassum: ["#e0b04a", "#ecd06a", "#f2c95c"], sargassumTip: "#fff0a0" },
  },
  // Lights drawn on a canvas: the glow on a thing to look at, and the beam over a place to work.
  glow: { core: "#ffe9a8", halo: "#ffd97a" }, beam: { edge: "#ff9f00", band: "#ffb400", core: "#ffe45c", star: "#fffbe0" },
  // Chapter five's big boat, a wooden model that keeps its wood: paint and glass, rail, spars, rudder, brass, the planks mended and worn
  // (five browns, two oranges, cream, two tans), deck, net, barnacles, chain and anchor.
  ship: { cream: "#f7e5bb", rust: "#93502f", orange: "#f67f3b", trim: "#15565f", glass: "#245268", lightGlass: "#54808b", oak: "#af7349", wood: "#79462e",
    lamp: "#ffd695", rail: ["#945a38", "#845135"], spar: ["#785f4d", "#533a2e", "#84634a"], rudder: ["#916147", "#734933"],
    brass: "#efbc62", brassShade: ["#dca747", "#aa752d"], port: "#302820",
    hullMended: ["#734932", "#85563d", "#925d42", "#7e5338", "#905b3c", "#e18341", "#fa863f", "#ffefca", "#c58954", "#f8ce96"],
    hullWorn: ["#603c2e", "#805135", "#895839", "#6d4632", "#805033", "#c86c37", "#e98044", "#e3ceaa", "#b47b4a", "#d6ad76"],
    seamMended: "#452c23", seamWorn: "#3f2c23", deck: ["#b87f46", "#be8550", "#ae7241", "#c08a54"], net: "#b7bf83", netDark: "#85a37f", netKnot: "#c3bb7e",
    barnacle: { side: "#e1c7a0", rim: "#fff2cc", mouth: "#746454" }, chain: ["#c4a372", "#b88f61"], anchor: "#546570" },
  // The work under the big boat: barnacles to scrape, the anchor's tip, the net pulled tight and its knots, the whirl of the scraper, the line ready, the robot's load.
  hullWork: { shellPale: "#f1dfb8", shell: "#e0c79d", shellRim: "#fff5d6", shellMouth: "#5f5347", anchorTip: "#e0843f", netTaut: "#ffd666", knot: "#f6e7ae",
    whirl: "#ffd98a", lineReady: "#ffd24a", cargo: "#8f9450" },
  // The card a fish is photographed on for the notebook.
  card: { back: "#fff0c8", sun: "#fff0cf", sky: "#f1fff7", ground: "#9eae91" },
});
// A colour written into the text of a shader. `glsl`: as light, for a shader that ends with the step to the screen's colours.
// `glslRaw`: the numbers as they are written here, for a shader that does that step itself.
const share = (hex, i) => parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16) / 255;
const asLight = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
export const glslRaw = hex => `vec3(${[0, 1, 2].map(i => share(hex, i).toFixed(3)).join(",")})`;
export const glsl = hex => `vec3(${[0, 1, 2].map(i => asLight(share(hex, i)).toFixed(3)).join(",")})`;
