export interface NavItem {
  href: string;
  label: string;
  icon: string;
  ceoOnly?: boolean;
  /** Search placeholder shown in the top bar for this screen. */
  placeholder?: string;
}

export const mainTabs: NavItem[] = [
  { href: "/dashboard", label: "CEO Home", icon: "⌂", placeholder: "Search people, payroll, SOPs, channels, tasks..." },
  { href: "/people", label: "People / HR", icon: "◎", placeholder: "Search members, joiners, documents, SOP progress..." },
  { href: "/payroll", label: "Payroll / Payslips", icon: "£", placeholder: "Search salary payments, payslips, payroll records..." },
  { href: "/sops", label: "SOPs / Docs", icon: "📄", placeholder: "Search SOPs, acknowledgements, onboarding docs..." },
  { href: "/work", label: "Work / CRM", icon: "✓", placeholder: "Search tasks, projects, clients, deals..." },
  { href: "/money", label: "Money", icon: "$", placeholder: "Search invoices, revenue, expenses..." },
  { href: "/time", label: "Time / Meetings", icon: "◷", placeholder: "Search attendance, leave, meetings..." },
  { href: "/equipment", label: "Equipment", icon: "◫", placeholder: "Search assets, assignments, returns..." },
  { href: "/approvals", label: "Approvals", icon: "●", placeholder: "Search approvals, joins, leave, expenses..." },
  { href: "/communication", label: "Communication", icon: "✉", placeholder: "Search channels, DMs, online members, messages..." },
  { href: "/announcements", label: "Announcements", icon: "📣", placeholder: "Search announcements and read receipts..." },
  { href: "/ai", label: "AI Assistant", icon: "AI", placeholder: "Ask or search live AI queries and activity feed..." },
  { href: "/ceo-space", label: "CEO Space", icon: "🔒", ceoOnly: true, placeholder: "Search private notes, financials, access control..." },
  { href: "/roles", label: "Roles", icon: "⚿", placeholder: "Search roles, permissions, RLS visibility..." },
];

export const buildTabs: NavItem[] = [
  { href: "/architecture", label: "Architecture", icon: "▦", placeholder: "Search architecture, services, data flow..." },
  { href: "/data-model", label: "Data Model", icon: "DB", placeholder: "Search tables, RLS, presence, relationships..." },
  { href: "/roadmap", label: "Roadmap", icon: "↗", placeholder: "Search phases, milestones, build status..." },
];

export const allTabs = [...mainTabs, ...buildTabs];
