/** Builds the drawn map of Australia from open atlas data at build time. */
import atlas from 'world-atlas/countries-50m.json';

type Point = [number, number];

const WIDTH = 1000;
const PAD = 14;

// Albers equal-area conic with the standard parallels used for national maps.
const rad = Math.PI / 180;
const sin1 = Math.sin(-18 * rad);
const n = (sin1 + Math.sin(-36 * rad)) / 2;
const c = Math.cos(-18 * rad) ** 2 + 2 * n * sin1;
const albers = (lon: number, lat: number): Point => {
  const rho = Math.sqrt(c - 2 * n * Math.sin(lat * rad)) / n;
  const theta = n * (lon - 134) * rad;
  return [rho * Math.sin(theta), rho * Math.cos(theta)];
};

/** Decode the delta-encoded arcs of one TopoJSON ring. */
function ring(indexes: number[]): Point[] {
  const { scale, translate } = atlas.transform;
  return indexes.flatMap((index, i) => {
    let x = 0;
    let y = 0;
    const arc = atlas.arcs[index < 0 ? ~index : index]!.map(([dx, dy]): Point => {
      x += dx!;
      y += dy!;
      return [x * scale[0]! + translate[0]!, y * scale[1]! + translate[1]!];
    });
    if (index < 0) arc.reverse();
    return i ? arc.slice(1) : arc;
  });
}

/** Douglas-Peucker line simplification. */
function simplify(points: Point[], tolerance: number): Point[] {
  const [a, b] = [points[0]!, points.at(-1)!];
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let far = 0;
  let at = 0;
  points.forEach((p, i) => {
    const d = length
      ? Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / length
      : Math.hypot(p[0] - a[0], p[1] - a[1]);
    if (d > far) [far, at] = [d, i];
  });
  if (far <= tolerance) return [a, b];
  return [...simplify(points.slice(0, at + 1), tolerance).slice(0, -1), ...simplify(points.slice(at), tolerance)];
}

const area = (points: Point[]) =>
  Math.abs(points.reduce((sum, [x, y], i) => sum + x * points.at(i - 1)![1] - points.at(i - 1)![0] * y, 0)) / 2;

const country = atlas.objects.countries.geometries.find((g) => g.properties.name === 'Australia')!;
const islands = (country.arcs as number[][][])
  .map((polygon) => ring(polygon[0]!))
  .filter((points) => points[0]![1] > -45)
  .map((points) => points.map(([lon, lat]) => albers(lon, lat)));

const all = islands.flat();
const minX = Math.min(...all.map((p) => p[0]));
const minY = Math.min(...all.map((p) => p[1]));
const zoom = (WIDTH - PAD * 2) / (Math.max(...all.map((p) => p[0])) - minX);
const place = ([x, y]: Point): Point => [(x - minX) * zoom + PAD, (y - minY) * zoom + PAD];

export const project = (lon: number, lat: number) => place(albers(lon, lat));

const shapes = islands
  .map((points) => points.map(place))
  .filter((points) => area(points) > 40)
  .map((points) => simplify(points, 1.6))
  .sort((a, b) => area(b) - area(a));

const width = WIDTH;
const height = Math.ceil(Math.max(...shapes.flat().map((p) => p[1])) + PAD);

/** Closed coastlines, the mainland first. */
const coast = shapes.map((points) => {
  let [px, py] = [0, 0];
  const steps = points.slice(0, -1).map(([x, y], i) => {
    const [rx, ry] = [Math.round(x), Math.round(y)];
    const step = i ? `${rx - px} ${ry - py}` : `M${rx} ${ry}l`;
    [px, py] = [rx, ry];
    return step;
  });
  return `${steps.join(' ')}z`;
});

const inside = ([x, y]: Point, points: Point[]) =>
  points.reduce((hit, [ax, ay], i) => {
    const [bx, by] = points.at(i - 1)!;
    return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !hit : hit;
  }, false);

/** Interior marks: dots inland, growing into upright bits near an office. */
export function interior(offices: Point[], gap = 21) {
  const dots: string[] = [];
  const bits: string[] = [];
  for (let y = gap; y < height; y += gap) {
    for (let x = gap; x < width; x += gap) {
      if (!shapes.some((points) => inside([x, y], points))) continue;
      const near = Math.min(...offices.map(([ox, oy]) => Math.hypot(ox - x, oy - y)));
      const size = Math.round(Math.max(0, 1 - near / 190) * 14);
      if (size < 3) dots.push(`M${x} ${y}h0`);
      else bits.push(`M${x} ${y - size / 2}v${size}`);
    }
  }
  return { dots: dots.join(''), bits: bits.join('') };
}

export { coast, height, width };
