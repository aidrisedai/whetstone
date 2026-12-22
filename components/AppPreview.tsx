import { useMemo } from "react";
import { previewDoc } from "@/lib/preview";

/** Runs the student's generated app, isolated from Whetstone's own origin. */
export function AppPreview({ title, code, className }: { title: string; code: string; className: string }) {
  const doc = useMemo(() => previewDoc(code), [code]);
  // allow-forms: without it the browser never fires `submit`, so any app built
  // around a <form> looks dead. Never add allow-same-origin: this code is untrusted.
  return <iframe title={title} sandbox="allow-scripts allow-forms" srcDoc={doc} className={className} />;
}
