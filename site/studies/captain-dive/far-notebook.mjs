import { filmed } from "./far-animals.mjs?v=kid52";
import { farStore, stage } from "./far-gate.mjs?v=kid52";

const slots = [["ship","배 밑"],["turtle","바다거북"],["dolphin","남방큰돌고래"]];
export const farMemo = "큰 배를 고쳐 더 먼 바다로 나갔다. 바다거북과 남방큰돌고래를 떨어져서 만났다.";
const make = (tag,text) => {
  const node = document.createElement(tag);
  if (text) node.textContent=text;
  return node;
};

function loadStyles() {
  if (document.querySelector('link[href^="far-tank.css"]')) return;
  const sheet=make("link");
  sheet.rel="stylesheet";
  sheet.href="far-tank.css?v=kid52";
  document.head.append(sheet);
}
// The page after chapter 4 in the shared notebook, once the voyage is over.
export function farNotePage(storage, trial=false) {
  const store=farStore(storage,{trial});
  if (store.read().stage!==stage.done) return null;
  loadStyles();
  const page=make("section"), photos=make("div");
  page.className="far-note";
  photos.className="far-notebook-photos";
  for (const [slot,label] of slots) {
    const photo=store.photo(slot);
    if (!photo) continue;
    const fig=make("figure"), img=make("img");
    img.src=photo;
    img.alt=label;
    fig.append(img,make("figcaption",label));
    photos.append(fig);
  }
  page.append(make("h2","더 먼 바다"),photos,make("p",farMemo));
  return page;
}

// The card under the screen: the same three topics as a fish's card, with the captain's own photograph on the last.
function animalCard(store, close) {
  const card=make("article"), head=make("div"), name=make("h3"), shut=make("button","닫기"), facts=make("div"), sides=make("div");
  card.className="far-card";
  card.hidden=true;
  head.className="far-card-heading";
  shut.type="button";
  shut.className="key quiet-key compact";
  shut.onclick=close;
  head.append(name,shut);
  facts.className="facts";
  sides.className="sides";
  const tabs=[["real","바다 이야기"],["why","담은 이유"],["game","게임 정보"]].map(([side,label])=>{
    const tab=make("button",label);
    tab.type="button";
    tab.className="key sky compact";
    tab.onclick=()=>turn(side);
    return { side, tab };
  });
  sides.append(...tabs.map(({ tab })=>tab));
  function turn(side) {
    facts.dataset.side=side;
    for (const item of tabs) item.tab.setAttribute("aria-pressed",String(item.side===side));
  }
  const line=(label,text)=>{
    const row=make("p");
    row.append(make("b",label),make("span",text));
    return row;
  };
  card.append(head,facts);
  return { card, show(kind) {
    card.hidden=!kind;
    if (!kind) return;
    const animal=filmed[kind], real=make("section"), why=make("section"), game=make("section");
    name.textContent=animal.name;
    real.className="real";
    real.append(line("크기",animal.size),line("사는 곳",animal.livesIn),line("특징",animal.trait));
    why.className="why";
    why.append(make("p",animal.why));
    game.className="game";
    game.append(line("만난 곳",animal.place),line("찍은 방법",animal.how));
    const photo=store.photo(animal.slot);
    if (photo) {
      const img=make("img");
      img.src=photo;
      img.alt="꼬마 선장이 찍은 "+animal.name;
      game.append(img);
    }
    facts.replaceChildren(sides,real,why,game);
    turn("real");
    card.scrollTop=0;
    shut.focus({ preventScroll:true });
  } };
}

export function connectFarTank() {
  const query=new URLSearchParams(location.search);
  const trial=query.get("chapter")==="5";
  const part=query.get("part");
  const store=farStore(()=>trial ? sessionStorage : localStorage,{trial,part});
  if (store.read().stage!==stage.done) return;
  loadStyles();
  const choices=document.getElementById("choices");
  const exhibit=make("button","디지털 수조");
  exhibit.type="button";
  exhibit.className = "key sky compact far-tank-button";
  choices.after(exhibit);
  exhibit.onclick=async ()=>{
    const dialog=make("dialog"), close=make("button","닫기");
    dialog.className = "far-tank-dialog";
    close.className = "key quiet-key compact";
    const screen=make("div");
    screen.className="far-digital-screen";
    let display;
    const { card, show }=animalCard(store,()=>display?.release());
    const tip=make("p","바다 생물을 눌러 보세요.");
    tip.className="far-tank-tip";
    dialog.append(make("h2","디지털 수조"),screen,card,tip,close);
    // Back leaves the card first, then the tank.
    dialog.addEventListener("cancel",event=>{
      if (card.hidden) return;
      event.preventDefault();
      display?.release();
    });
    close.onclick=()=>dialog.close();
    document.body.append(dialog);
    dialog.showModal();
    const {digitalTank}=await import("./far-exhibit.mjs?v=kid52");
    if (!dialog.open) { dialog.remove(); return; }
    display=digitalTank(screen,{ onSelect(kind) {
      dialog.classList.toggle("with-card",!!kind);
      show(kind);
    } });
    dialog.addEventListener("close",()=>{
      display.dispose();
      dialog.remove();
    },{once:true});
  };
}
