import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Sparkles, Send, Check, X, Bot } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  action?: {
    name: string;
    module: string;
    details: string;
    status: 'pending' | 'confirmed' | 'cancelled';
  };
}

const SUGGESTIONS = [
  'Bugungi rejalarimni ko‘rsat.',
  'Transportga 25 ming so‘m sarfladim.',
  'Bu hafta maqsadlarim qanday ketmoqda?',
];

export function AssistantPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const initialQ = searchParams.get('q') || '';
  const [input, setInput] = useState(initialQ);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Salom! Men **NEXORA** — mahalliy qoidalarga asoslangan aqlli yordamchingizman. Buyruq yozing yoki quyidagi takliflardan birini tanlang.',
    },
  ]);

  const sendMessage = (text: string) => {
    if (!text.trim()) return;
    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: text.trim() };

    const isExpense = text.toLowerCase().includes('sarfladim') || text.toLowerCase().includes('expense');
    const assistantMsg: Message = {
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      content: isExpense
        ? 'Xarajat yozuvi tayyorlandi. Tasdiqlashdan oldin ma’lumotlarni tekshiring:'
        : `So‘rovingiz qabul qilindi: **"${text.trim()}"**.`,
      action: isExpense
        ? {
            name: 'Xarajat qo‘shish',
            module: 'Moliya',
            details: '25 000 UZS • Transport',
            status: 'pending',
          }
        : undefined,
    };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setInput('');
  };

  const handleAction = (msgId: string, status: 'confirmed' | 'cancelled') => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId && m.action ? { ...m, action: { ...m.action, status } } : m
      )
    );
    toast.success(status === 'confirmed' ? 'Amal tasdiqlandi' : 'Amal bekor qilindi');
  };

  return (
    <div className="flex h-[calc(100vh-8.5rem)] flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-text-primary">{t('nav.assistant')}</h2>
          <p className="text-xs text-text-secondary">
            Mahalliy buyruqlar parseri • Tasdiqlashga asoslangan amallar
          </p>
        </div>
        <Badge variant="info">Local Rule Engine</Badge>
      </div>

      <Card className="flex-1 overflow-y-auto space-y-4 p-4">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {m.role === 'assistant' && (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
                <Bot className="h-4 w-4" />
              </div>
            )}
            <div
              className={`max-w-xl rounded-2xl px-4 py-3 text-sm ${
                m.role === 'user'
                  ? 'bg-accent text-white'
                  : 'border border-border bg-bg text-text-primary'
              }`}
            >
              <div className="prose prose-sm prose-invert max-w-none">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
              </div>
              {m.action && (
                <div className="mt-3 rounded-xl border border-border bg-surface p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-text-primary">
                      {m.action.name}
                    </span>
                    <Badge variant="accent">{m.action.module}</Badge>
                  </div>
                  <p className="font-mono text-xs text-text-secondary">{m.action.details}</p>
                  {m.action.status === 'pending' ? (
                    <div className="flex gap-2 pt-1">
                      <Button size="sm" onClick={() => handleAction(m.id, 'confirmed')}>
                        <Check className="h-3.5 w-3.5" />
                        <span>{t('common.confirm')}</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleAction(m.id, 'cancelled')}
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>{t('common.cancel')}</span>
                      </Button>
                    </div>
                  ) : (
                    <Badge variant={m.action.status === 'confirmed' ? 'success' : 'danger'}>
                      {m.action.status === 'confirmed' ? 'Tasdiqlandi' : 'Bekor qilindi'}
                    </Badge>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
      </Card>

      <div className="flex flex-wrap gap-2">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => sendMessage(s)}
            className="rounded-full border border-border bg-surface px-3 py-1 text-xs text-text-secondary hover:border-accent hover:text-text-primary transition-colors cursor-pointer"
          >
            {s}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="flex items-center gap-2 rounded-2xl border border-border bg-surface p-2 pl-4"
      >
        <Sparkles className="h-4 w-4 text-accent shrink-0" />
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t('dashboard.commandPlaceholder')}
          className="w-full bg-transparent text-sm text-text-primary placeholder:text-text-muted focus:outline-none"
        />
        <Button type="submit" size="sm" disabled={!input.trim()}>
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}
