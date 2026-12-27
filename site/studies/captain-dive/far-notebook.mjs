import { farStore, stage } from "./far-gate.mjs?v=kid51";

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
  sheet.href="far-tank.css?v=kid51";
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
    dialog.append(make("h2","디지털 수조"),screen,close);
    close.onclick=()=>dialog.close();
    document.body.append(dialog);
    dialog.showModal();
    const {digitalTank}=await import("./far-exhibit.mjs?v=kid51");
    if (!dialog.open) { dialog.remove(); return; }
    const display=digitalTank(screen);
    dialog.addEventListener("close",()=>{
      display.dispose();
      dialog.remove();
    },{once:true});
  };
}
