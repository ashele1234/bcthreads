"use client";
import { useEffect, useRef, useState } from "react";

// Each step is a camera position on the shirt: how close (zoom), where (fx, fy as parts of the picture) and which side (turn).
const STEPS = [
  { title: "The Eko Polo", note: "Black body, white collar. Scroll to look closer.", zoom: 1, fx: 0.5, fy: 0.5, turn: 0 },
  { title: "BC Threads mark", note: "Needle and thread lettering on the chest.", zoom: 2.5, fx: 0.35, fy: 0.32, turn: 0 },
  { title: "City of Hustle", note: "Across the front, signed Est. 1967.", zoom: 2, fx: 0.52, fy: 0.51, turn: 0 },
  { title: "Bridge panel", note: "Grey cable bridge running up the side.", zoom: 2.1, fx: 0.33, fy: 0.74, turn: 0 },
  { title: "Made in Lagos", note: "Script across the shoulders.", zoom: 1.9, fx: 0.5, fy: 0.22, turn: 180 },
];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export default function Story() {
  const section = useRef<HTMLElement>(null);
  const camera = useRef<HTMLDivElement>(null);
  const shirt = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const draw = () => {
      frame = 0;
      const box = section.current!.getBoundingClientRect();
      const pin = section.current!.firstElementChild as HTMLElement;
      const top = parseFloat(getComputedStyle(pin).top) || 0;
      const p = Math.min(1, Math.max(0, (top - box.top) / (box.height - pin.offsetHeight))) * (STEPS.length - 1);
      const i = Math.min(STEPS.length - 2, Math.floor(p));
      // Rest on each step while the words are read, then move.
      let t = Math.min(1, Math.max(0, (p - i - 0.3) / 0.4));
      t = still.matches ? Math.round(t) : t * t * (3 - 2 * t);
      const a = STEPS[i], b = STEPS[i + 1];
      const zoom = mix(a.zoom, b.zoom, t);
      camera.current!.style.transform = `translate(${(0.5 - mix(a.fx, b.fx, t)) * zoom * 100}%, ${(0.5 - mix(a.fy, b.fy, t)) * zoom * 100}%) scale(${zoom})`;
      shirt.current!.style.transform = `rotateY(${mix(a.turn, b.turn, t)}deg)`;
      setStep(Math.round(i + t));
    };
    const ask = () => { frame ||= requestAnimationFrame(draw); };
    draw();
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", ask);
    return () => { removeEventListener("scroll", ask); removeEventListener("resize", ask); cancelAnimationFrame(frame); };
  }, []);

  return (
    <section id="details" ref={section} className="story" aria-labelledby="details-title">
      <div className="story-pin">
        <h2 id="details-title">The details</h2>
        <div className="story-view">
          <div className="story-camera" ref={camera}>
            <div className="story-shirt" ref={shirt}>
              <img src="/front.webp" alt="Front of the Eko Polo" width="1306" height="1486" />
              <img src="/back.webp" alt="Back of the Eko Polo" width="1306" height="1486" />
            </div>
          </div>
        </div>
        <div className="story-words">
          <ol>
            {STEPS.map((s, i) => (
              <li key={s.title} className={i === step ? "on" : undefined}>
                <h3>{s.title}</h3>
                <p>{s.note}</p>
              </li>
            ))}
          </ol>
          <a className={step === STEPS.length - 1 ? "buy" : "skip"} href="#order">{step === STEPS.length - 1 ? "Choose your size" : "Skip to order"}</a>
        </div>
      </div>
    </section>
  );
}
