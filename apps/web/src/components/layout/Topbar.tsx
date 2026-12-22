import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Search, Plus, Bell, Menu, Command } from "lucide-react";
import { useUIStore } from "@/stores/uiStore";
import { useAuthStore } from "@/stores/authStore";
import { Button } from "@/components/ui/Button";

const ROUTE_LABELS: Record<string, string> = {
  "/": "nav.overview",
  "/assistant": "nav.assistant",
  "/office": "nav.office",
  "/reports": "nav.reports",
  "/tasks": "nav.tasks",
  "/calendar": "nav.calendar",
  "/traction": "nav.traction",
  "/health": "nav.health",
  "/finance": "nav.finance",
  "/startups": "nav.startups",
  "/crm": "nav.crm",
  "/education": "nav.education",
  "/opportunities": "nav.opportunities",
  "/notes": "nav.notes",
  "/documents": "nav.documents",
  "/memory": "nav.memory",
  "/analytics": "nav.analytics",
  "/automations": "nav.automations",
  "/integrations": "nav.integrations",
  "/settings": "nav.settings",
};

export function Topbar() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { setCommandPaletteOpen, setQuickCreateOpen, setMobileDrawerOpen } =
    useUIStore();
  const { user } = useAuthStore();

  const routeKey = ROUTE_LABELS[location.pathname] || "nav.overview";

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-border bg-bg/85 px-4 backdrop-blur-md lg:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          aria-label="Open menu"
          className="rounded-lg p-2 text-text-secondary hover:bg-elevated hover:text-text-primary lg:hidden cursor-pointer"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="hidden sm:inline text-text-muted">NEXORA OS</span>
          <span className="hidden sm:inline text-text-muted">/</span>
          <h1 className="truncate font-semibold text-text-primary">
            {t(routeKey)}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          className="hidden sm:flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-1.5 text-xs text-text-muted hover:border-text-muted/50 hover:text-text-secondary transition-colors cursor-pointer"
        >
          <Search className="h-3.5 w-3.5" />
          <span>{t("topbar.searchPlaceholder")}</span>
          <kbd className="ml-2 inline-flex items-center gap-0.5 rounded bg-elevated px-1.5 py-0.5 font-mono text-[10px] text-text-muted">
            <Command className="h-2.5 w-2.5" />K
          </kbd>
        </button>

        <Button
          size="sm"
          onClick={() => setQuickCreateOpen(true)}
          aria-label={t("topbar.quickCreate")}
          className="inline-flex"
        >
          <Plus className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{t("topbar.quickCreate")}</span>
        </Button>

        <button
          type="button"
          onClick={() => navigate("/automations")}
          aria-label={t("topbar.notifications")}
          className="relative rounded-xl p-2 text-text-secondary hover:bg-elevated hover:text-text-primary transition-colors cursor-pointer"
        >
          <Bell className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => navigate("/settings")}
          aria-label="Profile"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/20 text-xs font-semibold text-accent hover:bg-accent/30 transition-colors cursor-pointer"
        >
          {(user?.name || "N").charAt(0).toUpperCase()}
        </button>
      </div>
    </header>
  );
}
