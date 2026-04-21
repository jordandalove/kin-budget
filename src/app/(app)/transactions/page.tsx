import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { parseRange, toRangeParams } from "@/lib/range";
import { getUserSettings } from "@/lib/user-settings";
import { createTransactionAction } from "@/server/actions/transactions";
import { getTransactionBuckets } from "@/server/queries/transaction-buckets";
import { TransactionForm } from "@/components/transaction-form";
import { TransactionList } from "@/components/transaction-list";
import { TransactionColumns } from "@/components/transaction-columns";
import { RangeSwitcher } from "@/components/range-switcher";

type View = "columns" | "all";

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; value?: string; view?: string }>;
}) {
  const userId = await requireUserId();
  const [sp, settings] = await Promise.all([searchParams, getUserSettings(userId)]);
  const range = parseRange(sp, settings.weekStartDay);
  const view: View = sp.view === "all" ? "all" : "columns";

  const [categories, buckets] = await Promise.all([
    prisma.category.findMany({
      where: { userId },
      orderBy: [{ isIncome: "asc" }, { name: "asc" }],
    }),
    getTransactionBuckets(userId, range),
  ]);

  const { range: rangeKind, value: rangeValue } = toRangeParams(range);
  const baseQuery = `range=${rangeKind}&value=${rangeValue}`;
  const columnsHref = `/transactions?${baseQuery}`;
  const allHref = `/transactions?${baseQuery}&view=all`;

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-medium tracking-tight text-foreground">
            Transactions
          </h1>
          <p className="mt-1 text-sm text-foreground/60">
            Add income and expenses. Click any row to edit.
          </p>
        </div>
        <RangeSwitcher weekStartDay={settings.weekStartDay} />
      </header>

      <section className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
        <h2 className="font-display mb-4 text-xl font-semibold text-foreground">
          Quick add
        </h2>
        <TransactionForm
          mode="create"
          categories={categories}
          action={createTransactionAction}
        />
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-full border border-foreground/10 bg-surface/80 p-1 backdrop-blur">
          <ViewTab
            href={columnsHref}
            label="Overview"
            active={view === "columns"}
          />
          <ViewTab
            href={allHref}
            label={`All (${buckets.all.length})`}
            active={view === "all"}
          />
        </div>
      </div>

      {view === "columns" ? (
        <TransactionColumns
          recurring={buckets.recurring}
          big={buckets.big}
          other={buckets.other}
        />
      ) : (
        <TransactionList transactions={buckets.all} />
      )}
    </div>
  );
}

function ViewTab({
  href,
  label,
  active,
}: {
  href: string;
  label: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
        active
          ? "bg-foreground text-background"
          : "text-foreground/60 hover:text-foreground"
      }`}
    >
      {label}
    </Link>
  );
}
