import { Phone, Mail, Building2, Clock } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LEAD_STATUSES, STATUS_LABELS, type Lead, type LeadStatus, toRating } from "@/lib/leads/types";
import { timeAgo } from "@/lib/leads/time";
import { RatingBadge } from "./badges";

export function LeadCard({ lead, now, onStatusChange }: { lead: Lead; now: number; onStatusChange: (s: LeadStatus) => void }) {
  return (
    <article className="rounded-xl border bg-card p-5 shadow-xs transition-shadow hover:shadow-md">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h3 className="truncate font-display text-base font-bold">{lead.name}</h3>
          <p className="flex items-center gap-1.5 truncate text-sm text-muted-foreground"><Building2 className="size-3.5 shrink-0" />{lead.company} · {lead.industry}</p>
        </div>
        <RatingBadge rating={toRating(lead.ai_score)} />
      </div>
      <p className="mt-3 line-clamp-3 text-sm">{lead.goals}</p>
      {(lead.ai_reason || lead.ai_conversation_starter) && (
        <div className="mt-3 space-y-1 rounded-lg bg-secondary/60 p-3 text-xs">
          {lead.ai_reason && <p><span className="font-semibold">Why: </span>{lead.ai_reason}</p>}
          {lead.ai_conversation_starter && <p><span className="font-semibold">Opener: </span>{lead.ai_conversation_starter}</p>}
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
        <a href={`tel:${lead.phone.replace(/[^\d+]/g, "")}`} className="flex items-center gap-1.5 font-medium text-primary hover:underline"><Phone className="size-3.5" />{lead.phone}</a>
        <a href={`mailto:${lead.email}`} className="flex min-w-0 items-center gap-1.5 text-muted-foreground hover:text-foreground"><Mail className="size-3.5 shrink-0" /><span className="truncate">{lead.email}</span></a>
      </div>
      <div className="mt-4 flex items-center justify-between gap-3 border-t pt-4">
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><Clock className="size-3.5" />{timeAgo(lead.created_at, now)} · {lead.monthly_revenue}/mo</span>
        <Select value={lead.status} onValueChange={(v) => onStatusChange(v as LeadStatus)}>
          <SelectTrigger className="h-8 w-44" aria-label={`Status for ${lead.name}`}><SelectValue /></SelectTrigger>
          <SelectContent>{LEAD_STATUSES.map((s) => <SelectItem key={s} value={s}>{STATUS_LABELS[s]}</SelectItem>)}</SelectContent>
        </Select>
      </div>
    </article>
  );
}
