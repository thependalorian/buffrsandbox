"use client";

import { useEffect, useState } from "react";
import { useApi } from "./api";

/** True when the demo innovator persona lacks an ACTIVE innovator profile. */
export function useInnovatorProfileMissing(): boolean {
  const { fetchApi, orgId, persona } = useApi();
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (persona !== "INNOVATOR") {
      setMissing(false);
      return;
    }
    void fetchApi(`/identity/orgs/${orgId}/innovator-profile`).then((r) => {
      if (r.status === 404) {
        setMissing(true);
        return;
      }
      if (!r.ok) {
        setMissing(false);
        return;
      }
      const status = String((r.data as { status?: string }).status || "");
      setMissing(status !== "ACTIVE");
    });
  }, [fetchApi, orgId, persona]);

  return missing;
}
