import type { ShotKey } from "./copy/types";

/**
 * Product exhibits. Prefer a real synthetic capture. Until one exists, render a labelled empty frame.
 * Do not invent dashboards. Do not use dark comps as page backgrounds.
 */
export const shotRatios = { wide: "16 / 9", standard: "4 / 3" } as const;

export type Shot = {
  ratio: keyof typeof shotRatios;
  view: string;
  alt: string;
  caption: string;
  /** Real capture or honest product crop in public/marketing/. Absent = empty frame. */
  src?: string;
  width?: number;
  height?: number;
};

export const shots: Record<ShotKey, Shot> = {
  workspaceEditor: {
    ratio: "wide",
    view: "Workspace editor",
    alt: "Example workspace editor with synthetic data",
    caption: "Example workspace. Availability depends on successful provisioning. Synthetic data, not a live national system.",
  },
  workspaceModes: {
    ratio: "wide",
    view: "Workspace",
    alt: "Example sandbox workspace surface",
    caption: "Example workspace. Availability depends on successful provisioning. Synthetic data, not a live national system.",
  },
  observationDeck: {
    ratio: "standard",
    view: "Observation Deck",
    alt: "Example Observation Deck review surface",
    caption: "Example screen. Synthetic data, not a live national system. No fabricated case counts.",
  },
  supervisorDeck: {
    ratio: "standard",
    view: "Observation Deck",
    alt: "Example supervisor review surface",
    caption: "Example screen. Synthetic data, not a live national system. No fabricated case counts.",
  },
  dataNotebook: {
    ratio: "standard",
    view: "Synthetic data",
    alt: "Example synthetic data view",
    caption: "Example screen. Synthetic data, not a live national system.",
  },
};
