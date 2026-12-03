CREATE TABLE public.leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  phone text NOT NULL,
  email text NOT NULL,
  company text NOT NULL,
  industry text NOT NULL,
  monthly_revenue text NOT NULL,
  goal text NOT NULL,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','called','meeting_scheduled','not_relevant')),
  ai_rating text CHECK (ai_rating IN ('hot','warm','cold')),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.leads TO service_role;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
-- No policies: visitors and browsers cannot read or write directly; all access goes through server code.
CREATE INDEX leads_created_at_idx ON public.leads (created_at DESC);