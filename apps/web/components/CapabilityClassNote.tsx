"use client";

import { useEffect, useState } from "react";
import { useApi } from "../lib/api";
import { Callout } from "./ui";

type Entry = { code: string; capability_sentence: string; class_label: string | null; class_code: string };

/** A note on a module's page that says what class the capability register gives it (a simulated service, a fixed example and so on) and what it is. Shows nothing when the register has no entry or does not answer. */
export function CapabilityClassNote({ code }: { code: string }) {
  const { fetchApi } = useApi();
  const [entry, setEntry] = useState<Entry | null>(null);
  useEffect(() => {
    let live = true;
    fetchApi("/regulators/capability-register").then((r) => {
      if (!live || !r.ok) return;
      const found = ((r.data as { capabilities?: Entry[] }).capabilities ?? []).find((c) => c.code === code);
      setEntry(found ?? null);
    });
    return () => {
      live = false;
    };
  }, [fetchApi, code]);
  if (!entry) return null;
  return (
    <Callout title={entry.class_label ?? entry.class_code} tone="warn">
      {entry.capability_sentence}
    </Callout>
  );
}
