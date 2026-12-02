import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { NextResponse } from "next/server";
import {
  buildHookGeneratorPrompt,
  hookGeneratorRequestSchema,
  hookGeneratorSystemInstruction,
  hooksJsonSchema,
  parseGeneratedHooks
} from "@/lib/hook-generator";
import { consumePublicHookLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

const GEMINI_MODEL = "gemini-3.8-flash";

function rateHeaders(state: ReturnType<typeof consumePublicHookLimit>) {
  return {
    "X-RateLimit-Limit": String(state.limit),
    "X-RateLimit-Remaining": String(state.remaining),
    "X-RateLimit-Reset": String(Math.ceil(state.resetAt / 1000))
  };
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = hookGeneratorRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check your inputs and try again." }, { status: 400 });
  }

  const rateState = consumePublicHookLimit(request);
  const headers = rateHeaders(rateState);
  if (!rateState.allowed) {
    return NextResponse.json(
      { error: "You have reached the free generation limit. Please try again in a few minutes." },
      { status: 429, headers: { ...headers, "Retry-After": String(Math.max(1, Math.ceil((rateState.resetAt - Date.now()) / 1000))) } }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    console.error("[hooks] GEMINI_API_KEY is not configured");
    return NextResponse.json({ error: "Hook generation is temporarily unavailable." }, { status: 503, headers });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: buildHookGeneratorPrompt(parsed.data),
      config: {
        systemInstruction: hookGeneratorSystemInstruction,
        temperature: 0.85,
        maxOutputTokens: parsed.data.mode === "single" ? 420 : 1_800,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: "application/json",
        responseJsonSchema: hooksJsonSchema,
        httpOptions: { timeout: 55_000 }
      }
    });

    const hooks = parseGeneratedHooks(response.text ?? "", parsed.data.mode);
    if (parsed.data.mode === "single" && hooks[0]?.type !== parsed.data.category) {
      throw new Error("Gemini returned the wrong hook category.");
    }
    return NextResponse.json({ hooks }, { headers });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const timedOut = /timeout|timed out|abort/i.test(message);
    const rateLimited = /429|quota|rate.?limit/i.test(message);
    console.warn("[hooks] generation failed", { category: timedOut ? "timeout" : rateLimited ? "rate-limit" : /malformed|incomplete|variety/i.test(message) ? "invalid-output" : "provider" });
    return NextResponse.json(
      { error: timedOut ? "Hook generation took too long. Please retry once." : rateLimited ? "Gemini is busy right now. Please try again shortly." : "Hooks could not be generated right now. Please try again." },
      { status: rateLimited ? 429 : 503, headers }
    );
  }
}
