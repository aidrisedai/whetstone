import type { CodeBeat, ImageAttachment } from "./types";

let counter = 0;
/** Small unique id for messages (stable within a session). */
export function uid(prefix = "m"): string {
  counter += 1;
  return `${prefix}_${Date.now().toString(36)}_${counter.toString(36)}`;
}

/** Concatenate beats (in order) into the full source file. */
export function assembleBeats(beats: CodeBeat[]): string {
  return beats.map((b) => b.code).join("");
}

/** Assemble only the beats up to and including `index` — the file "so far". */
export function assembleBeatsUpTo(beats: CodeBeat[], index: number): string {
  return beats
    .slice(0, index + 1)
    .map((b) => b.code)
    .join("");
}

/** A reassembled beat lesson is usable only if it forms a real HTML document. */
export function beatsFormValidDoc(beats: CodeBeat[]): boolean {
  const full = assembleBeats(beats).trim();
  return (
    full.length > 0 &&
    /<!DOCTYPE html/i.test(full.slice(0, 200)) &&
    /<\/html>\s*$/i.test(full) &&
    full.includes("<body")
  );
}

/** Longest edge we send. Sketches and screenshots stay readable at this size. */
export const MAX_IMAGE_EDGE = 1568;

/** Scale dimensions down (never up) so the longest edge fits `max`. */
export function fitWithin(width: number, height: number, max = MAX_IMAGE_EDGE): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/**
 * Turn an uploaded image into a small JPEG attachment. The whole history,
 * images included, is resent every turn, so a raw phone photo or a format
 * Claude rejects (SVG, BMP, HEIC…) would fail this turn and every later one.
 * Rejects if the browser can't decode the file.
 */
export async function fileToAttachment(file: File): Promise<ImageAttachment> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    // An SVG without intrinsic dimensions reports 0×0.
    const { width, height } = fitWithin(img.naturalWidth || 1024, img.naturalHeight || 1024);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    // JPEG has no alpha; without this, transparent areas turn black.
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    return { mediaType: "image/jpeg", data: dataUrl.slice(dataUrl.indexOf(",") + 1), name: file.name };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* falls through */
  }
  return false;
}

/** Strip any stray markdown code fences the model may have wrapped the HTML in. */
export function cleanGeneratedHtml(text: string): string {
  let t = (text ?? "").trim();
  t = t.replace(/^```[a-zA-Z]*\s*/, "").replace(/\s*```$/, "");
  return t.trim();
}

/**
 * Apply find-and-replace edits to the current app, in order, each on the first
 * exact match. Returns the new code and how many edits actually landed (0 means
 * the caller should fall back to a full rebuild).
 */
export function applyEdits(
  code: string,
  edits: { find: string; replace: string }[],
): { code: string; applied: number } {
  let out = code;
  let applied = 0;
  for (const e of edits) {
    if (!e || typeof e.find !== "string" || typeof e.replace !== "string" || e.find.length === 0) {
      continue;
    }
    const idx = out.indexOf(e.find);
    if (idx === -1) continue;
    out = out.slice(0, idx) + e.replace + out.slice(idx + e.find.length);
    applied += 1;
  }
  return { code: out, applied };
}

/** Trigger a client-side download of text content (e.g. the built HTML). */
export function downloadText(filename: string, text: string, type = "text/html"): void {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
