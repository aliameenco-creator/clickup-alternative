import Link from "next/link";
import type { ReactNode } from "react";
import { personBadge } from "@/lib/format";
import type { DashboardStat, Tone } from "@/lib/types";

export function Avatar({
  name,
  tone,
  size,
  className = "",
}: {
  name: string;
  tone?: Tone;
  size?: number;
  className?: string;
}) {
  const badge = personBadge(name);
  const toneClass = tone ?? badge.tone;
  const style = size
    ? { width: size, height: size, fontSize: Math.round(size * 0.42) }
    : undefined;
  return (
    <span
      className={`avatar ${toneClass} ${className}`.trim()}
      style={style}
      title={name}
    >
      {badge.initials}
    </span>
  );
}

export function Pill({
  tone,
  children,
  className = "",
  style,
}: {
  tone: Tone;
  children: ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <span className={`pill ${tone} ${className}`.trim()} style={style}>
      {children}
    </span>
  );
}

export function StatCard({ stat }: { stat: DashboardStat }) {
  return (
    <div className="card stat">
      <div>
        <div className="label">{stat.label}</div>
        <div className="num">{stat.value}</div>
      </div>
      <div className={`trend ${stat.trend_tone ?? ""}`.trim()}>{stat.trend}</div>
    </div>
  );
}

export function ScreenHead({
  eyebrow,
  title,
  sub,
  status,
}: {
  eyebrow: string;
  title: string;
  sub?: string;
  status?: ReactNode;
}) {
  return (
    <div className="head">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h2>{title}</h2>
        {sub && <p>{sub}</p>}
      </div>
      {status && <div className="status">{status}</div>}
    </div>
  );
}

export function AiBar({
  text,
  action = "Ask AI",
  href = "/ai",
  style,
}: {
  text: string;
  action?: string;
  /** Where the action button goes — the live AI screen by default. */
  href?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div className="ai-bar" style={style}>
      <div className="orb" />
      <div className="ai-text">{text}</div>
      <Link href={href} className="btn primary">
        {action}
      </Link>
    </div>
  );
}
