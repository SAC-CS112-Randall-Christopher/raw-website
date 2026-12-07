export const affiliateTermsVersion = "1.0";
export const affiliateTermsDate = "December 7, 2026";
export const affiliateProgramPath = "/affiliate-program";
export const affiliateApplicationPath = "/api/affiliate-applications";
export const affiliateInstallments = 4;

export const affiliateCommissions = [
  { plan: "IT Essentials", totalCents: 10_000 },
  { plan: "Business Care", totalCents: 15_000 },
  { plan: "Business Plus", totalCents: 20_000 },
] as const;
