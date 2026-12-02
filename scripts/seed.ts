import { openDb, run, one } from "../src/lib/db.ts";

type Cat = { slug: string; name: string; parent: string | null; description: string; sort: number };
type Prod = {
  slug: string;
  name: string;
  cat: string;
  price: number;
  old?: number;
  pack?: string;
  origin: string;
  short: string;
  desc: string;
  specs: Record<string, string>;
  stock: number;
  score: number;
  featured?: boolean;
};

const categories: Cat[] = [
  { slug: "rice", name: "برنج", parent: null, description: "برنج ایرانی طارم و هاشمی، دم‌سیاه و کشت اول، همراه برنج صدری و وارداتی.", sort: 1 },
  { slug: "rice-tarom", name: "برنج طارم", parent: "rice", description: "طارم هاشمی و طارم محلی با عطر بلند و پخت قد کشیده.", sort: 2 },
  { slug: "rice-hashemi", name: "برنج هاشمی", parent: "rice", description: "هاشمی درجه یک شمال، دانه بلند و خوش‌عطر.", sort: 3 },
  { slug: "rice-imported", name: "برنج وارداتی", parent: "rice", description: "برنج پاکستانی و هندی با کیفیت پایدار و قیمت مناسب.", sort: 4 },
  { slug: "tea", name: "چای", parent: null, description: "چای سیاه، سبز، لاهیجان و کیسه‌ای، مستقیم از کارخانه‌های شمال.", sort: 5 },
  { slug: "tea-black", name: "چای سیاه", parent: "tea", description: "چای سیاه قلم و شکسته با رنگ و عطر اصیل.", sort: 6 },
  { slug: "tea-green", name: "چای سبز", parent: "tea", description: "چای سبز آرام‌بخش با برگ کامل.", sort: 7 },
  { slug: "almond", name: "بادام", parent: null, description: "بادام درخشان، مامرا و زمینی، خام و شور.", sort: 8 },
  { slug: "almond-mamra", name: "بادام مامرا", parent: "almond", description: "بادام مامرا درشت و پر مغز.", sort: 9 },
  { slug: "almond-ground", name: "بادام زمینی", parent: "almond", description: "بادام زمینی تازه، بوداده و شور.", sort: 10 },
  { slug: "nuts", name: "آجیل و خشکبار", parent: null, description: "پسته، کشمش، خرما و آجیل مخلوط.", sort: 11 },
  { slug: "pistachio", name: "پسته", parent: "nuts", description: "پسته اکبری و فندقی خندان.", sort: 12 },
  { slug: "dried-fruit", name: "میوه خشک", parent: "nuts", description: "کشمش، خرما و برگه‌های طبیعی.", sort: 13 },
];

const products: Prod[] = [
  { slug: "berenj-tarom-hashemi-10kg", name: "برنج طارم هاشمی کشت اول (۱۰ کیلوگرم)", cat: "rice-tarom", price: 1_450_000, old: 1_590_000, pack: "کیسه ۱۰ کیلوگرمی", origin: "آمل، مازندران", short: "طارم هاشمی کشت اول با عطر بلند، پخت قد کشیده و بدون شپشک.", desc: "برنج طارم هاشمی کشت اول از شالیزارهای آمل، دو بار الک و بوجاری شده و بدون افزودنی بسته‌بندی می‌شود. پخت آن قد می‌کشد، دانه‌ها جدا می‌مانند و عطر آن کل آشپزخانه را پر می‌کند.", specs: { "نوع": "طارم هاشمی", "کشت": "اول", "درجه": "یک", "وزن": "۱۰ کیلوگرم", "منطقه": "آمل" }, stock: 40, score: 96, featured: true },
  { slug: "berenj-tarom-hashemi-5kg", name: "برنج طارم هاشمی (۵ کیلوگرم)", cat: "rice-tarom", price: 745_000, pack: "کیسه ۵ کیلوگرمی", origin: "آمل، مازندران", short: "همان طارم هاشمی، بسته‌بندی کوچک مناسب مصرف ماهانه.", desc: "برای households کوچک‌تر یا امتحان کردن کیفیت، بسته‌ی ۵ کیلویی طارم هاشمی با همان کیفیت ۱۰ کیلویی.", specs: { "نوع": "طارم هاشمی", "وزن": "۵ کیلوگرم", "درجه": "یک" }, stock: 55, score: 90 },
  { slug: "berenj-dam-siah-10kg", name: "برنج دم‌سیاه درجه یک (۱۰ کیلوگرم)", cat: "rice", price: 1_280_000, pack: "کیسه ۱۰ کیلوگرمی", origin: "فریدون‌کنار", short: "دم‌سیاه خوش‌عطر با دانه‌ی بلند و پخت مطمئن برای مهمانی.", desc: "دم‌سیاه از شالیزارهای فریدون‌کنار؛ رنگی روشن، عطری گرم و پختی که ته‌دیگ را طلایی می‌کند.", specs: { "نوع": "دم‌سیاه", "وزن": "۱۰ کیلوگرم", "منطقه": "فریدون‌کنار" }, stock: 30, score: 88, featured: true },
  { slug: "berenj-sadri-10kg", name: "برنج صدری معطر (۱۰ کیلوگرم)", cat: "rice", price: 1_690_000, pack: "کیسه ۱۰ کیلوگرمی", origin: "گیلان", short: "صدری بلند و معطر، انتخاب مصرف روزانه‌ی خانواده.", desc: "صدری گیلان با دانه‌ی بسیار بلند و عطر ماندگار؛ مناسب چلو، کته و پلوی مجلسی.", specs: { "نوع": "صدری", "وزن": "۱۰ کیلوگرم", "منطقه": "گیلان" }, stock: 22, score: 85 },
  { slug: "berenj-pakestani-10kg", name: "برنج پاکستانی بلند (۱۰ کیلوگرم)", cat: "rice-imported", price: 890_000, pack: "کیسه ۱۰ کیلوگرمی", origin: "پاکستان", short: "بلند، اقتصادی و مناسب پلوی روزانه با پخت یکنواخت.", desc: "برنج پاکستانی دانه بلند، انتخاب اقتصادی خانواده‌ها؛ پخت سریع و دانه‌های جدا.", specs: { "نوع": "بلند", "وزن": "۱۰ کیلوگرم", "کشور": "پاکستان" }, stock: 80, score: 78 },
  { slug: "chai-siah-lahijan-500g", name: "چای سیاه لاهیجان قلم (۵۰۰ گرم)", cat: "tea-black", price: 320_000, old: 360_000, pack: "بسته ۵۰۰ گرمی", origin: "لاهیجان، گیلان", short: "چای سیاه قلم لاهیجان با رنگ کهربایی و عطر شکوفه.", desc: "چای لاهیجان از برگ‌های بهاره‌ی ارقام بومی؛ رنگ کهربایی غلیظ، طعم ملایم و بدون تلخی.", specs: { "نوع": "قلم", "وزن": "۵۰۰ گرم", "منطقه": "لاهیجان", "برداشت": "بهار" }, stock: 60, score: 93, featured: true },
  { slug: "chai-siah-shekaste-500g", name: "چای سیاه شکسته ممتاز (۵۰۰ گرم)", cat: "tea-black", price: 240_000, pack: "بسته ۵۰۰ گرمی", origin: "رشت", short: "شکسته‌ی پررنگ، مناسب چای روزانه و صبحانه.", desc: "برگ شکسته با رنگ‌دهی سریع؛ برای کسانی که چای پررنگ و خوش‌طعم دوست دارند.", specs: { "نوع": "شکسته", "وزن": "۵۰۰ گرم", "منطقه": "رشت" }, stock: 90, score: 82 },
  { slug: "chai-sabz-tabar-250g", name: "چای سبز طبری (۲۵۰ گرم)", cat: "tea-green", price: 195_000, pack: "بسته ۲۵۰ گرمی", origin: "ساری", short: "چای سبز طبیعی با برگ کامل، ملایم و آنتی‌اکسیدان بالا.", desc: "چای سبز طبری بدون اسانس و رنگ؛ دم‌کردن کوتاه آن طعمی تازه و گیاهی می‌دهد.", specs: { "نوع": "چای سبز", "وزن": "۲۵۰ گرم", "منطقه": "ساری" }, stock: 45, score: 86 },
  { slug: "chai-kisei-100", name: "چای کیسه‌ای ۱۰۰ عددی", cat: "tea", price: 165_000, pack: "جعبه ۱۰۰ عددی", origin: "ایران", short: "کیسه‌ای خوش‌عطر و سریع، مناسب محل کار و سفر.", desc: "۱۰۰ عدد چای کیسه‌ای با برگ شکسته‌ی ممتاز؛ هر کیسه برای یک فنجان پررنگ.", specs: { "تعداد": "۱۰۰ کیسه", "نوع": "کیسه‌ای" }, stock: 120, score: 74 },
  { slug: "badam-mamra-1kg", name: "بادام مامرا درشت (۱ کیلوگرم)", cat: "almond-mamra", price: 890_000, old: 940_000, pack: "بسته ۱ کیلوگرمی", origin: "ایران", short: "مامرای درشت و پر مغز، خام و تازه، بدون نمک.", desc: "بادام مامرا با مغز پر و پوست روشن؛ مناسب آجیل، شیر بادام و خوراکی روزانه.", specs: { "نوع": "مامرا", "وزن": "۱ کیلوگرم", "فرآوری": "خام" }, stock: 35, score: 95, featured: true },
  { slug: "badam-derakhshan-1kg", name: "بادام درخشان (۱ کیلوگرم)", cat: "almond", price: 760_000, pack: "بسته ۱ کیلوگرمی", origin: "ایران", short: "بادام درخشان با طعم شیرین و مغز یکدست.", desc: "درخشان، بادام محبوب آجیل شب یلدا؛ مغز یکدست و طعم شیرین و ملایم.", specs: { "نوع": "درخشان", "وزن": "۱ کیلوگرم", "فرآوری": "خام" }, stock: 40, score: 90 },
  { slug: "badam-zamini-shor-500g", name: "بادام زمینی بوداده شور (۵۰۰ گرم)", cat: "almond-ground", price: 185_000, pack: "بسته ۵۰۰ گرمی", origin: "ایران", short: "بوداده‌ی تازه با نمک دریا، ترد و خوش‌طعم.", desc: "بادام زمینی در روز بسته‌بندی بوداده می‌شود تا تردی خود را نگه دارد؛ نمک ملایم دریایی.", specs: { "نوع": "بادام زمینی", "وزن": "۵۰۰ گرم", "فرآوری": "بوداده شور" }, stock: 100, score: 80 },
  { slug: "peste-akbari-500g", name: "پسته اکبری خندان (۵۰۰ گرم)", cat: "pistachio", price: 620_000, pack: "بسته ۵۰۰ گرمی", origin: "رفسنجان", short: "اکبری درشت و خندان با مغز سبز و طعم کره‌ای.", desc: "پسته اکبری رفسنجان، تازه و بوداده با نمک ملایم؛ درصد خندانی بالا.", specs: { "نوع": "اکبری", "وزن": "۵۰۰ گرم", "منطقه": "رفسنجان" }, stock: 25, score: 92, featured: true },
  { slug: "keshmesh-poloee-500g", name: "کشمش پلویی (۵۰۰ گرم)", cat: "dried-fruit", price: 175_000, pack: "بسته ۵۰۰ گرمی", origin: "ملایر", short: "کشمش پلویی تمیز و یکدست، شیرینی طبیعی.", desc: "کشمش پلویی ملایر بدون شکر افزوده؛ مناسب پلو، شیرینی و آجیل.", specs: { "نوع": "پلویی", "وزن": "۵۰۰ گرم", "منطقه": "ملایر" }, stock: 70, score: 84 },
  { slug: "khorma-mazafati-1kg", name: "خرما مضافتی بم (۱ کیلوگرم)", cat: "dried-fruit", price: 148_000, pack: "بسته ۱ کیلوگرمی", origin: "بم، کرمان", short: "مضافتی تازه با رطوبت بالا و شیرینی طبیعی.", desc: "خرما مضافتی بم، برداشت تازه و بسته‌بندی بهداشتی؛ عالی برای صبحانه و چای عصر.", specs: { "نوع": "مضافتی", "وزن": "۱ کیلوگرم", "منطقه": "بم" }, stock: 60, score: 87 },
  { slug: "ajil-mokhtalet-1kg", name: "آجیل مخلوط شب یلدا (۱ کیلوگرم)", cat: "nuts", price: 980_000, pack: "بسته ۱ کیلوگرمی", origin: "ایران", short: "ترکیب پسته، بادام، فندق و کشمش، تازه و بوداده.", desc: "مخلوط متعادل از پسته اکبری، بادام مامرا، فندق و کشمش؛ مناسب مهمانی و هدیه.", specs: { "محتویات": "پسته، بادام، فندق، کشمش", "وزن": "۱ کیلوگرم" }, stock: 30, score: 91, featured: true },
];

const posts = [
  {
    slug: "rahnama-kharid-berenj-tarom",
    title: "راهنمای کامل خرید برنج طارم: کشت اول، دم‌سیاه یا هاشمی؟",
    excerpt: "تفاوت طارم هاشمی و دم‌سیاه، نشانه‌های برنج اصل و روش نگهداری درست را در پنج دقیقه بخوانید.",
    keywords: "خرید برنج طارم, برنج هاشمی, دم سیاه, برنج کشت اول",
    body: `## طارم هاشمی یا دم‌سیاه؟
طارم هاشمی عطر بلندتر و دانه‌ی کشیده‌تری دارد و برای چلو مجلسی انتخاب اول است. دم‌سیاه رنگ روشن‌تر و پخت مطمئن‌تری دارد و ته‌دیگ طلایی می‌دهد.

## نشانه‌های برنج اصل
- دانه‌ها یکدست و بدون شکستگی زیاد باشند.
- بوی کهنه یا کپک ندهد؛ عطر باید تازه و گیاهی باشد.
- با یک مشت برنج، پودر سفید زیادی در کف دست نماند.

## کشت اول بهتر است یا دوم؟
کشت اول دانه‌ی کامل‌تر و عطر بیشتری دارد. کشت دوم ارزان‌تر است و پخت سریع‌تری دارد.

## نگهداری
برنج را در ظرف دربسته و جای خشک و خنک نگه دارید. برای جلوگیری از شپشک، یک حبه سیر یا برگ بو کنار کیسه بگذارید.

اگر دنبال طارم هاشمی کشت اول هستید، [برنج طارم هاشمی ۱۰ کیلوگرمی](/product/berenj-tarom-hashemi-10kg) از شالیزارهای آمل همین حالا موجود است.`,
  },
  {
    slug: "chai-siah-ya-sabz",
    title: "چای سیاه یا چای سبز؟ راهنمای انتخاب بر اساس طبع و ساعت روز",
    excerpt: "چه زمانی چای سیاه بنوشیم و چه زمانی چای سبز؟ تفاوت قلم و شکسته و روش دم کردن درست.",
    keywords: "چای سیاه, چای سبز, چای لاهیجان, دم کردن چای",
    body: `## تفاوت اصلی
چای سیاه تخمیر کامل می‌شود و طعمی پررنگ و گرم دارد؛ چای سبز برگ‌ها خشک می‌شوند و طعم گیاهی و سبک‌تری می‌دهد.

## کدام برای کدام ساعت
- صبح و همراه صبحانه: چای سیاه شکسته یا قلم.
- بعدازظهر و برای آرامش: چای سبز با دم‌کردن کوتاه.

## قلم یا شکسته؟
قلم رنگ کهربایی و عطر ماندگار دارد، شکسته سریع‌تر رنگ می‌دهد و برای چای روزانه اقتصادی‌تر است.

## دم کردن درست
آب را تا نزدیک جوش برسانید (نه جوش کامل)، سه تا پنج دقیقه دم بگذارید و از ریختن چای روی شعور مستقیم پرهیز کنید.

[چای سیاه لاهیجان قلم](/product/chai-siah-lahijan-500g) انتخاب مطمئن برای شروع است.`,
  },
  {
    slug: "badam-mamra-chist",
    title: "بادام مامرا چیست و چرا گران‌تر است؟",
    excerpt: "مامرا، درخشان و زمینی چه تفاوتی دارند و برای شیر بادام کدام مناسب‌تر است؟",
    keywords: "بادام مامرا, بادام درخشان, شیر بادام, خواص بادام",
    body: `## مامرا یعنی چه؟
مامرا بادامی است که مغز آن پُر و درشت است و پوستش نازک؛ به همین دلیل نسبت مغز به پوست بالاست و قیمت هر کیلو بالاتر می‌شود.

## مقایسه با درخشان
درخشان طعم شیرین‌تری دارد و برای آجیل مناسب است؛ مامرا برای شیر بادام، خمیر بادام و کره بادام به‌صرفه‌تر است.

## شیر بادام خانگی
یک پیمانه بادام را شب تا صبح خیس کنید، پوست بگیرید، با سه پیمانه آب مخلوط کنید و صاف کنید.

[بادام مامرا درشت](/product/badam-mamra-1kg) با مغز پُر، انتخاب مناسبی برای این کار است.`,
  },
];

function main() {
  const db = openDb();
  const insertCat = db.prepare(
    "INSERT INTO categories (id, slug, name, parent_id, description, sort) VALUES (?, ?, ?, ?, ?, ?)",
  );
  const insertProd = db.prepare(
    `INSERT INTO products (id, slug, name, category_id, price, old_price, unit, pack, origin, short_description,
                           description, specs, score, stock, is_featured, is_active, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 'کیلوگرم', ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
  );
  const insertPost = db.prepare(
    "INSERT INTO posts (id, slug, title, excerpt, body, keywords, published_at, is_published) VALUES (?, ?, ?, ?, ?, ?, ?, 1)",
  );

  const catIds = new Map<string, string>();
  for (const cat of categories) {
    const existing = one<{ id: string }>(db, "SELECT id FROM categories WHERE slug = ?", cat.slug);
    if (existing) {
      catIds.set(cat.slug, existing.id);
      continue;
    }
    const id = `cat_${cat.slug}`;
    insertCat.run(id, cat.slug, cat.name, cat.parent ? `cat_${cat.parent}` : null, cat.description, cat.sort);
    catIds.set(cat.slug, id);
  }

  let added = 0;
  for (const product of products) {
    const exists = one(db, "SELECT id FROM products WHERE slug = ?", product.slug);
    if (exists) continue;
    insertProd.run(
      `p_${product.slug}`,
      product.slug,
      product.name,
      catIds.get(product.cat) ?? "cat_rice",
      product.price,
      product.old ?? null,
      product.pack ?? "",
      product.origin,
      product.short,
      product.desc,
      JSON.stringify(product.specs),
      product.score,
      product.stock,
      product.featured ? 1 : 0,
      Math.floor(Date.now() / 1000) - added * 3600,
    );
    added += 1;
  }

  for (const [index, post] of posts.entries()) {
    if (one(db, "SELECT id FROM posts WHERE slug = ?", post.slug)) continue;
    insertPost.run(
      `post_${post.slug}`,
      post.slug,
      post.title,
      post.excerpt,
      post.body,
      post.keywords,
      Math.floor(Date.now() / 1000) - index * 86400,
    );
  }

  const counts = {
    categories: one<{ c: number }>(db, "SELECT COUNT(*) AS c FROM categories")?.c ?? 0,
    products: one<{ c: number }>(db, "SELECT COUNT(*) AS c FROM products")?.c ?? 0,
    posts: one<{ c: number }>(db, "SELECT COUNT(*) AS c FROM posts")?.c ?? 0,
  };
  run(db, "SELECT 1");
  console.log(`seed done -> categories=${counts.categories} products=${counts.products} posts=${counts.posts} (new products: ${added})`);
}

main();
