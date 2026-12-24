/**
 * Worker half of the backdrop. All WebGL work happens here, so slow drivers and
 * shader compilation never hold up the page.
 */
import { build, decodeCoast, scenes } from './formations';
import { fragment, vertex } from './shaders';

export type Message =
  | { kind: 'start'; canvas: OffscreenCanvas; coast: string; small: boolean }
  | { kind: 'size'; width: number; height: number; ratio: number }
  | {
      kind: 'state';
      scene: number;
      calm: boolean;
      still: boolean;
      hidden: boolean;
      bit: number[];
      hot: number[];
    }
  | { kind: 'text'; map: Uint8Array; w: number; h: number }
  | { kind: 'pointer'; x?: number; y?: number; force: number };

type Of<K extends Message['kind']> = Extract<Message, { kind: K }>;
type Fit = [x: number, y: number, scale: number];

const MORPH_SECONDS = 2.1;
/** Moment shown when motion is off. Chosen so that every formation reads well. */
const STILL_TIME = 21;
/** Steps taken when frames run slow: share of bits drawn, pixel ratio cap. */
const LEVELS = [
  [1, 1.5],
  [0.72, 1.25],
  [0.5, 1],
];

/** Where each formation sits. `half` is half the viewport width in screen units. */
function fitFor(scene: number, half: number): Fit {
  const wide = half >= 1;
  switch (scenes[scene]) {
    case 'ring':
      return wide ? [half * 0.44, -0.04, 0.7] : [half * 0.16, -0.42, half * 0.78];
    case 'stack':
      return wide ? [half * 0.42, 0.01, 0.57] : [half * 0.1, -0.12, half * 0.62];
    case 'australia':
      return wide ? [half * 0.3, 0.05, Math.min(0.98, half * 0.62)] : [0, -0.1, half * 0.9];
    default:
      return [0, 0, 1];
  }
}

const pause = (ms = 0) => new Promise<void>((done) => setTimeout(done, ms));

function createRenderer(
  { canvas, coast: coastText, small }: Of<'start'>,
  gl: WebGL2RenderingContext,
  size: Of<'size'>,
  state: Of<'state'>,
  text: Of<'text'>,
) {
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  const software = /swiftshader|llvmpipe|softpipe|basic render|software/i.test(name);
  const coast = decodeCoast(coastText);
  const count = small ? 3500 : 9000;

  /* ---- GPU objects ---- */
  let uniforms: Record<string, WebGLUniformLocation> = {};
  let data: (Float32Array<ArrayBuffer> | undefined)[] = [];
  let buffers: (WebGLBuffer | undefined)[] = [];

  async function setUp(): Promise<boolean> {
    const parallel = gl.getExtension('KHR_parallel_shader_compile');
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    while (parallel && !gl.isContextLost()) {
      if (gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) break;
      await pause(30);
    }
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    uniforms = {};
    const total = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < total; i++) {
      const key = gl.getActiveUniform(program, i)!.name.replace('[0]', '');
      uniforms[key] = gl.getUniformLocation(program, key)!;
    }
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.enable(gl.BLEND);
    // Overlapping bits must not add up, or crowds of them would drown the text.
    gl.blendEquation(gl.MAX);
    gl.uniform2fv(uniforms.uOffice, coast[coast.length - 1]);
    buffers = [];
    return true;
  }

  /* ---- Geometry, built in short slices so that frames keep coming ---- */
  let half = 1;
  let builtFor = 0;
  let jobs = new Map<number, Promise<void>>();

  function ready(scene: number): Promise<void> {
    let job = jobs.get(scene);
    if (!job) {
      const batch = jobs;
      job = (async () => {
        const out = new Float32Array(count * 4);
        const steps = build(scene, { count, aspect: half, coast }, out);
        for (let done = false; !done; await pause()) {
          const until = performance.now() + 4;
          while (!done && performance.now() < until) done = !!steps.next().done;
        }
        if (batch !== jobs) return;
        data[scene] = out;
        gl.deleteBuffer(buffers[scene] ?? null);
        buffers[scene] = undefined;
      })();
      jobs.set(scene, job);
    }
    return job;
  }

  function bind(location: number, scene: number): void {
    if (buffers[scene]) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[scene]);
    } else {
      gl.bindBuffer(gl.ARRAY_BUFFER, (buffers[scene] = gl.createBuffer()));
      gl.bufferData(gl.ARRAY_BUFFER, data[scene]!, gl.STATIC_DRAW);
    }
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, 4, gl.FLOAT, false, 0, 0);
  }

  /* ---- State ---- */
  let running = false;
  let frozen = software;
  let level = 0;
  let from = 0;
  let to = 0;
  let mix = 1;
  let time = STILL_TIME;
  let calm = 0;
  let last = 0;
  let handle = 0;
  const pointer = { x: 0, y: 0, force: 0, toX: 0, toY: 0, toForce: 0 };
  const still = () => frozen || state.still;

  function applySize(): void {
    const ratio = Math.min(size.ratio, small ? 1.25 : LEVELS[level][1]);
    canvas.width = Math.round(size.width * ratio);
    canvas.height = Math.round(size.height * ratio);
    half = size.width / size.height;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(uniforms.uAspect, half);
    gl.uniform1f(uniforms.uSize, (small ? 4.6 : 5.6) * ratio);
    gl.uniform1f(uniforms.uStroke, 0.78 * ratio);
    if (Math.abs(half / builtFor - 1) < 0.15) return;
    // The grids depend on the shape of the window.
    builtFor = half;
    jobs = new Map();
    if (running) void buildAll();
  }

  async function buildAll(): Promise<void> {
    const batch = jobs;
    await ready(state.scene);
    refresh();
    for (let i = 0; i < scenes.length && batch === jobs; i++) await ready(i);
  }

  function applyText(): void {
    const { w, h, map } = text;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, map);
  }

  function applyColors(): void {
    gl.uniform3fv(uniforms.uBit, state.bit);
    gl.uniform3fv(uniforms.uHot, state.hot);
  }

  /* ---- Drawing ---- */
  function draw(): void {
    bind(0, from);
    bind(1, to);
    gl.uniform1i(uniforms.uFrom, from);
    gl.uniform1i(uniforms.uTo, to);
    gl.uniform1i(uniforms.uPasses, mix < 1 ? 2 : 1);
    gl.uniform3fv(uniforms.uFitFrom, fitFor(from, half));
    gl.uniform3fv(uniforms.uFitTo, fitFor(to, half));
    gl.uniform1f(uniforms.uMix, mix);
    gl.uniform1f(uniforms.uTime, time);
    gl.uniform1f(uniforms.uCalm, calm);
    const { x, y, force } = pointer;
    gl.uniform3f(uniforms.uPointer, x * half, y, force);
    gl.uniform2f(uniforms.uTilt, x * 0.07 * force, -y * 0.05 * force);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, Math.round(count * LEVELS[level][0]));
  }

  function drawStill(): void {
    if (!data[state.scene]) {
      void ready(state.scene).then(refresh);
      return;
    }
    from = to = state.scene;
    mix = 1;
    calm = state.calm ? 1 : 0;
    pointer.force = pointer.toForce = 0;
    time = STILL_TIME;
    draw();
  }

  let slow = 0;
  let samples = 0;
  function watchPace(ms: number): void {
    // The first frames after a start are never representative.
    if (++samples <= 20) return;
    slow += ms;
    if (samples < 80) return;
    const average = slow / 60;
    slow = samples = 0;
    if (average < 26) return;
    if (level < LEVELS.length - 1) {
      level++;
      applySize();
    } else if (average > 40) {
      frozen = true;
    }
  }

  function frame(now: number): void {
    handle = 0;
    if (!running || state.hidden) return;
    if (still()) return drawStill();
    const ms = last ? now - last : 16;
    last = now;
    watchPace(ms);
    const dt = Math.min(ms, 50) / 1000;
    time += dt * (1 - 0.55 * calm);
    calm += (Number(state.calm) - calm) * (1 - Math.exp(-dt * 3));
    const ease = 1 - Math.exp(-dt * 7);
    pointer.x += (pointer.toX - pointer.x) * ease;
    pointer.y += (pointer.toY - pointer.y) * ease;
    pointer.force += (pointer.toForce - pointer.force) * ease * 0.6;

    const wanted = state.scene;
    if (mix < 1) {
      if (wanted === from) {
        // The visitor turned back: run the same path the other way.
        [from, to, mix] = [to, from, 1 - mix];
      }
      // Hurry when another change is already waiting.
      mix = Math.min(1, mix + (dt / MORPH_SECONDS) * (wanted === to ? 1 : 2.4));
    } else if (wanted !== to) {
      if (data[wanted]) [from, to, mix] = [to, wanted, 0];
      else void ready(wanted);
    }
    draw();
    handle = requestAnimationFrame(frame);
  }

  /** Keep the loop going, or redraw the still picture. */
  function refresh(): void {
    if (!running || handle || state.hidden) return;
    last = slow = samples = 0;
    // A software renderer waits for scrolling to pause between pictures.
    handle = software ? 1 : requestAnimationFrame(frame);
    if (software) setTimeout(frame, 150, 0);
  }

  async function launch(): Promise<void> {
    if (!(await setUp())) return;
    builtFor = 0;
    data = [];
    applySize();
    applyText();
    applyColors();
    await ready(state.scene);
    from = to = state.scene;
    mix = 1;
    running = true;
    refresh();
    postMessage(true);
    await buildAll();
  }

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    running = false;
    postMessage(false);
  });
  canvas.addEventListener('webglcontextrestored', () => void launch());
  void launch();

  return (message: Message): void => {
    if (message.kind === 'pointer') {
      pointer.toForce = message.force;
      if (message.x !== undefined && message.y !== undefined) {
        [pointer.toX, pointer.toY] = [message.x, message.y];
        if (pointer.force < 0.02) [pointer.x, pointer.y] = [message.x, message.y];
      }
      return;
    }
    if (message.kind === 'size') size = message;
    if (message.kind === 'state') state = message;
    if (message.kind === 'text') text = message;
    if (!running) return;
    if (message.kind === 'size') applySize();
    if (message.kind === 'state') applyColors();
    if (message.kind === 'text') applyText();
    refresh();
  };
}

// The renderer needs one message of each kind before it can start.
const first: { [K in Message['kind']]?: Of<K> } = {};
let receive: ((message: Message) => void) | undefined;

addEventListener('message', ({ data }: MessageEvent<Message>) => {
  if (receive) return receive(data);
  Object.assign(first, { [data.kind]: data });
  const { start, size, state, text } = first;
  if (!start || !size || !state || !text) return;
  const gl = start.canvas.getContext('webgl2', { antialias: false, depth: false });
  if (gl) receive = createRenderer(start, gl, size, state, text);
});
