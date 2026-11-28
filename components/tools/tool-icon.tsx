import { Cake, CalendarCheck, CalendarDays, CalendarHeart, CalendarPlus, CreditCard, IdCard, KeyRound, Landmark, Palmtree, QrCode, ReceiptText } from "lucide-react";
import type { ToolIcon } from "@/lib/tools";

const ICONS = {
  "calendar-days": CalendarDays,
  "calendar-plus": CalendarPlus,
  cake: Cake,
  palmtree: Palmtree,
  "calendar-check": CalendarCheck,
  "qr-code": QrCode,
  "key-round": KeyRound,
  landmark: Landmark,
  "credit-card": CreditCard,
  "calendar-heart": CalendarHeart,
  "id-card": IdCard,
  "receipt-text": ReceiptText,
} satisfies Record<ToolIcon, typeof CalendarDays>;

export function ToolIcon({ name, className }: { name: ToolIcon; className?: string }) {
  const Icon = ICONS[name];
  return <Icon className={className} aria-hidden="true" />;
}
