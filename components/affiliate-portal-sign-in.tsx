"use client";

import { useEffect, useState } from "react";
import { siteUrl } from "../lib/discovery";

export function useAffiliatePortalEnabled() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    const pending = new AbortController();
    fetch("/api/affiliate-portal/status", { credentials: "omit", signal: pending.signal })
      .then(response => response.ok ? response.json() : null)
      .then(result => { if (result?.enabled === true) setEnabled(true); })
      .catch(() => { /* The contact form can still load without portal status. */ });
    return () => pending.abort();
  }, []);
  return enabled;
}

export function AffiliatePortalSignIn() {
  if (!useAffiliatePortalEnabled()) return null;
  return <p><a href={siteUrl + "/portal"}>Already an affiliate? Sign in with Google</a></p>;
}
