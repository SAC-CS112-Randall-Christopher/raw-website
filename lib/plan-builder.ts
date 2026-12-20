import { contactLocation, deliveryOption, type InquirySearchParams } from "./contact-services";
import { billingHref, billingTerm, type BillingTermId } from "./launch-offer";
import { corePlans, customPackageHref, extraBackup, serverProtectionId, serverOffers, specializedOffers, type RecurringOffer } from "./service-catalog";
import { enrollmentField, needsQuantityQuote, quotePricing, scopeReview } from "./quote-pricing";

export const platforms = [
  { id: "windows", name: "Windows" },
  { id: "mac", name: "Mac (macOS)" },
  { id: "linux", name: "Linux" },
  { id: "mixed", name: "Windows, Mac or Linux mix" },
  { id: "other", name: "Other device or unsure" },
];

export const extraGroups = [
  { name: "Computers and accounts", ids: ["critical-workstation-recovery", "microsoft-365-identity-recovery"] },
  { name: "Websites, apps and networks", ids: ["website-care", "business-app-care", "office-network-care"] },
];
export const extras = specializedOffers.filter(offer => extraGroups.some(group => group.ids.includes(offer.id)));
const builderServices = [...extras, ...serverOffers];
export const maxExtraGB = Math.floor(999999 / extraBackup.gbPerBlock) * extraBackup.gbPerBlock;

export function validBackupGB(gb: number) {
  return gb >= 0 && gb <= maxExtraGB && gb % extraBackup.gbPerBlock === 0;
}

export type PlanConfig = {
  plan: string;
  audience: "home" | "business";
  computers: number;
  newComputers?: number;
  newServers?: number;
  platform: string;
  extraGB: number;
  extraHours: number;
  other: boolean;
  services: Record<string, number>;
};

export function initialConfig(offer = corePlans[0].id, quantity?: number): PlanConfig | undefined {
  const extra = builderServices.find(item => item.id === offer);
  const computers = extra ? (extra.price?.unit === "computer" ? quantity ?? 1 : 1) : quantity ?? 1;
  const base = extra ? corePlans.find(item => item.computers >= computers) ?? corePlans.at(-1) : corePlans.find(item => item.id === offer);
  if (!base) return;
  return {
    plan: base.id, audience: !extra && base.computers === 1 ? "home" : "business", platform: "windows",
    computers, extraGB: 0, extraHours: 0, other: false,
    services: extra ? { [extra.id]: quantity ?? extra.price?.minimum ?? 1 } : {},
  };
}

// Only catalog choices and counts belong in a shareable URL. Keep notes in the inquiry form.
export function encodeConfig(config: PlanConfig) {
  const base = [config.plan, config.audience, config.computers, config.platform, config.extraGB, config.extraHours, Number(config.other)];
  // Keep existing seven-field links valid. Explicit counts can include already enrolled hosts.
  if (config.newComputers !== undefined || config.newServers !== undefined) {
    base.push(config.newComputers ?? config.computers, config.newServers ?? config.services[serverProtectionId] ?? 0);
  }
  return [base.join(":"), ...builderServices.filter(item => Object.hasOwn(config.services, item.id))
    .map(item => item.id + ":" + config.services[item.id])].join(",");
}

function validCount(value: string, allowZero = false, max = 999) {
  return /^(0|[1-9][0-9]*)$/.test(value) && Number(value) >= (allowZero ? 0 : 1) && Number(value) <= max;
}

export function decodeConfig(input: string): PlanConfig | undefined {
  if (!input || input.length > 320) return;
  const [header, ...services] = input.split(",");
  const [plan, audience, computers, platform, gb, hours, other, newPCs, newHosts, overflow] = header.split(":");
  if (overflow !== undefined || !corePlans.some(item => item.id === plan) ||
    (audience !== "home" && audience !== "business") || !validCount(computers) ||
    !platforms.some(item => item.id === platform) || !validCount(gb, true, maxExtraGB) ||
    !validCount(hours, true) || (other !== "0" && other !== "1")) return;

  const quantities: Record<string, number> = {};
  for (const service of services) {
    const [id, count, unexpected] = service.split(":");
    const offer = builderServices.find(item => item.id === id);
    if (unexpected !== undefined || !offer || Object.hasOwn(quantities, id) || !validCount(count) || (!offer.price && count !== "1")) return;
    quantities[id] = Number(count);
  }
  const enrolled = newPCs !== undefined || newHosts !== undefined;
  if (enrolled && (!validCount(newPCs, true, Number(computers)) || !validCount(newHosts, true, quantities[serverProtectionId] ?? 0))) return;
  return { plan, audience, platform, computers: Number(computers),
    ...(enrolled && { newComputers: Number(newPCs), newServers: Number(newHosts) }), extraGB: Number(gb), extraHours: Number(hours), other: other === "1", services: quantities };
}

export function builderQuery(params: InquirySearchParams) {
  const query = new URLSearchParams();
  for (const [key, values] of Object.entries(params)) {
    if (values !== undefined) for (const value of [values].flat()) query.append(key, value);
  }
  return query;
}

type Visit = { location?: string; delivery?: string };

export function readBuilderQuery(query: URLSearchParams) {
  const term = billingTerm(query.get("term") ?? "monthly")?.id;
  if (!term || ["config", "term", "offer", "quantity"].some(key => query.getAll(key).length > 1)) return;
  const quantity = query.get("quantity");
  const offer = query.get("offer");
  if (quantity !== null && (!offer || !validCount(quantity))) return;
  if (query.has("config") && (offer !== null || quantity !== null || query.has("custom"))) return;
  const config = query.has("config") ? decodeConfig(query.get("config")!) : initialConfig(offer ?? undefined, quantity ? Number(quantity) : undefined);
  const location = contactLocation(query.get("location"));
  const delivery = deliveryOption(query.get("delivery"))?.value;
  if (config) return { config, term, visit: { location, delivery } };
}

export function configHref(path: string, config: PlanConfig, term: BillingTermId, visit?: Visit) {
  const query = new URLSearchParams({ config: encodeConfig(config) });
  if (visit?.location) query.set("location", visit.location);
  if (visit?.delivery && visit.delivery !== "discuss") query.set("delivery", visit.delivery);
  return billingHref(path + "?" + query, term);
}

export function customizeHref(offer: RecurringOffer, quantity: number | undefined, term: BillingTermId, visit?: Visit & { newComputers?: string; newServers?: string }) {
  const config = initialConfig(offer.id, quantity);
  const field = enrollmentField(offer.id);
  if (field && config && visit?.[field] !== undefined) config[field] = Number(visit[field]);
  return config && configHref(customPackageHref, config, term, visit);
}

export function planConflict(config: PlanConfig) {
  if (!validBackupGB(config.extraGB)) return "Choose extra backup in increments of " + extraBackup.gbPerBlock + " GB.";
  if (!decodeConfig(encodeConfig(config))) return "Check the highlighted quantities before requesting this package.";
  if (config.services["critical-workstation-recovery"] > config.computers)
    return "Critical recovery can cover only the computers you requested. Reduce the recovery count or add computers in step 1.";
}

// Price the covered portion only. The base always contributes exactly one plan.
export function planQuote(config: PlanConfig, term: BillingTermId) {
  const plan = corePlans.find(item => item.id === config.plan)!;
  const platform = platforms.find(item => item.id === config.platform)!;
  const items = [{ id: plan.id, quantity: 1 }];
  const scope: string[] = [];
  const review = scopeReview(plan.id, config.computers, platform.id);
  if (review) scope.push(review);
  const over = config.computers - plan.computers;
  if (over > 0) scope.push(over + " additional " + (over === 1 ? "computer" : "computers") + " beyond plan capacity");
  if (platform.id === "other") scope.push("Confirm compatibility and coverage for " + platform.name);
  if (config.extraHours) scope.push(config.extraHours + " extra support " + (config.extraHours === 1 ? "hour" : "hours") + " per month");
  if (config.other) scope.push("Other needs described in your message");

  const requested = [];
  if (config.extraGB) {
    const blocks = config.extraGB / extraBackup.gbPerBlock;
    items.push({ id: extraBackup.id, quantity: blocks });
    requested.push({ id: extraBackup.id, name: extraBackup.name, unit: extraBackup.price.unit, quantity: blocks, covered: blocks });
  }
  for (const offer of builderServices) {
    if (!Object.hasOwn(config.services, offer.id)) continue;
    const quantity = config.services[offer.id];
    if (!offer.price) {
      scope.push(offer.name + " requires a workload and licensing review");
      requested.push({ id: offer.id, name: offer.name, unit: "request", quantity, covered: 0 });
      continue;
    }
    const { unit, minimum } = offer.price;
    let covered = quantity;
    if (quantity < minimum) {
      covered = 0;
      scope.push(offer.name + " for " + quantity + " (below the " + minimum + "-" + unit + " minimum)");
    } else if (unit === "plan" && quantity > 1) {
      // The VM catalog publishes a starting price for a single plan, with no multi-VM rate.
      covered = 1;
      scope.push(offer.name + " · confirm pricing beyond the first VM");
    } else if (needsQuantityQuote(offer, quantity) || unit === "computer" && quantity > plan.computers) {
      covered = unit === "computer" ? plan.computers : 1;
      const additional = quantity - covered;
      scope.push(offer.name + " for " + additional + " additional " + unit + (additional === 1 ? "" : "s"));
    }
    if (covered) items.push({ id: offer.id, quantity: covered });
    requested.push({ id: offer.id, name: offer.name, quantity, unit, covered });
  }
  const planBackupGB = plan.storageGB + config.extraGB;
  const quote = quotePricing({ id: plan.id, name: plan.name, service: plan.service, items }, term, config.computers, false, undefined, config);
  return { plan, platform, requested, scope, quote, planBackupGB };
}
