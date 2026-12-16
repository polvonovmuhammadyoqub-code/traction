import { useTranslation } from 'react-i18next';
import { Compass, Calendar } from 'lucide-react';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

const OPPORTUNITIES = [
  { id: '1', title: 'Global AI Hackathon 2027', type: 'Hackathon', deadline: '2027-01-15', status: 'Tayyorlanmoqda' },
  { id: '2', title: 'Startup Garage Accelerator', type: 'Accelerator', deadline: '2027-02-01', status: 'Ariza topshirildi' },
];

export function OpportunitiesPage() {
  const { t } = useTranslation();
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-text-primary">{t('nav.opportunities')}</h2>
        <p className="text-xs text-text-secondary">Tanlovlar, xakatonlar, grantlar va akseleratorlar</p>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {OPPORTUNITIES.map((op) => (
          <Card key={op.id}>
            <CardHeader>
              <Badge variant="info">{op.type}</Badge>
              <Compass className="h-4 w-4 text-accent" />
            </CardHeader>
            <CardTitle className="text-base">{op.title}</CardTitle>
            <div className="mt-4 flex items-center justify-between text-xs text-text-secondary">
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {op.deadline}
              </span>
              <Badge variant="accent">{op.status}</Badge>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
