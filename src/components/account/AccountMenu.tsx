"use client";

import Link from "next/link";
import { IconLogout, IconUserCircle } from "@tabler/icons-react";
import Menu from "@/components/ui/Menu";
import { useWorkspace } from "@/state/ProjectProvider";

/** "Sign in" when signed out; the account's menu, with Sign out, when signed in. */
export default function AccountMenu() {
  const { session, signOut } = useWorkspace();
  if (!session)
    return (
      <Link href="/sign-in" className="shrink-0 rounded-full px-3 py-1.5 text-sm text-muted transition-colors hover:text-ink">
        Sign in
      </Link>
    );
  return (
    <Menu
      label={`Account: ${session.email}`}
      trigger={
        <span className="flex size-8 items-center justify-center rounded-full bg-surface font-mono text-xs uppercase text-ink">
          {session.email.slice(0, 1) || <IconUserCircle size={18} aria-hidden />}
        </span>
      }
      items={[{ label: `Sign out ${session.email}`, icon: IconLogout, onSelect: () => void signOut() }]}
    />
  );
}
