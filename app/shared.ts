import { PRODUCTS } from "./config";

export type Item = { product: string; size: string; qty: number };
export type Chart = Record<string, { chest: number | null; length: number | null }>;
export type Public = { fees: Record<string, number>; chart: Chart; left: Record<string, number> };

export const ABROAD = "Outside Nigeria";
export const STATES = ["Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno", "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT (Abuja)", "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi", "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara", ABROAD];

export const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;
export const key = (product: string, size: string) => `${product}:${size}`;
export const productOf = (id: string) => PRODUCTS.find((p) => p.id === id);
export const subtotalOf = (items: Item[]) => items.reduce((sum, i) => sum + (productOf(i.product)?.price ?? 0) * i.qty, 0);
