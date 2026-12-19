import { calculateRecurringPrice, formatCents, type BillingTermId } from "./launch-offer";
import { computerSetup, residentialPlans, serverProtectionId, serverSetup, setupRates, residentialExtras, corePlans, extraBackup, monthlyPrice, quoteOptionById, type QuoteOption } from "./service-catalog";

export function quantityLabel(option: QuoteOption) {
  if ("items" in option || !option.price) return;
  switch (option.price.unit) {
    case "plan": return corePlans.some(plan => plan.id === option.id) ? "Number of computers" : undefined;
    case "computer": return "Number of computers";
    case "user": return "Number of covered users";
    case "site": return "Number of offices";
    case "website": return "Number of websites";
    case "application": return "Number of applications";
    case "server": return "Number of physical servers";
  }
}

export function validQuantity(value: string, option: QuoteOption, custom = false) {
  return "price" in option && !!option.price && !!quantityLabel(option)
    && /^[1-9]\d{0,2}$/.test(value) && Number(value) >= (custom ? 1 : option.price.minimum);
}

export function needsQuantityQuote(option: QuoteOption, quantity: number) {
  if ("items" in option || !option.price) return false;
  const plan = corePlans.find(item => item.id === option.id);
  return plan ? quantity > plan.computers : ["site", "website", "application"].includes(option.price.unit) && quantity > 1;
}

// Setup uses newly enrolled equipment, never the plan ceiling or a count of services.
// Missing counts on direct inquiries should show the rate without assuming a full plan.
function setupQuote(option: QuoteOption | undefined, quantity?: number, extras?: Record<string, number>) {
  if (!option) return;
  const items = "items" in option ? option.items : [];
  const household = residentialPlans.some(plan => plan.id === option.id);
  const computers = corePlans.some(plan => plan.id === option.id || items.some(item => item.id === plan.id))
    || option.id === "standalone-managed-file-backup";
  const server = option.id === serverProtectionId;
  const servers = server ? quantity : items.find(item => item.id === serverProtectionId)?.quantity;
  const devices = household ? 1 + (extras?.extraComputer ?? 0) + (extras?.extraTablet ?? 0)
    : computers ? quantity : undefined;
  if (!household && !computers && !server && !servers) return;

  const deviceLine = devices ? `${devices} ${household ? "device" : "computer"}${devices === 1 ? "" : "s"} × ${formatCents(setupRates.device)}`
    : computers ? computerSetup : undefined;
  const serverLine = servers ? `${servers} physical server${servers === 1 ? "" : "s"} × ${formatCents(setupRates.physicalServer)}`
    : server ? serverSetup : undefined;
  const totalCents = (computers && !devices) || (server && !servers) ? undefined
    : (devices ?? 0) * setupRates.device + (servers ?? 0) * setupRates.physicalServer;
  const lines = [deviceLine, serverLine].filter(Boolean).join(" + ");
  const label = totalCents === undefined ? lines : devices === 1 && !servers
    ? formatCents(totalCents) + (household ? " for one device" : " for one computer")
    : servers === 1 && !devices ? serverSetup : formatCents(totalCents) + " · " + lines;
  return { deviceLine, serverLine, totalCents, label };
}

export function quotePricing(option: QuoteOption | undefined, term: BillingTermId, quantity?: number, custom = false, extras?: Record<string, number>) {
  const combination = option && "items" in option ? option : undefined;
  const offer = option && "price" in option ? option : undefined;
  const pricedItems = combination
    ? combination.items.map(item => {
        const component = item.id === extraBackup.id ? extraBackup : quoteOptionById(item.id);
        if (!component || !("price" in component) || !component.price) throw new Error("Package combination references an unknown offer.");
        return { offer: component, quantity: item.quantity, price: component.price };
      })
    : offer?.price ? [{ offer, price: offer.price, quantity: offer.price.unit === "plan" ? 1 : quantity ?? offer.price.minimum }] : [];
  const items = pricedItems.map(({ offer, quantity, price }) => ({
    id: offer.id, name: offer.name, unit: price.unit, quantity, ...(price.from && { from: true }),
    regularMonthlyCents: price.amountCents * quantity,
  }));
  for (const extra of residentialExtras) {
    const count = extras?.[extra.id];
    if (count) items.push({ id: extra.id, name: extra.name, unit: extra.price.unit, quantity: count,
      regularMonthlyCents: count * extra.price.amountCents });
  }
  const from = pricedItems.some(item => item.price.from);
  const regularMonthlyCents = items.reduce((sum, item) => sum + item.regularMonthlyCents, 0);
  const basis = combination || extras ? (from ? "From " : "") + formatCents(regularMonthlyCents) + "/month" : offer ? monthlyPrice(offer) : undefined;
  const requiresScope = custom || (option && quantity !== undefined && needsQuantityQuote(option, quantity));
  const amount = items.length && !requiresScope ? calculateRecurringPrice(items.map(item => item.regularMonthlyCents), term) : undefined;
  return { items, basis, from, amount, setup: setupQuote(option, quantity, extras) };
}
