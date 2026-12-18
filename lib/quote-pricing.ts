import { calculateRecurringPrice, formatCents, type BillingTermId } from "./launch-offer";
import { residentialExtras, corePlans, extraBackup, monthlyPrice, quoteOptionById, type QuoteOption } from "./service-catalog";

export function quantityLabel(option: QuoteOption) {
  if ("items" in option || !option.price) return;
  switch (option.price.unit) {
    case "plan": return corePlans.some(plan => plan.id === option.id) ? "Number of computers" : undefined;
    case "computer": return "Number of computers";
    case "user": return "Number of covered users";
    case "site": return "Number of offices";
    case "website": return "Number of websites";
    case "application": return "Number of applications";
    case "server": return "Number of servers";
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
  return { items, basis, from, amount };
}
