/**
 * Build-time only. Turns the world atlas into a short string holding the coast
 * of Australia, so the browser never downloads the atlas.
 */
import atlas from 'world-atlas/countries-50m.json';
import { offices } from '@/data/site';

type Point = [number, number];

const AUSTRALIA = '036';
const DIGITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const rad = Math.PI / 180;

/** Albers equal-area conic, standard parallels 18°S and 36°S. */
function project([lon, lat]: Point): Point {
  const s1 = Math.sin(-18 * rad);
  const n = (s1 + Math.sin(-36 * rad)) / 2;
  const c = Math.cos(-18 * rad) ** 2 + 2 * n * s1;
  const rho = (phi: number) => Math.sqrt(c - 2 * n * Math.sin(phi * rad)) / n;
  const theta = n * (lon - 134) * rad;
  return [rho(lat) * Math.sin(theta), rho(-28) - rho(lat) * Math.cos(theta)];
}

function decodeArcs(): Point[][] {
  const { scale, translate } = atlas.transform as { scale: number[]; translate: number[] };
  return (atlas.arcs as number[][][]).map((arc) => {
    let x = 0;
    let y = 0;
    return arc.map(([dx, dy]) => {
      x += dx;
      y += dy;
      return [x * scale[0] + translate[0], y * scale[1] + translate[1]] as Point;
    });
  });
}

function area(ring: Point[]): number {
  return Math.abs(
    ring.reduce((sum, [x, y], i) => {
      const [nx, ny] = ring[(i + 1) % ring.length];
      return sum + x * ny - nx * y;
    }, 0) / 2,
  );
}

/** Douglas-Peucker. */
function simplify(points: Point[], tolerance: number): Point[] {
  const [a, b] = [points[0], points[points.length - 1]];
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let far = 0;
  let index = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i];
    const d = length
      ? Math.abs((b[0] - a[0]) * (a[1] - y) - (a[0] - x) * (b[1] - a[1])) / length
      : Math.hypot(x - a[0], y - a[1]);
    if (d > far) [far, index] = [d, i];
  }
  if (far <= tolerance) return [a, b];
  return [
    ...simplify(points.slice(0, index + 1), tolerance).slice(0, -1),
    ...simplify(points.slice(index), tolerance),
  ];
}

const country = atlas.objects.countries.geometries.find(({ id }) => id === AUSTRALIA)!;
const arcs = decodeArcs();
const rings = (country.arcs as number[][][])
  .map(([outer]) =>
    outer
      .flatMap((i) => (i < 0 ? arcs[~i].toReversed() : arcs[i]).slice(1))
      .map(project),
  )
  .filter((ring) => area(ring) > 0.0001)
  .map((ring) => simplify([...ring, ring[0]], 0.0028).slice(0, -1))
  .filter((ring) => ring.length > 3);

const xs = rings.flat().map(([x]) => x);
const ys = rings.flat().map(([, y]) => y);
const middle = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
const half = (Math.max(...xs) - Math.min(...xs)) / 2;

/** Two base-64 digits a coordinate, covering -1 to 1. */
function encode(points: Point[]): string {
  return points
    .flatMap(([x, y]) => [(x - middle[0]) / half, (y - middle[1]) / half])
    .map((v) => {
      const q = Math.round((v * 0.5 + 0.5) * 4095);
      return DIGITS[q >> 6] + DIGITS[q & 63];
    })
    .join('');
}

/** Coast outlines separated by dots, the last group being the offices. */
export const coast = [
  ...rings.map(encode),
  encode(offices.map(({ lon, lat }) => project([lon, lat]))),
].join('.');
