import { PRODUCTS } from "../app/config";
import { ABROAD, STATES, key, naira, productOf, subtotalOf, type Item } from "../app/shared";
import { available, findOrder, markPaid, reserve, setting, setup, type DB, type Order } from "./store";

export type Env = {
  PAYSTACK_SECRET_KEY?: string;
  ADMIN_PASSWORD?: string;
  RESEND_API_KEY?: string; // optional: email alerts
  ORDER_EMAIL?: string;
  ORDER_FROM?: string;
  DB: DB;
  ASSETS: { fetch(request: Request): Promise<Response> };
};
type Ctx = { waitUntil(p: Promise<unknown>): void };
type Input = Record<string, unknown>;

const API = "https://api.paystack.co/transaction";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

/** An error whose message is safe to show to the person. */
class Problem extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

const text = (value: unknown, min: number, max: number) => {
  const s = typeof value === "string" ? value.trim() : "";
  return s.length >= min && s.length <= max ? s : null;
};
const whole = (value: unknown, max: number) => Number.isInteger(value) && (value as number) >= 0 && (value as number) <= max;

async function paystack(env: Env, path: string, init?: RequestInit) {
  if (!env.PAYSTACK_SECRET_KEY) throw new Problem("Payments are not set up yet.", 503);
  const res = await fetch(API + path, {
    ...init,
    headers: { authorization: `Bearer ${env.PAYSTACK_SECRET_KEY}`, "content-type": "application/json" },
  });
  const body = (await res.json()) as { status?: boolean; message?: string; data?: any };
  if (!res.ok || !body.status) throw new Error(body.message ?? `Paystack returned ${res.status}`);
  return body.data;
}

function readItems(value: unknown): Item[] {
  const list = Array.isArray(value) ? value : [];
  const items = new Map<string, Item>();
  for (const i of list.slice(0, 20) as Item[]) {
    if (!productOf(i?.product)?.sizes.includes(i.size) || !whole(i.qty, 10) || i.qty < 1) throw new Problem("Something in your bag is no longer available.");
    items.set(key(i.product, i.size), { product: i.product, size: i.size, qty: i.qty });
  }
  if (!items.size) throw new Problem("Your bag is empty.");
  return [...items.values()];
}

/** Prices come only from here, never from the browser. */
async function price(env: Env, input: Input) {
  const items = readItems(input.items);
  const state = STATES.includes(input.state as string) ? (input.state as string) : "";
  const code = typeof input.code === "string" ? input.code.trim().toUpperCase() : "";
  const codes = await setting<Record<string, number>>(env.DB, "codes", {});
  if (code && !Object.hasOwn(codes, code)) throw new Problem("That discount code isn't valid.");
  const fees = await setting<Record<string, number>>(env.DB, "fees", {});
  const subtotal = subtotalOf(items);
  const discount = code ? Math.round((subtotal * codes[code]) / 100) : 0;
  const delivery = state && state !== ABROAD && Object.hasOwn(fees, state) ? fees[state] : null;
  return { items, state, code, subtotal, discount, delivery, total: subtotal - discount + (delivery ?? 0) };
}

async function checkout(input: Input, env: Env, origin: string) {
  const q = await price(env, input);
  const name = text(input.name, 2, 80);
  const email = text(input.email, 5, 120);
  const phone = text(input.phone, 7, 20);
  const address = text(input.address, 8, 300);
  if (!q.state) throw new Problem("Choose your state.");
  if (!name) throw new Problem("Enter your full name.");
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Problem("Enter a valid email address.");
  if (!phone || !/^\+?[\d\s-]+$/.test(phone)) throw new Problem("Enter a valid phone number.");
  if (!address) throw new Problem("Enter your full delivery address.");
  if (input.total !== q.total) throw new Problem("The price changed. Close this window and try again.", 409);
  if (!env.PAYSTACK_SECRET_KEY) throw new Problem("Payments are not set up yet.", 503);

  const ref = "BCT-" + [...crypto.getRandomValues(new Uint8Array(10))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const order = { ref, created_at: Date.now(), total: q.total, delivery_fee: q.delivery, code: q.code || null, name, email, phone, address, state: q.state };
  if (!(await reserve(env.DB, order, q.items))) throw new Problem("We don't have enough of that size left. Change your bag and try again.", 409);

  // These also show on the transaction in your Paystack dashboard.
  const fields = [
    ["Items", "items", q.items.map((i) => `${i.qty} × ${productOf(i.product)!.name} ${i.size}`).join(", ")],
    ["Name", "name", name],
    ["Phone", "phone", phone],
    ["Delivery address", "address", `${address}, ${q.state}`],
    ["Delivery fee", "delivery", q.delivery === null ? "Not paid yet" : naira(q.delivery)],
  ].map(([display_name, variable_name, value]) => ({ display_name, variable_name, value }));

  const data = await paystack(env, "/initialize", {
    method: "POST",
    body: JSON.stringify({
      email,
      amount: q.total * 100,
      currency: "NGN",
      reference: ref,
      callback_url: `${origin}/`, // used only if the bank sends the buyer away from the page
      metadata: { custom_fields: fields },
    }),
  });
  return json({ accessCode: data.access_code, reference: ref });
}

async function emailOwner(env: Env, order: Order) {
  if (!env.RESEND_API_KEY || !env.ORDER_EMAIL) return;
  const items = (JSON.parse(order.items) as Item[]).map((i) => `${i.qty} x ${productOf(i.product)?.name} size ${i.size}`).join("\n");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: env.ORDER_FROM || "BC Threads <onboarding@resend.dev>",
      to: [env.ORDER_EMAIL],
      subject: `New order ${naira(order.total)} from ${order.name}`,
      text: `${items}\n\n${order.name}\n${order.phone}\n${order.email}\n${order.address}, ${order.state}\n\nDelivery fee: ${order.delivery_fee === null ? "NOT paid, contact the buyer" : naira(order.delivery_fee)}\nReference: ${order.ref}`,
    }),
  });
  if (!res.ok) console.error("Order email failed", res.status, await res.text());
}

/** Asks Paystack about one of our orders and records the payment. */
async function settle(env: Env, ctx: Ctx, ref: string) {
  const order = await findOrder(env.DB, ref);
  if (!order) throw new Problem("Unknown order reference.", 404);
  if (order.status === "paid") return "paid";
  const data = await paystack(env, `/verify/${encodeURIComponent(ref)}`);
  if (data.status === "success" && data.currency === "NGN" && data.amount >= order.total * 100) {
    if (await markPaid(env.DB, ref)) ctx.waitUntil(emailOwner(env, order).catch((e) => console.error(e)));
    return "paid";
  }
  return ["failed", "abandoned", "reversed"].includes(data.status) ? "failed" : "pending";
}

async function isOwner(request: Request, env: Env) {
  if (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < 12) throw new Problem("Set an ADMIN_PASSWORD of at least 12 characters first.", 503);
  const given = (request.headers.get("authorization") ?? "").replace(/^Bearer /, "");
  const digest = async (s: string) => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
  const [a, b] = await Promise.all([digest(given), digest(encodeURIComponent(env.ADMIN_PASSWORD))]);
  return a.reduce((diff, byte, i) => diff | (byte ^ b[i]), 0) === 0;
}

async function saveSettings(env: Env, input: Input) {
  const skus = PRODUCTS.flatMap((p) => p.sizes.map((s) => key(p.id, s)));
  const statements = [];
  for (const [sku, qty] of Object.entries((input.stock ?? {}) as Record<string, number | null>)) {
    if (!skus.includes(sku) || (qty !== null && !whole(qty, 100000))) throw new Problem("Stock must be a whole number.");
    statements.push(qty === null
      ? env.DB.prepare("DELETE FROM stock WHERE sku = ?").bind(sku)
      : env.DB.prepare("INSERT INTO stock (sku, qty) VALUES (?1, ?2) ON CONFLICT (sku) DO UPDATE SET qty = ?2").bind(sku, qty));
  }
  const fees = (input.fees ?? {}) as Record<string, number>;
  if (Object.entries(fees).some(([s, f]) => !STATES.includes(s) || !whole(f, 1_000_000))) throw new Problem("Delivery fees must be whole naira amounts.");
  const codes = (input.codes ?? {}) as Record<string, number>;
  if (Object.entries(codes).some(([c, p]) => !/^[A-Z0-9]{3,20}$/.test(c) || !whole(p, 90) || p < 1)) throw new Problem("Discount codes need 1 to 90 percent.");
  for (const [name, value] of Object.entries({ fees, codes, chart: input.chart ?? {} }))
    statements.push(env.DB.prepare("INSERT INTO settings (name, value) VALUES (?1, ?2) ON CONFLICT (name) DO UPDATE SET value = ?2").bind(name, JSON.stringify(value)));
  await env.DB.batch(statements);
}

async function admin(path: string, request: Request, env: Env, ctx: Ctx) {
  if (!(await isOwner(request, env))) throw new Problem("Wrong password.", 401);
  if (path === "data" && request.method === "GET") {
    const { results: orders } = await env.DB.prepare("SELECT * FROM orders ORDER BY status = 'paid' DESC, created_at DESC LIMIT 200").all<Order>();
    const { results: stock } = await env.DB.prepare("SELECT sku, qty FROM stock").all<{ sku: string; qty: number }>();
    return json({
      orders,
      stock: Object.fromEntries(stock.map((s) => [s.sku, s.qty])),
      fees: await setting(env.DB, "fees", {}),
      chart: await setting(env.DB, "chart", {}),
      codes: await setting(env.DB, "codes", {}),
      emailOn: Boolean(env.RESEND_API_KEY && env.ORDER_EMAIL),
    });
  }
  if (request.method !== "POST") throw new Problem("Not found.", 404);
  const input = ((await request.json().catch(() => null)) ?? {}) as Input;
  if (path === "settings") await saveSettings(env, input);
  else if (path === "sent")
    await env.DB.prepare("UPDATE orders SET sent_at = ? WHERE ref = ? AND status = 'paid'").bind(input.sent ? Date.now() : null, String(input.reference)).run();
  else if (path === "check") await settle(env, ctx, String(input.reference));
  else throw new Problem("Not found.", 404);
  return json({ ok: true });
}

async function api(request: Request, env: Env, ctx: Ctx, url: URL) {
  const path = url.pathname.slice("/api/".length);
  await setup(env.DB);
  if (path.startsWith("admin/")) return admin(path.slice("admin/".length), request, env, ctx);

  if (request.method === "GET" && path === "config") {
    const left = await available(env.DB);
    return json({
      fees: await setting(env.DB, "fees", {}),
      chart: await setting(env.DB, "chart", {}),
      // Only say whether a size is running out, not how many you have.
      left: Object.fromEntries(Object.entries(left).map(([sku, n]) => [sku, Math.max(0, Math.min(n, 10))])),
    });
  }
  if (request.method === "GET" && path === "verify") {
    const reference = url.searchParams.get("reference") ?? "";
    if (!/^[\w.=-]{4,100}$/.test(reference)) throw new Problem("Unknown order reference.");
    return json({ state: await settle(env, ctx, reference), reference });
  }
  if (request.method !== "POST") throw new Problem("Not found.", 404);
  const input = (await request.json().catch(() => null)) as Input | null;
  if (!input) throw new Problem("Something was wrong with the request.");

  // Paystack calls this. We trust nothing in it: settle() asks Paystack directly.
  if (path === "webhook") {
    const ref = (input.data as Input | undefined)?.reference;
    if (input.event === "charge.success" && typeof ref === "string" && (await findOrder(env.DB, ref))) await settle(env, ctx, ref);
    return json({ ok: true });
  }

  if (request.headers.get("origin") !== url.origin) throw new Problem("Request not allowed.", 403);
  if (path === "checkout") return checkout(input, env, url.origin);
  if (path === "quote") {
    const { subtotal, discount, delivery, total } = await price(env, input);
    return json({ subtotal, discount, delivery, total });
  }
  if (path === "cancel") {
    await env.DB.prepare("UPDATE orders SET status = 'cancelled' WHERE ref = ? AND status = 'pending'").bind(String(input.reference)).run();
    return json({ ok: true });
  }
  throw new Problem("Not found.", 404);
}

const worker = {
  async fetch(request: Request, env: Env, ctx: Ctx): Promise<Response> {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    try {
      return await api(request, env, ctx, url);
    } catch (error) {
      if (error instanceof Problem) return json({ error: error.message }, error.status);
      console.error(error);
      return json({ error: "We couldn't reach the payment service. Try again." }, 502);
    }
  },
};
export default worker;
