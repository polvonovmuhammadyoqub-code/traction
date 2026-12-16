import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useUIStore, type LanguageCode } from '@/stores/uiStore';
import { useAuthStore } from '@/stores/authStore';

export function SettingsPage() {
  const { t, i18n } = useTranslation();
  const { theme, setTheme, language, setLanguage } = useUIStore();
  const { clearAuth, user } = useAuthStore();

  const changeLanguage = (lang: LanguageCode) => {
    setLanguage(lang);
    i18n.changeLanguage(lang);
    toast.success('Til yangilandi');
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="text-xl font-bold text-text-primary">{t('nav.settings')}</h2>
        <p className="text-xs text-text-secondary">Profil, ko‘rinish, til va xavfsizlik</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profil</CardTitle>
        </CardHeader>
        <div className="space-y-1 text-sm">
          <p className="font-medium text-text-primary">{user?.name || 'NEXORA User'}</p>
          <p className="text-xs text-text-muted">{user?.email || 'demo@nexora.os'}</p>
        </div>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Ko‘rinish (Theme)</CardTitle>
        </CardHeader>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant={theme === 'dark' ? 'primary' : 'secondary'}
            onClick={() => setTheme('dark')}
          >
            Dark
          </Button>
          <Button
            size="sm"
            variant={theme === 'light' ? 'primary' : 'secondary'}
            onClick={() => setTheme('light')}
          >
            Light
          </Button>
        </div>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Til (Language)</CardTitle>
        </CardHeader>
        <div className="flex gap-2">
          {(['uz', 'en', 'ru'] as const).map((lang) => (
            <Button
              key={lang}
              size="sm"
              variant={language === lang ? 'primary' : 'secondary'}
              onClick={() => changeLanguage(lang)}
            >
              {lang.toUpperCase()}
            </Button>
          ))}
        </div>
      </Card>

      <Card className="border-danger/30">
        <CardHeader>
          <CardTitle className="text-danger">Sessiya</CardTitle>
        </CardHeader>
        <Button variant="danger" size="sm" onClick={clearAuth}>
          {t('auth.logout')}
        </Button>
      </Card>
    </div>
  );
}
