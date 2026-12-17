import { useState } from "react";
import { useUIStore } from "@/stores/uiStore";
import { useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ArrowRight, Sparkles } from "lucide-react";
import { NexoraLogo } from "@/components/shared/NexoraLogo";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { apiRequest, ApiError } from "@/services/api";
import { useAuthStore } from "@/stores/authStore";

export function LoginPage() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { setTokens, setUser, setDemoMode } = useAuthStore();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/auth/login" : "/auth/register";
      const payload =
        mode === "login" ? { email, password } : { email, password, name };
      const res = await apiRequest<{
        accessToken: string;
        refreshToken: string;
        sessionId: string;
      }>(endpoint, {
        method: "POST",
        body: JSON.stringify(payload),
        skipAuth: true,
      });

      setTokens(res);
      const profile = await apiRequest<{
        id: string;
        email: string;
        name: string;
        language: "uz" | "en" | "ru";
        timezone: string;
        currency: string;
      }>("/me");
      setUser(profile);
      useUIStore.getState().setLanguage(profile.language);
      toast.success(t("auth.welcomeBack"));
      navigate(
        /^\/[a-z]*$/.test(location.state?.from) ? location.state.from : "/",
        { replace: true },
      );
    } catch (err) {
      useAuthStore.getState().clearAuth();
      const msg = err instanceof ApiError ? err.message : t("common.error");
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = () => {
    setDemoMode(true);
    toast.success(t("topbar.demoMode"));
    navigate("/");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <NexoraLogo />
          <p className="text-xs text-text-secondary">{t("app.slogan")}</p>
        </div>

        <Card className="p-6">
          <div className="mb-5 flex rounded-xl bg-bg p-1 border border-border">
            <button
              type="button"
              onClick={() => setMode("login")}
              className={`flex-1 rounded-lg py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                mode === "login"
                  ? "bg-elevated text-text-primary"
                  : "text-text-muted hover:text-text-secondary"
              }`}
            >
              {t("auth.login")}
            </button>
            <button
              type="button"
              onClick={() => setMode("register")}
              className={`flex-1 rounded-lg py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                mode === "register"
                  ? "bg-elevated text-text-primary"
                  : "text-text-muted hover:text-text-secondary"
              }`}
            >
              {t("auth.register")}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-text-secondary">
                  {t("auth.name")}
                </label>
                <Input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Amirbek"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-text-secondary">
                {t("auth.email")}
              </label>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-text-secondary">
                {t("auth.password")}
              </label>
              <Input
                type="password"
                required
                minLength={12}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              <span>
                {mode === "login" ? t("auth.login") : t("auth.register")}
              </span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          {import.meta.env.DEV &&
            import.meta.env.VITE_ENABLE_MOCKS === "true" && (
              <div className="mt-4 pt-4 border-t border-border">
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full"
                  onClick={handleDemo}
                >
                  <Sparkles className="h-4 w-4 text-accent" />
                  <span>{t("auth.demoLogin")}</span>
                </Button>
              </div>
            )}
        </Card>
      </div>
    </div>
  );
}
