// Photo shown for each service category. Swap these files in /public/images to use the studio's
// own photography — filenames and crops stay the same. All are free stock (Pexels licence)
// standing in until there are photographs of her own work.
const CATEGORY_IMAGES: Record<string, string> = {
  Nails: "/images/svc-nails.jpg",
  Face: "/images/svc-face.jpg",
  Hair: "/images/svc-hair.jpg",
  Body: "/images/svc-body.jpg",
  Alterations: "/images/svc-alterations.jpg",
  "Sari & occasion": "/images/svc-sari.jpg",
  Repairs: "/images/svc-repairs.jpg",
};

export function categoryImage(category: string): string {
  return CATEGORY_IMAGES[category] ?? "/images/svc-brows.jpg";
}

// The photo beside or above each price list, and where to hold it when it's cropped. Free stock,
// allowed on business sites (Unsplash and Pexels licences), until there are photographs of the
// studio's own work. The owner wants no faces, so check that before adding one.
// Pexels numbers of those in images/home: red-nails 30691552 (cropped), hands 17010956,
// spools 4614227, measure 6461076, zip 41394054.
const CATEGORY_BANNERS: Record<string, { src: string; focus: string }> = {
  Nails: { src: "/images/svc-nails.jpg", focus: "50% 45%" },
  Face: { src: "/images/svc-face.jpg", focus: "50% 55%" },
  Hair: { src: "/images/designs/layered-bob.jpg", focus: "50% 45%" },
  Body: { src: "/images/gallery-4.jpg", focus: "50% 60%" },
  Alterations: { src: "/images/home/measure.webp", focus: "50% 50%" },
  "Sari & occasion": { src: "/images/svc-sari.jpg", focus: "50% 50%" },
  Repairs: { src: "/images/home/zip.webp", focus: "50% 60%" },
};

export function categoryBanner(category: string): { src: string; focus: string } {
  return CATEGORY_BANNERS[category] ?? { src: categoryImage(category), focus: "50% 50%" };
}

// The framed photos on the home page, where they aren't the same as above.
const CATEGORY_CARDS: Record<string, { src: string; focus: string }> = {
  Nails: { src: "/images/designs/navy-gold.jpg", focus: "50% 45%" },
  Alterations: { src: "/images/svc-alterations.jpg", focus: "50% 40%" },
  Repairs: { src: "/images/home/spools.webp", focus: "50% 60%" },
};

export function categoryCard(category: string): { src: string; focus: string } {
  return CATEGORY_CARDS[category] ?? categoryBanner(category);
}
