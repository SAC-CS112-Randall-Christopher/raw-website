import { type ReactNode } from "react";
import { billingTerm, formatCents, separateChargeNote, type BillingTermId } from "../lib/launch-offer";
import { planQuote, type PlanConfig } from "../lib/plan-builder";
import { backupGB, extraBackup, retainedStorage } from "../lib/service-catalog";

export function PlanSummary({ config, term, children }: { config: PlanConfig; term: BillingTermId; children: ReactNode }) {
  const { plan, platform, quote, requested, scope, planBackupGB } = planQuote(config, term);
  const amount = quote.amount!;
  const billing = billingTerm(term)!;
  const prefix = quote.from ? "From " : "";
  const prepaid = term !== "monthly";
  const partial = scope.length > 0;
  const regular = prefix + formatCents(amount.regularMonthlyCents) + "/month";
  const equivalent = prefix + formatCents(amount.monthlyEquivalentCents, true) + "/month";
  const upfront = prefix + formatCents(amount.serviceTotalCents, true);
  return <section className="plan-summary" aria-label="Package summary">
    <div className="plan-summary-title">{partial ? "Known recurring subtotal" : "Recurring services"} · USD</div>
    <div role="status" aria-atomic="true">
      <span className="plan-sr">{plan.name}. {partial ? "Subtotal plus a separate quote." : ""}</span>
      <strong className="plan-total">{prepaid ? equivalent : regular}</strong>
      {prepaid ? <p><b>{upfront} upfront</b> for {billing.months} months<br />
        Regular rate · {regular} · {billing.discountBps / 100}% off</p> : <p>Regular monthly billing</p>}
      {partial && <strong className="plan-warning">Plus the items needing a quote below</strong>}
    </div>
    <div className="plan-lines">
      <div><strong>{plan.name}</strong><strong>{formatCents(plan.price.amountCents)}/mo</strong></div>
      <p>{config.audience === "home" ? "Personal" : "Business"} · {config.computers} computer{config.computers === 1 ? "" : "s"} requested<br />
        {platform.name}<br />{retainedStorage(plan)} included</p>
      {requested.map(item => {
        const line = quote.items.find(line => line.id === item.id);
        return <div key={item.id}>
          <span>{item.id === extraBackup.id
            ? <>Extra backup · {backupGB(config.extraGB)}<small>{item.quantity} × {backupGB(extraBackup.gbPerBlock)} · {backupGB(planBackupGB)} plan total</small></>
            : item.name + (item.unit === "request" ? "" : " × " + item.quantity)}
            {line && item.covered !== item.quantity && <small> ({item.covered} priced)</small>}</span>
          <strong>{line ? (line.from ? "From " : "") + formatCents(line.regularMonthlyCents) + "/mo" : "Quote"}</strong>
        </div>;
      })}
    </div>
    {partial && <div className="plan-scope">
      <strong>Quote required</strong>
      <ul>{scope.map(reason => <li key={reason}>{reason}</li>)}</ul>
    </div>}
    {quote.setup && <div aria-live="polite">
      <p><strong>One-time setup</strong> · {quote.setup.label}</p>
      {!partial && quote.setup.totalCents !== undefined && <p><strong>Service plus setup to start</strong> · {prefix}{formatCents(amount.serviceTotalCents + quote.setup.totalCents)}</p>}
    </div>}
    <details><summary>What’s separate?</summary><p>{separateChargeNote} Subscriptions and licenses are additional.</p></details>
    {children}
  </section>;
}
