import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Card, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useUIStore, type LanguageCode } from "@/stores/uiStore";
import { useAuthStore } from "@/stores/authStore";
import { apiRequest, meApi, authApi } from "@/services/api";
import { useLive, useWrite } from "@/hooks/useLive";
import { download } from "@/lib/download";
import { timeLabel } from "@/lib/time";

type Session = { id: string; createdAt: string; expires: string };
export function SettingsPage() {
  const { t } = useTranslation();
  const { theme, setTheme, language, setLanguage } = useUIStore();
  const { user, setUser, sessionId, isDemoMode, clearAuth } = useAuthStore();
  const sessions = useLive("sessions", () =>
    apiRequest<Session[]>("/sessions"),
  );
  const write = useWrite();
  function logout() {
    if (!sessionId) {
      clearAuth();
      return;
    }
    write.mutate(async () => {
      try {
        await authApi.logout(sessionId);
      } catch {
        toast.error(
          "Server sessiyasini yopib bo‘lmadi. Bu qurilmadan chiqildi.",
        );
      } finally {
        clearAuth();
      }
    });
  }
  return (
    <section className="max-w-2xl space-y-5">
      <h2 className="text-xl font-bold">{t("nav.settings")}</h2>
      <Card className="space-y-4">
        <CardTitle>Ko‘rinish</CardTitle>
        <div className="flex gap-2">
          {(["dark", "light"] as const).map((key) => (
            <Button
              key={key}
              variant={theme === key ? "primary" : "secondary"}
              onClick={() => setTheme(key)}
            >
              {key === "dark" ? "Tungi" : "Kunduzgi"}
            </Button>
          ))}
        </div>
      </Card>
      {user && !isDemoMode && (
        <>
          <Card className="space-y-4">
            <CardTitle>Profil · {user.email}</CardTitle>
            <form
              className="editor grid gap-4 sm:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                const fields = new FormData(e.currentTarget);
                const lang = String(fields.get("language")) as LanguageCode;
                write.mutate(async () => {
                  const profile = await meApi.update({
                    name: String(fields.get("name")).trim(),
                    timezone: String(fields.get("timezone")).trim(),
                    language: lang,
                    currency: fields.get("currency") === "USD" ? "USD" : "UZS",
                  });
                  setUser(profile);
                  setLanguage(lang);
                  toast.success("Saqlandi");
                });
              }}
            >
              <label>
                Ism
                <input
                  name="name"
                  maxLength={160}
                  required
                  defaultValue={user.name}
                />
              </label>
              <label>
                Vaqt mintaqasi
                <input
                  name="timezone"
                  required
                  defaultValue={user.timezone}
                  placeholder="Asia/Tashkent"
                />
              </label>
              <label>
                Valyuta
                <select name="currency" defaultValue={user.currency}>
                  <option>UZS</option>
                  <option>USD</option>
                </select>
              </label>
              <label>
                Til
                <select name="language" defaultValue={language}>
                  <option value="uz">O‘zbekcha</option>
                  <option value="ru">Русский</option>
                  <option value="en">English</option>
                </select>
              </label>
              <Button type="submit" disabled={write.isPending}>
                {t("common.save")}
              </Button>
            </form>
          </Card>
          <Card className="space-y-4">
            <CardTitle>Ma’lumotlar nusxasi</CardTitle>
            <p className="text-sm text-text-secondary">
              Eksport shaxsiy yozuvlarni o‘z ichiga oladi. Hujjatlar ro‘yxati
              kiritiladi, fayllarni alohida yuklab oling.
            </p>
            <div className="flex flex-wrap gap-2">
              {["export", "transactions.csv"].map((name) => (
                <Button
                  key={name}
                  disabled={write.isPending}
                  variant="secondary"
                  onClick={() =>
                    write.mutate(async () => {
                      const value = await apiRequest<unknown>("/" + name, {
                        timeoutMs: 60000,
                      });
                      const csv = name.endsWith("csv");
                      download(
                        new Blob(
                          [
                            csv
                              ? String(value)
                              : JSON.stringify(value, null, 2),
                          ],
                          { type: csv ? "text/csv" : "application/json" },
                        ),
                        csv ? name : "nexora.json",
                      );
                    })
                  }
                >
                  {name === "export" ? "JSON eksport" : "Tranzaksiyalar · CSV"}
                </Button>
              ))}
            </div>
          </Card>
          <Card className="space-y-3">
            <CardTitle>Faol sessiyalar</CardTitle>
            {sessions.isError && (
              <Button onClick={() => sessions.refetch()}>
                {t("common.retry")}
              </Button>
            )}
            {sessions.data?.map((session) => (
              <div
                className="flex flex-wrap items-center justify-between gap-2 text-sm"
                key={session.id}
              >
                <span>{timeLabel(session.createdAt, user.timezone)}</span>
                {session.id === sessionId ? (
                  "Shu qurilma"
                ) : (
                  <Button
                    size="sm"
                    variant="danger"
                    disabled={write.isPending}
                    onClick={() => {
                      if (confirm("Sessiya yopilsinmi?"))
                        write.mutate(() => authApi.logout(session.id));
                    }}
                  >
                    Yopish
                  </Button>
                )}
              </div>
            ))}
          </Card>
        </>
      )}
      <Button disabled={write.isPending} variant="danger" onClick={logout}>
        {t("auth.logout")}
      </Button>
    </section>
  );
}
