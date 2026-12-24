/** Starts entrances on first view, runs loops while visible, wires the readouts. */
let page: AbortController | undefined;

const calm = () =>
  matchMedia('(prefers-reduced-motion: reduce)').matches ||
  document.documentElement.dataset.motion === 'off';

function entrances(signal: AbortSignal) {
  if (calm()) return;
  const play = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        const el = target as HTMLElement;
        play.unobserve(el);
        el.dataset.play = 'run';
        // Once finished, drop the hook so resuming motion does not replay it.
        void Promise.allSettled(
          el.getAnimations({ subtree: true }).map((animation) => animation.finished),
        ).then(() => delete el.dataset.play);
      }
    },
    { rootMargin: '0px 0px -18% 0px' },
  );
  // Figures are armed half a screen ahead, which keeps page load cheap.
  const arm = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        arm.unobserve(target);
        (target as HTMLElement).dataset.play = 'wait';
        play.observe(target);
      }
    },
    { rootMargin: '0px 0px 50% 0px' },
  );
  for (const el of document.querySelectorAll('[data-draw]')) arm.observe(el);
  signal.addEventListener('abort', () => {
    arm.disconnect();
    play.disconnect();
  });
}

function loops(signal: AbortSignal) {
  const io = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) target.toggleAttribute('data-live', isIntersecting);
  });
  for (const el of document.querySelectorAll('[data-loop]')) io.observe(el);
  signal.addEventListener('abort', () => io.disconnect());
}

interface Point {
  x: number;
  y?: number;
  value: string;
  name: string;
}

function readout(box: HTMLElement, signal: AbortSignal) {
  const input = box.querySelector('input');
  const value = box.querySelector('.readout strong');
  const name = box.querySelector('.readout span');
  const points: Point[] = JSON.parse(box.dataset.scrub ?? '[]');
  if (!input || !value || !name || !points.length) return;
  input.hidden = false;

  const show = (index: number) => {
    const point = points[index];
    if (!point) return;
    input.value = String(index);
    input.setAttribute('aria-valuetext', `${point.name}: ${point.value}`);
    value.textContent = point.value;
    name.textContent = point.name;
    box.style.setProperty('--x', String(point.x));
    if (point.y !== undefined) box.style.setProperty('--y', String(point.y));
    box.dataset.active = '';
  };
  const hide = () => delete box.dataset.active;
  const track = (event: PointerEvent) => {
    const { left, width } = box.getBoundingClientRect();
    const at = ((event.clientX - left) / width) * 100;
    let near = 0;
    points.forEach((p, i) => {
      if (Math.abs(p.x - at) < Math.abs(points[near]!.x - at)) near = i;
    });
    show(near);
  };

  input.addEventListener('pointermove', track, { signal });
  input.addEventListener('pointerdown', track, { signal });
  input.addEventListener('input', () => show(Number(input.value)), { signal });
  input.addEventListener('focus', () => show(Number(input.value)), { signal });
  input.addEventListener('blur', hide, { signal });
  input.addEventListener(
    'pointerleave',
    () => {
      if (!input.matches(':focus-visible')) hide();
    },
    { signal },
  );
}

document.addEventListener('astro:page-load', () => {
  page?.abort();
  page = new AbortController();
  entrances(page.signal);
  loops(page.signal);
  for (const box of document.querySelectorAll<HTMLElement>('[data-scrub]')) readout(box, page.signal);
});
document.addEventListener('astro:before-swap', () => page?.abort());
