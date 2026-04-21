import { requireUserId } from "@/lib/session";
import { getUserSettings } from "@/lib/user-settings";
import { SettingsForm } from "@/components/settings-form";

export default async function SettingsPage() {
  const userId = await requireUserId();
  const settings = await getUserSettings(userId);

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header>
        <h1 className="font-display text-4xl font-medium tracking-tight text-foreground">
          Settings
        </h1>
        <p className="mt-1 text-sm text-foreground/60">
          Tune how Kin bucketizes your money. If you get paid on Fridays and
          want your budget week to start on Saturday, set it up here.
        </p>
      </header>

      <section className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
        <SettingsForm initial={settings} />
      </section>

      <section className="rounded-3xl border border-dashed border-foreground/15 bg-input/30 p-5 text-sm text-foreground/70">
        <p className="mb-1 font-semibold text-foreground">How this is used</p>
        <ul className="list-inside list-disc space-y-1 text-foreground/60">
          <li>
            Week ranges everywhere (dashboard, transactions, upcoming) start on
            your chosen day.
          </li>
          <li>
            Weekly budgets (on the Budgets page) use the same week boundaries.
          </li>
          <li>
            &ldquo;Auto-detect&rdquo; looks at your most frequent income stream
            over the past 6 months to guess your cadence.
          </li>
        </ul>
      </section>
    </div>
  );
}
