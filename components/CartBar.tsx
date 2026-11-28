"use client";

import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { forwardRef, useEffect, useRef } from "react";
import { money, useT } from "@/lib/i18n";

type Props = { count: number; totalCents: number; onOpen: () => void };

// The ring with the flame catches every item that flies into the order, and throws sparks.
export const CartBar = forwardRef<HTMLSpanElement, Props>(function CartBar({ count, totalCents, onOpen }, ref) {
  const reduce = useReducedMotion();
  const t = useT();
  const mv = useMotionValue(totalCents);
  const text = useTransform(mv, (v) => money(Math.round(v)));
  const target = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const c = animate(mv, totalCents, { duration: reduce ? 0 : 0.6, ease: [0.23, 1, 0.32, 1] });
    return () => c.stop();
  }, [totalCents, mv, reduce]);

  useEffect(() => {
    const el = target.current;
    if (!el) return;
    let a: Animation | undefined;
    // The flame takes the item: a squash and a few sparks.
    const onLand = () => {
      if (reduce) return;
      a?.cancel();
      a = el.animate(
        [
          { transform: "translateY(0) scale(1)" },
          { transform: "translateY(-5px) scale(1.12, 0.94)", offset: 0.3 },
          { transform: "translateY(1px) scale(0.96, 1.05)", offset: 0.65 },
          { transform: "translateY(0) scale(1)" },
        ],
        { duration: 480, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
      );
      for (let k = 0; k < 3; k++) {
        const puff = document.createElement("span");
        Object.assign(puff.style, {
          position: "absolute",
          left: "50%",
          top: "-2px",
          width: "7px",
          height: "7px",
          marginLeft: "-3.5px",
          borderRadius: "999px",
          background: k % 2 ? "#ffb35c" : "#f26522",
          pointerEvents: "none",
        });
        el.appendChild(puff);
        const dx = (k - 1) * 9;
        puff
          .animate(
            [
              { transform: "translate(0, 0) scale(0.4)", opacity: 0.9 },
              { transform: `translate(${dx * 1.6}px, -${34 + k * 10}px) scale(0.3)`, opacity: 0 },
            ],
            { duration: 700 + k * 120, delay: k * 90, easing: "cubic-bezier(0.23, 1, 0.32, 1)", fill: "both" },
          )
          .finished.then(() => puff.remove())
          .catch(() => puff.remove());
      }
    };
    el.addEventListener("landed", onLand);
    return () => el.removeEventListener("landed", onLand);
  }, [count > 0, reduce]);

  return (
    <AnimatePresence>
      {count > 0 && (
        <motion.div
          className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[560px] px-4 pb-[calc(env(safe-area-inset-bottom)+14px)]"
          initial={{ y: 120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 120, opacity: 0 }}
          transition={{ type: "spring", duration: 0.55, bounce: 0.3 }}
        >
          <button
            type="button"
            onClick={onOpen}
            className="press flex h-16 w-full items-center gap-3 rounded-full bg-[var(--flame)] ps-2 pe-5 text-[var(--flame-ink)] shadow-[0_18px_40px_-14px_rgb(0_0_0/0.9)]"
          >
            <span
              ref={(el) => {
                target.current = el;
                if (typeof ref === "function") ref(el);
                else if (ref) ref.current = el;
              }}
              className="relative grid h-12 w-12 place-items-center rounded-full bg-[var(--bg)]"
            >
              <img src="/img/mark.svg" alt="" className="h-9 w-9" />
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={count}
                  className="absolute -end-1 -top-1 grid h-6 min-w-6 place-items-center rounded-full bg-[var(--ink)] px-1 text-[12px] font-bold text-[var(--bg)] num"
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.4, opacity: 0 }}
                  transition={{ type: "spring", duration: 0.35, bounce: 0.45 }}
                >
                  {count}
                </motion.span>
              </AnimatePresence>
            </span>
            <span className="flex-1 text-start text-[17px] font-bold">{t.viewOrder}</span>
            <span className="display text-[1.5rem] leading-none num">
              <motion.span>{text}</motion.span> <span className="text-[12px] font-semibold">{t.currency}</span>
            </span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
});
