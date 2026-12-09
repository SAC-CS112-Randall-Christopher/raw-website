/// <reference types="vite/client" />
import quickStart from "../docs/marketing/partners/quick-start.md?raw";
import faq from "../docs/marketing/partners/faq.md?raw";
import toolkit from "../docs/marketing/partners/service-toolkit.md?raw";
import messages from "../docs/marketing/partners/message-templates.md?raw";
import email from "../docs/marketing/partners/business-email-recovery.md?raw";
import backup from "../docs/marketing/partners/small-office-backup.md?raw";
import routine from "../docs/marketing/partners/it-routine.md?raw";

export const partnerResources = {
  "quick-start": { title: "Partner quick start", summary: "Enrollment, your first introduction and fixed awards.", content: quickStart },
  faq: { title: "Partner FAQ", summary: "Google sign-in, eligibility, payouts and commission examples.", content: faq },
  "service-toolkit": { title: "Service comparison and conversation guide", summary: "Plan scope, fit checklist and common questions.", content: toolkit },
  "message-templates": { title: "Introductions and sharing copy", summary: "Consent-based email, social and onboarding examples.", content: messages },
  "business-email-recovery": { title: "If your business email stopped working tomorrow", summary: "Account ownership, access and recovery contacts.", content: email },
  "small-office-backup": { title: "A backup checklist for a small office", summary: "Check coverage, retention and a sample restore.", content: backup },
  "it-routine": { title: "A simple IT routine for a small team", summary: "Keep devices, updates, business files and account access in view.", content: routine },
} as const;
