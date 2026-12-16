import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Clock, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';

interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  category: string;
}

const INITIAL_EVENTS: CalendarEvent[] = [
  { id: '1', title: 'Backend jamoa bilan sinxronizatsiya', date: '2026-12-16', startTime: '14:00', endTime: '15:00', category: 'Ish' },
  { id: '2', title: 'Sport va dam olish', date: '2026-12-16', startTime: '18:30', endTime: '19:30', category: 'Shaxsiy' },
  { id: '3', title: 'Investorlar bilan uchrashuv', date: '2026-12-17', startTime: '11:00', endTime: '12:00', category: 'Startap' },
];

export function CalendarPage() {
  const { t } = useTranslation();
  const [events, setEvents] = useState<CalendarEvent[]>(INITIAL_EVENTS);
  const [view, setView] = useState<'day' | 'week' | 'agenda'>('agenda');
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('2026-12-16');
  const [startTime, setStartTime] = useState('15:00');
  const [endTime, setEndTime] = useState('16:00');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setEvents([
      ...events,
      {
        id: Date.now().toString(),
        title: title.trim(),
        date,
        startTime,
        endTime,
        category: 'Umumiy',
      },
    ]);
    setTitle('');
    setModalOpen(false);
    toast.success('Tadbir qo‘shildi');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-text-primary">{t('nav.calendar')}</h2>
          <p className="text-xs text-text-secondary">
            Asia/Tashkent (UTC+5) • Aqlli vaqt bloklari
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-xl border border-border bg-surface p-1">
            {(['day', 'week', 'agenda'] as const).map((v) => (
              <Button
                key={v}
                size="sm"
                variant={view === v ? 'primary' : 'ghost'}
                onClick={() => setView(v)}
              >
                {v === 'day' ? 'Kun' : v === 'week' ? 'Hafta' : 'Kun tartibi'}
              </Button>
            ))}
          </div>
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            <span>Tadbir</span>
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Rejalashtirilgan tadbirlar</CardTitle>
          <Badge variant="info">Asia/Tashkent</Badge>
        </CardHeader>
        <div className="space-y-3">
          {events.map((ev) => (
            <div
              key={ev.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-bg/60 p-3.5"
            >
              <div>
                <p className="text-sm font-medium text-text-primary">{ev.title}</p>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-text-muted">
                  <Clock className="h-3.5 w-3.5" />
                  <span>
                    {ev.date} • {ev.startTime} – {ev.endTime}
                  </span>
                </p>
              </div>
              <Badge variant="accent">{ev.category}</Badge>
            </div>
          ))}
        </div>
      </Card>

      <Card className="border-warning/30 bg-warning/5">
        <div className="flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 text-warning shrink-0" />
          <p className="text-xs text-text-secondary">
            16-dekabr soat 15:00 – 18:30 oralig‘ida 3.5 soatlik bo‘sh vaqt bloki mavjud.
          </p>
        </div>
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Yangi tadbir">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input
            required
            placeholder="Tadbir nomi"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <div className="grid grid-cols-2 gap-2">
            <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
          </div>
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
