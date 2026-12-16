import { useTranslation } from 'react-i18next';
import { Users, Mail } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

const CONTACTS = [
  { id: '1', name: 'Sardor Alimov', company: 'TechVentures UZ', stage: 'Muzokara', email: 'sardor@example.com' },
  { id: '2', name: 'Dilnoza Karimova', company: 'Digital Lab', stage: 'Taklif', email: 'dilnoza@example.com' },
];

export function CrmPage() {
  const { t } = useTranslation();
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-text-primary">{t('nav.crm')}</h2>
        <p className="text-xs text-text-secondary">Mijozlar, hamkorlar va bitimlar</p>
      </div>
      <Card className="divide-y divide-border p-2">
        {CONTACTS.map((c) => (
          <div key={c.id} className="flex items-center justify-between gap-3 px-3 py-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-elevated text-text-secondary">
                <Users className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-medium text-text-primary">{c.name}</p>
                <p className="text-xs text-text-muted">{c.company}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="hidden sm:flex items-center gap-1 text-xs text-text-muted">
                <Mail className="h-3.5 w-3.5" />
                {c.email}
              </span>
              <Badge variant="info">{c.stage}</Badge>
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}
