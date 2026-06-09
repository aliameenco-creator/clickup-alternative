"use client";

import { usePathname } from "next/navigation";
import { allTabs } from "@/lib/nav";
import { personBadge } from "@/lib/format";
import type { CurrentUser } from "@/lib/session";

export default function Topbar({ user }: { user: CurrentUser }) {
  const pathname = usePathname();
  const current = allTabs.find(
    (t) => pathname === t.href || pathname.startsWith(t.href + "/"),
  );
  const placeholder = current?.placeholder ?? "Search Helm...";
  const badge = personBadge(user.full_name);

  return (
    <header className="top">
      <div className="search">
        <span>⌕</span>
        <input placeholder={placeholder} aria-label="Search" />
      </div>
      <div className="top-actions">
        <div className="chip">
          <span className="chip-dot" /> 18 online
        </div>
        <div className="chip">{user.role} view</div>
        <div className="chip">v0.3.0</div>
        {!user.preview && (
          <form action="/auth/signout" method="post">
            <button type="submit" className="chip" style={{ cursor: "pointer" }}>
              Sign out
            </button>
          </form>
        )}
        <div className={`avatar ${badge.tone}`} title={user.full_name}>
          {badge.initials}
        </div>
      </div>
    </header>
  );
}
