import { NextResponse } from "next/server";
import { isElasticConfigured } from "@/lib/elastic/elasticClient";

export async function GET() {
  const mockMode = process.env.USE_MOCK_AGENT === "true";
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY);
  const elasticConfigured = isElasticConfigured();
  const liveCoreReady = !mockMode && geminiConfigured && elasticConfigured;

  return NextResponse.json({
    app: "greenroute",
    liveCoreReady,
    providerMode: mockMode ? "mock" : "gemini",
    geminiConfigured,
    elasticConfigured,
    elasticIndex: process.env.ELASTIC_INDEX || "greenroute_travel_docs",
    warnings: [
      ...(mockMode ? ["USE_MOCK_AGENT is true, so the primary path is mock-only."] : []),
      ...(!geminiConfigured ? ["GEMINI_API_KEY is not configured."] : []),
      ...(!elasticConfigured ? ["ELASTIC_ENDPOINT or ELASTIC_API_KEY is not configured."] : []),
    ],
  });
}
