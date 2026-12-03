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
  
export const createLead = createServerFn({ method: "POST" })
  .inputValidator((d) => leadSchema.parse(d))
  .handler(async ({ data }) => {
    // Generate the ID ourselves so we can update this exact lead
    // without granting public users permission to read records.
    const leadId = crypto.randomUUID();

    // 1. Save the lead FIRST.
    const { error } = await publicClient()
      .from("leads")
      .insert({ ...data, id: leadId });

    if (error) {
      console.error("createLead", error);
      throw new Error("Could not save lead");
    }

    // 2. Attempt AI scoring. A Gemini failure must never
    // prevent the lead from being saved.
    try {
      const apiKey = process.env["GEMINI_API_KEY"];

      if (!apiKey) {
        throw new Error("GEMINI_API_KEY is missing");
      }

      const response = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{
                text: `You are a B2B sales lead qualification assistant.
Evaluate business leads based on buying intent, business potential,
clarity of goals and urgency. Do not judge only by revenue.

Return valid JSON with exactly these fields:
- score: "hot", "warm", or "cold"
- reason: one concise sentence explaining the rating
- conversation_starter: one personalized question to start a sales conversation.

HOT: Strong potential, clear goals and high buying intent.
WARM: Relevant needs and potential, but readiness is uncertain.
COLD: Unclear goals, low buying intent or limited immediate potential.

Be objective. Never invent information.`
              }]
            },
            contents: [{
              parts: [{
                text: JSON.stringify({
                  name: data.name,
                  company: data.company,
                  industry: data.industry,
                  monthly_revenue: data.monthly_revenue,
                  goals: data.goals,
                })
              }]
            }],
            generationConfig: {
              responseMimeType: "application/json",
              responseSchema: {
                type: "OBJECT",
                properties: {
                  score: {
                    type: "STRING",
                    enum: ["hot", "warm", "cold"]
                  },
                  reason: { type: "STRING" },
                  conversation_starter: { type: "STRING" }
                },
                required: [
                  "score",
                  "reason",
                  "conversation_starter"
                ]
              }
            }
          })
        }
      );

      if (!response.ok) {
        throw new Error(`Gemini API error: ${response.status}`);
      }

      const result = await response.json();

      const text = result.candidates?.[0]?.content?.parts
        ?.map((part: { text?: string }) => part.text ?? "")
        .join("");

      if (!text) {
        throw new Error("Gemini returned an empty response");
      }

      const ai = JSON.parse(text);

      if (
        !["hot", "warm", "cold"].includes(ai.score) ||
        typeof ai.reason !== "string" ||
        typeof ai.conversation_starter !== "string" ||
        !ai.reason.trim() ||
        !ai.conversation_starter.trim()
      ) {
        throw new Error("Invalid Gemini response");
      }

      // 3. Save AI results using the privileged server client.
      const db = await admin();

      const { error: updateError } = await db
        .from("leads")
        .update({
          ai_score: ai.score,
          ai_reason: ai.reason,
          ai_conversation_starter: ai.conversation_starter,
        })
        .eq("id", leadId);

      if (updateError) {
        throw updateError;
      }

      console.log("Gemini successfully scored lead:", leadId);

    } catch (aiError) {
      console.error("AI scoring failed for lead:", leadId, aiError);
      // The lead remains saved even if AI scoring fails.
    }

    return { ok: true, id: leadId };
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
