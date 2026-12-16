import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { GraduationCap, Play, Pause, RotateCcw } from 'lucide-react';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

export function EducationPage() {
  const { t } = useTranslation();
  const [seconds, setSeconds] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-text-primary">{t('nav.education')}</h2>
        <p className="text-xs text-text-secondary">Kurslar, o‘quv rejalari va fokus taymeri</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Fokus taymeri (Pomodoro)</CardTitle>
            <Badge variant="accent">25 daq</Badge>
          </CardHeader>
          <div className="flex flex-col items-center py-4">
            <span className="font-mono text-4xl font-bold text-text-primary">
              {mins}:{secs}
            </span>
            <div className="mt-5 flex gap-2">
              <Button size="sm" onClick={() => setRunning(!running)}>
                {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                <span>{running ? 'To‘xtatish' : 'Boshlash'}</span>
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setRunning(false);
                  setSeconds(25 * 60);
                }}
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Faol kurslar</CardTitle>
            <GraduationCap className="h-4 w-4 text-accent" />
          </CardHeader>
          <div className="space-y-3">
            {[
              { name: 'System Design & Distributed Architecture', progress: 70 },
              { name: 'IELTS / C1 Academic Writing', progress: 48 },
            ].map((c) => (
              <div key={c.name} className="space-y-1.5 rounded-xl border border-border bg-bg/60 p-3">
                <div className="flex justify-between text-sm">
                  <span className="font-medium text-text-primary">{c.name}</span>
                  <span className="font-mono text-xs text-text-secondary">{c.progress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-elevated">
                  <div className="h-full rounded-full bg-accent-secondary" style={{ width: `${c.progress}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
