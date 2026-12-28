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

// The photo beside or above each price list, and where to hold it when it's cropped. Free stock
// (Unsplash and Pexels licences) until there are photographs of the studio's own work.
const CATEGORY_BANNERS: Record<string, { src: string; focus: string }> = {
  Nails: { src: "/images/svc-nails.jpg", focus: "50% 45%" },
  Face: { src: "/images/home/mask.webp", focus: "50% 25%" },
  Hair: { src: "/images/designs/wavy-lob.jpg", focus: "50% 38%" },
  Body: { src: "/images/gallery-4.jpg", focus: "50% 60%" },
  Alterations: { src: "/images/home/measure.webp", focus: "50% 50%" },
  "Sari & occasion": { src: "/images/home/sari2.webp", focus: "50% 30%" },
  Repairs: { src: "/images/home/zip.webp", focus: "50% 60%" },
};

export function categoryBanner(category: string): { src: string; focus: string } {
  return CATEGORY_BANNERS[category] ?? { src: categoryImage(category), focus: "50% 50%" };
}

// The tall arched photos on the home page, where they aren't the same as above.
const CATEGORY_ARCHES: Record<string, { src: string; focus: string }> = {
  Nails: { src: "/images/designs/barely-pink.jpg", focus: "50% 50%" },
  Face: { src: "/images/home/brows.webp", focus: "50% 60%" },
  Hair: { src: "/images/designs/soft-bob.jpg", focus: "50% 40%" },
  Alterations: { src: "/images/home/measure.webp", focus: "40% 50%" },
};

export function categoryArch(category: string): { src: string; focus: string } {
  return CATEGORY_ARCHES[category] ?? categoryBanner(category);
}
