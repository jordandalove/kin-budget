import Link from "next/link";
import { deleteTransactionAction } from "@/server/actions/transactions";
import { formatCurrency, formatDay } from "@/lib/money";
import { CategoryIcon } from "@/components/category-icon";
import { BrandLogo } from "@/components/brand-logo";
import { detectBrand } from "@/lib/brand-detect";
import type { Prisma } from "@prisma/client";

type TxWithCategory = {
  id: string;
  amount: Prisma.Decimal;
  type: "INCOME" | "EXPENSE";
  date: Date;
  description: string | null;
  category: { id: string; name: string; icon: string | null; color: string | null };
};

export function TransactionList({ transactions }: { transactions: TxWithCategory[] }) {
  if (transactions.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-foreground/20 bg-surface/40 px-8 py-12 text-center">
        <p className="font-display text-lg text-foreground/70">No transactions yet.</p>
        <p className="mt-1 text-sm text-foreground/50">
          Add your first one above to get started.
        </p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-foreground/10 overflow-hidden rounded-3xl border border-foreground/10 bg-surface/80 backdrop-blur">
      {transactions.map((tx) => {
        const brand = detectBrand(tx.description);
        return (
        <li
          key={tx.id}
          className="flex items-center gap-4 px-5 py-3 transition hover:bg-hover/40"
        >
          {brand ? (
            <BrandLogo brand={brand} size={40} iconSize={18} />
          ) : (
            <span
              className="flex h-10 w-10 items-center justify-center rounded-full"
              style={{
                backgroundColor: tx.category.color
                  ? `${tx.category.color}22`
                  : "#f5e6c8",
                color: tx.category.color ?? "#2A1F18",
              }}
            >
              <CategoryIcon name={tx.category.icon} size={18} />
            </span>
          )}

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground">
              {tx.description || tx.category.name}
            </p>
            <p className="text-xs text-foreground/50">
              {tx.category.name} · {formatDay(tx.date)}
            </p>
          </div>

          <div className="text-right">
            <p
              className={`font-display text-lg font-medium ${
                tx.type === "INCOME" ? "text-moss" : "text-foreground"
              }`}
            >
              {tx.type === "INCOME" ? "+" : "−"}
              {formatCurrency(tx.amount)}
            </p>
          </div>

          <div className="flex items-center gap-1">
            <Link
              href={`/transactions/${tx.id}/edit`}
              className="rounded-full px-3 py-1 text-xs font-semibold text-foreground/60 hover:bg-hover/60 hover:text-foreground"
            >
              Edit
            </Link>
            <form
              action={async () => {
                "use server";
                await deleteTransactionAction(tx.id);
              }}
            >
              <button
                type="submit"
                className="rounded-full px-3 py-1 text-xs font-semibold text-foreground/50 hover:bg-terracotta/10 hover:text-terracotta"
              >
                Delete
              </button>
            </form>
          </div>
        </li>
        );
      })}
    </ul>
  );
}
