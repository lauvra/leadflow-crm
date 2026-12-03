import { cn } from "@/lib/utils";
import { RATING_LABELS, type AiRating } from "@/lib/leads/types";

const ratingStyle: Record<AiRating, string> = {
  hot: "bg-hot text-hot-foreground",
  warm: "bg-warm text-warm-foreground",
  cold: "bg-cold text-cold-foreground",
};

export function RatingBadge({ rating }: { rating: AiRating | null }) {
  if (!rating)
    return <span className="rounded-full border border-dashed px-2.5 py-0.5 text-xs font-medium text-muted-foreground">AI rating pending</span>;
  return <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", ratingStyle[rating])}>{RATING_LABELS[rating]}</span>;
}
