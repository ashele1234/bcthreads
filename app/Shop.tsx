/* eslint-disable @next/next/no-img-element */
import { SHOP } from "./config";

export default function Shop() {
  return (
    <section id="shop" className="section" aria-labelledby="shop-title">
      <h2 id="shop-title">Shop</h2>
      <ul className="products">
        <li>
          <img src="/front.webp" alt="Eko Polo, front" width={1306} height={1486} loading="lazy" />
          <h3>Eko Polo</h3>
          <p>Black polo with City of Hustle on the front and Made in Lagos on the back.</p>
          <p className="cost">{SHOP.price} · {SHOP.sizes.join(", ")}</p>
          <a className="button" href="#order">Choose size</a>
        </li>
        <li>
          <h3>Eko Tank Top</h3>
          <p>Black tank with the BC Threads mark and a stadium graphic along the hem.</p>
          <p className="soon">Coming soon</p>
          <a className="button plain" href={SHOP.instagram.url} target="_blank" rel="noreferrer">Follow for the drop</a>
        </li>
      </ul>
    </section>
  );
}
