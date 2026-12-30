/* eslint-disable @next/next/no-img-element */
import { PHOTOS } from "./lookbook";

export default function About() {
  return (
    <>
      {PHOTOS.length > 0 && (
        <section id="lookbook" className="section" aria-labelledby="look-title">
          <h2 id="look-title">Lookbook</h2>
          <ul className="looks">
            {PHOTOS.map((l) => (
              <li key={l.title}><figure><img src={l.photo!} alt={l.alt} loading="lazy" /><figcaption>{l.title}</figcaption></figure></li>
            ))}
          </ul>
        </section>
      )}
      <section id="about" className="section about" aria-labelledby="about-title">
        <h2 id="about-title">No risk. No story.</h2>
        <p className="lead">Streetwear born from the pressure. Built for those who keep moving.</p>
        <p>Minimalism meets meaningful design. What you wear should reflect your values and vision, not just trends.</p>
        <p className="place">Lagos, Nigeria · Est. 2022</p>
      </section>
    </>
  );
}
