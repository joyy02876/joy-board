"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FolderKanban, LayoutDashboard, LayoutGrid } from "lucide-react";

const links = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/boards", label: "Boards", icon: LayoutGrid },
  { href: "/projects", label: "Projects", icon: FolderKanban },
];

export function Nav({ variant = "sidebar" }: { variant?: "sidebar" | "mobile" }) {
  const pathname = usePathname();
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  if (variant === "mobile") {
    return (
      <nav className="flex items-center gap-1.5">
        {links.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-label={label}
            className={`grid h-9 w-9 place-items-center rounded-lg border transition ${
              isActive(href)
                ? "border-brass/40 bg-brass/10 text-brass"
                : "border-line text-muted hover:text-ivory"
            }`}
          >
            <Icon size={16} />
          </Link>
        ))}
      </nav>
    );
  }

  return (
    <nav className="space-y-1">
      {links.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
            isActive(href)
              ? "bg-raised text-ivory shadow-[inset_2px_0_0_0_var(--color-brass)]"
              : "text-muted hover:bg-raised/60 hover:text-ivory"
          }`}
        >
          <Icon size={16} className={isActive(href) ? "text-brass" : ""} />
          {label}
        </Link>
      ))}
    </nav>
  );
}
