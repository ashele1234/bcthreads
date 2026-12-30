"use client";
import { useEffect, useRef, useState } from "react";
import { SHOP } from "./config";
import { useReveal } from "./useReveal";
import { useIntro } from "./useIntro";
import Loader from "./Loader";
import Nav from "./Nav";
import Checkout from "./Checkout";
import { cart, useShop } from "./cart";
import { PRODUCTS } from "./config";
import SizeGuide from "./SizeGuide";

type Piece = { name: string; box: [number, number, number, number]; lines: string[]; dot?: [number, number] };
const at = (x: number, y: number): [number, number] => [(x - 456) / 527, (y - 190) / 600];
// Boxes are [x1, x2, y1, y2] as fractions of the shirt image.
const px = (x1: number, x2: number, y1: number, y2: number): Piece["box"] =>
  [(x1 - 456) / 527, (x2 - 456) / 527, (y1 - 190) / 600, (y2 - 190) / 600];
const WHOLE: Piece = { name: "Eko Polo", box: px(550, 890, 200, 785), lines: ["Black body, white trim", "City of Hustle on the front", "Made in Lagos on the back"] };
const FRONT: Piece[] = [
  { name: "Collar", dot: at(762, 250), box: px(643, 798, 196, 307), lines: ["White contrast collar", "Two black buttons", "BC Threads neck label"] },
  { name: "Chest logo", dot: at(632, 428), box: px(592, 671, 338, 418), lines: ["BC Threads mark", "Needle and thread lettering", "Placed on the chest"] },
  { name: "The figure", dot: at(808, 340), box: px(778, 836, 330, 418), lines: ["White line artwork", "Robed figure with a staff", "Sits opposite the logo"] },
  { name: "City of Hustle", dot: at(792, 540), box: px(592, 859, 455, 535), lines: ["City of Hustle lettering", "Signed Est. 1967", "Across the front"] },
  { name: "Lagos patch", dot: at(915, 418), box: px(881, 955, 370, 462), lines: ["Stacked block letters", "On the sleeve", "Black and white"] },
  { name: "Number 01", dot: at(506, 418), box: px(462, 547, 370, 462), lines: ["Bold block numerals", "On the sleeve", "Striped cuff below"] },
  { name: "Bridge panel", dot: at(598, 660), box: px(550, 645, 513, 755), lines: ["Cable bridge graphic", "Runs up the side", "Grey on black"] },
  WHOLE,
];
const BACK: Piece[] = [
  { name: "Made in Lagos", dot: at(715, 360), box: px(568, 862, 278, 345), lines: ["Script lettering", "Across the upper back", "White on black"] },
  WHOLE,
];

export default function Hero({ children }: { children: React.ReactNode }) {
  const [back, setBack] = useState(false);
  const [size, setSize] = useState("");
  const [warn, setWarn] = useState(false);
  const [added, setAdded] = useState("");
  const shop = useShop();
  const polo = PRODUCTS[0];
  const buy = (now: boolean) => {
    if (!size) return setWarn(true);
    if (!now || !cart.has(polo.id, size)) cart.add(polo.id, size);
    if (now) cart.open();
    else setAdded(`Size ${size} added to your bag.`);
  };
  const [spec, setSpec] = useState<Piece | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const stage = useRef<HTMLElement>(null);
  const intro = useIntro(stage);
  const { canvas, api } = useReveal(back);

  const close = () => { setSpec(null); opener.current?.focus(); };
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape" && spec) close(); };
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [spec]);

  const local = (e: React.MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height] as const;
  };
  const paint = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === "mouse" || e.buttons) api.current.stamp(...local(e));
  };
  return (
    <main ref={stage}>
      <Nav />

      <div id="top" className="hero">
        <div className="word" aria-hidden>
          <span>BC THREADS</span>
        </div>

        <section className="show" aria-label="Eko Polo preview">
          <div className="slot">
            <div className="shirt" onPointerMove={paint} onPointerDown={paint} onPointerUp={() => api.current.lift()}
              onPointerCancel={() => api.current.lift()} onPointerLeave={() => api.current.lift()}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={back ? "/back.webp" : "/front.webp"} width={1306} height={1486} draggable={false}
                alt={back ? "Back of the Eko Polo with Made in Lagos in script" : "Front of the Eko Polo with BC Threads logo and City of Hustle, Est. 1967"} />
              <canvas ref={canvas} aria-hidden />
              {(back ? BACK : FRONT).filter((p) => p.dot).map((p) => (
                <button key={p.name} type="button" className="dot" aria-label={`About: ${p.name}`} aria-expanded={spec === p}
                  style={{ left: `${p.dot![0] * 100}%`, top: `${p.dot![1] * 100}%` }}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => { opener.current = e.currentTarget; setSpec(spec === p ? null : p); }} />
              ))}
            </div>
          </div>
          {spec && (
            <div className="spec" role="dialog" aria-labelledby="spec-name">
              <h2 id="spec-name">{spec.name}</h2>
              <ul>{spec.lines.map((l) => <li key={l}>{l}</li>)}</ul>
              <button type="button" aria-label="Close" onClick={close}>×</button>
            </div>
          )}
          <div className="sides" role="group" aria-label="Shirt side">
            <button type="button" aria-pressed={!back} onClick={() => { setBack(false); setSpec(null); }}>Front</button>
            <button type="button" aria-pressed={back} onClick={() => { setBack(true); setSpec(null); }}>Back</button>
          </div>
          <p className="hint">Drag sideways across the shirt to see the other side. Tap a dot for details.</p>
        </section>

        <section id="order" className="card" aria-labelledby="order-title">
          <p className="eyebrow">Eko Polo · Made in Lagos</p>
          <h1 id="order-title">City of Hustle.<br />Worn on your chest.</h1>
          <p className="price">{SHOP.price}</p>
          <fieldset aria-describedby="order-note">
            <legend>Size</legend>
            <div>
              {SHOP.sizes.map((s) => (
                <label key={s}>
                  <input type="radio" name="size" value={s} checked={size === s} disabled={shop.soldOut(polo.id, s)} onChange={() => { setSize(s); setWarn(false); setAdded(""); }} />
                  <span>{s}{shop.soldOut(polo.id, s) && <small>Sold out</small>}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="actions">
            <button type="button" className="buy second" onClick={() => buy(false)}>Add to bag</button>
            <button type="button" className="buy" aria-haspopup="dialog" onClick={() => buy(true)}>Order now</button>
          </div>
          <p id="order-note" className="note" role="status">{warn ? "Choose a size first." : added || SHOP.delivery}</p>
          <SizeGuide chart={shop.chart} />
        </section>
      </div>

      {children}

      <Checkout />
      {intro && <Loader />}
    </main>
  );
}
