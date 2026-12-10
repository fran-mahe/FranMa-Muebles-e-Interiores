export function whatsappLink(message: string, phone = process.env.NEXT_PUBLIC_WHATSAPP ?? "") {
  if (!/^\d{10,15}$/.test(phone)) return null;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
