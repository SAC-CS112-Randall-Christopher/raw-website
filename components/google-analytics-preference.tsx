"use client";

import { useEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import {
  chooseGoogleAnalytics,
  googleAnalyticsAvailable,
  googleAnalyticsPreference,
  subscribeToGoogleAnalyticsPreference,
  updateGoogleAnalytics,
} from "../lib/google-analytics";
import styles from "./google-analytics-preference.module.css";

export function GoogleAnalyticsPreference() {
  const pathname = usePathname();
  const preference = useSyncExternalStore(
    subscribeToGoogleAnalyticsPreference,
    () => googleAnalyticsAvailable() ? googleAnalyticsPreference() : "unavailable",
    () => "unavailable",
  );

  useEffect(() => {
    updateGoogleAnalytics();
  }, [pathname, preference]);

  if (preference === "unavailable") return null;

  return (
    <div className={styles.preference} role="group" aria-label="Google Analytics preference">
      <p role="status">Google Analytics is {preference === "allowed" ? "on" : "off"}.</p>
      {preference === "unselected" && <p>Allow optional cookies to help RAW measure what brings visitors to the site.</p>}
      <div className={styles.actions}>
        {preference !== "allowed" && <button onClick={() => chooseGoogleAnalytics("allowed")}>Allow Google Analytics</button>}
        {preference !== "declined" && <button onClick={() => chooseGoogleAnalytics("declined")}>Keep Google Analytics off</button>}
      </div>
    </div>
  );
}
