import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Plus,
  Search,
  ArrowUpRight,
  ArrowDownLeft,
  Trash2,
  Eye,
  EyeOff,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { formatMoney } from '@/lib/utils';
import { useUIStore } from '@/stores/uiStore';

interface Transaction {
  id: string;
  title: string;
  amount: string;
  currency: 'UZS' | 'USD';
  type: 'income' | 'expense';
  category: string;
  date: string;
}

const INITIAL_TXS: Transaction[] = [
  { id: '1', title: 'Freelance loyiha to‘lovi', amount: '4500000', currency: 'UZS', type: 'income', category: 'Daromad', date: '2026-12-16' },
  { id: '2', title: 'Transport va metro', amount: '25000', currency: 'UZS', type: 'expense', category: 'Transport', date: '2026-12-16' },
  { id: '3', title: 'Cloud server obunasi', amount: '20.00', currency: 'USD', type: 'expense', category: 'Texnika', date: '2026-12-15' },
  { id: '4', title: 'Oylik maosh', amount: '5000000', currency: 'UZS', type: 'income', category: 'Maosh', date: '2026-12-10' },
];

export function FinancePage() {
  const { t } = useTranslation();
  const { hideBalances, toggleHideBalances } = useUIStore();
  const [transactions, setTransactions] = useState<Transaction[]>(INITIAL_TXS);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<'UZS' | 'USD'>('UZS');
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [category, setCategory] = useState('Umumiy');

  const filtered = transactions.filter((tx) => {
    const matchesSearch = tx.title.toLowerCase().includes(search.toLowerCase());
    const matchesType = filterType === 'all' || tx.type === filterType;
    return matchesSearch && matchesType;
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !amount.trim()) return;
    const newTx: Transaction = {
      id: Date.now().toString(),
      title: title.trim(),
      amount: amount.trim(),
      currency,
      type,
      category,
      date: new Date().toISOString().slice(0, 10),
    };
    setTransactions([newTx, ...transactions]);
    setTitle('');
    setAmount('');
    setModalOpen(false);
    toast.success('Tranzaksiya qo‘shildi');
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    setTransactions(transactions.filter((tx) => tx.id !== deleteTarget.id));
    setDeleteTarget(null);
    toast.success('Tranzaksiya o‘chirildi');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-text-primary">{t('nav.finance')}</h2>
          <p className="text-xs text-text-secondary">
            Shaxsiy hisoblar, daromad va xarajatlar nazorati
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={toggleHideBalances}>
            {hideBalances ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            <span>Yangi tranzaksiya</span>
          </Button>
        </div>
      </div>

      {/* Accounts */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { name: 'Asosiy karta (Uzcard)', balance: '12450000', currency: 'UZS' },
          { name: 'Naqd pul', balance: '6000000', currency: 'UZS' },
          { name: 'Valyuta hisobi (Visa)', balance: '420.00', currency: 'USD' },
        ].map((acc) => (
          <Card key={acc.name}>
            <div className="flex items-center justify-between">
              <span className="text-xs text-text-secondary">{acc.name}</span>
              <Wallet className="h-4 w-4 text-accent" />
            </div>
            <p className="mt-2 font-mono text-lg font-bold text-text-primary">
              {formatMoney(acc.balance, acc.currency, hideBalances)}
            </p>
          </Card>
        ))}
      </div>

      {/* Transactions */}
      <Card>
        <CardHeader className="flex-wrap">
          <CardTitle>Tranzaksiyalar</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-text-muted" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('common.search')}
                className="h-8 pl-8 text-xs w-48"
              />
            </div>
            {(['all', 'income', 'expense'] as const).map((f) => (
              <Button
                key={f}
                size="sm"
                variant={filterType === f ? 'primary' : 'ghost'}
                onClick={() => setFilterType(f)}
              >
                {f === 'all' ? 'Barchasi' : f === 'income' ? 'Daromad' : 'Xarajat'}
              </Button>
            ))}
          </div>
        </CardHeader>

        <div className="divide-y divide-border">
          {filtered.map((tx) => (
            <div
              key={tx.id}
              className="flex items-center justify-between gap-3 py-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    tx.type === 'income'
                      ? 'bg-success/15 text-success'
                      : 'bg-danger/15 text-danger'
                  }`}
                >
                  {tx.type === 'income' ? (
                    <ArrowDownLeft className="h-4 w-4" />
                  ) : (
                    <ArrowUpRight className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-text-primary">
                    {tx.title}
                  </p>
                  <p className="text-xs text-text-muted">
                    {tx.category} • {tx.date}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Badge variant={tx.type === 'income' ? 'success' : 'danger'}>
                  {tx.type === 'income' ? '+' : '-'}
                  {formatMoney(tx.amount, tx.currency, hideBalances)}
                </Badge>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(tx)}
                  aria-label={t('common.delete')}
                  className="rounded-lg p-1.5 text-text-muted hover:bg-danger/15 hover:text-danger transition-colors cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Yangi tranzaksiya"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="flex gap-2">
            <Button
              type="button"
              variant={type === 'expense' ? 'danger' : 'secondary'}
              className="flex-1"
              onClick={() => setType('expense')}
            >
              Xarajat
            </Button>
            <Button
              type="button"
              variant={type === 'income' ? 'primary' : 'secondary'}
              className="flex-1"
              onClick={() => setType('income')}
            >
              Daromad
            </Button>
          </div>
          <Input
            required
            placeholder="Tavsif (masalan: Transport)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <div className="flex gap-2">
            <Input
              required
              type="number"
              step="any"
              placeholder="Summa"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as 'UZS' | 'USD')}
              className="rounded-xl border border-border bg-bg px-3 text-sm text-text-primary"
            >
              <option value="UZS">UZS</option>
              <option value="USD">USD</option>
            </select>
          </div>
          <Input
            placeholder="Kategoriya"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit">{t('common.save')}</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Tranzaksiyani o‘chirish"
        description={`"${deleteTarget?.title}" yozuvini o‘chirishni tasdiqlaysizmi?`}
      >
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setDeleteTarget(null)}>
            {t('common.cancel')}
          </Button>
          <Button variant="danger" onClick={confirmDelete}>
            {t('common.delete')}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
