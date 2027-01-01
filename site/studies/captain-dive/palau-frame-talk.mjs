// The talks of Palau: Sils and the grandmother stand beside Jin and show whole; Dr Morgan is heard by radio, and so are the ranger, the researcher and
// the fisherman, who have a name and no picture, as the pilot of Ningaloo.
import { seaFaces } from "./sea-faces.mjs?v=kid75";
import { names } from "./palau-words.mjs?v=kid75";

const near = { sils: { calm: "talk-sils.webp", smile: "talk-sils-smile.webp" }, grandma: { calm: "talk-palau-grandma.webp" } };
export const palauTalk = dialog => seaFaces(dialog, { near, radio: { morgan: "talk-morgan.webp" }, names });
