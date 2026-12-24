/** Path data for the two marks the site is drawn with: an upright dash (1) and a ring (0). */

const n = (value: number) => Math.round(value * 10) / 10;

export const dash = (x: number, y: number, height = 11) => `M${n(x)} ${n(y - height / 2)}v${n(height)}`;

export const ring = (x: number, y: number, r = 4) =>
  `M${n(x - r)} ${n(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

/** Dash along a direction, for marks that follow a curve. */
export const spoke = (cx: number, cy: number, angle: number, from: number, to: number) => {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return `M${n(cx + cos * from)} ${n(cy + sin * from)}L${n(cx + cos * to)} ${n(cy + sin * to)}`;
};

export const range = (length: number) => Array.from({ length }, (_, index) => index);

/** Repeatable pseudo-random number between 0 and 1, so every build draws the same marks. */
export const noise = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 11.7) * 43758.5453;
  return value - Math.floor(value);
};
