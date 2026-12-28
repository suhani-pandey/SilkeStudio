/**
 * The nail and hair inspiration galleries on /designs.
 *
 * These are professional photographs from Unsplash, used under the Unsplash License (free for
 * commercial use, no permission needed). They're presented as inspiration — looks Silke can
 * recreate — never as the studio's own work; the studio's real photos live in Admin → Designs and
 * appear in their own section. Each photographer is credited on the card anyway, as a courtesy.
 *
 * To add a photo: put it in public/images/designs/ and add an entry here.
 */
import type { Locale } from "@/lib/i18n/config";

type Label = { en: string; da: string };

export const INSPIRATION_STYLES = [
  { id: "french", label: { en: "French", da: "French" } },
  { id: "minimalist", label: { en: "Minimalist", da: "Minimalistisk" } },
  { id: "chrome", label: { en: "Chrome", da: "Chrome" } },
  { id: "glitter", label: { en: "Glitter", da: "Glitter" } },
  { id: "ombre", label: { en: "Ombré", da: "Ombré" } },
  { id: "cateye", label: { en: "Cat-eye", da: "Cat-eye" } },
  { id: "abstract", label: { en: "Abstract", da: "Abstrakt" } },
  { id: "seasonal", label: { en: "Seasonal", da: "Sæson" } },
  { id: "short", label: { en: "Short", da: "Kort" } },
  { id: "medium", label: { en: "Medium", da: "Mellemlang" } },
  { id: "long", label: { en: "Long", da: "Lang" } },
  { id: "fringe", label: { en: "Fringe", da: "Pandehår" } },
] as const satisfies readonly { id: string; label: Label }[];

export type InspirationStyle = (typeof INSPIRATION_STYLES)[number]["id"];

const SHAPES = {
  square: { en: "Square", da: "Firkantet" },
  oval: { en: "Oval", da: "Oval" },
  almond: { en: "Almond", da: "Mandel" },
  stiletto: { en: "Stiletto", da: "Stiletto" },
} as const satisfies Record<string, Label>;

export type InspirationShape = keyof typeof SHAPES;

export interface InspirationPhoto {
  id: string;
  src: string;
  width: number;
  height: number;
  title: Label;
  alt: Label;
  style: InspirationStyle;
  /** Nails only. */
  shape?: InspirationShape;
  /** CSS object-position, for photos whose subject isn't in the middle of the frame. */
  focus?: string;
  credit: { name: string; url: string };
}

const photo = (
  id: string,
  width: number,
  height: number,
  rest: Omit<InspirationPhoto, "id" | "src" | "width" | "height">,
): InspirationPhoto => ({ id, src: `/images/designs/${id}.jpg`, width, height, ...rest });

export const INSPIRATION_PHOTOS: InspirationPhoto[] = [
  photo("liquid-gold", 1200, 1800, {
    title: { en: "Liquid Gold", da: "Flydende guld" },
    alt: { en: "Almond nails in a gold chrome finish", da: "Mandelformede negle i guld-chrome" },
    style: "chrome",
    shape: "almond",
    credit: {
      name: "Caroline Badran",
      url: "https://unsplash.com/photos/womans-hand-with-almond-shaped-golden-nails-xIpKfkVR334",
    },
  }),
  photo("micro-french", 1200, 1800, {
    title: { en: "Micro French", da: "Mikro-French" },
    alt: {
      en: "Short natural nails with a fine white French tip, holding a small flower",
      da: "Korte naturlige negle med en fin hvid French, der holder en lille blomst",
    },
    style: "french",
    shape: "square",
    credit: {
      name: "Anna Meshkov",
      url: "https://unsplash.com/photos/womans-hand-with-french-manicure-holds-small-flower-3AQ_VHXfjEg",
    },
  }),
  photo("tortoiseshell", 1200, 1800, {
    title: { en: "Tortoiseshell", da: "Skildpadde" },
    alt: {
      en: "Black and tortoiseshell patterned nails with a gold ring",
      da: "Sorte og skildpaddemønstrede negle med en guldring",
    },
    style: "abstract",
    shape: "almond",
    credit: {
      name: "Bryony Elena",
      url: "https://unsplash.com/photos/hand-with-black-and-tortoiseshell-nails-tXwBDZS2JxQ",
    },
  }),
  photo("blue-ombre", 1200, 2133, {
    title: { en: "Blue Ombré", da: "Blå ombré" },
    alt: {
      en: "Nails fading from white to soft blue at the tips",
      da: "Negle, der glider fra hvid til blødt blå i spidserne",
    },
    style: "ombre",
    shape: "square",
    credit: {
      name: "Margarita Yutsaytis",
      url: "https://unsplash.com/photos/womans-hand-with-blue-and-white-ombre-nails-olHWqqK7OVw",
    },
  }),
  photo("smoky-cat-eye", 1200, 898, {
    title: { en: "Smoky Cat-eye", da: "Røget cat-eye" },
    alt: {
      en: "Grey magnetic cat-eye nails with a band of light",
      da: "Grå magnetiske cat-eye-negle med en lysstribe",
    },
    style: "cateye",
    shape: "almond",
    focus: "50% 50%",
    credit: {
      name: "de Aura",
      url: "https://unsplash.com/photos/womans-hands-with-elegant-grey-cat-eye-nails-HRwLr82-Sf4",
    },
  }),
  photo("pearl-gold", 1200, 1800, {
    title: { en: "Pearl & Gold", da: "Perle og guld" },
    alt: {
      en: "Pearlescent pink nails with tiny gold studs, holding eucalyptus",
      da: "Perlemorsrosa negle med små guldnitter, der holder eukalyptus",
    },
    style: "minimalist",
    shape: "oval",
    credit: {
      name: "Julia Schuwer",
      url: "https://unsplash.com/photos/womans-hand-with-ornate-nails-holding-a-delicate-plant-mciNDxIq4J0",
    },
  }),
  photo("emerald-marble", 1200, 800, {
    title: { en: "Emerald Marble", da: "Smaragdmarmor" },
    alt: {
      en: "Long nails with green and white marble patterns, resting on red roses",
      da: "Lange negle med grønne og hvide marmormønstre på røde roser",
    },
    style: "abstract",
    shape: "almond",
    focus: "45% 50%",
    credit: {
      name: "Stefan Vibes",
      url: "https://unsplash.com/photos/hand-with-marble-nails-on-roses-uPkUaF2NhbQ",
    },
  }),
  photo("glitter-french", 1200, 2133, {
    title: { en: "Glitter French", da: "Glitter-French" },
    alt: {
      en: "Almond nails with a French tip and glitter accents",
      da: "Mandelformede negle med French og glimmer-accenter",
    },
    style: "french",
    shape: "almond",
    credit: {
      name: "Margarita Yutsaytis",
      url: "https://unsplash.com/photos/womans-hand-with-french-manicure-and-glitter-accents-samx9TulLD0",
    },
  }),
  photo("rose-chrome-lace", 1200, 1457, {
    title: { en: "Rose Chrome Lace", da: "Rosa chrome med blonde" },
    alt: {
      en: "Stiletto nails in rose chrome with lace art and gems",
      da: "Stiletto-negle i rosa chrome med blondedesign og sten",
    },
    style: "chrome",
    shape: "stiletto",
    credit: {
      name: "de Aura",
      url: "https://unsplash.com/photos/womans-hands-with-metallic-and-jeweled-stiletto-nails-4aEkXAhkAVQ",
    },
  }),
  photo("barely-pink", 1200, 1915, {
    title: { en: "Barely Pink", da: "Næsten rosa" },
    alt: { en: "Short nails in a sheer soft pink", da: "Korte negle i en diskret, blød rosa" },
    style: "minimalist",
    shape: "square",
    credit: {
      name: "Chelson Tamares",
      url: "https://unsplash.com/photos/hand-with-light-pink-manicured-nails-vtQHwU4F13s",
    },
  }),
  photo("marbled-french", 1200, 2133, {
    title: { en: "Marbled French", da: "Marmor-French" },
    alt: {
      en: "White nails with purple and black marbled tips",
      da: "Hvide negle med lilla og sorte marmorerede spidser",
    },
    style: "french",
    shape: "almond",
    credit: {
      name: "Margarita Yutsaytis",
      url: "https://unsplash.com/photos/elegant-white-nails-with-purple-and-black-marbled-tips-v3-AHQ63Wws",
    },
  }),
  photo("rose-gold-sparkle", 1200, 800, {
    title: { en: "Rose Gold Sparkle", da: "Rosaguld-glimmer" },
    alt: {
      en: "Square nails covered in rose gold glitter",
      da: "Firkantede negle dækket af rosaguld glimmer",
    },
    style: "glitter",
    shape: "square",
    focus: "55% 50%",
    credit: {
      name: "Noel Oviedo",
      url: "https://unsplash.com/photos/a-womans-hand-with-a-pink-manicure-AsCw567xezY",
    },
  }),
  photo("navy-gold", 1200, 1500, {
    title: { en: "Navy & Gold", da: "Marineblå og guld" },
    alt: {
      en: "Nails in navy, gold and white with mixed designs",
      da: "Negle i marineblå, guld og hvid med blandede designs",
    },
    style: "abstract",
    shape: "almond",
    credit: {
      name: "Ari Kurniawan",
      url: "https://unsplash.com/photos/womans-hands-with-ornate-navy-gold-and-white-nails-v9agFscJCIE",
    },
  }),
  photo("winter-trees", 1200, 933, {
    title: { en: "Winter Trees", da: "Vintertræer" },
    alt: {
      en: "Blue and white nails painted with bare winter trees",
      da: "Blå og hvide negle malet med nøgne vintertræer",
    },
    style: "seasonal",
    shape: "square",
    focus: "50% 50%",
    credit: {
      name: "zain ali",
      url: "https://unsplash.com/photos/a-person-with-a-blue-and-white-manicure-with-a-tree-on-it-zZ6Y78ANoEI",
    },
  }),
  photo("mauve-glitter", 1200, 1200, {
    title: { en: "Mauve Sparkle", da: "Mauve-glimmer" },
    alt: {
      en: "Mauve, white and silver glitter nails holding a knit sweater",
      da: "Mauve, hvide og sølvglimmer-negle, der holder en strikket sweater",
    },
    style: "glitter",
    shape: "square",
    credit: {
      name: "Patrícia Hellinger",
      url: "https://unsplash.com/photos/hand-with-mauve-and-glitter-nails-Y14F-1vzVds",
    },
  }),
  photo("retro-waves", 1200, 1601, {
    title: { en: "Retro Waves", da: "Retrobølger" },
    alt: {
      en: "Light blue and orange abstract wave nail art",
      da: "Lyseblå og orange abstrakt bølgemønster",
    },
    style: "abstract",
    shape: "oval",
    credit: {
      name: "Kambria Trout",
      url: "https://unsplash.com/photos/hand-with-light-blue-and-orange-abstract-patterned-nails-8XgdwxIJQAQ",
    },
  }),
  photo("mocha-glaze", 1200, 1800, {
    title: { en: "Mocha Glaze", da: "Mokka-glasur" },
    alt: {
      en: "Glossy mocha almond nails holding an orange flower",
      da: "Blanke mokkafarvede mandelnegle, der holder en orange blomst",
    },
    style: "minimalist",
    shape: "almond",
    credit: {
      name: "Caroline Badran",
      url: "https://unsplash.com/photos/a-womans-hand-with-a-manicure-holding-a-flower-OIEU0eopPT4",
    },
  }),
  photo("sweet-hearts", 1200, 1500, {
    title: { en: "Sweet Hearts", da: "Små hjerter" },
    alt: {
      en: "White and pink nails with little heart designs",
      da: "Hvide og lyserøde negle med små hjerter",
    },
    style: "seasonal",
    shape: "almond",
    credit: {
      name: "Ari Kurniawan",
      url: "https://unsplash.com/photos/womans-hands-with-white-and-pink-heart-designed-nails-qVZNmigGmFE",
    },
  }),
  photo("silver-leaf", 1200, 724, {
    title: { en: "Silver Leaf", da: "Sølvblade" },
    alt: {
      en: "Black and silver nails with leaf and leopard designs",
      da: "Sorte og sølv negle med blade og leopardmønster",
    },
    style: "abstract",
    shape: "oval",
    focus: "50% 50%",
    credit: {
      name: "de Aura",
      url: "https://unsplash.com/photos/womans-hands-with-decorative-leopard-print-and-leaf-nails-p4vthnb-INw",
    },
  }),
  photo("classic-red", 1200, 1800, {
    title: { en: "Classic Red", da: "Klassisk rød" },
    alt: { en: "Short glossy red nails", da: "Korte, blanke røde negle" },
    style: "minimalist",
    shape: "oval",
    credit: {
      name: "photo koala",
      url: "https://unsplash.com/photos/red-nails-beautifully-displayed-on-a-hand-EXVM7w4b_lo",
    },
  }),
];

/** Cuts, not colours: the studio books a haircut, so nothing here should promise more. */
export const HAIR_PHOTOS: InspirationPhoto[] = [
  photo("sleek-bob", 1200, 1800, {
    title: { en: "Sleek Bob", da: "Glat bob" },
    alt: {
      en: "A straight, glossy bob that ends just above the shoulders",
      da: "En glat, blank bob, der slutter lige over skuldrene",
    },
    style: "short",
    credit: {
      name: "Dev Asangbam",
      url: "https://unsplash.com/photos/woman-in-white-shirt-wearing-black-framed-eyeglasses--LCwTy91CWI",
    },
  }),
  photo("soft-bob", 1200, 1800, {
    title: { en: "Soft Bob", da: "Blød bob" },
    alt: {
      en: "A light bob with a soft fringe, seen from the side",
      da: "En let bob med blødt pandehår, set fra siden",
    },
    style: "fringe",
    credit: {
      name: "Mathilde Langevin",
      url: "https://unsplash.com/photos/woman-in-black-turtleneck-shirt-yuahvgxIXjE",
    },
  }),
  photo("curved-bob", 1200, 1620, {
    title: { en: "Curved Bob", da: "Buet bob" },
    alt: {
      en: "A short bob with ends that curl under",
      da: "En kort bob med spidser, der bøjer indad",
    },
    style: "short",
    credit: {
      name: "Suhyeon Choi",
      url: "https://unsplash.com/photos/woman-looking-down-VfOw1B-y_rQ",
    },
  }),
  photo("layered-bob", 1200, 1800, {
    title: { en: "Layered Bob", da: "Bob i lag" },
    alt: { en: "A full, layered bob seen from behind", da: "En fyldig bob i lag, set bagfra" },
    style: "medium",
    credit: {
      name: "Dwi Agus Prasetiyo",
      url: "https://unsplash.com/photos/a-person-looking-at-the-camera-EMeWJb_RuoQ",
    },
  }),
  photo("wavy-lob", 1200, 1600, {
    title: { en: "Wavy Lob", da: "Bølget lob" },
    alt: { en: "Shoulder-length hair with loose waves", da: "Skulderlangt hår med løse bølger" },
    style: "medium",
    credit: { name: "Crystal Clark", url: "https://unsplash.com/photos/z50YODyJU4c" },
  }),
  photo("full-fringe", 1200, 1800, {
    title: { en: "Full Fringe", da: "Fuldt pandehår" },
    alt: { en: "Long straight hair with a full fringe", da: "Langt glat hår med fuldt pandehår" },
    style: "fringe",
    credit: { name: "Luigi Ritchie", url: "https://unsplash.com/photos/Xbr_bQmf0nA" },
  }),
  photo("long-layers", 1200, 1800, {
    title: { en: "Long Layers", da: "Lange lag" },
    alt: { en: "Long hair in soft, wavy layers", da: "Langt hår i bløde, bølgede lag" },
    style: "long",
    credit: { name: "OmAr Taha", url: "https://unsplash.com/photos/-v4dPq1jZJA" },
  }),
  photo("sleek-long", 1200, 2135, {
    title: { en: "Straight and Sleek", da: "Langt og glat" },
    alt: { en: "Smooth, straight hair seen from behind", da: "Glat, lige hår set bagfra" },
    style: "long",
    credit: {
      name: "Lu",
      url: "https://unsplash.com/photos/womans-sleek-brown-bob-haircut-from-behind-TcWwRcf92GY",
    },
  }),
];

export function styleLabel(id: InspirationStyle, locale: Locale): string {
  return INSPIRATION_STYLES.find((s) => s.id === id)!.label[locale];
}

export function shapeLabel(id: InspirationShape, locale: Locale): string {
  return SHAPES[id][locale];
}
