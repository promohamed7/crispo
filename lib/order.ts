import { CHOICES, PRODUCTS, SIZES, STORE, type Category, type Product, type Size } from "@/data/menu";

// The cart, and the WhatsApp message it becomes. No backend: the order is
// a prepared message the guest sends to CRISPO's WhatsApp.

export type Fulfillment = "DELIVERY" | "PICKUP" | "DINE_IN";

export type Line = { productId: number; sizeId?: number; choice?: number; qty: number; note?: string };

export type Customer = { type: Fulfillment; table: string; name: string; phone: string; address: string; notes: string };

export type Resolved = Line & { key: string; product: Product; category: Category; size?: Size; unitCents: number };

export const imgOf = (productId: number) => {
  const c = PRODUCTS.get(productId)?.category;
  return c?.img ? `/img/${c.img}.webp` : "/img/mark.svg";
};

export const lineKey = (productId: number, sizeId?: number, choice?: number, note?: string) => `${productId}:${sizeId ?? 0}:${choice ?? -1}:${note ?? ""}`;
const keyOf = (l: Line) => lineKey(l.productId, l.sizeId, l.choice, l.note);

export function resolve(lines: Line[]): Resolved[] {
  return lines.flatMap((l) => {
    const hit = PRODUCTS.get(l.productId);
    if (!hit) return [];
    const size = l.sizeId != null ? SIZES.get(l.sizeId) : undefined;
    return [{ ...l, ...hit, size, key: keyOf(l), unitCents: size?.priceCents ?? hit.product.priceCents }];
  });
}

export function totals(lines: Resolved[]) {
  let totalCents = 0;
  let count = 0;
  for (const l of lines) {
    count += l.qty;
    totalCents += l.unitCents * l.qty;
  }
  return { totalCents, count };
}

type Action = { type: "add"; line: Omit<Line, "qty">; qty?: number } | { type: "set"; key: string; qty: number } | { type: "clear" } | { type: "load"; lines: Line[] };

export function cartReducer(state: Line[], a: Action): Line[] {
  switch (a.type) {
    case "add": {
      const l = { ...a.line, note: a.line.note || undefined };
      const k = keyOf({ ...l, qty: 0 });
      if (state.some((x) => keyOf(x) === k)) return state.map((x) => (keyOf(x) === k ? { ...x, qty: x.qty + (a.qty ?? 1) } : x));
      return [...state, { ...l, qty: a.qty ?? 1 }];
    }
    case "set":
      return a.qty <= 0 ? state.filter((x) => keyOf(x) !== a.key) : state.map((x) => (keyOf(x) === a.key ? { ...x, qty: a.qty } : x));
    case "clear":
      return [];
    case "load":
      return a.lines.filter((l) => PRODUCTS.has(l.productId) && l.qty > 0 && (l.sizeId == null || SIZES.has(l.sizeId)));
  }
}

export const EGYPT_MOBILE = /^(\+20|0020|0)?1[0125][0-9]{8}$/;
export const normalizePhone = (s: string) => s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[\s-]/g, "");

const TYPE_AR: Record<Fulfillment, string> = { DELIVERY: "دليفري", PICKUP: "تيك أواي", DINE_IN: "في المحل" };
const egp = (cents: number) => `${cents / 100} ج`;

// The Arabic description of a line: name, then size and choice in brackets.
export function lineTitleAr(l: Resolved) {
  const extra = [l.size?.ar, l.choice != null && l.product.choice ? CHOICES[l.product.choice].options[l.choice]?.ar : undefined].filter(Boolean);
  return extra.length ? `${l.product.ar} (${extra.join(" - ")})` : l.product.ar;
}

export function whatsappMessage(lines: Resolved[], c: Customer) {
  const t = totals(lines);
  const out = ["*طلب جديد من منيو كرسبو*", "", `نوع الطلب: ${TYPE_AR[c.type]}`];
  if (c.type === "DINE_IN") out.push(`ترابيزة رقم: ${c.table}`);
  if (c.name) out.push(`الاسم: ${c.name}`);
  if (c.phone) out.push(`الموبايل: ${c.phone}`);
  if (c.type === "DELIVERY") out.push(`العنوان: ${c.address}`);
  out.push("", "*الطلب:*");
  lines.forEach((l, i) => {
    out.push(`${i + 1}. ${lineTitleAr(l)} × ${l.qty} = ${egp(l.unitCents * l.qty)}`);
    if (l.note) out.push(`   ملاحظة: ${l.note}`);
  });
  out.push("", `*الإجمالي: ${egp(t.totalCents)}*${c.type === "DELIVERY" ? " + التوصيل" : ""}`);
  if (c.notes) out.push("", `ملاحظات: ${c.notes}`);
  return out.join("\n");
}

export const whatsappUrl = (lines: Resolved[], c: Customer) => `https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent(whatsappMessage(lines, c))}`;
