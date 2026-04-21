import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import {
  createCategoryAction,
  deleteCategoryAction,
} from "@/server/actions/categories";
import { CategoryForm } from "@/components/category-form";
import { CategoryIcon } from "@/components/category-icon";

export default async function CategoriesPage() {
  const userId = await requireUserId();
  const categories = await prisma.category.findMany({
    where: { userId },
    include: { _count: { select: { transactions: true } } },
    orderBy: [{ isIncome: "asc" }, { name: "asc" }],
  });

  const expense = categories.filter((c) => !c.isIncome);
  const income = categories.filter((c) => c.isIncome);

  return (
    <div className="mx-auto max-w-5xl space-y-10">
      <header>
        <h1 className="font-display text-4xl font-medium tracking-tight text-foreground">
          Categories
        </h1>
        <p className="mt-1 text-sm text-foreground/60">
          Customize how you organize your income and expenses.
        </p>
      </header>

      <section className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
        <h2 className="font-display mb-4 text-xl font-semibold text-foreground">
          New category
        </h2>
        <CategoryForm mode="create" action={createCategoryAction} />
      </section>

      <CategoryGroup title="Expenses" rows={expense} />
      <CategoryGroup title="Income" rows={income} />
    </div>
  );
}

function CategoryGroup({
  title,
  rows,
}: {
  title: string;
  rows: {
    id: string;
    name: string;
    icon: string | null;
    color: string | null;
    _count: { transactions: number };
  }[];
}) {
  return (
    <section>
      <h2 className="font-display mb-4 text-xl font-semibold text-foreground">
        {title}
      </h2>
      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-foreground/20 bg-surface/40 px-6 py-8 text-center text-sm text-foreground/50">
          No categories yet.
        </p>
      ) : (
        <ul className="divide-y divide-foreground/10 overflow-hidden rounded-3xl border border-foreground/10 bg-surface/80 backdrop-blur">
          {rows.map((c) => (
            <li
              key={c.id}
              className="flex items-center gap-4 px-5 py-3 transition hover:bg-hover/40"
            >
              <span
                className="flex h-10 w-10 items-center justify-center rounded-full"
                style={{
                  backgroundColor: c.color ? `${c.color}22` : "#f5e6c8",
                  color: c.color ?? "#2A1F18",
                }}
              >
                <CategoryIcon name={c.icon} size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground">
                  {c.name}
                </p>
                <p className="text-xs text-foreground/50">
                  {c._count.transactions} transaction
                  {c._count.transactions === 1 ? "" : "s"}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <Link
                  href={`/categories/${c.id}/edit`}
                  className="rounded-full px-3 py-1 text-xs font-semibold text-foreground/60 hover:bg-hover/60 hover:text-foreground"
                >
                  Edit
                </Link>
                <form
                  action={async () => {
                    "use server";
                    await deleteCategoryAction(c.id);
                  }}
                >
                  <button
                    type="submit"
                    disabled={c._count.transactions > 0}
                    title={
                      c._count.transactions > 0
                        ? "Category has transactions — reassign first"
                        : "Delete"
                    }
                    className="rounded-full px-3 py-1 text-xs font-semibold text-foreground/50 transition enabled:hover:bg-terracotta/10 enabled:hover:text-terracotta disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    Delete
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
