"use client";

import { Minus, Plus, Trash } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useT } from "@/lib/i18n";
import { useStore } from "./store";

const SPRING = { type: "spring", duration: 0.38, bounce: 0.25 } as const;

// A round "+" (the ring again) that becomes − qty + once the item is in the order.
export function AddStepper({ itemKey, label, onAdd }: { itemKey: string; label: string; onAdd: (rect: DOMRect) => void }) {
  const { qtyOf, setQty } = useStore();
  const t = useT();
  const qty = qtyOf(itemKey);

  return (
    <motion.div layout transition={SPRING} className="relative shrink-0" style={{ borderRadius: 999 }}>
      <AnimatePresence mode="popLayout" initial={false}>
        {qty === 0 ? (
          <motion.button
            key="add"
            type="button"
            aria-label={t.addOne(label)}
            onClick={(e) => {
              e.stopPropagation();
              onAdd(e.currentTarget.getBoundingClientRect());
            }}
            className="press grid h-11 w-11 place-items-center rounded-full bg-[var(--flame)] text-[var(--flame-ink)]"
            initial={{ scale: 0.6, opacity: 0, filter: "blur(4px)" }}
            animate={{ scale: 1, opacity: 1, filter: "blur(0px)" }}
            exit={{ scale: 0.6, opacity: 0, filter: "blur(4px)" }}
            transition={SPRING}
          >
            <Plus size={20} weight="bold" />
          </motion.button>
        ) : (
          <motion.div
            key="step"
            onClick={(e) => e.stopPropagation()}
            className="flex h-11 items-center gap-1 rounded-full bg-[var(--ink)] p-1 text-[var(--bg)]"
            initial={{ scale: 0.7, opacity: 0, filter: "blur(4px)" }}
            animate={{ scale: 1, opacity: 1, filter: "blur(0px)" }}
            exit={{ scale: 0.7, opacity: 0, filter: "blur(4px)" }}
            transition={SPRING}
          >
            <button type="button" aria-label={`${t.lessOne}: ${label}`} onClick={() => setQty(itemKey, qty - 1)} className="press grid h-9 w-9 place-items-center rounded-full">
              {qty === 1 ? <Trash size={17} weight="bold" /> : <Minus size={17} weight="bold" />}
            </button>
            <span className="relative grid w-6 place-items-center overflow-hidden font-bold num" aria-live="polite">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={qty}
                  initial={{ y: 14, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -14, opacity: 0 }}
                  transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                >
                  {qty}
                </motion.span>
              </AnimatePresence>
            </span>
            <button
              type="button"
              aria-label={`${t.moreOne}: ${label}`}
              onClick={(e) => onAdd(e.currentTarget.getBoundingClientRect())}
              className="press grid h-9 w-9 place-items-center rounded-full bg-[var(--flame)] text-[var(--flame-ink)]"
            >
              <Plus size={17} weight="bold" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
