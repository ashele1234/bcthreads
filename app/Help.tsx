import { SHOP } from "./config";

const FAQ: [string, string][] = [
  ["What size should I get?", `The polo comes in ${SHOP.sizes.join(", ")}. Our model is 183 cm and wears a regular L. Check the size guide beside the size buttons when measurements are listed.`],
  ["How do I pay?", "You pay on this site through Paystack, which shows the payment options open to you. We don't see your card details."],
  ["How long is delivery?", `${SHOP.delivery}. The delivery fee for your state shows at checkout. Outside Nigeria it takes 7 to 14 business days. International shipping is quoted by email after you order, and you pay it only if you agree.`],
  ["Can I return or exchange it?", "We exchange unworn items within 5 business days."],
];

export default function Help() {
  return (
    <>
      <section id="faq" className="section" aria-labelledby="faq-title">
        <h2 id="faq-title">Questions</h2>
        <div className="faq">
          {FAQ.map(([q, a]) => (
            <details key={q}><summary>{q}</summary><p>{a}</p></details>
          ))}
        </div>
      </section>
      <section id="contact" className="section" aria-labelledby="contact-title">
        <h2 id="contact-title">Get in touch</h2>
        <ul className="contact">
          <li><a href={`tel:${SHOP.phone}`}><b>Call</b><span>{SHOP.phoneLabel}</span></a></li>
          <li><a href={SHOP.instagram.url} target="_blank" rel="noreferrer"><b>Instagram</b><span>@{SHOP.instagram.handle}</span></a></li>
          <li><a href={SHOP.tiktok.url} target="_blank" rel="noreferrer"><b>TikTok</b><span>@{SHOP.tiktok.handle}</span></a></li>
        </ul>
      </section>
    </>
  );
}
