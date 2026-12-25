"use client";

import { useState } from "react";
import { SecretField } from "@/registry/spanrail/secret-field/secret-field";
import { btn } from "./shared";

const newKey = () => "sr_live_" + [...crypto.getRandomValues(new Uint8Array(18))].map((b) => b.toString(36).padStart(2, "0")).join("").slice(0, 28);

/** `compact` opens with a key just created, which is the state the component exists for. Browser only: the key is random. */
export default function SecretDemo({ compact = false }: { compact?: boolean }) {
  const [key, setKey] = useState<string | null>(() => (compact ? newKey() : null));
  // Counts the keys made, so each one gets a fresh field.
  const [created, setCreated] = useState(compact ? 1 : 0);
  return (
    <div className="space-y-3">
      {compact && key ? null : (
        <button
          type="button"
          className={btn}
          onClick={() => {
            setKey(newKey());
            setCreated((n) => n + 1);
          }}
        >
          Create demo key
        </button>
      )}
      {created ? (
        <SecretField key={created} label="New API key" secret={key} prefix="sr_live_" last4={key?.slice(-4) ?? "????"} onDismiss={() => setKey(null)} />
      ) : (
        <p className="text-[13px] text-ink-secondary">Keys are random and exist only in this tab.</p>
      )}
    </div>
  );
}
