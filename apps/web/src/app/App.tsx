import { Suspense, lazy, useEffect } from "react";
import i18n from "@/i18n";
import {
  useLocation,
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { AppShell } from "@/components/layout/AppShell";
import { LoginPage } from "@/features/auth/LoginPage";
import { useAuthStore } from "@/stores/authStore";
import { useUIStore } from "@/stores/uiStore";
import { Skeleton } from "@/components/ui/EmptyState";

const HealthPage = lazy(() => import("@/features/health/HealthPage"));
const DashboardPage = lazy(() =>
  import("@/features/dashboard/DashboardPage").then((m) => ({
    default: m.DashboardPage,
  })),
);
const AssistantPage = lazy(() =>
  import("@/features/assistant/AssistantPage").then((m) => ({
    default: m.AssistantPage,
  })),
);
const OfficePage = lazy(() => import("@/features/office/OfficePage"));
const ReportsPage = lazy(() => import("@/features/reports/ReportsPage"));
const TasksPage = lazy(() =>
  import("@/features/tasks/TasksPage").then((m) => ({ default: m.TasksPage })),
);
const CalendarPage = lazy(() =>
  import("@/features/calendar/CalendarPage").then((m) => ({
    default: m.CalendarPage,
  })),
);
const TractionPage = lazy(() =>
  import("@/features/traction/TractionPage").then((m) => ({
    default: m.TractionPage,
  })),
);
const FinancePage = lazy(() =>
  import("@/features/finance/FinancePage").then((m) => ({
    default: m.FinancePage,
  })),
);
const StartupsPage = lazy(() =>
  import("@/features/startups/StartupsPage").then((m) => ({
    default: m.StartupsPage,
  })),
);
const CrmPage = lazy(() =>
  import("@/features/crm/CrmPage").then((m) => ({ default: m.CrmPage })),
);
const EducationPage = lazy(() =>
  import("@/features/education/EducationPage").then((m) => ({
    default: m.EducationPage,
  })),
);
const OpportunitiesPage = lazy(() =>
  import("@/features/opportunities/OpportunitiesPage").then((m) => ({
    default: m.OpportunitiesPage,
  })),
);
const NotesPage = lazy(() =>
  import("@/features/notes/NotesPage").then((m) => ({ default: m.NotesPage })),
);
const DocumentsPage = lazy(() =>
  import("@/features/documents/DocumentsPage").then((m) => ({
    default: m.DocumentsPage,
  })),
);
const MemoryPage = lazy(() =>
  import("@/features/memory/MemoryPage").then((m) => ({
    default: m.MemoryPage,
  })),
);
const AnalyticsPage = lazy(() =>
  import("@/features/analytics/AnalyticsPage").then((m) => ({
    default: m.AnalyticsPage,
  })),
);
const AutomationsPage = lazy(() =>
  import("@/features/automations/AutomationsPage").then((m) => ({
    default: m.AutomationsPage,
  })),
);
const IntegrationsPage = lazy(() =>
  import("@/features/integrations/IntegrationsPage").then((m) => ({
    default: m.IntegrationsPage,
  })),
);
const SettingsPage = lazy(() =>
  import("@/features/settings/SettingsPage").then((m) => ({
    default: m.SettingsPage,
  })),
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

useAuthStore.subscribe((state, old) => {
  if (state.user?.id !== old.user?.id) queryClient.clear();
});
function PageLoader() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <>{children}</>;
}

export function App() {
  const lang = useUIStore((s) => s.language);
  useEffect(() => {
    document.documentElement.lang = lang;
    void i18n.changeLanguage(lang);
  }, [lang]);
  const theme = useUIStore((s) => s.theme);

  useEffect(() => {
    document.documentElement.classList.remove("dark", "light");
    document.documentElement.classList.add(theme);
  }, [theme]);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <AppShell />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="assistant" element={<AssistantPage />} />
              <Route path="office" element={<OfficePage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="tasks" element={<TasksPage />} />
              <Route path="calendar" element={<CalendarPage />} />
              <Route path="traction" element={<TractionPage />} />
              <Route path="health" element={<HealthPage />} />
              <Route path="finance" element={<FinancePage />} />
              <Route path="startups" element={<StartupsPage />} />
              <Route path="crm" element={<CrmPage />} />
              <Route path="education" element={<EducationPage />} />
              <Route path="opportunities" element={<OpportunitiesPage />} />
              <Route path="notes" element={<NotesPage />} />
              <Route path="documents" element={<DocumentsPage />} />
              <Route path="memory" element={<MemoryPage />} />
              <Route path="analytics" element={<AnalyticsPage />} />
              <Route path="automations" element={<AutomationsPage />} />
              <Route path="integrations" element={<IntegrationsPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
      <Toaster
        theme={theme}
        position="top-right"
        offset={{ top: 64 }}
        mobileOffset={{ top: "calc(4rem + env(safe-area-inset-top))" }}
        visibleToasts={1}
        duration={2000}
        richColors
      />
    </QueryClientProvider>
  );
}
