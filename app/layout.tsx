import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { PALETTE } from "./config";

const archivo = localFont({ src: "./fonts/archivo.woff2", variable: "--f-word", weight: "100 900", declarations: [{ prop: "font-stretch", value: "62% 125%" }] });

export const metadata: Metadata = {
  title: "BC Threads | Eko Polo",
  description: "The Eko Polo, made in Lagos. ₦50,000. Sizes L, XL, XXL.",
  // Set NEXT_PUBLIC_SITE_URL to your domain so link previews can find the image.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  openGraph: { title: "BC Threads | Eko Polo", description: "Made in Lagos. ₦50,000. Sizes L, XL, XXL.", type: "website" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

const analytics = process.env.NEXT_PUBLIC_CF_ANALYTICS_TOKEN;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-palette={PALETTE} className={`${archivo.variable}`}>
      <body>
        {children}
        {analytics && <script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon={JSON.stringify({ token: analytics })} />}
      </body>
    </html>
  );
}
