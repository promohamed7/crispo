"use client";

import { Bag, ForkKnife, Moped, Trash, WhatsappLogo } from "@phosphor-icons/react";
import { AnimatePresence, motion, useAnimationControls, type PanInfo } from "motion/react";
import { useEffect, useState } from "react";
import { CHOICES } from "@/data/menu";
import { haptic } from "@/lib/fly";
import { money, pick, useLang, useT } from "@/lib/i18n";
import { EGYPT_MOBILE, imgOf, normalizePhone, totals, whatsappUrl, type Customer, type Fulfillment, type Resolved } from "@/lib/order";
import { Sheet } from "./Sheet";
import { AddStepper } from "./Stepper";
import { useStore } from "./store";

const EASE = [0.23, 1, 0.32, 1] as const;
type Errors = Partial<Record<"table" | "name" | "phone" | "address", string>>;

export function CartSheet({
  open,
  onClose,
  lines,
  customer,
  setCustomer,
  onClear,
  lockedTable,
}: {
  open: boolean;
  onClose: () => void;
  lines: Resolved[];
  customer: Customer;
  setCustomer: (c: Customer) => void;
  onClear: () => void;
  lockedTable: boolean;
}) {
  const { add, setQty } = useStore();
  const { lang } = useLang();
  const t = useT();
  const tot = totals(lines);
  const [errors, setErrors] = useState<Errors>({});
  const [sent, setSent] = useState<number | null>(null);
  const shake = useAnimationControls();

  useEffect(() => {
    if (!sent) return;
    const id = window.setTimeout(() => setSent(null), 2600);
    return () => window.clearTimeout(id);
  }, [sent]);

  const set = (patch: Partial<Customer>) => {
    setCustomer({ ...customer, ...patch });
    setErrors((e) => {
      const n = { ...e };
      (Object.keys(patch) as (keyof Errors)[]).forEach((k) => delete n[k]);
      return n;
    });
  };

  const validate = () => {
    const e: Errors = {};
    if (customer.type === "DINE_IN" && !customer.table.trim()) e.table = t.tableErr;
    if (customer.type !== "DINE_IN" && !customer.name.trim()) e.name = t.nameErr;
    if (customer.type !== "DINE_IN" && !EGYPT_MOBILE.test(normalizePhone(customer.phone))) e.phone = t.phoneErr;
    if (customer.type === "DELIVERY" && customer.address.trim().length < 6) e.address = t.addressErr;
    setErrors(e);
    return e;
  };

  const send = () => {
    const e = validate();
    if (Object.keys(e).length) {
      haptic(30);
      shake.start({ x: [0, -10, 10, -7, 7, -3, 0], transition: { duration: 0.42 } });
      const first = document.querySelector<HTMLElement>(`[data-field="${Object.keys(e)[0]}"]`);
      first?.focus({ preventScroll: true });
      first?.scrollIntoView({ block: "center", behavior: "smooth" });
      return;
    }
    haptic(18);
    // Opened inside the tap so mobile browsers don't block it.
    window.open(whatsappUrl(lines, { ...customer, phone: normalizePhone(customer.phone) }), "_blank", "noopener");
    setSent(Date.now());
  };

  const types: { id: Fulfillment; icon: typeof Bag }[] = [
    { id: "DELIVERY", icon: Moped },
    { id: "PICKUP", icon: Bag },
    { id: "DINE_IN", icon: ForkKnife },
  ];

  const lineTitle = (l: Resolved) => {
    const extra = [l.size && pick(l.size, lang), l.choice != null && l.product.choice ? pick(CHOICES[l.product.choice].options[l.choice], lang) : undefined].filter(Boolean);
    return { name: pick(l.product, lang), extra: extra.join(" · ") };
  };

  return (
    <Sheet open={open} onClose={onClose} label={t.order} className="rounded-t-[32px] bg-[var(--bg-2)]">
      <div className="relative flex min-h-0 flex-1 flex-col">
        <AnimatePresence>
          {sent && (
            <motion.div
              key={sent}
              role="status"
              className="pointer-events-none absolute left-1/2 top-24 z-10 grid h-40 w-40 -translate-x-1/2 place-items-center rounded-full bg-[var(--flame)] text-[var(--flame-ink)]"
              initial={{ scale: 0.6, opacity: 0, rotate: -20 }}
              animate={{ scale: 1, opacity: 1, rotate: -8 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: "spring", duration: 0.5, bounce: 0.4 }}
            >
              <span className="display text-[2.4rem]">{t.sent}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex items-center justify-between px-5 pb-2 pt-1">
          <h2 className="display text-[2.1rem]">{t.order}</h2>
          {lines.length > 0 && (
            <button type="button" onClick={onClear} className="press rounded-full px-3 py-2 text-[15px] font-semibold text-[#ff7a66]">
              {t.clearOrder}
            </button>
          )}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[calc(env(safe-area-inset-bottom)+20px)]">
          {lines.length === 0 ? (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="grid place-items-center py-10 text-center">
              <span className="ring-photo grid h-40 w-40 place-items-center bg-[var(--bg-3)]">
                <img src="/img/captain.webp" alt="" className="h-full w-full object-cover object-top" />
              </span>
              <p className="display mt-4 text-[1.7rem]">{t.emptyOrder}</p>
              <p className="mt-1 text-[15px] text-[var(--muted)]">{t.emptyOrderHint}</p>
            </motion.div>
          ) : (
            <>
              <ul>
                <AnimatePresence initial={true}>
                  {lines.map((l, i) => (
                    <Line
                      key={l.key}
                      line={l}
                      index={i}
                      title={lineTitle(l)}
                      onRemove={() => setQty(l.key, 0)}
                      onAdd={(r) => add({ productId: l.productId, sizeId: l.sizeId, choice: l.choice, note: l.note }, r)}
                    />
                  ))}
                </AnimatePresence>
              </ul>

              <div className="mt-4 flex items-baseline justify-between rounded-[24px] bg-[var(--bg-3)] px-5 py-4">
                <span className="text-[17px] font-bold">{t.total}</span>
                <span className="display text-[2.1rem] leading-none text-[var(--flame)] num">
                  {money(tot.totalCents)} <span className="text-[15px] font-semibold text-[var(--muted)]">{t.currency}</span>
                </span>
              </div>

              <h3 className="mt-7 text-[17px] font-bold">{t.orderType}</h3>
              <div role="radiogroup" className="relative mt-2 grid grid-cols-3 gap-1 rounded-full bg-[var(--bg-3)] p-1">
                {types.map(({ id, icon: Icon }) => {
                  const active = customer.type === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => set({ type: id })}
                      className="press relative flex h-14 items-center justify-center rounded-full text-[15px] font-bold"
                    >
                      {active && (
                        <motion.span
                          layoutId="ordertype"
                          className="absolute inset-0 rounded-full bg-[var(--flame)]"
                          transition={{ type: "spring", duration: 0.45, bounce: 0.22 }}
                        />
                      )}
                      <span className={`relative flex items-center gap-1.5 transition-colors duration-200 ${active ? "text-[var(--flame-ink)]" : "text-[var(--ink)]"}`}>
                        <Icon size={18} weight={active ? "fill" : "regular"} />
                        {t.types[id]}
                      </span>
                    </button>
                  );
                })}
              </div>
              {customer.type === "DELIVERY" && <p className="mt-2 text-[14px] text-[var(--muted)]">{t.deliveryFee}</p>}

              <motion.div animate={shake} className="mt-4 space-y-3">
                <AnimatePresence mode="popLayout" initial={false}>
                  {customer.type === "DINE_IN" && (
                    <Field key="table" label={t.tableNo} error={errors.table}>
                      <input
                        data-field="table"
                        inputMode="numeric"
                        value={customer.table}
                        readOnly={lockedTable}
                        onChange={(e) => set({ table: e.target.value })}
                        aria-invalid={!!errors.table}
                        className="field"
                      />
                    </Field>
                  )}
                  {customer.type !== "DINE_IN" && (
                    <Field key="name" label={t.name} error={errors.name}>
                      <input
                        data-field="name"
                        autoComplete="name"
                        value={customer.name}
                        onChange={(e) => set({ name: e.target.value })}
                        aria-invalid={!!errors.name}
                        className="field"
                      />
                    </Field>
                  )}
                  {customer.type !== "DINE_IN" && (
                    <Field key="phone" label={t.phone} error={errors.phone}>
                      <input
                        data-field="phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        dir="ltr"
                        value={customer.phone}
                        onChange={(e) => set({ phone: e.target.value })}
                        aria-invalid={!!errors.phone}
                        className="field"
                        style={{ textAlign: lang === "ar" ? "right" : "left" }}
                      />
                    </Field>
                  )}
                  {customer.type === "DELIVERY" && (
                    <Field key="address" label={t.address} error={errors.address}>
                      <textarea
                        data-field="address"
                        rows={2}
                        autoComplete="street-address"
                        value={customer.address}
                        placeholder={t.addressPh}
                        onChange={(e) => set({ address: e.target.value })}
                        aria-invalid={!!errors.address}
                        className="field resize-none"
                      />
                    </Field>
                  )}
                  <Field key="notes" label={t.notes}>
                    <textarea rows={2} value={customer.notes} placeholder={t.notesPh} onChange={(e) => set({ notes: e.target.value })} className="field resize-none" />
                  </Field>
                </AnimatePresence>
              </motion.div>

              <button
                type="button"
                onClick={send}
                className="press mt-6 flex h-16 w-full items-center justify-center gap-2.5 rounded-full bg-[var(--flame)] text-[17px] font-bold text-[var(--flame-ink)]"
              >
                <WhatsappLogo size={26} weight="fill" />
                {t.send}
              </button>
              <p className="mt-3 text-center text-[14px] leading-relaxed text-[var(--muted)]">{t.footer}</p>
            </>
          )}
        </div>
      </div>
    </Sheet>
  );
}

function Line({
  line,
  index,
  title,
  onRemove,
  onAdd,
}: {
  line: Resolved;
  index: number;
  title: { name: string; extra: string };
  onRemove: () => void;
  onAdd: (r: DOMRect) => void;
}) {
  const t = useT();
  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (Math.abs(info.offset.x) > 110 || Math.abs(info.velocity.x) > 700) {
      haptic(20);
      onRemove();
    }
  };
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0, transition: { duration: 0.35, ease: EASE, delay: Math.min(index, 8) * 0.05 } }}
      exit={{ opacity: 0, x: 80, transition: { duration: 0.2 } }}
      className="relative"
    >
      <div className="absolute inset-0 flex items-center justify-end px-3 text-[#ff7a66]">
        <Trash size={18} weight="bold" />
      </div>
      <motion.div
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.5}
        dragSnapToOrigin
        onDragEnd={onDragEnd}
        className="relative flex items-center gap-3 bg-[var(--bg-2)] py-3"
      >
        <img src={imgOf(line.productId)} alt="" className="h-12 w-12 shrink-0 rounded-full bg-[var(--bg-3)] object-cover" />
        <div className="min-w-0 flex-1">
          <p className="text-[16px] font-bold leading-snug">{title.name}</p>
          {title.extra && <p className="text-[14px] text-[var(--muted)]">{title.extra}</p>}
          {line.note && <p className="text-[14px] text-[var(--muted)]">{line.note}</p>}
          <p className="text-[15px] font-bold text-[var(--flame)] num">
            {money(line.unitCents * line.qty)} {t.currency}
          </p>
        </div>
        <AddStepper itemKey={line.key} label={title.name} onAdd={onAdd} />
      </motion.div>
    </motion.li>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <motion.label
      layout
      className="block"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8, transition: { duration: 0.15 } }}
      transition={{ duration: 0.3, ease: EASE }}
    >
      <span className="mb-1.5 block text-[15px] font-semibold">{label}</span>
      {children}
      <AnimatePresence>
        {error && (
          <motion.span
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-1.5 block text-[14px] font-semibold text-[#ff7a66]"
            role="alert"
          >
            {error}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.label>
  );
}
