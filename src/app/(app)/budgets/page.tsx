import { requireUserId } from "@/lib/session";
import { parseRange } from "@/lib/range";
import { getUserSettings } from "@/lib/user-settings";
import { formatCurrency } from "@/lib/money";
import { getBudgetsWithActuals } from "@/server/queries/budgets";
import { RangeSwitcher } from "@/components/range-switcher";
import { BudgetRow } from "@/components/budget-row";
import { SuggestBudgetsButton } from "@/components/suggest-budgets-button";

export default async function BudgetsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; value?: string }>;
}) {
  const userId = await requireUserId();
  const [sp, settings] = await Promise.all([
    searchParams,
    getUserSettings(userId),
  ]);
  const range = parseRange(sp, settings.weekStartDay);
  const {
    rows,
    totalBudget,
    totalSpent,
    avgMonthlyIncome,
    proratedIncome,
  } = await getBudgetsWithActuals(userId, range);

  const scope: "WEEKLY" | "MONTHLY" =
    range.kind === "week" ? "WEEKLY" : "MONTHLY";
  const scopeLabel = scope === "WEEKLY" ? "week" : "month";

  const remaining = totalBudget - totalSpent;
  const overall = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

  const hasIncome = proratedIncome > 0;
  const budgetPctOfIncome = hasIncome
    ? (totalBudget / proratedIncome) * 100
    : 0;
  const overIncome = hasIncome && totalBudget > proratedIncome;
  const projectedSavings = hasIncome ? proratedIncome - totalBudget : 0;

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-medium tracking-tight text-foreground">
            Budgets
          </h1>
          <p className="mt-1 text-sm text-foreground/60">
            Set how much you want to spend in each category this {scopeLabel}.
            Switch between Week and Month above.
          </p>
        </div>
        <RangeSwitcher
          weekStartDay={settings.weekStartDay}
          allowedKinds={["week", "month"]}
        />
      </header>

      <section className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-foreground/50">
              Overall
            </p>
            <p className="font-display mt-1 text-3xl font-medium text-foreground">
              {formatCurrency(totalSpent)}
              <span className="text-lg text-foreground/40">
                {" / "}
                {formatCurrency(totalBudget)}
              </span>
            </p>
          </div>
          <p
            className={`text-sm font-semibold ${
              remaining >= 0 ? "text-moss" : "text-terracotta"
            }`}
          >
            {remaining >= 0
              ? `${formatCurrency(remaining)} left to spend`
              : `${formatCurrency(-remaining)} over budget`}
          </p>
        </div>
        {totalBudget > 0 && (
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-foreground/10">
            <div
              className={`h-full transition-all ${
                overall >= 100
                  ? "bg-terracotta"
                  : overall >= 80
                    ? "bg-clay"
                    : "bg-sage"
              }`}
              style={{ width: `${Math.min(overall, 100)}%` }}
            />
          </div>
        )}

        {hasIncome && (
          <div className="mt-5 border-t border-foreground/10 pt-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-foreground/50">
                  Budget vs. {scope === "WEEKLY" ? "weekly" : "monthly"} income
                </p>
                <p className="mt-1 text-sm text-foreground/80">
                  {formatCurrency(totalBudget)} budgeted of{" "}
                  {formatCurrency(proratedIncome)}{" "}
                  {scope === "WEEKLY" ? "this week" : "this month"}
                  <span className="ml-1 text-foreground/50">
                    ({Math.round(budgetPctOfIncome)}%)
                  </span>
                </p>
                {scope === "WEEKLY" && (
                  <p className="text-xs text-foreground/40">
                    Weekly income is prorated from your ~
                    {formatCurrency(avgMonthlyIncome)}/mo average.
                  </p>
                )}
              </div>
              {overIncome ? (
                <p className="text-sm font-semibold text-terracotta">
                  Over income by {formatCurrency(totalBudget - proratedIncome)}
                </p>
              ) : (
                <p className="text-sm font-semibold text-moss">
                  {formatCurrency(projectedSavings)} toward savings
                </p>
              )}
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-foreground/10">
              <div
                className={`h-full transition-all ${
                  overIncome
                    ? "bg-terracotta"
                    : budgetPctOfIncome >= 90
                      ? "bg-clay"
                      : "bg-sage"
                }`}
                style={{ width: `${Math.min(budgetPctOfIncome, 100)}%` }}
              />
            </div>
          </div>
        )}
        {!hasIncome && (
          <div className="mt-5 rounded-xl border border-dashed border-foreground/15 bg-input/40 px-4 py-3 text-xs text-foreground/60">
            Add some income transactions to see how your budgets compare to
            what you make each {scopeLabel}.
          </div>
        )}
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold text-foreground">
            By category ({scope === "WEEKLY" ? "weekly" : "monthly"})
          </h2>
          {scope === "MONTHLY" && (
            <SuggestBudgetsButton month={range.start} />
          )}
        </div>
        <ul className="space-y-3">
          {rows.map((r) => (
            <BudgetRow
              key={`${r.categoryId}-${scope}`}
              categoryId={r.categoryId}
              categoryName={r.categoryName}
              icon={r.icon}
              color={r.color}
              budget={r.budget}
              spent={r.spent}
              periodStart={range.start}
              scope={scope}
            />
          ))}
        </ul>
        <p className="mt-4 text-xs text-foreground/50">
          Set an amount to 0 to remove the budget for a category.{" "}
          {scope === "MONTHLY"
            ? "Weekly budgets live on their own — switch to Week above."
            : "Monthly budgets live on their own — switch to Month above."}
        </p>
      </section>
    </div>
  );
}
