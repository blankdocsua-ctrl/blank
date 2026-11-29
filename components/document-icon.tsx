import {
  ArrowLeftRight,
  BadgeCheck,
  Banknote,
  BookCopy,
  CalendarOff,
  Clock,
  FileSearch,
  FileText,
  HandCoins,
  KeyRound,
  Laptop,
  LogOut,
  Mail,
  PackageCheck,
  PackageX,
  Palmtree,
  ShieldCheck,
  ShieldOff,
  UserPlus,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { DocumentDefinition } from "@/lib/documents";
import { cn } from "@/lib/utils";

const ICONS: Record<DocumentDefinition["icon"], LucideIcon> = {
  wallet: Wallet,
  "hand-coins": HandCoins,
  palmtree: Palmtree,
  "calendar-off": CalendarOff,
  "log-out": LogOut,
  "file-text": FileText,
  "key-round": KeyRound,
  "package-check": PackageCheck,
  "package-x": PackageX,
  "user-plus": UserPlus,
  "arrow-left-right": ArrowLeftRight,
  "shield-check": ShieldCheck,
  mail: Mail,
  "file-search": FileSearch,
  "badge-check": BadgeCheck,
  banknote: Banknote,
  "book-copy": BookCopy,
  clock: Clock,
  laptop: Laptop,
  "shield-off": ShieldOff,
};

export function DocumentIcon({
  icon,
  className,
}: {
  icon: DocumentDefinition["icon"];
  className?: string;
}) {
  const Icon = ICONS[icon];
  return <Icon className={cn("size-5", className)} aria-hidden="true" />;
}
