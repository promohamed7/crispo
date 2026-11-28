"use client";

import { ArrowDown, FacebookLogo, MagnifyingGlass, MagnifyingGlassMinus, MapPin, NavigationArrow, Phone, WhatsappLogo, X } from "@phosphor-icons/react";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { CATALOG, STORE } from "@/data/menu";
import { flyToCart, haptic } from "@/lib/fly";
import { LangCtx, STRINGS, pick, useLang, useT, type Lang } from "@/lib/i18n";
import { cartReducer, imgOf, lineKey, resolve, totals, type Customer, type Line } from "@/lib/order";
import { fold } from "@/lib/search";
import { CartBar } from "./CartBar";
import { CartSheet } from "./CartSheet";
import { ItemSheet, type Opened } from "./ItemSheet";
import { MenuSection } from "./MenuSection";
import { StoreCtx, useStore, type Store } from "./store";

const EASE = [0.23, 1, 0.32, 1] as const;

const read = <V,>(k: string, d: V): V => {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as V) : d;
  } catch {
    return d;
  }
};
const write = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* storage unavailable */
  }
};

const EMPTY: Customer = { type: "DELIVERY", table: "", name: "", phone: "", address: "", notes: "" };

export default function MenuApp() {
  const [lang, setLangState] = useState<Lang>("ar");
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    write("crispo-lang", l);
  }, []);
  useEffect(() => {
    const saved = read<Lang | null>("crispo-lang", null);
    if (saved === "en") setLangState("en");
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = STRINGS[lang].dir;
  }, [lang]);
  const langValue = useMemo(() => ({ lang, setLang }), [lang, setLang]);

  return (
    <LangCtx.Provider value={langValue}>
      <MotionConfig reducedMotion="user">
        <Menu />
      </MotionConfig>
    </LangCtx.Provider>
  );
}

function Menu() {
  const t = useT();
  const { lang } = useLang();
  const [lines, dispatch] = useReducer(cartReducer, [] as Line[]);
  const [customer, setCustomer] = useState<Customer>(EMPTY);
  const [lockedTable, setLockedTable] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(CATALOG[0].slug);
  const [opened, setOpened] = useState<Opened>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const badgeRef = useRef<HTMLSpanElement | null>(null);
  const tabsRef = useRef<HTMLDivElement | null>(null);
  const jumping = useRef(false);

  // Restore the order; a table QR carries ?table=7.
  useEffect(() => {
    dispatch({ type: "load", lines: read<Line[]>("crispo-cart", []) });
    const saved = read<Customer | null>("crispo-customer", null);
    const table = new URLSearchParams(window.location.search).get("table");
    if (table) {
      setCustomer({ ...(saved ?? EMPTY), type: "DINE_IN", table });
      setLockedTable(true);
    } else if (saved) setCustomer({ ...saved, type: saved.type === "DINE_IN" ? "DELIVERY" : saved.type });
    setReady(true);
  }, []);
  useEffect(() => void (ready && write("crispo-cart", lines)), [lines, ready]);
  useEffect(() => void (ready && write("crispo-customer", customer)), [customer, ready]);

  const resolved = useMemo(() => resolve(lines), [lines]);
  const tot = useMemo(() => totals(resolved), [resolved]);
  const qtyMap = useMemo(() => {
    const m = new Map<string, number>();
    for (const l of resolved) {
      m.set(l.key, l.qty);
      // the row's own stepper counts every line of that product and size without a note or choice
      const plain = lineKey(l.productId, l.sizeId);
      if (plain !== l.key && l.note == null && l.choice == null) m.set(plain, (m.get(plain) ?? 0) + l.qty);
    }
    return m;
  }, [resolved]);

  const add = useCallback<Store["add"]>((line, from, qty) => {
    dispatch({ type: "add", line, qty });
    haptic();
    if (from) requestAnimationFrame(() => flyToCart(from, imgOf(line.productId), badgeRef.current));
  }, []);
  const setQty = useCallback((key: string, qty: number) => {
    dispatch({ type: "set", key, qty });
    haptic(8);
  }, []);
  const store = useMemo<Store>(() => ({ qtyOf: (k) => qtyMap.get(k) ?? 0, add, setQty, openItem: (id, sizeId) => setOpened({ id, sizeId }) }), [qtyMap, add, setQty]);

  const q = fold(query.trim());
  const visible = useMemo(
    () =>
      CATALOG.map((c) => ({
        c,
        products: !q
          ? c.products
          : fold(c.ar).includes(q) || fold(c.en).includes(q)
            ? c.products
            : c.products.filter((p) => fold(p.ar).includes(q) || fold(p.en).includes(q) || p.ing?.some((x) => fold(x[0]).includes(q) || fold(x[1]).includes(q))),
      })).filter((v) => v.products.length > 0),
    [q],
  );

  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>("[data-section]");
    const io = new IntersectionObserver(
      (entries) => {
        if (jumping.current) return;
        const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (hit) setActive(hit.target.id);
      },
      { rootMargin: "-120px 0px -60% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [visible]);

  useEffect(() => {
    const strip = tabsRef.current;
    const chip = strip?.querySelector<HTMLElement>(`[data-tab="${active}"]`);
    if (!strip || !chip) return;
    const left = chip.offsetLeft - strip.clientWidth / 2 + chip.clientWidth / 2;
    strip.scrollTo({ left, behavior: "smooth" });
  }, [active, lang]);

  const jump = (slug: string) => {
    const el = document.getElementById(slug);
    if (!el) return;
    setActive(slug);
    haptic(6);
    jumping.current = true;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 70, behavior: "smooth" });
    window.setTimeout(() => (jumping.current = false), 900);
  };

  return (
    <StoreCtx.Provider value={store}>
      <div className="mx-auto w-full max-w-[560px] overflow-x-clip px-4 lg:max-w-[1180px] lg:px-10">
        <TopBar table={lockedTable ? customer.table : ""} />
        <Hero onSee={() => jump(CATALOG[0].slug)} />
        <Search query={query} setQuery={setQuery} />

        <nav aria-label={t.sections} className="sticky top-0 z-20 -mx-4 bg-[var(--bg)] pb-2.5 pt-[calc(env(safe-area-inset-top)+10px)]">
          <div ref={tabsRef} className="no-scrollbar overflow-x-auto px-4">
            <div className="flex w-max gap-1.5">
              {visible.map(({ c }) => {
                const on = active === c.slug;
                return (
                  <button
                    key={c.slug}
                    data-tab={c.slug}
                    type="button"
                    onClick={() => jump(c.slug)}
                    aria-current={on ? "true" : undefined}
                    className="press relative flex h-11 items-center gap-2 rounded-full px-4 text-[15px] font-semibold"
                  >
                    {on && <motion.span layoutId="tab" className="absolute inset-0 rounded-full bg-[var(--flame)]" transition={{ type: "spring", duration: 0.45, bounce: 0.2 }} />}
                    <span className={`relative whitespace-nowrap transition-colors duration-200 ${on ? "text-[var(--flame-ink)]" : "text-[var(--ink)]"}`}>{pick(c, lang)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </nav>

        <main className="pb-40">
          <AnimatePresence mode="wait" initial={false}>
            {visible.length === 0 ? (
              <motion.div key="empty" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="grid place-items-center py-20 text-center">
                <MagnifyingGlassMinus size={56} weight="thin" className="text-[var(--muted)]" />
                <p className="display mt-3 text-[1.6rem]">{t.noResults}</p>
                <button type="button" onClick={() => setQuery("")} className="press mt-5 rounded-full bg-[var(--flame)] px-6 py-3 text-[15px] font-bold text-[var(--flame-ink)]">
                  {t.clear}
                </button>
              </motion.div>
            ) : (
              <motion.div key={q ? "results" : "all"} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                {visible.map(({ c, products }) => (
                  <div key={c.slug}>
                    <MenuSection category={c} products={products} q={q ? query.trim() : undefined} />
                    {!q && c.slug === "meals" && <Offer />}
                    {!q && c.slug === "chicken" && <Showcase />}
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
          <Visit />
          <Footer />
        </main>
      </div>

      <CartBar ref={badgeRef} count={tot.count} totalCents={tot.totalCents} onOpen={() => setCartOpen(true)} />
      <ItemSheet opened={opened} onClose={() => setOpened(null)} />
      <CartSheet
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        lines={resolved}
        customer={customer}
        setCustomer={setCustomer}
        onClear={() => dispatch({ type: "clear" })}
        lockedTable={lockedTable}
      />
    </StoreCtx.Provider>
  );
}

function TopBar({ table }: { table: string }) {
  const { lang, setLang } = useLang();
  const t = useT();
  return (
    <header className="relative z-10 flex items-center justify-between pb-2 pt-[calc(env(safe-area-inset-top)+14px)]">
      <span className="flex items-center gap-2">
        <img src="/img/mark.svg" alt="" className="flicker h-11 w-11" />
        <span className="display text-[1.6rem] leading-none" dir="ltr">
          CRISPO
        </span>
      </span>
      <div className="flex items-center gap-2">
        {table && <span className="rounded-full bg-[var(--bg-3)] px-3 py-2 text-[14px] font-bold">{t.table(table)}</span>}
        <button
          type="button"
          onClick={() => setLang(lang === "ar" ? "en" : "ar")}
          aria-label={t.switchLabel}
          className="press grid h-11 min-w-11 place-items-center rounded-full bg-[var(--bg)] px-3 text-[15px] font-bold"
        >
          {t.switchTo}
        </button>
        <a href={`tel:${STORE.phones[0]}`} aria-label={t.callUs} className="press grid h-11 w-11 place-items-center rounded-full bg-[var(--bg)] text-[var(--flame)]">
          <Phone size={20} weight="fill" />
        </a>
      </div>
    </header>
  );
}

// Their own photographs, crossfading slowly inside the ring.
const HERO = [
  { src: "/img/tray.webp", pos: "30% 55%" },
  { src: "/img/chicken.webp", pos: "50% 50%" },
  { src: "/img/family.webp", pos: "50% 50%" },
];

function Hero({ onSee }: { onSee: () => void }) {
  const t = useT();
  const { lang } = useLang();
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);

  useEffect(() => {
    if (reduce) return;
    const id = window.setInterval(() => !document.hidden && setI((n) => (n + 1) % HERO.length), 5600);
    return () => window.clearInterval(id);
  }, [reduce]);

  return (
    <section className="relative isolate pt-4 lg:grid lg:min-h-[calc(100svh-90px)] lg:grid-cols-2 lg:items-center lg:gap-16 lg:pt-0" aria-labelledby="hero-title">
      {/* the ring of the mark, at the size of a building, cropped by the screen */}
      <span
        aria-hidden="true"
        className="hero-disc pointer-events-none absolute -end-[46vw] -top-[22vw] -z-10 aspect-square w-[118vw] max-w-[680px] rounded-full bg-[var(--flame)] min-[560px]:-end-[260px] min-[560px]:-top-[120px] lg:-end-[240px] lg:-top-[200px] lg:max-w-[820px]"
      />

      <motion.div
        className="hero-ring ring-photo relative mx-auto aspect-square w-[82%] max-w-[420px] outline lg:order-2 lg:w-full lg:max-w-[540px] outline-[5px] outline-offset-[8px] outline-[var(--bg)]"
        initial={reduce ? false : { clipPath: "circle(18% at 50% 50%)", rotate: -25 }}
        animate={{ clipPath: "circle(50% at 50% 50%)", rotate: 0 }}
        transition={{ duration: 1.1, ease: EASE }}
      >
        {HERO.map((h, k) => (
          <img
            key={h.src}
            src={h.src}
            alt={k === 0 ? (lang === "en" ? "A tray of CRISPO strips and fries" : "صينية استربس وبطاطس من كرسبو") : ""}
            width={420}
            height={420}
            className="absolute inset-0 h-full w-full object-cover transition-opacity duration-[1600ms] ease-in-out"
            style={{ objectPosition: h.pos, opacity: i === k ? 1 : 0 }}
          />
        ))}
      </motion.div>

      <div className="lg:order-1">
        <motion.img
          src="/img/logo.svg"
          alt=""
          className="mx-auto mt-8 w-[46%] max-w-[230px] lg:mx-0 lg:mt-0 lg:w-[220px]"
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.6, ease: EASE }}
        />
        <motion.h1
          id="hero-title"
          className="display mt-6 text-center text-[clamp(2.4rem,11vw,3.4rem)] leading-[1.1] lg:text-start lg:text-[clamp(3.4rem,5vw,4.6rem)]"
          initial={reduce ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.6, ease: EASE }}
        >
          {t.headline}
        </motion.h1>
        <motion.p
          className="mx-auto mt-3 max-w-[34ch] text-center text-[16.5px] leading-relaxed lg:mx-0 lg:mt-5 lg:text-start lg:text-[19px]"
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.62, duration: 0.6, ease: EASE }}
        >
          {t.heroSub}
        </motion.p>
        <motion.div
          className="mt-6 flex justify-center lg:mt-8 lg:justify-start"
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.74, duration: 0.6, ease: EASE }}
        >
          <button type="button" onClick={onSee} className="press flex h-14 items-center gap-2 rounded-full bg-[var(--flame)] px-7 text-[17px] font-bold text-[var(--flame-ink)]">
            {t.seeMenu}
            <ArrowDown size={18} weight="bold" />
          </button>
        </motion.div>
        <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-[15px] text-[var(--muted)] lg:justify-start">
          <MapPin size={16} weight="fill" className="shrink-0 text-[var(--flame)]" />
          {pick(STORE.address, lang)}
        </p>
      </div>
    </section>
  );
}

function Search({ query, setQuery }: { query: string; setQuery: (v: string) => void }) {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  return (
    <label className="relative mt-8 flex h-14 items-center lg:max-w-[560px] gap-2 rounded-full bg-[var(--bg-2)] pe-1.5 ps-5 outline-2 outline-[var(--flame)] focus-within:outline">
      <MagnifyingGlass size={20} weight="bold" className="shrink-0 text-[var(--flame)]" />
      <span className="sr-only">{t.search}</span>
      <input
        ref={input}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={(e) => {
          const top = e.currentTarget.getBoundingClientRect().top + window.scrollY - 80;
          window.setTimeout(() => window.scrollTo({ top, behavior: "smooth" }), 250);
        }}
        placeholder={t.search}
        enterKeyHint="search"
        className="h-full min-w-0 flex-1 bg-transparent text-[16px] text-[var(--ink)] outline-none placeholder:text-[var(--faint)]"
      />
      <AnimatePresence>
        {query && (
          <motion.button
            type="button"
            aria-label={t.clear}
            onClick={() => {
              setQuery("");
              input.current?.focus();
            }}
            className="press grid h-11 w-11 place-items-center rounded-full bg-[var(--flame)] text-[var(--flame-ink)]"
            initial={{ scale: 0.5, opacity: 0, rotate: -90 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            exit={{ scale: 0.5, opacity: 0, rotate: 90 }}
            transition={{ type: "spring", duration: 0.35, bounce: 0.3 }}
          >
            <X size={16} weight="bold" />
          </motion.button>
        )}
      </AnimatePresence>
    </label>
  );
}

// Their own post: the 10-strip tray.
function Offer() {
  const { lang } = useLang();
  const t = useT();
  const { add } = useStore();
  const reduce = useReducedMotion();
  const id = 206;
  return (
    <motion.figure
      className="relative mt-8 overflow-hidden rounded-[32px] bg-[var(--bg-2)] lg:grid lg:grid-cols-2 lg:items-end"
      initial={reduce ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.6, ease: EASE }}
    >
      <img
        src="/img/offer.webp"
        alt={lang === "en" ? "10 CRISPO strips with fries, bread and sauces" : "10 قطع استربس من كرسبو مع بطاطس وخبز وصوصات"}
        loading="lazy"
        width={810}
        height={1080}
        className="aspect-[4/5] w-full object-cover"
      />
      <figcaption className="flex items-center justify-between gap-3 p-4 lg:flex-col lg:items-start lg:gap-6 lg:p-10">
        <span className="text-[16px] font-bold lg:display lg:text-[2.6rem] lg:leading-tight">{lang === "en" ? "10 strips for 380 EGP" : "10 قطع استربس بـ380 ج"}</span>
        <button
          type="button"
          onClick={(e) => add({ productId: id }, e.currentTarget.getBoundingClientRect())}
          className="press h-12 shrink-0 rounded-full bg-[var(--flame)] px-5 text-[15px] font-bold text-[var(--flame-ink)]"
        >
          {t.add}
        </button>
      </figcaption>
    </motion.figure>
  );
}

// The two zones side by side: two rings that overlap like the two burgers they hold.
function Showcase() {
  const { lang } = useLang();
  const reduce = useReducedMotion();
  const rings = [
    { src: "/img/chicken.webp", alt: lang === "en" ? "A crispy chicken burger" : "برجر تشيكن مقرمش", from: -1 },
    { src: "/img/beef.webp", alt: lang === "en" ? "A double beef burger" : "برجر بيف دبل", from: 1 },
  ];
  return (
    <figure className="mt-20 grid place-items-center">
      <div className="flex w-full max-w-[560px] justify-center">
        {rings.map((r, k) => (
          <motion.div
            key={r.src}
            className={`ring-photo aspect-square w-[50%] outline outline-[4px] outline-offset-[6px] outline-[var(--flame)] ${k ? "-ms-[8%] mt-[14%]" : ""}`}
            initial={reduce ? false : { clipPath: "circle(12% at 50% 50%)", x: r.from * 30 }}
            whileInView={{ clipPath: "circle(50% at 50% 50%)", x: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.9, ease: EASE, delay: k * 0.12 }}
          >
            <img src={r.src} alt={r.alt} loading="lazy" width={300} height={300} className="h-full w-full object-cover" />
          </motion.div>
        ))}
      </div>
      <figcaption className="display mt-6 text-center text-[1.7rem]">{lang === "en" ? "Chicken or beef? Both." : "تشيكن ولا بيف؟ الاتنين."}</figcaption>
    </figure>
  );
}

function Visit() {
  const { lang } = useLang();
  const t = useT();
  const reduce = useReducedMotion();
  return (
    <section id="visit" className="pt-24 lg:grid lg:grid-cols-2 lg:items-start lg:gap-16" aria-labelledby="visit-title">
      <div>
        <h2 id="visit-title" className="display text-[clamp(2.1rem,10vw,3.1rem)] leading-[1.05] lg:text-[4.6rem]">
          {t.visitTitle}
        </h2>
        <p className="mt-2 max-w-[36ch] text-[16px] leading-relaxed lg:text-[19px]">{t.visitBody}</p>
        <div className="ring-photo mt-8 hidden aspect-square w-[340px] outline outline-[4px] outline-offset-[8px] outline-[var(--flame)] lg:block">
          <img
            src="/img/captain.webp"
            alt={lang === "en" ? "Captain Crispo, the CRISPO mascot" : "كابتن كرسبو"}
            loading="lazy"
            width={340}
            height={340}
            className="h-full w-full object-cover object-top"
          />
        </div>
      </div>

      {/* a coupon to keep: the address above the perforation, the ways to order below */}
      <motion.div
        className="coupon relative mt-8 rounded-[32px] lg:mt-0 bg-[var(--flame)] text-[var(--flame-ink)]"
        style={{ ["--cut" as string]: "176px" }}
        initial={reduce ? false : { opacity: 0, y: 30, rotate: -2 }}
        whileInView={{ opacity: 1, y: 0, rotate: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ type: "spring", duration: 0.8, bounce: 0.25 }}
      >
        <div className="flex h-[176px] flex-col justify-between p-6">
          <img src="/img/mark.svg" alt="" className="h-14 w-14 [filter:brightness(0)]" />
          <div>
            <p className="display text-[1.7rem] leading-tight">{pick(STORE.address, lang)}</p>
          </div>
        </div>
        <span aria-hidden="true" className="absolute inset-x-6 top-[176px] border-t-[5px] border-dotted border-[var(--bg)]" />
        <div className="space-y-2.5 p-6 pt-8">
          <a
            href={`https://wa.me/${STORE.whatsapp}`}
            target="_blank"
            rel="noopener"
            className="press flex h-14 items-center justify-center gap-2 rounded-full bg-[var(--bg)] text-[16px] font-bold text-[var(--ink)]"
          >
            <WhatsappLogo size={22} weight="fill" className="text-[var(--flame)]" />
            {t.whatsapp}
          </a>
          <div className="grid grid-cols-2 gap-2.5">
            {STORE.phones.map((p) => (
              <a
                key={p}
                href={`tel:${p}`}
                className="press flex h-14 items-center justify-center gap-1.5 rounded-full bg-[var(--flame-ink)]/10 text-[16px] font-bold num"
                dir="ltr"
              >
                <Phone size={17} weight="fill" />
                {p}
              </a>
            ))}
          </div>
          <a
            href={STORE.maps}
            target="_blank"
            rel="noopener"
            className="press flex h-14 items-center justify-center gap-2 rounded-full bg-[var(--flame-ink)]/10 text-[16px] font-bold"
          >
            <NavigationArrow size={18} weight="fill" />
            {t.directions}
          </a>
        </div>
      </motion.div>
    </section>
  );
}

function Footer() {
  const t = useT();
  return (
    <footer className="mt-24 flex flex-col items-center text-center">
      <img src="/img/logo.svg" alt="CRISPO Fried Chicken" className="w-full max-w-[420px]" />
      <a href={STORE.facebook} target="_blank" rel="noopener" aria-label="Facebook" className="press mt-8 grid h-12 w-12 place-items-center rounded-full bg-[var(--bg-3)]">
        <FacebookLogo size={22} weight="fill" />
      </a>
      <p className="mt-6 max-w-[40ch] text-[13px] text-[var(--faint)]">{t.credit}</p>
    </footer>
  );
}
