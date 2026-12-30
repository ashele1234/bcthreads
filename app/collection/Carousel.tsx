"use client";
/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { PHOTOS, pad, type Model } from "./models";

const LAST = PHOTOS.length - 1;
const clamp = (i: number) => Math.max(0, Math.min(LAST, i));
const mono = "[font-family:var(--f-mono),monospace] uppercase tracking-[0.18em]";
const word = "[font-family:var(--f-word),sans-serif] font-black [font-stretch:125%]";
const arrow = "grid h-12 w-12 place-items-center rounded-full border border-white/30 bg-black/40 text-lg text-white transition hover:bg-white hover:text-black disabled:pointer-events-none disabled:opacity-25 cursor-pointer";

function Picture({ model, className }: { model: Model; className: string }) {
  return <img src={model.photo ?? model.mockup} alt={model.photo ? model.alt : `${model.name}: shirt mockup, model photo coming soon`} draggable={false} className={className} />;
}

export default function Carousel() {
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef({ on: false, x: 0, left: 0, from: 0, moved: false });
  const current = useRef(0);
  const [index, setIndex] = useState(0);
  const [full, setFull] = useState(false);
  const [grabbing, setGrabbing] = useState(false);

  const go = useCallback((i: number, instant = false) => {
    const el = track.current;
    if (!el) return;
    const smooth = !instant && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: clamp(i) * el.clientWidth, behavior: smooth ? "smooth" : "auto" });
  }, []);

  const onScroll = () => {
    const el = track.current!;
    const i = clamp(Math.round(el.scrollLeft / el.clientWidth));
    current.current = i;
    setIndex(i);
  };

  // Stay on the same slide when the window size changes.
  useEffect(() => {
    const ro = new ResizeObserver(() => go(current.current, true));
    ro.observe(track.current!);
    return () => ro.disconnect();
  }, [go]);

  // Mouse dragging. Touch and trackpads use native scrolling.
  const down = (e: React.PointerEvent) => {
    drag.current.moved = false;
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    drag.current = { on: true, x: e.clientX, left: track.current!.scrollLeft, from: current.current, moved: false };
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d.on) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) < 6) return;
    if (!d.moved) { d.moved = true; setGrabbing(true); track.current!.setPointerCapture(e.pointerId); }
    track.current!.scrollLeft = d.left - dx;
  };
  const up = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d.on) return;
    d.on = false;
    if (!d.moved) return;
    const dx = e.clientX - d.x;
    go(Math.abs(dx) > 50 ? d.from - Math.sign(dx) : d.from);
    setTimeout(() => setGrabbing(false), 500); // snapping resumes after the glide
  };

  const keys = (e: React.KeyboardEvent) => {
    const to = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: LAST }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    go(to);
  };

  return (
    <MotionConfig reducedMotion="user">
      <section data-enter aria-roledescription="carousel" aria-label="Eko Polo models" tabIndex={0} onKeyDown={keys} className="relative outline-offset-4">
        <div
          ref={track} onScroll={onScroll} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
          className={`flex overflow-x-auto overscroll-x-contain [scrollbar-width:none] ${grabbing ? "cursor-grabbing snap-none" : "cursor-grab snap-x snap-mandatory"}`}
        >
          {PHOTOS.map((m, i) => (
            <div key={m.name} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${PHOTOS.length}: ${m.name}`} inert={i !== index}
              className="w-full shrink-0 snap-center snap-always px-4 sm:px-16">
              <motion.button
                type="button" onClick={() => !drag.current.moved && setFull(true)} aria-label={`Open ${m.name} full screen`}
                animate={{ opacity: i === index ? 1 : 0.3, scale: i === index ? 1 : 0.93 }} transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1] }}
                className="group relative mx-auto block h-[62svh] min-h-[380px] w-full max-w-3xl cursor-[inherit] overflow-hidden border border-white/10 p-0 [background:radial-gradient(ellipse_at_50%_42%,#6b6b70_0%,#26262a_52%,#101012_100%)]"
              >
                <Picture model={m} className={`pointer-events-none absolute inset-0 h-full w-full select-none transition duration-700 group-hover:scale-[1.04] ${m.photo ? "object-cover" : "object-contain p-6 pb-24 sm:p-10 sm:pb-20"}`} />
                {!m.photo && (
                  <span className={`${mono} absolute inset-x-3 bottom-3 border border-dashed border-white/35 bg-black/70 px-3 py-2 text-[12px] leading-relaxed text-neutral-200`}>
                    Model photo coming soon<br /><span className="text-neutral-400">{m.brief}</span>
                  </span>
                )}
                <span className={`${mono} absolute right-3 top-3 bg-black/60 px-2 py-1 text-[12px] text-white opacity-80 group-hover:opacity-100`}>View full screen</span>
              </motion.button>
            </div>
          ))}
        </div>

        <div className="mx-auto mt-5 flex max-w-3xl items-center justify-between gap-3 px-4">
          <button type="button" className={arrow} onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous model">←</button>
          <div className="min-w-0 flex-1 text-center" aria-live="polite">
            <p className={`${mono} m-0 text-xs text-neutral-400`}>{pad(index + 1)} / {pad(PHOTOS.length)}</p>
            <AnimatePresence mode="wait" initial={false}>
              <motion.h2 key={index} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}
                className={`${word} m-0 mt-1 text-lg uppercase sm:text-3xl`}>{PHOTOS[index].name}</motion.h2>
            </AnimatePresence>
          </div>
          <button type="button" className={arrow} onClick={() => go(index + 1)} disabled={index === LAST} aria-label="Next model">→</button>
        </div>

        <div className="mt-2 flex justify-center">
          {PHOTOS.map((m, i) => (
            <button key={m.name} type="button" onClick={() => go(i)} aria-label={`Go to ${m.name}`} aria-current={i === index}
              className="grid h-11 min-w-8 cursor-pointer place-items-center border-0 bg-transparent px-1">
              <span className={`block h-2 rounded-full transition-all duration-300 ${i === index ? "w-7 bg-white" : "w-2 bg-neutral-600"}`} />
            </button>
          ))}
        </div>

        <div className="mx-auto mt-2 grid max-w-xl justify-center gap-2 px-4" style={{ gridTemplateColumns: `repeat(${PHOTOS.length}, minmax(0, 4.75rem))` }}>
          {PHOTOS.map((m, i) => (
            <button key={m.name} type="button" onClick={() => go(i)} aria-label={`Show ${m.name}`} aria-current={i === index}
              className={`relative aspect-[3/4] cursor-pointer overflow-hidden border bg-neutral-800 p-0 transition hover:-translate-y-1 ${i === index ? "border-white" : "border-white/15 opacity-55 hover:opacity-100"}`}>
              <Picture model={m} className={`h-full w-full ${m.photo ? "object-cover" : "object-contain p-1"}`} />
              <span className={`${mono} absolute left-1 top-1 text-[12px] text-white`}>{pad(i + 1)}</span>
            </button>
          ))}
        </div>
      </section>
      <AnimatePresence>{full && <Lightbox index={index} go={(i) => go(i, true)} close={() => setFull(false)} />}</AnimatePresence>
    </MotionConfig>
  );
}

function Lightbox({ index, go, close }: { index: number; go: (i: number) => void; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const model = PHOTOS[index];
  // A modal dialog traps focus, closes on Esc and returns focus afterwards.
  useEffect(() => {
    const d = dialog.current!;
    d.showModal();
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = ""; d.close(); };
  }, []);
  return (
    <motion.dialog ref={dialog} aria-label={model.name} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onCancel={(e) => { e.preventDefault(); close(); }}
      onKeyDown={(e) => { if (e.key === "ArrowLeft") go(index - 1); if (e.key === "ArrowRight") go(index + 1); }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden border-0 bg-[#0b0b0c] p-0 text-white">
      <motion.div key={index} drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.5}
        onDragEnd={(_, info) => { if (Math.abs(info.offset.x) > 60) go(clamp(index - Math.sign(info.offset.x))); }}
        initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="absolute inset-0 touch-none cursor-grab">
        <Picture model={model} className="pointer-events-none h-full w-full select-none object-contain px-3 py-20" />
      </motion.div>
      <button type="button" onClick={close} aria-label="Close full screen" className={`${arrow} absolute right-4 top-4`}>×</button>
      <button type="button" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous model" className={`${arrow} absolute bottom-4 left-4`}>←</button>
      <button type="button" onClick={() => go(index + 1)} disabled={index === LAST} aria-label="Next model" className={`${arrow} absolute bottom-4 right-4`}>→</button>
      <p className={`${mono} pointer-events-none absolute inset-x-20 bottom-4 text-center text-[13px] leading-relaxed text-neutral-300`}>
        {pad(index + 1)} / {pad(PHOTOS.length)}<br />{model.name}{!model.photo && " · mockup"}
      </p>
    </motion.dialog>
  );
}
