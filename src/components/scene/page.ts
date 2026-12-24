/**
 * Main-thread half of the backdrop. It reads the page and reports to the worker:
 * which formation is wanted, where text is, what the pointer and theme are doing.
 */
import { scenes } from './formations';
import type { Message } from './renderer';

const TEXT =
  'h1,h2,h3,h4,p,li,dt,dd,a,span,label,summary,figcaption,legend,th,td,time,strong,small,address';
/** Clear margin around text, in pixels. */
const MARGIN = 16;

function rgb(value: string): number[] {
  return (value.match(/[\d.]+/g) ?? []).slice(0, 3).map((v) => Number(v) / 255);
}

export function start(root: HTMLElement): void {
  const canvas = root.querySelector('canvas')!;
  if (!canvas.transferControlToOffscreen) return;
  const worker = new Worker(new URL('./renderer.ts', import.meta.url), { type: 'module' });
  const send = (message: Message, transfer: Transferable[] = []) =>
    worker.postMessage(message, transfer);
  worker.onmessage = ({ data }: MessageEvent<boolean>) => root.toggleAttribute('data-live', data);

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const small = Math.min(innerWidth, innerHeight) < 700;
  const cell = small ? 15 : 24;

  let sections: HTMLElement[] = [];
  let scene = 0;
  let calm = false;
  /** Text in or near the view. Ranges give the extent of the words, not of the block. */
  const visible = new Map<Element, Range>();
  const spotter = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) {
          const range = document.createRange();
          range.selectNodeContents(target);
          visible.set(target, range);
        } else {
          visible.delete(target);
        }
      }
      queue();
    },
    { rootMargin: '10%' },
  );

  function readPage(): void {
    sections = [...document.body.querySelectorAll<HTMLElement>('[data-scene]')];
    spotter.disconnect();
    visible.clear();
    for (const area of document.querySelectorAll('main, footer')) {
      for (const element of area.querySelectorAll(TEXT)) {
        const written = [...element.childNodes].some((n) => n.nodeType === 3 && n.nodeValue!.trim());
        if (written) spotter.observe(element);
      }
    }
    chooseScene(true);
    settle();
  }

  /** The marked section nearest the middle of the view, or the one set on `body`. */
  function chooseScene(fresh = false): void {
    const middle = innerHeight / 2;
    let nearest: HTMLElement | undefined;
    let distance = innerHeight * 0.25;
    for (const section of sections) {
      const { top, bottom } = section.getBoundingClientRect();
      const d = Math.max(top - middle, middle - bottom, 0);
      if (d < distance) [nearest, distance] = [section, d];
    }
    // Between two marked sections the last formation stays.
    if (!nearest && !fresh && scrollY > middle) return;
    const source = nearest ?? document.body;
    scene = Math.max(0, scenes.indexOf(source.dataset.scene as (typeof scenes)[number]));
    calm = source.hasAttribute('data-scene-calm');
  }

  /** Coarse map of where text is, so that bits can dim behind it. */
  function mapText(): void {
    const w = Math.ceil(innerWidth / cell);
    const h = Math.ceil(canvas.clientHeight / cell);
    const map = new Uint8Array(w * h);
    const fill = (rect: DOMRect, pad: number, value: number) => {
      const x0 = Math.max(0, Math.floor((rect.left - pad) / cell));
      const x1 = Math.min(w - 1, Math.floor((rect.right + pad) / cell));
      const y0 = Math.max(0, Math.floor((rect.top - pad) / cell));
      const y1 = Math.min(h - 1, Math.floor((rect.bottom + pad) / cell));
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) map[y * w + x] = Math.max(map[y * w + x], value);
      }
    };
    for (const range of visible.values()) {
      const rect = range.getBoundingClientRect();
      if (!rect.width) continue;
      fill(rect, MARGIN, 255);
      fill(rect, MARGIN + cell, 120);
    }
    send({ kind: 'text', map, w, h }, [map.buffer]);
  }

  function sendState(): void {
    const style = getComputedStyle(root);
    send({
      kind: 'state',
      scene,
      calm,
      still: reduce.matches || document.documentElement.dataset.motion === 'off',
      hidden: document.hidden,
      bit: rgb(style.color),
      hot: rgb(style.outlineColor),
    });
  }

  let due = 0;
  /** Report once in the next frame, however many events arrive. */
  function queue(): void {
    due ||= requestAnimationFrame(() => {
      due = 0;
      chooseScene();
      mapText();
      sendState();
    });
  }
  /** Report now and again when entrance motion or an opened panel has settled. */
  let timers: number[] = [];
  function settle(): void {
    queue();
    timers.forEach(clearTimeout);
    timers = [300, 1200].map((ms) => window.setTimeout(queue, ms));
  }

  const offscreen = canvas.transferControlToOffscreen();
  send({ kind: 'start', canvas: offscreen, coast: root.dataset.coast ?? '', small }, [offscreen]);
  new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = canvas;
    send({ kind: 'size', width, height, ratio: devicePixelRatio });
    settle();
  }).observe(canvas);
  // In a task of its own, to keep each one short.
  setTimeout(readPage);

  // The backdrop outlives page changes, so these listeners stay for good.
  const passive = { passive: true };
  addEventListener('scroll', queue, passive);
  addEventListener('click', settle, passive);
  document.addEventListener('astro:page-load', readPage);
  document.addEventListener('visibilitychange', sendState);
  reduce.addEventListener('change', sendState);
  new MutationObserver(sendState).observe(document.documentElement, {
    attributeFilter: ['data-theme', 'data-motion'],
  });

  const point = (event: PointerEvent) =>
    send({
      kind: 'pointer',
      x: (event.clientX / innerWidth) * 2 - 1,
      y: 1 - (event.clientY / canvas.clientHeight) * 2,
      force: 1,
    });
  const release = (event: PointerEvent) => {
    if (event.type !== 'pointerup' || event.pointerType !== 'mouse') {
      send({ kind: 'pointer', force: 0 });
    }
  };
  addEventListener('pointermove', point, passive);
  addEventListener('pointerdown', point, passive);
  addEventListener('pointerup', release, passive);
  addEventListener('pointercancel', release, passive);
  document.documentElement.addEventListener('pointerleave', release);
}
