// What the people of Palau do beyond the poses of the village, which has their feet and their arms (yaeyama4-villager.mjs with people-stance.mjs): the
// chest goes a part of the way with the head, and they swim as the captain does, by his own clip on bones that have his names and his rest.
import { T } from "./yaeyama-view.mjs?v=kid72";

const Y = new T.Vector3(0, 1, 0), axis = new T.Vector3(), turn = new T.Quaternion(), above = new T.Quaternion();

// ---- The chest after the head ----
// `body`: the upright one that carries `bones`. The chest goes round by `angle`, to their left, with the arms and the head on it.
export function turnChest(body, bones, angle) {
  const bone = bones.spine_02;
  axis.copy(Y).applyQuaternion(body.getWorldQuaternion(turn)).applyQuaternion(bone.parent.getWorldQuaternion(above).invert());
  bone.quaternion.premultiply(turn.setFromAxisAngle(axis, angle));
}

// ---- The captain's stroke on another child ----
// `clips`: those of the captain's file. The time of a stroke is that of clipAt in palau-swim-rules.mjs.
export function strokes(bones, clips) {
  const clip = clips.find(c => c.name === "Swim_Fwd_Short"), q = new T.Quaternion(), rest = [];
  const tracks = clip.tracks.flatMap(track => {
    const [name, key] = track.name.split(".");
    // Only the hips change their place; every other bone keeps the length of whoever it belongs to.
    if (!bones[name] || key === "scale" || key === "position" && name !== "pelvis") return [];
    rest.push([bones[name][key], bones[name][key].clone()]);
    return [{ to: bones[name][key], at: track.createInterpolant() }];
  });
  return {
    draw(time, look = 0) {
      for (const { to, at } of tracks) to.fromArray(at.evaluate(time));
      // The head goes round over the water, however the neck lies.
      for (const [name, share] of [["neck_01", .4], ["Head", .6]]) {
        const bone = bones[name];
        bone.parent.updateWorldMatrix(true, false);
        bone.quaternion.premultiply(q.setFromAxisAngle(axis.copy(Y).applyQuaternion(bone.parent.getWorldQuaternion(q).invert()), look * share));
      }
    },
    drop() { for (const [to, was] of rest) to.copy(was); },
  };
}
