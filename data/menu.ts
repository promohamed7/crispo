// Transcribed from CRISPO's printed menu (2 pages) and its Facebook page.
// Prices in piastres (integer). A product's priced sizes are `sizes`; an
// unpriced choice (spice, shawarma meat) is `choice`.

export type Size = { id: number; ar: string; en: string; priceCents: number; sub?: string };
export type ChoiceKind = "spice" | "meat";
export type Product = {
  id: number;
  ar: string;
  en: string;
  ing?: Ing[];
  priceCents: number;
  sizes?: Size[];
  choice?: ChoiceKind;
  tag?: "hot" | "offer";
  note?: [ar: string, en: string];
};
export type Layout = "rows" | "tiles" | "bucket" | "meals";
export type Category = {
  id: number;
  slug: string;
  ar: string;
  en: string;
  img?: string;
  layout: Layout;
  note?: [ar: string, en: string];
  products: Product[];
};

export const STORE = {
  name: { ar: "كرسبو", en: "CRISPO" },
  whatsapp: "201040110040",
  phones: ["01040110040", "01000919711"],
  address: { ar: "مدينة السادات، مول الداون تاون، أمام النافورة", en: "Down Town Mall, Sadat City, facing the fountain" },
  maps: "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("مول الداون تاون مدينة السادات"),
  facebook: "https://www.facebook.com/Crispo404",
};

export const CHOICES: Record<ChoiceKind, { ar: string; en: string; options: { ar: string; en: string }[] }> = {
  spice: {
    ar: "الاستربس",
    en: "Strips",
    options: [
      { ar: "عادي", en: "Regular" },
      { ar: "حار", en: "Spicy" },
    ],
  },
  meat: {
    ar: "الشاورما",
    en: "Shawarma",
    options: [
      { ar: "فراخ", en: "Chicken" },
      { ar: "تندوري", en: "Tandoori" },
    ],
  },
};

// What goes inside, in the menu's own words, with an English line for each.
const ING = {
  strips: ["قطع استربس", "Crispy strips"],
  hotStrips: ["قطع استربس حار", "Spicy strips"],
  strip: ["قطعة استربس", "A crispy strip"],
  lettuce: ["كابوتشي", "Iceberg lettuce"],
  pickles: ["خيار مخلل", "Pickles"],
  cheddar: ["صوص شيدر", "Cheddar sauce"],
  crispo: ["صوص كرسبو", "Crispo sauce"],
  smokedCrispo: ["صوص كرسبو المدخن", "Smoked Crispo sauce"],
  dipCheese: ["صوص ديب تشيز", "Dip cheese sauce"],
  ranch: ["صوص رانش", "Ranch"],
  bbq: ["باربيكيو", "BBQ sauce"],
  tiger: ["صوص تايجر حار", "Hot tiger sauce"],
  texas: ["صوص تكساس", "Texas sauce"],
  hariqa: ["صوص حريقة", "Hariqa fire sauce"],
  turkey: ["تركي مدخن", "Smoked turkey"],
  mozzSticks: ["أصابع موتزاريلا", "Mozzarella sticks"],
  onion: ["حلقات بصل", "Onion rings"],
  jalapeno: ["هالبينو", "Jalapeño"],
  beef: ["قطعة برجر لحم صافي", "Pure beef patty"],
  patty: ["قطعة برجر", "Beef patty"],
  mushroom: ["مشروم", "Mushrooms"],
  hotdog: ["شرائح هوت دوج", "Hot dog slices"],
  mexican: ["خضار مكسيكي", "Mexican vegetables"],
  fajita: ["قطع دجاج فاهيتا", "Fajita chicken"],
  mayo: ["مايونيز", "Mayo"],
  crinkle: ["بطاطس كرنكل", "Crinkle fries"],
  fries: ["بطاطس", "Fries"],
  smokedBeef: ["اسموك بيف", "Smoked beef"],
  toum: ["توميه", "Toum"],
} as const satisfies Record<string, [string, string]>;
export type Ing = readonly [string, string];

type Price = number | Record<string, number>;
type Row = { ar: string; en: string; price: Price; ing?: (keyof typeof ING)[]; choice?: ChoiceKind; tag?: Product["tag"]; note?: [string, string] };

const SIZE_EN: Record<string, [en: string, sub?: string]> = {
  سنجل: ["Single", "150 g"],
  دبل: ["Double", "300 g"],
  وسط: ["Medium"],
  كبير: ["Large"],
  صغير: ["Small"],
  اقتصادية: ["Value meal"],
  كاملة: ["Full meal"],
};
const SIZE_SUB_AR: Record<string, string> = { سنجل: "150 جم", دبل: "300 جم" };

function cat(id: number, slug: string, ar: string, en: string, layout: Layout, rows: Row[], extra: Partial<Category> = {}): Category {
  return {
    id,
    slug,
    ar,
    en,
    layout,
    ...extra,
    products: rows.map((r, i) => {
      const pid = id * 100 + i + 1;
      const sizes =
        typeof r.price === "number"
          ? undefined
          : Object.entries(r.price).map(([sar, cents], k) => ({
              id: pid * 10 + k + 1,
              ar: sar,
              en: SIZE_EN[sar]?.[0] ?? sar,
              sub: SIZE_SUB_AR[sar],
              priceCents: cents * 100,
            }));
      return {
        id: pid,
        ar: r.ar,
        en: r.en,
        ing: r.ing?.map((k) => ING[k]),
        priceCents: sizes ? sizes[0].priceCents : (r.price as number) * 100,
        sizes,
        choice: r.choice,
        tag: r.tag,
        note: r.note,
      };
    }),
  };
}

const SD = (s: number, d: number) => ({ سنجل: s, دبل: d });

export const CATALOG: Category[] = [
  cat(
    1,
    "family",
    "وجبات عائلية",
    "Family meals",
    "bucket",
    [
      { ar: "باكت 9 قطع", en: "9-piece bucket", price: { اقتصادية: 470, كاملة: 560 } },
      { ar: "باكت 12 قطعة", en: "12-piece bucket", price: { اقتصادية: 610, كاملة: 690 } },
      { ar: "باكت 15 قطعة", en: "15-piece bucket", price: { اقتصادية: 770, كاملة: 860 } },
      { ar: "باكت 18 قطعة", en: "18-piece bucket", price: { اقتصادية: 930, كاملة: 990 } },
      { ar: "باكت 20 قطعة", en: "20-piece bucket", price: { كاملة: 875 }, note: ["10 قطع بروست و10 قطع استربس", "10 broast pieces and 10 strips"] },
      { ar: "هابي ميل 21 قطعة", en: "Happy Meal, 21 pieces", price: { اقتصادية: 975, كاملة: 1075 } },
    ],
    { img: "family" },
  ),
  cat(
    2,
    "meals",
    "وجبات فردية",
    "Individual meals",
    "meals",
    [
      { ar: "2 قطعة بروست", en: "2 broast pieces", price: 150 },
      { ar: "3 قطع بروست", en: "3 broast pieces", price: 185 },
      { ar: "3 قطع استربس", en: "3 strips", price: 150 },
      { ar: "5 قطع استربس", en: "5 strips", price: 200 },
      { ar: "وجبة كرسبو", en: "Crispo meal", price: 235, note: ["2 بروست مع 2 استربس", "2 broast pieces with 2 strips"] },
      { ar: "10 قطع استربس", en: "10 strips", price: 380, tag: "offer" },
    ],
    {
      img: "individual",
      note: ["كل وجبة معاها كولسلو وتوميه وبطاطس وصوص كرسبو وخبز وأرز مبهر.", "Every meal comes with coleslaw, toum, fries, Crispo sauce, bread and spiced rice."],
    },
  ),
  cat(
    3,
    "chicken",
    "تشيكن زون",
    "Chicken zone",
    "rows",
    [
      { ar: "ديب تشيكن", en: "Dip Chicken", price: SD(145, 205), choice: "spice", ing: ["strips", "lettuce", "dipCheese", "crispo", "pickles", "cheddar"] },
      { ar: "جراند", en: "Grand", price: SD(145, 205), choice: "spice", ing: ["strips", "lettuce", "pickles", "cheddar", "crispo"] },
      { ar: "بيف آند تشيكن", en: "Beef & Chicken", price: { دبل: 210 }, choice: "spice", ing: ["strips", "patty", "pickles", "crispo", "lettuce", "cheddar", "bbq"] },
      { ar: "حريقة", en: "Hariqa", price: SD(130, 195), tag: "hot", ing: ["hotStrips", "hariqa"] },
      {
        ar: "إيطاليانو",
        en: "Italiano",
        price: SD(140, 200),
        choice: "spice",
        ing: ["strips", "turkey", "mozzSticks", "pickles", "ranch"],
        note: ["يضاف صوص باربيكيو وميكس شيدر في السنجل والدبل", "Topped with BBQ sauce and a cheddar mix"],
      },
      { ar: "شنغهاي", en: "Shanghai", price: SD(140, 200), choice: "spice", ing: ["strips", "turkey", "onion", "pickles", "texas"] },
      { ar: "تشيكن لافا", en: "Chicken Lava", price: SD(145, 205), tag: "hot", ing: ["strips", "lettuce", "onion", "cheddar", "jalapeno", "tiger"] },
      { ar: "رويال تشيكن تشيز", en: "Royal Chicken Cheese", price: SD(155, 205), choice: "spice", ing: ["strips", "lettuce", "cheddar", "jalapeno", "tiger"] },
    ],
    { img: "chicken" },
  ),
  cat(
    4,
    "beef",
    "بيف زون",
    "Beef zone",
    "rows",
    [
      { ar: "بيج بانش تركي", en: "Big Punch Turkey", price: SD(140, 200), ing: ["beef", "cheddar", "smokedCrispo", "pickles", "lettuce", "turkey", "ranch"] },
      { ar: "بيف مشروم", en: "Beef Mushroom", price: SD(145, 200), ing: ["beef", "cheddar", "smokedCrispo", "pickles", "lettuce", "mushroom", "bbq"] },
      { ar: "تشيز برجر", en: "Cheeseburger", price: SD(140, 190), ing: ["beef", "cheddar", "smokedCrispo", "pickles", "lettuce"] },
      { ar: "كينج سلايز", en: "King Slice", price: SD(160, 215), ing: ["beef", "cheddar", "smokedCrispo", "pickles", "lettuce"] },
      { ar: "تاستي بايت", en: "Tasty Bite", price: SD(140, 195), ing: ["beef", "cheddar", "smokedCrispo", "pickles", "lettuce", "jalapeno", "bbq"] },
    ],
    { img: "beef" },
  ),
  cat(
    5,
    "french",
    "فرنساوي كرسبو",
    "French Crispo",
    "rows",
    [
      { ar: "هوت دوج", en: "Hot dog", price: 85, ing: ["hotdog", "mexican", "bbq", "ranch"] },
      { ar: "تشيكن فاهيتا", en: "Chicken fajita", price: 140, ing: ["fajita", "mexican", "mushroom", "bbq", "ranch"] },
      { ar: "كرسبو فرنساوي", en: "Crispo French", price: 95, ing: ["strip", "lettuce", "mayo", "cheddar"] },
      { ar: "بطاطس وش موتزاريلا", en: "Fries & mozzarella", price: 65 },
    ],
    { img: "strips", note: ["ساندوتشات العيش الفرنساوي، حجم لارج.", "On French bread, large."] },
  ),
  cat(
    6,
    "syrian",
    "سوري كرسبو",
    "Syrian Crispo",
    "rows",
    [
      { ar: "بطاطس سوري", en: "Syrian fries wrap", price: 45 },
      { ar: "بطاطس موتزاريلا", en: "Fries & mozzarella wrap", price: 55 },
      { ar: "كرسبو تشيز", en: "Crispo cheese", price: 85, ing: ["strip", "lettuce", "mayo", "cheddar"] },
      { ar: "بطاطس شاورما", en: "Fries & shawarma wrap", price: 65 },
    ],
    { img: "sory", note: ["في العيش السوري، حجم لارج.", "In Syrian bread, large."] },
  ),
  cat(
    7,
    "shawarma",
    "شاورما",
    "Shawarma",
    "rows",
    [
      { ar: "شاورما فراخ", en: "Chicken shawarma", price: { وسط: 80, كبير: 90 } },
      { ar: "شاورما تندوري", en: "Tandoori shawarma", price: { وسط: 90, كبير: 100 } },
      { ar: "شاورما ميكس", en: "Mixed shawarma", price: { وسط: 90, كبير: 100 } },
      { ar: "بطاطس شاورما", en: "Shawarma fries", price: { وسط: 70, كبير: 80 } },
    ],
    { img: "shawarma" },
  ),
  cat(
    8,
    "fatta",
    "وجبات شاورما",
    "Shawarma meals",
    "rows",
    [
      { ar: "فتة شاورما فراخ", en: "Chicken shawarma fatta", price: 135 },
      { ar: "فتة شاورما تندوري", en: "Tandoori shawarma fatta", price: 135 },
      { ar: "فتة شاورما ميكس", en: "Mixed shawarma fatta", price: 165 },
    ],
    { img: "fatta", note: ["تقدم مع أرز وخبز محمص ومخلل وتوميه.", "Served with rice, toasted bread, pickles and toum."] },
  ),
  cat(
    9,
    "boxes",
    "بوكسات",
    "Boxes",
    "rows",
    [
      { ar: "بوكس عربي 6 قطع", en: "Arabi box, 6 pieces", price: 125, choice: "meat", ing: ["toum"], note: ["6 قطع شاورما", "6 shawarma pieces"] },
      { ar: "بوكس الصحاب", en: "Friends box", price: 250, choice: "meat", ing: ["toum"], note: ["12 قطعة شاورما", "12 shawarma pieces"] },
      { ar: "بوكس كرسبو", en: "Crispo box", price: 320, choice: "meat", ing: ["toum"], note: ["18 قطعة شاورما", "18 shawarma pieces"] },
    ],
    { img: "box", note: ["شاورما فراخ أو تندوري متقطعة، ومعاها توميه.", "Chicken or tandoori shawarma, cut in pieces, with toum."] },
  ),
  cat(
    10,
    "rizo",
    "ريزو",
    "Rizo",
    "rows",
    [
      { ar: "ريزو باربيكيو", en: "BBQ Rizo", price: 85 },
      { ar: "ريزو رانش", en: "Ranch Rizo", price: 85 },
      { ar: "ريزو تايجر", en: "Tiger Rizo", price: 80 },
      { ar: "ريزو سويت تشيلي", en: "Sweet chili Rizo", price: 80 },
    ],
    { img: "strips", note: ["أرز مكرمل وصوص من اختيارك وقطع استربس مقرمشة.", "Caramelised rice, the sauce you pick and crispy strips."] },
  ),
  cat(
    11,
    "kids",
    "وجبات الأطفال",
    "Kids meals",
    "rows",
    [
      { ar: "هابي ميل برجر", en: "Happy Meal burger", price: 125 },
      { ar: "هابي ميل تشكن", en: "Happy Meal chicken", price: 125 },
      { ar: "هابي ميل استربس", en: "Happy Meal strips", price: 125 },
    ],
    { img: "kids", note: ["تقدم مع بطاطس وعصير معلب ولعبة.", "With fries, a juice box and a toy."] },
  ),
  cat(
    12,
    "starters",
    "مقبلات",
    "Starters",
    "rows",
    [
      { ar: "تشيز فرايز", en: "Cheese fries", price: 75 },
      { ar: "كرينكل رانش", en: "Crinkle ranch", price: 85 },
      { ar: "باكيت بطاطس", en: "Fries", price: 30 },
      { ar: "تشكن كرسبو", en: "Chicken Crispo fries", price: 95, ing: ["crinkle", "cheddar", "strips", "ranch", "turkey"] },
      { ar: "بيف كرسبو", en: "Beef Crispo fries", price: 130, ing: ["fries", "cheddar", "patty", "texas", "smokedBeef"] },
    ],
    { img: "fries" },
  ),
  cat(
    13,
    "extras",
    "إضافات وصوصات",
    "Extras and sauces",
    "tiles",
    [
      { ar: "صوص كرسبو", en: "Crispo sauce", price: { صغير: 15, كبير: 30 } },
      { ar: "صوص رانش", en: "Ranch", price: { صغير: 15, كبير: 30 } },
      { ar: "صوص بيج تاستي", en: "Big Tasty sauce", price: { صغير: 15, كبير: 30 } },
      { ar: "صوص تايجر", en: "Tiger sauce", price: { صغير: 15, كبير: 30 } },
      { ar: "صوص باربيكيو", en: "BBQ sauce", price: { صغير: 15, كبير: 30 } },
      { ar: "صوص سويت تشيلي", en: "Sweet chili", price: { صغير: 15, كبير: 30 } },
      { ar: "صوص توميه", en: "Toum", price: 25 },
      { ar: "صوص جبنة شيدر", en: "Cheddar sauce", price: { صغير: 30, كبير: 60 } },
      { ar: "كولسلو", en: "Coleslaw", price: { صغير: 25, كبير: 50 } },
      { ar: "أرز", en: "Rice", price: { صغير: 30, كبير: 50 } },
      { ar: "خبز", en: "Bread", price: 7 },
      { ar: "باكت بطاطس تشيز", en: "Cheese fries bucket", price: { صغير: 50, كبير: 60 } },
    ],
    { img: "sauces" },
  ),
  cat(14, "drinks", "مشروبات", "Drinks", "tiles", [
    { ar: "مياه معدنية", en: "Mineral water", price: 15 },
    { ar: "عصير معلب", en: "Juice box", price: 15 },
    { ar: "V Cola", en: "V Cola", price: 25 },
  ]),
];

export const PRODUCTS = new Map<number, { product: Product; category: Category }>();
export const SIZES = new Map<number, Size>();
for (const category of CATALOG)
  for (const product of category.products) {
    PRODUCTS.set(product.id, { product, category });
    product.sizes?.forEach((s) => SIZES.set(s.id, s));
  }

// Family meal sides, shown in the bucket builder.
export const FULL_MEAL = {
  ar: ["توميه", "كولسلو", "خبز", "بطاطس", "لتر بيبسي"],
  en: ["Toum", "Coleslaw", "Bread", "Fries", "1 L Pepsi"],
};
export const VALUE_MEAL = { ar: ["خبز"], en: ["Bread"] };
