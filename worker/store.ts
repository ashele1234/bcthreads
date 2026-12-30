import { key, type Item } from "../app/shared";

export type Stmt = { bind(...v: unknown[]): Stmt; run(): Promise<{ meta: { changes: number } }>; first<T>(): Promise<T | null>; all<T>(): Promise<{ results: T[] }> };
export type DB = { prepare(sql: string): Stmt; batch(s: Stmt[]): Promise<{ meta: { changes: number } }[]> };

export type Order = { ref: string; created_at: number; status: string; sent_at: number | null; total: number; delivery_fee: number | null; code: string | null;
  name: string; email: string; phone: string; address: string; state: string; items: string };

const HOLD = 30 * 60 * 1000; // unpaid orders keep their stock for 30 minutes
let ready: WeakSet<DB> = new WeakSet();

export async function setup(db: DB) {
  if (ready.has(db)) return;
  await db.batch([
    "CREATE TABLE IF NOT EXISTS orders (ref TEXT PRIMARY KEY, created_at INTEGER NOT NULL, status TEXT NOT NULL, sent_at INTEGER, total INTEGER NOT NULL, delivery_fee INTEGER, code TEXT, name TEXT, email TEXT, phone TEXT, address TEXT, state TEXT, items TEXT NOT NULL)",
    "CREATE TABLE IF NOT EXISTS order_items (ref TEXT NOT NULL, sku TEXT NOT NULL, qty INTEGER NOT NULL, PRIMARY KEY (ref, sku))",
    "CREATE TABLE IF NOT EXISTS stock (sku TEXT PRIMARY KEY, qty INTEGER NOT NULL)",
    "CREATE TABLE IF NOT EXISTS settings (name TEXT PRIMARY KEY, value TEXT NOT NULL)",
  ].map((sql) => db.prepare(sql)));
  ready.add(db);
}

export async function setting<T>(db: DB, name: string, fallback: T): Promise<T> {
  const row = await db.prepare("SELECT value FROM settings WHERE name = ?").bind(name).first<{ value: string }>();
  return row ? (JSON.parse(row.value) as T) : fallback;
}

/** Pieces still available for each size that has a limit. */
export async function available(db: DB): Promise<Record<string, number>> {
  const { results } = await db.prepare(
    "SELECT s.sku AS sku, s.qty - COALESCE((SELECT SUM(i.qty) FROM order_items i JOIN orders o ON o.ref = i.ref WHERE i.sku = s.sku AND o.status = 'pending' AND o.created_at > ?), 0) AS qty FROM stock s",
  ).bind(Date.now() - HOLD).all<{ sku: string; qty: number }>();
  return Object.fromEntries(results.map((r) => [r.sku, r.qty]));
}

/** Saves an unpaid order and holds its stock. Returns false if there isn't enough. */
export async function reserve(db: DB, o: Omit<Order, "status" | "sent_at" | "items">, items: Item[]): Promise<boolean> {
  await db.batch([
    db.prepare("INSERT INTO orders (ref, created_at, status, total, delivery_fee, code, name, email, phone, address, state, items) VALUES (?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(o.ref, o.created_at, o.total, o.delivery_fee, o.code, o.name, o.email, o.phone, o.address, o.state, JSON.stringify(items)),
    ...items.map((i) => db.prepare("INSERT INTO order_items (ref, sku, qty) VALUES (?, ?, ?)").bind(o.ref, key(i.product, i.size), i.qty)),
  ]);
  const left = await available(db);
  if (items.every((i) => (left[key(i.product, i.size)] ?? 0) >= 0)) return true;
  await db.batch(["DELETE FROM order_items WHERE ref = ?", "DELETE FROM orders WHERE ref = ?"].map((sql) => db.prepare(sql).bind(o.ref)));
  return false;
}

/** Marks an order paid and takes it out of stock, once. True only the first time. */
export async function markPaid(db: DB, ref: string): Promise<boolean> {
  const results = await db.batch([
    db.prepare("UPDATE stock SET qty = qty - (SELECT i.qty FROM order_items i WHERE i.ref = ?1 AND i.sku = stock.sku) WHERE sku IN (SELECT sku FROM order_items WHERE ref = ?1) AND EXISTS (SELECT 1 FROM orders WHERE ref = ?1 AND status != 'paid')").bind(ref),
    db.prepare("UPDATE orders SET status = 'paid' WHERE ref = ? AND status != 'paid'").bind(ref),
  ]);
  return results[1].meta.changes > 0;
}

export const findOrder = (db: DB, ref: string) => db.prepare("SELECT * FROM orders WHERE ref = ?").bind(ref).first<Order>();
