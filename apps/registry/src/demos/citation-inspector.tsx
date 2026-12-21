"use client";

import { CitationInspector } from "@/registry/spanrail/citation-inspector/citation-inspector";

const TEXT = "All refunds over $250 need manager approval before processing.";
export default function CitationDemo() {
  return (
    <CitationInspector
      segments={[
        { text: "Large refunds need sign-off", sourceId: "policy" },
        { text: " and every decision is logged", sourceId: "audit" },
        { text: "." },
      ]}
      sources={[
        { id: "policy", title: "Refund policy v3", url: "https://example.com/refund-policy", text: TEXT, spanStart: 4, spanEnd: 43 },
        { id: "audit", title: "Audit rules", text: "Every approval decision is written to the audit log.", spanStart: 0, spanEnd: 52 },
      ]}
    />
  );
}
