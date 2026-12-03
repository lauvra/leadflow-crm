import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { leadSchema, type LeadFormValues } from "@/lib/leads/schema";
import { INDUSTRIES, REVENUE_RANGES } from "@/lib/leads/types";
import { leadRepository } from "@/lib/leads/repository";

function Field({ id, label, error, children }: { id: string; label: string; error?: string | undefined; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

export function LeadForm() {
  const [done, setDone] = useState<string | null>(null);
  const { register, control, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<LeadFormValues>({
    resolver: zodResolver(leadSchema),
    defaultValues: { full_name: "", phone: "", email: "", company: "", goal: "" },
  });

  const onSubmit = async (values: LeadFormValues) => {
    try {
      await leadRepository.create(values);
      setDone(values.full_name.split(" ")[0] ?? values.full_name);
      reset();
    } catch {
      toast.error("Something went wrong. Please try again.");
    }
  };

  if (done)
    return (
      <div className="py-10 text-center">
        <CheckCircle2 className="mx-auto size-14 text-hot" />
        <h2 className="mt-4 font-display text-2xl font-bold">Thanks, {done}!</h2>
        <p className="mx-auto mt-2 max-w-sm text-muted-foreground">We've received your details. Someone from our team will reach out shortly.</p>
        <Button variant="outline" className="mt-6" onClick={() => setDone(null)}>Submit another request</Button>
      </div>
    );

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="full_name" label="Full name" error={errors.full_name?.message}>
          <Input id="full_name" autoComplete="name" placeholder="Jane Doe" aria-invalid={!!errors.full_name} {...register("full_name")} />
        </Field>
        <Field id="phone" label="Phone number" error={errors.phone?.message}>
          <Input id="phone" type="tel" autoComplete="tel" placeholder="+372 5555 5555" aria-invalid={!!errors.phone} {...register("phone")} />
        </Field>
        <Field id="email" label="Email" error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" placeholder="jane@company.com" aria-invalid={!!errors.email} {...register("email")} />
        </Field>
        <Field id="company" label="Company name" error={errors.company?.message}>
          <Input id="company" autoComplete="organization" placeholder="Acme Ltd" aria-invalid={!!errors.company} {...register("company")} />
        </Field>
        <Field id="industry" label="Industry" error={errors.industry?.message}>
          <Controller control={control} name="industry" render={({ field }) => (
            <Select value={field.value ?? ""} onValueChange={field.onChange}>
              <SelectTrigger id="industry" className="w-full" aria-invalid={!!errors.industry}><SelectValue placeholder="Select industry" /></SelectTrigger>
              <SelectContent>{INDUSTRIES.map((i) => <SelectItem key={i} value={i}>{i}</SelectItem>)}</SelectContent>
            </Select>
          )} />
        </Field>
        <Field id="monthly_revenue" label="Monthly revenue" error={errors.monthly_revenue?.message}>
          <Controller control={control} name="monthly_revenue" render={({ field }) => (
            <Select value={field.value ?? ""} onValueChange={field.onChange}>
              <SelectTrigger id="monthly_revenue" className="w-full" aria-invalid={!!errors.monthly_revenue}><SelectValue placeholder="Select range" /></SelectTrigger>
              <SelectContent>{REVENUE_RANGES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
            </Select>
          )} />
        </Field>
      </div>
      <Field id="goal" label="What do you want to achieve?" error={errors.goal?.message}>
        <Textarea id="goal" rows={4} placeholder="e.g. Double our inbound leads in the next 6 months" aria-invalid={!!errors.goal} {...register("goal")} />
      </Field>
      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? <><Loader2 className="animate-spin" /> Sending…</> : "Get in touch"}
      </Button>
      <p className="text-center text-xs text-muted-foreground">We'll only use your details to contact you about your request.</p>
    </form>
  );
}
