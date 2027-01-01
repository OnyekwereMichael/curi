// The one place Curi calls a language model (OpenAI Responses API). Server-only.
export const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY") ?? "";
const MODEL = Deno.env.get("OPENAI_MODEL") ?? "gpt-6-luna";

/** The model declined to answer. */
export class Refused extends Error {}

export type ContentPart = { type: "input_text"; text: string } | { type: "input_image"; image_url: string };

export interface ChatMessage {
  role: "user" | "assistant";
  content: string | ContentPart[];
}

interface OpenAIReply {
  status?: string;
  incomplete_details?: { reason?: string } | null;
  error?: { message?: string } | null;
  output?: { type: string; content?: { type: string; text?: string }[] }[];
}

/** Sends a conversation and returns the reply as JSON matching `schema`. */
export async function askJson<T>(
  system: string,
  messages: ChatMessage[],
  schema: Record<string, unknown>,
  { maxTokens = 4000, timeoutMs = 45_000, effort = "low", model = MODEL } = {},
): Promise<T> {
  const res = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { Authorization: `Bearer ${OPENAI_API_KEY}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(timeoutMs),
    body: JSON.stringify({
      model,
      instructions: system,
      input: messages,
      reasoning: { effort },
      max_output_tokens: maxTokens, // reasoning counts toward this
      store: false, // don't keep what learners type on OpenAI's side
      text: { format: { type: "json_schema", name: "reply", strict: true, schema } },
    }),
  });
  const body = (await res.json().catch(() => ({}))) as OpenAIReply;
  if (!res.ok) throw new Error(body.error?.message ?? `OpenAI ${res.status}`);

  const parts = (body.output ?? []).filter((o) => o.type === "message").flatMap((o) => o.content ?? []);
  if (parts.some((p) => p.type === "refusal") || body.incomplete_details?.reason === "content_filter") throw new Refused();
  if (body.status !== "completed") throw new Error(`Model stopped early: ${body.incomplete_details?.reason ?? body.status}`);
  const text = parts.filter((p) => p.type === "output_text").map((p) => p.text ?? "").join("");
  if (!text) throw new Error("Model returned no text");
  return JSON.parse(text) as T;
}
