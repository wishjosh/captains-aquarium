import { deltaAngle } from "./reef-motion.mjs?v=kid41";

export const shipHints = {
  net: "흔들리는 매듭부터 비춰 봐요.",
  barnacles: "빛으로 쓸듯이 비춰 봐요.",
  anchor: "줄을 따라가 봐요.",
};
export const nextKnot = work => work.knots.findLastIndex(v => v < 1);
export const angleTo = (from, to) => Math.atan2(to.x - from.x, from.z - to.z);
export const withinFan = (p, target, width = .44) => Math.abs(deltaAngle(p.heading, angleTo(p, target))) < width;

export function shipTask(p, targets, work) {
  const distance = item => Math.hypot(item.point.x - p.x, item.point.z - p.z);
  const available = targets.filter(item => !item.done && distance(item) <= 6.3);
  const nearest = available.reduce((near, item) => !near || distance(item) < distance(near) ? item : near, null);
  const angle = item => Math.abs(deltaAngle(p.heading, angleTo(p, item.point)));
  const lit = available.filter(item => item.visible !== false && distance(item) <= 4.2 && angle(item) <= .37);
  const next = nextKnot(work);
  const active = lit.find(item => item.kind === "net" && item.index === next)
    ?? lit.sort((a, b) => angle(a) - angle(b))[0] ?? null;
  if (!active) return { nearest, active, wrong: false };
  const { kind, index, point } = active;
  const wrong = kind === "net" && index !== nextKnot(work);
  const around = kind !== "anchor" || p.x >= point.x + .82;
  return { nearest, active: around ? active : null, wrong };
}
export function stepShip(work, task, dt, sweep) {
  const item = task.active;
  if (!item || task.wrong) return false;
  const { kind, index } = item;
  if (kind === "net") {
    if (index !== nextKnot(work)) return false;
    work.knots[index] = Math.min(1, work.knots[index] + dt / 1.35);
    return work.knots[index] === 1;
  }
  if (kind === "anchor") {
    work.anchor = Math.min(1, work.anchor + dt / 2.4);
    return work.anchor === 1;
  }
  if (sweep < 0) return false;
  const patch = work.barnacles[index];
  if (patch[sweep] === 1) return false;
  patch[sweep] = Math.min(1, patch[sweep] + dt / .59);
  return patch.every(v => v === 1);
}
