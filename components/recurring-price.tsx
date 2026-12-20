import { billingTerm, formatCents, monthlyBilling, termChargeNote, type BillingTermId } from "../lib/launch-offer";
import { minimumUnits, monthlyMinimum, type QuoteOption } from "../lib/service-catalog";
import { quotePricing, type Enrollment, type HomeEquipment } from "../lib/quote-pricing";

type Props = {
  option?: QuoteOption;
  term: BillingTermId;
  quantity?: number;
  custom?: boolean;
  extras?: HomeEquipment;
  enrollment?: Enrollment;
  partial?: boolean;
  className?: string;
};

export function RecurringPrice({ option, term, quantity, custom, extras, enrollment, partial, className = "package-price" }: Props) {
  const billing = billingTerm(term) ?? monthlyBilling;
  const quote = quotePricing(option, billing.id, quantity, custom, extras, enrollment);
  const offer = option && "price" in option ? option : undefined;
  const minimum = offer && minimumUnits(offer);
  const amount = quote.amount;
  const home = quote.setup?.household;
  const setup = quote.setup && <>
    <p>One-time setup · {quote.setup.label}</p>
    {home && extras && <p>{home.computers} computer{home.computers === 1 ? "" : "s"} · {home.tablets} guided tablet{home.tablets === 1 ? "" : "s"}</p>}
    {amount && quote.setup.totalCents !== undefined && !partial && !quote.from &&
      <p><strong>{home && !extras ? "Full enrollment example" : "Service plus setup to start"} · {formatCents(amount.totalDueCents)}</strong></p>}
  </>;
  const cents = (value: number) => formatCents(value, true);

  if (!amount) return <div className="recurring-price">
    <p className={className}>{billing.id === "monthly" ? "Custom quote" : billing.months + "-month prepaid service quote"}</p>
    {quote.basis && quote.basis !== "Custom quote" && <p>Published package rate {quote.basis}{minimum && <> · {minimum}</>}</p>}
    <p>{billing.id === "monthly"
      ? "Chris will confirm the recurring service price with you."
      : "Save " + billing.discountBps / 100 + "% on the recurring fee after you agree on scope and price. The full term is paid upfront."}</p>
    {setup}
    <small>{termChargeNote}</small>
  </div>;

  if (billing.id === "monthly") return <div className="recurring-price">
    <p className={className}>{quote.basis}</p>
    {setup}
    {offer && monthlyMinimum(offer) && <p><strong>{monthlyMinimum(offer)}</strong></p>}
    {quantity !== undefined && offer?.price && offer.price.unit !== "plan" &&
      <p>{quote.from ? "From " : ""}{formatCents(amount.serviceTotalCents)}/month for {quantity} {offer.price.unit}{quantity !== 1 ? "s" : ""}</p>}
  </div>;

  return <div className="recurring-price">
    <p className={className}>{quote.from ? "From " : ""}{cents(amount.serviceTotalCents)} paid upfront for {billing.months} months</p>
    <p>Equivalent to {quote.from ? "from " : ""}{cents(amount.monthlyEquivalentCents)}/month</p>
    <p>Save {cents(amount.discountCents)} compared with {billing.months} months at the regular {quote.from ? "starting " : ""}price.</p>
    <p>Regular rate {quote.basis}{minimum && <> · {minimum}</>}{quantity !== undefined && offer?.price && offer.price.unit !== "plan" && <> · {quantity} selected</>}</p>
    {setup}
    <small>{termChargeNote}</small>
  </div>;
}
