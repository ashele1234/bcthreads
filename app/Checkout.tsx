"use client";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { SHOP } from "./config";
import { cart, useCart, useShop } from "./cart";
import { ABROAD, STATES, naira, productOf, subtotalOf } from "./shared";

type Popup = {
  resumeTransaction(accessCode: string, callbacks: { onSuccess(t: { reference: string }): void; onCancel(): void; onError(e: { message: string }): void }): void;
};
declare global {
  interface Window { PaystackPop?: new () => Popup }
}

let script: Promise<void> | null = null;
const loadPaystack = () =>
  (script ??= new Promise<void>((done, fail) => {
    if (window.PaystackPop) return done();
    const el = document.createElement("script");
    el.src = "https://js.paystack.co/v2/inline.js";
    el.onload = () => done();
    el.onerror = () => { script = null; el.remove(); fail(new Error("We couldn't load Paystack. Check your connection and try again.")); };
    document.head.append(el);
  }));

const send = async <T,>(path: string, body: unknown): Promise<T> => {
  const res = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? "We couldn't start the payment. Try again.");
  return data;
};

type Result = { state: "checking" | "paid" | "pending" | "failed" | "unknown"; reference: string };
type Quote = { subtotal: number; discount: number; delivery: number | null; total: number };

const COPY: Record<Result["state"], [string, string]> = {
  checking: ["Confirming your payment", "This takes a few seconds."],
  paid: ["Order received", `Your payment went through. ${SHOP.delivery}. Keep your reference.`],
  pending: ["Payment still processing", "Don't pay again. Check again in a minute."],
  failed: ["Payment not completed", "Paystack did not confirm this payment. You can try again."],
  unknown: ["We couldn't confirm yet", `Don't pay again if you were charged. Check again, or call ${SHOP.phoneLabel} with your reference.`],
};

/** Bag, delivery details, Paystack popup and confirmation, all on this page. */
export default function Checkout() {
  const { items, open } = useCart();
  const shop = useShop(open);
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState("");
  const [typed, setTyped] = useState("");
  const [code, setCode] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [codeError, setCodeError] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [paying, setPaying] = useState(false);
  const show = !paying && (open || result !== null);

  const confirm = async (reference: string) => {
    setResult({ state: "checking", reference });
    try {
      const res = await fetch(`/api/verify?reference=${encodeURIComponent(reference)}`);
      const data = (await res.json()) as { state?: Result["state"] };
      if (res.ok && data.state === "paid") cart.clear();
      setResult({ state: res.ok && data.state ? data.state : "unknown", reference });
    } catch {
      setResult({ state: "unknown", reference });
    }
  };

  // Coming back from a bank page: Paystack adds ?reference= to the address.
  useEffect(() => {
    const reference = new URLSearchParams(location.search).get("reference");
    if (!reference) return;
    history.replaceState(null, "", location.pathname);
    confirm(reference);
  }, []);

  useEffect(() => {
    const d = dialog.current!;
    if (show && !d.open) d.showModal();
    if (!show && d.open) d.close();
    if (open) loadPaystack().catch(() => {});
  }, [show, open]);

  // The server works out discounts and delivery, so ask it whenever the order changes.
  useEffect(() => {
    if (!open || !items.length) return;
    let stale = false;
    setQuote(null);
    send<Quote>("/api/quote", { items, state, code })
      .then((q) => !stale && setQuote(q))
      .catch((e: Error) => { if (stale) return; if (code) { setCodeError(e.message); setCode(""); } });
    return () => { stale = true; };
  }, [open, items, state, code]);

  const close = () => { setResult(null); setError(""); cart.close(); };
  const subtotal = subtotalOf(items);
  const delivery = quote ? quote.delivery : state && state !== ABROAD ? shop.fees[state] ?? null : null;
  const total = quote ? quote.total : subtotal + (delivery ?? 0);

  const pay = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const details = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true); setError("");
    try {
      const { accessCode, reference } = await send<{ accessCode: string; reference: string }>("/api/checkout", { ...details, items, state, code, total });
      await loadPaystack();
      flushSync(() => setPaying(true)); // close our dialog first so Paystack's window is on top
      new window.PaystackPop!().resumeTransaction(accessCode, {
        onSuccess: (t) => { setPaying(false); confirm(t.reference); },
        onCancel: () => { setPaying(false); setError("Payment cancelled. You have not been charged."); send("/api/cancel", { reference }).catch(() => {}); },
        onError: (e) => { setPaying(false); setError(e.message || "Paystack could not open. Try again."); },
      });
    } catch (e) {
      setPaying(false);
      setError(e instanceof TypeError ? "We couldn't reach the payment service. Try again." : (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog ref={dialog} className="checkout" aria-labelledby="checkout-title"
      onClose={() => { if (!paying && !dialog.current?.open) close(); }}>
      <button type="button" className="x" aria-label="Close" onClick={close}>×</button>
      {result ? (
        <div role="status">
          <h2 id="checkout-title">{COPY[result.state][0]}</h2>
          <p>{COPY[result.state][1]}</p>
          <p className="ref">Reference <b>{result.reference}</b></p>
          {(result.state === "pending" || result.state === "unknown") && (
            <button type="button" className="buy" onClick={() => confirm(result.reference)}>Check again</button>
          )}
          {result.state !== "checking" && (
            <button type="button" className="buy" onClick={close}>{result.state === "failed" ? "Back to the shop" : "Done"}</button>
          )}
        </div>
      ) : !items.length ? (
        <div>
          <h2 id="checkout-title">Your bag is empty</h2>
          <a className="buy" href="#order" onClick={close}>Choose a size</a>
        </div>
      ) : (
        <form onSubmit={pay}>
          <h2 id="checkout-title">Your order</h2>
          <ul className="lines">
            {items.map((i) => (
              <li key={i.product + i.size}>
                <span><b>{productOf(i.product)!.name}</b>Size {i.size} · {naira(productOf(i.product)!.price)}</span>
                <span className="qty">
                  <button type="button" aria-label={i.qty === 1 ? `Remove size ${i.size}` : `One fewer size ${i.size}`} onClick={() => cart.setQty(i, i.qty - 1)}>−</button>
                  <output aria-label={`Quantity of size ${i.size}`}>{i.qty}</output>
                  <button type="button" aria-label={`One more size ${i.size}`} disabled={i.qty >= 10} onClick={() => cart.setQty(i, i.qty + 1)}>+</button>
                </span>
              </li>
            ))}
          </ul>
          <label>State<select name="state" required value={state} onChange={(e) => setState(e.target.value)}>
            <option value="" disabled>Choose your state</option>
            {STATES.map((s) => <option key={s}>{s}</option>)}
          </select></label>
          <div className="code">
            <label htmlFor="code">Discount code</label>
            <div>
              <input id="code" value={typed} maxLength={20} autoCapitalize="characters" onChange={(e) => setTyped(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); setCodeError(""); setCode(typed.trim()); } }} />
              <button type="button" onClick={() => { setCodeError(""); setCode(typed.trim()); }}>Apply</button>
            </div>
            {codeError && <p className="error" role="alert">{codeError}</p>}
          </div>
          <dl className="sum">
            <div><dt>Items</dt><dd>{naira(subtotal)}</dd></div>
            {quote && quote.discount > 0 && <div><dt>Discount</dt><dd>−{naira(quote.discount)}</dd></div>}
            <div><dt>Delivery</dt><dd>{!state ? "Choose a state" : delivery === null ? "Not included" : delivery === 0 ? "Free" : naira(delivery)}</dd></div>
            <div className="total"><dt>Total today</dt><dd>{naira(total)}</dd></div>
          </dl>
          {state && delivery === null && <p className="small">We&apos;ll contact you with the delivery fee. You pay it only if you agree.</p>}
          <label>Full name<input name="name" autoComplete="name" required minLength={2} maxLength={80} /></label>
          <label>Email<input name="email" type="email" autoComplete="email" required maxLength={120} /></label>
          <label>Phone<input name="phone" type="tel" autoComplete="tel" required minLength={7} maxLength={20} pattern="\+?[0-9 \-]+" /></label>
          <label>Delivery address<textarea name="address" autoComplete="street-address" required minLength={8} maxLength={300} rows={3} placeholder="House number, street, area, city" /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="buy" disabled={busy || (!!code && !quote)}>{busy ? "Opening Paystack…" : `Pay ${naira(total)}`}</button>
          <p className="small">By paying you agree to our <a href="/terms" target="_blank">terms</a> and <a href="/privacy" target="_blank">privacy notice</a>. Paystack handles the payment, so we don&apos;t see your card details.</p>
        </form>
      )}
    </dialog>
  );
}
