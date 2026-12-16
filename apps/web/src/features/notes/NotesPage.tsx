import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FileText, Plus, Check } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

interface Note {
  id: string;
  title: string;
  content: string;
  updatedAt: string;
}

export function NotesPage() {
  const { t } = useTranslation();
  const [notes, setNotes] = useState<Note[]>([
    {
      id: '1',
      title: 'NEXORA OS Arxitektura qaydlari',
      content: 'Modulli tuzilma, Dark/Light tema, UZS/USD aniq hisob-kitob.',
      updatedAt: '2026-12-16',
    },
  ]);
  const [selectedId, setSelectedId] = useState('1');
  const active = notes.find((n) => n.id === selectedId) || notes[0];

  const addNote = () => {
    const id = Date.now().toString();
    const created: Note = {
      id,
      title: 'Yangi qayd',
      content: '',
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    setNotes([created, ...notes]);
    setSelectedId(id);
  };

  const updateActive = (patch: Partial<Note>) => {
    if (!active) return;
    setNotes(notes.map((n) => (n.id === active.id ? { ...n, ...patch } : n)));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-text-primary">{t('nav.notes')}</h2>
          <p className="text-xs text-text-secondary">Markdown qaydlar va tezkor fikrlar</p>
        </div>
        <Button size="sm" onClick={addNote}>
          <Plus className="h-4 w-4" />
          <span>Yangi qayd</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-2 space-y-1">
          {notes.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => setSelectedId(n.id)}
              className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                n.id === active?.id
                  ? 'bg-accent/15 text-accent font-medium'
                  : 'text-text-secondary hover:bg-elevated'
              }`}
            >
              <FileText className="h-4 w-4 shrink-0" />
              <span className="truncate">{n.title || 'Nomsiz qayd'}</span>
            </button>
          ))}
        </Card>

        <Card className="lg:col-span-2 space-y-4">
          {active && (
            <>
              <div className="flex items-center justify-between gap-2">
                <Input
                  value={active.title}
                  onChange={(e) => updateActive({ title: e.target.value })}
                  className="font-semibold"
                />
                <span className="flex items-center gap-1 text-xs text-success shrink-0">
                  <Check className="h-3.5 w-3.5" />
                  Saqlandi
                </span>
              </div>
              <textarea
                rows={10}
                value={active.content}
                onChange={(e) => updateActive({ content: e.target.value })}
                placeholder="Qaydlaringizni shu yerga yozing..."
                className="w-full rounded-xl border border-border bg-bg p-3.5 text-sm text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              />
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
