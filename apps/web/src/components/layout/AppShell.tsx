import { useEffect } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { QuickCreate } from "./QuickCreate";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { MobileNav } from "./MobileNav";
import { CommandPalette } from "./CommandPalette";
import { useUIStore } from "@/stores/uiStore";

export function AppShell() {
  const navigate = useNavigate();
  const { setCommandPaletteOpen } = useUIStore();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandPaletteOpen(true);
      }
      if (
        (e.metaKey || e.ctrlKey) &&
        e.shiftKey &&
        e.key.toLowerCase() === "a"
      ) {
        e.preventDefault();
        navigate("/assistant");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [navigate, setCommandPaletteOpen]);

  return (
    <div className="flex min-h-screen bg-bg text-text-primary">
      <Sidebar />
      <div className="flex flex-1 flex-col min-w-0">
        <Topbar />
        <main className="flex-1 px-4 py-6 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:px-8 lg:pb-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
      <MobileNav />
      <CommandPalette />
      <QuickCreate />
    </div>
  );
}
