import { STINGRAY_ID } from "./reef-species.mjs?v=kid79";

export const CATSHARK_LENGTH = 1.75;
export const STINGRAY_WIDTH = 1.4;
// Full circle, including the trailing tip, with the tail rolled into the film.
export const STINGRAY_TUCKED_RADIUS = 1.01;

// Measured at the model root. The radius includes the animated tail and fins.
const bodies = [
  // Length, sea multiplier, radius, half width, lowest point, front, tail.
  [.978, 1.15, .56, .37, .34, .49, .52],
  [1.044, .94, .64, .54, .37, .54, .54],
  [1.445, 1.15, .80, .38, .30, .71, .77],
  [1.274, 1.08, .74, .44, .53, .63, .68],
  [.894, 1.15, .52, .30, .50, .45, .47],
  [.809, 1.15, .47, .24, .26, .40, .44],
  [.860, 1.15, .49, .26, .26, .43, .46],
  [1.178, 1.15, .69, .38, .44, .58, .64],
  [1.791, 1.15, 1.03, .54, .43, .85, .99],
  [1.924, 1.15, 1.18, .59, .47, .87, 1.11],
  [1.25, 1.36 * 1.15 / 1.25, .67, .54, .20, .63, .63],
  [1, CATSHARK_LENGTH, .525, .205, .10, .505, .505],
  [3.12, 1, 2.57, .70, .067, .64, 2.53],
  // Lionfish, 65 cm: fins folded as it rides in a bubble; the open fans reach .84.
  [1.343, 1, .70, .55, .35, .67, .67],
  // Greater amberjack uses its approved seasonal model length.
  [2.293, 1, 1.24, .53, .50, 1.04, 1.25],
  // Match the scale used by the autumn school.
  [1.05, 1, .57, .30, .28, .48, .57],
];

export const schoolSize = 1.15;
export const reefSizes = bodies.map(([length, scale, radius, width, below, front, tail]) =>
  Object.freeze({
    length: length * scale, scale, radius: radius * scale,
    width: width * scale, below: below * scale, front: front * scale, tail: tail * scale,
  }),
);

// Blown up, the puffer is a ball with its spines standing out, measured the same way. The hold bubble grows only
// as far as the ball needs, so the ball does not seem to have come nearer.
export const PUFFED_RADIUS = .745 * .94;
export const puffRadius = swell => reefSizes[1].radius + (PUFFED_RADIUS - reefSizes[1].radius) * swell;
export const puffBubble = (swell, fill = 0) => .64 + .095 * swell + .12 * fill;

export const bubbleBodyRadius = id => id === STINGRAY_ID ? STINGRAY_TUCKED_RADIUS : reefSizes[id]?.radius;

// Keep a margin inside the film. The centre can shift because of bob, the
// stretched hold bubble, or an off-centre slot in the larger bowl.
export function bubbleFishScale(id, requested, radius, offset = 0) {
  const envelope = bubbleBodyRadius(id);
  return envelope ? Math.min(requested, Math.max(0, radius * .96 - offset) / envelope) : requested;
}

export function holdBubbleScale(id, requested, bubble) {
  return bubbleFishScale(id, requested, Math.min(bubble.x, bubble.y, bubble.z));
}

