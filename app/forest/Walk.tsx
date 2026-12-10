"use client";

import { useEffect, useRef, useState } from "react";
import { biomes, type Biome } from "./biomes";
import type { createWorld, WorldTextures } from "./world";

import FieldJournal from "./FieldJournal";
import { createJournal, type JournalSnapshot } from "./journal";

const keysForWalking = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "KeyA",
  "KeyD",
  "KeyW",
  "KeyS",
  "KeyQ",
  "KeyE",
]);

export default function Walk() {
  const canvas = useRef<HTMLCanvasElement>(null),
    stick = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const journal = useRef<ReturnType<typeof createJournal> | null>(null),
    sync = useRef<(() => void) | null>(null);
  const [book, setBook] = useState<JournalSnapshot | null>(null),
    [notice, setNotice] = useState("");
  useEffect(() => {
    let timeout = 0;
    const data = createJournal(
      (title) => {
        setNotice(title);
        clearTimeout(timeout);
        timeout = window.setTimeout(() => setNotice(""), 4200);
      },
      () => {
        if (dialog.current?.open) setBook(data.snapshot());
      },
    );
    journal.current = data;
    return () => {
      data.dispose();
      clearTimeout(timeout);
      journal.current = null;
    };
  }, []);
  function openBook() {
    if (!dialog.current || !journal.current) return;
    dialog.current.showModal();
    sync.current?.();
    setBook(journal.current.snapshot());
  }
  const previous = useRef<Biome | null>(null);
  const [animal, setAnimal] = useState("");
  const [visit, setVisit] = useState(0);
  const [state, setState] = useState<{ biome?: Biome; error?: string }>({});
  function enterAgain() {
    setAnimal("");
    setState({});
    setVisit((n) => n + 1);
  }

  useEffect(() => {
    const screen = canvas.current!,
      pad = stick.current!;
    let world: ReturnType<typeof createWorld> | undefined,
      textures: WorldTextures | undefined;
    let frame = 0,
      last = 0,
      alive = true,
      dragId: number | null = null,
      stickId: number | null = null;
    let lastX = 0,
      lastY = 0,
      stickX = 0,
      stickY = 0;
    const keys = new Set<string>(),
      events = new AbortController();
    const options = { signal: events.signal };
    const random = crypto.getRandomValues(new Uint32Array(2));
    const pool = biomes.filter((b) => b !== previous.current);
    const biome = pool[Math.floor((random[0] / 4294967296) * pool.length)];

    let timer = 0,
      epoch = 0,
      pausedAt: number | null = null,
      pageAway = false,
      interrupted = false;
    function tick(now: number) {
      frame = 0;
      const key = (a: string, b?: string) =>
        Number(keys.has(a) || (b && keys.has(b)) || false);
      const right = stickX + key("KeyD") - key("KeyA");
      const forward =
        -stickY + key("ArrowUp", "KeyW") - key("ArrowDown", "KeyS");
      const turn = key("ArrowLeft", "KeyQ") - key("ArrowRight", "KeyE");
      if (!world || pausedAt !== null || interrupted) return;
      const { sleep, distance } = world.update(
        { right, forward, turn },
        Math.min(0.07, (now - last) / 1000),
        (now - epoch) / 1000,
      );
      journal.current?.walk(distance);
      last = now;
      if (right || forward || turn || sleep === 0)
        frame = requestAnimationFrame(tick);
      else timer = window.setTimeout(wake, sleep * 1000);
    }
    function wake() {
      clearTimeout(timer);
      if (!frame && world && pausedAt === null && !interrupted) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }
    function resetStick() {
      stickId = null;
      stickX = 0;
      stickY = 0;
      pad.style.setProperty("--x", "0px");
      pad.style.setProperty("--y", "0px");
    }
    function clearInput() {
      keys.clear();
      resetStick();
      dragId = null;
    }
    function stop() {
      clearInput();
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      frame = 0;
    }
    window.addEventListener(
      "keydown",
      (e) => {
        if (
          !world ||
          pausedAt !== null ||
          interrupted ||
          !keysForWalking.has(e.code) ||
          e.altKey ||
          e.ctrlKey ||
          e.metaKey
        )
          return;
        e.preventDefault();
        keys.add(e.code);
        wake();
      },
      options,
    );
    window.addEventListener(
      "keyup",
      (e) => {
        keys.delete(e.code);
      },
      options,
    );
    window.addEventListener("blur", clearInput, options);
    function syncActivity() {
      if (!world) return;
      const now = performance.now();
      if (document.hidden || dialog.current?.open || interrupted || pageAway) {
        if (pausedAt === null) pausedAt = now;
        stop();
        journal.current?.pause();
      } else {
        if (pausedAt !== null) epoch += now - pausedAt;
        pausedAt = null;
        journal.current?.start();
        wake();
      }
    }
    sync.current = syncActivity;
    document.addEventListener("visibilitychange", syncActivity, options);
    window.addEventListener(
      "pagehide",
      () => {
        pageAway = true;
        syncActivity();
      },
      options,
    );
    window.addEventListener(
      "pageshow",
      () => {
        pageAway = false;
        syncActivity();
      },
      options,
    );
    screen.addEventListener(
      "pointerdown",
      (e) => {
        if (dragId !== null || e.button !== 0) return;
        screen.setPointerCapture(e.pointerId);
        dragId = e.pointerId;
        lastX = e.clientX;
        lastY = e.clientY;
        screen.focus({ preventScroll: true });
      },
      options,
    );
    screen.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerId !== dragId) return;
        world?.look(e.clientX - lastX, e.clientY - lastY);
        wake();
        lastX = e.clientX;
        lastY = e.clientY;
      },
      options,
    );
    const endLook = (e: PointerEvent) => {
      if (e.pointerId === dragId) dragId = null;
    };
    const endStick = (e: PointerEvent) => {
      if (e.pointerId === stickId) resetStick();
    };
    for (const event of [
      "pointerup",
      "pointercancel",
      "lostpointercapture",
    ] as const) {
      screen.addEventListener(event, endLook, options);
      pad.addEventListener(event, endStick, options);
    }
    function positionStick(e: PointerEvent) {
      if (e.pointerId !== stickId) return;
      const box = pad.getBoundingClientRect(),
        range = box.width * 0.33;
      const x = (e.clientX - box.left - box.width * 0.5) / range,
        y = (e.clientY - box.top - box.height * 0.5) / range;
      const len = Math.max(1, Math.hypot(x, y));
      stickX = x / len;
      stickY = y / len;
      pad.style.setProperty("--x", stickX * range + "px");
      pad.style.setProperty("--y", stickY * range + "px");
      wake();
    }
    pad.addEventListener(
      "pointerdown",
      (e) => {
        if (stickId !== null) return;
        pad.setPointerCapture(e.pointerId);
        stickId = e.pointerId;
        positionStick(e);
      },
      options,
    );
    pad.addEventListener("pointermove", positionStick, options);
    screen.addEventListener(
      "webglcontextlost",
      (e) => {
        e.preventDefault();
        stop();
        interrupted = true;
        syncActivity();
        setAnimal("");
        setState({ error: "The 3D view was interrupted." });
      },
      options,
    );
    const observer = new ResizeObserver(() => world?.resize());
    observer.observe(screen);
    async function start() {
      try {
        const engine = await import("./world");
        if (!alive) return;
        textures = await engine.loadWorldTextures();
        if (!alive) {
          Object.values(textures).forEach((t) => t.dispose());
          return;
        }
        world = engine.createWorld(
          screen,
          biome,
          random[1],
          textures,
          (name) => {
            setAnimal(name);
            if (name) journal.current?.spot(name);
          },
        );
        world.resize();
        previous.current = biome;
        setState({ biome });
        epoch = performance.now();
        syncActivity();
      } catch {
        if (alive)
          setState({
            error:
              "The forest needs WebGL 2 and its scenery files to open. Check your connection and browser graphics settings.",
          });
      }
    }
    void start();
    return () => {
      alive = false;
      events.abort();
      observer.disconnect();
      sync.current = null;
      journal.current?.pause();
      stop();
      world?.dispose();
      if (textures) Object.values(textures).forEach((t) => t.dispose());
    };
  }, [visit]);

  return (
    <section className="forest-walk" aria-label="First-person forest walk">
      <canvas
        key={visit}
        ref={canvas}
        tabIndex={0}
        aria-label="3D forest. Up and down arrows walk forward and backward. Left and right arrows turn."
      />
      <div className="forest-header">
        <h1>Beth bots forest</h1>
        <nav aria-label="Forest">
          {state.biome && <button onClick={enterAgain}>Another forest</button>}
          <a href="/#forest">Leave forest</a>
        </nav>
      </div>
      {state.biome && (
        <button
          className="journal-trigger"
          onClick={openBook}
          aria-haspopup="dialog"
        >
          <svg
            viewBox="0 0 20 20"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.3"
          >
            <path d="M2 4c3-1 5-1 8 1 3-2 5-2 8-1v12c-3-1-5-1-8 1-3-2-5-2-8-1zM10 5v12" />
          </svg>
          Field journal
        </button>
      )}
      <FieldJournal
        dialog={dialog}
        book={book}
        onClose={() => sync.current?.()}
      />
      <p className="journal-toast" role="status">
        {notice && <span>Unlocked · {notice}</span>}
      </p>
      <p className="forest-sighting" role="status" aria-live="polite">
        {animal && <span>{animal}</span>}
      </p>
      <div className="forest-location" aria-live="polite">
        {state.biome && (
          <>
            <span>{state.biome.habitat}</span>
            <h2>{state.biome.name}</h2>
          </>
        )}
      </div>
      <div
        className="walk-pad"
        ref={stick}
        aria-hidden="true"
        hidden={!state.biome}
      >
        <i className="pad-ticks" />
        <i className="pad-knob" />
      </div>
      {state.biome && (
        <p className="walk-help">
          <span className="desk-help">
            ↑ ↓ Walk <i /> ← → Turn <i /> Drag to look
          </span>
          <span className="touch-help">
            Use the circle to walk
            <br />
            Drag the view to look
          </span>
        </p>
      )}
      {!state.biome && (
        <div className="forest-status" role="status">
          {state.error ? (
            <>
              <p>{state.error}</p>
              <button onClick={enterAgain}>Try again</button>
            </>
          ) : (
            <p>Opening the forest…</p>
          )}
        </div>
      )}
      <noscript>
        <p className="forest-nojs">Enable JavaScript to enter the 3D forest.</p>
      </noscript>
    </section>
  );
}
