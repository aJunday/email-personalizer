import OpenAI from "openai";
import { z } from "zod";
import { OutreachInputSchema } from "@/app/lib/schema";
import type { ApiResponse, OutreachInput, OutreachOutput } from "@/app/lib/types";
import { buildOutreachPrompt } from "@/app/lib/prompt";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

function extractJson(text: string) {
  const first = text.indexOf("{");
  const last = text.lastIndexOf("}");
  if (first === -1 || last === -1) return null;
  return text.slice(first, last + 1);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const input = OutreachInputSchema.parse(body) as OutreachInput;

    const prompt = buildOutreachPrompt(input);

    const completion = await client.chat.completions.create({
      model: "gpt-4.1-mini",
      messages: [
        { role: "system", content: "Return strict JSON only." },
        { role: "user", content: prompt },
      ],
      max_tokens: 550,
      temperature: 0.5,
    });

    const raw = completion.choices[0]?.message?.content ?? "";
    const jsonText = extractJson(raw);
    if (!jsonText) {
      return Response.json({ ok: false, error: "Model did not return valid JSON." } satisfies ApiResponse, { status: 500 });
    }

    const parsed = JSON.parse(jsonText) as OutreachOutput;

    // lightweight sanity checks
    if (!Array.isArray(parsed.subjectLines) || parsed.subjectLines.length < 3) {
      return Response.json({ ok: false, error: "Invalid output format." } satisfies ApiResponse, { status: 500 });
    }

    const response: ApiResponse = { ok: true, output: parsed };
    return Response.json(response);
  } catch (err: any) {
    if (err instanceof z.ZodError) {
      return Response.json(
        { ok: false, error: err.issues[0]?.message || "Invalid input." } satisfies ApiResponse,
        { status: 400 }
      );
    }
    return Response.json(
      { ok: false, error: err?.message || "Server error" } satisfies ApiResponse,
      { status: 500 }
    );
  }
}
