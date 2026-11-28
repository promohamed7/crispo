"use client";

import { Check } from "@phosphor-icons/react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { FULL_MEAL, VALUE_MEAL, type Category } from "@/data/menu";
import { money, pick, pickPair, useLang, useT } from "@/lib/i18n";
import { SectionHead } from "./MenuSection";
import { useStore } from "./store";

const EASE = [0.23, 1, 0.32, 1] as const;

// The pile above the rim: a pyramid of rows, filled from the bottom row up.
const ROWS = [6, 5, 4, 3, 2, 1];
const SLOTS = ROWS.flatMap((k, r) =>
  Array.from({ length: k }, (_, i) => {
    const x = (i - (k - 1) / 2) * 38 + (r % 2 ? 4 : -4);
    const seed = (r * 7 + i * 13) % 11;
    return { x, y: -r * 27, rot: (seed - 5) * 9 + (i % 2 ? 160 : 0), r };
  }),
);

const pieces = (name: string) => Number(name.match(/\d+/)?.[0] ?? 0);

export function Bucket({ category }: { category: Category }) {
  const { add } = useStore();
  const { lang } = useLang();
  const t = useT();
  const reduce = useReducedMotion();
  const products = category.products;
  const [idx, setIdx] = useState(3);
  const product = products[idx];
  const [type, setType] = useState<"اقتصادية" | "كاملة">("كاملة");
  const size = product.sizes!.find((s) => s.ar === type) ?? product.sizes![product.sizes!.length - 1];
  const n = pieces(product.ar);
  const mixed = !!product.note; // the 20: half broast, half strips
  const sides = size.ar === "كاملة" ? FULL_MEAL : VALUE_MEAL;

  const mv = useMotionValue(size.priceCents);
  const shown = useTransform(mv, (v) => money(Math.round(v / 100) * 100));
  useEffect(() => {
    const c = animate(mv, size.priceCents, { duration: reduce ? 0 : 0.5, ease: EASE });
    return () => c.stop();
  }, [size.priceCents, mv, reduce]);

  const slots = useMemo(() => SLOTS.slice(0, n), [n]);

  return (
    <section id={category.slug} data-section={category.slug} className="scroll-mt-28 pt-20 lg:pt-32" aria-labelledby={`h-${category.slug}`}>
      <SectionHead category={category} count={products.length} />

      <h3 className="display mt-10 text-[1.75rem] lg:mt-12 lg:text-[2.4rem]">{t.bucketTitle}</h3>

      <div className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-16">
        {/* The stage: the ring at full size, the bucket standing in it. */}
        <div className="relative mx-auto mt-2 h-[372px] w-full max-w-[380px] lg:scale-[1.22]" aria-hidden="true">
          <span className="absolute left-1/2 top-[60px] h-[300px] w-[300px] -translate-x-1/2 rounded-full bg-[var(--flame)]" />
          <span className="absolute left-1/2 top-[48px] h-[324px] w-[324px] -translate-x-1/2 rounded-full border-[3px] border-[var(--flame)]/45" />

          <div className="absolute left-1/2 top-[160px] h-0 w-0">
            <AnimatePresence initial={false}>
              {slots.map((s, i) => (
                <motion.span
                  key={i}
                  className="absolute"
                  style={{ left: s.x - 28, top: s.y - 28, zIndex: 10 - s.r }}
                  initial={reduce ? false : { y: -90, opacity: 0, rotate: s.rot - 40 }}
                  animate={{ y: 0, opacity: 1, rotate: s.rot }}
                  exit={reduce ? { opacity: 0 } : { y: -60, opacity: 0, scale: 0.6, transition: { duration: 0.18 } }}
                  transition={{ type: "spring", duration: 0.55, bounce: 0.35, delay: reduce ? 0 : Math.max(0, i - 8) * 0.03 }}
                >
                  {mixed && i % 2 ? <Strip /> : <Drumstick />}
                </motion.span>
              ))}
            </AnimatePresence>
          </div>

          <BucketBody />

          {/* the count tag, like the one printed on their menu */}
          <div className="absolute start-1 top-[70px] z-30 grid h-[74px] w-[74px] place-items-center rounded-full bg-[var(--ink)] text-[var(--flame-ink)]">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={n}
                className="display text-[2.3rem] leading-none num"
                initial={reduce ? false : { y: 18, opacity: 0, scale: 0.7 }}
                animate={{ y: 3, opacity: 1, scale: 1 }}
                exit={{ y: -18, opacity: 0, scale: 0.7 }}
                transition={{ type: "spring", duration: 0.4, bounce: 0.4 }}
              >
                {n}
              </motion.span>
            </AnimatePresence>
          </div>
        </div>

        <div>
          <p className="mt-6 text-[15px] font-semibold text-[var(--muted)]" id="pieces-label">
            {t.pieces}
          </p>
          <div role="radiogroup" aria-labelledby="pieces-label" className="mt-2 grid grid-cols-6 gap-1.5">
            {products.map((p, i) => {
              const on = i === idx;
              const k = pieces(p.ar);
              return (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  aria-label={t.piecesN(k)}
                  onClick={() => {
                    setIdx(i);
                    if (!p.sizes!.some((s) => s.ar === type)) setType("كاملة");
                  }}
                  className="press relative grid aspect-square place-items-center rounded-full bg-[var(--bg-2)]"
                >
                  {on && (
                    <motion.span layoutId="pieces" className="absolute inset-0 rounded-full bg-[var(--flame)]" transition={{ type: "spring", duration: 0.45, bounce: 0.25 }} />
                  )}
                  <span
                    className={`display relative translate-y-[2px] text-[1.45rem] leading-none num transition-colors duration-200 ${on ? "text-[var(--flame-ink)]" : "text-[var(--ink)]"}`}
                  >
                    {k}
                  </span>
                </button>
              );
            })}
          </div>
          {product.note && <p className="mt-3 text-[15px] text-[var(--flame-2)]">{pickPair(product.note, lang)}</p>}
          {k21(product.ar) && <p className="mt-3 text-[15px] text-[var(--flame-2)]">{lang === "en" ? "Happy Meal bucket" : "باكت الهابي ميل"}</p>}

          <p className="mt-6 text-[15px] font-semibold text-[var(--muted)]" id="type-label">
            {t.mealType}
          </p>
          <div role="radiogroup" aria-labelledby="type-label" className="mt-2 grid grid-cols-2 gap-1 rounded-full bg-[var(--bg-2)] p-1">
            {(["اقتصادية", "كاملة"] as const).map((ty) => {
              const s = product.sizes!.find((x) => x.ar === ty);
              const on = size.ar === ty;
              return (
                <button
                  key={ty}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  disabled={!s}
                  onClick={() => s && setType(ty)}
                  className={`press relative flex h-16 flex-col items-center justify-center rounded-full transition-colors duration-300 disabled:opacity-45 ${on ? "bg-[var(--ink)]" : ""}`}
                >
                  <span className={`relative text-[15px] font-bold transition-colors duration-200 ${on ? "text-[var(--bg)]" : "text-[var(--ink)]"}`}>
                    {lang === "en" ? (ty === "كاملة" ? "Full meal" : "Value meal") : `وجبة ${ty}`}
                  </span>
                  <span className={`relative text-[14px] font-semibold num transition-colors duration-200 ${on ? "text-[var(--flame)]" : "text-[var(--muted)]"}`}>
                    {s ? `${money(s.priceCents)} ${t.currency}` : "—"}
                  </span>
                </button>
              );
            })}
          </div>
          {!product.sizes!.some((s) => s.ar === "اقتصادية") && <p className="mt-2 text-[14px] text-[var(--muted)]">{t.fullOnly}</p>}

          <p className="mt-6 text-[15px] font-semibold text-[var(--muted)]">{t.withIt}</p>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            <AnimatePresence mode="popLayout" initial={false}>
              {(lang === "en" ? sides.en : sides.ar).map((x, i) => (
                <motion.li
                  key={x}
                  layout
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85, transition: { duration: 0.15 } }}
                  transition={{ type: "spring", duration: 0.4, bounce: 0.3, delay: i * 0.03 }}
                  className="flex items-center gap-1.5 rounded-full bg-[var(--bg-2)] px-3 py-1.5 text-[15px] font-medium"
                >
                  <Check size={14} weight="bold" className="text-[var(--flame)]" />
                  {x}
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>

          <button
            type="button"
            onClick={(e) => add({ productId: product.id, sizeId: size.id }, e.currentTarget.getBoundingClientRect())}
            className="press mt-6 flex h-16 w-full items-center justify-between rounded-full bg-[var(--flame)] ps-6 pe-6 text-[var(--flame-ink)]"
          >
            <span className="text-[17px] font-bold">
              {t.addBucket} · {pick(product, lang)}
            </span>
            <span className="display text-[1.6rem] leading-none num">
              <motion.span>{shown}</motion.span> <span className="text-[14px] font-semibold">{t.currency}</span>
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}

const k21 = (ar: string) => ar.startsWith("هابي");

// A drumstick, flat: crust, two darker flakes, the bone with its knuckle.
function Drumstick() {
  return (
    <svg width="56" height="56" viewBox="0 0 44 44">
      <g stroke="#2a1206" strokeWidth="1.6" strokeLinejoin="round">
        <path d="M26 18 L35 30" stroke="#2a1206" strokeWidth="7.2" strokeLinecap="round" />
        <path d="M26 18 L35 30" stroke="#f3e7d4" strokeWidth="4.2" strokeLinecap="round" />
        <circle cx="35.6" cy="32.4" r="3.6" fill="#f3e7d4" />
        <circle cx="38.4" cy="28.8" r="3.6" fill="#f3e7d4" />
        <path d="M7 9c7-7 20-6 23 4 2 8-4 13-11 14-10 1-18-10-12-18z" fill="#d98a3c" />
      </g>
      <path d="M11 11c2-2 5-2 6 0-2 1-4 1-6 0zM15 19c2-1 4 0 4 2-2 0-3 0-4-2zM22 12c1-1 3 0 3 1-1 1-2 1-3-1zM10 17c1-1 2 0 2 1-1 0-2 0-2-1z" fill="#9a4f17" />
    </svg>
  );
}

function Strip() {
  return (
    <svg width="56" height="56" viewBox="0 0 44 44">
      <path d="M6 18c5-5 26-8 32-3 3 3 1 8-3 9-8 3-24 6-29 1-2-2-2-5 0-7z" fill="#e09848" stroke="#2a1206" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M11 19c2-1 3 0 3 1-1 1-2 1-3-1zM20 17c2-1 3 0 3 1-2 1-2 1-3-1zM29 17c1-1 3 0 3 1-1 1-2 1-3-1z" fill="#9a4f17" />
    </svg>
  );
}

// Their bucket: black, a lighter rim, the CRISPO logo on the front.
function BucketBody() {
  return (
    <div className="absolute left-1/2 top-[178px] z-20 h-[178px] w-[236px] -translate-x-1/2">
      <svg viewBox="0 0 236 178" className="absolute inset-0 h-full w-full">
        <path d="M6 18 L230 18 L208 178 L28 178 Z" fill="#141110" />
        <rect x="0" y="0" width="236" height="24" rx="12" fill="#2b2522" />
      </svg>
      <img src="/img/logo.svg" alt="" className="absolute left-1/2 top-[44px] w-[118px] -translate-x-1/2" />
    </div>
  );
}
