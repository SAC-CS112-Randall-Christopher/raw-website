// Keep the public demos separate from the authenticated support workspace.
// Enable in the website build only after the approved application origin is live.
export const customerPortal = process.env.NEXT_PUBLIC_RAW_CUSTOMER_PORTAL_ENABLED === "true"
  ? "https://app.connectedfrontiers.com/portal"
  : null;
