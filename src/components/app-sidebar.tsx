"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Truck, Users, Compass, Package } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Fleet Overview", icon: Truck },
  { href: "/team", label: "Team Overview", icon: Users },
  { href: "/expeditions", label: "Expedition Overview", icon: Compass },
  { href: "/equipment", label: "Equipment Overview", icon: Package },
] as const;

export function AppSidebar() {
  const pathname = usePathname();

  return (
    <nav className="bg-card flex w-56 shrink-0 flex-col gap-1 border-r px-3 py-4">
      <div className="px-3 pb-4">
        <span className="text-lg font-semibold tracking-tight">TWP Dashboard</span>
      </div>
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const isActive = pathname === href || pathname?.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            )}
          >
            <Icon className="size-4 shrink-0" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
