import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { parseRange } from "@/lib/range";
import { getUserSettings } from "@/lib/user-settings";
import { createScheduledAction } from "@/server/actions/scheduled";
import { getUpcoming } from "@/server/queries/upcoming";
import { RangeSwitcher } from "@/components/range-switcher";
import { TransactionForm } from "@/components/transaction-form";
import { UpcomingItem } from "@/components/upcoming-item";

export default async function UpcomingPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; value?: string }>;
}) {
  const userId = await requireUserId();
  const [sp, settings] = await Promise.all([searchParams, getUserSettings(userId)]);
  const range = parseRange(sp, settings.weekStartDay);

  const [categories, { scheduled, predicted }] = await Promise.all([
    prisma.category.findMany({
      where: { userId },
      orderBy: [{ isIncome: "asc" }, { name: "asc" }],
    }),
    getUpcoming(userId, range),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-medium tracking-tight text-foreground">
            Upcoming
          </h1>
          <p className="mt-1 text-sm text-foreground/60">
            What&rsquo;s expected to hit — predicted from history or
            scheduled by you.
          </p>
        </div>
        <RangeSwitcher weekStartDay={settings.weekStartDay} />
      </header>

      <section className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
        <h2 className="font-display mb-4 text-xl font-semibold text-foreground">
          Schedule something
        </h2>
        <p className="mb-4 text-sm text-foreground/60">
          Add a transaction you&rsquo;re expecting — e.g., an upcoming vet
          bill or a paycheck. Pick the date it should hit.
        </p>
        <TransactionForm
          mode="create"
          categories={categories}
          action={createScheduledAction}
          submitLabel="Schedule"
        />
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-foreground">
              Scheduled by you
            </h2>
            <p className="text-xs text-foreground/50">
              {scheduled.length === 0
                ? "Nothing scheduled in this range."
                : `${scheduled.length} item${scheduled.length === 1 ? "" : "s"} coming up`}
            </p>
          </div>
        </div>
        {scheduled.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-foreground/20 bg-surface/40 px-8 py-10 text-center text-sm text-foreground/50">
            Nothing scheduled in this range. Use the form above to add one.
          </div>
        ) : (
          <ul className="divide-y divide-foreground/10 overflow-hidden rounded-3xl border border-foreground/10 bg-surface/80 backdrop-blur">
            {scheduled.map((item) => (
              <UpcomingItem key={item.id} item={item} />
            ))}
          </ul>
        )}
      </section>

      <section>
        <div className="mb-4">
          <h2 className="font-display text-xl font-semibold text-foreground">
            Predicted from your history
          </h2>
          <p className="text-xs text-foreground/50">
            Recurring charges we&rsquo;ve seen in prior months that
            haven&rsquo;t hit yet in this range.
          </p>
        </div>
        {predicted.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-foreground/20 bg-surface/40 px-8 py-10 text-center text-sm text-foreground/50">
            Nothing predicted yet — either everything&rsquo;s already posted or
            we need a couple more months of history.
          </div>
        ) : (
          <ul className="divide-y divide-foreground/10 overflow-hidden rounded-3xl border border-foreground/10 bg-surface/80 backdrop-blur">
            {predicted.map((item) => (
              <UpcomingItem key={item.id} item={item} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
