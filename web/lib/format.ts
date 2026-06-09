import type { PersonBadge, Tone } from "./types";

/**
 * Known people get a fixed avatar colour + initials so the same person looks
 * identical across every screen (matching the approved design). Unknown names
 * fall back to deterministic initials + a hashed tone.
 */
const PEOPLE: Record<string, PersonBadge> = {
  "Ali Amin": { initials: "AA", tone: "copper" },
  "Priya Nair": { initials: "PN", tone: "lav" },
  "Nina Shah": { initials: "NS", tone: "copper" },
  "Jon Carter": { initials: "JC", tone: "success" },
  "Dylan Moore": { initials: "DM", tone: "warn" },
  "Hannah Trent": { initials: "HT", tone: "danger" },
  "Jordan Miles": { initials: "JM", tone: "dark" },
  "Ari Reed": { initials: "AR", tone: "lav" },
  "Sofia Chen": { initials: "SC", tone: "success" },
  "Laila Pierce": { initials: "LP", tone: "danger" },
  "Rafiq Mason": { initials: "RM", tone: "copper" },
};

const FALLBACK_TONES: Tone[] = [
  "lav",
  "copper",
  "success",
  "warn",
  "danger",
  "dark",
];

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function personBadge(name: string): PersonBadge {
  const known = PEOPLE[name];
  if (known) return known;
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) | 0;
  const tone = FALLBACK_TONES[Math.abs(hash) % FALLBACK_TONES.length];
  return { initials: initials(name), tone };
}
