import React from "react";
import { Modal } from "@/components/ui/Modal";
import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  LayoutDashboard,
  Sparkles,
  Building2,
  Newspaper,
  CheckSquare,
  Calendar,
  Target,
  Wallet,
  HeartPulse,
  Rocket,
  Users,
  GraduationCap,
  Compass,
  FileText,
  FolderLock,
  Brain,
  BarChart3,
  Zap,
  Plug,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  Wifi,
  WifiOff,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/stores/uiStore";
import { useAuthStore } from "@/stores/authStore";
import { NexoraLogo } from "@/components/shared/NexoraLogo";

interface NavItem {
  to: string;
  labelKey: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_SECTIONS: { titleKey: string; items: NavItem[] }[] = [
  {
    titleKey: "nav.sections.workspace",
    items: [
      { to: "/", labelKey: "nav.overview", icon: LayoutDashboard },
      { to: "/assistant", labelKey: "nav.assistant", icon: Sparkles },
      { to: "/office", labelKey: "nav.office", icon: Building2 },
      { to: "/reports", labelKey: "nav.reports", icon: Newspaper },
      { to: "/tasks", labelKey: "nav.tasks", icon: CheckSquare },
      { to: "/calendar", labelKey: "nav.calendar", icon: Calendar },
      { to: "/traction", labelKey: "nav.traction", icon: Target },
    ],
  },
  {
    titleKey: "nav.sections.management",
    items: [
      { to: "/health", labelKey: "nav.health", icon: HeartPulse },
      { to: "/finance", labelKey: "nav.finance", icon: Wallet },
      { to: "/startups", labelKey: "nav.startups", icon: Rocket },
      { to: "/crm", labelKey: "nav.crm", icon: Users },
      { to: "/education", labelKey: "nav.education", icon: GraduationCap },
      { to: "/opportunities", labelKey: "nav.opportunities", icon: Compass },
    ],
  },
  {
    titleKey: "nav.sections.knowledge",
    items: [
      { to: "/notes", labelKey: "nav.notes", icon: FileText },
      { to: "/documents", labelKey: "nav.documents", icon: FolderLock },
      { to: "/memory", labelKey: "nav.memory", icon: Brain },
    ],
  },
  {
    titleKey: "nav.sections.system",
    items: [
      { to: "/analytics", labelKey: "nav.analytics", icon: BarChart3 },
      { to: "/automations", labelKey: "nav.automations", icon: Zap },
      { to: "/integrations", labelKey: "nav.integrations", icon: Plug },
      { to: "/settings", labelKey: "nav.settings", icon: Settings },
    ],
  },
];

export function Sidebar() {
  const { t } = useTranslation();
  const {
    sidebarCollapsed,
    mobileDrawerOpen,
    setMobileDrawerOpen,
    toggleSidebar,
    theme,
    toggleTheme,
  } = useUIStore();
  const { user, isDemoMode } = useAuthStore();
  const [isOnline, online] = React.useState(navigator.onLine);
  React.useEffect(() => {
    const update = () => online(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  return (
    <>
      <Modal
        open={mobileDrawerOpen}
        onClose={() => setMobileDrawerOpen(false)}
        title={t("mobileNav.menu")}
      >
        <nav aria-label="Menyu" className="space-y-4">
          {NAV_SECTIONS.map((group) => (
            <section key={group.titleKey}>
              <h3 className="pb-2 text-xs font-semibold tracking-wide text-text-muted">
                {t(group.titleKey)}
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {group.items.map((item) => (
                  <NavLink
                    end
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileDrawerOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        "flex min-h-12 items-center gap-2 rounded-xl border border-border px-2 text-xs",
                        isActive
                          ? "bg-accent/20 text-text-primary"
                          : "bg-bg text-text-secondary",
                      )
                    }
                  >
                    <item.icon className="h-4 w-4 shrink-0 text-accent" />
                    <span className="min-w-0 break-words">
                      {t(item.labelKey)}
                    </span>
                  </NavLink>
                ))}
              </div>
            </section>
          ))}
        </nav>
      </Modal>
      <aside
        className={cn(
          "hidden lg:flex sticky top-0 h-dvh flex-col border-r border-border bg-sidebar transition-all duration-200 select-none shrink-0",
          sidebarCollapsed ? "w-[72px]" : "w-[248px]",
        )}
      >
        <div className="flex h-14 items-center justify-between border-b border-border px-4">
          <NexoraLogo collapsed={sidebarCollapsed} />
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={
              sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"
            }
            className="rounded-lg p-1.5 text-text-muted hover:bg-elevated hover:text-text-primary transition-colors cursor-pointer"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav
          className="flex-1 overflow-y-auto px-3 py-4 space-y-5"
          aria-label="Main navigation"
        >
          {NAV_SECTIONS.map((section) => (
            <div key={section.titleKey}>
              {!sidebarCollapsed && (
                <div className="mb-1.5 px-2.5 text-[10px] font-semibold tracking-wider text-text-muted uppercase">
                  {t(section.titleKey)}
                </div>
              )}
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === "/"}
                      title={sidebarCollapsed ? t(item.labelKey) : undefined}
                      className={({ isActive }) =>
                        cn(
                          "group flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors",
                          sidebarCollapsed && "justify-center px-0",
                          isActive
                            ? "bg-accent/15 text-accent"
                            : "text-text-secondary hover:bg-elevated/70 hover:text-text-primary",
                        )
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {!sidebarCollapsed && (
                        <span className="truncate">{t(item.labelKey)}</span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-border p-3 space-y-2">
          <div
            className={cn(
              "flex items-center gap-2 rounded-xl bg-elevated/60 px-2.5 py-2",
              sidebarCollapsed && "justify-center px-0",
            )}
          >
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent/20 text-xs font-semibold text-accent">
              {(user?.name || "N").charAt(0).toUpperCase()}
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-text-primary">
                  {user?.name || "NEXORA User"}
                </p>
                <p className="flex items-center gap-1 text-[10px] text-text-muted">
                  {isOnline ? (
                    <Wifi className="h-2.5 w-2.5 text-success" />
                  ) : (
                    <WifiOff className="h-2.5 w-2.5 text-danger" />
                  )}
                  {isDemoMode
                    ? t("topbar.demoMode")
                    : isOnline
                      ? t("topbar.online")
                      : t("topbar.offline")}
                </p>
              </div>
            )}
            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="rounded-lg p-1.5 text-text-secondary hover:bg-surface hover:text-text-primary transition-colors cursor-pointer"
              >
                {theme === "dark" ? (
                  <Sun className="h-3.5 w-3.5" />
                ) : (
                  <Moon className="h-3.5 w-3.5" />
                )}
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
