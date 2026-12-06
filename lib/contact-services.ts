export const contactServiceOptions = [
  { value: "IT Setup & Support", label: "IT Setup & Support" },
  { value: "AI Setup & Training", label: "AI Setup & Training" },
  { value: "Cloud & Backups", label: "Cloud & Backups" },
  { value: "Business Software", label: "Business Software" },
  { value: "Website Design", label: "Website Design" },
  { value: "Cybersecurity", label: "Cybersecurity" },
  { value: "GIS or field operations", label: "GIS or field operations" },
  { value: "Small automation pilot", label: "Reporting or a recurring task" },
  { value: "Connected Frontiers workspace setup", label: "Connected Frontiers workspace setup" },
  { value: "Not sure yet", label: "Not sure yet" },
] as const;

const linkedServices: Readonly<Record<string, string>> = {
  it: "IT Setup & Support",
  ai: "AI Setup & Training",
  cloud: "Cloud & Backups",
  software: "Business Software",
  website: "Website Design",
  cybersecurity: "Cybersecurity",
  gis: "GIS or field operations",
  automation: "Small automation pilot",
};

// Only a known service link can select a form value. Other query text is ignored.
export function contactServiceValue(search: string): string {
  const service = new URLSearchParams(search).get("service");
  return service && Object.hasOwn(linkedServices, service) ? linkedServices[service] : "";
}
