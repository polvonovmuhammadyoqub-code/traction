import { useTranslation } from 'react-i18next';
import { Plug } from 'lucide-react';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

const INTEGRATIONS = [
  { name: 'Google Calendar', status: 'Backend kutilmoqda', available: false },
  { name: 'Telegram Bot', status: 'Backend kutilmoqda', available: false },
  { name: 'GitHub', status: 'Backend kutilmoqda', available: false },
];

export function IntegrationsPage() {
  const { t } = useTranslation();
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-text-primary">{t('nav.integrations')}</h2>
        <p className="text-xs text-text-secondary">Tashqi xizmatlar bilan ulanishlar</p>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {INTEGRATIONS.map((item) => (
          <Card key={item.name}>
            <CardHeader>
              <Plug className="h-4 w-4 text-text-muted" />
              <Badge variant="default">{item.status}</Badge>
            </CardHeader>
            <CardTitle>{item.name}</CardTitle>
          </Card>
        ))}
      </div>
    </div>
  );
}
