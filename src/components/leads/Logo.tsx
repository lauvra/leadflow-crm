import { Link } from "@tanstack/react-router";
export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 font-display text-lg font-extrabold tracking-tight text-foreground">
      <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M4 17l6-6 4 4 6-8" /></svg>
      </span>
      LeadFlow
    </Link>
  );
}
