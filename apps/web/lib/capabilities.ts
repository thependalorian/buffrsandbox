// Capability-filtered navigation (Buffr Sandbox Frontend Experience Spec §7.7).
//
// The capability list shown to the browser is for presentation only. The
// server enforces permissions independently for all loaders, actions, API
// endpoints and file operations. Never accept a client-provided capability
// as authority.

export type Capability =
  | "application.read"
  | "application.create"
  | "experiment.read"
  | "experiment.manage"
  | "workspace.request"
  | "evidence.submit"
  | "review.read"
  | "review.recommend"
  | "decision.record"
  | "platform.ops.read";

export interface NavigationItem {
  label: string;
  href: string;
  required?: readonly Capability[];
}

export function visibleNavigation<T extends NavigationItem>(
  items: readonly T[],
  capabilities: ReadonlySet<Capability>,
): T[] {
  return items.filter((item) =>
    (item.required ?? []).every((capability) => capabilities.has(capability)),
  );
}

// Map the demo persona switcher onto a capability set. This is a presentation
// convenience for the demo shell; real sessions come from the backend.
export function capabilitiesForPersona(persona: string): Set<Capability> {
  const base: Capability[] = ["application.read", "experiment.read"];
  switch (persona) {
    case "OPERATOR":
      return new Set<Capability>([
        ...base,
        "application.create",
        "experiment.manage",
        "workspace.request",
        "evidence.submit",
        "review.read",
        "review.recommend",
        "decision.record",
        "platform.ops.read",
      ]);
    case "HOST":
      return new Set<Capability>([
        ...base,
        "application.create",
        "experiment.manage",
        "workspace.request",
        "evidence.submit",
        "review.read",
      ]);
    case "REGULATOR":
      return new Set<Capability>([
        ...base,
        "review.read",
        "review.recommend",
        "decision.record",
      ]);
    case "VENDOR":
      return new Set<Capability>([...base, "application.read"]);
    default:
      return new Set<Capability>([
        ...base,
        "application.create",
        "workspace.request",
        "evidence.submit",
      ]);
  }
}