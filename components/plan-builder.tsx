"use client";

import Link from "next/link";
import { useState } from "react";
import { billingHref, billingTerms, billingTermLabel, formatCents, serviceCadenceNote, type BillingTermId } from "../lib/launch-offer";
import {
  configHref, extraGroups, extras, initialConfig, maxExtraGB, planConflict, platforms, validBackupGB, type PlanConfig,
} from "../lib/plan-builder";
import {
  includedWebProtection, backupGB, backupScope, localImageScope, computerCoverage, corePlans, extraBackup, extraBackupRate, customPackageHref, monthlyMinimum, monthlyPrice, packageHref, platformScope,
  requestedSupport, retainedStorage, rolloverScope, serverProtectionId, serverOffers, serverSetup, storageLabel,
} from "../lib/service-catalog";
import { PlanSummary } from "./plan-summary";

type Choice = { config: PlanConfig; term: BillingTermId; visit?: { location?: string; delivery?: string } };

function Count({ label, value, onChange, min = 1, max = 999 }: {
  label: string; value: number; onChange: (n: number) => void; min?: number; max?: number;
}) {
  const invalid = !Number.isInteger(value) || value < min || value > max;
  return <label className="plan-count">{label}
    <input type="number" min={min} max={max} step={1} inputMode="numeric" required aria-invalid={invalid}
      value={Number.isNaN(value) ? "" : value} onChange={event => onChange(event.currentTarget.valueAsNumber)} />
    {invalid && <span className="plan-error">Enter a whole number from {min} to {max}.</span>}
  </label>;
}

function BackupCapacity({ included, value, onChange }: {
  included: number; value: number; onChange: (gb: number) => void;
}) {
  const step = extraBackup.gbPerBlock;
  const valid = validBackupGB(value);
  const current = Number.isFinite(value) ? value : 0;
  return <fieldset id="computer-backup" className="plan-storage">
    <legend>Extra computer backup</legend>
    <p>{extraBackupRate} · Veeam Data Cloud Vault</p>
    <div className="plan-storage-row">
      <div className="plan-count">
        <label htmlFor="extra-backup">Extra backup (GB)</label>
        <div className="plan-stepper">
          <button type="button" aria-label={"Remove " + step + " GB"} disabled={current <= 0}
            onClick={() => onChange(Math.min(maxExtraGB, (Math.ceil(current / step) - 1) * step))}>−</button>
          <input id="extra-backup" type="number" min={0} max={maxExtraGB} step={step} inputMode="numeric"
            aria-describedby="backup-help" aria-invalid={!valid} required value={Number.isNaN(value) ? "" : value}
            onChange={event => onChange(event.currentTarget.valueAsNumber)} />
          <button type="button" aria-label={"Add " + step + " GB"} disabled={current >= maxExtraGB}
            onClick={() => onChange(Math.max(0, (Math.floor(current / step) + 1) * step))}>+</button>
        </div>
      </div>
      {valid && <div><strong>{value ? "+" + formatCents(value / step * extraBackup.price.amountCents) + "/month" : "Included storage only"}</strong>
        <p>{backupGB(included + value)} total for this plan</p></div>}
    </div>
    <p id="backup-help" className={valid ? "plan-help" : "plan-error"}>
      {valid ? backupGB(included) + " included. This allowance is for computer backups only."
        : "Use the buttons or enter a multiple of " + step + " GB from 0 to " + backupGB(maxExtraGB) + "."}
    </p>
  </fieldset>;
}

export function PlanBuilder({ initial, onReview }: { initial: Choice; onReview?: (value: Choice) => void }) {
  const [{ config, term }, setChoice] = useState(initial);
  const { visit } = initial;
  const plan = corePlans.find(item => item.id === config.plan)!;
  const recommendation = corePlans.find(item => item.computers >= config.computers);
  const conflict = planConflict(config);

  function change(patch: Partial<PlanConfig>, nextTerm = term) {
    const next = { ...config, ...patch };
    setChoice({ config: next, term: nextTerm });
    if (!onReview && !planConflict(next)) {
      window.history.replaceState(window.history.state, "", configHref(customPackageHref, next, nextTerm, visit));
    }
  }
  function updateService(id: string, quantity?: number) {
    const services = { ...config.services };
    if (quantity === undefined) delete services[id];
    else services[id] = quantity;
    change({ services, ...(id === serverProtectionId && quantity === undefined && { newServers: undefined }) });
  }

  return <div className="plan-layout">
    <div className="plan-steps">
      <section id="choose-care" tabIndex={-1}>
        <h2><span>01</span> Choose what needs care</h2>
        <p>This builder prices business plans. For device-based home plans, <Link className="text-link" href={billingHref("/personal-family", term)}>compare Personal &amp; Family</Link>.</p>
        <div className="plan-fields">
          <label>Use
            <select value={config.audience} onChange={event => change({ audience: event.target.value === "home" ? "home" : "business" })}>
              <option value="home">Business plan for home use</option><option value="business">Business</option>
            </select>
          </label>
          <Count label="Computers" value={config.computers} onChange={computers => change({ computers })} />
          <Count label="New computers to enroll" min={0} max={config.computers} value={config.newComputers ?? config.computers} onChange={newComputers => change({ newComputers })} />
          <label>Platform
            <select value={config.platform} onChange={event => change({ platform: event.target.value })}>
              {platforms.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
        </div>
        <p className="plan-help">Count each newly enrolled computer and physical server once for setup. New counts start at the full total. Reduce them for existing equipment. Check both numbers after a change.</p>
        <p className="plan-help">{config.platform !== "other"
          ? platformScope + " Chris checks the operating system version during setup."
          : "Chris will confirm compatibility, recovery coverage and pricing for your devices with the quote."}</p>
        <fieldset>
          <legend>Starting package</legend>
          <div className="plan-options">
            {corePlans.map(item => <label key={item.id}>
              <input type="radio" value={item.id} name="base" checked={config.plan === item.id} onChange={() => change({ plan: item.id })} />
              <span><b>{item.name}</b><strong>{monthlyPrice(item)}</strong>
                <small>{item.computers === 1 ? "1 computer" : "Up to " + item.computers + " computers"} · {storageLabel(item.storageGB)}{item.computers > 1 ? " shared" : ""} backup</small>
              </span>
            </label>)}
          </div>
        </fieldset>
        {Number.isInteger(config.computers) && config.computers > 0 && <p className="plan-tip">
          {recommendation ? <><b>{recommendation.name}</b> is the smallest plan that fits {config.audience === "home" ? "your household’s" : "your team’s"} computer count. Choose a larger plan for more coverage.</> :
            "Your computer count needs a custom quote. Start with any plan and Chris will review the extra computers."}
          {recommendation && config.computers > plan.computers && <strong> Your selection needs a quote for the additional computers.</strong>}
        </p>}
        <a className="plan-jump text-link" href="#review-package">Jump to price and request</a>
      </section>
      <section>
        <h2><span>02</span> Adjust coverage</h2>
        <div className="plan-included">
          <h3>Included with {plan.name}</h3>
          <p>{computerCoverage(plan)} · {retainedStorage(plan)}<br />
            Daily backup · {plan.historyDays}-day history · {requestedSupport(plan)}</p>
          {plan.id === "business-plus" && <p>Off-site full-machine backups cover two named Windows PCs. Ask Chris about other recovery needs.</p>}
          <details>
            <summary>Protection, testing and support</summary>
            <p>Managed threat protection, monitoring, scheduled updates and weekly exception reviews. {includedWebProtection} {plan.protectedData} {plan.fileTest} {plan.machineTest}</p>
            <p>Maintenance, reports and scheduled tests are separate from requested help. {rolloverScope(plan)}</p>
            <p>{backupScope}</p>
            {["windows", "mixed"].includes(config.platform) && <p>{localImageScope}</p>}
          </details>
          {!onReview && !conflict && <Link className="text-link" href={configHref(packageHref(plan), config, term, visit)}>Explore {plan.name}</Link>}
        </div>
        <BackupCapacity included={plan.storageGB} value={config.extraGB} onChange={extraGB => change({ extraGB })} />
        {extraGroups.map(group => <fieldset className="plan-extras" key={group.name}>
          <legend>{group.name}</legend>
          {extras.filter(item => group.ids.includes(item.id)).map(offer => {
            const selected = Object.hasOwn(config.services, offer.id);
            const count = config.services[offer.id];
            return <div key={offer.id}>
              <label className="plan-check">
                <input type="checkbox" checked={selected} onChange={() => updateService(offer.id, selected ? undefined : offer.price.minimum)} />
                <span>{offer.name}</span><strong>{monthlyPrice(offer)}</strong>
              </label>
              {monthlyMinimum(offer) && <small>{monthlyMinimum(offer)}</small>}
              {selected && <div className="plan-extra-info">
                <Count label={"Number of " + offer.price.unit + "s"} value={count} onChange={n => updateService(offer.id, n)} />
                {count < offer.price.minimum && <p>Below the published minimum. Chris will quote this request separately.</p>}
                {offer.price.unit === "computer" && count > config.computers && <p className="plan-error">{conflict}</p>}
                {offer.price.unit === "computer" && offer.included.map(line => <p key={line}>{line}</p>)}
                <details><summary>Coverage and separate costs</summary>
                  {offer.price.unit !== "computer" && offer.included.map(line => <p key={line}>{line}</p>)}<p>{offer.extra}</p>
                  {!onReview && !conflict && <Link className="text-link" href={configHref(packageHref(offer), config, term, visit)}>Explore {offer.name}</Link>}
                </details>
              </div>}
            </div>;
          })}
        </fieldset>)}
        <fieldset id="servers-and-vms" className="plan-extras plan-servers">
          <legend>Servers &amp; virtual machines (VMs)</legend>
          <p className="plan-help">One-time setup is {serverSetup}. Count each physical host once. Managed VMs do not incur this fee.</p>
          {serverOffers.map(offer => {
            const selected = Object.hasOwn(config.services, offer.id);
            const count = config.services[offer.id];
            const vm = offer.price?.unit === "plan";
            return <div key={offer.id}>
              <label className="plan-check">
                <input type="checkbox" checked={selected} onChange={() => updateService(offer.id, selected ? undefined : 1)} />
                <span>{offer.name}</span><strong>{monthlyPrice(offer)}</strong>
              </label>
              {selected && <div className="plan-extra-info">
                <p>{offer.description}</p>
                {offer.price && <Count label={vm ? "Number of VMs for " + offer.name : "Number of physical servers"}
                  value={count} onChange={n => updateService(offer.id, n)} />}
                {offer.id === serverProtectionId && <Count label="New physical servers to enroll" min={0} max={count}
                  value={config.newServers ?? count} onChange={newServers => change({ newServers })} />}
                {vm && count > 1 && <p>Only the first VM of this size is priced. Chris will quote the additional VMs.</p>}
                {!offer.price && <p>Describe your workload in the inquiry notes.</p>}
              </div>}
            </div>;
          })}
        </fieldset>
        <fieldset className="plan-more">
          <legend>Additional needs · quoted separately</legend>
          <Count label="Extra support (hours/month)" min={0} value={config.extraHours} onChange={extraHours => change({ extraHours })} />
          <label className="plan-check"><input type="checkbox" checked={config.other} onChange={() => change({ other: !config.other })} />
            I’ll describe other needs on the inquiry form
          </label>
          <p className="plan-help">Computer, server, mailbox, website and application backups have separate allowances. Standalone file backup is an alternative to core care.</p>
        </fieldset>
      </section>
      <section>
        <h2><span>03</span> Review your price</h2>
        <fieldset>
          <legend>Billing term</legend>
          <div className="plan-terms">
            {billingTerms.map(item => <label key={item.id}>
              <input type="radio" value={item.id} name="term" checked={term === item.id} onChange={() => change({}, item.id)} />
              {billingTermLabel(item)}{item.id !== "monthly" && " upfront"}
            </label>)}
          </div>
        </fieldset>
        <p className="plan-help">Savings apply to eligible recurring services paid in full upfront. {serviceCadenceNote}</p>
      </section>
    </div>
    <div id="review-package" tabIndex={-1}>
      {conflict ? <div className="plan-summary"><p role="alert">{conflict}</p><button className="button" disabled>Request this package</button></div> :
        <PlanSummary config={config} term={term}>
          {onReview ?
            <button type="button" className="button button-primary" onClick={() => onReview({ config, term })}>Update my request</button> :
            <Link className="button button-primary" href={configHref("/contact", config, term, visit) + "#inquiry"}>Request this package</Link>}
          <small>Request a quote. No payment or subscription today.</small>
        </PlanSummary>}
      <div className="plan-links">
        <a className="text-link" href="#choose-care">Edit selections</a>
        <button type="button" className="text-link" onClick={() => change(initialConfig()!, "monthly")}>Reset</button>
      </div>
    </div>
  </div>;
}
