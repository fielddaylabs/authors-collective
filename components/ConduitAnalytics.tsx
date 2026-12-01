"use client";

import { createConduit } from "@fielddaylabs/conduit-sdk";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useMemo } from "react";

const appKey = process.env.NEXT_PUBLIC_CONDUIT_APP_KEY;

export default function ConduitAnalytics() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const client = useMemo(
    () => (appKey ? createConduit({ appKey, respectDoNotTrack: true }) : null),
    [],
  );

  const search = searchParams.toString();

  useEffect(() => {
    if (!client) return;

    const path = `${pathname}${search ? `?${search}` : ""}`;
    void client.pageView({ path }).catch(() => undefined);
  }, [client, pathname, search]);

  return null;
}
