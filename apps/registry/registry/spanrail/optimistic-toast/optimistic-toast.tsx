"use client";

import { useCallback, useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { toast, Toaster } from "sonner";

export interface OptimisticToasterProps {
  position?: "top-right" | "top-center" | "bottom-right" | "bottom-center";
  /** Milliseconds a toast stays. Errors stay twice as long. */
  duration?: number;
}

/** Sonner toaster themed with Spanrail tokens. Mount once near the root. */
export function OptimisticToaster({ position = "bottom-right", duration = 4000 }: OptimisticToasterProps) {
  return (
    <Toaster
      position={position}
      duration={duration}
      toastOptions={{
        style: {
          background: "var(--bg-raised)",
          color: "var(--ink-primary)",
          border: "1px solid var(--border-hover)",
          fontFamily: "inherit",
        },
      }}
    />
  );
}

export interface RunOptions {
  successMessage: string;
  /** Prefix shown before the reason, e.g. "Could not archive trace". */
  failureMessage: string;
  /** Force this call to fail after the optimistic update, to demo and test the rollback path. */
  failureInjection?: boolean;
  /** Simulated server latency before an injected failure, so the optimistic state is visible first. Default 500. */
  failureDelayMs?: number;
  /** Server-confirmed rollback hook: runs after the optimistic state has been reverted. */
  onRollback?: (error: Error) => void;
}

/**
 * Optimistic mutation with automatic rollback.
 *
 * `state` is the server-confirmed value. `optimistic` is what to render: it reflects `action`
 * immediately and reverts to `state` as soon as `commit` rejects. Failures raise a toast with Retry.
 */
export function useOptimisticAction<S, A>(state: S, reduce: (current: S, action: A) => S) {
  const [optimistic, applyOptimistic] = useOptimistic(state, reduce);
  const [pending, startTransition] = useTransition();
  const [lastError, setLastError] = useState<string | null>(null);
  const reduceRef = useRef(applyOptimistic);
  useEffect(() => {
    reduceRef.current = applyOptimistic;
  });

  const run = useCallback((action: A, commit: (action: A) => Promise<void>, opts: RunOptions): Promise<boolean> => {
    // Named inner function so the Retry action can re-enter it.
    function attempt(o: RunOptions): Promise<boolean> {
      return new Promise((resolve) => {
        startTransition(async () => {
          reduceRef.current(action);
          try {
            if (o.failureInjection) {
              await new Promise((r) => setTimeout(r, o.failureDelayMs ?? 500));
              throw new Error("Injected failure");
            }
            await commit(action);
            setLastError(null);
            toast.success(o.successMessage);
            resolve(true);
          } catch (e) {
            const error = e instanceof Error ? e : new Error(String(e));
            setLastError(error.message);
            // The optimistic layer reverts when this transition settles.
            toast.error(`${o.failureMessage}: ${error.message}. Change rolled back.`, {
              duration: 8000,
              action: { label: "Retry", onClick: () => void attempt({ ...o, failureInjection: false }) },
            });
            o.onRollback?.(error);
            resolve(false);
          }
        });
      });
    }
    return attempt(opts);
  }, []);

  return { optimistic, run, pending, lastError };
}
