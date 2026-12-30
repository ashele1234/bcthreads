import Hero from "./Hero";
import Shop from "./Shop";
import Story from "./Story";
import About from "./About";
import Ordering from "./Ordering";
import Collection from "./collection/Collection";
import { PHOTOS } from "./collection/models";
import "./collection/collection.css";

export default function Page() {
  return (
    <Hero>
      <Shop />
      <Story />
      <About />
      {/* Appears once at least one model photo is set in collection/models.ts */}
      {PHOTOS.length > 0 && <Collection />}
      <Ordering />
    </Hero>
  );
}
