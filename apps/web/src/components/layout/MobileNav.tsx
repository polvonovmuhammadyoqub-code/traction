import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  LayoutDashboard,
  CheckSquare,
  Sparkles,
  Wallet,
  Menu,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/stores/uiStore";

export function MobileNav() {
  const { t } = useTranslation();
  const { setMobileDrawerOpen } = useUIStore();

  const items = [
    { to: "/", label: t("mobileNav.home"), icon: LayoutDashboard },
    { to: "/tasks", label: t("mobileNav.plan"), icon: CheckSquare },
    { to: "/assistant", label: t("mobileNav.ai"), icon: Sparkles },
    { to: "/finance", label: t("mobileNav.finance"), icon: Wallet },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 inset-x-0 z-40 flex h-[calc(4rem+env(safe-area-inset-bottom))] items-center justify-around border-t border-border bg-sidebar/95 backdrop-blur-md px-2 pb-safe lg:hidden"
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            className={({ isActive }) =>
              cn(
                "flex min-w-[56px] min-h-[44px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-1 text-[11px] font-medium transition-colors",
                isActive ? "text-accent" : "text-text-secondary",
              )
            }
          >
            <Icon className="h-5 w-5" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
      <button
        type="button"
        onClick={() => setMobileDrawerOpen(true)}
        className="flex min-w-[56px] min-h-[44px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-1 text-[11px] font-medium text-text-secondary cursor-pointer"
      >
        <Menu className="h-5 w-5" />
        <span>{t("mobileNav.menu")}</span>
      </button>
    </nav>
  );
}
