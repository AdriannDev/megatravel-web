import { ArrowRight, ArrowUpRight, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, FileText, Flame, LayoutGrid, List, MapPin, Plane, Search,
  SlidersHorizontal, X, type LucideIcon } from "lucide-react";
import React from "react";

// Lucide pictograms of the prototype catalog (ADR-007, spec 017 UX3).
const icons = {
  sliders: SlidersHorizontal, grid: LayoutGrid, list: List, plane: Plane, pin: MapPin, calendar: CalendarDays, file: FileText,
  flame: Flame, chevronLeft: ChevronLeft, chevronRight: ChevronRight, chevronDown: ChevronDown, search: Search, close: X, arrow: ArrowRight, external: ArrowUpRight,
} satisfies Record<string, LucideIcon>;

export function CatalogIcon({ name, size = 17, className, fill = "none", strokeWidth = 2 }: {
  name: keyof typeof icons; size?: number; className?: string; fill?: string; strokeWidth?: number;
}) {
  const Icon = icons[name];
  return <Icon aria-hidden="true" size={size} fill={fill} strokeWidth={strokeWidth} className={`shrink-0 ${className ?? ""}`} />;
}
