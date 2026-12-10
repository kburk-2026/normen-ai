"use client";

import Image from "next/image";
import Link from "next/link";
import { IconTarget } from "@tabler/icons-react";
import { usePathname } from "next/navigation";
import { NAV } from "@/content/nav";
import Wordmark from "./Wordmark";
import AccountMenu from "./account/AccountMenu";

export default function TopNav() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-20 print:hidden border-b border-line bg-canvas/90 backdrop-blur">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:rounded-full focus:bg-orange focus:px-3 focus:py-1 focus:text-orange-ink"
      >
        Skip to content
      </a>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-1.5 gap-y-2 px-4 py-3 sm:flex-nowrap sm:gap-4 sm:px-5">
        <Link href="/" aria-label="Normen AI home" className="relative mr-auto flex shrink-0 items-center pr-[72px] sm:mr-0">
          <Wordmark />
          {/* Norm peeks up over the header's bottom border; the logo is his one standing appearance. */}
          <Image
            src="/brand/norm-peek.png"
            alt=""
            width={64}
            height={34}
            priority
            className="pointer-events-none absolute -bottom-[13px] right-0 h-[34px] w-auto"
          />
        </Link>

        <nav aria-label="Primary" className="order-last -mx-1 flex w-full gap-1 overflow-x-auto text-sm sm:order-none sm:mx-0 sm:w-auto sm:flex-1">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 transition-colors ${
                  active ? "bg-surface text-ink" : "text-muted hover:text-ink"
                }`}
              >
                <Icon size={16} stroke={1.75} aria-hidden />
                {label}
              </Link>
            );
          })}
        </nav>

        <Link
          href="/fit-check"
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-orange px-2.5 py-1.5 text-sm font-medium text-orange-ink transition-colors hover:bg-orange-soft sm:gap-1.5 sm:px-4"
        >
          <IconTarget size={16} aria-hidden className="sm:hidden" />
          <span className="sm:hidden">Fit Check</span>
          <span className="hidden sm:inline">Run a Fit Check</span>
        </Link>
        <AccountMenu />
      </div>
    </header>
  );
}
