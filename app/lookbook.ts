// Put each picture in public/lookbook/ and set its path, e.g. "/lookbook/01.jpg".
// The Lookbook and its menu link appear once at least one path is set.
const LOOKS: { title: string; photo: string | null; alt: string }[] = [
  { title: "No Risk", photo: null, alt: "BC Threads editorial photo titled No Risk" },
  { title: "AJ City", photo: null, alt: "BC Threads editorial photo titled AJ City" },
  { title: "Street Proof", photo: null, alt: "BC Threads editorial photo titled Street Proof" },
];
export const PHOTOS = LOOKS.filter((l) => l.photo);
