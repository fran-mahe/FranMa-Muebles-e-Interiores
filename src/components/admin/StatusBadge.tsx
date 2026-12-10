import { orderStatusLabel } from "@/lib/format";

const styles: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  PAID: "bg-emerald-100 text-emerald-800",
  PREPARING: "bg-sky-100 text-sky-800",
  SHIPPED: "bg-indigo-100 text-indigo-800",
  DELIVERED: "bg-neutral-200 text-neutral-800",
  CANCELLED: "bg-red-100 text-red-700"
};

export default function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[status] ?? "bg-neutral-100"}`}>
      {orderStatusLabel[status] ?? status}
    </span>
  );
}
