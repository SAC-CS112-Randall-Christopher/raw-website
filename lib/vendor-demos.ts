export const vendorDemos = [
  {
    id: "huntress",
    vendor: "Huntress",
    title: "What happens after a security alert?",
    videoId: "FiGnykYVkQE",
    start: 574,
    description: "Jump to the incident and remediation chapter to see how an investigation is documented and what responders do next.",
    rawRole: "RAW sets up coverage for supported computers. Huntress investigates threats on enrolled devices around the clock, and RAW coordinates follow-up during agreed support hours.",
    service: { href: "/cybersecurity", label: "Explore endpoint security" },
    tour: "https://tour.huntress.com/share/stut8x6fkiyn",
  },
  {
    id: "veeam",
    vendor: "Veeam",
    title: "Recover a file from a backup",
    videoId: "D-64xfl4b18",
    description: "See how a technician chooses a restore point and recovers selected files and folders. Veeam demonstrates the process on a virtual machine.",
    rawRole: "RAW helps decide what to back up, how long to keep copies and what to verify in a restore test.",
    service: { href: "/cloud-backups", label: "Explore backup and recovery" },
  },
  {
    id: "level",
    vendor: "Level.io",
    title: "See how remote IT support works",
    videoId: "TMtvQD1nUS4",
    start: 66,
    description: "Start at remote control to see what a support session looks like. Later chapters show device updates and monitoring alerts.",
    rawRole: "RAW uses Level to monitor enrolled computers, schedule updates and provide authorized remote help.",
    service: { href: "/it-services", label: "Explore managed IT support" },
  },
  {
    id: "fortinet",
    vendor: "Fortinet",
    title: "See how an office network comes together",
    videoId: "1yBEK7Eb_i8",
    description: "A Fortinet engineer sets up and manages several devices from one FortiGate firewall in a remote-site lab.",
    rawRole: "RAW helps choose, configure and maintain a firewall for your office and plan who can access the network.",
    service: { href: "/cybersecurity", label: "Explore office network security" },
  },
] as const;

export type VendorDemoId = typeof vendorDemos[number]["id"];

export function vendorDemoId(value: unknown): VendorDemoId | null {
  return vendorDemos.find(demo => demo.id === value)?.id ?? null;
}
