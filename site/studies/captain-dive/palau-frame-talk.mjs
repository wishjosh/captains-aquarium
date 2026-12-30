// The talks of Palau: Sils and the grandmother stand beside Jin and show whole; Dr Morgan is heard by radio; the ranger, the researcher and the
// fisherman have a name and no picture, and nobody else is shown in their place.
import { seaFaces } from "./sea-faces.mjs?v=kid64";
import { names } from "./palau-words.mjs?v=kid64";

const near = { sils: { calm: "talk-sils.webp", smile: "talk-sils-smile.webp" }, grandma: { calm: "talk-palau-grandma.webp" } };
export const palauTalk = dialog => seaFaces(dialog, { near, radio: { morgan: "talk-morgan.webp" }, names });
