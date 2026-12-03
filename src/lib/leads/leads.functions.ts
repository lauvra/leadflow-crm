import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { leadSchema } from "./schema";
import { LEAD_STATUSES, type Lead } from "./types";

const pinSchema = z.string().regex(/^\d{4}$/);
const LEAD_COLUMNS = "id,name,phone,email,company,industry,monthly_revenue,goals,ai_score,ai_reason,ai_conversation_starter,status,created_at";

function checkPin(pin: string) {
  const expected = process.env["INBOX_PIN"];
  if (!expected || pin !== expected) throw new Error("Invalid PIN");
}

/** Service-role client: only after the PIN is verified. */
async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

/** Publishable-key client: visitors may only insert (RLS insert-only policy). */
function publicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient(process.env["SUPABASE_URL"]!, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

export const createLead = createServerFn({ method: "POST" })
  .inputValidator((d) => leadSchema.parse(d))
  .handler(async ({ data }) => {
    const { error } = await publicClient().from("leads").insert(data);
    if (error) { console.error("createLead", error); throw new Error("Could not save lead"); }
    return { ok: true };
  });

export const verifyInboxPin = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ pin: z.string().max(10) }).parse(d))
  .handler(async ({ data }) => {
    const expected = process.env["INBOX_PIN"];
    return { ok: !!expected && data.pin === expected };
  });

export const listLeads = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ pin: pinSchema }).parse(d))
  .handler(async ({ data }) => {
    checkPin(data.pin);
    const db = await admin();
    const { data: rows, error } = await db.from("leads").select(LEAD_COLUMNS).order("created_at", { ascending: false }).limit(1000);
    if (error) { console.error("listLeads", error); throw new Error("Could not load leads"); }
    return (rows ?? []) as Lead[];
  });

export const updateLeadStatus = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ pin: pinSchema, id: z.string().uuid(), status: z.enum(LEAD_STATUSES) }).parse(d))
  .handler(async ({ data }) => {
    checkPin(data.pin);
    const db = await admin();
    const { error } = await db.from("leads").update({ status: data.status }).eq("id", data.id);
    if (error) { console.error("updateLeadStatus", error); throw new Error("Could not update lead"); }
    return { ok: true };
  });
