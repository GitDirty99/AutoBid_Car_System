"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items: { href: string; label: string }[] = [
    { href: "/cms", label: "Dashboard" },
    { href: "/cms/users", label: "Users" },
    { href: "/cms/cars", label: "Cars" },
    { href: "/cms/auctions", label: "Auctions" },
    { href: "/cms/bids", label: "Bids" }
];

function linkClass(active: boolean): string {
    return active
        ? "rounded-lg bg-violet-100 px-3 py-2 font-medium text-violet-900 dark:bg-violet-950/60 dark:text-violet-100"
        : "rounded-lg px-3 py-2 text-zinc-700 hover:bg-white dark:text-zinc-300 dark:hover:bg-zinc-800";
}

export function CmsSidebarNav() {
    const pathname = usePathname();
    return (
        <nav className="flex flex-col gap-0.5 p-2 text-sm">
            {items.map(({ href, label }) => {
                const active =
                    href === "/cms"
                        ? pathname === "/cms"
                        : pathname.startsWith(href);
                return (
                    <Link key={href} href={href} className={linkClass(active)}>
                        {label}
                    </Link>
                );
            })}
            <Link
                href="/"
                className="mt-2 rounded-lg px-3 py-2 text-zinc-600 hover:bg-white dark:text-zinc-400 dark:hover:bg-zinc-800"
            >
                ← Public site
            </Link>
        </nav>
    );
}

export function CmsMobileNav() {
    const pathname = usePathname();
    return (
        <nav className="flex flex-wrap gap-2 border-b border-zinc-200 px-2 py-2 text-xs dark:border-zinc-800 sm:hidden">
            {items.map(({ href, label }) => {
                const active =
                    href === "/cms"
                        ? pathname === "/cms"
                        : pathname.startsWith(href);
                return (
                    <Link
                        key={href}
                        href={href}
                        className={
                            active
                                ? "rounded-md bg-violet-100 px-2 py-1 font-medium text-violet-900 dark:bg-violet-950/60"
                                : "rounded-md px-2 py-1 text-zinc-600 dark:text-zinc-400"
                        }
                    >
                        {label}
                    </Link>
                );
            })}
        </nav>
    );
}
