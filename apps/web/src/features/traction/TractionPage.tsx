import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Target } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';

interface Goal {
  id: string;
  title: string;
  period: 'annual' | 'quarterly' | 'monthly' | 'weekly';
  progress: number;
  target: string;
}

const INITIAL_GOALS: Goal[] = [
  { id: '1', title: 'NEXORA OS 1.0 ishga tushirish', period: 'quarterly', progress: 82, target: '100%' },
  { id: '2', title: '10,000,000 UZS moliyaviy zaxira', period: 'annual', progress: 65, target: '10M UZS' },
  { id: '3', title: 'Haftasiga 4 marta sport', period: 'weekly', progress: 75, target: '4/4' },
];

export function TractionPage() {
  const { t } = useTranslation();
  const [goals, setGoals] = useState<Goal[]>(INITIAL_GOALS);
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [period, setPeriod] = useState<Goal['period']>('monthly');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setGoals([
      {
        id: Date.now().toString(),
        title: title.trim(),
        period,
        progress: 0,
        target: '100%',
      },
      ...goals,
    ]);
    setTitle('');
    setModalOpen(false);
    toast.success('Maqsad yaratildi');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-text-primary">{t('nav.traction')}</h2>
          <p className="text-xs text-text-secondary">
            Yillik, choraklik, oylik va haftalik maqsadlar tizimi
          </p>
        </div>
        <Button size="sm" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          <span>Yangi maqsad</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {goals.map((goal) => (
          <Card key={goal.id}>
            <CardHeader>
              <Badge variant="accent">{goal.period}</Badge>
              <Target className="h-4 w-4 text-accent" />
            </CardHeader>
            <CardTitle className="text-base">{goal.title}</CardTitle>
            <div className="mt-4 space-y-2">
              <div className="flex justify-between text-xs text-text-secondary">
                <span>Jarayon</span>
                <span className="font-mono font-semibold text-text-primary">
                  {goal.progress}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-elevated">
                <div
                  className="h-full rounded-full bg-accent transition-all"
                  style={{ width: `${goal.progress}%` }}
                />
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Yangi maqsad">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input
            required
            placeholder="Maqsad nomi"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as Goal['period'])}
            className="h-10 w-full rounded-xl border border-border bg-bg px-3 text-sm text-text-primary"
          >
            <option value="weekly">Haftalik</option>
            <option value="monthly">Oylik</option>
            <option value="quarterly">Choraklik</option>
            <option value="annual">Yillik</option>
          </select>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit">{t('common.save')}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
