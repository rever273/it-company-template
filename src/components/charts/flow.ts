/**
 * Bits travelling along a path are dashes of its stroke. One pattern repeats
 * every PERIOD units and moves by exactly that much per loop.
 */
export const PERIOD = 180;
/** Loop time in seconds. */
export const LOOP = 4.5;

/** Stroke offset that continues the pattern `travelled` units after its start. */
export const offsetAt = (travelled: number) => Math.round((travelled % PERIOD) * 10) / 10;

/** Negative delay that lines a gate's pulse up with the first bit reaching it. */
export const pulseAt = (travelled: number) =>
  `${(((travelled % PERIOD) / PERIOD) * LOOP - LOOP).toFixed(2)}s`;
