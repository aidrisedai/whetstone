import { beforeEach, describe, expect, it, vi } from "vitest";

const create = vi.hoisted(() => vi.fn());
vi.mock("@/lib/anthropic", async (original) => ({
  ...(await original<typeof import("@/lib/anthropic")>()),
  isDemoMode: () => false,
  getClient: () => ({ messages: { create } }),
}));

import { POST as lesson } from "./lesson/route";
import { POST as lessonBuild } from "./lesson-build/route";

const post = (body: unknown) =>
  new Request("http://test", { method: "POST", body: JSON.stringify(body) });
const answer = (json: unknown) =>
  create.mockResolvedValue({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(json) }] });

beforeEach(() => create.mockReset());

describe("/api/lesson (live)", () => {
  const user = { id: "1", role: "user", content: "my idea" };
  const advisor = { id: "2", role: "advisor", content: "ship it" };

  it.each([
    ["a finished conversation", [user, advisor], 3],
    ["one that already ends with the student", [user], 1],
  ])("ends the request on a user turn for %s", async (_name, history, count) => {
    answer({ title: "t", lesson: "l", why: "w" });
    const res = await lesson(post({ history }));
    expect(res.status).toBe(200);
    const { messages } = create.mock.calls[0][0];
    expect(messages).toHaveLength(count);
    expect(messages.at(-1).role).toBe("user");
  });
});

describe("/api/lesson-build (live)", () => {
  const body = { part: { title: "Part", whatItIs: "x", concept: "c", buildSpec: "spec" } };
  const beat = (code: string) => ({ label: "b", lang: "html", code, say: "s", isNew: true });

  it("returns beats that form a complete document", async () => {
    answer({ intro: "i", outro: "o", concept: "c", beats: [beat("<!DOCTYPE html><html><body>"), beat("</body></html>")] });
    const res = await lessonBuild(post(body));
    expect(res.status).toBe(200);
    expect((await res.json()).beats).toHaveLength(2);
  });

  it("rejects an incomplete document instead of handing it to the app", async () => {
    answer({ intro: "i", outro: "o", concept: "c", beats: [beat("<!DOCTYPE html><html><body>")] });
    const res = await lessonBuild(post(body));
    expect(res.status).toBe(502);
    expect((await res.json()).error).toMatch(/wasn't changed/);
  });
});
