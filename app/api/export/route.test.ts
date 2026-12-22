import { afterEach, expect, it, vi } from "vitest";
import { POST } from "./route";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it.each([
  [{}, 1, "sent"],
  [{ linkOnly: true }, 0, "skipped"],
])("with %o calls the webhook %i time(s)", async (extra, calls, webhook) => {
  const hook = vi.fn().mockResolvedValue(new Response("ok"));
  vi.stubGlobal("fetch", hook);
  vi.stubEnv("BUILDER_WEBHOOK_URL", "http://hook.test");
  const res = await POST(
    new Request("http://test", { method: "POST", body: JSON.stringify({ refinedPrompt: "Build it", ...extra }) }),
  );
  const body = await res.json();
  expect(hook).toHaveBeenCalledTimes(calls);
  expect(body.webhook).toBe(webhook);
  expect(body.builderUrl).toContain("Build%20it");
});
