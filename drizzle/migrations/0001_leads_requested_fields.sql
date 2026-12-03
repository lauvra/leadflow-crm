ALTER TABLE public.leads ADD COLUMN name text;
ALTER TABLE public.leads ADD COLUMN goals text;
ALTER TABLE public.leads ADD COLUMN ai_score text;
ALTER TABLE public.leads ADD COLUMN ai_reason text;
ALTER TABLE public.leads ADD COLUMN ai_conversation_starter text;

UPDATE public.leads SET name = full_name, goals = goal WHERE name IS NULL;
ALTER TABLE public.leads ALTER COLUMN full_name SET DEFAULT '';
ALTER TABLE public.leads ALTER COLUMN goal SET DEFAULT '';
COMMENT ON COLUMN public.leads.full_name IS 'DEPRECATED: replaced by name';
COMMENT ON COLUMN public.leads.goal IS 'DEPRECATED: replaced by goals';
COMMENT ON COLUMN public.leads.ai_rating IS 'DEPRECATED: replaced by ai_score';

ALTER TABLE public.leads DROP CONSTRAINT IF EXISTS leads_status_check;
UPDATE public.leads SET status = CASE status WHEN 'new' THEN 'New' WHEN 'called' THEN 'Called' WHEN 'meeting_scheduled' THEN 'Meeting Scheduled' WHEN 'not_relevant' THEN 'Not Relevant' ELSE status END;
ALTER TABLE public.leads ALTER COLUMN status SET DEFAULT 'New';
ALTER TABLE public.leads ADD CONSTRAINT leads_status_values CHECK (status IN ('New','Called','Meeting Scheduled','Not Relevant'));

GRANT INSERT ON public.leads TO anon;

CREATE POLICY "Visitors can submit new leads"
ON public.leads FOR INSERT TO anon
WITH CHECK (
  status = 'New' AND ai_score IS NULL AND ai_reason IS NULL AND ai_conversation_starter IS NULL AND ai_rating IS NULL
  AND name IS NOT NULL AND goals IS NOT NULL
  AND length(name) BETWEEN 2 AND 100 AND length(email) <= 255 AND length(phone) <= 20
  AND length(company) <= 120 AND length(goals) <= 1000
);

CREATE OR REPLACE FUNCTION public.notify_leads_changed()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  PERFORM realtime.send('{}'::jsonb, 'leads_changed', 'leads-inbox', false);
  RETURN NULL;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.notify_leads_changed() FROM public, anon, authenticated;

CREATE TRIGGER leads_changed_doorbell
AFTER INSERT OR UPDATE ON public.leads
FOR EACH STATEMENT EXECUTE FUNCTION public.notify_leads_changed();