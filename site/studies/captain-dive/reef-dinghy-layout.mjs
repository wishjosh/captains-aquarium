// Hull-local dimensions and fitted contact points before BOAT.scale.
export const DINGHY_LAYOUT = Object.freeze({
  length: 3.66, beam: 2.14, deck: 0.08,
  tow: Object.freeze([-1.754, 0.644, 0.50]),
  mooring: Object.freeze([-1.47, 0.623, -0.865]),
});

export const hullStations = [
  [-1.78, 0.745, 0.055], [-1.47, 0.905, 0.023], [-0.96, 1.035, 0.004],
  [-0.30, 1.07, 0], [0.34, 1.055, 0.009], [0.87, 0.955, 0.040],
  [1.29, 0.775, 0.096], [1.58, 0.523, 0.163],
  [1.73, 0.30, 0.217], [1.785, 0.105, 0.248],
];

export const railHeight = 0.589;

export function nearGunwale(x) {
  const i = hullStations.findIndex((station, i) => i > 0 && x <= station[0]);
  const [a, b] = i < 0 ? hullStations.slice(-2) : [hullStations[i - 1], hullStations[i]];
  const u = Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0])));
  return {
    y: railHeight + a[2] + (b[2] - a[2]) * u,
    z: -0.96 * (a[1] + (b[1] - a[1]) * u),
  };
}
