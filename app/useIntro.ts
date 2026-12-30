"use client";
import { RefObject, useEffect, useState } from "react";

const WIPE = "cubic-bezier(.7,0,.3,1)";

/** Opening sequence: pixel loader, slice wipe, then the page settles in. Skipped for reduced motion. */
export function useIntro(stage: RefObject<HTMLElement | null>) {
  const [intro, setIntro] = useState(true);

  useEffect(() => {
    const root = stage.current;
    if (!root) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setIntro(false); return; }

    let cancelled = false;
    const timers: number[] = [];
    const anims: Animation[] = [];
    const slices: HTMLElement[] = [];
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));
    const all = (q: string) => Array.from(root.querySelectorAll<HTMLElement>(q));
    const play = (el: HTMLElement | null, frames: Keyframe[], opts: KeyframeAnimationOptions) => {
      if (el) anims.push(el.animate(frames, { fill: "backwards", ...opts }));
    };
    // Never leave the loader up if something stalls.
    later(() => { cancelled = true; setIntro(false); }, 5000);

    const image = (src: string) => new Promise<void>((done) => {
      const i = new Image(); i.onload = i.onerror = () => done(); i.src = src;
    });
    const wait = (ms: number) => new Promise<void>((done) => later(done, ms));

    const run = async () => {
      await Promise.all([image("/front.webp"), image("/back.webp"), document.fonts.ready, wait(600)]);
      if (cancelled) return;
      play(root.querySelector(".loader u"), [{ transform: "scaleX(.8)" }, { transform: "scaleX(1)" }], { duration: 90, fill: "forwards" });
      await wait(90);
      if (cancelled) return;

      // T: loader word and bar fade, strips slide out sideways
      for (const el of all(".loader b, .loader u")) play(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 70, fill: "forwards" });
      all(".loader i").forEach((strip, i) =>
        play(strip, [{ transform: "translateX(0)" }, { transform: `translateX(${i % 2 ? 104 : -104}%)` }],
          { duration: 260, delay: Math.random() * 170, easing: WIPE, fill: "both" }));

      // Wordmark arrives in six glitching slices
      const word = root.querySelector<HTMLElement>(".word");
      const solid = word?.querySelector<HTMLElement>("span");
      if (word && solid) {
        for (let j = 0; j < 6; j++) {
          const slice = solid.cloneNode(true) as HTMLElement;
          slice.className = "slice";
          slice.style.clipPath = `inset(${(j / 6) * 100}% 0 ${((5 - j) / 6) * 100}% 0)`;
          word.append(slice);
          slices.push(slice);
          const d = (j % 2 ? 1 : -1) * (40 + Math.random() * 90);
          play(slice,
            [{ opacity: 0, transform: `translateX(${d}px)` }, { opacity: 1, transform: `translateX(${-d * 0.25}px)`, offset: 0.6 }, { opacity: 1, transform: "none" }],
            { duration: 360, delay: 60, easing: "steps(5)", fill: "both" });
        }
        play(solid, [{ opacity: 0 }, { opacity: 0 }], { duration: 440 });
        later(() => slices.forEach((s) => s.remove()), 520);
      }

      // Shirt flashes in, chevrons slide in from the sides
      play(root.querySelector(".slot"), [{ opacity: 0, filter: "brightness(1.9) contrast(.6)" }, { opacity: 1, filter: "brightness(1) contrast(1)" }],
        { duration: 420, delay: 120, easing: "cubic-bezier(.2,.7,.2,1)" });
      ([[".chev-b", -420, 180], [".chev-a", 420, 240]] as const).forEach(([q, x, delay]) =>
        play(root.querySelector(q), [{ transform: `translateX(${x}px)` }, { transform: "none" }], { duration: 520, delay, easing: "cubic-bezier(.2,.8,.2,1)" }));

      // Everything else settles in order
      ["header", ".tabs", ".sides", ".hint", ".card"].flatMap(all).forEach((el, i) => {
        const y = el.matches(".card, .hint") ? 14 : 8;
        play(el, [{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: "none" }],
          { duration: 900, delay: 360 + i * 55, easing: "cubic-bezier(.16,.84,.24,1)" });
      });

      later(() => setIntro(false), 700);
    };
    run();

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
      anims.forEach((a) => a.cancel());
      slices.forEach((s) => s.remove());
    };
  }, [stage]);

  return intro;
}
