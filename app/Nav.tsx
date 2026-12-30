"use client";
import { useEffect, useState } from "react";
import { PHOTOS } from "./lookbook";
import { cart, useCart } from "./cart";

const icon = {
  shop: "M5 8h14l-1 12H6L5 8Zm4 0V6a3 3 0 0 1 6 0v2",
  details: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13Zm4.7-1.8L20 20",
  lookbook: "M4 5h16v14H4V5Zm0 11 5-5 4 4 3-3 4 4",
  about: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-10v5m0-8.5v.01",
  faq: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-2.5-11.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7m0 3v.01",
  contact: "M4 6h16v12H4V6Zm0 1 8 6 8-6",
};

// The phone bar holds five: Lookbook takes Details' place once there are photos.
const LINKS = [
  { id: "shop", label: "Shop", phone: true },
  { id: "details", label: "Details", phone: PHOTOS.length === 0 },
  ...(PHOTOS.length ? [{ id: "lookbook", label: "Lookbook", phone: true }] : []),
  { id: "about", label: "About", phone: true },
  { id: "faq", label: "FAQ", phone: true },
  { id: "contact", label: "Contact", phone: true },
] as { id: keyof typeof icon; label: string; phone: boolean }[];

/** Links along the top on wide screens, a tab bar along the bottom on phones. */
export default function Nav() {
  const [current, setCurrent] = useState("");
  const { count } = useCart();

  useEffect(() => {
    const update = () => {
      let id = "";
      for (const l of LINKS) {
        const top = document.getElementById(l.id)?.getBoundingClientRect().top;
        if (top !== undefined && top < innerHeight * 0.4) id = l.id;
      }
      // The last section is short, so mark it at the very bottom.
      if (scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 4) {
        const asked = location.hash.slice(1);
        id = LINKS.some((l) => l.id === asked && document.getElementById(asked)!.getBoundingClientRect().top >= 0) ? asked : "contact";
      }
      setCurrent(id);
    };
    update();
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    return () => { removeEventListener("scroll", update); removeEventListener("resize", update); };
  }, []);

  return (
    <>
      <header>
        <a className="home" href="#top" aria-label="BC Threads, back to top">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="" width={384} height={418} />
        </a>
        <nav aria-label="Page">
          {LINKS.map((l) => <a key={l.id} className="wide" href={`#${l.id}`} aria-current={current === l.id ? "location" : undefined}>{l.label}</a>)}
          {count > 0 && <button type="button" className="bag" aria-haspopup="dialog" onClick={cart.open}>Bag ({count})</button>}
          <a className="pill" href="#order">Order</a>
        </nav>
      </header>
      <nav className="tabs" aria-label="Sections">
        {LINKS.filter((l) => l.phone).map((l) => (
          <a key={l.id} href={`#${l.id}`} aria-current={current === l.id ? "location" : undefined}>
            <svg viewBox="0 0 24 24" aria-hidden><path d={icon[l.id]} /></svg>
            {l.label}
          </a>
        ))}
      </nav>
    </>
  );
}
