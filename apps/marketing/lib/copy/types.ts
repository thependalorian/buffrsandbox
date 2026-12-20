import type { IconName } from "../../components/marketing/icons";

export type LinkItem = { label: string; href: string };

/** Product exhibit slot. Empty frame until a synthetic capture exists. */
export type ShotKey =
  | "workspaceEditor"
  | "workspaceModes"
  | "observationDeck"
  | "supervisorDeck"
  | "dataNotebook";

/** Diagrams drawn in code. A path is the test-path line with plain-language steps. */
export type PathKey = "home" | "journey" | "payments" | "review" | "apply" | "sandboxes" | "dpi" | "world";

export type Visual =
  | { kind: "exhibit"; key: ShotKey }
  | { kind: "path"; key: PathKey }
  | { kind: "map" }
  | { kind: "layers" }
  | { kind: "flow"; key: "consent" | "rail" };

/** One capability: a title, one line, and a boundary only when one is needed. */
type Row = { icon: IconName; title: string; line: string; boundary?: string };

type Panel = { id?: string; icon: IconName; title: string; line: string; link: LinkItem };

type Faq = { question: string; answer: string };

/** One section of a page. The renderer lays the parts out in a fixed order. */
export type Section = {
  id?: string;
  eyebrow?: string;
  title: string;
  body?: string;
  /** Extra paragraphs after body, for long-form pages such as About. */
  paragraphs?: string[];
  links?: LinkItem[];
  visual?: Visual;
  rows?: Row[];
  panels?: Panel[];
  checks?: string[];
  faq?: Faq[];
  callouts?: string[];
  tone?: "default" | "soft";
};

export type PageContent = {
  path: string;
  title: string;
  description: string;
  eyebrow: string;
  headline: string;
  introduction: string;
  primary: LinkItem;
  secondary?: LinkItem;
  boundary: string;
  visual?: Visual;
  sections: Section[];
  closing?: { title: string; body?: string; primary: LinkItem; secondary?: LinkItem };
};

type PathStep = {
  title: string;
  body: string;
  icon: IconName;
  human?: boolean;
  id?: string;
};

export type PathContent = {
  label: string;
  caption: string;
  steps: PathStep[];
};
