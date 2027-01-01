// A camera press, a comparison and a notebook review can be checked independently.
// Keep published names as keys even where the shorter row label has changed.
export function addPhotoSteps({ defs, play }) {
  const before = name => defs.find(item => item.name === name);
  const after = (row, name, options) => {
    play("3", name, row.address, options);
    const added = defs.pop();
    defs.splice(defs.indexOf(row) + 1, 0, added);
    return added;
  };
  const shot = id => ({ sessionStorage }) => sessionStorage.has("captain-check-shot-" + id);
  const holes = before("바위틈 사진 찍기");
  const last = before("바위틈 사진 찍기 · 마지막 바위틈 찍기");
  holes.title = "첫 번째 바위틈 찍기";
  holes.done = shot("crevice-1");
  after(holes, "두 번째 바위틈 찍기", {
    seed: { memo: 1, secondCrevice: true }, verify: holes.verify, done: shot("crevice-2"),
  });
  last.title = "마지막 바위틈 찍기";
  for (const [subject, id] of [
    ["하얀 바위", "white"], ["감태숲", "forest"], ["바위틈", "abalone"],
    ["어린 물고기", "young"], ["산호", "coral"], ["자바리", "grouper"],
  ]) {
    const camera = id === "abalone" ? last : before(subject + " 사진 찍기");
    // The original completion test checks the record saved after a correct answer.
    const answered = camera.done;
    camera.done = shot(id);
    if (id === "forest") {
      const comparison = before("감태숲 사진 찍기 · 옛 그림과 비교하기");
      comparison.title = "감태숲 옛 그림과 비교하기";
      comparison.feedback = "#compare-writing";
      before("감태숲 사진 찍기 · 노트 확인하기").title = "감태숲 노트 확인하기";
      continue;
    }
    const seed = id === "white" ? { note: 1 } : { memo: camera.seed.memo };
    const enter = id === "white" ? { enter: "#start" } : {};
    // Coral is the discovery outside the old notebook. It has no comparison question.
    const row = id === "coral" ? camera : after(camera, subject + " 옛 그림과 비교하기", {
      ...enter, seed: { ...seed, photoCheck: { id, mode: "compare" } },
      verify: { selector: "#compare-prompt:not([hidden])" }, feedback: "#compare-writing", done: answered,
    });
    after(row, subject + " 노트 확인하기", {
      ...enter, seed: { ...seed, photoCheck: { id, mode: "note" } },
      verify: { selector: '#compare-dialog[data-mode="note"][open]' },
      done: ({ sessionStorage }) => sessionStorage.has("captain-check-" + id + "-note-closed"),
    });
  }
}
