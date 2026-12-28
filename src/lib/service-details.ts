import type { Locale } from "@/lib/i18n/config";

/**
 * What each service includes, shown under its description on /services. Keyed by the canonical
 * English name in the database; a service without an entry simply shows its description.
 */
const INCLUDES: Record<string, Record<Locale, string[]>> = {
  Threading: {
    en: ["Brow shaping", "Upper lip or chin", "No wax or chemicals"],
    da: ["Formning af bryn", "Overlæbe eller hage", "Uden voks og kemi"],
  },
  Facial: {
    en: ["Cleanse", "Scrub", "Massage", "Mask"],
    da: ["Rens", "Peeling", "Massage", "Maske"],
  },
  Cleansing: {
    en: ["Deep cleanse", "Pores cleared", "Moisturiser to finish"],
    da: ["Dybderens", "Rensede porer", "Fugtighedscreme til sidst"],
  },
  "Hair Cut": {
    en: ["A chat about the style", "Cut to your length", "Fringe or layers"],
    da: ["En snak om stilen", "Klip til din længde", "Pandehår eller lag"],
  },
  Manicure: {
    en: ["Nails shaped", "Cuticles tidied", "Polish in your colour"],
    da: ["Negle files", "Neglebånd ordnes", "Lak i din farve"],
  },
  Pedicure: {
    en: ["Foot soak", "Nails and cuticles", "Polish in your colour"],
    da: ["Fodbad", "Negle og neglebånd", "Lak i din farve"],
  },
  "Gel Nail": {
    en: ["Nails shaped", "Gel colour", "Dry when you leave"],
    da: ["Negle files", "Gelefarve", "Tørre, når du går"],
  },
  "Acrylic Nail": {
    en: ["Full set", "Your choice of shape", "Colour or French"],
    da: ["Fuldt sæt", "Valgfri form", "Farve eller French"],
  },
  "Nail Extension": {
    en: ["Extra length", "Your choice of shape", "Colour to finish"],
    da: ["Ekstra længde", "Valgfri form", "Farve til sidst"],
  },
  Waxing: {
    en: ["Skin prepared", "Hair removed at the root", "Soothing care after"],
    da: ["Huden klargøres", "Hår fjernes ved roden", "Lindrende pleje bagefter"],
  },
  "Simple hem": {
    en: ["Skirts, tops and simple dresses", "Pinned to your length"],
    da: ["Nederdele, toppe og enkle kjoler", "Sat op i din længde"],
  },
  "Trouser hemming": {
    en: ["Jeans, chinos and suit trousers", "Measured with your shoes on"],
    da: ["Jeans, chinos og habitbukser", "Målt med sko på"],
  },
  "Waist adjustment": {
    en: ["Trousers and skirts", "Taken in or let out"],
    da: ["Bukser og nederdele", "Taget ind eller lagt ud"],
  },
  "Sleeve shortening": {
    en: ["Shirts, tops and jackets", "Pinned on you first"],
    da: ["Skjorter, toppe og jakker", "Sættes op på dig først"],
  },
  "Dress alteration": {
    en: ["Waist, bust or length", "Fitted on you first"],
    da: ["Talje, bryst eller længde", "Tilpasses på dig først"],
  },
  "Sari blouse fitting": {
    en: ["Measured on you", "Sleeves and sides adjusted"],
    da: ["Målt på dig", "Ærmer og sider justeres"],
  },
  "Sari fall & pico": {
    en: ["Fall sewn on", "Edge finished by machine"],
    da: ["Fald sys på", "Kanten afsluttes på maskine"],
  },
  "Zip replacement": {
    en: ["Trousers, dresses and jackets", "Old zip taken out"],
    da: ["Bukser, kjoler og jakker", "Den gamle lynlås tages ud"],
  },
  "Repair & mending": {
    en: ["Open seams", "Small tears", "Loose buttons"],
    da: ["Åbne sømme", "Små flænger", "Løse knapper"],
  },
};

export function serviceIncludes(name: string, locale: Locale): string[] {
  return INCLUDES[name]?.[locale] ?? [];
}
