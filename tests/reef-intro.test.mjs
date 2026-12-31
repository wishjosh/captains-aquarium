import test from "node:test";
import assert from "node:assert/strict";
import { fitIntro } from "../site/studies/captain-dive/reef-motion.mjs";
import { opening } from "../site/studies/captain-dive/reef-lines.mjs";

// Projected extents of a rocking boat, its passengers, bowl and buoy,
// measured on the unshifted home shot, in viewport heights from centre.
function checkDeck(w, h, area, model = "kid", box = [-.214, -.099, .217, .148]) {
  const { zoom, dx, dy } = fitIntro(w, h, area, model);
  assert(zoom > 0);
  const x = u => w / 2 + dx + h * zoom * u;
  const y = v => h / 2 + dy + h * zoom * v;
  const [left, top, right, bottom] = box;
  assert(x(left) > area.left && x(right) < area.right);
  assert(y(top) > area.top && y(bottom) < area.bottom);
  if (model === "kid") {
    const hullCentre = (y(-.0982) + y(.0944)) / 2;
    assert(Math.abs(hullCentre - (area.top + area.bottom) / 2) < 1);
  }
}

test("첫 화면에서 배의 가운데가 설명과 단추 사이에 오고 부표와 어항까지 들어간다", () => {
  for (const [w,h,top,bottom] of [
    [390,844,284,715], [412,915,284,786], [375,667,235,538], [360,640,235,511],
    [320,568,218,444], [390,844,163,715], [360,640,134,511],
  ]) checkDeck(w, h, { left: 0, right: w, top, bottom });
  for (let w = 320; w <= 768; w += 16) {
    for (let h = Math.max(w, 568); h <= 1366; h += 18) {
      checkDeck(w, h, { left: 0, right: w, top: .48 * h, bottom: h - 175 });
    }
  }
});

test("가로판은 상자 오른쪽을 쓰고 비교용 선장도 화면 안에 둔다", () => {
  const side = { left: 374, right: 828, top: 0, bottom: 390, side: true };
  const portrait = { left: 0, right: 360, top: 235, bottom: 511 };
  for (const [w,h,area] of [[844,390,side], [360,640,portrait]]) {
    checkDeck(w,h,area);
    checkDeck(w,h,area,"stick",[-.208,-.11,.399,.244]);
    checkDeck(w,h,area,"captain",[-.236,-.318,.780,.309]);
  }
});

test("제주 전경과 진의 궁금증으로 시작하고 부이는 소개와 인사에서만 보인다", () => {
  const shots = opening.lines.filter(row => row[4]);
  assert.deepEqual(shots.map(([side, , , , shot]) => [side, shot]), [
    ["right", "shore"], ["left", "wish"], ["right", "buoy"], ["left", "buoy"],
  ]);
  assert.match(opening.lines[0][2], /제주도.*진이/);
  assert.match(opening.lines[1][2], /바위 밑.*뭐가 있을까/);
  assert.match(shots[2][2], /부이.*배를 몰아/);
  assert.match(shots[3][2], /반가워, 부이/);
  assert.ok(opening.lines.some(([side, , text]) => side === "left" && text.includes("빈칸은 제가 채워도 돼요?")));
  assert.match(opening.lines.at(-2)[2], /앞바다에 사는 물고기들을 모두 만나/);
});

test("수집 알림은 데려오는 이유를 함께 말하고, 지키는 물고기는 자바리부터 표시한다", async () => {
  const { reefSpecies, caughtText } = await import("../site/studies/captain-dive/reef-species.mjs?v=kid73");
  const byName = name => reefSpecies.find(s => s.name === name);
  assert.equal(caughtText(byName("자리돔")), "자리돔을 수집했어요! 제주 바다를 알리러 함께 가요.");
  assert.equal(caughtText(byName("자바리")), "자바리를 수집했어요! 귀한 물고기라 한 마리만 데려가 사람들에게 보여 줘요.");
  assert.deepEqual(reefSpecies.filter(s => s.reason === "protect").map(s => s.name), ["자바리", "노랑가오리"]);
});

test("데려온 종마다 노트에 데려온 이유 한 줄이 있고, 지키는 물고기는 지키는 이유를 말한다", async () => {
  const { readFile } = await import("node:fs/promises");
  const { reefSpecies } = await import("../site/studies/captain-dive/reef-species.mjs?v=kid73");
  const { tankCollection } = await import("../site/studies/captain-dive/tank-rules.mjs?v=kid73");
  const cards = tankCollection(null);
  for (const [i, s] of reefSpecies.entries()) {
    assert.match(s.why, s.reason === "protect" ? /지켜 주고 싶어요\.$/ : /(알리고|보여 주고) 싶어요\.$/);
    assert.equal(cards[i].why, s.why);
  }
  assert.equal(new Set(reefSpecies.map(s => s.why)).size, reefSpecies.length);
  const page = await readFile(new URL("../site/studies/captain-dive/tank.mjs", import.meta.url), "utf8");
  assert.match(page, /\$\("facts"\)\.hidden = !card\.count/);
  // Text about the real animal never explains the controls.
  for (const s of reefSpecies) assert.doesNotMatch(s.livesIn + s.trait, /수조|눌러|누르|손을|부채꼴|길목/);
});

test("노트의 빈칸에는 종마다 할아버지 메모가 있고, 대화와 메모는 물고기 수를 말하지 않는다", async () => {
  const { reefSpecies } = await import("../site/studies/captain-dive/reef-species.mjs?v=kid73");
  const { giftCall } = await import("../site/studies/captain-dive/reef-lines.mjs?v=kid73");
  const { tankCollection } = await import("../site/studies/captain-dive/tank-rules.mjs?v=kid73");
  const cards = tankCollection(null);
  for (const [i, s] of reefSpecies.entries()) {
    assert.match(s.memo, /다\.$/);
    assert.ok(!s.memo.includes(s.name));
    assert.equal(cards[i].memo, s.memo);
  }
  for (const [, , line] of [...opening.lines, ...giftCall.lines]) assert.doesNotMatch(line, /도감|(다섯|일곱|열) (가지|종|마리)/);
});

test("자바리는 한 번 데려온 뒤로 사진만 찍고, 사진 수는 기록과 수조 카드에 남는다", async () => {
  const { reefSpecies, photoOnly, photoText, countText } = await import("../site/studies/captain-dive/reef-species.mjs?v=kid73");
  const { initialRecord } = await import("../site/studies/captain-dive/reef-motion.mjs?v=kid73");
  const { tankCollection } = await import("../site/studies/captain-dive/tank-rules.mjs?v=kid73");
  const jabari = reefSpecies.findIndex(s => s.name === "자바리");
  const damsel = reefSpecies.findIndex(s => s.name === "자리돔");
  const fresh = initialRecord(null);
  assert.ok(!photoOnly(fresh, jabari));
  assert.ok(!("photos" in fresh));
  const counts = Array(reefSpecies.length).fill(0);
  counts[jabari] = 1; counts[damsel] = 4;
  const brought = initialRecord({ counts });
  assert.ok(photoOnly(brought, jabari));
  assert.ok(!photoOnly(brought, damsel));
  assert.equal(photoText(reefSpecies[jabari]), "자바리를 사진에 담았어요! 수족관에 이미 있으니 바다에 그대로 둬요.");
  const photos = Array(reefSpecies.length).fill(0);
  photos[jabari] = 2;
  const saved = initialRecord(JSON.parse(JSON.stringify({ counts, photos })));
  assert.equal(saved.photos[jabari], 2);
  assert.deepEqual(saved.counts, counts);
  assert.ok(!("photos" in initialRecord({ counts, photos: "x" })));
  const cards = tankCollection({ counts, photos });
  assert.equal(countText(cards[jabari]), "1번 수집 · 사진 2장");
  assert.equal(countText(cards[damsel]), "4번 수집");
  assert.equal(cards[jabari].visible, 1);
});

test("겨루기 단추에는 물방울 장치와 사진기 두 그림이 있고 시작할 때 고른다", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../site/studies/captain-dive/reef.html", import.meta.url), "utf8");
  const code = await readFile(new URL("../site/studies/captain-dive/reef-collect.mjs", import.meta.url), "utf8");
  assert.match(html, /<g id="icon-cam"/);
  assert.match(html, /<use id="wand-icon" href="#icon-a"\/>/);
  assert.match(code, /wandFace\(photoOnly\(sea\.record, fish\.s\)\)/);
});
