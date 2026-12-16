import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Brain, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

export function MemoryPage() {
  const { t } = useTranslation();
  const [memories, setMemories] = useState([
    { id: '1', content: 'Asosiy valyuta: UZS, vaqt mintaqasi: Asia/Tashkent', category: 'Sozlama' },
    { id: '2', content: 'Hafta dushanba kunidan boshlanadi', category: 'Shaxsiy' },
  ]);

  const remove = (id: string) => {
    setMemories(memories.filter((m) => m.id !== id));
    toast.success('Xotira o‘chirildi');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-text-primary">{t('nav.memory')}</h2>
        <p className="text-xs text-text-secondary">
          AI yordamchi eslab qolgan shaxsiy kontekst va sozlamalar
        </p>
      </div>
      <Card className="divide-y divide-border p-2">
        {memories.map((m) => (
          <div key={m.id} className="flex items-center justify-between gap-3 px-3 py-3">
            <div className="flex items-center gap-3">
              <Brain className="h-4 w-4 text-accent shrink-0" />
              <span className="text-sm text-text-primary">{m.content}</span>
            </div>
            <div className="flex items-center gap-2">
              <Badge>{m.category}</Badge>
              <button
                type="button"
                onClick={() => remove(m.id)}
                aria-label={t('common.delete')}
                className="rounded-lg p-1.5 text-text-muted hover:bg-danger/15 hover:text-danger transition-colors cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}
