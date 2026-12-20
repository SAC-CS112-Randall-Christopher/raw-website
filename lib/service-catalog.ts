import { formatCents } from "./launch-offer";

export type MonthlyPrice = {
  amountCents: number;
  unit: "plan" | "computer" | "user" | "website" | "application" | "site" | "server" | "block";
  minimum: number;
  from?: boolean;
};

export type RecurringOffer = {
  id: string;
  name: string;
  service: string;
  price: MonthlyPrice | null;
};

export type Offer = RecurringOffer & {
  price: MonthlyPrice;
  summary: string;
  approachTitle: string;
  approach: string;
  included: readonly string[];
  extra: string;
};

export type CorePlan = Offer & {
  computers: number;
  storageGB: number;
  historyDays: number;
  protectedData: string;
  fileTest: string;
  machineTest: string;
  report: string;
  supportHours: number;
  accounts: string;
  review: string;
};

const monthly = (amountCents: number, unit: MonthlyPrice["unit"] = "plan", minimum = 1, from = false): MonthlyPrice => ({ amountCents, unit, minimum, from });

// Extra retention is sold only with a core plan. It is not a standalone service.
export const extraBackup = {
  id: "extra-retained-backup", name: "Extra computer backup", service: "it",
  gbPerBlock: 256, price: monthly(10_00, "block"),
};
export const extraBackupRate = formatCents(extraBackup.price.amountCents) + " per " + extraBackup.gbPerBlock + " GB per month";
export const backupGB = (gb: number) => gb.toLocaleString("en-US") + " GB";

export const corePlans: readonly CorePlan[] = [
  {
    id: "it-essentials", name: "IT Essentials", service: "it", price: monthly(199_00), computers: 2,
    summary: "For an owner or small team that needs routine computer maintenance and file backups. Requested remote support is billed separately.",
    approachTitle: "When a computer or a folder needs attention",
    approach: "Chris reviews device, patch and backup exceptions each week. A quarterly file restore checks whether a file in an agreed folder can be recovered. Your summary identifies any gaps and what to do next.",
    storageGB: 1000, historyDays: 30, protectedData: "Agreed business folders on covered workstations.",
    fileTest: "Quarterly sample-file recovery.",
    machineTest: "Full-machine recovery exercises are quoted separately.",
    report: "Health and protection summary with next actions.",
    supportHours: 0, accounts: "Initial baseline for agreed accounts.",
    review: "Written recommendations in your report.",
    included: [], extra: "Requested support is billed separately.",
  },
  {
    id: "business-care", name: "Business Care", service: "it", price: monthly(449_00), computers: 5,
    summary: "For a small office or contractor that needs workstation protection and included time to ask for remote help.",
    approachTitle: "Know what came back from backup",
    approach: "Each month Chris checks a sample file from a different covered computer. The report records the result, repeated failures, growing storage use and the remote help your team requested.",
    storageGB: 2000, historyDays: 60, protectedData: "Agreed business folders on covered workstations.",
    fileTest: "Monthly sample-file recovery across rotating devices.",
    machineTest: "Full-machine recovery exercises are quoted separately.",
    report: "Health and protection summary, recovery result and support usage.",
    supportHours: 1, accounts: "Basic ongoing administration within your support allowance.",
    review: "Written recommendations in your report.",
    included: ["Review recurring failures and backup capacity growth."], extra: "Additional support is quoted or billed at agreed rates.",
  },
  {
    id: "business-plus", name: "Business Plus", service: "it", price: monthly(849_00), computers: 10,
    summary: "For a small team that needs full-machine backups of two critical PCs, a quarterly recovery exercise that alternates between them and more time for remote support.",
    approachTitle: "Prove a critical PC can be recovered",
    approach: "Choose two Windows PCs that would interrupt your business if they failed. RAW backs up the whole machine on each. Each quarter we exercise one recovery in isolation, record the result and alternate to the other PC next quarter.",
    storageGB: 5000, historyDays: 90,
    protectedData: "Off-site full-machine backups of two named critical Windows PCs, plus agreed business folders on the other covered workstations. Files are recoverable from the two machine images.",
    fileTest: "Monthly sample-file recovery across rotating devices.",
    machineTest: "One representative isolated recovery exercise per quarter, alternating the two named PCs.",
    report: "Health and protection summary, critical-system recovery status and priorities.",
    supportHours: 2, accounts: "Basic ongoing administration within your support allowance and a quarterly priorities review.",
    review: "One combined technology, access and recovery review per quarter, up to 20 minutes.",
    included: ["Review recurring failures, backup capacity growth and the readiness of critical computers.", "Priority scheduling within agreed service availability."],
    extra: "Additional support is quoted or billed at agreed rates.",
  },
];

export const specializedOffers: readonly Offer[] = [
  {
    id: "critical-workstation-recovery", name: "Critical Workstation Recovery", service: "cloud", price: monthly(129_00, "computer"),
    summary: "Add more frequent protection and a tested recovery procedure for a selected PC on a core plan.",
    approachTitle: "Two locations give you two ways back",
    approach: "A local copy can help restore a failed PC over your office network. If the office or its storage is lost, the off-site copy gives you a separate recovery path. During onboarding we document the hardware, recovery media and applications needed to bring that PC back.",
    included: [
      "Backups every four hours during the agreed operating window, with local and off-site copies.",
      "500 GB of additional retained cloud backup capacity per selected PC.",
      "Documented recovery procedure, recovery media and hardware prerequisites.",
      "Monthly protection review and quarterly recovery exercise with measured results. If it covers a named Plus PC, the applicable exercise also counts toward that plan's quarterly recovery check.",
    ],
    extra: "Local storage hardware, replacement equipment, application licenses and setup are additional. Four hours is the backup schedule. Restore time depends on the recovery conditions. Standalone critical-system protection is quoted separately.",
  },
  {
    id: "microsoft-365-identity-recovery", name: "Microsoft 365 Identity & Recovery", service: "cybersecurity", price: monthly(39_00, "user", 5),
    summary: "Look after account security, employee training and recovery of covered Microsoft 365 data together.",
    approachTitle: "Protect the sign-in and the work behind it",
    approach: "Identity monitoring helps identify suspicious account activity. Staff training addresses what to do when a message looks wrong. The quarterly restore checks that an agreed mailbox item or file can be retrieved.",
    included: [
      "Identity threat monitoring and employee security awareness training with completion review.",
      "Daily backup of covered Exchange, OneDrive, SharePoint and supported Teams data, with a 12-month recovery-history policy.",
      "Backup storage included subject to provider fair use and separate from retained storage in the workstation plans.",
      "Monthly protection and training report and quarterly sample mailbox or file restore. Onboarding identifies the users and shared sites that need coverage.",
    ],
    extra: "Microsoft productivity subscriptions, migrations, significant cleanup and exceptional recovery are additional. Entra ID configuration backup is outside this scope. Google Workspace protection is quoted separately.",
  },
  {
    id: "website-care", name: "Website Care", service: "website", price: monthly(149_00, "website"),
    summary: "Keep your website working and customer inquiries reaching the right person.",
    approachTitle: "Check the path from visitor to inbox",
    approach: "An available homepage can still have a broken enquiry form. Chris tests the contact or quote form each month and records the result. The quarterly recovery or redeployment check covers the agreed site content and database.",
    included: [
      "Managed hosting, routine maintenance and availability monitoring for one supported small-business website.",
      "Daily protection of agreed site content and database, with 25 GB of retained off-site storage and a 30-day history policy sized to the data.",
      "Monthly contact or quote form test and care summary. Quarterly recovery or redeployment check.",
    ],
    extra: "Setup, migration, website design, content changes, commerce complexity, premium plugins, domain registration, email and paid platform upgrades are separate.",
  },
  {
    id: "business-app-care", name: "Business App Care", service: "software", price: monthly(299_00, "application", 1, true),
    summary: "Keep one supported business application running and know how its data can be restored.",
    approachTitle: "Recover the application and its records together",
    approach: "A running server alone tells you little about the records inside an application. RAW uses application-aware exports, then tests the application and its data together in an isolated environment.",
    included: [
      "Agreed hosting resources, with availability and capacity monitoring.",
      "Daily application-aware exports, 100 GB retained off-site backup storage and a 30-day history policy.",
      "Weekly review of issues, monthly maintenance and reporting, and a quarterly isolated application and data restore with recovery documentation.",
    ],
    extra: "Additional applications, substantial databases or dependencies, migrations, custom development, licenses and extra capacity are quoted separately. Infrastructure snapshots alone do not cover application recovery.",
  },
  {
    id: "office-network-care", name: "Office Network Care", service: "cybersecurity", price: monthly(149_00, "site", 1, true),
    summary: "Look after the supported firewall and agreed network scope at one office.",
    approachTitle: "Keep a record of how your office connects",
    approach: "For supported FortiGate equipment, RAW records approved changes and saves the firewall configuration. Chris reviews administrator and remote access quarterly so the business knows who can connect and what is needed to recover its network.",
    included: [
      "Availability monitoring, configuration records and backups after approved changes.",
      "Weekly review of issues, planned firmware maintenance and monthly reporting.",
      "Quarterly administrator and remote-access review, plus equipment, internet provider and recovery documentation.",
    ],
    extra: "Management only. FortiGate equipment, FortiGuard and FortiCare, paid management or logging, installation, Wi-Fi and switch expansion, cabling and ISP charges are additional.",
  },
  {
    id: "standalone-managed-file-backup", name: "Standalone Managed File Backup", service: "cloud", price: monthly(39_00, "computer", 2),
    summary: "Managed file protection on computers that need backup without a core IT plan.",
    approachTitle: "Recover an earlier version of a work file",
    approach: "We confirm the files, retained capacity and off-site storage in your written quote before enrollment. We review protection and rotate a sample file recovery across devices each quarter. The service suits a business that already manages its PCs and wants help operating file backups.",
    included: [
      "Eligible-file protection with a one-year version-history policy. We verify storage requirements before accepting coverage.",
      "Protection review, a monthly summary and rotating quarterly sample-file recovery.",
      "Separate from the workstation plans' retained-capacity model. Use it in place of overlapping file protection on the same computer.",
    ],
    extra: "Standard setup applies once per newly enrolled computer. This offer covers eligible files. Full-machine protection, servers, NAS and cloud tenants are separately scoped.",
  },
];

export const offers: readonly Offer[] = [...corePlans, ...specializedOffers];

type HostingOffer = RecurringOffer & { description: string };
export const serverProtectionId = "business-server-protection";
export const setupRates = { device: 99_00, physicalServer: 199_00 } as const;
export const computerSetup = formatCents(setupRates.device) + " per computer";
export const serverSetup = formatCents(setupRates.physicalServer) + " per physical server";
export const serverOffers: readonly HostingOffer[] = [
  {
    id: serverProtectionId, name: "Business server protection", service: "cloud", price: monthly(149_00, "server", 1, true),
    description: "Physical servers only. Server backups, supported immutable storage, monitoring and documented recovery procedures.",
  },
  {
    id: "managed-linux-vm-2gb", name: "Managed Linux VM — 2 GB RAM", service: "cloud", price: monthly(149_00, "plan", 1, true),
    description: "Routine monitoring, patching and agreed backups/support.",
  },
  {
    id: "managed-linux-vm-4gb", name: "Managed Linux VM — 4 GB RAM", service: "cloud", price: monthly(179_00, "plan", 1, true),
    description: "For a larger supported workload.",
  },
  {
    id: "managed-linux-vm-8gb", name: "Managed Linux VM — 8 GB RAM", service: "cloud", price: monthly(249_00, "plan", 1, true),
    description: "For a larger supported workload.",
  },
  {
    id: "managed-custom-hosting", name: "Managed database, private AI or Windows hosting", service: "cloud", price: null,
    description: "Provider, licensing, workload and recovery requirements determine price.",
  },
];

export const hostingOffers: readonly HostingOffer[] = [
  {
    id: "light-website-hosting", name: "Light Website Hosting", service: "website", price: monthly(79_00, "plan", 1, true),
    description: "Supported site hosting and agreed basic maintenance. Website design, form tests and recovery checks are separately scoped.",
  },
  ...serverOffers,
];

export type PackageCombination = {
  id: string;
  name: string;
  service: string;
  items: readonly { id: string; quantity: number }[];
};

export const packageCombinations: readonly PackageCombination[] = [
  { id: "contractor-office", name: "Contractor Office", service: "it", items: [{ id: "business-care", quantity: 1 }, { id: "critical-workstation-recovery", quantity: 1 }, { id: "microsoft-365-identity-recovery", quantity: 5 }] },
  { id: "office-and-website-care", name: "Office and Website Care", service: "it", items: [{ id: "business-care", quantity: 1 }, { id: "website-care", quantity: 1 }] },
  { id: "managed-operations", name: "Managed Operations", service: "it", items: [{ id: "business-plus", quantity: 1 }, { id: "business-app-care", quantity: 1 }] },
];

export type QuoteOption = RecurringOffer | PackageCombination;
export const residentialPlans = [
  { id: "residential-personal", name: "Residential Personal", service: "it", price: monthly(59_00),
    includedComputers: 1, tabletInstead: true, devices: "One supported computer or tablet", backupGB: 256,
    support: "15 minutes of scheduled remote help each month", scheduling: "Standard scheduling" },
  { id: "residential-family", name: "Residential Family", service: "it", price: monthly(99_00),
    includedComputers: 2, tabletInstead: false, devices: "Two supported computers", backupGB: 512,
    support: "30 minutes of shared, scheduled remote help each month", scheduling: "Priority scheduling and a quarterly check-in within that time" },
] as const;

export const residentialSupportScope = "Extra devices share the plan’s monthly support time. Covered computers share one backup allowance.";

export const residentialExtras = [
  { id: "extraComputer", name: "Additional computer", price: monthly(39_00, "computer") },
  { id: "extraTablet", name: "Additional tablet", price: monthly(10_00) },
] as const;

export const quoteOptions: readonly QuoteOption[] = [...offers, ...hostingOffers, ...packageCombinations, ...residentialPlans];

export function quoteOptionById(id: string | null | undefined) {
  return quoteOptions.find(option => option.id === id);
}

export function offerById(id: string | null | undefined): Offer | undefined {
  return offers.find(offer => offer.id === id);
}

export function dollars(amount: number) {
  return formatCents(amount * 100);
}

export function monthlyPrice(offer: RecurringOffer): string {
  if (!offer.price) return "Custom quote";
  const { amountCents, unit, from } = offer.price;
  const suffix = unit === "plan" ? "/month" : "/" + unit + "/month";
  return (from ? "From " : "") + formatCents(amountCents) + suffix;
}

export function minimumUnits(offer: RecurringOffer) {
  const price = offer.price;
  return price && price.minimum > 1 ? price.minimum + " " + price.unit + "s minimum" : null;
}

export function monthlyMinimum(offer: RecurringOffer): string | null {
  const units = minimumUnits(offer);
  return units && offer.price ? units + " · " + formatCents(offer.price.amountCents * offer.price.minimum) + "/month minimum" : null;
}

export function storageLabel(gigabytes: number) {
  return gigabytes >= 1000 ? `${gigabytes / 1000} TB` : `${gigabytes} GB`;
}

export function computerCoverage(plan: CorePlan) {
  return plan.computers === 1 ? "1 supported desktop or laptop" : "Up to " + plan.computers + " supported computers";
}

export function retainedStorage(plan: CorePlan) {
  return storageLabel(plan.storageGB) + (plan.computers === 1 ? " retained backup" : " shared retained backup");
}

export function requestedSupport(plan: CorePlan) {
  return plan.supportHours ? plan.supportHours + (plan.supportHours === 1 ? " hour" : " hours") + " of remote support per month" : "Requested troubleshooting billed separately";
}

export const packageHref = (offer: Offer) => `/packages/${offer.id}`;
export const customPackageHref = "/build-your-plan";

export function offerContactHref(offer: QuoteOption, custom = false) {
  const query = new URLSearchParams({ service: offer.service, engagement: "ongoing", offer: offer.id });
  if (custom) query.set("custom", "yes");
  return `/contact?${query}`;
}

export const localImageScope = "Already have an external drive? Ask for a compatibility review for an encrypted full-PC backup. For eligible Windows PCs, standard setup adds no monthly service fee after we verify the drive, encryption, recovery key handling and backup configuration. Keep the drive connected for backups. Hardware costs extra, including a RAW-supplied encrypted SSD. Restore assistance follows your support agreement.";
export const backupScope = "Capacity is shared across covered computers and counts retained versions and protected data. Live storage, file sync and application storage are separate. Onboarding records the folders and computers covered, required capacity and how far back you can recover. History builds from the first successful backup. Extra computer backup is available on core plans for " + extraBackupRate + ". We agree on additional capacity or coverage before changing the scope.";
export const recoveryScope = "The backup schedule says how often we run a job. Restore time depends on available hardware, connectivity, data volume, applications and the conditions we can test. A representative recovery exercise checks one agreed scenario, and other machines remain on their scheduled checks.";
export const platformScope = "Supported Windows, Mac and Linux desktops and laptops qualify at the same plan price.";
export const includedWebProtection = "Safer browsing setup is available on eligible computers at no extra charge. Where supported, we review Quad9 DNS, phishing and download warnings, uBlock Origin Lite and Microsoft Edge Scareware Blocker with you. Existing managed settings may limit changes. Setup does not include continuous checks of every browser profile.";
export const securityScope = "Managed endpoint threat protection and scheduled security updates on covered computers.";
export const monitoringScope = "Where licensed and activated, Huntress analysts monitor enrolled computers for threats around the clock. RAW reviews alerts and coordinates follow-up during the support hours in your agreement.";
const bankLimit = (plan: CorePlan) => plan.supportHours * 3;
const planLimits = corePlans.filter(plan => plan.supportHours > 0)
  .map(plan => `${plan.name} can bank up to ${bankLimit(plan)} hours.`).join(" ");

export function rolloverScope(plan: CorePlan) {
  if (!plan.supportHours) return "";
  return `Bank 50% of each month’s unused remote support time, up to ${bankLimit(plan)} banked hours. Banked time never expires. Your current month’s allowance is separate.`;
}

// Quote illustration only. Signed allowances and month-end posting belong to the agreement.
export function monthEndCredit(plan: CorePlan, currentUsedMinutes: number, bankMinutes: number) {
  const allowance = plan.supportHours * 60;
  if (![currentUsedMinutes, bankMinutes].every(n => Number.isFinite(n) && n >= 0)) throw new RangeError("Invalid minutes");
  return Math.max(0, Math.min((allowance - currentUsedMinutes) / 2, bankLimit(plan) * 60 - bankMinutes));
}

export function rolloverDetail(plan: CorePlan) {
  if (!plan.supportHours) return "";
  const minutes = plan.supportHours * 60;
  return `We use this month’s hours first, then saved time. With a full bank, you have ${plan.supportHours + bankLimit(plan)} hours available in total. If you use 20 of your ${minutes} monthly minutes, you can save up to ${monthEndCredit(plan, 20, 0)} minutes. We credit only the room left in your bank at month-end. Saved time earns no further credit. Any excess is lost. Your monthly summary shows time earned, used and remaining.`;
}
export const supportScope = "Scheduled maintenance, reporting and the listed recovery tests are included separately from requested remote support. Incident response and recovery outside routine care use applicable support hours or an agreed additional charge.";
export const recurringScope = "We collect automated alerts, review actionable backup and outage alerts on agreed support days, and review device, update and backup exceptions each week. Care and Plus also review recurring failures and growing storage use. Plus checks critical-machine readiness. Your written agreement sets support days and response expectations.";
export const widerScope = "Servers, NAS, unsupported operating systems, database-specific protection, migrations, major remediation, equipment and larger environments are quoted for the workload. Workstation backups do not cover an entire Microsoft 365 or Google Workspace tenant.";


export const careFaqs = [
  { question: "What does ongoing IT care cover?", answer: `All core plans include monitoring, scheduled updates, managed endpoint threat protection and daily backup. ${recurringScope}` },
  { question: "Does unused support time roll over?", answer: `Yes. We credit 50% of unused monthly support once, up to three times your monthly allowance. ${planLimits} We use current hours first. Saved hours never expire. A full bank earns no more time until you use some. Prepaying leaves these limits unchanged. IT Essentials bills requested help separately. Existing agreements keep their terms.` },
  { question: "Can I customize a package?", answer: "Yes. Start with a core plan or a specialized service and tell Chris which computers, accounts, sites or applications need care. You receive a written scope and price before onboarding." },
  { question: "Can I also keep a full backup on an external drive?", answer: localImageScope },
  { question: "How do backup capacity and recovery history work?", answer: backupScope },
  { question: "How quickly can you restore a file or computer?", answer: recoveryScope },
  { question: "Do routine checks use my support hours?", answer: supportScope },
  { question: "Do workstation backups cover Microsoft 365 or Google Workspace?", answer: widerScope },
  { question: "What happens during onboarding?", answer: `Standard setup is ${computerSetup} or tablet and ${serverSetup}. Each new device is charged once, even with multiple services. Prepayment discounts apply to recurring service only. We confirm coverage and recovery requirements before setup. Migrations, repairs and hardware are quoted separately.` },
];
