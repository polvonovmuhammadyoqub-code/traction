import { useTranslation } from 'react-i18next';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';

const DATA = [
  { name: 'Dush', completed: 6 },
  { name: 'Sesh', completed: 8 },
  { name: 'Chor', completed: 5 },
  { name: 'Pay', completed: 9 },
  { name: 'Jum', completed: 7 },
];

export function AnalyticsPage() {
  const { t } = useTranslation();
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-text-primary">{t('nav.analytics')}</h2>
        <p className="text-xs text-text-secondary">
          Haftalik unumdorlik, moliya va maqsadlar statistikasi
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Haftalik bajarilgan vazifalar</CardTitle>
        </CardHeader>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={DATA}>
              <XAxis dataKey="name" stroke="#8491A6" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="#8491A6" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--nexora-surface)',
                  borderColor: 'var(--nexora-border)',
                  borderRadius: '12px',
                }}
              />
              <Bar dataKey="completed" fill="#7C6CFF" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
