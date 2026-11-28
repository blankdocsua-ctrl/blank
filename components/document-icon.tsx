import {
  ArrowLeftRight,
  CalendarOff,
  FileText,
  HandCoins,
  KeyRound,
  LogOut,
  PackageCheck,
  PackageX,
  Palmtree,
  ShieldCheck,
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
