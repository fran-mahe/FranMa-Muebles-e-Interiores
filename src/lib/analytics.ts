"use client";

type Item = { id: string; name: string; variant?: string; price: number; quantity: number };

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

const gaItems = (items: Item[]) =>
  items.map((i) => ({ item_id: i.id, item_name: i.name, item_variant: i.variant, price: i.price, quantity: i.quantity }));

const value = (items: Item[]) => items.reduce((n, i) => n + i.price * i.quantity, 0);

function send(gaEvent: string, gaParams: Record<string, unknown>, fbEvent: string, fbParams: Record<string, unknown>) {
  try {
    window.gtag?.("event", gaEvent, gaParams);
    window.fbq?.("track", fbEvent, fbParams);
  } catch {}
}

export const analytics = {
  viewItem(item: Item) {
    send("view_item", { currency: "COP", value: item.price, items: gaItems([item]) }, "ViewContent", {
      content_ids: [item.id],
      content_type: "product",
      value: item.price,
      currency: "COP"
    });
  },
  addToCart(item: Item) {
    send("add_to_cart", { currency: "COP", value: value([item]), items: gaItems([item]) }, "AddToCart", {
      content_ids: [item.id],
      content_type: "product",
      value: value([item]),
      currency: "COP"
    });
  },
  beginCheckout(items: Item[]) {
    send("begin_checkout", { currency: "COP", value: value(items), items: gaItems(items) }, "InitiateCheckout", {
      content_ids: items.map((i) => i.id),
      num_items: items.reduce((n, i) => n + i.quantity, 0),
      value: value(items),
      currency: "COP"
    });
  },
  purchase(reference: string, total: number, shipping: number, items: Item[]) {
    send(
      "purchase",
      { transaction_id: reference, currency: "COP", value: total, shipping, items: gaItems(items) },
      "Purchase",
      { content_ids: items.map((i) => i.id), content_type: "product", value: total, currency: "COP" }
    );
  }
};
