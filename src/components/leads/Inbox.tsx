import { useEffect, useMemo, useState } from "react";
import { Search, LogOut, Inbox as InboxIcon, RefreshCw } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AI_RATINGS, LEAD_STATUSES, RATING_LABELS, STATUS_LABELS, type Lead, type LeadStatus, toRating } from "@/lib/leads/types";
import { leadRepository } from "@/lib/leads/repository";
import { Logo } from "./Logo";
import { LeadCard } from "./LeadCard";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export function Inbox({ onLock }: { onLock: () => void }) {
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | LeadStatus>("all");
  const [rating, setRating] = useState<string>("all");
  const [now, setNow] = useState(() => Date.now());

  const [deleteLeadId, setDeleteLeadId] = useState<string | null>(null);
  const [deletePin, setDeletePin] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const load = () => leadRepository.list().then(setLeads).catch(() => {
    toast.error("Could not load leads. Please unlock again.");
    onLock();
  });

  useEffect(() => {
    void load();
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  // Live updates: the database rings a data-free "leads_changed" doorbell.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let subscribedOnce = false;

    const refetchSoon = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void load(), 300);
    };

    const channel = supabase
      .channel("leads-inbox")
      .on("broadcast", { event: "leads_changed" }, refetchSoon)
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          if (subscribedOnce) refetchSoon();
          subscribedOnce = true;
        }
      });

    return () => {
      clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, []);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: leads?.length ?? 0 };
    for (const l of leads ?? []) {
      c[l.status] = (c[l.status] ?? 0) + 1;
    }
    return c;
  }, [leads]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();

    return (leads ?? []).filter((l) =>
      (status === "all" || l.status === status) &&
      (rating === "all" || (rating === "unrated" ? !toRating(l.ai_score) : toRating(l.ai_score) === rating)) &&
      (!term || [l.name, l.company, l.email, l.phone, l.industry].some((v) => v.toLowerCase().includes(term)))
    );
  }, [leads, q, status, rating]);

  const changeStatus = async (id: string, s: LeadStatus) => {
    setLeads((prev) => prev?.map((l) => (l.id === id ? { ...l, status: s } : l)) ?? null);

    try {
      await leadRepository.updateStatus(id, s);
      toast.success("Status updated");
    } catch {
      toast.error("Could not update status");
      void load();
    }
  };

  const openDeleteDialog = (id: string) => {
    setDeleteLeadId(id);
    setDeletePin("");
    setDeleteError("");
  };

  const confirmDelete = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!deleteLeadId || !/^\d{4}$/.test(deletePin)) {
      setDeleteError("Please enter your 4-digit PIN.");
      return;
    }

    setDeleting(true);
    setDeleteError("");

    try {
      await leadRepository.deleteWithPin(deleteLeadId, deletePin);

      setLeads((prev) => prev?.filter((l) => l.id !== deleteLeadId) ?? null);
      setDeleteLeadId(null);
      setDeletePin("");
      toast.success("Lead deleted successfully");
    } catch {
      setDeleteError("PIN incorrect or deletion failed. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-screen bg-secondary/40">
      <header className="sticky top-0 z-10 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Logo />
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={() => void load()}>
              <RefreshCw />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={onLock}>
              <LogOut />
              <span className="hidden sm:inline">Lock</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <h1 className="font-display text-2xl font-bold tracking-tight">Lead Inbox</h1>
        <p className="text-sm text-muted-foreground">
          {counts["all"]} total leads · newest first
        </p>

        <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
          {(["all", ...LEAD_STATUSES] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              className={cn(
                "shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
                status === s
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-background hover:bg-accent"
              )}
            >
              {s === "all" ? "All" : STATUS_LABELS[s]}
              <span className="opacity-60"> {counts[s] ?? 0}</span>
            </button>
          ))}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_200px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search name, company, email, phone…"
              className="bg-background pl-9"
              aria-label="Search leads"
            />
          </div>

          <Select value={rating} onValueChange={setRating}>
            <SelectTrigger className="w-full bg-background" aria-label="Filter by AI rating">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All ratings</SelectItem>
              {AI_RATINGS.map((r) => (
                <SelectItem key={r} value={r}>
                  {RATING_LABELS[r]}
                </SelectItem>
              ))}
              <SelectItem value="unrated">Not rated yet</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="mt-6">
          {leads === null ? (
            <div className="grid gap-4 md:grid-cols-2">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-52 rounded-xl" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed bg-background px-6 py-16 text-center">
              <InboxIcon className="mx-auto size-10 text-muted-foreground" />
              <h2 className="mt-3 font-semibold">
                {leads.length === 0 ? "No leads yet" : "No leads match your filters"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {leads.length === 0
                  ? <>New submissions from the <Link to="/" className="font-medium text-primary underline">lead form</Link> will appear here.</>
                  : "Try a different search or filter."}
              </p>
              {leads.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-4"
                  onClick={() => {
                    setQ("");
                    setStatus("all");
                    setRating("all");
                  }}
                >
                  Clear filters
                </Button>
              )}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filtered.map((l) => (
                <LeadCard
                  key={l.id}
                  lead={l}
                  now={now}
                  onStatusChange={(s) => void changeStatus(l.id, s)}
                  onDelete={() => openDeleteDialog(l.id)}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      {/* PIN confirmation popup */}
      {deleteLeadId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <form
            onSubmit={confirmDelete}
            className="w-full max-w-sm rounded-xl border bg-background p-6 shadow-xl"
          >
            <h2 className="text-lg font-bold">Confirm deletion</h2>

            <p className="mt-2 text-sm text-muted-foreground">
              Enter your 4-digit inbox PIN to permanently delete this lead.
            </p>

            <Input
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={4}
              pattern="[0-9]{4}"
              value={deletePin}
              onChange={(e) => setDeletePin(e.target.value.replace(/\D/g, "").slice(0, 4))}
              placeholder="Enter 4-digit PIN"
              className="mt-4 text-center text-lg tracking-[0.5em]"
              autoFocus
            />

            {deleteError && (
              <p className="mt-2 text-sm text-destructive">{deleteError}</p>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={deleting}
                onClick={() => setDeleteLeadId(null)}
              >
                Cancel
              </Button>

              <Button
                type="submit"
                variant="destructive"
                disabled={deleting || deletePin.length !== 4}
              >
                {deleting ? "Deleting..." : "Confirm deletion"}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
