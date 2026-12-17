import { useRef, useState, useEffect } from "react";
import { SwitchCamera, Camera as CameraIcon } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { download } from "@/lib/download";

import { PhotoReview } from "../health/PhotoReview";
import type { HealthKey } from "@shared/health";
export function Camera({
  close,
  food = false,
  choose,
}: {
  close: () => void;
  food?: boolean;
  choose: (id: HealthKey) => void;
}) {
  const [review, setReview] = useState(food);
  const video = useRef<HTMLVideoElement>(null);
  const [front, flip] = useState(!food);
  const [error, fail] = useState(false);
  const [ready, setReady] = useState(false);
  const [shot, setShot] = useState<{
    url: string;
    blob: Blob;
    light: string;
  }>();
  useEffect(() => {
    if (shot) return () => URL.revokeObjectURL(shot.url);
    let stopped = false;
    let stream: MediaStream | undefined;
    const end = () => stream?.getTracks().forEach((t) => t.stop());
    fail(false);
    setReady(false);
    async function show() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: front ? "user" : "environment" } },
          audio: false,
        });
        if (stopped || !video.current) {
          end();
          return;
        }
        video.current.srcObject = stream;
        await video.current.play();
        if (!stopped) setReady(true);
      } catch {
        end();
        if (!stopped) fail(true);
      }
    }
    void show();
    function hide() {
      if (document.hidden) {
        end();
        close();
      }
    }
    document.addEventListener("visibilitychange", hide);
    return () => {
      stopped = true;
      end();
      document.removeEventListener("visibilitychange", hide);
    };
  }, [front, shot, close]);
  function take() {
    const v = video.current;
    if (!v?.videoWidth) return;
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 1600 / v.videoWidth);
    canvas.width = v.videoWidth * scale;
    canvas.height = v.videoHeight * scale;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let sum = 0,
      n = 0;
    for (let i = 0; i < data.length; i += 128) {
      sum += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
      n++;
    }
    const light =
      sum / n < 62
        ? "Kadr qorong‘i. Yorug‘likni oshiring."
        : sum / n > 210
          ? "Kadr juda yorqin. Yorug‘likni kamaytiring."
          : "Kadrning o‘rtacha yorug‘ligi me’yorda.";
    canvas.toBlob(
      (blob) => {
        if (blob && video.current === v)
          setShot({ url: URL.createObjectURL(blob), blob, light });
      },
      "image/jpeg",
      0.9,
    );
  }
  return (
    <Modal open title={review ? "Taom kamerasi" : "Kamera"} onClose={close}>
      <div className="space-y-4 text-sm">
        <p>
          Kadr qurilmangizda qoladi.{" "}
          {review
            ? "Bitta mahsulotni kadr markaziga joylang."
            : "Yorug‘lik o‘lchanadi."}
        </p>
        {shot ? (
          <>
            <img
              className="max-h-[50dvh] mx-auto rounded-xl"
              src={shot.url}
              alt="Olingan surat"
            />
            <p>{shot.light}</p>
            {review ? (
              <PhotoReview url={shot.url} choose={choose} />
            ) : (
              <Button onClick={() => setReview(true)}>
                Taomni tahlil qilish
              </Button>
            )}
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => download(shot.blob, "nexora.jpg")}>
                Suratni yuklab olish
              </Button>
              <Button variant="secondary" onClick={() => setShot(undefined)}>
                Qayta olish
              </Button>
            </div>
          </>
        ) : error ? (
          <p role="alert">
            Kamera ochilmadi. HTTPS ulanishi va brauzer ruxsatini tekshiring.
          </p>
        ) : (
          <>
            <video
              ref={video}
              className="mx-auto max-h-[50dvh] rounded-xl bg-black"
              autoPlay
              playsInline
              muted
            />
            <div className="flex gap-2">
              <Button
                variant="secondary"
                aria-label="Kamerani almashtirish"
                onClick={() => flip(!front)}
              >
                <SwitchCamera size={18} />
              </Button>
              <Button disabled={!ready} onClick={take}>
                <CameraIcon size={16} />
                Surat olish
              </Button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
