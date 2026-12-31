import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid72";
import { brightenEyesAndHead } from "./care-view.mjs?v=kid72";
import { GROUPER_LENGTH } from "../faceted-habitat/grouper-model.mjs?v=kid72";
import { loadReefModels } from "./reef-fish.mjs?v=kid72";
import { bottom, routeDepth } from "./reef-sea.mjs?v=kid72";
import { careKey } from "./care-rules.mjs?v=kid72";
import { paint } from "./palette.mjs?v=kid72";
import { cove } from "./homecoming-rules.mjs?v=kid72";

// Where a swimmer keeps to, well clear of the bed. The stones of the cove stand on the bed itself.
export const courseOf = (x, z) => -routeDepth(z, x);
// The cove as a thing to swim round: middle, reach either way, height.
export const coveRock = [cove.x, cove.z - .4, 1.75, 1.25, 1.93];
export const mouthOf = () => ({ x: cove.x, y: bottom(cove.x, cove.z) + .67, z: cove.z + .48 });

export async function makeCove(world) {
  const { T, scene } = world, loader = new GLTFLoader();
  const url = new URL("../../assets/nature/rock_largeA.glb", import.meta.url);
  const [asset, fish] = await Promise.all([loader.loadAsync(url.href), loadReefModels([8])]);
  const group = new T.Group(), mouth = mouthOf();
  group.position.set(cove.x, bottom(cove.x, cove.z), cove.z);
  const tone = new T.MeshLambertMaterial({ color: paint.tank.rock[1], flatShading: true });
  for (const [x, y, z, width, height, depth, turn] of [
    [-1.06, .65, .04, 1.34, 1.54, 1.54, .45],
    [1.01, .70, .08, 1.38, 1.62, 1.58, -.29],
    [0, 1.51, -.27, 2.51, .85, 1.38, .13],
    [.22, .61, -1.07, 2.51, 1.35, 1.23, .70],
  ]) {
    const model = asset.scene.clone();
    model.rotation.y = turn;
    const bounds = new T.Box3().setFromObject(model), size = bounds.getSize(new T.Vector3());
    model.position.sub(bounds.getCenter(new T.Vector3()));
    model.traverse(node => { if (node.isMesh) node.material = tone; });
    const block = new T.Group();
    block.add(model);
    block.scale.set(width / size.x, height / size.y, depth / size.z);
    block.position.set(x, y, z);
    group.add(block);
  }
  scene.add(group);
  return { mouth, fish: () => fish(8) };
}

const instances = new WeakMap();

export async function openHomecomingEncounter(world, season, sessionOnly) {
  if (season !== "summer" || sessionOnly) return;
  try { if (JSON.parse(localStorage.getItem(careKey))?.released !== true) return; }
  catch { return; }
  const den = await makeCove(world);
  const fish = den.fish();
  brightenEyesAndHead(fish);
  const clip=new world.T.Plane(new world.T.Vector3(0,0,1),-den.mouth.z-.14);
  const materials=new Set();
  fish.traverse(n=>{if(n.isMesh)for(const m of Array.isArray(n.material)?n.material:[n.material])materials.add(m);});
  world.scene.add(fish);
  const tag = document.createElement("p");
  tag.textContent = "우리가 보낸 자바리";
  tag.id = "year-reunion-fish";
  tag.hidden = true;
  tag.style.cssText = "position:absolute;margin:0;pointer-events:none;transform:translate(-50%,-100%);padding:4px 8px;border-radius:9px;background:var(--paper-glass);color:var(--text);font-weight:800;font-size:.81rem;white-space:nowrap;z-index:3";
  document.getElementById("water").parentElement.append(tag);
  fish.visible = false;
  instances.set(world, { ...den, fish, tag, clip, materials, age: 0, side:0 });
}

export function seeHomecomingEncounter(world, player, active, dt) {
  const e = instances.get(world);
  if (!e) return;
  if (!active || Math.hypot(player.x - cove.x, player.z - cove.z) > 7) {
    e.fish.visible = false;
    e.tag.hidden = true;
    e.age = 0;
    return;
  }
  if(!e.age)e.side=Math.atan2(e.mouth.z-player.z,e.mouth.x-player.x);
  e.age += dt;
  const t = e.age, fish = e.fish;
  const u = v=>{const s=Math.max(0,Math.min(1,v));return s*s*(3-2*s);};
  const circle = e.side + 2*Math.PI*u((t-2.75)/5.9);
  const orbit = {x:player.x+2.56*Math.cos(circle), y:player.y+.39, z:player.z+2.56*Math.sin(circle)};
  const lean = u((t-1.24)/1.51)*(1-u((t-8.65)/2.1));
  const x=e.mouth.x+(orbit.x-e.mouth.x)*lean;
  const z=e.mouth.z-.37+(orbit.z-e.mouth.z+.37)*lean;
  const y=Math.max(e.mouth.y+(orbit.y-e.mouth.y)*lean,bottom(x,z)+.46);
  fish.position.set(x,y,z);
  fish.rotation.y=.27+(1.55-circle-.27)*lean;
  fish.userData.setTime(t*.85);
  const body = world.project({x,y,z}), wing = world.project({x:x+1,y,z});
  const width = Math.min(innerWidth*.397,innerHeight*.35);
  fish.scale.setScalar(Math.max(1.35,Math.min(2.35,width/(Math.max(1,Math.abs(wing.x-body.x))*GROUPER_LENGTH))));
  const hiding=lean<.29;
  for(const m of e.materials)if(Boolean(m.clippingPlanes)!==hiding){
    m.clippingPlanes=hiding?[e.clip]:null;
    m.needsUpdate=true;
  }
  // The reef renderer and the close view each render only once. Here the cave itself masks most of the fish.
  fish.visible=t<11.8;
  const point=world.project({x,y:y+.74*fish.scale.x,z});
  const head=world.project({x:player.x,y:player.y+1,z:player.z});
  const cap=(v,l,r)=>Math.max(l,Math.min(r,v));
  let tx=cap(point.x,78,innerWidth-78), ty=point.y-11;
  if(Math.abs(tx-head.x)<114 && Math.abs(ty-14-head.y)<61){
    const side=body.x<head.x?-1:1;
    const shifted=cap(head.x+side*119,78,innerWidth-78);
    if(Math.abs(shifted-head.x)>100)tx=shifted;
    else ty=Math.min(ty,head.y-67);
  }
  e.tag.hidden = !fish.visible || hiding || point.depth < -1 || point.depth > 1 ||
    body.x < 18 || body.x > innerWidth-18 || ty<65 || ty>innerHeight-24;
  e.tag.style.left=tx+"px";
  e.tag.style.top=ty+"px";
}
