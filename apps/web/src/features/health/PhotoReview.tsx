import { useEffect, useState } from "react";
import { keys, reference, type HealthKey } from "@shared/health";
import { Button } from "@/components/ui/Button";

export function PhotoReview({
  url,
  choose,
}: {
  url: string;
  choose: (id: HealthKey) => void;
}) {
  const [status, setStatus] = useState("Surat qurilmada tekshirilmoqda…");
  const [choice, setChoice] = useState<HealthKey | "">("");
  useEffect(() => {
    const img = new Image();
    let worker: Worker | undefined;
    const stop = () => {
      clearTimeout(timer);
      worker?.terminate();
    };
    const failed = () => {
      stop();
      setStatus("Model ochilmadi. Taomni ro‘yxatdan tanlang.");
    };
    const timer = setTimeout(failed, 15000);
    img.onerror = failed;
    img.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = c.height = 224;
        const context = c.getContext("2d")!;
        const size = Math.min(img.width, img.height);
        context.drawImage(
          img,
          (img.width - size) / 2,
          (img.height - size) / 2,
          size,
          size,
          0,
          0,
          224,
          224,
        );
        const pixels = context.getImageData(0, 0, 224, 224).data;
        worker = new Worker(new URL("./photo.worker.ts", import.meta.url), {
          type: "module",
        });
        worker.onerror = failed;
        worker.onmessage = ({ data }) => {
          if (data.error) return failed();
          stop();
          setChoice((current) => current || data.id || "");
          setStatus(
            data.id
              ? "Model taxmini · " +
                  reference(data.id).label +
                  ". Nomini tekshiring."
              : "Ishonchli moslik topilmadi. Taomni tanlang.",
          );
        };
        worker.postMessage(pixels, [pixels.buffer]);
      } catch {
        failed();
      }
    };
    img.src = url;
    return () => {
      img.onload = img.onerror = null;
      stop();
    };
  }, [url]);
  return (
    <div className="space-y-3 rounded-xl border border-border bg-bg p-3 editor">
      <p role="status">{status}</p>
      <label>
        Taom
        <select
          value={choice}
          onChange={(e) => setChoice(e.target.value as HealthKey | "")}
        >
          <option value="">Ro‘yxatdan tanlash</option>
          {keys
            .filter((k) => reference(k).per100)
            .map((k) => (
              <option value={k} key={k}>
                {reference(k).label}
              </option>
            ))}
        </select>
      </label>
      <p className="text-xs text-text-secondary">
        Suratdan vazn aniqlanmaydi. Keyingi oynada porsiyani kiriting.
      </p>
      <div className="flex gap-2 flex-wrap">
        <Button variant="secondary" onClick={() => choose("plov")}>
          Osh (palov)
        </Button>
        <Button disabled={!choice} onClick={() => choice && choose(choice)}>
          Porsiyani kiritish
        </Button>
      </div>
    </div>
  );
}
