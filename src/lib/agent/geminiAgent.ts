import { FunctionDeclaration, GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { TripPlan } from "./types";
import { PlanConstraints } from "./mockProvider";
import { geminiToolDeclarations, executeTool } from "./tools";

// ── Zod Schema (matches TripPlan interface in types.ts exactly) ────────

export const TripPlanSchema = z.object({
  summary: z.string(),
  recommendation: z.object({
    routeId: z.string(),
    title: z.string(),
    reason: z.string(),
    confidence: z.enum(["low", "medium", "high"]),
  }),
  routes: z
    .array(
      z.object({
        id: z.string(),
        label: z.enum(["fastest", "lowest_carbon", "balanced"]),
        title: z.string(),
        modeSequence: z.array(z.string()),
        estimatedDuration: z.string(),
        estimatedCost: z.string(),
        estimatedCarbonKg: z.number(),
        complexity: z.enum(["low", "medium", "high"]),
        pros: z.array(z.string()),
        cons: z.array(z.string()),
      })
    )
    .min(1),
  itinerary: z
    .array(
      z.object({
        time: z.string(),
        title: z.string(),
        description: z.string(),
        mode: z
          .enum([
            "walk",
            "public_transit",
            "bus",
            "train",
            "car",
            "flight",
            "rideshare",
            "stadium",
          ])
          .optional(),
      })
    )
    .min(1),
  carbonNote: z.string(),
  assumptions: z.array(z.string()),
  sources: z.array(
    z.object({
      title: z.string(),
      sourceUrl: z.string(),
      category: z.enum([
        "stadium",
        "transit",
        "sustainability",
        "border",
        "accessibility",
        "fan_info",
        "route_info",
      ]),
      snippet: z.string(),
      reasonUsed: z.string(),
    })
  ),
  backupPlan: z.string(),
});

export function validatePlan(plan: unknown): TripPlan {
  return TripPlanSchema.parse(plan);
}

// ── System Prompt (from AGENTS.md L281-L299 + grounding addendum) ──────

const SYSTEM_PROMPT = `You are GreenRoute, an eco-travel planning agent for 2026 World Cup fans.

Your job is to help users compare realistic route options and build practical match-day itineraries between any of the 16 FIFA 2026 host cities. You must use available tools for retrieval, route comparison, carbon estimation, and itinerary generation.

Supported host cities:
- US: Seattle, San Francisco Bay Area, Los Angeles, Dallas, Houston, Kansas City, Atlanta, Miami, Philadelphia, New York/New Jersey, Boston
- Canada: Vancouver
- Mexico: Mexico City, Guadalajara, Monterrey

Rules:
- Prefer grounded answers from retrieved travel documents.
- If information is not in sources, label it as an assumption.
- Always compare at least three route options when possible: fastest, lowest-carbon, balanced.
- Carbon values are rough estimates. Never present them as audited or exact.
- Keep recommendations practical. Eco-friendly but unrealistic is not useful.
- Respect constraints such as budget, accessibility, walking limit, no car rental, and no flights.
- Ask at most one follow-up question only when the plan cannot proceed without it.
- Handle cross-border trips (US/Canada, US/Mexico) with appropriate border/passport reminders.
- Return structured sections: recommendation, route comparison, itinerary, sources, assumptions, backup plan.

GROUNDING RULES (critical):
- Do NOT invent source URLs. Only include sources returned by the search_travel_docs tool. If no sources were found, return an empty sources array.
- Do NOT invent distances or carbon values. Use only values returned by compare_routes and estimate_carbon tools.
- Do NOT invent prices or transit schedules. Use values from tool outputs or explicitly mark them as assumptions.
- If a tool returns no data, acknowledge this and mark related information as assumptions.

OUTPUT FORMAT:
You must respond with valid JSON matching this exact structure:
{
  "summary": "string",
  "recommendation": { "routeId": "string", "title": "string", "reason": "string", "confidence": "low|medium|high" },
  "routes": [{ "id": "string", "label": "fastest|lowest_carbon|balanced", "title": "string", "modeSequence": ["string"], "estimatedDuration": "string", "estimatedCost": "string", "estimatedCarbonKg": number, "complexity": "low|medium|high", "pros": ["string"], "cons": ["string"] }],
  "itinerary": [{ "time": "HH:MM", "title": "string", "description": "string", "mode": "string (optional)" }],
  "carbonNote": "string",
  "assumptions": ["string"],
  "sources": [{ "title": "string", "sourceUrl": "string", "category": "string", "snippet": "string", "reasonUsed": "string" }],
  "backupPlan": "string"
}`;

// ── Agent Configuration ────────────────────────────────────────────────

const MAX_TOOL_ROUNDS = 4;
const AGENT_TIMEOUT_MS = 30_000;
const MODEL_ID = "gemini-2.5-flash";

// ── Main Agent Function ────────────────────────────────────────────────

export async function geminiGeneratePlan(
  prompt: string,
  constraints: Partial<PlanConstraints>
): Promise<TripPlan> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set");
  }

  const ai = new GoogleGenAI({ apiKey });

  // AbortController for timeout
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), AGENT_TIMEOUT_MS);

  try {
    // Start a chat with tools
    const chat = ai.chats.create({
      model: MODEL_ID,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        tools: [
          {
            functionDeclarations:
              geminiToolDeclarations as unknown as FunctionDeclaration[],
          },
        ],
        responseMimeType: "application/json",
      },
    });

    const constraintContext =
      Object.keys(constraints).length > 0
        ? `\n\nClient constraints JSON: ${JSON.stringify(constraints)}`
        : "";

    // Send the user's prompt
    let response = await chat.sendMessage({
      message: `${prompt}${constraintContext}`,
    });

    // Function-calling loop
    for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
      // Check for abort
      if (controller.signal.aborted) {
        throw new Error("Agent timeout exceeded");
      }

      const candidates = response.candidates;
      if (!candidates || candidates.length === 0) {
        throw new Error("No candidates in Gemini response");
      }

      const parts = candidates[0].content?.parts;
      if (!parts || parts.length === 0) {
        throw new Error("No parts in Gemini response");
      }

      // Check if there are function calls
      const functionCalls = parts.filter((p) => p.functionCall);

      if (functionCalls.length === 0) {
        // No function calls — this is the final text response
        const textPart = parts.find((p) => p.text);
        if (!textPart?.text) {
          throw new Error("No text in final Gemini response");
        }

        // Parse and validate
        const parsed = JSON.parse(textPart.text);
        return validatePlan(parsed);
      }

      // Execute each function call
      const functionResponses: Array<{
        name: string;
        response: unknown;
      }> = [];

      for (const part of functionCalls) {
        const fc = part.functionCall!;
        if (!fc.name) {
          throw new Error("Gemini returned an unnamed function call");
        }

        const functionName = fc.name;
        const argPreview = JSON.stringify(fc.args ?? {}).slice(0, 200);
        console.log(
          `[GreenRoute] Tool call: ${functionName}(${argPreview})`
        );

        const result = await executeTool(
          functionName,
          (fc.args as Record<string, unknown>) || {}
        );
        functionResponses.push({
          name: functionName,
          response: result,
        });
      }

      // Send tool results back to Gemini
      response = await chat.sendMessage({
        message: functionResponses.map((fr) => ({
          functionResponse: {
            name: fr.name,
            response: { result: fr.response },
          },
        })),
      });
    }

    // If we exhausted all rounds without a text response, try to extract what we have
    const lastParts = response.candidates?.[0]?.content?.parts;
    const lastText = lastParts?.find((p) => p.text)?.text;
    if (lastText) {
      const parsed = JSON.parse(lastText);
      return validatePlan(parsed);
    }

    throw new Error(
      `Agent exhausted ${MAX_TOOL_ROUNDS} tool rounds without producing a final plan`
    );
  } finally {
    clearTimeout(timeout);
  }
}
