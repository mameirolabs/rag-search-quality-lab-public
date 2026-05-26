import Link from "next/link";

const links = [
  { href: "/", label: "Home" },
  { href: "/lab", label: "Lab" },
  { href: "/run", label: "Run" },
  { href: "/compare", label: "Compare" },
  { href: "/examples", label: "Examples" },
  { href: "/methodology", label: "Methodology" },
] as const;

export function SiteNav() {
  return (
    <header className="sticky top-0 z-50 border-b border-zinc-200 bg-zinc-50/95 backdrop-blur-sm dark:border-zinc-800 dark:bg-zinc-950/95">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="font-mono text-sm font-medium tracking-tight text-zinc-900 dark:text-zinc-100"
        >
          RAG Search Quality Lab
        </Link>
        <nav className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs uppercase tracking-wide text-zinc-600 dark:text-zinc-400">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="hover:text-zinc-900 dark:hover:text-zinc-200"
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
