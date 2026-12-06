import Link from "next/link";
export function LandingFooter() {
  return (
    <footer className="border-t border-[var(--border-subtle)] px-4 py-8 sm:px-6">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div><span className="text-xl font-bold tracking-[0.12em] text-[var(--text-primary)]">AXION</span><p className="mt-1 text-[11px] text-[var(--text-muted)]">Executive command for every critical moment.</p></div>
        <nav className="flex gap-5 text-[11.5px] font-medium text-[var(--text-secondary)]"><Link href="/login">Sign in</Link><Link href="/signup">Get started</Link><a href="#product">Product</a></nav>
      </div>
    </footer>
  );
}
