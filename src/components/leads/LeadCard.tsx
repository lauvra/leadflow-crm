import { useState } from "react";
import {
  Phone,
  Mail,
  Building2,
  Clock,
  ChevronDown,
  ChevronUp,
  Copy,
  MessageSquare,
} from "lucide-react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  LEAD_STATUSES,
  STATUS_LABELS,
  type Lead,
  type LeadStatus,
  toRating,
} from "@/lib/leads/types";

import { timeAgo } from "@/lib/leads/time";
import { RatingBadge } from "./badges";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export function LeadCard({
  lead,
  now,
  onStatusChange,
}: {
  lead: Lead;
  now: number;
  onStatusChange: (s: LeadStatus) => void;
}) {
  const [expanded, setExpanded] = useState(false);

  const copyStarter = async () => {
    if (!lead.ai_conversation_starter) return;

    try {
      await navigator.clipboard.writeText(
        lead.ai_conversation_starter
      );
      toast.success("Conversation starter copied!");
    } catch {
      toast.error("Could not copy conversation starter");
    }
  };

  return (
    <article className="rounded-xl border bg-card p-5 shadow-xs transition-shadow hover:shadow-md">

      {/* Lead header */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h3 className="truncate font-display text-base font-bold">
            {lead.name}
          </h3>

          <p className="flex items-center gap-1.5 truncate text-sm text-muted-foreground">
            <Building2 className="size-3.5 shrink-0" />
            {lead.company} · {lead.industry}
          </p>
        </div>

        <RatingBadge rating={toRating(lead.ai_score)} />
      </div>

      {/* Business goals */}
      <p className="mt-3 line-clamp-3 text-sm">
        {lead.goals}
      </p>

      {/* AI rating reason */}
      {lead.ai_reason && (
        <div className="mt-3 rounded-lg bg-secondary/60 p-3 text-xs">
          <p>
            <span className="font-semibold">AI assessment: </span>
            {lead.ai_reason}
          </p>
        </div>
      )}

      {/* Contact details */}
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">

        <a
          href={`tel:${lead.phone.replace(/[^\d+]/g, "")}`}
          className="flex items-center gap-1.5 font-medium text-primary hover:underline"
        >
          <Phone className="size-3.5" />
          Call {lead.phone}
        </a>

        <a
          href={`mailto:${lead.email}`}
          className="flex min-w-0 items-center gap-1.5 text-muted-foreground hover:text-foreground"
        >
          <Mail className="size-3.5 shrink-0" />
          <span className="truncate">{lead.email}</span>
        </a>

      </div>

      {/* Expandable details */}
      <div className="mt-4 border-t pt-3">

        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
          className="flex w-full items-center justify-between py-2 text-sm font-semibold hover:text-primary"
        >
          <span>
            {expanded ? "Hide lead details" : "View full lead details"}
          </span>

          {expanded ? (
            <ChevronUp className="size-4" />
          ) : (
            <ChevronDown className="size-4" />
          )}
        </button>

        {expanded && (
          <div className="mt-3 space-y-4">

            <div className="grid gap-3 sm:grid-cols-2">

              <div>
                <p className="text-xs text-muted-foreground">
                  Full name
                </p>
                <p className="text-sm font-medium">{lead.name}</p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  Company
                </p>
                <p className="text-sm font-medium">{lead.company}</p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  Industry
                </p>
                <p className="text-sm font-medium">{lead.industry}</p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  Monthly revenue
                </p>
                <p className="text-sm font-medium">{lead.monthly_revenue}</p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  Phone
                </p>
                <p className="text-sm font-medium">{lead.phone}</p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  Email
                </p>
                <p className="break-all text-sm font-medium">{lead.email}</p>
              </div>

            </div>

            <div>
              <p className="text-xs font-semibold text-muted-foreground">
                Business goals
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm">
                {lead.goals}
              </p>
            </div>

            {/* AI conversation starter */}
            <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">

              <div className="flex items-center gap-2">
                <MessageSquare className="size-4 text-primary" />
                <h4 className="text-sm font-bold">
                  AI conversation starter
                </h4>
              </div>

              {lead.ai_conversation_starter ? (
                <>
                  <p className="mt-2 text-sm leading-relaxed">
                    {lead.ai_conversation_starter}
                  </p>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={() => void copyStarter()}
                  >
                    <Copy className="mr-2 size-3.5" />
                    Copy question
                  </Button>
                </>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">
                  No conversation starter has been generated for this lead yet.
                </p>
              )}

            </div>

          </div>
        )}

      </div>

      {/* Footer */}
      <div className="mt-3 flex items-center justify-between gap-3 border-t pt-4">

        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock className="size-3.5" />
          {timeAgo(lead.created_at, now)} · {lead.monthly_revenue}/mo
        </span>

        <Select
          value={lead.status}
          onValueChange={(v) => onStatusChange(v as LeadStatus)}
        >
          <SelectTrigger
            className="h-8 w-44"
            aria-label={`Status for ${lead.name}`}
          >
            <SelectValue />
          </SelectTrigger>

          <SelectContent>
            {LEAD_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {STATUS_LABELS[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

      </div>

    </article>
  );
}
