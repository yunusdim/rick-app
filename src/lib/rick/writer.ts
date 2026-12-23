/**
 * Una sola copia de la app escribe. Las demás esperan turno y lo toman solas:
 * cuando la que escribe se cierra, o cuando está en segundo plano y otra lo pide.
 */
const NAME = "rick-app-v3-writer";

export type WriterHooks = {
  /** Cambió el estado: true escribe, false es lectora. */
  onChange: (ok: boolean, taken: boolean) => void;
  /** Guarda lo pendiente antes de soltar. */
  flush: () => void;
  /** Revisión del último guardado que esta copia alcanza a ver. */
  savedRev: () => number;
  /** Lee lo que dejó la otra copia antes de empezar a escribir. */
  reload: () => Promise<void>;
};

let writer = true;
let hooks: WriterHooks | null = null;
let release: (() => void) | null = null;
let queued = false;
let busy = false;
let channel: BroadcastChannel | null = null;
/** Revisión que anunció la copia que soltó. */
let announced = 0;

/**
 * El permiso pasa de una copia a otra más rápido que lo guardado: medido, unos 50 ms.
 * Antes de leer se espera a que lo guardado alcance lo anunciado.
 */
const SETTLE_MIN_MS = 300;
const SETTLE_MAX_MS = 3000;

async function settle() {
  const start = Date.now();
  let waited = 0;
  while (waited < SETTLE_MIN_MS || (waited < SETTLE_MAX_MS && (hooks?.savedRev() ?? 0) < announced)) {
    await new Promise((r) => setTimeout(r, 50));
    waited = Date.now() - start;
  }
}

export function isWriter() {
  return writer;
}

/** Suelta solo si la tiene, no se ve y no hay una respuesta en curso. */
export function mayYield(s: { holds: boolean; hidden: boolean; busy: boolean }): boolean {
  return s.holds && s.hidden && !s.busy;
}

function set(ok: boolean, taken = false) {
  writer = ok;
  hooks?.onChange(ok, taken);
}

function hold(): Promise<void> {
  return new Promise<void>((resolve) => {
    release = () => {
      release = null;
      resolve();
    };
  });
}

function queue() {
  if (queued) return;
  queued = true;
  void navigator.locks
    .request(NAME, async () => {
      queued = false;
      await settle();
      await hooks?.reload();
      const held = hold();
      set(true, true);
      offer();
      return held;
    })
    .catch(() => {
      queued = false;
    });
  ask();
}

function letGo() {
  if (!release) return;
  hooks?.flush();
  channel?.postMessage(hooks?.savedRev() ?? 0);
  set(false);
  release();
}

function can() {
  return mayYield({ holds: Boolean(release), hidden: document.visibilityState === "hidden", busy });
}

/** Lo pide solo la copia que se ve. */
function ask() {
  if (!writer && document.visibilityState === "visible") channel?.postMessage("pido");
}

/** La copia oculta que escribe avisa que puede soltar. */
function offer() {
  if (can()) channel?.postMessage("libre");
}

async function yieldLock() {
  if (!can()) return;
  const { pending } = await navigator.locks.query();
  if (!pending?.some((l) => l.name === NAME) || !can()) return;
  letGo();
  queue();
}

/** Mientras llega una respuesta no se suelta: se perdería. */
export function writerBusy(on: boolean) {
  busy = on;
  if (!on && release) offer();
}

export function claimWriter(h: WriterHooks) {
  if (hooks) return;
  hooks = h;
  if (typeof navigator === "undefined" || !navigator.locks?.request) {
    set(true);
    return;
  }
  if (typeof BroadcastChannel !== "undefined") {
    channel = new BroadcastChannel(NAME);
    channel.onmessage = (e: MessageEvent<unknown>) => {
      if (typeof e.data === "number") announced = Math.max(announced, e.data);
      else if (e.data === "libre") ask();
      else if (e.data === "pido") void yieldLock();
    };
  }
  void navigator.locks.request(NAME, { ifAvailable: true }, (lock) => {
    if (!lock) {
      set(false);
      queue();
      return undefined;
    }
    const held = hold();
    set(true);
    return held;
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") offer();
    else ask();
  });
  window.addEventListener("pagehide", letGo);
  window.addEventListener("pageshow", (e) => {
    if (e.persisted && !release) queue();
  });
}
