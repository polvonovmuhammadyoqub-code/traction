import { Section } from "../records/Records";
import { Button } from "@/components/ui/Button";
import { useCollection } from "@/hooks/useLive";
import { download } from "@/lib/download";
export function MemoryPage() {
  const memories = useCollection("preferences");
  return (
    <Section
      page="memory"
      kinds={["preferences"]}
      hint="Qaydlarni o‘zingiz kiritasiz. Agentga ruxsat berilgan qaydni «Xotira: Rang» kabi aniq nom bilan so‘rang."
    >
      <Button
        variant="secondary"
        disabled={!memories.data?.length}
        onClick={() =>
          download(
            new Blob([JSON.stringify(memories.data, null, 2)], {
              type: "application/json",
            }),
            "xotira.json",
          )
        }
      >
        Xotirani yuklab olish
      </Button>
    </Section>
  );
}
