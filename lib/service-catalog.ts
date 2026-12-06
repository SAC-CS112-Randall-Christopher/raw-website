export type MonthlyPrice = {
  amount: number;
  unit: "plan" | "computer" | "user" | "website" | "application" | "site";
  minimum: number;
  from?: boolean;
};

export type Offer = {
  id: string;
  name: string;
  service: string;
  price: MonthlyPrice;
  summary: string;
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
  onboarding: number;
};

export const currency = "USD";
const monthly = (amount: number, unit: MonthlyPrice["unit"] = "plan", minimum = 1, from = false): MonthlyPrice => ({ amount, unit, minimum, from });

export const corePlans: readonly CorePlan[] = [
  {
    id: "it-essentials", name: "IT Essentials", service: "it", price: monthly(199), computers: 2,
    summary: "For a very small business that needs its computers maintained and business files protected.",
    storageGB: 250, historyDays: 30, protectedData: "Agreed business folders on covered workstations.",
    fileTest: "Quarterly sample-file recovery.",
    machineTest: "Full-machine recovery exercises are quoted separately.",
    report: "Health and protection summary with next actions.",
    supportHours: 0, accounts: "Initial baseline for agreed accounts.",
    review: "Written recommendations in your report.", onboarding: 299,
    included: [], extra: "Requested support is billed separately.",
  },
  {
    id: "business-care", name: "Business Care", service: "it", price: monthly(499), computers: 5,
    summary: "For a small office or contractor that needs ongoing protection and time for day-to-day support.",
    storageGB: 1000, historyDays: 60, protectedData: "Agreed business folders on covered workstations.",
    fileTest: "Monthly sample-file recovery across rotating devices.",
    machineTest: "Full-machine recovery exercises are quoted separately.",
    report: "Health and protection summary, recovery result and support usage.",
    supportHours: 1, accounts: "Basic ongoing administration within your support allowance.",
    review: "Written recommendations in your report.", onboarding: 599,
    included: ["Review recurring failures and backup capacity growth."], extra: "Additional support is quoted or billed at agreed rates.",
  },
  {
    id: "business-plus", name: "Business Plus", service: "it", price: monthly(899), computers: 10,
    summary: "For teams that need deeper protection for two computers their business depends on.",
    storageGB: 2000, historyDays: 90,
    protectedData: "Full-machine backups of two named critical PCs, plus agreed business folders on the other covered workstations. Files are recoverable from the two machine images.",
    fileTest: "Monthly sample-file recovery across rotating devices.",
    machineTest: "One representative isolated recovery exercise per quarter, alternating the two named PCs.",
    report: "Health and protection summary, critical-system recovery status and priorities.",
    supportHours: 2, accounts: "Basic ongoing administration within your support allowance and a quarterly priorities review.",
    review: "One combined technology, access and recovery review per quarter, up to 20 minutes.",
    onboarding: 999,
    included: ["Review recurring failures, backup capacity growth and the readiness of critical computers.", "Priority scheduling within agreed service availability."],
    extra: "Additional support is quoted or billed at agreed rates.",
  },
];

export const specializedOffers: readonly Offer[] = [
  {
    id: "critical-workstation-recovery", name: "Critical Workstation Recovery", service: "cloud", price: monthly(129, "computer"),
    summary: "Add more frequent protection and a tested recovery procedure for a selected PC on a core plan.",
    included: [
      "Backups every four hours during the agreed operating window, with local and off-site copies.",
      "500 GB of additional retained cloud backup capacity per selected PC.",
      "Documented recovery procedure, recovery media and hardware prerequisites.",
      "Monthly protection review and quarterly recovery exercise with measured results. If it covers a named Plus PC, the applicable exercise also counts toward that plan's quarterly recovery check.",
    ],
    extra: "Local storage hardware, replacement equipment, application licenses and setup are additional. Four hours is the backup schedule. Restore time depends on the recovery conditions. Standalone critical-system protection is quoted separately.",
  },
  {
    id: "microsoft-365-identity-recovery", name: "Microsoft 365 Identity & Recovery", service: "cybersecurity", price: monthly(39, "user", 5),
    summary: "Look after account security, employee training and recovery of covered Microsoft 365 data together.",
    included: [
      "Identity threat monitoring and employee security awareness training with completion review.",
      "Daily backup of covered Exchange, OneDrive, SharePoint and supported Teams data, with a 12-month recovery-history policy.",
      "Backup storage included subject to provider fair use and separate from retained storage in the workstation plans.",
      "Monthly protection and training report and quarterly sample mailbox or file restore. Onboarding identifies the users and shared sites that need coverage.",
    ],
    extra: "Microsoft productivity subscriptions, migrations, significant cleanup and exceptional recovery are additional. Entra ID configuration backup is outside this scope. Google Workspace protection is quoted separately.",
  },
  {
    id: "website-care", name: "Website Care", service: "website", price: monthly(149, "website"),
    summary: "Keep your website working and customer inquiries reaching the right person.",
    included: [
      "Managed hosting, routine maintenance and availability monitoring for one supported small-business website.",
      "Daily protection of agreed site content and database, with 25 GB of retained off-site storage and a 30-day history policy sized to the data.",
      "Monthly contact or quote form test and care summary. Quarterly recovery or redeployment check.",
    ],
    extra: "Setup, migration, website design, content changes, commerce complexity, premium plugins, domain registration, email and paid platform upgrades are separate.",
  },
  {
    id: "business-app-care", name: "Business App Care", service: "software", price: monthly(299, "application", 1, true),
    summary: "Keep one supported business application running and know how its data can be restored.",
    included: [
      "Agreed hosting capacity and availability and capacity checks.",
      "Daily application-aware exports, 100 GB retained off-site backup storage and a 30-day history policy.",
      "Weekly review of issues, monthly maintenance and reporting, and a quarterly isolated application and data restore with recovery documentation.",
    ],
    extra: "Additional applications, substantial databases or dependencies, migrations, custom development, licenses and extra capacity are quoted separately. Infrastructure snapshots alone do not cover application recovery.",
  },
  {
    id: "office-network-care", name: "Office Network Care", service: "cybersecurity", price: monthly(149, "site", 1, true),
    summary: "Look after the supported firewall and agreed network scope at one office.",
    included: [
      "Availability monitoring, configuration records and backups after approved changes.",
      "Weekly review of issues, planned firmware maintenance and monthly reporting.",
      "Quarterly administrator and remote-access review, plus equipment, internet provider and recovery documentation.",
    ],
    extra: "Management only. FortiGate equipment, FortiGuard and FortiCare, paid management or logging, installation, Wi-Fi and switch expansion, cabling and ISP charges are additional.",
  },
  {
    id: "standalone-managed-file-backup", name: "Standalone Managed File Backup", service: "cloud", price: monthly(39, "computer", 2),
    summary: "Managed file protection on computers that need backup without a core IT plan.",
    included: [
      "Eligible-file protection with Backblaze Computer Backup and an enabled one-year version-history policy.",
      "Protection review, a monthly summary and rotating quarterly sample-file recovery.",
      "Separate from the workstation plans' retained-capacity model. Use it in place of overlapping file protection on the same computer.",
    ],
    extra: "Setup is quoted separately. This offer covers eligible files. Full-machine protection, servers, NAS and cloud tenants are separately scoped.",
  },
];

export const offers: readonly Offer[] = [...corePlans, ...specializedOffers];

export function offerById(id: string | null | undefined): Offer | undefined {
  return offers.find(offer => offer.id === id);
}

export function dollars(amount: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
}

export function monthlyPrice(offer: Offer): string {
  const { amount, unit, from } = offer.price;
  return `${from ? "From " : ""}${dollars(amount)}/${unit === "plan" ? "month" : `${unit}/month`}`;
}

export function monthlyMinimum(offer: Offer): string | null {
  const { amount, unit, minimum } = offer.price;
  return minimum > 1 ? `${minimum} ${unit}s minimum · ${dollars(amount * minimum)}/month minimum` : null;
}

export function storageLabel(gigabytes: number) {
  return gigabytes >= 1000 ? `${gigabytes / 1000} TB` : `${gigabytes} GB`;
}

export function offerContactHref(offer: Offer) {
  const query = new URLSearchParams({ service: offer.service, engagement: "ongoing", offer: offer.id });
  return `/contact?${query}`;
}

export const backupScope = "Capacity is shared across covered computers and counts retained versions and protected data. It is separate from live file sharing and application storage. Onboarding records the folders and computers covered, required capacity and how far back you can recover. History builds from the first successful backup. We agree on additional capacity or coverage before changing the scope.";
export const recoveryScope = "The backup schedule says how often we run a job. Restore time depends on available hardware, connectivity, data volume, applications and the conditions we can test. A representative recovery exercise checks one agreed scenario, and other machines remain on their scheduled checks.";
export const supportScope = "Scheduled maintenance, reporting and the listed recovery tests are included separately from requested remote support. Included hours are monthly and do not roll over. Incident response and recovery outside routine care use applicable support hours or an agreed additional charge.";
export const recurringScope = "We collect automated alerts, review actionable backup and outage alerts on agreed support days, and review device, update and backup exceptions each week. Care and Plus also review recurring failures and growing storage use. Plus checks critical-machine readiness. Your written agreement sets support days and response expectations.";
export const widerScope = "Servers, NAS, mixed operating systems, database-specific protection, migrations, major remediation, equipment and larger environments are quoted for the workload. Workstation backups do not cover an entire Microsoft 365 or Google Workspace tenant.";


export const careFaqs = [
  { question: "What does ongoing IT care cover?", answer: `All core plans include monitoring, scheduled updates, managed endpoint threat protection and daily backup. ${recurringScope}` },
  { question: "How do backup capacity and recovery history work?", answer: backupScope },
  { question: "How quickly can you restore a file or computer?", answer: recoveryScope },
  { question: "Do routine checks use my support hours?", answer: supportScope },
  { question: "Do workstation backups cover Microsoft 365 or Google Workspace?", answer: widerScope },
  { question: "What happens during onboarding?", answer: "We record which devices, accounts and folders are covered, check capacity and recovery prerequisites, and agree on support days, response expectations and the scope before care begins. You can send an inquiry about any plan today." },
];
