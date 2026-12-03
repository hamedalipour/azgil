import sharp from "sharp";
const jobs = [
  { from: "images/categories/rice.jpg", to: "public/stock/rice-card.jpg", w: 900, h: 1125 },
  { from: "images/categories/tea.jpg", to: "public/stock/tea-card.jpg", w: 900, h: 1125 },
  { from: "images/categories/almond.jpg", to: "public/stock/almond-card.jpg", w: 900, h: 1125 },
  { from: "public/stock/pistachio-bowl.jpg", to: "public/stock/pistachio-card.jpg", w: 900, h: 1125 },
  { from: "images/categories/rice.jpg", to: "public/stock/rice-hero.jpg", w: 1500, h: 1000 },
];
for (const j of jobs) {
  await sharp(j.from).resize(j.w, j.h, { fit: "cover", position: "attention" }).jpeg({ quality: 78, mozjpeg: true }).toFile(j.to);
  const m = await sharp(j.to).metadata();
  console.log(j.to, m.width + "x" + m.height, (await sharp(j.to).toBuffer()).length + "B");
}
