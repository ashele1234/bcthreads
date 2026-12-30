import { SHOP } from "./config";

export default function Policy({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="policy">
      <a className="back" href="/">← Back to the shop</a>
      <h1>{title}</h1>
      <p className="updated">Last updated 27 December 2026</p>
      {children}
      <h2>Contact</h2>
      <p>Call BC Threads on <a href={`tel:${SHOP.phone}`}>{SHOP.phoneLabel}</a> or message @{SHOP.instagram.handle} on Instagram.</p>
    </main>
  );
}
