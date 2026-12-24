/**
 * Plays CSS animations when a figure scrolls into view.
 *
 * Markup is complete without this script. An element with `data-cue` gets
 * `data-state="ready"` when it is about a screen away, then `data-state="run"`.
 * `data-cue="loop"` goes back to `ready` whenever it leaves the viewport.
 */
let page: AbortController | undefined;

function init() {
  const figures = [...document.querySelectorAll<HTMLElement>('[data-cue]')];
  if (!figures.length) return;
  page = new AbortController();
  const { signal } = page;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const waiting = new Set(figures);

  const approach = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting, boundingClientRect } of entries) {
        const el = target as HTMLElement;
        if (!isIntersecting) continue;
        approach.unobserve(el);
        // Already on screen: leave it drawn, unless it loops.
        if (boundingClientRect.top < innerHeight * 0.8 && el.dataset.cue !== 'loop') {
          waiting.delete(el);
        } else {
          el.dataset.state = 'ready';
          arrive.observe(el);
        }
      }
    },
    { rootMargin: '0px 0px 80% 0px' },
  );

  const arrive = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        const el = target as HTMLElement;
        const loops = el.dataset.cue === 'loop';
        if (isIntersecting) el.dataset.state = 'run';
        else if (loops) el.dataset.state = 'ready';
        if (isIntersecting && !loops) {
          arrive.unobserve(el);
          waiting.delete(el);
        }
      }
    },
    { rootMargin: '0px 0px -18% 0px', threshold: 0.15 },
  );

  const sync = () => {
    approach.disconnect();
    arrive.disconnect();
    if (reduced.matches || root.dataset.motion === 'off') {
      for (const el of figures) delete el.dataset.state;
    } else {
      waiting.forEach((el) => approach.observe(el));
    }
  };

  sync();
  reduced.addEventListener('change', sync, { signal });
  const motion = new MutationObserver(sync);
  motion.observe(root, { attributes: true, attributeFilter: ['data-motion'] });
  signal.addEventListener('abort', () => {
    approach.disconnect();
    arrive.disconnect();
    motion.disconnect();
  });
}

document.addEventListener('astro:page-load', init);
document.addEventListener('astro:before-swap', () => page?.abort());

export {};
