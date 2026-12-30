export type Model = {
  name: string;
  brief: string; // the shot this slide needs
  photo: string | null; // e.g. "/models/01.jpg" once you have the real photo
  mockup: string; // shown until then
  alt: string;
};

// To add a photo: put the file in public/models/ and set `photo` to its path.
export const MODELS: Model[] = [
  { name: "The Original", brief: "Male model, front-facing", photo: null, mockup: "/front.webp", alt: "Male model facing front in the Eko Polo" },
  { name: "The Street Edition", brief: "Female model, urban streetwear styling", photo: null, mockup: "/front.webp", alt: "Female model in the Eko Polo with streetwear styling" },
  { name: "The Hustler", brief: "Male model, side profile, confident pose", photo: null, mockup: "/front.webp", alt: "Male model in side profile wearing the Eko Polo" },
  { name: "The Lagos Muse", brief: "Female model, editorial fashion pose", photo: null, mockup: "/front.webp", alt: "Female model in an editorial pose wearing the Eko Polo" },
  { name: "The Culture", brief: "Male model, back view, Made In Lagos", photo: null, mockup: "/back.webp", alt: "Back of the Eko Polo showing Made In Lagos" },
];
/** Only slides with a real photo are shown. */
export const PHOTOS = MODELS.filter((m) => m.photo);
export const pad = (n: number) => String(n).padStart(2, "0");
