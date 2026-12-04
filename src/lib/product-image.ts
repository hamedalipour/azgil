export type Photo = {
  src: string;
  width: number;
  height: number;
  subject: string;
  /** Wider 3:2 crop used by the category tiles; product cards use `src`. */
  tile?: { src: string; width: number; height: number };
};

const RICE_PACK: Photo = {
  src: "/stock/rice-card.jpg",
  width: 900,
  height: 1125,
  subject: "برنج",
  tile: { src: "/stock/tile-rice.jpg", width: 1200, height: 800 },
};

const TEA_PACK: Photo = {
  src: "/stock/tea-card.jpg",
  width: 900,
  height: 1125,
  subject: "چای",
  tile: { src: "/stock/tile-tea.jpg", width: 1200, height: 800 },
};

const ALMOND_PACK: Photo = {
  src: "/stock/almond-card.jpg",
  width: 900,
  height: 1125,
  subject: "بادام",
  tile: { src: "/stock/tile-almond.jpg", width: 1200, height: 800 },
};

const PISTACHIO_PACK: Photo = {
  src: "/stock/pistachio-card.jpg",
  width: 900,
  height: 1125,
  subject: "پسته",
  tile: { src: "/stock/tile-pistachio.jpg", width: 1200, height: 800 },
};

const NUTS_TILE: Photo = {
  src: "/stock/pistachio-card.jpg",
  width: 900,
  height: 1125,
  subject: "آجیل",
  tile: { src: "/stock/tile-nuts.jpg", width: 1200, height: 800 },
};

// Loosely shot product photos for lines that have no packshot of their own, so a
// customer never sees the label of a different weight or variety on their card.
const PLAIN: Record<string, Photo> = {
  rice: { src: "/generated/rice-plain.jpg", width: 832, height: 1110, subject: "برنج" },
  tea: { src: "/generated/tea-plain.jpg", width: 832, height: 1110, subject: "چای" },
  almond: { src: "/generated/almond-plain.jpg", width: 832, height: 1110, subject: "بادام" },
  pistachio: { src: "/generated/pistachio-plain.jpg", width: 832, height: 1110, subject: "پسته" },
};

/** Products that have a real packshot of their own, keyed by slug. */
const PRODUCT_PACKS: Record<string, Photo> = {
  "berenj-tarom-hashemi-10kg": RICE_PACK,
  "berenj-tarom-hashemi-5kg": {
    src: "/stock/prod-berenj-hashemi.jpg",
    width: 900,
    height: 1125,
    subject: "برنج هاشمی",
  },
  "chai-siah-shekaste-500g": {
    src: "/stock/prod-chai-momtaz.jpg",
    width: 900,
    height: 1125,
    subject: "چای ممتاز",
  },
  "chai-siah-lahijan-500g": {
    src: "/stock/prod-chai-ghalam.jpg",
    width: 900,
    height: 1125,
    subject: "چای قلم",
  },
  "badam-derakhshan-1kg": ALMOND_PACK,
  "badam-zamini-shor-500g": {
    src: "/stock/prod-badam-zamini.jpg",
    width: 900,
    height: 1125,
    subject: "بادام زمینی",
  },
  "peste-akbari-500g": PISTACHIO_PACK,
};

const BY_CATEGORY: Record<string, string> = {
  rice: "rice",
  "rice-tarom": "rice",
  "rice-hashemi": "rice",
  "rice-imported": "rice",
  tea: "tea",
  "tea-black": "tea",
  "tea-green": "tea",
  almond: "almond",
  "almond-mamra": "almond",
  "almond-ground": "almond",
  pistachio: "pistachio",
  nuts: "pistachio",
};

const CATEGORY_PHOTOS: Record<string, Photo> = {
  rice: RICE_PACK,
  tea: TEA_PACK,
  almond: ALMOND_PACK,
  pistachio: PISTACHIO_PACK,
  nuts: NUTS_TILE,
};

const BY_PREFIX: Array<{ match: RegExp; key: string }> = [
  { match: /^berenj-/, key: "rice" },
  { match: /^chai-/, key: "tea" },
  { match: /^badam-/, key: "almond" },
  { match: /^peste-/, key: "pistachio" },
  { match: /^ajil-/, key: "pistachio" },
];

function plainFor(prefixOrCategory: string): Photo | null {
  const direct = PLAIN[prefixOrCategory] ?? PLAIN[BY_CATEGORY[prefixOrCategory] ?? ""];
  return direct ?? null;
}

export function photoForProduct(slug: string, categorySlug = ""): Photo | null {
  const pack = PRODUCT_PACKS[slug];
  if (pack) return pack;
  const prefix = BY_PREFIX.find((entry) => entry.match.test(slug));
  if (prefix) return PLAIN[prefix.key];
  return plainFor(categorySlug);
}

export function photoForCategory(slug: string): Photo | null {
  return CATEGORY_PHOTOS[slug] ?? plainFor(slug);
}

export const HERO_PHOTO: Photo = {
  src: "/stock/rice-hero.jpg",
  width: 1200,
  height: 900,
  subject: "برنج تازه",
};

export function photoAlt(name: string, photo: Photo): string {
  return name + "، تصویر " + photo.subject;
}
