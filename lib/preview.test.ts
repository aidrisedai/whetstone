import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { previewDoc } from "./preview";

const APP = `<!DOCTYPE html>\n<html><body>hi</body></html>`;

/** Run the injected script against a fake window, as the preview would. */
function shimmedWindow(): { localStorage: Storage; sessionStorage: Storage } {
  const script = /<script>([\s\S]*?)<\/script>/.exec(previewDoc(APP))![1];
  const window = {} as { localStorage: Storage; sessionStorage: Storage };
  runInNewContext(script, { window, document: { currentScript: { remove() {} } } });
  return window;
}

describe("previewDoc", () => {
  it("keeps the doctype first and the student's code intact", () => {
    const doc = previewDoc(APP);
    expect(doc.startsWith("<!DOCTYPE html><script>")).toBe(true);
    expect(doc.endsWith("\n<html><body>hi</body></html>")).toBe(true);
  });

  it("handles code without a doctype", () => {
    expect(previewDoc("<p>x</p>")).toMatch(/^<script>[\s\S]*<\/script><p>x<\/p>$/);
  });

  it("provides storage that behaves like the real thing", () => {
    const { localStorage: s, sessionStorage } = shimmedWindow();
    expect(s.getItem("missing")).toBeNull();
    expect(s.getItem("getItem")).toBeNull();
    s.setItem("n", 5 as never);
    s.setItem("b", "x");
    expect(s.getItem("n")).toBe("5");
    expect([s.length, s.key(0), s.key(9)]).toEqual([2, "n", null]);
    s.removeItem("n");
    expect(s.getItem("n")).toBeNull();
    expect(sessionStorage.length).toBe(0);
    s.clear();
    expect(s.length).toBe(0);
  });
});
