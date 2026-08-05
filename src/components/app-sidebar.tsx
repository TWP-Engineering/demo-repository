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
    <nav className="bg-card flex w-16 shrink-0 flex-col items-center gap-1 border-r py-4">
      <div className="pb-4 text-center text-xs font-semibold tracking-tight" title="TWP Dashboard">
        TWP
      </div>
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const isActive = pathname === href || pathname?.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            title={label}
            className={cn(
              "flex items-center justify-center rounded-md p-2 transition-colors",
              isActive
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            )}
          >
            <Icon className="size-4 shrink-0" />
          </Link>
        );
      })}
    </nav>
  );
}
