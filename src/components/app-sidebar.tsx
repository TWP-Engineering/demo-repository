"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Truck, Users, Compass, Package, ClipboardCheck } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Fleet Overview", icon: Truck },
  { href: "/team", label: "Team Overview", icon: Users },
  { href: "/expeditions", label: "Expedition Overview", icon: Compass },
  { href: "/equipment", label: "Equipment Overview", icon: Package },
] as const;

// Visible only to admins and managers (of at least one person) - performance
// review data is more sensitive than what the other nav items show.
const REVIEWS_NAV_ITEMS = [{ href: "/reviews", label: "Performance Reviews", icon: ClipboardCheck }] as const;

export function AppSidebar({ isAdmin = false, isManager = false }: { isAdmin?: boolean; isManager?: boolean }) {
  const pathname = usePathname();
  const navItems = isAdmin || isManager ? [...NAV_ITEMS, ...REVIEWS_NAV_ITEMS] : NAV_ITEMS;

  return (
    <nav className="bg-card flex w-16 shrink-0 flex-col items-center gap-1 border-r py-4">
      <div className="pb-4" title="TWP Dashboard">
        <Image
          src="/twp-logo-icon.png"
          alt="TWP Dashboard"
          width={32}
          height={32}
          className="size-8"
        />
      </div>
      {navItems.map(({ href, label, icon: Icon }) => {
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
