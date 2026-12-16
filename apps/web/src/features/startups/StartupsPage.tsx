import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Rocket, ExternalLink } from 'lucide-react';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

const STARTUPS = [
  { id: '1', name: 'NEXORA OS', stage: 'MVP', progress: 82, stack: ['React', 'TypeScript', 'Node.js', 'Prisma'] },
  { id: '2', name: 'FinTrack UZ', stage: 'Beta', progress: 64, stack: ['Vite', 'Tailwind', 'PostgreSQL'] },
];

export function StartupsPage() {
  const { t } = useTranslation();
  const [projects] = useState(STARTUPS);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-text-primary">{t('nav.startups')}</h2>
        <p className="text-xs text-text-secondary">
          Startap loyihalar, bosqichlar, texnik stek va yo‘l xaritalari
        </p>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {projects.map((p) => (
          <Card key={p.id}>
            <CardHeader>
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/15 text-accent">
                  <Rocket className="h-4 w-4" />
                </div>
                <div>
                  <CardTitle className="text-base">{p.name}</CardTitle>
                  <Badge variant="accent" className="mt-1">{p.stage}</Badge>
                </div>
              </div>
              <ExternalLink className="h-4 w-4 text-text-muted" />
            </CardHeader>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {p.stack.map((tech) => (
                <Badge key={tech}>{tech}</Badge>
              ))}
            </div>
            <div className="mt-4 space-y-1.5">
              <div className="flex justify-between text-xs text-text-secondary">
                <span>Tayyorlik</span>
                <span className="font-mono">{p.progress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-elevated">
                <div className="h-full rounded-full bg-accent" style={{ width: `${p.progress}%` }} />
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
