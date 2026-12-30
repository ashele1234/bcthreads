"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { key, productOf, type Item, type Public } from "./shared";

type State = { items: Item[]; open: boolean };
const EMPTY: State = { items: [], open: false };
let state = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function set(next: Partial<State>) {
  state = { ...state, ...next };
  if (next.items) try { localStorage.setItem("bc-bag", JSON.stringify(state.items)); } catch {}
  listeners.forEach((l) => l());
}

function load() {
  if (loaded) return;
  loaded = true;
  try {
    const saved = JSON.parse(localStorage.getItem("bc-bag") ?? "[]") as Item[];
    set({ items: saved.filter((i) => productOf(i.product)?.sizes.includes(i.size) && i.qty >= 1 && i.qty <= 10) });
  } catch {}
}

export const cart = {
  add(product: string, size: string) {
    const found = state.items.find((i) => i.product === product && i.size === size);
    set({ items: found ? state.items.map((i) => (i === found ? { ...i, qty: Math.min(10, i.qty + 1) } : i)) : [...state.items, { product, size, qty: 1 }] });
  },
  has: (product: string, size: string) => state.items.some((i) => i.product === product && i.size === size),
  setQty(item: Item, qty: number) {
    set({ items: qty < 1 ? state.items.filter((i) => i !== item) : state.items.map((i) => (i === item ? { ...i, qty: Math.min(10, qty) } : i)) });
  },
  clear: () => set({ items: [] }),
  open: () => set({ open: true }),
  close: () => set({ open: false }),
};

export function useCart() {
  const value = useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => state, () => EMPTY);
  useEffect(load, []);
  return { ...value, count: value.items.reduce((n, i) => n + i.qty, 0) };
}

/** Delivery fees, size chart and remaining stock, as set on the owner page. */
export function useShop(refresh?: unknown) {
  const [data, setData] = useState<Public>({ fees: {}, chart: {}, left: {} });
  useEffect(() => {
    fetch("/api/config").then((r) => (r.ok ? r.json() : null)).then((d) => d && setData(d as Public)).catch(() => {});
  }, [refresh]);
  return { ...data, soldOut: (product: string, size: string) => data.left[key(product, size)] === 0 };
}
