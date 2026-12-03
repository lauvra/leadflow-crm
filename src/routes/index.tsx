import { createFileRoute, Link } from "@tanstack/react-router";
import { Zap, ShieldCheck, Clock } from "lucide-react";
import { Logo } from "@/components/leads/Logo";
import { LeadForm } from "@/components/leads/LeadForm";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Get in touch — LeadFlow" },
      { name: "description", content: "Tell us about your business and goals. We'll get back to you fast." },
      { property: "og:title", content: "Get in touch — LeadFlow" },
      { property: "og:description", content: "Tell us about your business and goals. We'll get back to you fast." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Logo />
        <Link to="/inbox" className="text-sm font-medium text-muted-foreground hover:text-foreground">Team login</Link>
      </header>
      <main className="mx-auto grid max-w-6xl gap-10 px-4 pb-16 pt-4 sm:px-6 lg:grid-cols-[1fr_1.15fr] lg:pt-12">
        <section className="lg:pt-6">
          <p className="text-sm font-semibold uppercase tracking-wider text-primary/70">Let's grow together</p>
          <h1 className="mt-3 font-display text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">Tell us where you want your business to go.</h1>
          <p className="mt-4 max-w-md text-lg text-muted-foreground">Share a few details and our team will get back to you with a tailored plan — usually within one business day.</p>
          <ul className="mt-8 space-y-4">
            {[[Zap, "Fast response from a real person"], [ShieldCheck, "Your details stay private"], [Clock, "Takes less than 2 minutes"]].map(([Icon, text]) => {
              const I = Icon as typeof Zap;
              return <li key={text as string} className="flex items-center gap-3 text-sm font-medium"><span className="grid size-9 place-items-center rounded-lg bg-secondary"><I className="size-4" /></span>{text as string}</li>;
            })}
          </ul>
        </section>
        <section className="rounded-2xl border bg-card p-5 shadow-sm sm:p-8">
          <LeadForm />
        </section>
      </main>
    </div>
  );
}
