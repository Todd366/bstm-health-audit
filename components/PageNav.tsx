import Link from "next/link";

const links = [
  { href: "/", label: "Home" },
  { href: "/audit", label: "New audit" },
  { href: "/history", label: "History" },
  { href: "/profile", label: "Profile" },
  { href: "/settings", label: "Settings" },
];

export default function PageNav({ active }: { active: string }) {
  return (
    <nav aria-label="Main navigation" className="flex flex-wrap gap-x-5 gap-y-3 mb-8 text-sm">
      {links.map((link) => {
        const isActive = link.href === active;
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={isActive ? "page" : undefined}
            className={isActive
              ? "text-emerald-400 font-semibold underline underline-offset-8 decoration-emerald-500/70"
              : "text-gray-400 hover:text-white transition-colors"}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
