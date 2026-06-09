/** Shared domain types. Shaped to map cleanly onto the Supabase schema. */

export type Role = "CEO" | "HR" | "Member";

/** Pill colour tones from the design system. */
export type Tone = "success" | "warn" | "danger" | "lav" | "copper" | "dark";

export type Presence = "online" | "away" | "offline";

export interface Employee {
  id: string;
  full_name: string;
  job_title: string;
  access: Role;
  status: "active" | "on_leave" | "offboarding";
  start_label: string;
  sop_label: string;
  sop_tone: Tone;
}

export interface OnboardingItem {
  id: string;
  name: string;
  meta: string;
  badge: string;
  tone: Tone;
}

export interface PayrollRow {
  id: string;
  employee_name: string;
  base_salary: string;
  last_paid: string;
  month: string;
  paid: boolean;
}

export interface Sop {
  id: string;
  title: string;
  assigned_to: string;
  ack_done: number;
  ack_total: number;
  owner: string;
}

export interface Task {
  id: string;
  title: string;
  assignee: string;
  column: "Backlog" | "To Do" | "In Progress" | "Done";
  accent: "" | "lav" | "success" | "danger";
  tag: string;
  tag_tone: Tone;
}

export interface Deal {
  id: string;
  name: string;
  note: string;
  value: string;
  stage: "Lead" | "Qualified" | "Proposal" | "Negotiation" | "Won";
}

export interface Invoice {
  id: string;
  number: string;
  client: string;
  amount: string;
  status: "Overdue" | "Sent" | "Paid" | "Draft";
  owner: string;
}

export interface Expense {
  id: string;
  title: string;
  meta: string;
  status: "Review" | "Approved";
}

export interface Meeting {
  id: string;
  time: string;
  time_tone: Tone;
  title: string;
  meta: string;
  status: string;
  status_tone: Tone;
}

export interface Asset {
  id: string;
  name: string;
  assigned_to: string;
  condition: string;
  value: string;
  status: "Assigned" | "Return needed" | "Available";
}

export interface Approval {
  id: string;
  type: string;
  type_tone: Tone;
  request: string;
  from: string;
  risk: string;
  risk_tone: Tone;
}

export interface Channel {
  id: string;
  name: string;
  unread?: number;
  locked?: boolean;
}

export interface DirectMessage {
  id: string;
  name: string;
  presence: Presence;
}

export interface Message {
  id: string;
  author: string;
  time: string;
  body: string;
}

export interface PersonBadge {
  initials: string;
  tone: Tone;
}

export interface Announcement {
  id: string;
  icon: string;
  title: string;
  body: string;
  read_label: string;
  tone: Tone;
}

export interface DashboardStat {
  label: string;
  value: string;
  trend: string;
  trend_tone?: "" | "warn" | "danger" | "neutral";
}
