"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { allTabs } from "@/lib/nav";
import { personBadge } from "@/lib/format";
import { subscribePresence } from "@/lib/presence";
import type { CurrentUser } from "@/lib/session";

/**
 * The live "online" count from the shared business-wide presence room — the
 * same room the Communication screen reads, joined once per tab.
 */
function useOnlineCount(enabled: boolean): number | null {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    if (!enabled) return;
    return subscribePresence((ids) => setCount(ids.size || null));
  }, [enabled]);

  return count;
}

export default function Topbar({ user }: { user: CurrentUser }) {
  const pathname = usePathname();
  const router = useRouter();
  const online = useOnlineCount(!user.preview);

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement | null>(null);

  const current = allTabs.find(
    (t) => pathname === t.href || pathname.startsWith(t.href + "/"),
  );
  const placeholder = current?.placeholder ?? "Search Helm...";
  const badge = personBadge(user.full_name);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return allTabs
      .filter(
        (t) =>
          t.label.toLowerCase().includes(q) ||
          (t.placeholder ?? "").toLowerCase().includes(q),
      )
      .filter((t) => !t.ceoOnly || user.role === "CEO")
      .slice(0, 6);
  }, [query, user.role]);

  // close the dropdown on outside click
  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  function go(href: string) {
    setQuery("");
    setOpen(false);
    router.push(href);
  }

  return (
    <header className="top">
      <div className="search" ref={searchRef} style={{ position: "relative" }}>
        <span>⌕</span>
        <input
          placeholder={placeholder}
          aria-label="Search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              if (matches[0]) go(matches[0].href);
              else if (query.trim()) go("/ai");
            }
            if (e.key === "Escape") setOpen(false);
          }}
        />
        {open && query.trim() && (
          <div
            style={{
              position: "absolute",
              top: "calc(100% + 6px)",
              left: 0,
              right: 0,
              background: "white",
              border: "1px solid var(--border)",
              borderRadius: 12,
              boxShadow: "0 12px 30px rgba(0,0,0,.10)",
              zIndex: 50,
              overflow: "hidden",
            }}
          >
            {matches.map((m) => (
              <button
                key={m.href}
                onClick={() => go(m.href)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  width: "100%",
                  padding: "10px 14px",
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                  font: "inherit",
                  fontSize: 13,
                  textAlign: "left",
                }}
              >
                <span style={{ width: 18, textAlign: "center" }}>{m.icon}</span>
                {m.label}
              </button>
            ))}
            <button
              onClick={() => go("/ai")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                width: "100%",
                padding: "10px 14px",
                border: "none",
                borderTop: matches.length ? "1px solid var(--border)" : "none",
                background: "transparent",
                cursor: "pointer",
                font: "inherit",
                fontSize: 13,
                textAlign: "left",
                color: "var(--copper)",
                fontWeight: 600,
              }}
            >
              ✦ Ask the AI about “{query.trim()}”
            </button>
          </div>
        )}
      </div>
      <div className="top-actions">
        {online !== null && (
          <div className="chip">
            <span className="chip-dot" /> {online} online
          </div>
        )}
        <div className="chip">{user.role} view</div>
        <div className="chip">v0.3.2</div>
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
