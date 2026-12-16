import { useTranslation } from 'react-i18next';
import { FolderLock, File } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';

export function DocumentsPage() {
  const { t } = useTranslation();
  const docs = [
    { id: '1', name: 'Pasport_nusxasi.pdf', category: 'Shaxsiy', size: '1.2 MB' },
    { id: '2', name: 'Startap_shartnoma.pdf', category: 'Yuridik', size: '840 KB' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-text-primary">{t('nav.documents')}</h2>
        <p className="text-xs text-text-secondary">
          Shaxsiy hujjatlar ombori (himoyalangan)
        </p>
      </div>
      {docs.length === 0 ? (
        <EmptyState icon={FolderLock} title="Hujjatlar yo‘q" />
      ) : (
        <Card className="divide-y divide-border p-2">
          {docs.map((d) => (
            <div key={d.id} className="flex items-center justify-between px-3 py-3">
              <div className="flex items-center gap-3">
                <File className="h-4 w-4 text-accent" />
                <div>
                  <p className="text-sm font-medium text-text-primary">{d.name}</p>
                  <p className="text-xs text-text-muted">{d.size}</p>
                </div>
              </div>
              <Badge>{d.category}</Badge>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
