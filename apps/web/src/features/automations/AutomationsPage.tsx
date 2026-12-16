import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Zap } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

export function AutomationsPage() {
  const { t } = useTranslation();
  const [jobs, setJobs] = useState([
    { id: '1', title: 'Ertalabki kunlik xulosa', schedule: 'Har kuni 08:00', enabled: true },
    { id: '2', title: 'Haftalik Traction hisoboti', schedule: 'Yakshanba 20:00', enabled: true },
  ]);

  const toggle = (id: string) => {
    setJobs(jobs.map((j) => (j.id === id ? { ...j, enabled: !j.enabled } : j)));
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-text-primary">{t('nav.automations')}</h2>
        <p className="text-xs text-text-secondary">Avtomatik eslatmalar va rejalashtirilgan ishlar</p>
      </div>
      <Card className="divide-y divide-border p-2">
        {jobs.map((j) => (
          <div key={j.id} className="flex items-center justify-between px-3 py-3">
            <div className="flex items-center gap-3">
              <Zap className="h-4 w-4 text-accent" />
              <div>
                <p className="text-sm font-medium text-text-primary">{j.title}</p>
                <p className="text-xs text-text-muted">{j.schedule}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => toggle(j.id)}
              className="cursor-pointer"
            >
              <Badge variant={j.enabled ? 'success' : 'default'}>
                {j.enabled ? 'Faol' : 'O‘chirilgan'}
              </Badge>
            </button>
          </div>
        ))}
      </Card>
    </div>
  );
}
