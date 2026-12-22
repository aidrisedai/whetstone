import { getClient, isDemoMode, MODELS, reasoning } from "@/lib/anthropic";
import { endOnUserTurn, toAnthropicMessages } from "@/lib/messages";
import { LESSON_SCHEMA, LESSON_SYSTEM } from "@/lib/prompts";
import { demoLesson } from "@/lib/demo";
import { asChatHistory, getErrorMessage, jsonError, readJsonBody, parseStructured, STRUCTURED_MAX_TOKENS } from "@/lib/serverUtils";
import type { Lesson } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(req: Request): Promise<Response> {
  const body = await readJsonBody(req);
  if (!body) return jsonError("Invalid JSON body");

  const history = asChatHistory(body.history);
  if (!history) {
    return jsonError("`history` must be a non-empty array of messages");
  }

  if (isDemoMode()) {
    return Response.json(demoLesson(history));
  }

  try {
    const tune = reasoning(MODELS.lesson, "medium");
    const resp = await getClient().messages.create({
      model: MODELS.lesson,
      max_tokens: STRUCTURED_MAX_TOKENS,
      system: [{ type: "text", text: LESSON_SYSTEM, cache_control: { type: "ephemeral" } }],
      messages: endOnUserTurn(
        toAnthropicMessages(history),
        "The session is over. Give me the one lesson to take with me.",
      ),
      ...(tune.thinking ? { thinking: tune.thinking } : {}),
      output_config: { format: { type: "json_schema", schema: LESSON_SCHEMA }, ...(tune.output_config ?? {}) },
    });

    return Response.json(parseStructured<Lesson>(resp));
  } catch (err) {
    return jsonError(getErrorMessage(err), 502);
  }
}
