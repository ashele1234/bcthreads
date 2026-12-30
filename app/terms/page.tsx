import Policy from "../Policy";
import { SHOP } from "../config";

export const metadata = { title: "Terms | BC Threads" };

export default function Terms() {
  return (
    <Policy title="Terms of sale">
      <h2>Prices and payment</h2>
      <p>Prices are in Nigerian naira. You pay through Paystack. An order is confirmed once Paystack confirms the payment.</p>
      <h2>Delivery</h2>
      <p>{SHOP.delivery} within Nigeria. Delivery outside Nigeria takes 7 to 14 business days. If a delivery fee isn't shown at checkout, we'll contact you with it and you pay it only if you agree.</p>
      <h2>Stock</h2>
      <p>If we can't supply something you paid for, we'll contact you and refund what you paid for it.</p>
      <h2>Exchanges</h2>
      <p>See <a href="/returns">returns and exchanges</a>.</p>
    </Policy>
  );
}
