"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Carousel from "./Carousel";

const mono = "[font-family:var(--f-mono),monospace] uppercase tracking-[0.18em]";
const word = "[font-family:var(--f-word),sans-serif] font-black [font-stretch:125%]";

export default function Collection() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia(root);
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from("[data-enter]", { opacity: 0, y: 28, duration: 0.9, ease: "power3.out", stagger: 0.12 });
      gsap.utils.toArray<HTMLElement>("[data-scroll]").forEach((el) => {
        gsap.from(el, { opacity: 0.1, x: -50, ease: "none", scrollTrigger: { trigger: el, start: "top 98%", end: "top 75%", scrub: true } });
      });
    });
    return () => mm.revert();
  }, []);

  return (
    <section id="collection" ref={root} className="pt-16 overflow-x-clip bg-[#0b0b0c] pb-10 text-white">
      <div data-enter className="px-4 pb-4 text-center">
        <h2 className={`${word} m-0 text-3xl sm:text-5xl`}>EKO POLO</h2>
        <p className={`${mono} m-0 mt-2 text-[13px] text-neutral-400`}>Five ways to wear it</p>
      </div>
      <Carousel />
    </section>
  );
}
