"use client";
import { useEffect, useState } from "react";
import { PRODUCTS } from "../config";
import { STATES, ABROAD, key, naira } from "../shared";

type Order = { ref: string; created_at: number; status: string; sent_at: number | null; total: number; delivery_fee: number | null; code: string | null;
  name: string; email: string; phone: string; address: string; state: string; items: string };
type Data = { orders: Order[]; stock: Record<string, number>; fees: Record<string, number>; chart: Record<string, { chest: number | null; length: number | null }>; codes: Record<string, number>; emailOn: boolean };

const num = (v: string) => (v.trim() === "" ? null : Number(v));

/** Private page for the shop owner: orders, stock, delivery fees, size chart and discount codes. */
export default function Admin() {
  const [password, setPassword] = useState("");
  const [data, setData] = useState<Data | null>(null);
  const [message, setMessage] = useState("");

  const call = async (path: string, init: RequestInit = {}, pass = password) => {
    const res = await fetch(`/api/admin/${path}`, { ...init, headers: { authorization: `Bearer ${encodeURIComponent(pass)}`, "content-type": "application/json" } });
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) throw new Error(body.error ?? "Something went wrong. Try again.");
    return body;
  };
  const load = async (pass = password) => {
    try {
      setData((await call("data", {}, pass)) as unknown as Data);
      setPassword(pass);
      try { sessionStorage.setItem("bc-admin", pass); } catch {}
    } catch (e) { setMessage((e as Error).message); }
  };
  useEffect(() => {
    try { const saved = sessionStorage.getItem("bc-admin"); if (saved) load(saved); } catch {}
  }, []);

  const act = async (path: string, body: unknown, done: string) => {
    setMessage("Saving…");
    try { await call(path, { method: "POST", body: JSON.stringify(body) }); await load(); setMessage(done); }
    catch (e) { setMessage((e as Error).message); }
  };

  const save = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const stock: Record<string, number | null> = {}, fees: Record<string, number> = {}, codes: Record<string, number> = {};
    const chart: Data["chart"] = {};
    const value = (name: string) => (form.elements.namedItem(name) as HTMLInputElement | HTMLTextAreaElement).value;
    for (const p of PRODUCTS)
      for (const s of p.sizes) {
        const k = key(p.id, s), now = num(value(`stock ${k}`));
        // Send only boxes you changed, so sales made meanwhile aren't overwritten.
        if (now !== (data!.stock[k] ?? null)) stock[k] = now;
        chart[s] = { chest: num(value(`chest ${s}`)), length: num(value(`length ${s}`)) };
      }
    for (const s of STATES) if (s !== ABROAD) { const fee = num(value(`fee ${s}`)); if (fee !== null) fees[s] = fee; }
    for (const line of value("codes").split("\n").filter((l) => l.trim())) {
      const [code, percent] = line.trim().split(/\s+/);
      const n = Number(percent?.replace("%", ""));
      if (!/^[A-Za-z0-9]{3,20}$/.test(code) || !(n >= 1 && n <= 90)) return setMessage(`Check this discount line: "${line}". Write a code, a space, then 1 to 90.`);
      codes[code.toUpperCase()] = Math.round(n);
    }
    act("settings", { stock, fees, chart, codes }, "Saved.");
  };

  if (!data)
    return (
      <main className="policy">
        <h1>Owner sign in</h1>
        <form className="admin" onSubmit={(e) => { e.preventDefault(); load(String(new FormData(e.currentTarget).get("password"))); }}>
          <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
          <button className="buy">Sign in</button>
          <p role="status">{message}</p>
        </form>
      </main>
    );

  const paid = data.orders.filter((o) => o.status === "paid");
  const unpaid = data.orders.filter((o) => o.status !== "paid");
  const card = (o: Order) => (
    <li key={o.ref}>
      <b>{o.name} · {naira(o.total)}</b>
      <span>{(JSON.parse(o.items) as { product: string; size: string; qty: number }[]).map((i) => `${i.qty} × ${i.size}`).join(", ")} · {new Date(o.created_at).toLocaleString("en-NG")}</span>
      <span>{o.phone} · {o.email}</span>
      <span>{o.address}, {o.state}</span>
      <span>{o.delivery_fee === null ? "Delivery fee NOT paid: contact buyer" : `Delivery paid: ${naira(o.delivery_fee)}`}{o.code ? ` · Code ${o.code}` : ""}</span>
      <span>{o.ref}</span>
      {o.status === "paid" ? (
        <button type="button" onClick={() => act("sent", { reference: o.ref, sent: !o.sent_at }, "Updated.")}>{o.sent_at ? "Sent. Undo" : "Mark as sent"}</button>
      ) : (
        <button type="button" onClick={() => act("check", { reference: o.ref }, "Checked with Paystack.")}>Check payment</button>
      )}
    </li>
  );

  return (
    <main className="policy">
      <a className="back" href="/">← Back to the shop</a>
      <h1>Orders</h1>
      <p role="status" className="updated">{message || (data.emailOn ? "Email alerts are on." : "Email alerts are off. See the README.")}</p>
      <button type="button" className="buy" onClick={() => load()}>Refresh</button>
      {Object.values(data.stock).some((n) => n < 0) && <p className="error">A size sold more than you had. Check stock below and contact the latest buyer.</p>}
      <ul className="orders">{paid.length ? paid.map(card) : <li>No paid orders yet.</li>}</ul>
      {unpaid.length > 0 && <details><summary>Not paid ({unpaid.length})</summary><ul className="orders">{unpaid.map(card)}</ul></details>}

      <form className="admin" onSubmit={save} key={JSON.stringify([data.stock, data.fees, data.chart, data.codes])}>
        <h2>Stock</h2>
        <p>Pieces left of each size. Leave empty for no limit. 0 shows Sold out.</p>
        <div className="grid">
          {PRODUCTS.flatMap((p) => p.sizes.map((s) => (
            <label key={key(p.id, s)}>{p.name} {s}<input name={`stock ${key(p.id, s)}`} type="number" step="1" defaultValue={data.stock[key(p.id, s)] ?? ""} /></label>
          )))}
        </div>
        <h2>Size chart (cm)</h2>
        <div className="grid">
          {PRODUCTS[0].sizes.flatMap((s) => (["chest", "length"] as const).map((m) => (
            <label key={s + m}>{s} {m}<input name={`${m} ${s}`} type="number" min="1" step="0.5" defaultValue={data.chart[s]?.[m] ?? ""} /></label>
          )))}
        </div>
        <h2>Delivery fees (₦)</h2>
        <p>Empty means the fee isn&apos;t charged at checkout and you arrange it with the buyer. 0 means free.</p>
        <div className="grid">
          {STATES.filter((s) => s !== ABROAD).map((s) => <label key={s}>{s}<input name={`fee ${s}`} type="number" min="0" step="1" defaultValue={data.fees[s] ?? ""} /></label>)}
        </div>
        <h2>Discount codes</h2>
        <label>One per line: code, space, percent off<textarea name="codes" rows={4} defaultValue={Object.entries(data.codes).map(([c, p]) => `${c} ${p}`).join("\n")} /></label>
        <button className="buy">Save changes</button>
        <p role="status">{message}</p>
      </form>
    </main>
  );
}
