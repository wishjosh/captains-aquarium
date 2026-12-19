export const CATSHARK_LENGTH = 1.75;

// Measured at the model root. The radius includes the animated tail and fins.
const bodies = [
  // Length, sea multiplier, radius, half width, lowest point, front, tail.
  [.978, 1.15, .56, .37, .34, .49, .52],
  [1.044, .94, .64, .54, .37, .54, .54],
  [1.445, 1.15, .80, .38, .30, .71, .77],
  [1.274, 1.08, .74, .44, .53, .63, .68],
  [.894, 1.15, .52, .30, .50, .45, .47],
  [.643, 1.15, .38, .23, .27, .33, .34],
  [.651, 1.15, .38, .25, .28, .34, .35],
  [1.178, 1.15, .69, .38, .44, .58, .64],
  [1.791, 1.15, 1.03, .54, .43, .85, .99],
  [1.924, 1.15, 1.18, .59, .47, .87, 1.11],
  [1.25, 1.36 * 1.15 / 1.25, .67, .54, .20, .63, .63],
  [1, CATSHARK_LENGTH, .525, .205, .10, .505, .505],
];

export const schoolSize = 1.15;
export const reefSizes = bodies.map(([length, scale, radius, width, below, front, tail]) =>
  Object.freeze({
    length: length * scale, scale, radius: radius * scale,
    width: width * scale, below: below * scale, front: front * scale, tail: tail * scale,
  }),
);

// Keep a margin inside the film. The centre can shift because of bob, the
// stretched hold bubble, or an off-centre slot in the larger bowl.
export function bubbleFishScale(id, requested, radius, offset = 0) {
  const body = reefSizes[id];
  return body ? Math.min(requested, Math.max(0, radius * .96 - offset) / body.radius) : requested;
}

export function holdBubbleScale(id, requested, bubble) {
  return bubbleFishScale(id, requested, Math.min(bubble.x, bubble.y, bubble.z));
}

