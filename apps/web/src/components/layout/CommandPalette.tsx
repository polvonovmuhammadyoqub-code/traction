import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Search,
  LayoutDashboard,
  Sparkles,
  CheckSquare,
  Calendar,
  Target,
  Wallet,
  Rocket,
  Settings,
  ArrowRight,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { useUIStore } from '@/stores/uiStore';

const COMMANDS = [
  { to: '/', labelKey: 'nav.overview', icon: LayoutDashboard },
  { to: '/assistant', labelKey: 'nav.assistant', icon: Sparkles },
  { to: '/tasks', labelKey: 'nav.tasks', icon: CheckSquare },
  { to: '/calendar', labelKey: 'nav.calendar', icon: Calendar },
  { to: '/traction', labelKey: 'nav.traction', icon: Target },
  { to: '/finance', labelKey: 'nav.finance', icon: Wallet },
  { to: '/startups', labelKey: 'nav.startups', icon: Rocket },
  { to: '/settings', labelKey: 'nav.settings', icon: Settings },
];

export function CommandPalette() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { commandPaletteOpen, setCommandPaletteOpen } = useUIStore();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COMMANDS;
    return COMMANDS.filter((c) => t(c.labelKey).toLowerCase().includes(q));
  }, [query, t]);

  return (
    <Modal
      open={commandPaletteOpen}
      onClose={() => setCommandPaletteOpen(false)}
      className="p-0 overflow-hidden max-w-xl"
    >
      <div className="flex items-center gap-3 border-b border-border px-4 py-3">
        <Search className="h-4 w-4 text-text-muted shrink-0" />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('topbar.searchPlaceholder')}
          className="w-full bg-transparent text-sm text-text-primary placeholder:text-text-muted focus:outline-none"
        />
      </div>
      <div className="max-h-80 overflow-y-auto p-2 space-y-1">
        {filtered.length === 0 ? (
          <p className="py-8 text-center text-xs text-text-muted">{t('common.empty')}</p>
        ) : (
          filtered.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.to}
                type="button"
                onClick={() => {
                  navigate(item.to);
                  setCommandPaletteOpen(false);
                  setQuery('');
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm text-text-primary hover:bg-elevated transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 text-accent" />
                  <span>{t(item.labelKey)}</span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-text-muted" />
              </button>
            );
          })
        )}
      </div>
    </Modal>
  );
}
