// The talks of Ningaloo: Joey, the ranger and the volunteer stand beside Jin and show whole; Dr Morgan is heard by radio; the pilot has a name and no picture.
// Joey's picture stands higher than the others', so that the name does not lie over the camera.
import { seaFaces } from "./sea-faces.mjs?v=kid69";
import { names } from "./ningaloo-words.mjs?v=kid69";

const near = { joey: { calm: "talk-joey.webp", quiet: "talk-joey-quiet.webp" }, ranger: { calm: "talk-ranger.webp" }, volunteer: { calm: "talk-turtle-volunteer.webp" } };
export const ningalooTalk = dialog => seaFaces(dialog, { near, radio: { morgan: "talk-morgan.webp" }, names });
