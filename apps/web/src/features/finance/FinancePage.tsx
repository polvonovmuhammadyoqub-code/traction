import { Pencil } from "lucide-react";
import { Records, Tabs } from "../records/Records";
import { Editor } from "../records/Editor";
import type { Collection } from "../records/definitions";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Plus,
  Search,
  ArrowUpRight,
  ArrowDownLeft,
  Trash2,
  Eye,
  EyeOff,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { formatMoney } from "@/lib/utils";
import { useUIStore } from "@/stores/uiStore";

interface Transaction {
  id: string;
  title: string;
  amount: string;
  currency: "UZS" | "USD";
  type: "income" | "expense";
  category: string;
  date: string;
}

import { recordsApi, reportsApi } from "@/services/api";
import { useCollection, useLive, useWrite } from "@/hooks/useLive";
import { useAuthStore } from "@/stores/authStore";

export function FinancePage() {
  const { t } = useTranslation();
  const { hideBalances, toggleHideBalances } = useUIStore();
  const { user, isDemoMode } = useAuthStore();
  const ledger = useCollection("transactions"),
    accounts = useCollection("accounts"),
    categories = useCollection("categories");
  const report = useLive("report", () => reportsApi.get({ period: "day" }));
  const write = useWrite();
  const [accountId, setAccount] = useState("");
  const [accountOpen, setAccountOpen] = useState(false);
  const transactions = (ledger.data ?? []).map(({ id, data }) => ({
    ...data,
    id,
    category: [
      accounts.data?.find((a) => a.id === data.accountId)?.data.title,
      categories.data?.find((c) => c.id === data.categoryId)?.data.title,
    ]
      .filter(Boolean)
      .join(" • "),
  }));
  const [editing, edit] = useState<string>();
  const [section, select] = useState<Collection>("transactions");
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<"all" | "income" | "expense">(
    "all",
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);

  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<"UZS" | "USD">("UZS");
  const [type, setType] = useState<"income" | "expense">("expense");
  const [category, setCategory] = useState("");

  const filtered = transactions.filter((tx) => {
    const matchesSearch = tx.title.toLowerCase().includes(search.toLowerCase());
    const matchesType = filterType === "all" || tx.type === filterType;
    return matchesSearch && matchesType;
  });

  if (isDemoMode) return <p>Moliyani boshqarish uchun hisobingizga kiring.</p>;
  const queries = [ledger, accounts, categories, report];
  if (queries.some((q) => q.isError))
    return (
      <Button onClick={() => queries.forEach((q) => q.refetch())}>
        Yuklanmadi. Qayta urinish
      </Button>
    );
  if (!accounts.data || !categories.data || !ledger.data || !report.data)
    return <p>Yuklanmoqda…</p>;
  const selected = ledger.data.find((row) => row.id === editing);
  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const account = accounts.data?.find((a) => a.id === accountId);
    if (!account || !title.trim() || write.isPending) return;
    const date = new Intl.DateTimeFormat("sv-SE", {
      timeZone: user?.timezone,
    }).format(new Date());
    write.mutate(
      () =>
        recordsApi.create("transactions", {
          title: title.trim(),
          accountId,
          currency: account.data.currency,
          amount,
          type,
          date,
          categoryId: category || undefined,
        }),
      {
        onSuccess: () => {
          setTitle("");
          setAmount("");
          setModalOpen(false);
          toast.success("Saqlandi");
        },
      },
    );
  };
  const confirmDelete = () => {
    if (deleteTarget && !write.isPending)
      write.mutate(() => recordsApi.remove("transactions", deleteTarget.id), {
        onSuccess: () => setDeleteTarget(null),
      });
  };
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-text-primary">
            {t("nav.finance")}
          </h2>
          <p className="text-xs text-text-secondary">
            Shaxsiy hisoblar, daromad va xarajatlar nazorati
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            aria-label="Balansni yashirish"
            variant="secondary"
            size="sm"
            onClick={toggleHideBalances}
          >
            {hideBalances ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setAccountOpen(true)}
          >
            Hisob ochish
          </Button>
          <Button
            size="sm"
            disabled={!accounts.data.length}
            onClick={() => {
              setAccount(accounts.data![0].id);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            <span>Yangi tranzaksiya</span>
          </Button>
        </div>
      </div>

      <Tabs
        kinds={[
          "transactions",
          "categories",
          "budgets",
          "savings",
          "expenses",
          "subscriptions",
        ]}
        active={section}
        select={select}
      />
      {section !== "transactions" && <Records key={section} kind={section} />}
      {selected && (
        <Editor
          row={selected}
          kind="transactions"
          close={() => edit(undefined)}
        />
      )}
      {/* Accounts */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Modal
          open={accountOpen}
          onClose={() => setAccountOpen(false)}
          title="Hisob ochish"
        >
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              const title = String(form.get("name")).trim();
              if (!title || write.isPending) return;
              write.mutate(
                () =>
                  recordsApi.create("accounts", {
                    title,
                    currency,
                    type: form.get("type") as "wallet" | "bank" | "cash",
                  }),
                { onSuccess: () => setAccountOpen(false) },
              );
            }}
          >
            <Input
              name="name"
              required
              maxLength={160}
              placeholder="Hisob nomi"
            />
            <div className="flex gap-3">
              <select
                aria-label="Hisob turi"
                name="type"
                className="bg-bg p-2 rounded-lg"
              >
                <option value="cash">Naqd</option>
                <option value="bank">Bank</option>
                <option value="wallet">Hamyon</option>
              </select>
              <select
                aria-label="Valyuta"
                className="bg-bg p-2 rounded-lg"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as "UZS" | "USD")}
              >
                <option>UZS</option>
                <option>USD</option>
              </select>
            </div>
            <Button type="submit" disabled={write.isPending}>
              {t("common.save")}
            </Button>
          </form>
        </Modal>
        {!accounts.data.length && <p>Avval hisob oching.</p>}
        {accounts.data.map((acc) => (
          <Card key={acc.id}>
            <div className="flex items-center justify-between">
              <span className="text-xs text-text-secondary">
                {acc.data.title}
              </span>
              <Wallet className="h-4 w-4 text-accent" />
            </div>
            <p className="mt-2 font-mono text-lg font-bold text-text-primary">
              {formatMoney(
                report.data!.balances.find((b) => b.accountId === acc.id)
                  ?.balance ?? "0",
                acc.data.currency,
                hideBalances,
              )}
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
                placeholder={t("common.search")}
                className="h-8 pl-8 text-xs w-48"
              />
            </div>
            {(["all", "income", "expense"] as const).map((f) => (
              <Button
                key={f}
                size="sm"
                variant={filterType === f ? "primary" : "ghost"}
                onClick={() => setFilterType(f)}
              >
                {f === "all"
                  ? "Barchasi"
                  : f === "income"
                    ? "Daromad"
                    : "Xarajat"}
              </Button>
            ))}
          </div>
        </CardHeader>

        <div className="divide-y divide-border">
          {!filtered.length && (
            <p className="py-4">Tranzaksiyalar topilmadi.</p>
          )}
          {filtered.map((tx) => (
            <div
              key={tx.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    tx.type === "income"
                      ? "bg-success/15 text-success"
                      : "bg-danger/15 text-danger"
                  }`}
                >
                  {tx.type === "income" ? (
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
                <Badge variant={tx.type === "income" ? "success" : "danger"}>
                  {tx.type === "income" ? "+" : "-"}
                  {formatMoney(tx.amount, tx.currency, hideBalances)}
                </Badge>
                <button
                  type="button"
                  aria-label={t("common.edit")}
                  onClick={() => edit(tx.id)}
                >
                  <Pencil size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(tx)}
                  aria-label={t("common.delete")}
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
              variant={type === "expense" ? "danger" : "secondary"}
              className="flex-1"
              onClick={() => setType("expense")}
            >
              Xarajat
            </Button>
            <Button
              type="button"
              variant={type === "income" ? "primary" : "secondary"}
              className="flex-1"
              onClick={() => setType("income")}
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
              step="0.01"
              min="0.01"
              placeholder="Summa"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <select
              aria-label="Hisob"
              className="max-w-[50%] bg-bg rounded-xl px-2"
              value={accountId}
              onChange={(e) => setAccount(e.target.value)}
            >
              {accounts.data.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.data.title} • {a.data.currency}
                </option>
              ))}
            </select>
          </div>
          <select
            aria-label="Kategoriya"
            className="w-full bg-bg rounded-xl p-2"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">Kategoriyasiz</option>
            {categories.data.map((c) => (
              <option key={c.id} value={c.id}>
                {c.data.title}
              </option>
            ))}
          </select>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setModalOpen(false)}
            >
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={write.isPending}>
              {t("common.save")}
            </Button>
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
            {t("common.cancel")}
          </Button>
          <Button
            disabled={write.isPending}
            variant="danger"
            onClick={confirmDelete}
          >
            {t("common.delete")}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
