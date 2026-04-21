import Link from "next/link";
import { formatCurrency, formatDay } from "@/lib/money";
import { CategoryIcon } from "@/components/category-icon";
import { BrandLogo } from "@/components/brand-logo";
import { detectBrand } from "@/lib/brand-detect";
import {
  markScheduledPaidAction,
  deleteScheduledAction,
  confirmPredictionAction,
} from "@/server/actions/scheduled";
import type { UpcomingItem as UpcomingItemType } from "@/server/queries/upcoming";

export function UpcomingItem({ item }: { item: UpcomingItemType }) {
  const brand = detectBrand(item.description);
  const isOverdue =
    item.dueDate.getTime() < Date.now() && item.kind !== "predicted";

  return (
    <li className="flex items-center gap-4 px-5 py-3 transition hover:bg-hover/40">
      {brand ? (
        <BrandLogo brand={brand} size={40} iconSize={18} />
      ) : (
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
          style={{
            backgroundColor: item.category.color
              ? `${item.category.color}22`
              : "#f5e6c8",
            color: item.category.color ?? "#2A1F18",
          }}
        >
          <CategoryIcon name={item.category.icon} size={18} />
        </span>
      )}

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-semibold text-foreground">
            {item.description || item.category.name}
          </p>
          {item.kind === "predicted" && (
            <span className="rounded-full bg-clay/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-clay">
              Predicted
            </span>
          )}
          {isOverdue && (
            <span className="rounded-full bg-terracotta/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-terracotta">
              Overdue
            </span>
          )}
        </div>
        <p className="text-xs text-foreground/50">
          {item.category.name} · Due {formatDay(item.dueDate)}
        </p>
      </div>

      <p
        className={`font-display text-lg font-medium ${
          item.type === "INCOME" ? "text-moss" : "text-foreground"
        }`}
      >
        {item.type === "INCOME" ? "+" : "−"}
        {formatCurrency(item.amount)}
      </p>

      <div className="flex shrink-0 items-center gap-1">
        {item.kind === "scheduled" ? (
          <>
            <form
              action={async () => {
                "use server";
                await markScheduledPaidAction(item.id);
              }}
            >
              <button
                type="submit"
                className="rounded-full bg-foreground px-3 py-1 text-xs font-semibold text-background transition hover:bg-foreground/90"
              >
                Mark paid
              </button>
            </form>
            <Link
              href={`/upcoming/${item.id}/edit`}
              className="rounded-full px-3 py-1 text-xs font-semibold text-foreground/60 hover:bg-hover/60 hover:text-foreground"
            >
              Edit
            </Link>
            <form
              action={async () => {
                "use server";
                await deleteScheduledAction(item.id);
              }}
            >
              <button
                type="submit"
                className="rounded-full px-3 py-1 text-xs font-semibold text-foreground/50 hover:bg-terracotta/10 hover:text-terracotta"
              >
                Delete
              </button>
            </form>
          </>
        ) : (
          <form action={confirmPredictionAction}>
            <input type="hidden" name="categoryId" value={item.category.id} />
            <input type="hidden" name="amount" value={item.amount} />
            <input type="hidden" name="type" value={item.type} />
            <input
              type="hidden"
              name="description"
              value={item.description ?? ""}
            />
            <button
              type="submit"
              className="rounded-full bg-foreground px-3 py-1 text-xs font-semibold text-background transition hover:bg-foreground/90"
            >
              Mark paid
            </button>
          </form>
        )}
      </div>
    </li>
  );
}
