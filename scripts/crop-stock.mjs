import sharp from "sharp";

// Product photos supplied by the shop owner live in images/products/ (originals in git,
// never served directly). Every file below is generated from one of them.
const jobs = [
  // Social preview: the whole banner, untouched.
  { from: "images/products/hero-banner.webp", to: "public/stock/og-banner.jpg", w: 1600, h: 854 },
  // Home hero: the product side of the banner. The banner already carries its own headline,
  // which would compete with the page's h1 in the narrow hero column, so it is cropped away.
  { from: "images/products/hero-banner.webp", to: "public/stock/rice-hero.jpg", w: 1200, h: 900, extract: { left: 960, top: 0, width: 757, height: 916 } },
  // Product cards (4:5).
  { from: "images/products/berenj-tarom.webp", to: "public/stock/rice-card.jpg", w: 900, h: 1125 },
  { from: "images/products/berenj-hashemi.webp", to: "public/stock/prod-berenj-hashemi.jpg", w: 900, h: 1125 },
  { from: "images/products/chai-ghalam-lizari.webp", to: "public/stock/tea-card.jpg", w: 900, h: 1125 },
  { from: "images/products/chai-momtaz.webp", to: "public/stock/prod-chai-momtaz.jpg", w: 900, h: 1125 },
  { from: "images/products/chai-ghalam.webp", to: "public/stock/prod-chai-ghalam.jpg", w: 900, h: 1125 },
  { from: "images/products/badam-derakhti.webp", to: "public/stock/almond-card.jpg", w: 900, h: 1125 },
  { from: "images/products/badam-zamini.webp", to: "public/stock/prod-badam-zamini.jpg", w: 900, h: 1125 },
  { from: "images/products/peste.webp", to: "public/stock/pistachio-card.jpg", w: 900, h: 1125 },
  // Category tiles (3:2). The rice sack is a lifestyle shot, so it is cropped;
  // the packshots are laid whole on their own white backdrop so the pack label stays readable.
  { from: "images/products/berenj-tarom.webp", to: "public/stock/tile-rice.jpg", w: 1200, h: 800, fit: "cover" },
  { from: "images/products/chai-ghalam-lizari.webp", to: "public/stock/tile-tea.jpg", w: 1200, h: 800, fit: "contain" },
  { from: "images/products/badam-derakhti.webp", to: "public/stock/tile-almond.jpg", w: 1200, h: 800, fit: "contain" },
  { from: "images/products/peste.webp", to: "public/stock/tile-pistachio.jpg", w: 1200, h: 800, fit: "contain" },
  { from: "images/products/fandogh.webp", to: "public/stock/tile-nuts.jpg", w: 1200, h: 800, fit: "contain" },
];

for (const j of jobs) {
  let pipeline = sharp(j.from);
  if (j.extract) pipeline = pipeline.extract(j.extract);
  pipeline = j.fit === "contain"
    ? pipeline.trim({ threshold: 12 }).resize(j.w, j.h, { fit: "contain", background: "#ffffff" })
    : pipeline.resize(j.w, j.h, { fit: "cover", position: "attention" });
  await pipeline.jpeg({ quality: 80, mozjpeg: true }).toFile(j.to);
  const m = await sharp(j.to).metadata();
  console.log(j.to, m.width + "x" + m.height, (await sharp(j.to).toBuffer()).length + "B");
}
