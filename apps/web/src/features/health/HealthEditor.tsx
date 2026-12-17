import { useRef, useState } from "react";
import { DateTime } from "luxon";
import { CirclePlus, X, Check } from "lucide-react";
import { toast } from "sonner";
import { schemas, type Item } from "@shared/index";
import {
  estimate,
  reference,
  keys,
  units,
  validUnits,
  kcal,
  summarize,
  type HealthItem,
  type HealthKey,
  type Unit,
} from "@shared/health";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { recordsApi } from "@/services/api";
import { useWrite } from "@/hooks/useLive";
import { useAuthStore } from "@/stores/authStore";
import { dateIn } from "@/lib/time";
import { analyze } from "./analyze";

export type HealthDraft = {
  text?: string;
  date?: string;
  start?: HealthKey;
  record?: Item<"health">;
};

function single(id: HealthKey): HealthItem {
  return { id, unit: validUnits(id)[0] };
}
const groups = [...new Set(keys.map((key) => reference(key).group))];
export function pretty(line: HealthItem, showEnergy = true) {
  const ref = reference(line.id);
  const value = estimate(line);
  return (
    ref.label +
    (line.qty ? " · " + line.qty + " " + units[line.unit] : " · miqdor kerak") +
    (showEnergy && value ? " · ≈ " + kcal(value) + " kkal" : "")
  );
}

function ItemEditor({
  line,
  change,
  remove,
  index,
  showEnergy,
}: {
  line: HealthItem;
  showEnergy: boolean;
  change: (value: HealthItem) => void;
  remove: () => void;
  index: number;
}) {
  const opts = validUnits(line.id);
  const ref = reference(line.id);
  const desc = estimate(line);
  const [input, setInput] = useState(line.qty?.toString() ?? "");
  function reset(next: HealthItem) {
    setInput("");
    change(next);
  }
  return (
    <div className="rounded-xl border border-border bg-bg p-3 space-y-2">
      <div className="flex gap-1 items-center">
        <select
          className="flex-1"
          aria-label={"Mahsulot yoki harakat " + (index + 1)}
          value={line.id}
          onChange={(e) => reset(single(e.target.value as HealthKey))}
        >
          {groups.map((g) => (
            <optgroup key={g} label={g}>
              {keys
                .filter((id) => reference(id).group === g)
                .map((id) => (
                  <option value={id} key={id}>
                    {reference(id).label}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
        <Button
          size="icon"
          variant="ghost"
          type="button"
          onClick={remove}
          aria-label={ref.label + " qatorini olib tashlash"}
        >
          <X size={16} />
        </Button>
      </div>
      <div className="flex items-center gap-2">
        <input
          className="w-24 grow"
          aria-label={ref.label + " miqdori"}
          inputMode="decimal"
          value={input}
          pattern="[0-9]+([.,][0-9]+)?"
          placeholder={
            line.unit === "minute"
              ? "Necha daqiqa?"
              : line.unit === "g"
                ? "Necha gramm?"
                : "Miqdor"
          }
          onChange={(e) => {
            const raw = e.target.value;
            setInput(raw);
            change({
              ...line,
              qty: raw.trim() ? Number(raw.replace(",", ".")) : undefined,
            });
          }}
        />
        <select
          aria-label={ref.label + " birligi"}
          value={line.unit}
          onChange={(e) => reset({ id: line.id, unit: e.target.value as Unit })}
        >
          {opts.map((u) => (
            <option value={u} key={u}>
              {units[u]}
            </option>
          ))}
        </select>
      </div>
      <p className="text-xs text-text-secondary" aria-live="polite">
        {!line.qty || !Number.isFinite(line.qty) || line.qty < 0 ? (
          ref.per100 ? (
            "Miqdorni kiriting. Bo‘sh qoldirsangiz, hisobga kirmaydi."
          ) : (
            "Davomiylik yoki hajmni kiriting."
          )
        ) : desc ? (
          <>
            {line.unit !== "g" && (
              <>≈ {Math.round(desc.grams * 10) / 10} g · </>
            )}
            {showEnergy && <strong>≈ {kcal(desc)} kkal</strong>}
          </>
        ) : (
          pretty(line)
        )}
      </p>
      {showEnergy && line.id === "plov" && (
        <p className="text-xs text-text-muted">
          Oshdagi yog‘ va go‘sht miqdori o‘zgaradi. Hisob ikki namunaviy
          retseptga asoslangan.
        </p>
      )}
    </div>
  );
}

export function HealthEditor({
  draft,
  close,
  saved,
  showEnergy = true,
}: {
  draft: HealthDraft;
  showEnergy?: boolean;
  close: () => void;
  saved: (date: string) => void;
}) {
  const write = useWrite();
  const zone = useAuthStore((s) => s.user?.timezone ?? "Asia/Tashkent");
  const today = dateIn(zone);
  const { record, text } = draft;
  const [analysis] = useState(() => (text ? analyze(text) : undefined));
  const [lines, setLines] = useState(
    () =>
      record?.data.items ??
      analysis?.items ??
      (draft.start ? [single(draft.start)] : []),
  );
  const [date, select] = useState(
    () =>
      record?.data.date ??
      (text && /\bkecha\b/i.test(text)
        ? DateTime.now().setZone(zone).minus({ days: 1 }).toISODate()!
        : text && /\bbugun\b/i.test(text)
          ? today
          : (draft.date ?? today)),
  );
  const [note, setNote] = useState(record?.data.note ?? "");
  const [error, fail] = useState("");
  const totals = summarize(lines);
  // Stable client keys prevent one input's raw decimal text moving to a different row.
  const [ids, setIds] = useState(() => lines.map((_, index) => index));
  const sequence = useRef(lines.length);
  function add(id: HealthKey) {
    setLines([...lines, single(id)]);
    setIds([...ids, sequence.current++]);
  }
  function save(e: React.FormEvent) {
    e.preventDefault();
    if (write.isPending) return;
    const result = schemas.health.safeParse({
      date,
      items: lines,
      note: note.trim() || undefined,
    });
    if (!lines.length && !note.trim())
      return fail("Qator qo‘shing yoki izoh yozing.");

    if (lines.some((l) => !l.qty && (l.id === "water" || l.unit === "minute")))
      return fail("Suv hajmi yoki harakat vaqtini kiriting.");
    if (!result.success || date > today)
      return fail("Sana, musbat miqdorlar va izohni tekshiring.");
    fail("");
    write.mutate(
      () =>
        record
          ? recordsApi.update("health", record.id, result.data)
          : recordsApi.create("health", result.data),
      {
        onError: () => fail("Saqlanmadi. Ulanishni tekshirib qayta urining."),
        onSuccess: () => {
          toast.success("Health kundaligiga saqlandi");
          saved(date);
        },
      },
    );
  }
  return (
    <Modal
      open
      title={
        record
          ? "Qaydni tahrirlash"
          : analysis
            ? "Mahalliy AI tahlili"
            : "Yangi qayd"
      }
      onClose={() => {
        if (!write.isPending) close();
      }}
    >
      <form className="editor space-y-4" onSubmit={save}>
        <fieldset disabled={write.isPending} className="min-w-0 space-y-3">
          {text && (
            <div className="rounded-xl bg-elevated p-3 text-sm space-y-2">
              <p className="break-words max-h-24 overflow-auto">“{text}”</p>
              <p className="text-text-secondary">
                Mahsulotlar va miqdorlarni tekshiring. Faqat tasdiqlangan
                qatorlar va izoh saqlanadi.
              </p>
              {analysis?.inferred && (
                <p className="text-warning">
                  Ayrim so‘zlar o‘xshashligiga qarab topildi.
                </p>
              )}
              {analysis?.warning && (
                <p className="text-warning">{analysis.warning}</p>
              )}
            </div>
          )}
          <label>
            Sana
            <input
              type="date"
              required
              max={today}
              value={date}
              onChange={(e) => select(e.target.value)}
            />
          </label>
          {lines.map((line, i) => (
            <ItemEditor
              key={ids[i]}
              index={i}
              line={line}
              showEnergy={showEnergy}
              change={(newLine) => {
                fail("");
                setLines(lines.map((l, j) => (i === j ? newLine : l)));
              }}
              remove={() => {
                setLines(lines.filter((_, j) => i !== j));
                setIds(ids.filter((_, j) => i !== j));
              }}
            />
          ))}
          {lines.length < 20 && (
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["egg", "Ovqat"],
                  ["water", "Suv"],
                  ["run", "Harakat"],
                ] as const
              ).map(([id, label]) => (
                <Button
                  type="button"
                  size="sm"
                  key={id}
                  variant="secondary"
                  onClick={() => add(id)}
                >
                  <CirclePlus size={14} />
                  {label}
                </Button>
              ))}
            </div>
          )}
          <label>
            Izoh (ixtiyoriy)
            <textarea
              rows={2}
              maxLength={600}
              value={note}
              placeholder="Masalan, tushlikda..."
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
          {text && text.length <= 600 && note !== text && (
            <button
              type="button"
              className="text-xs underline text-text-secondary"
              onClick={() => setNote(text)}
            >
              Matnni izohga qo‘shish
            </button>
          )}
          {showEnergy && totals.counted > 0 && (
            <p className="text-sm font-semibold">
              {totals.missing
                ? "Ma’lum porsiyalar"
                : "Ovqatning taxminiy qiymati"}{" "}
              · {kcal(totals)} kkal
            </p>
          )}
          {error && (
            <p className="text-danger text-sm" role="alert">
              {error}
            </p>
          )}
        </fieldset>
        <div className="flex items-center justify-end gap-2">
          <Button
            variant="ghost"
            type="button"
            disabled={write.isPending}
            onClick={close}
          >
            Bekor qilish
          </Button>
          <Button type="submit" disabled={write.isPending}>
            <Check size={16} />
            {write.isPending ? "Saqlanmoqda…" : "Tasdiqlash"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
