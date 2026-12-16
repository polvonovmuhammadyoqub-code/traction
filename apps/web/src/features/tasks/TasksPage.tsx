import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Check, Trash2, List, Columns3 } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';

interface Task {
  id: string;
  title: string;
  priority: 'high' | 'medium' | 'low';
  status: 'todo' | 'in_progress' | 'done';
  deadline?: string;
}

const INITIAL_TASKS: Task[] = [
  { id: '1', title: 'NEXORA OS Frontend arxitekturasini yakunlash', priority: 'high', status: 'in_progress', deadline: '2026-12-16' },
  { id: '2', title: 'Backend OpenAPI bilan sinxronizatsiya', priority: 'high', status: 'todo', deadline: '2026-12-17' },
  { id: '3', title: 'Haftalik Traction ko‘rib chiqish', priority: 'medium', status: 'done', deadline: '2026-12-15' },
];

export function TasksPage() {
  const { t } = useTranslation();
  const [tasks, setTasks] = useState<Task[]>(INITIAL_TASKS);
  const [view, setView] = useState<'list' | 'kanban'>('list');
  const [newTitle, setNewTitle] = useState('');

  const addTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setTasks([
      {
        id: Date.now().toString(),
        title: newTitle.trim(),
        priority: 'medium',
        status: 'todo',
        deadline: new Date().toISOString().slice(0, 10),
      },
      ...tasks,
    ]);
    setNewTitle('');
    toast.success('Vazifa qo‘shildi');
  };

  const toggleDone = (id: string) => {
    setTasks(
      tasks.map((task) =>
        task.id === id
          ? { ...task, status: task.status === 'done' ? 'todo' : 'done' }
          : task
      )
    );
  };

  const removeTask = (id: string) => {
    setTasks(tasks.filter((task) => task.id !== id));
    toast.success('Vazifa o‘chirildi');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-text-primary">{t('nav.tasks')}</h2>
          <p className="text-xs text-text-secondary">
            Kunlik vazifalar, ustuvorlik va Kanban boshqaruvi
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-xl border border-border bg-surface p-1">
          <Button
            size="sm"
            variant={view === 'list' ? 'primary' : 'ghost'}
            onClick={() => setView('list')}
          >
            <List className="h-3.5 w-3.5" />
            <span>Ro‘yxat</span>
          </Button>
          <Button
            size="sm"
            variant={view === 'kanban' ? 'primary' : 'ghost'}
            onClick={() => setView('kanban')}
          >
            <Columns3 className="h-3.5 w-3.5" />
            <span>Kanban</span>
          </Button>
        </div>
      </div>

      <form onSubmit={addTask} className="flex gap-2">
        <Input
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Tezkor vazifa qo‘shish..."
        />
        <Button type="submit">
          <Plus className="h-4 w-4" />
          <span>{t('common.create')}</span>
        </Button>
      </form>

      {view === 'list' ? (
        <Card className="divide-y divide-border p-2">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="flex items-center justify-between gap-3 px-3 py-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => toggleDone(task.id)}
                  aria-label="Toggle task"
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer ${
                    task.status === 'done'
                      ? 'border-success bg-success text-white'
                      : 'border-border hover:border-accent'
                  }`}
                >
                  {task.status === 'done' && <Check className="h-3.5 w-3.5" />}
                </button>
                <span
                  className={`truncate text-sm ${
                    task.status === 'done'
                      ? 'line-through text-text-muted'
                      : 'text-text-primary'
                  }`}
                >
                  {task.title}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Badge
                  variant={
                    task.priority === 'high'
                      ? 'danger'
                      : task.priority === 'medium'
                        ? 'warning'
                        : 'default'
                  }
                >
                  {task.priority}
                </Badge>
                <button
                  type="button"
                  onClick={() => removeTask(task.id)}
                  aria-label={t('common.delete')}
                  className="rounded-lg p-1.5 text-text-muted hover:bg-danger/15 hover:text-danger transition-colors cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {(['todo', 'in_progress', 'done'] as const).map((col) => (
            <Card key={col} className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
                  {col === 'todo' ? 'Rejada' : col === 'in_progress' ? 'Jarayonda' : 'Bajarildi'}
                </span>
                <Badge>{tasks.filter((x) => x.status === col).length}</Badge>
              </div>
              <div className="space-y-2">
                {tasks
                  .filter((x) => x.status === col)
                  .map((task) => (
                    <div
                      key={task.id}
                      onClick={() => toggleDone(task.id)}
                      className="rounded-xl border border-border bg-bg p-3 text-sm text-text-primary hover:border-accent/50 transition-colors cursor-pointer"
                    >
                      {task.title}
                    </div>
                  ))}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
