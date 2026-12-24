/** Three or four clean axis ticks from zero up to at least `max`. */
export function niceTicks(max: number): number[] {
  const power = 10 ** Math.floor(Math.log10(max / 3));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s * 3 >= max) ?? max;
  const count = Math.ceil(max / step);
  return Array.from({ length: count + 1 }, (_, i) => Math.round(i * step * 1000) / 1000);
}
