import { useEffect, useState } from "react";
import { Play, Pause, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "../records/Records";
export function EducationPage() {
  const [seconds, setSeconds] = useState(1500);
  const [until, start] = useState(0);
  useEffect(() => {
    if (!until) return;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setSeconds(remaining);
      if (!remaining) start(0);
    };
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [until]);
  return (
    <Section
      page="education"
      kinds={["subjects", "courses", "homework", "exams", "study", "learning"]}
    >
      <Card className="flex flex-wrap items-center justify-between gap-4">
        <h3>Fokus taymeri</h3>
        <span className="text-3xl font-mono">
          {String(Math.floor(seconds / 60)).padStart(2, "0")}:
          {String(seconds % 60).padStart(2, "0")}
        </span>
        <div className="flex gap-2">
          <Button
            disabled={!seconds}
            onClick={() => start(until ? 0 : Date.now() + seconds * 1000)}
          >
            {until ? <Pause size={16} /> : <Play size={16} />}
            {until ? "Pauza" : "Boshlash"}
          </Button>
          <Button
            variant="secondary"
            aria-label="Qayta boshlash"
            onClick={() => {
              start(0);
              setSeconds(1500);
            }}
          >
            <RotateCcw size={16} />
          </Button>
        </div>
      </Card>
    </Section>
  );
}
