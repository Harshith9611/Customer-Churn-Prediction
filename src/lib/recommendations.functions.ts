import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

const InputSchema = z.object({
  customer_name: z.string(),
  risk_level: z.enum(["low", "medium", "high"]),
  churn_probability: z.number(),
  drivers: z.array(z.string()),
});

export const generateRecommendation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => InputSchema.parse(data))
  .handler(async ({ data }) => {
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) {
      return { recommendation: fallback(data.risk_level), source: "fallback" as const };
    }

    const prompt = `You are a customer success strategist. Customer "${data.customer_name}" has a ${(data.churn_probability * 100).toFixed(0)}% churn probability (${data.risk_level} risk). Key drivers: ${data.drivers.join(", ") || "n/a"}. Recommend a concise, actionable retention play in 2-3 sentences. Be specific and concrete.`;

    try {
      const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            { role: "system", content: "You write concise, actionable customer retention recommendations." },
            { role: "user", content: prompt },
          ],
        }),
      });
      if (!res.ok) {
        if (res.status === 429) return { recommendation: "Rate limited. " + fallback(data.risk_level), source: "fallback" as const };
        if (res.status === 402) return { recommendation: "AI credits exhausted. " + fallback(data.risk_level), source: "fallback" as const };
        return { recommendation: fallback(data.risk_level), source: "fallback" as const };
      }
      const json = await res.json();
      const text = json?.choices?.[0]?.message?.content?.trim();
      return { recommendation: text || fallback(data.risk_level), source: "ai" as const };
    } catch {
      return { recommendation: fallback(data.risk_level), source: "fallback" as const };
    }
  });

function fallback(risk: "low" | "medium" | "high"): string {
  if (risk === "high") return "Offer a targeted discount, assign a dedicated account manager, and trial a premium feature.";
  if (risk === "medium") return "Enroll in loyalty program and send a personalized offer based on usage.";
  return "Pursue upselling opportunities and request feedback to deepen engagement.";
}
