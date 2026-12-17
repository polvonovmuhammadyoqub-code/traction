import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { schemas, type Item, type Input } from "@shared/index";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useCollection, useWrite } from "@/hooks/useLive";
import { useAuthStore } from "@/stores/authStore";
import { recordsApi } from "@/services/api";
import { dateIn, localInput, toUTC } from "@/lib/time";
import { definitions, type Collection, type Field } from "./definitions";

type Values = Record<string, string | boolean>;
interface Props {
  kind: Collection;
  row?: Item<Collection>;
  preset?: Values;
  close: () => void;
}
function Reference({
  field,
  values,
  onChange,
}: {
  field: Field;
  values: Values;
  onChange: (value: string) => void;
}) {
  const list = useCollection(field.ref!);
  const options =
    list.data?.filter(
      ({ data }) =>
        !(
          ["customerId", "roadmapId"].includes(field.key) &&
          "projectId" in data &&
          data.projectId !== values.projectId
        ),
    ) ?? [];
  return (
    <>
      <select
        name={field.key}
        required={field.required}
        value={String(values[field.key] ?? "")}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">{list.isLoading ? "Yuklanmoqda…" : "—"}</option>
        {options.map((r) => (
          <option key={r.id} value={r.id}>
            {"title" in r.data ? r.data.title : r.id}
            {"currency" in r.data ? " · " + r.data.currency : ""}
          </option>
        ))}
      </select>
      {list.isError ? (
        <button type="button" onClick={() => list.refetch()}>
          Qayta yuklash
        </button>
      ) : (
        field.required &&
        !list.isLoading &&
        !options.length && (
          <span className="text-warning">
            Avval «{field.label}» uchun yozuv yarating.
          </span>
        )
      )}
    </>
  );
}
export function Editor({ kind, row, preset, close }: Props) {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const zone = user?.timezone ?? "Asia/Tashkent";
  const def = definitions[kind];
  const write = useWrite();
  const [error, setError] = useState("");
  const [values, set] = useState<Values>(() => {
    const initial: Values = {};
    const source: Record<string, unknown> = { ...row?.data };
    for (const field of def.fields) {
      const { key, type } = field;
      const value = source[key];
      if (value != null) {
        initial[key] =
          type === "datetime-local"
            ? localInput(String(value), zone)
            : Array.isArray(value)
              ? value.join(", ")
              : typeof value === "boolean"
                ? value
                : String(value);
      } else
        initial[key] =
          preset?.[key] ??
          (type === "date" && field.required
            ? dateIn(zone)
            : type === "month"
              ? dateIn(zone).slice(0, 7)
              : key === "currency"
                ? user?.currency
                : field.initial) ??
          (type === "checkbox" ? false : "");
    }
    return initial;
  });
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (write.isPending || !user) return;
    const data: Record<string, unknown> = { ...row?.data };
    try {
      for (const { key, type } of def.fields) {
        const value = values[key];
        if (typeof value === "boolean") {
          data[key] = value;
          continue;
        }
        const text = value.trim();
        if (!text) {
          delete data[key];
          continue;
        }
        if (type === "datetime-local") {
          // Preserve seconds on untouched instants.
          if (!data[key] || localInput(String(data[key]), zone) !== text)
            data[key] = toUTC(text, zone);
        } else
          data[key] =
            type === "progress"
              ? Number(text)
              : type === "tags"
                ? text
                    .split(",")
                    .map((tag) => tag.trim())
                    .filter(Boolean)
                : type === "money"
                  ? text.replace(",", ".")
                  : text;
      }
      if (
        Boolean(data.start) !== Boolean(data.end) ||
        (data.start &&
          Date.parse(String(data.start)) >= Date.parse(String(data.end)))
      )
        throw Error("Boshlanish va tugash vaqtini tekshiring.");
      if (data.repeat && !data.next && !data.end && !data.deadline)
        throw Error("Takrorlash uchun muddat belgilang.");
      if (
        data.reminder &&
        (data.end || data.deadline) &&
        Date.parse(String(data.reminder)) >
          Date.parse(String(data.end || data.deadline))
      )
        throw Error("Eslatma muddatdan kech bo‘lmasin.");
      if (
        data.next &&
        data.enabled !== false &&
        Date.parse(String(data.next)) <= Date.now()
      )
        throw Error("Keyingi sana kelajakda bo‘lishi kerak.");
      const checked = schemas[kind].safeParse(data);
      if (!checked.success) {
        const field = def.fields.find(
          (f) => f.key === checked.error.issues[0].path[0],
        );
        throw Error(
          (field?.label ?? "Qiymat") +
            " maydonini tekshiring. Maxfiy ma’lumot kiritmang.",
        );
      }
      if (
        (kind === "expenses" || kind === "subscriptions") &&
        !window.confirm(
          "Bu jadval xarajatni avtomatik qayd etadi. Davom etasizmi?",
        )
      )
        return;
      const payload = checked.data as Input<Collection>;
      setError("");
      write.mutate(
        () =>
          row
            ? recordsApi.update(kind, row.id, payload)
            : recordsApi.create(kind, payload),
        {
          onSuccess: () => {
            toast.success("Saqlandi");
            close();
          },
          onError: (err) => setError(err.message),
        },
      );
    } catch (err) {
      setError((err as Error).message);
    }
  }
  return (
    <Modal
      open
      title={def.name + " · " + t(row ? "common.edit" : "common.create")}
      onClose={() => {
        if (!write.isPending) close();
      }}
    >
      <form
        onSubmit={submit}
        className="editor grid grid-cols-1 gap-4 sm:grid-cols-2"
      >
        {def.fields.map((field) => {
          const { key, type, label, choices, required } = field;
          const value = values[key];
          const change = (next: string | boolean) =>
            set((prev) => ({
              ...prev,
              [key]: next,
              ...(key === "projectId" ? { customerId: "", roadmapId: "" } : {}),
            }));
          const common = {
            name: key,
            required,
            value: String(value),
            onChange: (
              e: React.ChangeEvent<
                HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
              >,
            ) => change(e.target.value),
          };
          return (
            <label
              key={key}
              className={
                type === "checkbox"
                  ? "col-span-full flex items-center gap-2"
                  : (key === "title" ||
                    type === "textarea" ||
                    type === "datetime-local"
                      ? "col-span-full "
                      : "") + "grid min-w-0 gap-1.5"
              }
            >
              {type === "checkbox" && (
                <input
                  name={key}
                  type="checkbox"
                  checked={Boolean(value)}
                  onChange={(e) => change(e.target.checked)}
                />
              )}
              <span>
                {label}
                {required ? " *" : ""}
              </span>
              {type === "checkbox" ? null : field.ref ? (
                <Reference field={field} values={values} onChange={change} />
              ) : choices ? (
                <select {...common}>
                  {!required && <option value="">—</option>}
                  {Object.entries(choices).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              ) : type === "textarea" ? (
                <textarea rows={4} maxLength={4000} {...common} />
              ) : (
                <input
                  {...common}
                  type={
                    type === "progress"
                      ? "number"
                      : type === "money" || type === "tags"
                        ? "text"
                        : (type ?? "text")
                  }
                  inputMode={type === "money" ? "decimal" : undefined}
                  min={type === "progress" ? 0 : undefined}
                  max={type === "progress" ? 100 : undefined}
                  maxLength={type === "tags" ? 500 : 160}
                />
              )}
            </label>
          );
        })}
        {def.fields.some((f) => f.type === "datetime-local") && (
          <p className="col-span-full text-text-muted">{zone}</p>
        )}
        {error && (
          <p role="alert" className="col-span-full text-danger">
            {error}
          </p>
        )}
        <div className="col-span-full flex justify-end gap-2">
          <Button
            disabled={write.isPending}
            variant="ghost"
            type="button"
            onClick={close}
          >
            {t("common.cancel")}
          </Button>
          <Button type="submit" disabled={write.isPending}>
            {t("common.save")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
