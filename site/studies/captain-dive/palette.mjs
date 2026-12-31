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
  // The same water at noon in an unusually hot midsummer, full to the brim: a hard yellow sun and a clear warm green blue. Only the roles that change.
  okinawaSummer: { sand: "#fff1c9", wet: "#fde6b8",
    depths: [[0, "#fff0cc"], [.2, "#fdf6dc"], [.55, "#d3f7f0"], [1.2, "#8feaf0"], [2.4, "#4fd2ec"], [4.5, "#3fb0e4"], [8, "#3a8fd6"]],
    water: "#d9fbfb", sea: "#5fd6ec", mist: "#e2f8f6", sky: "#fffaf0", bounce: "#d3f0f0", sun: "#ffedc6" },
  // The days of the typhoon: a grey sky over dull green water.
  okinawaStorm: { sand: "#dcd9cb", wet: "#cbc8ba",
    depths: [[0, "#d3d2c6"], [.2, "#c3cfc9"], [.55, "#a9c3c2"], [1.2, "#8bb0b6"], [2.4, "#7199a7"], [4.5, "#5c8298"], [8, "#4c6f88"]],
    water: "#b9cbcd", sea: "#7da5af", mist: "#c3cdce", foam: "#eef3f2", sky: "#dfe6e8", bounce: "#a9bcbf", sun: "#dde2e0" },
  // The autumn after it, at low water: a lower, softer sun with a little gold in it, and water a shade deeper than in early summer.
  okinawaAutumn: { sand: "#fff2d4", wet: "#f8e4bd",
    depths: [[0, "#f9ebcb"], [.2, "#eaf3e2"], [.55, "#bde8e6"], [1.2, "#83d2e2"], [2.4, "#58bcde"], [4.5, "#4d98d2"], [8, "#4080c6"]],
    water: "#bfeaf0", sea: "#58bcde", mist: "#e3f2ee", sky: "#fff4e2", bounce: "#d3e6df", sun: "#ffe0a8" },
  // The late autumn: the gold is clearer and the far water bluer.
  okinawaLate: { sand: "#ffeec6", wet: "#f7dfb0",
    depths: [[0, "#f8e6c0"], [.2, "#e8f0e0"], [.55, "#b9e0e4"], [1.2, "#7fc6e0"], [2.4, "#57afdb"], [4.5, "#4d8dcd"], [8, "#4176bf"]],
    water: "#c9ecf4", sea: "#5cb8e0", mist: "#e8f0ec", sky: "#fff6e8", bounce: "#d6e6ea", sun: "#ffe4b8" },
  // Spring: a mild clear light and fresh green shallows.
  okinawaSpring: { sand: "#fff7e4", wet: "#f9edd2",
    depths: [[0, "#fbf2de"], [.2, "#eefaec"], [.55, "#c4f1e4"], [1.2, "#8ce0de"], [2.4, "#62cadf"], [4.5, "#55a6da"], [8, "#4589cf"]],
    water: "#c6f3ee", sea: "#62cadf", mist: "#e2f8f0", sky: "#fffcf0", bounce: "#d0efe2", sun: "#fff0d0" },
  // An early morning in spring at high water: the sun is low and rosy, the deep still lilac blue.
  okinawaMorning: { sand: "#ffeedd", wet: "#fbdfcb",
    depths: [[0, "#ffe6d2"], [.2, "#ffeee2"], [.55, "#e2f0f2"], [1.2, "#abe2f4"], [2.4, "#7cc8f2"], [4.5, "#66a8ea"], [8, "#5a8fe0"]],
    water: "#ffeef0", sea: "#7cc8f2", mist: "#ffece6", foam: "#fffaf4", sky: "#fff5ee", bounce: "#dbe2fb", sun: "#ffe2c4" },
  // Off the next island, over the mantas' rock, in early winter: clear deep blue. sand: under him, far: where the sand goes out of sight, ray: the light from
  // above, crust: what grows flat on the rock, up: the water's face seen from below, in the picture.
  okinawaManta: { sand: "#c4e6f6", sandLow: "#8fcaec", far: "#3a86d0", deep: "#2a66b8", shade: "#1f5a9c", ray: "#f2fdff", rock: "#8b90b4", rockLow: "#5f6a9c", crust: ["#c99ac4", "#e3a7a4", "#8fc4b4", "#a9a5dc"],
    corals: ["#dd9f86", "#c6c98a", "#84b7ea", "#c3a0e2"], tip: "#fdf0e2", up: "#c9f1fb", upFar: "#3f9ade", rope: "#f3e2b8", block: "#a9b0c4", sky: "#eaf7ff", bounce: "#a4cdf2", sun: "#fdf6ea" },
  // Off Kume Island in winter: a great rock in deep blue water, grown over in reds and pinks. far, deep: where the rock goes out of sight; hollow: inside the
  // cleft; crust: what grows flat on it; frond: what stands in the current, dark at the foot; dot: the white dots in the cleft.
  okinawaKume: { sand: "#7fb2e2", far: "#3473c4", deep: "#1f509f", floor: "#2b62b2", ray: "#fff1f4", rose: "#bf5276", mauve: "#8a5080", coral: "#e5606f", brick: "#a94b5a", pale: "#e592a3", seam: "#5b3459", rockLow: "#54488c", hollow: "#3a274a",
    crust: ["#dc8496", "#e79aa2", "#cf7189"], mound: ["#f3a3ac", "#eeb0b0", "#e78c9c"], grain: ["#ffdcae", "#fbe3bd"], fan: ["#ffa070", "#ffc08c"], fanTip: "#ffe9cf",
    frond: ["#7fc09a", "#9ccf9d", "#6bb09a"], frondTip: "#dff0b8", dot: "#ffffff", sky: "#e9ecff", bounce: "#a283c4", sun: "#fff4ec",
    // The skeleton panda sea squirt. shade: the dim inside it, veil: its clear coat, rim: where the coat turns away from the eye, sheath: the skin inside it,
    // bone: the pale vessels, face: the white mark, faceLow: the same in shade, ink: the dark marks.
    panda: { shade: "#4a2f57", veil: "#f0eaff", rim: "#ffffff", rimLow: "#cfc6f4", sheath: "#ddd2ff", bone: "#ffffff", face: "#ffffff", faceLow: "#e4e2f6", ink: "#1d1829", foot: "#d9cbea" },
    // The same rock from close by. niche: the cleft they stand in, ledge: what is under them, deep: the rock far out from the middle.
    near: { niche: "#5d3c63", nicheLight: "#74496f", ledge: "#8d5275", deep: "#3f2c56", sky: "#fff4f2", bounce: "#b991b8", sun: "#fff3dd" } },
  // Moonlight on the sand, in the deep water and along the crests. lamp: its light over sand, and under water; lampEdge: where it ends; shade: the shadows it throws.
  okinawaNight: {
    sand: "#598fe5", deep: "#1c699e", silver: "#cefbff", beam: "#6cedff", blue: "#271c63",
    lamp: "#ffdca6", lampInWater: "#ffe9d2", lampEdge: "#ffb27c", shade: "#22397e",
  },
  // Grandfather (grandpa-body.mjs), in the colours of his picture. Low: what is folded under or lies in the shade of a piece.
  grandfather: { skin: "#f7b577", ear: "#e5925f", nose: "#f0a068", eye: "#33261f", mouth: "#a5473a", tongue: "#ee8f80", beard: "#f3f6ff", beardLow: "#c4c8e0",
    cap: "#52afa9", capLow: "#3c8e92", band: "#4c5186", bandLow: "#393d69", stitch: "#f3e6cd", patch: "#a3a8e0", shirt: "#fff1d8", shirtLow: "#e2cfb2",
    vest: "#f79c38", vestLow: "#dd8129", pocket: "#fdb052", pocketLow: "#e98f30", button: "#f6deaa", trousers: "#5868a4", trousersLow: "#45528a", boots: "#8a5a40", bootsLow: "#6d4633", sole: "#dcb98f" },
  // The hand lamp: a brass frame round clear yellow glass, as in Grandfather's picture, with a cloth cap to draw down over it.
  lantern: { brass: "#b98436", brassLight: "#e8bb62", brassDark: "#7d5528", glass: "#ffdc7a", core: "#fffadc", halo: "#ffcf7d", cloth: "#4c62b4", clothFold: "#6f86d4", trim: "#f4a08c" },
  // A coral that lost its colour is clean white with cool lilac shade, never the cream of sand or the grey of stone;
  // one that did not come back is a bare cool grey: neither the brown of a living one nor the warm grey of a stone.
  okinawaCoral: { white: "#ffffff", whiteShade: "#bccbf2", lost: "#a3a8a8", lostShade: "#687074" },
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
    // The second chapter. The anemonefish: back, side, belly, dark marks, the white bands, face, tail.
    ocellaris: { back: "#f9742b", side: "#ff8d3a", belly: "#ffb068", ink: "#46303c", light: "#fffdf8" },
    clarkii: { back: "#3a3047", side: "#4a3d56", belly: "#ffa646", ink: "#3a3047", light: "#fffdf8", accent: "#ffa83c", tail: "#ffd84a" },
    // The three of the coral thicket. accent: the idol's saddle on the snout, the butterflyfish's fine lines.
    idol: { side: "#fffdf4", ink: "#352c40", light: "#fffdf4", accent: "#ff9d42", tail: "#ffdc4e" },
    butterfly: { back: "#f6b730", side: "#ffce45", belly: "#ffe28a", ink: "#3b2f42", light: "#fffdf4", accent: "#d98a2b" },
    cleaner: { back: "#2f8df5", side: "#74c8fc", belly: "#a5dcff", ink: "#2b2a45", light: "#fffdf2" },
    // The manta of chapter three. patch: its pale shoulders. edge: the hind edge of the wings from above. bellyShade: the same from below. sea: the water between it and the eye.
    manta: { back: "#3f4f86", light: "#5c74ad", patch: "#e4eefb", edge: "#8aa4d6", belly: "#fbfdff", bellyShade: "#a9bce0", spot: "#4a5a8f", gill: "#93a6cf", mouth: "#e9d9e4", sea: "#4a9fdc" },
    // The anemone with long arms: cream arms with violet ends. The carpet: a warm sand-coloured heart and a blue folded edge.
    anemoneLong: { low: "#dba98f", arm: "#f7d5b4", pale: "#fff0da", near: "#dcb8f2", tip: "#a873ea", disc: "#e0ac90", mouth: "#f6cf9a", foot: "#c98f86" },
    anemoneCarpet: { heart: "#b98f8d", stub: "#e3c0b0", stubTip: "#f7e0cd", rimLow: "#4c6fc9", rim: "#6f92ee", rimTip: "#a9c3ff", under: "#6c7fc4", mouth: "#ffdf8c", skirt: "#d9d3ea" },
    // The third chapter. The parrotfish: the bright one (rose: its fins, scale: the rims of its scales, edge: the blue border of its fins, wing: its breast fin) and the plain ones.
    parrot: { bright: { back: "#1f9fb4", side: "#3cc9b4", belly: "#a6efcd", rose: "#ff9db4", scale: "#ffc2dc", cheek: "#ff9340", face: "#cfa3dc", wing: "#cfe08f", edge: "#3b86f4", beak: "#fff6df" },
      plain: { back: "#85796f", side: "#aa9d8f", belly: "#efe6d6", face: "#d49a78", fin: "#cbbca9", edge: "#f4ecdf" } },
    // The spotted lionfish: wine-dark stripes of two depths on rosy white, clear hind fins, banded feathers.
    lionfish2: { dark: "#7a2f42", dark2: "#b4596a", light: "#fff4ee", light2: "#ffd9d2", fin: "#fff0d8", finLow: "#f2b9a8", feather: "#93384a", web: "#e79a94" },
    // The small octopus awake; as a stone it takes the colour of the stones about it.
    octopus: { skin: "#d98a55", deep: "#8d4c3c", pale: "#ffe9cf", tip: "#f4bd8a", flush: "#7d4a45", crust: "#e2b3c4", weed: "#93b077", weed2: "#c9b06a", weedTip: "#e3e6b0", rubble: "#fbf1e4" },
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
    // The second chapter's: a wall being mended on a mild autumn day with the tide out, a little gold in its light.
    wall: { sky: "#fff6e4", skyHigh: "#bfe4f0", light: "#fffaf0", sun: "#ffedcc", bounce: "#d9e6e4", sand: "#fbf2e0", wet: "#efe3cc", shine: "#c6ebea", sea: ["#c4efe9", "#7fd6e0", "#4fa6dc"],
      stones: ["#ddd2b9", "#c8bba0", "#ebe2cd", "#b9ac90"], far: "#d2cbb6", shade: "#a58f6e", gap: "#8c7a5e", ring: "#ffffff", right: "#ffb648", dust: "#fff4d8" },
    // A glass tank by the window on the day of the storm: hot water over cold, and what the two make together.
    storm: { wall: "#faecd6", wallLow: "#f1dcc0", frame: "#c99a70", frameLight: "#e3bb90", table: "#e6bd8e", tableEdge: "#c79a6b", grain: "#d9ab7a",
      sky: ["#8fa6bd", "#b7c9d3"], wave: ["#7d9fb3", "#6890a8", "#527e99"], crest: "#e9f3f4", rain: "#e6f1f5", palm: "#5f7f78",
      hot: "#ff8d78", warm: "#f7a6b8", mixed: "#b79be0", cool: "#86aef0", cold: "#4f9be8", light: "#fff4e4", bounce: "#d9d4e6", sun: "#ffe6c4",
      glass: "#ffffff", rim: "#e9f7f8", stick: "#e6bd84", stickEnd: "#c4925a" },
    // Three pages of the notebook side by side; the band of each is its season's.
    sheet: { desk: "#dff1ee", paper: "#fffdf6", edge: "#dcc79a", bands: ["#bfe9c9", "#ffd98a", "#f6b98a", "#f9c6d2"], water: "#a9e4ea", bed: "#fbf1d9", shade: "#7cc7c9", fur: ["#8d9270", "#6d7457", "#a6a98a"], furDark: "#4f563f" },
  },
  // The handwork of Yaeyama's fourth chapter. wash: a child's hands in clear shallow water. plate: the small ceramic rests young corals settle on,
  // and the frame they are stacked in. dive: the water under the boat, cut open. lens: one rest after three months, and the glass over it.
  okinawaHands4: {
    wash: { sand: "#fff8e8", sandLow: "#f3e4c8", jade: "#c2f1f3", deep: "#74d8e6", net: "#fffef4", ring: "#ffffff", shade: "#5fb6bb", skin: "#fc9f5e", skinPale: "#ffb983", skinTip: "#ff9a6a", grain: "#f4e2b8", shell: ["#ffd9c9", "#fff1dc", "#f5bfb4"] },
    plate: { clay: "#fbf0dc", side: "#e6d5b8", groove: "#cdb992", knob: "#fff8ea", used: ["#f4e6cc", "#f8ecd8", "#efe0c4"], frame: "#5d7fa3", frameLight: "#7ea1c2", tie: "#f4c95d", ring: "#ffffff", right: "#ffb648" },
    dive: { sky: "#fff8e8", skyHigh: "#c9ebf5", seaFar: "#7fd6e0", seaNear: "#a5e9e8", top: "#a5ecec", middle: "#5fcfe2", low: "#4bb4dc", bed: "#f7eccb", puff: "#ead9ae", bedFar: "#7fd2dc", line: "#ffffff", shade: "#4d9fb4", good: "#8ff0cc", living: "#ff9f8a", ray: "#ffffff", rock: ["#cbbf9f", "#b8ac8e", "#ddd1b4"], rope: "#e9c98f" },
    lens: { table: "#f5e8d0", tableLine: "#dfc8a2", page: "#fffdf4", cover: "#7fc4c4", pencil: "#8a9a94", leaf: "#f2ead6", bowl: "#c9eef0", bowlLow: "#8fd3dc", bowlRim: "#fffaf0", bowlBand: "#7fb9d6", clay: "#f3e6cd", claySide: "#dcc9a6", groove: "#c9b48e", knob: "#f8eed9", algae: ["#f3aebd", "#eb9bb0", "#f7bfc8"], algaeRim: "#fde3e4", shell: ["#fff4e2", "#f3cfa8", "#d99a7c", "#f7dfe2"], grain: ["#fff7e4", "#e9cf9c", "#d9b98a", "#f8d9c8"],
      young: [{ cup: "#e9def2", flesh: "#b79ddb", arm: "#dccbf3", tip: "#fffaff", mouth: "#8a6db5" }, { cup: "#dcf0d6", flesh: "#86cfa6", arm: "#bdecc8", tip: "#fbfff4", mouth: "#4fa184" }, { cup: "#fae0cb", flesh: "#e9a583", arm: "#fbcdb0", tip: "#fffaf2", mouth: "#b96f52" }],
      rim: "#f2b75c", rimLight: "#ffd68c", grip: "#b9774a", gripLight: "#d9975f", edge: "#6fb7bd", found: "#9ff0d0", halo: "#fff6c8", shade: "#7d8f80" },
    swap: { table: "#f5e8d0", tableLine: "#dfc8a2", shade: "#d3b98f", covers: ["#f2a07c", "#7fc4c4"], page: "#fffdf4", leaf: "#efe4cc", sheet: "#fffaf0", pencil: "#cfd3c8", ink: "#5a4a42", notes: ["#8fc3e6", "#ffc77d"], fish: ["#6d9fcb", "#3f8fe0"], tape: "#ffe08a",
      kelp: ["#6f8f55", "#8fb36a", "#c4d58a"], kelpWater: ["#bfe6ef", "#e2e3cf"], coralWater: ["#c2f1ec", "#fbf0d6"] },
  },
  // The outer reef of Palau: a pale flat in full noon light that ends at a blue without a floor. shoal: the water over the flat toward the lagoon, far and deep:
  // the blue below the edge, ground: the flat itself in broad patches, lip and wall: its edge and what is under it, cave: the shade there, net: sunlight on what lies shallow,
  // beam: the light that goes down into the blue, plate rim and finger tips: tip. corals: five common tones, then those of the three places of the night.
  palauReef: { shoal: "#7fe0d6", water: "#8fdde6", far: "#2f86d8", deep: "#1d5fc0", abyss: "#174fae", net: "#fffbe2", beam: "#c9f4ff", glint: "#ffffff", cast: "#3f7fa6",
    ground: ["#f3dfb4", "#eec7a2", "#e6b6b4", "#cfe0b6"], lip: "#ffeccb", wall: "#8f83c4", wallLow: "#4f6cc0", cave: "#2f3f86", tip: "#fff8e6",
    corals: ["#8fd8bd", "#b9a5e6", "#f7a98f", "#f4d27a", "#8fc3ee", "#5cc99b", "#ffcf52", "#f58fae", "#a57fe0", "#ffa463"], fans: ["#ff9a7a", "#ffc46b", "#e87fb4"], fanTip: "#ffe9cf",
    sky: "#fffdf4", bounce: "#9fd3e2", sun: "#fff6dc" },
  // The great wrasses are known one from another by the tint of the skin and the lines about the mouth (`lines`: how close they stand).
  palauWrasse: { skins: ["#ffffff", "#e6f4d2", "#d4defa", "#f6ddea"], lips: [{ lip: "#ffd9b0", line: "#ffe28a", lines: 13 }, { lip: "#ff9f86", line: "#ff9f86", lines: 8 }, { lip: "#fff4dc", line: "#fff4dc", lines: 19 },
    { lip: "#7fb6f2", line: "#5b8fe0", lines: 10 }, { lip: "#ffcf52", line: "#ff9a5c", lines: 15 }] },
  palauMark: { face: "#fffdf2", tick: "#3f9c86" },
  // The same place by night, under stars and no moon. low: the water, high: what stands up into the starlight, star: its glint on the water.
  palauReefNight: { low: "#182a5e", high: "#3f5f9e", abyss: "#101c48", star: "#dfeaff", lamp: "#ffdfae", lampEdge: "#ff9f6b" },
  // And before the sun is up: violet water, then rose, then the first gold.
  palauReefDawn: { low: "#4a4f9c", high: "#a98fc8", abyss: "#343c86", rose: "#ffb9a6", gold: "#ffdf9a", sky: "#ffe9dc", bounce: "#a58fc6", sun: "#ffd9a0" },
  // Clear green lake. In the afternoon only the path of the sun turns gold.
  palauLake: { body: "#8edbb3", deep: "#317f7b", shade: "#214c5d", glint: "#fffef6", sheen: "#dbffd9", ring: "#f3fff0", foam: "#ffffff",
    sky: "#fffbe9", bounce: "#8fcaa6", sun: "#fff2cc", rock: ["#cfcdb6", "#b9b89f", "#dcd9c4"], rockLow: "#7d8f78", wood: ["#5fae74", "#79c07e", "#4f9d70", "#93cc86"], woodLow: "#2f7560",
    plank: ["#e0a267", "#d09053", "#ebb879"], post: "#97623f", flag: "#e55238" },
  palauGold: { body: "#7ec99e", deep: "#276e71", shade: "#23495a", glint: "#fffde8", sheen: "#ffe28a", ring: "#fffbe0",
    sky: "#fff4dc", bounce: "#aac89e", sun: "#ffe7b4", rock: ["#d8c7a8", "#b7b59e", "#e1d2bc"], rockLow: "#748881", wood: ["#67ae71", "#9bc56a", "#509770", "#b3d478"], woodLow: "#457760" },
  goldenJelly: { crown: "#fff6c9", bell: "#ffda68", rim: "#ff9937", dot: "#fffce0", inside: "#e78733", arm: "#ffb347", tip: "#ffe49c", lit: "#fff0b8" },
  // The room of light in the aquarium: a dark round room, and a day of the lake thrown on its wall. Each list is morning, noon, late afternoon, night.
  // far and near: the water away from the sun and toward it, glow: what the picture throws on the room, air: the light the room keeps, dot and dotRim: the dots of light.
  palauLight: { far: ["#2c5c86", "#2f7f98", "#5b4f7c", "#1c2b5e"], near: ["#86c9b4", "#93e0c6", "#e59a6c", "#33488c"], shade: ["#1d3a5e", "#2f7f98", "#3a2f5c", "#18244f"],
    glow: ["#ffdcae", "#cffff0", "#ffb36e", "#8798cc"], air: ["#5a6494", "#5f80aa", "#6b5a8a", "#36456f"], wall: ["#a3a4cf", "#9596c3", "#b4b3d6"], floor: ["#8587b5", "#7f81b0", "#8b8dbb"], foot: "#6d6f9f", body: ["#dcd8ea", "#a7a3c4"], door: ["#5b679e", "#28335f"],
    dot: "#fff0b0", dotRim: "#ff9d1f", halo: "#ffb347", sun: "#fff6d4", sunRim: "#ffb03a", ember: ["#ffc98f", "#f0935c"], way: "#fff0c4", net: "#e9fff2", lamp: "#dfe4ff", beam: "#fff1cf",
    frame: "#fff6e2", sea: ["#8fdcd8", "#5fb7d8"], fish: "#4fa79b", fishLow: "#a9d6a0", lip: "#ffd0a0", ink: "#4d4460", sand: ["#51609e", "#e9cf9c"], cucumber: "#8a6a58", spot: "#c9a37f", star: "#fff3c4" },
  // The two who look at it: top, bottoms, trim, shoes, hat.
  palauVisitors: { adult: ["#c3e2e2", "#e9d6b2", "#fff1d6", "#f0937e"], child: ["#b4d589", "#6f86c9", "#fff1d6", "#fff1d6", "#f6bf92"] },
  // Sils' drawing of the lake through the day, in crayon colours: paper: the leaf, rim: the woods round it, shade: what they throw on the water, flock: the jellyfish.
  palauNote: { paper: "#fffaf0", rim: ["#7fbf8f", "#96cf98", "#68ad86"], water: ["#c9f0dc", "#a9e2cc"], noon: ["#d5f4e2", "#b5e8d4"], late: ["#f6ecc4", "#d8e3b8"], dark: ["#4f6fa8", "#3c5590"], shade: "#5fa88f",
    sun: "#ffc93f", sunRim: "#ff9f45", star: "#fff3c4", flock: "#ffc247", flockRim: "#f0983a", line: "#5a4a42", soft: "#c9b79c", calm: "#4f9fc4", fish: "#e2675a", grass: "#6fae78", tiny: "#3f7fd6", tinyMark: "#ff9a4a" },
  // The picture that comes at the end: white dots on somebody's side.
  palauPhoto: { high: "#2f4f7c", low: "#16284c", dot: "#e6f1fa" },
  // The promise, and what is shaken out of the pocket into a tin: deck, leaf: the paper, ink, stamp, cloth: the pocket, tin, grain: the sand of Yaeyama with its small stars.
  palauPromise: { deck: ["#d29356", "#c58a53", "#d8a066"], seam: "#a8713f", leaf: "#fffaf0", leafEdge: "#ecdcc0", ink: "#4a5f8f", stamp: "#4fa79a", cloth: ["#3f6f86", "#355f75", "#4f8299"], tin: "#c9d3d8", tinDark: "#8fa0aa", grain: ["#fff1d6", "#f3dcb2", "#ffe3c4", "#e9cfa2"] },
  // The grandmother of Palau: her top as in her talking picture (talk-palau-grandma), and its folds.
  palauPeople: { grandma: { top: "#86647c", topLow: "#684c62" } },
  // The dive into the Mariana Trench, seen from the side. water: [metres, the top of the picture, its foot], navy at the last and never black.
  // light: what falls on the submersible at that depth. lamp: its own light; lampWater: the water that light stands in; answer: the sea's blue answer.
  mariana: {
    water: [[0, "#8fdcea", "#3f8dd2"], [60, "#4fb0d8", "#2f7fc0"], [200, "#1d6690", "#1b3f78"], [480, "#19517f", "#142a58"], [1000, "#152450", "#0f1a3c"], [4000, "#141f49", "#0f1838"], [6000, "#161e4c", "#10173a"], [8200, "#1a1f50", "#12173c"], [11000, "#1a2152", "#141a42"]],
    light: [[0, "#ffffff"], [60, "#b4dcff"], [200, "#7d9fe6"], [1000, "#6f86d8"], [1300, "#6f86d8"]],
    ray: "#e6fbff", snow: "#cfe0ff", snowLit: "#fff6e2", lamp: "#fff0cf", lampWater: "#dfe0f4", lampHeart: "#ffdca6", cardLit: "#a9b9e6", answer: "#6cedff", far: ["#8fc7ff", "#9af0e2", "#c9b8ff"],
    // Over the face of the sea: by day when he sets out, by night when he comes back. `water`: the sea near the top at night.
    sky: { top: "#86cbf0", low: "#e4f7fb", nightTop: "#141c4c", nightLow: "#40549e", star: "#fff3cf", water: ["#2a4390", "#18265e"], light: "#8b9cdc" },
    // The slope of the trench and the mud of its floor.
    ground: { rock: "#9aa3cf", rockDeep: "#6f78ad", silt: "#cdc6d6", mud: "#c8b3a4", mudDeep: "#a39396", mudTop: "#dccbbd", mudShade: "#85708a", cloud: "#cfc0b2", food: "#f3e3d0" },
    // The submersible of the research station.
    sub: { body: "#ffa765", bodyLow: "#f58e50", band: "#fff1d6", ring: "#ffd36b", steel: "#5f86ad", dark: "#3f6388", seat: "#8fd3c8", inside: "#d3efea", board: "#fff1d6", dial: "#9af0da",
      glassRim: "#cfe6ff", glass: "#a9c8ff", rim: "#8fb0f2", lens: "#fff3c9", lensOff: "#e3cf9c", lensDark: "#6f7fae", edge: "#7f9fe8", cabin: "#d9ecff", buoy: "#ffd97a", line: "#ffe9c4", drop: "#e3f6ff", dropDay: "#5fa9dc" },
    // Each with its light (glow, core) and its body.
    comb: { glow: "#5fa8ff", core: "#d9efff", body: "#dfe6ff", rim: "#ffffff", heart: "#f7c6d8", rainbow: ["#ff9fb4", "#ffd98a", "#a6f0b4", "#8fd8ff", "#c9a8ff"], thread: "#f6d3e0" },
    chain: { glow: "#4fd6d0", core: "#e0fff6", float: "#f58a78", bell: "#ffe3da", bellRim: "#fffaf4", bead: "#f79a7c", beadDeep: "#e9705f", leaf: "#ffe4d4", stem: "#f9b49a", thread: "#ffd9c9" },
    angler: { glow: "#7ff0c4", core: "#f6fff0", back: "#6f8fe2", side: "#a8b0ee", belly: "#ffdcd6", ring: "#c9cdf6", fin: "#c3a2ea", finTip: "#ffc9b4", rod: "#9fb4f0", bulb: "#d6fff0", knob: "#f7a58f", cheek: "#ff9d92", spot: "#cfeaff", mouth: "#5b4a78", eye: "#ffffff", ink: "#241c3a" },
    // The animals farther down, and what lies on the floor. Only the first three have a glow: the others make no light.
    hatchet: { glow: "#74bdff", silver: "#d9e5f8", shine: "#ffffff", back: "#8295cf", belly: "#b3c8ee", fin: "#eef4ff", organ: "#a5e2ff", eye: "#ffffff", ink: "#241c3a" },
    lantern: { glow: "#8fb4ff", back: "#6f8fd6", side: "#b9ccf2", belly: "#eaf0fc", fin: "#d5e0fa", organ: "#b8e6ff", eye: "#ffffff", ink: "#241c3a" },
    atolla: { glow: "#58a6ff", bell: "#ee3f4c", crown: "#c9253f", groove: "#9c1a3a", lappet: "#ff6a62", heart: "#a11c3c", thread: "#ff9484" },
    amphipod: { shell: "#ffe9c2", back: "#fff7e4", seam: "#f3c48f", leg: "#ffdcaa", eye: "#ffffff", ink: "#241c3a" },
    snail: { body: "#fdebe8", pink: "#f8c6cc", rim: "#fffaf7", fin: "#ffe9e8", ray: "#f6b6c0", muscle: "#f6cdd0", gill: "#f2899a", liver: "#ee9a86", caeca: "#ffb052", stomach: "#c092b4", mouth: "#b8607a", eye: "#ffffff", ink: "#241c3a" },
    holothurian: { body: "#f4e6f2", back: "#dcc3e2", rim: "#fffaff", leg: "#f9eef8", tip: "#e3b4d2", gut: "#c9a58e", mouth: "#e8b48f" },
    xeno: { fold: "#d3bda6", ridge: "#f0e2ce", deep: "#a18a88", mud: "#c5b096" },
    bag: { film: "#cfe4ff", fold: "#ffffff", edge: "#86b2f2" },
  },
  // What lives at Ningaloo, and the lamps of its camp. hatchling: the blue black young of the green turtle with their white borders. lamp: an enamel camp lamp on a
  // post, its glass lit and put out, and the shade that is drawn down over it.
  ningalooLife: {
    hatchling: { shell: "#40567f", plate: "#54709d", keel: "#7e9ac4", rim: "#fffaf0", limb: "#4a6189", limbLow: "#3b4f77", head: "#6381b2", belly: "#fff4e2", beak: "#3b4f77" },
    lamp: { post: "#c69a72", postLow: "#a87d5a", postTop: "#e2bd93", enamel: "#6fc0b8", enamelLow: "#4f9c9a", rim: "#fff3dc", wire: "#6d7f93", glass: "#ffcf6b", core: "#fff6d2", out: "#a9bccb", outLow: "#8399ad",
      shade: "#f0967f", shadeLow: "#d97a68", shadeTrim: "#fff0d6", halo: "#ffc873" },
    turtle: { under: "#8a7355", rim: "#b99768", plate: "#a98457", plateTop: "#d2ab72", side: "#997650", sideTop: "#c39c67", skin: "#93a677", skinLight: "#a5b688", limbLine: "#cbd6a5", limbUnder: "#efe5bd", belly: "#fdf0cf", bellyLow: "#f0dfb4", chin: "#fbeecb", mouth: "#5f6a4c" },
    dugong: { back: "#aba3bb", side: "#c3b8c6", low: "#e0cfcd", belly: "#f7e6d8", head: "#b6adc2", snout: "#dcc0c0", lip: "#f0cfc4", nose: "#66597a", mouth: "#93788a", limb: "#a198b4", limbLow: "#cdbfca" },
    crab: { shell: "#f2c878", shellTop: "#f8d895", mark: "#d9a860", belly: "#fff0cf", leg: "#f0c27a", legLow: "#ffe3ad", claw: "#fbe0a6", clawTip: "#fff6e2", stalk: "#f6d28d", hole: "#8d6f55", holeDeep: "#5e4a3e", heap: "#ecd5ab" },
    humpback: { back: "#55688f", side: "#6a7fa6", light: "#8397bb", belly: "#f6f7f4", groove: "#a7b7cf", limb: "#5d719a", limbLow: "#fbfbf7", edge: "#e6ecf2", knob: "#7f93b7" },
    plane: { body: "#fff3dc", low: "#f0937e", wing: "#fff9ec", wingLow: "#efdfc6", tip: "#f0937e", window: "#79b4d3", strut: "#c9bda9", wheel: "#5b5a66", blade: "#6b6470", spinner: "#f0937e" },
    krill: { body: "#ffb39c", back: "#f68f7e", light: "#ffd9c6", leg: "#ffc7b2", tail: "#f07f74" },
  },
  // The people of Ningaloo, in the colours of their talking pictures (talk-joey-b, talk-ranger, talk-turtle-volunteer).
  ningalooPeople: {
    joey: { skin: "#f6b184", ear: "#e08e63", hair: "#a9683c", hairLight: "#c4824f", brow: "#8a5230", ink: "#33261f", mouth: "#8f3a31", tongue: "#ef8a80", freckle: "#c9764c", shorts: "#f2e2bf", cuff: "#fff4dc", waist: "#cdb88f", sock: "#fff6e4", sole: "#fffaf0",
      hat: "#b5ad76", hatLow: "#989160", band: "#827c50", shirt: "#bb86c6", shirtLow: "#9f6eae", shoe: "#a39c64" },
    camera: { body: "#584a4c", top: "#dccfc0", ring: "#a9a5ad", lens: "#2f2c38", glass: "#7fc3e0", button: "#f4a08c", strap: "#5b4640" },
    ranger: { skin: "#b06a3c", ear: "#8d4f2b", hair: "#43302f", hairLight: "#5a4140", brow: "#33231f", ink: "#2a1d19", mouth: "#7a3a26", hat: "#a29d78", hatLow: "#817d5e", band: "#6a6549", shirt: "#f0e4c8", shirtLow: "#d8caa9", trousers: "#8b8a64", belt: "#6b4a35", boot: "#8a5a3a", sole: "#5a4132", button: "#c9b68e" },
    volunteer: { skin: "#f3b083", ear: "#dd9068", hair: "#ddd2d6", hairLight: "#efe7e8", brow: "#cfc6c9", ink: "#33261f", mouth: "#a34a35", hat: "#7ea3bf", hatLow: "#5f84a2", band: "#567893", jacket: "#e0705c", jacketLow: "#c65947", zip: "#fbe8c8", trousers: "#7f8aa6", shoe: "#d9c7a4", sole: "#fffaf0", sock: "#f6efe0" },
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
  // Ningaloo: clear deep blue outside the reef. high, mid, low: the water from where the sun stands in it down to the dark foot of the picture; shade: a great body far below; gold, dusk:
  // what a late sun makes of its beams and of the water. far, deep, abyss: the water below, from near the reef to the open sea; reef: the pale side toward the reef;
  // band: the free water about the whale shark. Its colours: back, dome (its lighter shoulders), bar (the pale lines), dot, star (a pattern that is being
  // looked at), belly, gill and gillOpen, mouth, lip, scar. fry: the young golden trevallies before its head. remora: the sucker fish.
  ningaloo: { far: "#3f97dc", deep: "#2a74c6", abyss: "#1c559f", reef: "#7fd0ee", lump: "#2f7fcb", ray: "#d9f4ff", mote: "#dcf5ff", glint: "#ffffff", band: "#d4f3ff", near: "#ffffff",
    high: "#4fb0ee", mid: "#2b72c8", low: "#1b3d92", shade: "#17337f", gold: "#ffe2a4", rose: "#ee9fb4", dusk: "#6a5fc4",
    sky: "#e6f5ff", bounce: "#8fbbe8", sun: "#fff8ec", night: "#0b2a62",
    shark: { back: "#3f5c8d", dome: "#5b7fb0", bar: "#9dbfe0", dot: "#ffffff", star: "#fff0b0", belly: "#f1f8ff", bellyShade: "#b6d2ee", gill: "#22375f", gillOpen: "#e79a9f", mouth: "#2b3a66", lip: "#c9def2", scar: "#ffd9cf", rim: "#a9d8f7", mark: "#ffc4b2", markEdge: "#b86f7c" },
    fry: { body: "#ffd84a", belly: "#fff0a0", bar: "#4a4658", fin: "#ffc52e" }, remora: { back: "#c3ae9f", belly: "#fff6ea", stripe: "#5a4a5e" },
    boat: { hull: "#fff4df", band: "#f4a08c", inside: "#d9b88a", floor: "#c9a274" } },
  // The beach of Ningaloo, one land under five lights: before dawn, morning, evening, night, sunset. sand, lit, dark: the sand, the side of a mark that takes the
  // light and the side that does not; damp: sand from below; wet: where a wave has been; shoal, lagoon, reef, deep: the bands of the sea; red, redLit, redDark: the
  // earth behind it; low, mid, high: the sky from the horizon up; sky, bounce, sun: the light on what stands there; veil: what lies out of sight.
  ningalooShore: {
    predawn: { sand: "#8693d6", lit: "#c3ccf6", dark: "#4d5aa6", damp: "#6471b8", wet: "#6677c2", foam: "#d5ddff", shoal: "#6f9ad8", lagoon: "#4f7fcb", reef: "#3a62b4", deep: "#2c479c", red: "#80619f", redLit: "#a684bd", redDark: "#5a4585",
      low: "#8f8fd0", mid: "#5665b4", high: "#35449a", sky: "#cdd4ff", bounce: "#7d74b8", sun: "#c9cbff", star: "#fffbe8", veil: "#2a3a8a" },
    morning: { sand: "#ffeed3", lit: "#fffcf2", dark: "#cfa9a6", damp: "#e9c79f", wet: "#f3dcbb", foam: "#ffffff", shoal: "#cbf5ec", lagoon: "#7fdfe2", reef: "#4fb6dd", deep: "#3a86d2", red: "#dd8362", redLit: "#f5aa82", redDark: "#b35f52",
      low: "#ffeedd", mid: "#cfeaf8", high: "#9fd6f3", sky: "#fff6e8", bounce: "#f0c6a8", sun: "#fff0d0", star: "#ffffff", veil: "#cfc4e4" },
    evening: { sand: "#ffdfbd", lit: "#fff3d8", dark: "#bf92ab", damp: "#e2b18f", wet: "#f2c5a6", foam: "#fff6ea", shoal: "#c9e4e2", lagoon: "#83c6db", reef: "#5b9ed2", deep: "#4a78c2", red: "#d57458", redLit: "#f79f72", redDark: "#a4535a",
      low: "#ffe2b0", mid: "#f9c9b4", high: "#b9c0e6", sky: "#ffe9d0", bounce: "#d9a7a8", sun: "#ffd195", star: "#ffffff", veil: "#c79fbe" },
    night: { sand: "#6b7fcb", lit: "#b0c1f6", dark: "#3a4c9e", damp: "#5063b0", wet: "#5670c4", foam: "#cfdcff", shoal: "#5487d0", lagoon: "#3667ba", reef: "#28509f", deep: "#1d3a85", red: "#5f4c93", redLit: "#8069b2", redDark: "#42357a",
      low: "#4a66ba", mid: "#2c4295", high: "#1b2a70", sky: "#c3d0ff", bounce: "#6a66b4", sun: "#cbd6ff", star: "#fffce9", veil: "#1c2c74" },
    sunset: { sand: "#ffc9ad", lit: "#ffe9c4", dark: "#a97aa8", damp: "#dfa08f", wet: "#ffae93", foam: "#fff0dc", shoal: "#f8b9a4", lagoon: "#d99cb8", reef: "#a486c4", deep: "#7a78c0", red: "#c9604f", redLit: "#f58c62", redDark: "#8d4660",
      low: "#ffd98a", mid: "#ff9f86", high: "#a987cf", sky: "#ffdcc4", bounce: "#b98ab8", sun: "#ffb87a", star: "#fff8e6", veil: "#a884c0" },
    // One picture for them all. glow: a mark that has been followed; lamp: the light of a lamp on the sand, lampEdge: where it ends.
    glow: "#ffd978", glowNight: "#ffe9b0", lamp: "#ffdf9c", lampEdge: "#ffab72", lampRed: "#ee9a68", weed: ["#a98b5c", "#8f7850", "#b79a68"], shell: ["#fff3e4", "#ffd2c4", "#f6e3c0"],
    grass: ["#c9cf94", "#b3c089", "#dcdba6"], grassFoot: "#a3a274", bush: ["#8fae86", "#7a9c80"], stone: ["#e08d6b", "#c9745c", "#f0ab88"], drift: "#c9b49a",
    stake: "#f6e6c4", stakeBand: "#f4a08c", stakeTop: "#ffd23f" },
  // Joey's room: a wall in warm morning light with a paper calendar, photographs on a cord and pegs. print, mine, sent: the borders of a photograph, of the
  // child's own and of the one Morgan sent. days: the water of the day a photograph was taken on. stamps: one for each year. night: the year without a photograph.
  ningalooRoom: { wall: "#fbe9d6", wallLow: "#f6dcc4", patch: "#fff6e2", leaf: "#efd2b4", board: "#d8a878", boardEdge: "#c08d60", sheet: "#fffaf0", sheetLow: "#f3e6cf", line: "#e3cfae", slot: "#f1e6d2", slotEdge: "#cdb58f",
    ink: "#5a4a42", soft: "#9a8672", cord: "#c9a878", peg: "#e3b681", pegLight: "#f5d3a5", pegDark: "#b98753", spring: "#a9b3bd", tape: ["#ffe08a", "#cdeee3", "#f9c6d2", "#d5effa", "#ffd0b0"], shade: "#b58f68",
    print: "#fffdf8", mine: "#ffe08a", sent: "#8fc3e6", mark: "#ffc4b2", markEdge: "#b86f7c", ring: "#ff9a3c", note: "#ffe9a0", noteFold: "#f2cf6c",
    night: ["#2f6fb8", "#1c4f97", "#123a78"], nightStar: "#e6f5ff",
    days: { clear: { water: ["#8fd8f2", "#4aa6e2", "#2a74c6"], ray: "#ffffff", sky: "#f2faff", bounce: "#9cc6ee", sun: "#fff8ec", soft: 2.2, hard: 1.7, veil: .02 },
      pale: { water: ["#c4f0f4", "#83cfe8", "#4f9fd6"], ray: "#ffffff", sky: "#fbffff", bounce: "#b9dcf2", sun: "#fff4e0", soft: 2.35, hard: 1.8, veil: .13 },
      dim: { water: ["#5a9fd8", "#2f6fbc", "#1d4f96"], ray: "#d9f0ff", sky: "#d5e8fb", bounce: "#7ba6d8", sun: "#e6f0ff", soft: 1.95, hard: 1.25, veil: .06 },
      green: { water: ["#a5e6de", "#58bcc6", "#2f84aa"], ray: "#fbfff0", sky: "#f0fff8", bounce: "#9cd2cc", sun: "#fdffe6", soft: 2.15, hard: 1.65, veil: .09 } },
    stamps: { star: { ring: "#e08a2c", paper: "#fff3d2" }, crab: { ring: "#dd5f57", paper: "#ffe9e2" }, shell: { ring: "#8f6cc4", paper: "#f3eaff" }, leaf: { ring: "#3f9a68", paper: "#e4f7e4" }, wave: { ring: "#2f86c4", paper: "#e2f4ff" } } },
  // The lagoon behind Ningaloo's reef on the morning after the corals' night: pale, a little milky water over sand, sea grass and corals, and the deep blue
  // outside. shard: the broken face of the water behind and about a quick boat. pale, white: corals that have paled. spawn: what drifts on the surface.
  ningalooLagoon: { sand: "#fff6e0", sandLow: "#f3dfba", sea: "#5fd6e6", drop: "#2f7fd0", dropFar: "#1f62b4", bed: "#6fc0a0", bedDark: "#4f9f8b", grass: ["#7fd0a2", "#5fb392", "#a5dc9c"], trail: "#f3e6c4",
    rubble: "#d9c3b4", rock: "#d3b6b0", rockLow: "#9a86a4", corals: ["#f0a08c", "#d6cf86", "#8fb9f0", "#c9a2e6", "#f2b0c2"], tip: "#fff3e0", pale: ["#f7e9d8", "#f2eee6"], white: "#ffffff", whiteLow: "#c6d3ee",
    net: "#fffef4", milk: "#d9fbfb", spawn: "#ffc9c2", mote: "#ffdcd2", shard: ["#5cc6da", "#8fe0ea", "#d8f8fa"], foam: "#ffffff", cast: "#2f86a4", ring: "#ffffff", hold: "#fff0b8", crest: "#dff7f6",
    sky: "#f6fdff", bounce: "#9fdcdc", sun: "#fff3da", shallow: "#c9f3ee" },
  // The card a fish is photographed on for the notebook.
  card: { back: "#fff0c8", sun: "#fff0cf", sky: "#f1fff7", ground: "#9eae91" },
});
// A colour written into the text of a shader. `glsl`: as light, for a shader that ends with the step to the screen's colours.
// `glslRaw`: the numbers as they are written here, for a shader that does that step itself.
const share = (hex, i) => parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16) / 255;
const asLight = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
export const glslRaw = hex => `vec3(${[0, 1, 2].map(i => share(hex, i).toFixed(3)).join(",")})`;
export const glsl = hex => `vec3(${[0, 1, 2].map(i => asLight(share(hex, i)).toFixed(3)).join(",")})`;
