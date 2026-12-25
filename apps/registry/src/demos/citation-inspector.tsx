"use client";

import { CitationInspector, type CitationSource } from "@/registry/spanrail/citation-inspector/citation-inspector";

/** A source whose cited span is found by its text, so the offsets can never drift. */
const source = (id: string, title: string, text: string, span: string, url?: string): CitationSource => {
  const spanStart = text.indexOf(span);
  return { id, title, text, url, spanStart, spanEnd: spanStart + span.length };
};

const SOURCES = [
  source("order", "Order ord_1042", "Status: delivered. Total: $480.00. Customer reported the item damaged on arrival.", "Customer reported the item damaged on arrival"),
  source("policy", "Refund policy v3", "All refunds over $250 need manager approval before processing.", "refunds over $250 need manager approval", "https://example.com/refund-policy"),
  source("window", "Returns window", "Damaged items can be refunded in full within 30 days of delivery.", "refunded in full within 30 days"),
];

export default function CitationDemo() {
  return (
    <div className="space-y-3">
      <p className="ml-auto w-fit rounded-2xl rounded-br-md bg-subtle px-4 py-2.5 text-[14px]">Can we refund ord_1042?</p>
      <div className="rounded-2xl rounded-bl-md border border-line bg-canvas p-4">
        <CitationInspector
          segments={[
            { text: "Yes. It arrived damaged,", sourceId: "order" },
            { text: " inside the 30-day window.", sourceId: "window" },
            { text: " At $480, a manager signs off.", sourceId: "policy" },
          ]}
          sources={SOURCES}
        />
      </div>
    </div>
  );
}
