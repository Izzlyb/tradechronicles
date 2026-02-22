"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  LayoutDashboard,
  LineChart,
  PieChart,
  BarChart3,
  Bookmark,
  Settings,
  Users,
  ClipboardList,
  ScanSearch,
  TrendingUp,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}

const navItems: NavItem[] = [
  { href: "/dashboard",  label: "Dashboard",  icon: LayoutDashboard },
  { href: "/trades",     label: "Trades",     icon: LineChart       },
  { href: "/evaluate",   label: "Evaluate",   icon: ScanSearch      },
  { href: "/portfolio",  label: "Portfolio",  icon: PieChart        },
  { href: "/analytics",  label: "Analytics",  icon: BarChart3       },
  { href: "/watchlists", label: "Watchlists", icon: Bookmark        },
  { href: "/settings",   label: "Settings",   icon: Settings        },
];

const adminItems: NavItem[] = [
  { href: "/admin",            label: "Users",      icon: Users,       adminOnly: true },
  { href: "/admin/audit-logs", label: "Audit Logs", icon: ClipboardList, adminOnly: true },
];

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "admin";

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname.startsWith(href);
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-sidebar border-r border-sidebar-border transition-transform duration-300 md:static md:translate-x-0",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
        aria-label="Sidebar navigation"
      >
        {/* Brand header — visible on mobile (replaces hamburger "Menu" label) */}
        <div className="flex items-center justify-between px-4 h-14 border-b border-sidebar-border md:hidden">
          <Link
            href="/dashboard"
            className="flex items-center gap-2"
            onClick={onClose}
          >
            <TrendingUp className="h-5 w-5 text-sidebar-primary" />
            <span className="text-sm font-semibold text-sidebar-foreground tracking-tight">
              TradeChronicles
            </span>
          </Link>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close sidebar"
            className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-3 space-y-0.5 px-2">
          {/* Section label */}
          <p className="px-3 pt-1 pb-2 text-[10px] font-semibold uppercase tracking-widest text-sidebar-foreground/40">
            Main
          </p>

          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className={cn(
                "flex items-center gap-3 py-2 text-sm font-medium transition-colors duration-150",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-1",
                isActive(item.href)
                  ? "border-l-2 border-sidebar-primary bg-sidebar-primary/10 text-sidebar-primary pl-[10px] pr-3 rounded-r-md"
                  : "rounded-md px-3 text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              )}
            >
              <item.icon
                className={cn(
                  "h-4 w-4 shrink-0",
                  isActive(item.href)
                    ? "text-sidebar-primary"
                    : "text-sidebar-foreground/50"
                )}
              />
              {item.label}
            </Link>
          ))}

          {isAdmin && (
            <>
              <div className="px-3 pt-4 pb-2">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-sidebar-foreground/40">
                  Admin
                </p>
              </div>
              {adminItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  className={cn(
                    "flex items-center gap-3 py-2 text-sm font-medium transition-colors duration-150",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-1",
                    isActive(item.href)
                      ? "border-l-2 border-sidebar-primary bg-sidebar-primary/10 text-sidebar-primary pl-[10px] pr-3 rounded-r-md"
                      : "rounded-md px-3 text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  )}
                >
                  <item.icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      isActive(item.href)
                        ? "text-sidebar-primary"
                        : "text-sidebar-foreground/50"
                    )}
                  />
                  {item.label}
                  <Badge
                    variant="outline"
                    className="ml-auto text-[9px] px-1.5 py-0 border-sidebar-border text-sidebar-foreground/50"
                  >
                    Admin
                  </Badge>
                </Link>
              ))}
            </>
          )}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-sidebar-border">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-3.5 w-3.5 text-sidebar-primary/60" />
            <p className="text-[11px] text-sidebar-foreground/40 font-medium tracking-wide">
              TradeChronicles <span className="opacity-60">v1.0</span>
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
