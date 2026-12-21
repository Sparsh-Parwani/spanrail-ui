"use client";

import { useState } from "react";
import { OptimisticToaster, useOptimisticAction } from "@/registry/spanrail/optimistic-toast/optimistic-toast";
import { wait, btn } from "./shared";

export default function OptimisticDemo() {
  const [archived, setArchived] = useState(false);
  const [inject, setInject] = useState(false);
  const { optimistic, run, pending } = useOptimisticAction(archived, (_s: boolean, next: boolean) => next);
  return (
    <div className="space-y-3">
      <OptimisticToaster />
      <label className="flex min-h-11 items-center gap-2 text-[13px]">
        <input type="checkbox" className="size-5" checked={inject} onChange={(e) => setInject(e.target.checked)} />
        Inject server failure
      </label>
      <div className="flex items-center gap-3 rounded-lg border border-line bg-surface p-3">
        <span className="font-mono text-[13px]">trace_9f21</span>
        <span className="text-[13px]" data-testid="optimistic-status">
          {optimistic ? "Archived" : "Active"}
          {pending ? " (saving)" : ""}
        </span>
        <button
          type="button"
          className={`${btn} ml-auto`}
          onClick={() =>
            void run(!optimistic, async (next) => (await wait(800), setArchived(next)), {
              successMessage: optimistic ? "Trace restored" : "Trace archived",
              failureMessage: "Could not update trace",
              failureInjection: inject,
            })
          }
        >
          {optimistic ? "Restore" : "Archive"}
        </button>
      </div>
    </div>
  );
}
