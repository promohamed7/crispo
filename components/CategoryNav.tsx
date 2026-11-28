"use client";

import { motion, useReducedMotion } from "motion/react";
import { forwardRef, useEffect, useRef, useState } from "react";
import type { Category } from "@/data/menu";
import { pick, useLang, useT } from "@/lib/i18n";

// Short names that fit under the ring.
const SHORT: Record<string, [string, string]> = {
  family: ["عائلية", "Family"],
  meals: ["فردية", "Meals"],
  chicken: ["تشيكن", "Chicken"],
  beef: ["بيف", "Beef"],
  french: ["فرنساوي", "French"],
  syrian: ["سوري", "Syrian"],
  shawarma: ["شاورما", "Shawarma"],
  fatta: ["فتة", "Fatta"],
  boxes: ["بوكسات", "Boxes"],
  rizo: ["ريزو", "Rizo"],
  kids: ["أطفال", "Kids"],
  starters: ["مقبلات", "Starters"],
  extras: ["صوصات", "Sauces"],
  drinks: ["مشروبات", "Drinks"],
};

// The fryer rail: every section sits in its ring, and the flame from the logo
// rides the rail to the one you are on, throwing sparks where it lands.
export const CategoryNav = forwardRef<HTMLDivElement, { categories: Category[]; active: string; onJump: (slug: string) => void }>(function CategoryNav(
  { categories, active, onJump },
  stripRef,
) {
  const { lang } = useLang();
  const t = useT();
  const reduce = useReducedMotion();
  const flame = useRef<HTMLSpanElement | null>(null);
  const first = useRef(true);
  const [stuck, setStuck] = useState(false);
  const sentinel = useRef<HTMLSpanElement | null>(null);

  // Lift the rail off the page once it sticks to the top.
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Sparks where the flame lands.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const el = flame.current;
    if (!el || reduce) return;
    const id = window.setTimeout(() => {
      for (let k = 0; k < 6; k++) {
        const s = document.createElement("span");
        Object.assign(s.style, {
          position: "absolute",
          left: "50%",
          top: "30%",
          width: "5px",
          height: "5px",
          marginLeft: "-2.5px",
          borderRadius: "999px",
          background: k % 2 ? "#ffb35c" : "#f26522",
          pointerEvents: "none",
        });
        el.appendChild(s);
        const dx = (k - 2.5) * 9;
        s.animate(
          [
            { transform: "translate(0,0) scale(1)", opacity: 1 },
            { transform: `translate(${dx}px, -${18 + (k % 3) * 8}px) scale(0.2)`, opacity: 0 },
          ],
          { duration: 520 + k * 40, easing: "cubic-bezier(0.23, 1, 0.32, 1)", fill: "both" },
        )
          .finished.then(() => s.remove())
          .catch(() => s.remove());
      }
    }, 260);
    return () => window.clearTimeout(id);
  }, [active, reduce]);

  return (
    <>
      <span ref={sentinel} aria-hidden="true" className="block h-px" />
      <nav
        aria-label={t.sections}
        className={`sticky top-0 z-20 -mx-4 rounded-b-[30px] bg-[var(--bg-2)] pt-[calc(env(safe-area-inset-top)+10px)] transition-shadow duration-300 lg:-mx-10 ${
          stuck ? "shadow-[0_18px_30px_-18px_rgb(0_0_0/0.9)]" : ""
        }`}
      >
        <div ref={stripRef} className="no-scrollbar overflow-x-auto px-3 lg:px-8">
          <div className="relative flex w-max gap-0.5 pb-1">
            {/* the rail */}
            <span aria-hidden="true" className="absolute inset-x-3 bottom-[25px] h-[4px] rounded-full bg-[var(--bg-3)]" />
            {categories.map((c) => {
              const on = active === c.slug;
              return (
                <button
                  key={c.slug}
                  data-tab={c.slug}
                  type="button"
                  onClick={() => onJump(c.slug)}
                  aria-current={on ? "true" : undefined}
                  aria-label={pick(c, lang)}
                  className="press relative flex w-[80px] flex-col items-center gap-1.5 pb-11 pt-2.5"
                >
                  <span
                    className={`grid h-[50px] w-[50px] place-items-center overflow-hidden rounded-full bg-[var(--bg-3)] outline outline-offset-2 transition-[outline-color,transform] duration-300 ${
                      on ? "scale-110 outline-[2.5px] outline-[var(--flame)]" : "outline-[2.5px] outline-transparent"
                    }`}
                  >
                    {c.img ? (
                      <img
                        src={`/img/${c.img}.webp`}
                        alt=""
                        loading="lazy"
                        width={50}
                        height={50}
                        className={`h-full w-full object-cover transition-[filter] duration-300 ${on ? "" : "brightness-[0.72]"}`}
                      />
                    ) : (
                      <img src="/img/mark.svg" alt="" className="h-8 w-8" />
                    )}
                  </span>
                  <span
                    className={`max-w-full whitespace-nowrap text-[14px] leading-tight transition-colors duration-200 ${on ? "font-bold text-[var(--flame)]" : "font-medium text-[var(--muted)]"}`}
                  >
                    {SHORT[c.slug] ? SHORT[c.slug][lang === "en" ? 1 : 0] : pick(c, lang)}
                  </span>
                  {on && (
                    <motion.span
                      layoutId="rail-flame"
                      className="absolute bottom-[15px] left-1/2 -ml-[22px] flex h-[24px] w-[44px] items-center justify-center rounded-full bg-[var(--flame)]"
                      transition={{ type: "spring", duration: 0.55, bounce: 0.28 }}
                    >
                      <span ref={flame} className="relative grid h-full w-full place-items-center">
                        <img src="/img/mark.svg" alt="" className="flicker h-[18px] w-[18px] [filter:brightness(0)]" />
                      </span>
                    </motion.span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </nav>
    </>
  );
});
