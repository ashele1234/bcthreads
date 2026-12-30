import Policy from "../Policy";

export const metadata = { title: "Privacy | BC Threads" };

export default function Privacy() {
  return (
    <Policy title="Privacy notice">
      <h2>What we collect</h2>
      <p>When you order, we collect your name, email address, phone number, delivery address, state and what you bought.</p>
      <h2>Why we collect it</h2>
      <p>To take payment, deliver your order, contact you about it and keep sales records.</p>
      <h2>Who handles it</h2>
      <p>Paystack processes payments. Cloudflare hosts this site and its order records, and may measure visits without advertising cookies. An email service may send us a notice of your order. Delivery providers receive what they need to reach you. We don't sell your details.</p>
      <h2>On your device</h2>
      <p>Your shopping bag is saved in your browser so it's still there when you come back.</p>
      <h2>Your choices</h2>
      <p>You can ask to see, correct or delete your details, or object to how we use them. We may need to keep some records to meet legal duties. You can also complain to the Nigeria Data Protection Commission.</p>
    </Policy>
  );
}
