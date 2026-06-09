"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { buildTabs, mainTabs, type NavItem } from "@/lib/nav";
import type { Role } from "@/lib/types";

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <Link href={item.href} className={`nav-btn${active ? " active" : ""}`}>
      <span className="ico">{item.icon}</span>
      <span className="nav-text">{item.label}</span>
    </Link>
  );
}

export default function Sidebar({ role }: { role: Role }) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + "/");

  const visibleMain = mainTabs.filter((t) => !t.ceoOnly || role === "CEO");

  return (
    <aside className="side">
      <div className="brand">
        <div className="mark">H</div>
        <div>
          <h1>Helm</h1>
          <p>v0.3 command center</p>
        </div>
      </div>

      <div className="nav-label">Product</div>
      <nav className="nav">
        {visibleMain.map((item) => (
          <NavLink key={item.href} item={item} active={isActive(item.href)} />
        ))}
      </nav>

      <div className="nav-label">Build Spec</div>
      <nav className="nav">
        {buildTabs.map((item) => (
          <NavLink key={item.href} item={item} active={isActive(item.href)} />
        ))}
      </nav>

      <div className="side-note">
        <small>Updated v0.3</small>
        <strong>
          Presence, unlimited channels, DMs, payroll/payslips, SOPs, and live AI
          freshness.
        </strong>
      </div>
    </aside>
  );
}
