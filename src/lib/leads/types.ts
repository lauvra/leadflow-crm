export const INDUSTRIES = [
  "E-commerce", "SaaS / Software", "Professional services", "Real estate", "Health & wellness",
  "Education", "Hospitality", "Manufacturing", "Finance", "Other",
] as const;

export const REVENUE_RANGES = [
  "Under €10k", "€10k – €50k", "€50k – €100k", "€100k – €500k", "€500k+",
] as const;

export const LEAD_STATUSES = ["new", "called", "meeting_scheduled", "not_relevant"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];
export const STATUS_LABELS: Record<LeadStatus, string> = {
  new: "New",
  called: "Called",
  meeting_scheduled: "Meeting Scheduled",
  not_relevant: "Not Relevant",
};

export const AI_RATINGS = ["hot", "warm", "cold"] as const;
export type AiRating = (typeof AI_RATINGS)[number];
export const RATING_LABELS: Record<AiRating, string> = { hot: "Hot", warm: "Warm", cold: "Cold" };

/** Mirrors the future `leads` table (snake_case columns map 1:1). */
export interface Lead {
  id: string;
  full_name: string;
  phone: string;
  email: string;
  company: string;
  industry: string;
  monthly_revenue: string;
  goal: string;
  status: LeadStatus;
  /** Filled by the AI step later; null until rated. */
  ai_rating: AiRating | null;
  created_at: string;
}

export type NewLead = Pick<Lead, "full_name" | "phone" | "email" | "company" | "industry" | "monthly_revenue" | "goal">;
