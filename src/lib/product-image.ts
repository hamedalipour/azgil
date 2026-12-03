export type Photo = { src: string; width: number; height: number; subject: string };

const PHOTOS: Array<{ match: RegExp; photo: Photo }> = [
  { match: /^berenj-/, photo: { src: "/stock/rice-card.jpg", width: 900, height: 1125, subject: "برنج" } },
  { match: /^chai-/, photo: { src: "/stock/tea-card.jpg", width: 900, height: 1125, subject: "چای" } },
  { match: /^badam-/, photo: { src: "/stock/almond-card.jpg", width: 900, height: 1125, subject: "بادام" } },
  { match: /^peste-/, photo: { src: "/stock/pistachio-card.jpg", width: 900, height: 1125, subject: "پسته" } },
];

const BY_CATEGORY: Record<string, string> = {
  rice: "berenj-",
  "rice-tarom": "berenj-",
  "rice-hashemi": "berenj-",
  "rice-imported": "berenj-",
  tea: "chai-",
  "tea-black": "chai-",
  "tea-green": "chai-",
  almond: "badam-",
  "almond-mamra": "badam-",
  "almond-ground": "badam-",
  pistachio: "peste-",
  nuts: "peste-",
};

function findPhoto(prefix: string): Photo | null {
  for (const entry of PHOTOS) if (entry.match.test(prefix)) return entry.photo;
  return null;
}

export function photoForProduct(slug: string, categorySlug = ""): Photo | null {
  const bySlug = findPhoto(slug);
  if (bySlug) return bySlug;
  const mapped = BY_CATEGORY[categorySlug];
  return mapped ? findPhoto(mapped) : null;
}

export function photoForCategory(slug: string): Photo | null {
  const mapped = BY_CATEGORY[slug];
  return mapped ? findPhoto(mapped) : null;
}

export const HERO_PHOTO: Photo = {
  src: "/stock/rice-hero.jpg",
  width: 1500,
  height: 1000,
  subject: "برنج تازه",
};

export function photoAlt(name: string, photo: Photo): string {
  return name + "، تصویر نمونه " + photo.subject;
}
