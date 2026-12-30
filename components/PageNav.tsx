import Link from "next/link";

const links = [
  { href: "/", label: "Home" },
  { href: "/audit", label: "New audit" },
  { href: "/history", label: "History" },
  { href: "/profile", label: "Profile" },
  { href: "/settings", label: "Settings" },
  { href: "/data-handling", label: "Data handling" },
];

export default function PageNav({ active }: { active: string }) {
  return (
    <nav
      aria-label="Main navigation"
      className="no-print mb-8 flex items-center gap-1 overflow-x-auto border-b border-white/10 pb-3 text-sm [scrollbar-width:thin]"
    >
      {links.map((link) => {
        const isActive = link.href === active;
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={isActive ? "page" : undefined}
            className={
              isActive
                ? "shrink-0 rounded-lg bg-emerald-400/10 px-3 py-2 font-semibold text-emerald-300"
                : "shrink-0 rounded-lg px-3 py-2 text-gray-400 transition-colors hover:bg-white/5 hover:text-white"
            }
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
