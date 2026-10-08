import { createServerFn } from "@tanstack/react-start";
import { gridlineFeatures } from "./features";

export type Recommendation = { id: string; name: string; reason: string };

export const recommendFeatures = createServerFn({ method: "POST" })
  .inputValidator((input: { workflow: string }) => {
    const workflow = String(input?.workflow ?? "").trim().slice(0, 1200);
    if (workflow.length < 10) throw new Error("Please describe your workflow in a sentence or two.");
    return { workflow };
  })
  .handler(async ({ data }): Promise<{ recommendations: Recommendation[]; error?: string }> => {
    const { createOpenAI } = await import("@ai-sdk/openai");
    const { streamText } = await import("ai");
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) return { recommendations: [], error: "The recommender isn't configured yet." };

    const openai = createOpenAI({
      baseURL: "https://ai.gateway.lovable.dev/v1",
      apiKey,
      headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    });
    const catalog = gridlineFeatures.map((f) => `${f.id}: ${f.name} — ${f.text}`).join("\n");
    try {
      const result = streamText({
        model: openai.responses("openai/gpt-6-astra"),
        maxRetries: 0,
        system:
          "You recommend features of Gridline, a coding agent. Only use features from the catalog. Never invent features, prices or claims. Reply with JSON only: {\"picks\":[{\"id\":\"...\",\"reason\":\"...\"}]} with 3 picks, each reason one short sentence (max 25 words) tied to the user's workflow.\n\nCatalog:\n" + catalog,
        prompt: `Workflow: ${data.workflow}`,
        providerOptions: {
          openai: {
            forceReasoning: true,
            reasoningEffort: "low",
            reasoningSummary: "auto",
            store: false,
            include: ["reasoning.encrypted_content"],
          },
        },
      });
      const text = await result.text;
      const match = text.match(/\{[\s\S]*\}/);
      const parsed = match ? (JSON.parse(match[0]) as { picks?: { id: string; reason: string }[] }) : {};
      const recommendations = (parsed.picks ?? [])
        .map((p): Recommendation | null => {
          const f = gridlineFeatures.find((x) => x.id === p.id);
          return f ? { id: f.id, name: f.name, reason: String(p.reason ?? "").slice(0, 220) } : null;
        })
        .filter((x): x is Recommendation => x !== null)
        .slice(0, 3);
      if (!recommendations.length) return { recommendations, error: "No match found. Try adding more detail." };
      return { recommendations };
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      const msg =
        status === 429 ? "Too many requests right now. Please try again in a minute."
        : status === 402 ? "AI credits are used up for this workspace."
        : status === 403 ? "The AI service declined this request."
        : "Recommendations are unavailable right now.";
      console.error(e);
      return { recommendations: [], error: msg };
    }
  });
