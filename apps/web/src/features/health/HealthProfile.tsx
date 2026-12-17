import { useState } from "react";
import { toast } from "sonner";
import { schemas } from "@shared/index";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useLive, useWrite } from "@/hooks/useLive";
import { recordsApi } from "@/services/api";

const fields = [
  ["age", "Yosh (yil)"],
  ["heightCm", "Bo‘y (sm)"],
  ["weightKg", "Vazn (kg)"],
] as const;
export function HealthProfile({ close }: { close: () => void }) {
  const profile = useLive("healthProfile", () =>
    recordsApi.list("healthProfile", { limit: 1 }),
  );
  const row = profile.data?.[0];
  const write = useWrite();
  const [error, setError] = useState("");
  function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!profile.data || write.isPending) return;
    const form = new FormData(e.currentTarget);
    const values = Object.fromEntries(
      fields.map(([key]) => {
        const raw = String(form.get(key) ?? "").trim();
        return [key, raw ? Number(raw.replace(",", ".")) : undefined];
      }),
    );
    const data = schemas.healthProfile.safeParse(values);
    if (!data.success)
      return setError("Kamida bitta maydonga to‘g‘ri qiymat kiriting.");
    write.mutate(
      () =>
        row
          ? recordsApi.update("healthProfile", row.id, data.data)
          : recordsApi.create("healthProfile", data.data),
      {
        onSuccess: () => {
          toast.success("Profil saqlandi");
          close();
        },
        onError: () => setError("Profil saqlanmadi. Qayta urining."),
      },
    );
  }
  return (
    <Modal
      open
      title="Health profili"
      onClose={() => {
        if (!write.isPending) close();
      }}
    >
      <p className="text-sm text-text-secondary mb-4">
        Barcha maydonlar ixtiyoriy. Bu ma’lumotlar faqat hisobingizda saqlanadi
        va JSON eksportiga kiradi. Taomning kaloriyasini hisoblash uchun ular
        kerak emas.
      </p>
      {profile.isError ? (
        <Button onClick={() => profile.refetch()}>Qayta urinish</Button>
      ) : !profile.data ? (
        <p>Yuklanmoqda…</p>
      ) : (
        <form onSubmit={save} className="editor space-y-4">
          {fields.map(([key, label]) => (
            <label className="block" key={key}>
              {label}
              <input
                defaultValue={row?.data[key]}
                name={key}
                inputMode={key === "age" ? "numeric" : "decimal"}
                maxLength={8}
              />
            </label>
          ))}
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          <div className="flex flex-wrap justify-between gap-2">
            {row && (
              <Button
                variant="ghost"
                className="text-danger"
                disabled={write.isPending}
                type="button"
                onClick={() => {
                  if (
                    confirm(
                      "Yosh, bo‘y va vazn ma’lumotlari o‘chirilsinmi? Kundalik saqlanadi.",
                    )
                  )
                    write.mutate(
                      () => recordsApi.remove("healthProfile", row.id),
                      {
                        onSuccess: close,
                        onError: () => setError("O‘chirilmadi. Qayta urining."),
                      },
                    );
                }}
              >
                Profilni tozalash
              </Button>
            )}
            <Button
              type="submit"
              disabled={write.isPending}
              className="ml-auto"
            >
              Saqlash
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
