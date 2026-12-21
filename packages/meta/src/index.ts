import { z } from "zod";

export interface KeyBinding {
  keys: string;
  action: string;
}

export interface ContrastPair {
  fg: string;
  bg: string;
  kind: "text" | "ui";
}

export interface ComponentMeta<P extends z.ZodObject = z.ZodObject> {
  /** Registry item name, e.g. "approval-gate". Must match registry.json. */
  name: string;
  /** Exported React component name, e.g. "ApprovalGate". */
  component: string;
  title: string;
  purpose: string;
  whenToUse: string[];
  whenNotToUse: string[];
  /** Serializable props only. Callbacks are listed in `callbacks`. */
  props: P;
  /** Callback/slot props that cannot be expressed in the schema. */
  callbacks: string[];
  /** Subset of `callbacks` that may be omitted. All others are required. */
  optionalCallbacks?: string[];
  /** Search terms used by suggest_component, in addition to the text fields. */
  keywords: string[];
  a11y: {
    pattern: string;
    keyboard: KeyBinding[];
    focus: string;
    contrast: ContrastPair[];
  };
  examples: {
    valid: { title: string; code: string }[];
    invalid: { code: string; why: string }[];
  };
  /** Semantic token names (without leading --) the component reads. */
  tokens: string[];
  dependencies: string[];
  registryDependencies: string[];
}

/** Identity helper that keeps the literal types and validates the contract at load time. */
export function defineComponentMeta<P extends z.ZodObject>(meta: ComponentMeta<P>): ComponentMeta<P> {
  if (!/^[a-z][a-z0-9-]*$/.test(meta.name)) throw new Error(`Invalid meta name: ${meta.name}`);
  if (meta.examples.valid.length === 0) throw new Error(`${meta.name}: needs at least one valid example`);
  if (meta.a11y.keyboard.length === 0) throw new Error(`${meta.name}: needs keyboard documentation`);
  return meta;
}

/** JSON Schema for a component's props, as served to agents. */
export function propsJsonSchema(meta: ComponentMeta): Record<string, unknown> {
  return z.toJSONSchema(meta.props, { unrepresentable: "any" }) as Record<string, unknown>;
}
