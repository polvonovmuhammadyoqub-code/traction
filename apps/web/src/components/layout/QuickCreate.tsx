import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Editor } from "@/features/records/Editor";
import { definitions, type Collection } from "@/features/records/definitions";
import { useUIStore } from "@/stores/uiStore";
import { useAuthStore } from "@/stores/authStore";
const items: Collection[] = [
  "tasks",
  "events",
  "notes",
  "goals",
  "transactions",
  "projects",
  "ideas",
  "customers",
];
export function QuickCreate() {
  const { t } = useTranslation();
  const { quickCreateOpen, setQuickCreateOpen } = useUIStore();
  const demo = useAuthStore((s) => s.isDemoMode);
  const [kind, choose] = useState<Collection>();
  function close() {
    setQuickCreateOpen(false);
    choose(undefined);
  }
  if (!quickCreateOpen) return null;
  if (kind && !demo) return <Editor kind={kind} close={close} />;
  return (
    <Modal open title={t("topbar.quickCreate")} onClose={close}>
      {demo ? (
        "Yaratish uchun tizimga kiring."
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {items.map((k) => (
            <Button
              key={k}
              size="lg"
              variant="secondary"
              onClick={() => choose(k)}
            >
              {definitions[k].name}
            </Button>
          ))}
        </div>
      )}
    </Modal>
  );
}
