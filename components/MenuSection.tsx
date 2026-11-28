"use client";

import { CaretLeft, CaretRight, Fire, Plus } from "@phosphor-icons/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { memo } from "react";
import type { Category, Product, Size } from "@/data/menu";
import { money, pick, pickPair, useLang, useT } from "@/lib/i18n";
import { lineKey } from "@/lib/order";
import { fold } from "@/lib/search";
import { Bucket } from "./Bucket";
import { AddStepper } from "./Stepper";
import { useStore } from "./store";

const EASE = [0.23, 1, 0.32, 1] as const;

function SectionBase({ category, products, q }: { category: Category; products: Product[]; q?: string }) {
  const { lang } = useLang();
  if (category.layout === "bucket" && !q) return <Bucket category={category} />;
  return (
    <section id={category.slug} data-section={category.slug} className="scroll-mt-28 pt-20 lg:pt-32" aria-labelledby={`h-${category.slug}`}>
      <SectionHead category={category} count={products.length} />
      {category.note && <p className="mt-4 max-w-[40ch] text-[15px] leading-relaxed text-[var(--flame-2)]">{pickPair(category.note, lang)}</p>}
      {category.layout === "tiles" ? (
        <ul className="mt-6 grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-3">
          {products.map((p, i) => (
            <Tile key={p.id} product={p} index={i} q={q} />
          ))}
        </ul>
      ) : (
        <ul className="mt-4 lg:mt-8 lg:grid lg:grid-cols-2 lg:gap-x-16 lg:gap-y-2">
          {products.map((p, i) => (
            <Row key={p.id} product={p} index={i} q={q} bullet={category.layout === "meals"} />
          ))}
        </ul>
      )}
    </section>
  );
}

export const MenuSection = memo(SectionBase);

// Name large at the start, its photo inside the ring at the far side.
export function SectionHead({ category, count }: { category: Category; count: number }) {
  const { lang } = useLang();
  const t = useT();
  const reduce = useReducedMotion();
  return (
    <header className="relative flex items-end justify-between gap-4">
      <motion.div
        className="min-w-0 pb-1"
        initial={reduce ? false : { opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.6 }}
        transition={{ duration: 0.55, ease: EASE }}
      >
        <h2 id={`h-${category.slug}`} className="display text-[clamp(2.1rem,10vw,3.1rem)] leading-[1.05] lg:text-[4.6rem]">
          {pick(category, lang)}
        </h2>
        <p className="mt-1 text-[15px] text-[var(--muted)]">{t.items(count)}</p>
      </motion.div>
      {category.img && (
        <motion.div
          className="ring-photo relative h-[clamp(112px,34vw,168px)] w-[clamp(112px,34vw,168px)] shrink-0 lg:h-[280px] lg:w-[280px] outline outline-[3px] outline-offset-[5px] outline-[var(--flame)]"
          initial={reduce ? false : { clipPath: "circle(0% at 50% 50%)", rotate: -20 }}
          whileInView={{ clipPath: "circle(75% at 50% 50%)", rotate: 0 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.8, ease: EASE, delay: 0.08 }}
        >
          <img src={`/img/${category.img}.webp`} alt="" loading="lazy" width={168} height={168} className="h-full w-full object-cover" />
        </motion.div>
      )}
    </header>
  );
}

const hasDistinctPrices = (p: Product) => !!p.sizes && new Set(p.sizes.map((s) => s.priceCents)).size > 1;

function Row({ product, index, q, bullet }: { product: Product; index: number; q?: string; bullet?: boolean }) {
  const { add, openItem } = useStore();
  const { lang } = useLang();
  const t = useT();
  const reduce = useReducedMotion();
  const name = pick(product, lang);
  const ing = product.ing?.map((x) => (lang === "en" ? x[1] : x[0])).join(lang === "en" ? ", " : "، ");
  const note = pickPair(product.note, lang);
  const pills = !!product.sizes;
  const Caret = lang === "en" ? CaretRight : CaretLeft;

  return (
    <motion.li
      initial={reduce ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.45, delay: Math.min(index, 4) * 0.04, ease: EASE }}
    >
      <div
        role="button"
        tabIndex={0}
        onClick={() => openItem(product.id)}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), openItem(product.id))}
        className="press-row -mx-3 rounded-[28px] px-3 py-4"
      >
        <div className="flex items-start gap-3.5">
          {bullet && <Bullet product={product} />}
          <div className="min-w-0 flex-1">
            <h3 className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[17.5px] font-bold leading-snug lg:text-[20px]">
              <Mark text={name} q={q} />
              {product.tag === "hot" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#3a1508] px-2 py-0.5 text-[13px] font-semibold text-[var(--flame-2)]">
                  <Fire size={13} weight="fill" />
                  {t.hot}
                </span>
              )}
              {product.tag === "offer" && <span className="rounded-full bg-[var(--flame)] px-2.5 py-0.5 text-[13px] font-bold text-[var(--flame-ink)]">{t.offer}</span>}
            </h3>
            {ing && <p className="mt-1 text-[15px] leading-relaxed text-[var(--muted)] lg:text-[16px]">{ing}</p>}
            {note && <p className="mt-1 text-[15px] leading-relaxed text-[var(--flame-2)]">{note}</p>}
          </div>
          {!pills && (
            <div className="flex shrink-0 items-center gap-2.5 pt-0.5">
              <Price cents={product.priceCents} />
              {product.choice ? (
                <button
                  type="button"
                  aria-label={`${t.pick}: ${name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    openItem(product.id);
                  }}
                  className="press grid h-11 w-11 place-items-center rounded-full bg-[var(--bg-3)] text-[var(--flame)]"
                >
                  <Caret size={18} weight="bold" />
                </button>
              ) : (
                <AddStepper itemKey={lineKey(product.id)} label={name} onAdd={(r) => add({ productId: product.id }, r)} />
              )}
            </div>
          )}
        </div>
        {pills && (
          <div className={`mt-3 flex gap-2 ${bullet ? "ps-[70px]" : ""}`}>
            {product.sizes!.map((s, k) => (
              <SizePill key={s.id} product={product} size={s} strong={k === product.sizes!.length - 1 && product.sizes!.length > 1} />
            ))}
          </div>
        )}
      </div>
    </motion.li>
  );
}

// The individual meals lead with their piece count inside the ring.
function Bullet({ product }: { product: Product }) {
  const n = product.ar.match(/^\d+/)?.[0];
  return (
    <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[var(--bg-2)] outline outline-2 outline-offset-[3px] outline-[var(--flame)]/70">
      {n ? <span className="display translate-y-[2px] text-[1.9rem] leading-none text-[var(--flame)] num">{n}</span> : <img src="/img/mark.svg" alt="" className="h-9 w-9" />}
    </span>
  );
}

// One tap adds that size; a product with a choice to make opens on that size instead.
function SizePill({ product, size, strong }: { product: Product; size: Size; strong: boolean }) {
  const { add, qtyOf, openItem } = useStore();
  const { lang } = useLang();
  const t = useT();
  const qty = product.choice ? 0 : qtyOf(lineKey(product.id, size.id));
  const label = pick(size, lang);
  return (
    <button
      type="button"
      aria-label={`${pick(product, lang)}، ${label}، ${money(size.priceCents)} ${t.currency}`}
      onClick={(e) => {
        e.stopPropagation();
        if (product.choice) openItem(product.id, size.id);
        else add({ productId: product.id, sizeId: size.id }, e.currentTarget.getBoundingClientRect());
      }}
      className={`press relative flex h-[52px] flex-1 items-center justify-between gap-2 rounded-full ps-4 pe-1.5 ${
        strong ? "bg-[var(--flame)] text-[var(--flame-ink)]" : "bg-[var(--bg-3)] text-[var(--ink)]"
      }`}
    >
      <span className="flex min-w-0 items-baseline gap-2">
        <span className="truncate text-[14.5px] font-semibold">{label}</span>
        <span className="display text-[1.3rem] leading-none num">{money(size.priceCents)}</span>
      </span>
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${strong ? "bg-[var(--flame-ink)] text-[var(--flame)]" : "bg-[var(--ink)] text-[var(--bg)]"}`}>
        <AnimatePresence mode="popLayout" initial={false}>
          {qty > 0 ? (
            <motion.span
              key={qty}
              className="text-[15px] font-bold num"
              initial={{ y: 12, opacity: 0, scale: 0.7 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: -12, opacity: 0, scale: 0.7 }}
              transition={{ type: "spring", duration: 0.35, bounce: 0.4 }}
            >
              {qty}
            </motion.span>
          ) : (
            <motion.span key="plus" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }}>
              <Plus size={17} weight="bold" />
            </motion.span>
          )}
        </AnimatePresence>
      </span>
    </button>
  );
}

function Tile({ product, index, q }: { product: Product; index: number; q?: string }) {
  const { add } = useStore();
  const { lang } = useLang();
  const reduce = useReducedMotion();
  const name = pick(product, lang);
  return (
    <motion.li
      initial={reduce ? false : { opacity: 0, scale: 0.94, y: 10 }}
      whileInView={{ opacity: 1, scale: 1, y: 0 }}
      viewport={{ once: true, amount: 0.5 }}
      transition={{ type: "spring", duration: 0.5, bounce: 0.25, delay: (index % 2) * 0.05 }}
      className="flex min-h-[112px] flex-col justify-between rounded-[26px] bg-[var(--bg-2)] p-3.5"
    >
      <h3 className="text-[15.5px] font-semibold leading-snug">
        <Mark text={name} q={q} />
      </h3>
      {product.sizes ? (
        <div className="mt-2 flex gap-1.5">
          {product.sizes.map((s) => (
            <MiniSize key={s.id} product={product} size={s} />
          ))}
        </div>
      ) : (
        <div className="mt-2 flex items-center justify-between gap-2">
          <Price cents={product.priceCents} />
          <AddStepper itemKey={lineKey(product.id)} label={name} onAdd={(r) => add({ productId: product.id }, r)} />
        </div>
      )}
    </motion.li>
  );
}

function MiniSize({ product, size }: { product: Product; size: Size }) {
  const { add, qtyOf } = useStore();
  const { lang } = useLang();
  const qty = qtyOf(lineKey(product.id, size.id));
  const small = size.ar === "صغير";
  return (
    <button
      type="button"
      aria-label={`${pick(product, lang)}، ${pick(size, lang)}`}
      onClick={(e) => add({ productId: product.id, sizeId: size.id }, e.currentTarget.getBoundingClientRect())}
      className={`press relative flex h-11 flex-1 items-center justify-center gap-1 rounded-full text-[14px] font-bold ${small ? "bg-[var(--bg-3)]" : "bg-[var(--flame)] text-[var(--flame-ink)]"}`}
    >
      <span>{small ? "S" : "L"}</span>
      <span className="num">{money(size.priceCents)}</span>
      {qty > 0 && (
        <span className="absolute -end-1 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-[var(--ink)] px-1 text-[12px] font-bold text-[var(--bg)] num">{qty}</span>
      )}
    </button>
  );
}

export function Price({ cents, from }: { cents: number; from?: boolean }) {
  const t = useT();
  return (
    <span className="whitespace-nowrap text-[var(--flame)]">
      {from && <span className="me-1 text-[13px] font-medium text-[var(--muted)]">{t.from}</span>}
      <span className="display text-[1.4rem] leading-none num">{money(cents)}</span>
      <span className="ms-1 text-[13px] font-medium text-[var(--muted)]">{t.currency}</span>
    </span>
  );
}

export { hasDistinctPrices };

function Mark({ text, q }: { text: string; q?: string }) {
  if (!q) return <>{text}</>;
  const i = fold(text).indexOf(fold(q));
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded bg-[var(--flame)]/40 px-0.5 text-inherit">{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}
