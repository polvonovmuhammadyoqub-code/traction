import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemeMode = 'dark' | 'light';
export type LanguageCode = 'uz' | 'en' | 'ru';

interface UIState {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  mobileDrawerOpen: boolean;
  hideBalances: boolean;
  language: LanguageCode;
  commandPaletteOpen: boolean;
  quickCreateOpen: boolean;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  setMobileDrawerOpen: (open: boolean) => void;
  toggleHideBalances: () => void;
  setLanguage: (lang: LanguageCode) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setQuickCreateOpen: (open: boolean) => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      theme: 'dark',
      sidebarCollapsed: false,
      mobileDrawerOpen: false,
      hideBalances: false,
      language: 'uz',
      commandPaletteOpen: false,
      quickCreateOpen: false,
      setTheme: (theme) => {
        document.documentElement.classList.remove('dark', 'light');
        document.documentElement.classList.add(theme);
        set({ theme });
      },
      toggleTheme: () =>
        set((state) => {
          const next = state.theme === 'dark' ? 'light' : 'dark';
          document.documentElement.classList.remove('dark', 'light');
          document.documentElement.classList.add(next);
          return { theme: next };
        }),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setMobileDrawerOpen: (mobileDrawerOpen) => set({ mobileDrawerOpen }),
      toggleHideBalances: () => set((state) => ({ hideBalances: !state.hideBalances })),
      setLanguage: (language) => set({ language }),
      setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),
      setQuickCreateOpen: (quickCreateOpen) => set({ quickCreateOpen }),
    }),
    {
      name: 'nexora-ui-preferences',
      partialize: (state) => ({
        theme: state.theme,
        sidebarCollapsed: state.sidebarCollapsed,
        hideBalances: state.hideBalances,
        language: state.language,
      }),
    }
  )
);
