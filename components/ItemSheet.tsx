"use client";

import { Minus, Plus } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { CHOICES, PRODUCTS, type Category, type Product } from "@/data/menu";
import { money, pick, pickPair, useLang, useT } from "@/lib/i18n";
import { Sheet } from "./Sheet";
import { useStore } from "./store";

const EASE = [0.23, 1, 0.32, 1] as const;

export type Opened = { id: number; sizeId?: number } | null;

export function ItemSheet({ opened, onClose }: { opened: Opened; onClose: () => void }) {
  // Keep the last item rendered while the sheet animates out.
  const [last, setLast] = useState(opened);
  useEffect(() => {
    if (opened) setLast(opened);
  }, [opened]);
  const shown = opened ?? last;
  const hit = shown ? PRODUCTS.get(shown.id) : undefined;
  const t = useT();

  return (
    <Sheet open={!!opened} onClose={onClose} label={hit ? pick(hit.product, t.lang) : "item"} className="rounded-t-[32px] bg-[var(--bg-2)]">
      {hit && shown && <Body key={`${shown.id}:${shown.sizeId ?? 0}`} product={hit.product} category={hit.category} initialSize={shown.sizeId} onClose={onClose} />}
    </Sheet>
  );
}

function Seg<T extends string | number>({ items, value, onChange, id }: { items: { v: T; label: string; sub?: string }[]; value: T; onChange: (v: T) => void; id: string }) {
  return (
    <div role="radiogroup" className="relative grid gap-1 rounded-full bg-[var(--bg-3)] p-1" style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
      {items.map((it) => {
        const on = it.v === value;
        return (
          <button
            key={String(it.v)}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(it.v)}
            className="press relative flex h-14 flex-col items-center justify-center rounded-full"
          >
            {on && <motion.span layoutId={id} className="absolute inset-0 rounded-full bg-[var(--flame)]" transition={{ type: "spring", duration: 0.4, bounce: 0.2 }} />}
            <span className={`relative text-[15px] font-bold leading-tight transition-colors duration-200 ${on ? "text-[var(--flame-ink)]" : "text-[var(--ink)]"}`}>
              {it.label}
            </span>
            {it.sub && (
              <span className={`relative text-[13px] leading-tight num transition-colors duration-200 ${on ? "text-[var(--flame-ink)]" : "text-[var(--muted)]"}`}>{it.sub}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function Body({ product, category, initialSize, onClose }: { product: Product; category: Category; initialSize?: number; onClose: () => void }) {
  const { add } = useStore();
  const { lang } = useLang();
  const t = useT();
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  const [sizeId, setSizeId] = useState(initialSize ?? product.sizes?.[0].id);
  const [choice, setChoice] = useState(0);
  const size = product.sizes?.find((s) => s.id === sizeId);
  const unit = size?.priceCents ?? product.priceCents;
  const ch = product.choice ? CHOICES[product.choice] : undefined;

  return (
    <div className="overflow-y-auto overscroll-contain px-5 pb-[calc(env(safe-area-inset-bottom)+20px)]">
      <div className="relative mx-auto mt-1 grid h-[200px] place-items-center">
        {category.img ? (
          <motion.div
            className="ring-photo h-[184px] w-[184px] outline outline-[3px] outline-offset-[6px] outline-[var(--flame)]"
            initial={{ clipPath: "circle(10% at 50% 50%)", rotate: -30, scale: 0.9 }}
            animate={{ clipPath: "circle(50% at 50% 50%)", rotate: 0, scale: 1 }}
            transition={{ duration: 0.6, ease: EASE, delay: 0.05 }}
          >
            <img src={`/img/${category.img}.webp`} alt="" className="h-full w-full object-cover" />
          </motion.div>
        ) : (
          <motion.img
            src="/img/mark.svg"
            alt=""
            className="flicker w-[150px]"
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", duration: 0.6, bounce: 0.3 }}
          />
        )}
      </div>

      <motion.div initial="h" animate="v" variants={{ v: { transition: { staggerChildren: 0.06, delayChildren: 0.12 } } }} className="mt-4 text-center">
        <motion.p
          variants={{ h: { opacity: 0, y: 12 }, v: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE } } }}
          className="text-[15px] font-semibold text-[var(--flame)]"
        >
          {pick(category, lang)}
        </motion.p>
        <motion.h2 variants={{ h: { opacity: 0, y: 12 }, v: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE } } }} className="display mt-1 text-[2.2rem]">
          {pick(product, lang)}
        </motion.h2>
        {product.note && (
          <motion.p variants={{ h: { opacity: 0, y: 12 }, v: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE } } }} className="mt-1 text-[15px] text-[var(--flame-2)]">
            {pickPair(product.note, lang)}
          </motion.p>
        )}
      </motion.div>

      {product.ing && (
        <div className="mt-5">
          <p className="mb-2 text-[15px] font-semibold text-[var(--muted)]">{t.inside}</p>
          <ul className="flex flex-wrap gap-1.5">
            {product.ing.map((x, i) => (
              <motion.li
                key={x[0]}
                className="rounded-full bg-[var(--bg-3)] px-3 py-1.5 text-[15px] font-medium"
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: "spring", duration: 0.4, bounce: 0.3, delay: 0.2 + i * 0.03 }}
              >
                {lang === "en" ? x[1] : x[0]}
              </motion.li>
            ))}
          </ul>
        </div>
      )}

      {product.sizes && product.sizes.length > 1 && (
        <div className="mt-5">
          <p className="mb-2 text-[15px] font-semibold text-[var(--muted)]">{t.size}</p>
          <Seg
            id="size"
            value={sizeId!}
            onChange={setSizeId}
            items={product.sizes.map((s) => ({
              v: s.id,
              label: [pick(s, lang), s.sub && (lang === "en" ? s.sub.replace("جم", "g") : s.sub)].filter(Boolean).join(" "),
              sub: `${money(s.priceCents)} ${t.currency}`,
            }))}
          />
        </div>
      )}

      {ch && (
        <div className="mt-5">
          <p className="mb-2 text-[15px] font-semibold text-[var(--muted)]">{pick(ch, lang)}</p>
          <Seg id="choice" value={choice} onChange={setChoice} items={ch.options.map((o, k) => ({ v: k, label: pick(o, lang) }))} />
        </div>
      )}

      <label className="mt-5 block">
        <span className="mb-2 block text-[15px] font-semibold text-[var(--muted)]">{t.itemNote}</span>
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t.notesPh} className="field" maxLength={120} />
      </label>

      <div className="mt-6 flex items-center gap-3">
        <div className="flex h-16 items-center gap-1 rounded-full bg-[var(--bg-3)] p-1.5">
          <button type="button" aria-label={t.lessOne} onClick={() => setQty((q) => Math.max(1, q - 1))} className="press grid h-12 w-12 place-items-center rounded-full">
            <Minus size={18} weight="bold" />
          </button>
          <span className="relative grid w-7 place-items-center overflow-hidden text-[18px] font-bold num" aria-live="polite">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span key={qty} initial={{ y: 18, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -18, opacity: 0 }} transition={{ duration: 0.22, ease: EASE }}>
                {qty}
              </motion.span>
            </AnimatePresence>
          </span>
          <button
            type="button"
            aria-label={t.moreOne}
            onClick={() => setQty((q) => q + 1)}
            className="press grid h-12 w-12 place-items-center rounded-full bg-[var(--ink)] text-[var(--bg)]"
          >
            <Plus size={18} weight="bold" />
          </button>
        </div>
        <button
          type="button"
          onClick={(e) => {
            add({ productId: product.id, sizeId, choice: ch ? choice : undefined, note: note.trim() || undefined }, e.currentTarget.getBoundingClientRect(), qty);
            onClose();
          }}
          className="press flex h-16 flex-1 items-center justify-between gap-2 rounded-full bg-[var(--flame)] px-5 text-[17px] font-bold text-[var(--flame-ink)]"
        >
          <span className="whitespace-nowrap">{t.add}</span>
          <span className="display whitespace-nowrap text-[1.4rem] leading-none num">
            {money(unit * qty)} {t.currency}
          </span>
        </button>
      </div>
    </div>
  );
}
