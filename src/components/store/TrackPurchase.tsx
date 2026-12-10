"use client";

import { useEffect } from "react";
import { analytics } from "@/lib/analytics";

type Props = {
  reference: string;
  total: number;
  shipping: number;
  items: { id: string; name: string; variant: string; price: number; quantity: number }[];
};

export default function TrackPurchase({ reference, total, shipping, items }: Props) {
  useEffect(() => {
    const key = `purchase-tracked:${reference}`;
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, "1");
    } catch {}
    analytics.purchase(reference, total, shipping, items);
  }, [reference, total, shipping, items]);
  return null;
}
