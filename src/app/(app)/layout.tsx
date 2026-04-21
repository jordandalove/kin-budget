import Link from "next/link";
import { cookies } from "next/headers";
import { auth, signOut } from "@/lib/auth";
import { KinLogo } from "@/components/kin-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { DemoModeButton } from "@/components/demo-mode-button";
import { DemoBanner } from "@/components/demo-banner";
import { getTheme } from "@/lib/theme";
import { isDemoEmail } from "@/lib/demo";

const NAV = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/transactions", label: "Transactions" },
  { href: "/upcoming", label: "Upcoming" },
  { href: "/budgets", label: "Budgets" },
  { href: "/categories", label: "Categories" },
  { href: "/insights", label: "Insights" },
  { href: "/settings", label: "Settings" },
];

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [session, theme, cookieStore] = await Promise.all([
    auth(),
    getTheme(),
    cookies(),
  ]);

  const isDemo = isDemoEmail(session?.user?.email);
  const hasRealSession = !!cookieStore.get("kin-return-session")?.value;

  return (
    <div className="flex min-h-screen flex-col lg:h-screen lg:overflow-hidden">
      {isDemo && <DemoBanner hasRealSession={hasRealSession} />}
      <div className="flex flex-1 flex-col lg:flex-row lg:overflow-hidden">
        <aside className="flex w-full shrink-0 flex-col border-b border-foreground/10 bg-surface/60 p-5 backdrop-blur lg:w-64 lg:border-b-0 lg:border-r lg:overflow-y-auto">
          <Link href="/dashboard" className="mb-8 flex items-center gap-2 px-1">
            <KinLogo variant="icon" size={32} />
            <span className="font-display text-2xl font-medium tracking-tight text-foreground">
              Kin
            </span>
          </Link>

          <nav className="space-y-1">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="block rounded-xl px-3 py-2 text-sm font-semibold text-foreground/70 transition hover:bg-hover/60 hover:text-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="mt-auto space-y-2 border-t border-foreground/10 pt-4">
            <p className="px-3 text-xs text-foreground/50">
              {session?.user?.email}
            </p>
            <DemoModeButton isDemo={isDemo} />
            <ThemeToggle initialTheme={theme} />
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/login" });
              }}
            >
              <button
                type="submit"
                className="w-full rounded-xl px-3 py-2 text-left text-sm font-semibold text-foreground/70 transition hover:bg-hover/60 hover:text-foreground"
              >
                Sign out
              </button>
            </form>
            <p className="px-3 pt-2 text-[10px] leading-snug text-foreground/30">
              Brand logos are trademarks of their respective owners, shown for
              identification only.
            </p>
          </div>
        </aside>

        <main className="flex-1 px-10 py-10 lg:overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
