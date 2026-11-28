"use client";

import { createContext, useContext } from "react";
import type { Line } from "@/lib/order";

export type Store = {
  qtyOf: (key: string) => number;
  add: (line: Omit<Line, "qty">, from?: DOMRect, qty?: number) => void;
  setQty: (key: string, qty: number) => void;
  openItem: (productId: number, sizeId?: number) => void;
};

export const StoreCtx = createContext<Store | null>(null);

export function useStore() {
  const v = useContext(StoreCtx);
  if (!v) throw new Error("StoreCtx missing");
  return v;
}
