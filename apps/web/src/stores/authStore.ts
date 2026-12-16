import { create } from 'zustand';

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  language: 'uz' | 'en' | 'ru';
  timezone: string;
  currency: string;
}

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  sessionId: string | null;
  user: UserProfile | null;
  isAuthenticated: boolean;
  isDemoMode: boolean;
  setTokens: (tokens: { accessToken: string; refreshToken: string; sessionId: string }) => void;
  setUser: (user: UserProfile | null) => void;
  setDemoMode: (isDemo: boolean) => void;
  clearAuth: () => void;
}

/**
 * Auth tokens are held strictly in memory (never localStorage) per security requirements.
 */
export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  refreshToken: null,
  sessionId: null,
  user: null,
  isAuthenticated: false,
  isDemoMode: false,
  setTokens: ({ accessToken, refreshToken, sessionId }) =>
    set({
      accessToken,
      refreshToken,
      sessionId,
      isAuthenticated: true,
      isDemoMode: false,
    }),
  setUser: (user) => set({ user }),
  setDemoMode: (isDemoMode) =>
    set({
      isDemoMode,
      isAuthenticated: isDemoMode,
      user: isDemoMode
        ? {
            id: 'demo-user',
            email: 'demo@nexora.os',
            name: 'Amirbek',
            language: 'uz',
            timezone: 'Asia/Tashkent',
            currency: 'UZS',
          }
        : null,
    }),
  clearAuth: () =>
    set({
      accessToken: null,
      refreshToken: null,
      sessionId: null,
      user: null,
      isAuthenticated: false,
      isDemoMode: false,
    }),
}));
