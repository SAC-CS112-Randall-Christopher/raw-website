import { launchOffer } from "../../lib/launch-offer";
import { backupScope, computerCoverage, corePlans, monthlyPrice, recoveryScope, supportScope } from "../../lib/service-catalog";

export const itCareGuides = {
  guestWifi: {
    slug: "business-guest-wifi-checklist",
    date: "2026-12-27",
    category: "Networks and Wi-Fi",
    title: "Small Business Guest Wi-Fi Checklist",
    description: "Give visitors internet access without exposing business devices. Use a simple network inventory and test both allowed and blocked connections before accepting a Wi-Fi setup.",
    sections: [],
    next: { href: "/it-services", label: "Explore office Wi-Fi and network support" },
  },
  externalSharing: {
    slug: "external-file-sharing-checklist",
    date: "2026-12-20",
    dateModified: "2026-12-27",
    category: "Cloud files and access",
    title: "External File Sharing Checklist for Small Businesses",
    description: "Share files with an outside accountant or vendor without exposing the whole folder. Check guest access, verify what opens and plan how to remove it.",
    sections: [],
    next: { href: "/microsoft-365-google-workspace", label: "Explore Microsoft 365 and Google Workspace support" },
  },
  offboarding: {
    slug: "microsoft-365-employee-offboarding-checklist",
    date: "2026-12-13",
    dateModified: "2026-12-20",
    category: "Microsoft 365 and IT support",
    title: "Microsoft 365 Employee Offboarding Checklist for Small Businesses",
    description: "Plan a Microsoft 365 offboarding that blocks former access while preserving business email, active work and the right people’s access to shared files.",
    sections: [],
    next: { href: "/it-services", label: "Explore small-business IT support" },
  },
  emailHandoff: {
    slug: "business-email-domain-handoff-checklist",
    date: "2026-12-06",
    dateModified: "2026-12-13",
    category: "Business email and IT support",
    title: "Business Email and Domain Handoff Checklist",
    description: "Before changing IT providers, prove who controls your domain, DNS and business email, then test the office workflow that must keep working.",
    sections: [],
    next: { href: "/it-services", label: "Explore small-business IT support" },
  },
  plans: {
    slug: "small-business-it-support-plans",
    date: "2026-12-05",
    dateModified: "2026-12-07",
    category: "IT support",
    title: "How to choose a small-business IT support plan",
    description: "Compare support hours, computer coverage, backup history and onboarding before choosing ongoing IT care.",
    sections: [
      { title: "List the computers and accounts you rely on", text: "Count supported Windows, Mac and Linux computers and name the staff, shared accounts and critical computers the business cannot easily work without. Keep a separate list for servers, NAS and cloud accounts." },
      { title: "Separate regular care from a support request", text: supportScope },
      { title: "Compare plans against your actual work", text: corePlans.map(plan => `${plan.name} · ${computerCoverage(plan)} at ${monthlyPrice(plan)}. ${plan.fileTest}`).join(" ") + " " + launchOffer.savings },
      { title: "Decide what to verify during onboarding", text: "Agree on supported devices, protected data, account access, recovery checks, reporting, and how and when support requests are handled. Confirm which equipment, licenses, extra work and larger environments require a separate quote." },
    ],
    next: { href: "/pricing#billing-term", label: launchOffer.compare },
  },
  recovery: {
    slug: "backup-recovery-checks",
    date: "2026-12-05",
    category: "Backup and recovery",
    title: "What a small-business backup recovery check should prove",
    description: "Know what was protected, how far back you can recover, and what a tested restore actually proves.",
    sections: [
      { title: "Write down what you need back", text: "Pick an agreed folder, mailbox, workstation or application. Identify who needs the information, how long the business can operate without it and what else must work for the restored data to be useful." },
      { title: "Check the history before you need it", text: backupScope },
      { title: "Restore to a safe location and confirm the result", text: "Restore a representative file or agreed system in a separate location and verify it opens or runs as intended. Record the source, restored date, access needed, time taken and any gaps. A sampled file test and a full-machine exercise answer different questions." },
      { title: "Use the result to plan the next check", text: recoveryScope },
    ],
    next: { href: "/cloud-backups", label: "Explore cloud and backup care" },
  },
} as const;

export type ItCareGuide = typeof itCareGuides[keyof typeof itCareGuides];
