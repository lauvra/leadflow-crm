
import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { leadSchema } from "./schema";
import { LEAD_STATUSES, type Lead } from "./types";

const pinSchema = z.string().regex(/^\d{4}$/);

const LEAD_COLUMNS =
  "id,name,phone,email,company,industry,monthly_revenue,goals,ai_score,ai_reason,ai_conversation_starter,status,created_at";

function checkPin(pin: string) {
  const expected = process.env["INBOX_PIN"];

  if (!expected || pin !== expected) {
    throw new Error("Invalid PIN");
  }
}

/** Service-role client: only after the PIN is verified. */
async function admin() {
  const { supabaseAdmin } = await import(
    "@/integrations/supabase/client.server"
  );

  return supabaseAdmin;
}

/** Publishable-key client: visitors may only insert. */
function publicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;

  return createClient(process.env["SUPABASE_URL"]!, key, {
    auth: {
      storage: undefined,
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);

        if (
          key.startsWith("sb_") &&
          h.get("Authorization") === `Bearer ${key}`
        ) {
          h.delete("Authorization");
        }

        h.set("apikey", key);

        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

// CREATE LEAD + AI SCORING
export const createLead = createServerFn({ method: "POST" })
  .inputValidator((d) => leadSchema.parse(d))
  .handler(async ({ data }) => {
    const leadId = crypto.randomUUID();

    // 1. Save lead first. The lead is preserved even if AI fails.
    const { error } = await publicClient()
      .from("leads")
      .insert({ ...data, id: leadId });

    if (error) {
      console.error("createLead", error);
      throw new Error("Could not save lead");
    }

    // 2. Ask Gemini to score the lead.
    try {
      const apiKey = process.env["GEMINI_API_KEY"];

      if (!apiKey) {
        throw new Error("GEMINI_API_KEY is missing");
      }

      const requestBody = JSON.stringify({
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
      });

      // Retry temporary Gemini errors up to 3 times.
      let response: Response | undefined;
      let lastFetchError: unknown;

      for (let attempt = 0; attempt < 3; attempt++) {
        response = undefined;

        try {
          response = await fetch(
            "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": apiKey,
              },
              body: requestBody,
            }
          );

          lastFetchError = undefined;

          if (response.ok) {
            break;
          }

          const retryable = [
            408, 429, 500, 502, 503, 504
          ].includes(response.status);

          if (!retryable || attempt === 2) {
            break;
          }

          console.warn(
            `Gemini returned ${response.status}. Retry ${attempt + 1}/2`
          );
        } catch (error) {
          lastFetchError = error;

          if (attempt === 2) {
            break;
          }

          console.warn(
            `Gemini request failed. Retry ${attempt + 1}/2`
          );
        }

        await new Promise((resolve) =>
          setTimeout(resolve, 1000 * (2 ** attempt))
        );
      }

      if (!response) {
        throw new Error(
          `Gemini request failed after retries: ${String(lastFetchError)}`
        );
      }

      if (!response.ok) {
        const details = await response.text();

        throw new Error(
          `Gemini API error: ${response.status} ${details.slice(0, 500)}`
        );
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
      console.error(
        "AI scoring failed for lead:",
        leadId,
        aiError
      );
      // The lead remains saved even if AI scoring fails.
    }

        // 4. Send Telegram notification.
    // Telegram failure must never prevent lead submission.
    try {
      const botToken = process.env["TELEGRAM_BOT_TOKEN"];
      const chatId = process.env["TELEGRAM_CHAT_ID"];

      if (!botToken || !chatId) {
        throw new Error("Telegram secrets are missing");
      }

      // Get the latest AI rating, if scoring succeeded.
      const db = await admin();

      const { data: savedLead } = await db
        .from("leads")
        .select("ai_score, ai_reason")
        .eq("id", leadId)
        .single();

      const rating = savedLead?.ai_score
        ? savedLead.ai_score.toUpperCase()
        : "Pending";

      const reason = savedLead?.ai_reason || "AI assessment unavailable";

      const message = [
        "🚀 NEW LEAD — LeadFlow",
        "",
        `👤 Name: ${data.name}`,
        `🏢 Company: ${data.company}`,
        `📞 Phone: ${data.phone}`,
        `✉️ Email: ${data.email}`,
        `🏭 Industry: ${data.industry}`,
        `💶 Monthly revenue: ${data.monthly_revenue}`,
        "",
        `🔥 AI rating: ${rating}`,
        `💡 AI assessment: ${reason}`,
        "",
        `🎯 Goals: ${data.goals}`,
      ].join("\n");

      const telegramResponse = await fetch(
        `https://api.telegram.org/bot${botToken}/sendMessage`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            chat_id: chatId,
            text: message,
            disable_web_page_preview: true,
          }),
        }
      );

      const telegramResult = await telegramResponse.json();

      if (!telegramResponse.ok || !telegramResult.ok) {
        throw new Error("Telegram notification could not be sent");
      }

      console.log("Telegram notification sent for lead:", leadId);

    } catch (telegramError) {
      console.error("Telegram notification failed:", telegramError);
      // The lead remains saved even if Telegram fails.
    }

    return { ok: true, id: leadId };
  });

// VERIFY INBOX PIN
export const verifyInboxPin = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ pin: z.string().max(10) }).parse(d)
  )
  .handler(async ({ data }) => {
    const expected = process.env["INBOX_PIN"];

    return {
      ok: !!expected && data.pin === expected,
    };
  });

// LOAD LEADS
export const listLeads = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ pin: pinSchema }).parse(d)
  )
  .handler(async ({ data }) => {
    checkPin(data.pin);

    const db = await admin();

    const { data: rows, error } = await db
      .from("leads")
      .select(LEAD_COLUMNS)
      .order("created_at", { ascending: false })
      .limit(1000);

    if (error) {
      console.error("listLeads", error);
      throw new Error("Could not load leads");
    }

    return (rows ?? []) as Lead[];
  });

// UPDATE LEAD STATUS
export const updateLeadStatus = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({
      pin: pinSchema,
      id: z.string().uuid(),
      status: z.enum(LEAD_STATUSES),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    checkPin(data.pin);

    const db = await admin();

    const { error } = await db
      .from("leads")
      .update({ status: data.status })
      .eq("id", data.id);

    if (error) {
      console.error("updateLeadStatus", error);
      throw new Error("Could not update lead");
    }

    return { ok: true };
  });
// DELETE LEAD
export const deleteLead = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({
      pin: pinSchema,
      id: z.string().uuid(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    checkPin(data.pin);

    const db = await admin();

    const { error } = await db
      .from("leads")
      .delete()
      .eq("id", data.id);

    if (error) {
      console.error("deleteLead", error);
      throw new Error("Could not delete lead");
    }

    return { ok: true };
  });
