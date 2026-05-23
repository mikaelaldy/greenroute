import { NextResponse } from "next/server";
import { generatePlan } from "@/lib/agent/provider";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { prompt, constraints, context } = body;

    if (!prompt) {
      return NextResponse.json(
        { error: "Missing trip request prompt." },
        { status: 400 }
      );
    }

    const { plan, meta } = await generatePlan(
      prompt,
      constraints ?? {},
      context ?? {}
    );

    return NextResponse.json({ ...plan, _meta: meta });
  } catch (error: unknown) {
    console.error("[GreenRoute] API error:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
