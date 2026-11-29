"use client";

import { useEffect, useState } from "react";

export type Availability = "checking" | "live" | "replay";

/**
 * Whether live agent runs are possible right now, from `/api/health`. It reports
 * "replay" when the gateway isn't configured or reachable, or the spend guard has tripped.
 */
export function useAvailability(): Availability {
  const [availability, setAvailability] = useState<Availability>("checking");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/health", { signal: controller.signal })
      .then((r) => r.json())
      .then((body: { mode?: string }) => setAvailability(body.mode === "live" ? "live" : "replay"))
      .catch(() => {
        if (!controller.signal.aborted) setAvailability("replay");
      });
    return () => controller.abort();
  }, []);

  return availability;
}
