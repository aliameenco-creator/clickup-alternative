/**
 * Typed seed data — a faithful copy of the approved design's content.
 *
 * The data-access layer (lib/data.ts) returns this when Supabase isn't
 * connected yet, and the same shapes are loaded into Postgres by
 * supabase/seed.sql so the live app shows identical data.
 */

import type {
  Announcement,
  Approval,
  Asset,
  Channel,
  DashboardStat,
  Deal,
  DirectMessage,
  Employee,
  Expense,
  Invoice,
  Meeting,
  Message,
  OnboardingItem,
  PayrollRow,
  Sop,
  Task,
  Tone,
} from "./types";

export const dashboardStats: DashboardStat[] = [
  { label: "Headcount", value: "42", trend: "↑ 3 joiners" },
  { label: "Online now", value: "18", trend: "Realtime presence" },
  { label: "Monthly payroll", value: "$184k", trend: "CEO + HR", trend_tone: "neutral" },
  { label: "SOP acknowledgements", value: "87%", trend: "6 pending", trend_tone: "warn" },
  { label: "Open channels", value: "28", trend: "Unlimited" },
  { label: "Overdue tasks", value: "14", trend: "5 high priority", trend_tone: "danger" },
];

export interface WhatsNewItem {
  icon: string;
  name: string;
  meta: string;
  pill: string;
  tone: Tone;
}

export const whatsNew: WhatsNewItem[] = [
  { icon: "●", name: "Online presence", meta: "Green dots and last-seen states via Supabase Realtime Presence.", pill: "Live", tone: "success" },
  { icon: "DM", name: "Anyone-to-anyone DMs", meta: "Every company member can message any other member or group.", pill: "Chat", tone: "lav" },
  { icon: "£", name: "Salary and payslip split", meta: "CEO/HR manage payroll. Employees see only their own salary and payslips.", pill: "Payroll", tone: "copper" },
  { icon: "📄", name: "SOP onboarding docs", meta: "New joiners receive assigned SOPs to read and acknowledge.", pill: "Docs", tone: "warn" },
  { icon: "AI", name: "AI freshness spec", meta: "AI reads live data on demand, timestamps, and the activity feed.", pill: "Current", tone: "success" },
];

export interface ModuleCard {
  href: string;
  title: string;
  icon: string;
  desc: string;
  status: string;
  tone: Tone;
}

export const moduleCards: ModuleCard[] = [
  { href: "/people", title: "People / HR", icon: "◎", desc: "Directory, onboarding, documents, salaries, SOP progress.", status: "Scoped", tone: "lav" },
  { href: "/payroll", title: "Payroll / Payslips", icon: "£", desc: "Salary assignment, salary payments, own-payslip employee view.", status: "New", tone: "copper" },
  { href: "/sops", title: "SOPs / Docs", icon: "📄", desc: "SOP library, role assignment, read acknowledgement.", status: "New", tone: "copper" },
  { href: "/communication", title: "Communication", icon: "✉", desc: "Unlimited channels, DMs, presence, unread counts.", status: "New", tone: "copper" },
  { href: "/ai", title: "AI Assistant", icon: "AI", desc: "Live reads, timestamps, activity feed, role-scoped answers.", status: "Updated", tone: "success" },
  { href: "/work", title: "Work / CRM", icon: "✓", desc: "Tasks, projects, clients, deals, activity feed.", status: "Scoped", tone: "lav" },
  { href: "/money", title: "Money", icon: "$", desc: "Invoices, revenue, expenses, CEO-only overall expenses.", status: "Scoped", tone: "lav" },
  { href: "/time", title: "Time / Meetings", icon: "◷", desc: "Clock-in, leave, meetings, availability.", status: "Scoped", tone: "lav" },
  { href: "/equipment", title: "Equipment", icon: "◫", desc: "Assets, assignments, returns, member equipment view.", status: "Scoped", tone: "lav" },
  { href: "/approvals", title: "Approvals", icon: "●", desc: "One decision queue for joins, leave, expenses, payroll.", status: "Idea", tone: "warn" },
  { href: "/ceo-space", title: "CEO Space", icon: "🔒", desc: "Private CEO financials, notes, channel, AI, access management.", status: "Scoped", tone: "lav" },
  { href: "/roles", title: "Roles", icon: "⚿", desc: "CEO, HR, Member permission matrix and RLS visibility.", status: "Scoped", tone: "lav" },
];

export const employees: Employee[] = [
  { id: "e1", full_name: "Priya Nair", job_title: "Senior CS Manager", access: "Member", status: "active", start_label: "Jun 9", sop_label: "4/6 read", sop_tone: "warn" },
  { id: "e2", full_name: "Nina Shah", job_title: "People Ops Lead", access: "HR", status: "active", start_label: "Nov 12", sop_label: "All read", sop_tone: "success" },
  { id: "e3", full_name: "Jon Carter", job_title: "Sales Director", access: "Member", status: "active", start_label: "Apr 3", sop_label: "All read", sop_tone: "success" },
  { id: "e4", full_name: "Dylan Moore", job_title: "Product Designer", access: "Member", status: "on_leave", start_label: "Feb 14", sop_label: "1 pending", sop_tone: "warn" },
  { id: "e5", full_name: "Hannah Trent", job_title: "Support Specialist", access: "Member", status: "offboarding", start_label: "Jan 8", sop_label: "Done", sop_tone: "success" },
];

export const onboarding: OnboardingItem[] = [
  { id: "o1", name: "Priya Nair onboarding", meta: "Contract signed · salary assigned · laptop assigned · 2 SOPs pending", badge: "67%", tone: "warn" },
  { id: "o2", name: "Rafiq Mason join request", meta: "Company domain matched · needs role approval", badge: "Pending", tone: "lav" },
  { id: "o3", name: "Hannah Trent offboarding", meta: "Access ends Friday · iPhone EQ-144 return required", badge: "Exit", tone: "danger" },
];

export const payrollStats: DashboardStat[] = [
  { label: "Payroll this month", value: "$184k", trend: "CEO + HR only", trend_tone: "neutral" },
  { label: "Recorded payments", value: "39", trend: "June cycle" },
  { label: "Pending payslips", value: "3", trend: "Need review", trend_tone: "warn" },
  { label: "Employee view", value: "Own", trend: "No peer salaries", trend_tone: "neutral" },
];

export const payroll: PayrollRow[] = [
  { id: "p1", employee_name: "Priya Nair", base_salary: "$4,800", last_paid: "$4,800", month: "June", paid: true },
  { id: "p2", employee_name: "Jon Carter", base_salary: "$7,200", last_paid: "$7,200", month: "June", paid: true },
  { id: "p3", employee_name: "Dylan Moore", base_salary: "$5,400", last_paid: "$0", month: "June", paid: false },
  { id: "p4", employee_name: "Jordan Miles", base_salary: "$4,200", last_paid: "$4,200", month: "June", paid: true },
];

export const sops: Sop[] = [
  { id: "s1", title: "Client Communication Standard", assigned_to: "Customer Success", ack_done: 18, ack_total: 21, owner: "Nina Shah" },
  { id: "s2", title: "Expense Submission Policy", assigned_to: "All members", ack_done: 39, ack_total: 42, owner: "Finance" },
  { id: "s3", title: "Equipment Care and Return", assigned_to: "Remote team", ack_done: 42, ack_total: 42, owner: "HR" },
  { id: "s4", title: "Sales CRM Hygiene", assigned_to: "Sales", ack_done: 9, ack_total: 9, owner: "Jon Carter" },
];

export const taskColumns: {
  name: Task["column"];
  count: number;
}[] = [
  { name: "Backlog", count: 3 },
  { name: "To Do", count: 4 },
  { name: "In Progress", count: 5 },
  { name: "Done", count: 7 },
];

export const tasks: Task[] = [
  { id: "t1", title: "Create onboarding template for new hires", assignee: "Nina Shah", column: "Backlog", accent: "", tag: "Medium", tag_tone: "warn" },
  { id: "t2", title: "Build client activity feed", assignee: "Ari Reed", column: "Backlog", accent: "lav", tag: "Product", tag_tone: "lav" },
  { id: "t3", title: "Follow up Northstar invoice #4418", assignee: "Jon Carter", column: "To Do", accent: "danger", tag: "High", tag_tone: "danger" },
  { id: "t4", title: "Draft Mercury QBR summary", assignee: "Jordan Miles", column: "To Do", accent: "", tag: "Today", tag_tone: "warn" },
  { id: "t5", title: "Q3 renewal dashboard", assignee: "Ari Reed", column: "In Progress", accent: "lav", tag: "2 comments", tag_tone: "lav" },
  { id: "t6", title: "Prepare Priya first-week plan", assignee: "Laila Pierce", column: "In Progress", accent: "", tag: "On track", tag_tone: "success" },
  { id: "t7", title: "Send Atlas expansion proposal", assignee: "Sofia Chen", column: "Done", accent: "success", tag: "Done", tag_tone: "success" },
  { id: "t8", title: "Upload Northstar call recap", assignee: "Jordan Miles", column: "Done", accent: "success", tag: "Done", tag_tone: "success" },
];

export const dealStages: { name: Deal["stage"]; count: number }[] = [
  { name: "Lead", count: 6 },
  { name: "Qualified", count: 4 },
  { name: "Proposal", count: 3 },
  { name: "Negotiation", count: 2 },
  { name: "Won", count: 8 },
];

export const deals: Deal[] = [
  { id: "d1", name: "Atlas Retail", note: "Expansion conversation", value: "$58k", stage: "Lead" },
  { id: "d2", name: "Mercury Systems", note: "QBR renewal risk", value: "$34k", stage: "Qualified" },
  { id: "d3", name: "Northstar Labs", note: "Invoice + upsell", value: "$76k", stage: "Proposal" },
  { id: "d4", name: "Cedar Health", note: "Security review", value: "$91k", stage: "Negotiation" },
  { id: "d5", name: "Ridgepoint Co.", note: "Closed this month", value: "$28k", stage: "Won" },
];

export const moneyStats: DashboardStat[] = [
  { label: "Revenue this month", value: "$412k", trend: "↑ 18.4%" },
  { label: "Outstanding invoices", value: "$76k", trend: "7 unpaid", trend_tone: "warn" },
  { label: "Expenses pending", value: "$9.8k", trend: "11 claims", trend_tone: "warn" },
  { label: "Overall expenses", value: "CEO", trend: "CEO-only view", trend_tone: "neutral" },
];

export const invoices: Invoice[] = [
  { id: "i1", number: "INV-4418", client: "Northstar Labs", amount: "$18,600", status: "Overdue", owner: "Jon Carter" },
  { id: "i2", number: "INV-4417", client: "Mercury Systems", amount: "$27,400", status: "Sent", owner: "Sofia Chen" },
  { id: "i3", number: "INV-4416", client: "Atlas Retail", amount: "$58,000", status: "Paid", owner: "Jon Carter" },
  { id: "i4", number: "INV-4415", client: "Cedar Health", amount: "$41,500", status: "Draft", owner: "Ali Amin" },
];

export const expenses: Expense[] = [
  { id: "x1", title: "Figma annual seat", meta: "Software · receipt attached · $540", status: "Review" },
  { id: "x2", title: "Client dinner", meta: "Meals · Mercury Systems · $218", status: "Review" },
  { id: "x3", title: "Travel reimbursement", meta: "Train tickets · customer visit · $86", status: "Approved" },
];

export const expenseAvatars: Record<string, string> = {
  x1: "Ari Reed",
  x2: "Sofia Chen",
  x3: "Jordan Miles",
};

export const timeStats: DashboardStat[] = [
  { label: "Clocked in", value: "36", trend: "86%" },
  { label: "On leave", value: "3", trend: "1 half day", trend_tone: "neutral" },
  { label: "Meetings", value: "18", trend: "4 external", trend_tone: "warn" },
];

export const meetings: Meeting[] = [
  { id: "m1", time: "10:30", time_tone: "copper", title: "Project-X daily standup", meta: "Google Meet · Ari, Jordan, Sofia, Nina", status: "Ready", status_tone: "success" },
  { id: "m2", time: "1:00", time_tone: "lav", title: "Mercury QBR prep", meta: "Sales room · renewal risk review", status: "Needs notes", status_tone: "warn" },
  { id: "m3", time: "3:30", time_tone: "dark", title: "Customer success retro", meta: "Zoom · weekly retro", status: "Confirmed", status_tone: "success" },
];

export const assets: Asset[] = [
  { id: "a1", name: "MacBook Pro 14 · EQ-218", assigned_to: "Priya Nair", condition: "Excellent", value: "$2,100", status: "Assigned" },
  { id: "a2", name: "Dell Ultrasharp 27 · EQ-091", assigned_to: "Ari Reed", condition: "Good", value: "$420", status: "Assigned" },
  { id: "a3", name: "iPhone 15 · EQ-144", assigned_to: "Hannah Trent", condition: "Good", value: "$870", status: "Return needed" },
  { id: "a4", name: "Logitech Headset · EQ-029", assigned_to: "Unassigned", condition: "Fair", value: "$95", status: "Available" },
];

export const approvals: Approval[] = [
  { id: "ap1", type: "Join", type_tone: "lav", request: "Sales Member access request", from: "Rafiq Mason", risk: "Low", risk_tone: "success" },
  { id: "ap2", type: "Leave", type_tone: "warn", request: "Annual leave Jun 18–20", from: "Jordan Miles", risk: "Coverage", risk_tone: "warn" },
  { id: "ap3", type: "Expense", type_tone: "copper", request: "Client dinner · $218", from: "Sofia Chen", risk: "Normal", risk_tone: "success" },
  { id: "ap4", type: "Payroll", type_tone: "dark", request: "Record June salary payment", from: "Nina Shah", risk: "Sensitive", risk_tone: "warn" },
];

export const channels: Channel[] = [
  { id: "c1", name: "general", unread: 4 },
  { id: "c2", name: "project-x" },
  { id: "c3", name: "customer-success", unread: 2 },
  { id: "c4", name: "sales-pipeline" },
  { id: "c5", name: "onboarding" },
  { id: "c6", name: "ceo-private", locked: true },
];

export const directMessages: DirectMessage[] = [
  { id: "dm1", name: "Ari Reed", presence: "online" },
  { id: "dm2", name: "Nina Shah", presence: "away" },
  { id: "dm3", name: "Sofia Chen", presence: "online" },
  { id: "dm4", name: "Jordan Miles", presence: "offline" },
];

export const messages: Message[] = [
  { id: "g1", author: "Ali Amin", time: "9:12 AM", body: "Morning team. Keep blockers in Helm today so we can clear them before the 4 PM review." },
  { id: "g2", author: "Ari Reed", time: "9:18 AM · online", body: "Project-X dashboard is ready for internal QA. I moved copy polish into In Progress." },
  { id: "g3", author: "Sofia Chen", time: "9:34 AM · online", body: "Mercury confirmed the QBR time. Jordan, can you bring onboarding numbers and renewal risk?" },
  { id: "g4", author: "Jordan Miles", time: "9:41 AM · last seen 4m ago", body: "Yes. Pulling the renewal risk list now. I'll attach the summary before 11." },
  { id: "g5", author: "Laila Pierce", time: "9:46 AM", body: "🔒 CEO-only note: candidate comp ranges are ready for private review in CEO Space." },
];

export const announcements: Announcement[] = [
  { id: "an1", icon: "📣", title: "Quarterly planning starts Friday", body: "Update roadmap notes before Thursday 5 PM.", read_label: "38 read", tone: "success" },
  { id: "an2", icon: "💻", title: "Equipment audit next week", body: "Confirm laptop, monitor, and headset assignments.", read_label: "12 unread", tone: "warn" },
  { id: "an3", icon: "👋", title: "Welcome Priya Nair", body: "Intro thread is open in #general.", read_label: "41 read", tone: "success" },
];
