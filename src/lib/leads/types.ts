export const INDUSTRIES = [
  "E-commerce", "SaaS / Software", "Professional services", "Real estate", "Health & wellness",
  "Education", "Hospitality", "Manufacturing", "Finance", "Other",
] as const;

export const REVENUE_RANGES = [
  "Under €10k", "€10k – €50k", "€50k – €100k", "€100k – €500k", "€500k+",
] as const;

export const LEAD_STATUSES = ["New", "Called", "Meeting Scheduled", "Not Relevant"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];
export const STATUS_LABELS: Record<LeadStatus, string> = {
  New: "New",
  Called: "Called",
  "Meeting Scheduled": "Meeting Scheduled",
  "Not Relevant": "Not Relevant",
};

export const AI_RATINGS = ["hot", "warm", "cold"] as const;
export type AiRating = (typeof AI_RATINGS)[number];
export const RATING_LABELS: Record<AiRating, string> = { hot: "Hot", warm: "Warm", cold: "Cold" };
/** ai_score is free text from the AI step; normalise it to a known rating. */
export function toRating(score: string | null): AiRating | null {
  const s = score?.trim().toLowerCase();
  return s === "hot" || s === "warm" || s === "cold" ? s : null;
}

/** Mirrors the future `leads` table (snake_case columns map 1:1). */
export interface Lead {
  id: string;
  name: string;
  phone: string;
  email: string;
  company: string;
  industry: string;
  monthly_revenue: string;
  goals: string;
  status: LeadStatus;
  /** Filled by the AI step later; null until rated. */
  ai_score: string | null;
  ai_reason: string | null;
  ai_conversation_starter: string | null;
  created_at: string;
}

export type NewLead = Pick<Lead, "name" | "phone" | "email" | "company" | "industry" | "monthly_revenue" | "goals">;
