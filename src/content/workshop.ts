// The customer Workshop: a 3D guide to the rented bike, at /workshop. The page
// is unlisted and its address goes to renters only, so nothing links to it.
// The pictures come from tools/customer-workshop/previews/render.mjs in the
// owner's vault; run it again when a bike joins the Workshop.

/** Bike pages with a picture in public/photos/workshop. */
export const WORKSHOP_BIKES: readonly string[] = [
  "wave-alpha-110",
  "suzuki-gd110",
  "honda-vision-110cc",
  "honda-cb125",
  "yamaha-nvx125",
  "honda-winner-x-150",
  "suzuki-gsx-r150",
  "honda-xr150",
  "honda-cb150x",
  "honda-crf150",
  "yamaha-wr155r",
  "kawasaki-versys-x300",
];

export const WORKSHOP_PICTURE = { width: 1000, height: 840 } as const;

export const workshopPicture = (slug: string) => `/photos/workshop/${slug}.webp`;
