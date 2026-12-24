/** Photo effects that need a script: pointer light for `glitter`, the bit pass for `scan`. */

const PASS_MS = 1500;
/** Share of the pass during which one mark opens. */
const OPEN = 0.3;

const motionAllowed = () =>
  document.documentElement.dataset.motion !== 'off' &&
  !matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initPhotos(signal: AbortSignal) {
  // Photos are measured on the first scroll, which keeps page load free of layout
  // work. A photo that is already on screen by then stays as it is.
  addEventListener(
    'scroll',
    () => {
      for (const el of document.querySelectorAll<HTMLElement>('[data-photo="scan"]')) {
        const { top, bottom } = el.getBoundingClientRect();
        if (bottom <= 0 || top >= innerHeight) scan(el, signal);
      }
    },
    { signal, once: true, passive: true },
  );
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document
      .querySelectorAll<HTMLElement>('[data-photo="glitter"]')
      .forEach((el) => followPointer(el, signal));
  }
}

function followPointer(photo: HTMLElement, signal: AbortSignal) {
  const aim = (x: number, y: number) => {
    photo.style.setProperty('--px', x.toFixed(3));
    photo.style.setProperty('--py', y.toFixed(3));
  };
  photo.addEventListener(
    'pointermove',
    (event) => {
      const box = photo.getBoundingClientRect();
      aim((event.clientX - box.left) / box.width - 0.5, (event.clientY - box.top) / box.height - 0.5);
    },
    { signal, passive: true },
  );
  photo.addEventListener('pointerleave', () => aim(0, 0), { signal });
}

interface Cell {
  x: number;
  y: number;
  color: string;
  ring: boolean;
  /** Moment in the pass when this mark starts to open, 0 to 1 - OPEN. */
  start: number;
  done: boolean;
}

/**
 * Covers the photo with coarse marks in its own colours, then opens each mark
 * into a window on the full photo as a front crosses from left to right.
 */
function scan(photo: HTMLElement, signal: AbortSignal) {
  const canvas = photo.querySelector('canvas');
  const img = photo.querySelector('img');
  const ctx = canvas?.getContext('2d');
  if (!canvas || !img || !ctx || !motionAllowed()) return;

  let cells: Cell[] = [];
  let size = 0;
  let frame = 0;
  let ground = '';

  const finish = () => {
    cancelAnimationFrame(frame);
    near.disconnect();
    inView.disconnect();
    canvas.hidden = true;
    canvas.width = canvas.height = 0;
    cells = [];
  };

  const mark = (cell: Cell, progress: number) => {
    const { x, y } = cell;
    ctx.fillStyle = ground;
    ctx.fillRect(x, y, size, size);
    const open = Math.max(0, (progress - 0.25) / 0.75) ** 2;
    const w = size * (cell.ring ? 0.62 + 0.38 * open : 0.26 + 0.74 * open);
    const h = size * (cell.ring ? 0.62 + 0.38 * open : 0.74 + 0.26 * open);
    const left = x + (size - w) / 2;
    const upper = y + (size - h) / 2;
    // The mark holds its own colour first, then turns into a widening window.
    if (progress > 0.25) {
      ctx.clearRect(left, upper, w, h);
      return;
    }
    ctx.beginPath();
    if (cell.ring) {
      ctx.lineWidth = size * 0.16;
      ctx.strokeStyle = cell.color;
      ctx.arc(x + size / 2, y + size / 2, size * 0.25, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = cell.color;
      ctx.roundRect(left, upper, w, h, w / 2);
      ctx.fill();
    }
  };

  const cover = () => {
    const scale = Math.min(devicePixelRatio, 2);
    const { clientWidth, clientHeight } = photo;
    canvas.width = Math.round(clientWidth * scale);
    canvas.height = Math.round(clientHeight * scale);
    size = Math.round(Math.min(18, Math.max(11, clientWidth / 48)) * scale);
    ground = getComputedStyle(photo).backgroundColor;
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    canvas.hidden = false;
  };

  const build = () => {
    const cols = Math.ceil(canvas.width / size);
    const rows = Math.ceil(canvas.height / size);
    const sample = document.createElement('canvas');
    sample.width = cols;
    sample.height = rows;
    const small = sample.getContext('2d', { willReadFrequently: true });
    if (!small) throw new Error('No canvas context');
    // Same crop as object-fit: cover.
    const fit = Math.max(cols / img.naturalWidth, rows / img.naturalHeight);
    const w = img.naturalWidth * fit;
    const h = img.naturalHeight * fit;
    small.imageSmoothingQuality = 'high';
    small.drawImage(img, (cols - w) / 2, (rows - h) / 2, w, h);
    const { data } = small.getImageData(0, 0, cols, rows);
    cells = Array.from({ length: cols * rows }, (_, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const noise = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
      const [r = 0, g = 0, b = 0] = data.subarray(i * 4, i * 4 + 3);
      return {
        x: col * size,
        y: row * size,
        color: `rgb(${r} ${g} ${b})`,
        ring: noise > 0.72,
        start: ((col / cols) * 0.72 + noise * 0.28) * (1 - OPEN),
        done: false,
      };
    });
    cells.forEach((cell) => mark(cell, 0));
  };

  const run = () => {
    const began = performance.now();
    const step = (now: number) => {
      const t = (now - began) / PASS_MS;
      if (t >= 1 || !motionAllowed()) return finish();
      for (const cell of cells) {
        const progress = (t - cell.start) / OPEN;
        if (cell.done || progress <= 0) continue;
        cell.done = progress >= 1;
        if (cell.done) ctx.clearRect(cell.x, cell.y, size, size);
        else mark(cell, progress);
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  };

  let ready = false;
  let seen = false;
  const start = () => ready && seen && !signal.aborted && run();
  const near = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return;
      near.disconnect();
      cover();
      img
        .decode()
        .then(() => {
          if (signal.aborted) return;
          build();
          ready = true;
          start();
        })
        .catch(finish);
    },
    { rootMargin: '250px 0px' },
  );
  const inView = new IntersectionObserver(
    ([entry]) => {
      if (!entry || entry.intersectionRatio < 0.35) return;
      inView.disconnect();
      seen = true;
      start();
    },
    { threshold: 0.35 },
  );
  near.observe(photo);
  inView.observe(photo);
  signal.addEventListener('abort', finish);
}
