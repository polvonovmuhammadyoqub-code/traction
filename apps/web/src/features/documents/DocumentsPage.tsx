import { useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  Archive,
  ArchiveRestore,
  Camera,
  Download,
  FileText,
  Pencil,
  Trash2,
  Upload,
} from "lucide-react";
import { type FileInfo, fileLimit, fileMeta } from "@shared/index";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import { apiRequest } from "@/services/api";
import { useAuthStore } from "@/stores/authStore";
import { useLive, useWrite } from "@/hooks/useLive";
import { download } from "@/lib/download";
import { timeLabel } from "@/lib/time";
import { toast } from "sonner";

const extensions = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "application/pdf": "pdf",
};
type Selection = { file: File } | { row: FileInfo };
function read(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(Error("Fayl o‘qilmadi"));
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.readAsDataURL(file);
  });
}
function fileBody(row: FileInfo) {
  const { title, category, tags, archived } = row;
  return { title, category, tags, archived };
}
function DocForm({
  selection,
  close,
}: {
  selection: Selection;
  close: () => void;
}) {
  const file = "file" in selection ? selection.file : undefined;
  const row = "row" in selection ? selection.row : undefined;
  const write = useWrite();
  const { t } = useTranslation();
  return (
    <Modal
      open
      title={file ? "Faylni saqlash" : "Hujjatni tahrirlash"}
      onClose={() => {
        if (!write.isPending) close();
      }}
    >
      <form
        className="editor grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          const meta = fileMeta.safeParse({
            title: form.get("title"),
            category: form.get("category"),
            tags: String(form.get("tags"))
              .split(",")
              .map((x) => x.trim())
              .filter(Boolean),
            archived: row?.archived ?? false,
          });
          if (!meta.success)
            return toast.error("Nom, toifa va teglarni tekshiring.");
          write.mutate(
            async () => {
              if (file)
                return apiRequest("/documents", {
                  method: "POST",
                  timeoutMs: 60000,
                  body: JSON.stringify({
                    ...meta.data,
                    mime: file.type,
                    base64: await read(file),
                  }),
                });
              if (row)
                return apiRequest("/documents/" + row.id, {
                  method: "PUT",
                  body: JSON.stringify(meta.data),
                });
            },
            {
              onSuccess: () => {
                toast.success("Saqlandi");
                close();
              },
            },
          );
        }}
      >
        {file && (
          <p className="text-sm text-text-secondary">
            Fayl saqlanganda shaxsiy serveringizga yuklanadi. Maxfiy kalitlar va
            karta ma’lumotlarini yubormang.
          </p>
        )}
        <label>
          Nomi
          <input
            required
            name="title"
            maxLength={140}
            defaultValue={row?.title ?? file?.name.replace(/\.[^.]*$/, "")}
          />
        </label>
        <label>
          Toifa
          <input
            required
            name="category"
            defaultValue={row?.category ?? "Shaxsiy"}
          />
        </label>
        <label>
          Teglar
          <input
            name="tags"
            placeholder="Vergul bilan ajrating"
            defaultValue={row?.tags.join(", ")}
          />
        </label>
        <Button type="submit" disabled={write.isPending}>
          {t("common.save")}
        </Button>
      </form>
    </Modal>
  );
}

export function DocumentsPage() {
  const { t } = useTranslation();
  const { user, isDemoMode } = useAuthStore();
  const [selection, set] = useState<Selection>();
  const [archived, show] = useState(false);
  const [search, filter] = useState("");
  const picker = useRef<HTMLInputElement>(null),
    camera = useRef<HTMLInputElement>(null);
  const docs = useLive("documents", () => apiRequest<FileInfo[]>("/documents"));
  const write = useWrite();
  if (isDemoMode) return <p>Shaxsiy hujjatlar uchun hisobingizga kiring.</p>;
  const rows = docs.data?.filter(
    (row) =>
      row.archived === archived &&
      [row.title, row.category, ...row.tags]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  function choose(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (
      !Object.hasOwn(extensions, file.type) ||
      !file.size ||
      file.size > fileLimit
    )
      return toast.error("PDF, JPEG yoki PNG tanlang. Chegara 5 MB.");
    set({ file });
  }
  async function retrieve(row: FileInfo) {
    const item = await apiRequest<FileInfo & { base64: string }>(
      "/documents/" + row.id,
      { timeoutMs: 60000 },
    );
    const bytes = Uint8Array.from(atob(item.base64), (c) => c.charCodeAt(0));
    download(
      new Blob([bytes], { type: "application/octet-stream" }),
      item.title + "." + extensions[item.mime],
    );
  }
  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">{t("nav.documents")}</h2>
          <p className="text-xs text-text-secondary">
            PDF, JPEG, PNG · 5 MB gacha · jami 100 MB
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => camera.current?.click()}>
            <Camera size={16} />
            Kamera
          </Button>
          <Button onClick={() => picker.current?.click()}>
            <Upload size={16} />
            Yuklash
          </Button>
        </div>
        <input
          ref={camera}
          type="file"
          hidden
          capture="environment"
          accept="image/jpeg,image/png"
          onChange={choose}
        />
        <input
          ref={picker}
          type="file"
          hidden
          accept=".pdf,.jpg,.jpeg,.png"
          onChange={choose}
        />
      </header>
      <div className="editor flex flex-wrap gap-2">
        <input
          className="flex-1"
          type="search"
          placeholder="Nomi, toifa yoki teg"
          value={search}
          onChange={(e) => filter(e.target.value)}
        />
        <Button
          variant={archived ? "primary" : "secondary"}
          onClick={() => show(!archived)}
        >
          {archived ? "Faol hujjatlar" : "Arxiv"}
        </Button>
      </div>
      {docs.isError ? (
        <Button onClick={() => docs.refetch()}>{t("common.retry")}</Button>
      ) : !rows ? (
        t("common.loading")
      ) : !rows.length ? (
        <Card>{t("common.empty")}</Card>
      ) : null}
      {rows?.map((row) => (
        <Card
          key={row.id}
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <div className="min-w-0 space-y-2">
            <h3 className="break-words font-semibold">
              <FileText className="mr-2 inline text-accent" size={18} />
              {row.title}.{extensions[row.mime]}
            </h3>
            <p className="text-xs text-text-secondary">
              {row.category} · {Math.ceil(row.size / 1024)} KB ·{" "}
              {timeLabel(row.createdAt, user!.timezone)}
            </p>
            <div className="flex flex-wrap gap-1">
              {row.tags.map((tag, i) => (
                <Badge key={i}>#{tag}</Badge>
              ))}
            </div>
          </div>
          <div className="flex gap-1">
            <Button
              size="icon"
              variant="secondary"
              disabled={write.isPending}
              aria-label="Yuklab olish"
              onClick={() => write.mutate(() => retrieve(row))}
            >
              <Download size={16} />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              aria-label={t("common.edit")}
              onClick={() => set({ row })}
            >
              <Pencil size={16} />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              aria-label={archived ? "Tiklash" : "Arxivlash"}
              disabled={write.isPending}
              onClick={() =>
                write.mutate(() =>
                  apiRequest("/documents/" + row.id, {
                    method: "PUT",
                    body: JSON.stringify({
                      ...fileBody(row),
                      archived: !archived,
                    }),
                  }),
                )
              }
            >
              {archived ? <ArchiveRestore size={16} /> : <Archive size={16} />}
            </Button>
            <Button
              size="icon"
              variant="ghost"
              aria-label={t("common.delete")}
              disabled={write.isPending}
              onClick={() => {
                if (confirm("«" + row.title + "» butunlay o‘chirilsinmi?"))
                  write.mutate(() =>
                    apiRequest("/documents/" + row.id, { method: "DELETE" }),
                  );
              }}
            >
              <Trash2 size={16} />
            </Button>
          </div>
        </Card>
      ))}
      {selection && (
        <DocForm selection={selection} close={() => set(undefined)} />
      )}
    </section>
  );
}
