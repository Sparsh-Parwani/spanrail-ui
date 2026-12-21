// Each contract lives next to its component so the two cannot drift (a compile-time test in every
// component enforces it), and the registry ships the meta file. catalog.test.ts fails if a component
// folder exists without an entry below, so the relative imports cannot silently go stale.
import { propsJsonSchema, type ComponentMeta } from "@spanrail/meta";
import { approvalGateMeta } from "../../../apps/registry/registry/spanrail/approval-gate/approval-gate.meta";
import { autonomySliderMeta } from "../../../apps/registry/registry/spanrail/autonomy-slider/autonomy-slider.meta";
import { citationInspectorMeta } from "../../../apps/registry/registry/spanrail/citation-inspector/citation-inspector.meta";
import { optimisticToastMeta } from "../../../apps/registry/registry/spanrail/optimistic-toast/optimistic-toast.meta";
import { secretFieldMeta } from "../../../apps/registry/registry/spanrail/secret-field/secret-field.meta";
import { streamingFormMeta } from "../../../apps/registry/registry/spanrail/streaming-form/streaming-form.meta";
import { toolWaterfallMeta } from "../../../apps/registry/registry/spanrail/tool-waterfall/tool-waterfall.meta";
import { triageBarMeta } from "../../../apps/registry/registry/spanrail/triage-bar/triage-bar.meta";

export type { ComponentMeta };
export { propsJsonSchema };

/** Every component contract. Order here is the order shown in docs and llms.txt. */
export const catalog: ComponentMeta[] = [
  approvalGateMeta,
  triageBarMeta,
  toolWaterfallMeta,
  streamingFormMeta,
  citationInspectorMeta,
  autonomySliderMeta,
  secretFieldMeta,
  optimisticToastMeta,
] as unknown as ComponentMeta[];

export function findComponent(name: string): ComponentMeta | undefined {
  const n = name.trim().toLowerCase();
  return catalog.find((c) => c.name === n || c.component.toLowerCase() === n);
}

export const REGISTRY_NAMESPACE = "@spanrail";

export function installCommand(name: string): string {
  return `npx shadcn@latest add ${REGISTRY_NAMESPACE}/${name}`;
}
