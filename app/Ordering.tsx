import { SHOP } from "./config";
import Help from "./Help";

export default function Ordering() {
  return (
    <>
      <section className="section" aria-labelledby="how-title">
        <h2 id="how-title">How to order</h2>
        <ol className="steps">
          <li><b>Choose your size</b><span>{SHOP.sizes.join(", ")}</span></li>
          <li><b>Pay on this page</b><span>Choose your state, enter your details and pay with Paystack.</span></li>
          <li><b>Get your polo</b><span>{SHOP.delivery}.</span></li>
        </ol>
        <a className="button" href="#order">Order the Eko Polo</a>
      </section>
      <Help />
      <footer className="foot">
        <p><b>BC Threads</b> Lagos, Nigeria.</p>
        <nav aria-label="Policies">
          <a href="/privacy">Privacy</a><a href="/returns">Returns</a><a href="/terms">Terms</a>
        </nav>
        <p>© 2026 BC Threads</p>
      </footer>
    </>
  );
}
