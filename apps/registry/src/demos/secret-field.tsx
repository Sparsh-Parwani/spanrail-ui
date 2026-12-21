"use client";

import { useState } from "react";
import { SecretField } from "@/registry/spanrail/secret-field/secret-field";
import { btn } from "./shared";

export default function SecretDemo() {
  const [key, setKey] = useState<string | null>(null);
  const [created, setCreated] = useState(false);
  const create = () => {
    const bytes = crypto.getRandomValues(new Uint8Array(18));
    setKey("sr_live_" + [...bytes].map((b) => b.toString(36).padStart(2, "0")).join("").slice(0, 28));
    setCreated(true);
  };
  return (
    <div className="space-y-3">
      <button type="button" className={btn} onClick={create}>
        Create demo key
      </button>
      {created ? (
        <SecretField label="New API key" secret={key} prefix="sr_live_" last4={key?.slice(-4) ?? "????"} onDismiss={() => setKey(null)} />
      ) : (
        <p className="text-[13px] text-ink-secondary">Keys are random and exist only in this tab.</p>
      )}
    </div>
  );
}
