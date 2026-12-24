/**
 * Start data for every formation: four numbers per bit, whose meaning belongs to
 * the matching function in `shaders.ts`. Generators, so the worker can build them
 * in short slices.
 */
import type { SceneName } from './types';

export interface Setup {
  /** Number of bits. */
  count: number;
  /** Viewport width divided by height. */
  aspect: number;
  coast: number[][];
}

type Put = (a: number, b: number, c: number, d: number) => void;
type Fill = (put: Put, setup: Setup) => Generator<void>;

const TAU = Math.PI * 2;
const GOLDEN = 0.618034;

/** Repeatable noise in 0..1. */
const noise = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};

function* ring(put: Put, { count, aspect }: Setup): Generator<void> {
  // Lines wound around the broken ring.
  const lines = count > 5000 ? 54 : 34;
  const body = Math.round(count * 0.56);
  for (let i = 0; i < body; i++) {
    const line = i % lines;
    const s = (Math.floor(i / lines) + ((line * GOLDEN) % 1)) / Math.ceil(body / lines);
    put(s, (line / lines) * TAU, line % 3 === 2 ? 0.62 : 1, 0);
    if (i % 64 === 0) yield;
  }
  // Loops that spill from one pole to the other.
  const stray = Math.round(count * 0.2);
  const loops = count > 5000 ? 45 : 24;
  for (let i = 0; i < stray; i++) {
    const loop = i % loops;
    const u = (Math.floor(i / loops) + noise(loop)) / Math.ceil(stray / loops);
    put(u, loop * GOLDEN * TAU, 0.16 + 0.95 * ((loop + 0.5) / loops) ** 1.3, 1);
    if (i % 64 === 0) yield;
  }
  // Loose filings across the whole view.
  yield* lattice(put, count - body - stray, aspect, 2);
}

/** Staggered grid over the viewport. */
function* lattice(put: Put, count: number, aspect: number, kind: number): Generator<void> {
  const rows = Math.max(1, Math.round(Math.sqrt(count / aspect)));
  const cols = Math.ceil(count / rows);
  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / cols);
    const x = ((i % cols) + 0.25 + (row % 2) * 0.5) / cols;
    put(x * 2 - 1, ((row + 0.5) / rows) * 2 - 1, noise(i), kind);
    if (i % 64 === 0) yield;
  }
}

function* streams(put: Put, { count }: Setup): Generator<void> {
  const lanes = count > 5000 ? 66 : 42;
  const gates = Math.round(count * 0.07);
  for (let i = 0; i < gates; i++) {
    const row = Math.floor(i / 3);
    put(i % 3, ((row + 0.5) / Math.ceil(gates / 3)) * 2 - 1, 0, 1);
  }
  const flow = count - gates;
  const slots = Math.ceil((flow / lanes) * 1.35);
  let left = flow;
  for (let i = 0; left > 0; i++) {
    const lane = i % lanes;
    const slot = Math.floor(i / lanes);
    // Bits travel in packets of eight with the odd packet missing.
    if (slot < slots && noise(lane * 31 + Math.floor(slot / 8)) < 0.26) continue;
    put((slot % slots) / slots, ((lane + 0.5) / lanes) * 2 - 1, 0.5 + noise(lane + 5), 0);
    left--;
    if (i % 64 === 0) yield;
  }
}

const LAYERS = 5;
function* stack(put: Put, { count }: Setup): Generator<void> {
  const columns = Math.round(count * 0.04);
  for (let i = 0; i < columns; i++) {
    put(i % 7, (i / columns + noise(i % 28)) % 1, Math.floor(i / 7) % (LAYERS - 1), 2);
  }
  yield;
  const edge = Math.round(count * 0.24);
  for (let i = 0; i < edge; i++) {
    const layer = i % LAYERS;
    const t = (Math.floor(i / LAYERS) / Math.ceil(edge / LAYERS)) * 4;
    const along = (t % 1) * 2 - 1;
    const side = Math.floor(t);
    // Two visible faces, two rows of upright bits each.
    const lift = side % 2;
    if (side < 2) put(along, layer + lift * 0.5, 1, 1);
    else put(1, layer + lift * 0.5, along, 1);
    if (i % 64 === 0) yield;
  }
  let left = count - columns - edge;
  // Slightly more cells than bits, because the lanes between blocks stay empty.
  const size = Math.ceil(Math.sqrt((left / LAYERS) * 1.32));
  for (let i = 0; left > 0; i++) {
    const layer = i % LAYERS;
    const cell = Math.floor(i / LAYERS);
    const x = cell % size;
    const z = Math.floor(cell / size) % size;
    const wrapped = cell >= size * size;
    if (!wrapped && (x % 8 === 7 || z % 8 === 7)) continue;
    put(((x + 0.5) / size) * 2 - 1, layer, ((z + 0.5) / size) * 2 - 1, wrapped ? 3 : 0);
    left--;
    if (i % 64 === 0) yield;
  }
}

function* terrain(put: Put, { count, aspect }: Setup): Generator<void> {
  const rows = Math.round(Math.sqrt(count / (aspect > 1 ? 2.6 : 1.1)));
  const cols = Math.ceil(count / rows);
  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / cols);
    put((((i % cols) + 0.5) / cols) * 2 - 1, row / rows, noise(i), 0);
    if (i % 64 === 0) yield;
  }
}

function* australia(put: Put, { count, coast }: Setup): Generator<void> {
  const outlines = coast.slice(0, -1);
  let left = count;

  // Flights between offices, then rings that spread from each office.
  const flights = Math.round(count * 0.06);
  // Long routes get more bits than short ones.
  const routes = [0, 1, 0, 2, 1, 4, 0, 1, 3, 4];
  for (let i = 0; i < flights; i++) {
    put(routes[i % 10], i / flights, noise(i) - 0.5, 3);
  }
  const pulses = Math.round(count * 0.04);
  for (let i = 0; i < pulses; i++) {
    const wave = Math.floor(i / 4) % 3;
    put(i % 4, (Math.floor(i / 12) / Math.ceil(pulses / 12)) * TAU, wave / 3, 2);
  }
  left -= flights + pulses;
  yield;

  // The coast, twice: a bright edge and a dimmer one below it.
  const lengths = outlines.map((line) => {
    let sum = 0;
    for (let i = 0; i < line.length; i += 2) sum += step(line, i)[2];
    return sum;
  });
  const total = lengths.reduce((a, b) => a + b, 0);
  const shore = Math.round(count * 0.24);
  const spacing = (total * 1.6) / shore;
  for (const line of outlines) {
    let rest = 0;
    let n = 0;
    for (let i = 0; i < line.length; i += 2) {
      const [dx, dy, length] = step(line, i);
      for (; rest < length; rest += spacing, n++) {
        const k = rest / length;
        const angle = Math.atan2(dy, dx);
        for (const depth of n % 5 < 3 ? [0, 1] : [0]) {
          if (left-- > 0) put(line[i] + dx * k, line[i + 1] + dy * k, angle, 10 + depth);
        }
      }
      rest -= length;
      yield;
    }
  }

  // One staggered grid for land and sea, spaced to use up what is left.
  const [w, h] = [1.75, 1.25];
  const pitch = Math.sqrt((4 * w * h) / Math.max(left, 1)) * 1.01;
  for (let row = 0; row * pitch < 2 * h; row++) {
    const y = row * pitch - h;
    for (let x = -w + (row % 2) * pitch * 0.5; x < w; x += pitch) {
      const land = outlines.some((line) => contains(line, x, y));
      if (left-- > 0) put(x, y, noise(row + x), land ? 0 : 4);
    }
    yield;
  }
  while (left-- > 0) put(9, 9, 0, 4);
}

function step(line: number[], i: number): [number, number, number] {
  const next = (i + 2) % line.length;
  const dx = line[next] - line[i];
  const dy = line[next + 1] - line[i + 1];
  return [dx, dy, Math.hypot(dx, dy)];
}

function contains(line: number[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = line.length - 2; i < line.length; j = i, i += 2) {
    const above = line[i + 1] > y;
    if (
      above !== line[j + 1] > y &&
      x < ((line[j] - line[i]) * (y - line[i + 1])) / (line[j + 1] - line[i + 1]) + line[i]
    ) {
      inside = !inside;
    }
  }
  return inside;
}

/** Order matters: the index is the formation number used by the shader. */
export const scenes: SceneName[] = ['ring', 'streams', 'stack', 'terrain', 'australia'];
const fills: Fill[] = [ring, streams, stack, terrain, australia];

/**
 * Fills `out` with one formation. Neighbouring bits are spread far apart in the
 * buffer, so drawing only its first part thins the picture evenly.
 */
export function* build(scene: number, setup: Setup, out: Float32Array): Generator<void> {
  const { count } = setup;
  let stride = Math.round(count * GOLDEN);
  while (gcd(stride, count) !== 1) stride++;
  let slot = 0;
  yield* fills[scene]((a, b, c, d) => {
    const at = slot * 4;
    out[at] = a;
    out[at + 1] = b;
    out[at + 2] = c;
    out[at + 3] = d;
    slot = (slot + stride) % count;
  }, setup);
}

function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : a;
}

const DIGITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/** Reads the string written by `coast.ts`: outlines, then the offices. */
export function decodeCoast(text: string): number[][] {
  return text.split('.').map((group) => {
    const values: number[] = [];
    for (let i = 0; i < group.length; i += 2) {
      const q = DIGITS.indexOf(group[i]) * 64 + DIGITS.indexOf(group[i + 1]);
      values.push((q / 4095) * 2 - 1);
    }
    return values;
  });
}
