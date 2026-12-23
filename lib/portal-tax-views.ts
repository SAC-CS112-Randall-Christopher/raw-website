import { form, h, hidden, input, pager, panel, select, table } from "./portal-views";
import { limit, list, offset, record } from "./portal-store";
import { latestTaxSubmission, payeeFields, pendingTaxUpload, taxClassifications, taxReviewLabels, taxSetupPath, type TaxSubmission } from "./portal-tax";

export async function affiliateTaxView(db: D1Database, affiliateId: string) {
  const saved = await latestTaxSubmission(db, affiliateId);
  const pending = await pendingTaxUpload(db, affiliateId, saved?.id ?? "");
  const details = pending ?? saved;
  const resume = pending ? panel("Finish your last upload",
    "<p>The last upload was interrupted. If the file reached the portal, finish saving it here. You can also choose the PDF again below.</p>" +
    form("tax-resume", hidden("upload", pending.id), "Finish upload")) : "";
  const status = saved ? `<p><strong>${h(taxReviewLabels[saved.review_status])}</strong> · Submitted ${h(saved.submitted_at.slice(0, 10))}</p>` : "";
  const update = saved?.review_status === "needs-update"
    ? "<p>Chris requested an updated W-9. Check that the signed form and payee details match before sending a replacement.</p>" : "";
  const fields = payeeFields.map(({ key, label, max, required, autocomplete }) => input(key, label,
    { value: details?.[key] ?? (key === "country" ? "United States" : ""), max, required, autocomplete })).join("");
  return resume + panel("Payee details and signed W-9", status + update +
    `<p>Form W-9 is for U.S. persons. Contact Chris through the portal if you need a different tax form.</p>
      <p><a href="https://www.irs.gov/pub/irs-pdf/fw9.pdf" rel="noreferrer">Download IRS Form W-9</a>, fill it out and sign it. Use the same name, classification and address below. Put your Social Security number or EIN only on the signed PDF.</p>
      <p>Chris reviews these details for commission payments and tax reporting. <a href="/privacy#affiliate-tax">How RAW handles tax information</a></p>` +
    form("tax-upload", hidden("prior", saved?.id ?? "") +
      `<div class="fields">${fields}</div>` +
      select("classification", "Federal tax classification on Form W-9", taxClassifications, details?.classification, "Choose a classification", true) +
      input("w9", "Signed Form W-9 (PDF, up to 5 MB)", { type: "file", accept: ".pdf,application/pdf", required: true }),
    saved ? "Submit updated W-9" : "Submit tax setup", { multipart: true }));
}

export async function ownerTaxView(db: D1Database, affiliateId: string, url: URL) {
  const partner = await record<{ name: string }>(db, "SELECT name FROM portal_affiliates WHERE id = ?", affiliateId);
  if (!partner) return null;
  const caption = `<p><a href="/portal/affiliates/${h(affiliateId)}">Back to ${h(partner.name)}</a></p>`;
  const [current, history] = await Promise.all([
    latestTaxSubmission(db, affiliateId),
    list<TaxSubmission>(db, "SELECT * FROM portal_tax_submissions WHERE affiliate_id = ? AND submitted_at IS NOT NULL ORDER BY version DESC LIMIT ? OFFSET ?",
      affiliateId, limit, offset(url)),
  ]);
  if (!current) return caption + panel(partner.name, "<p>This partner has not submitted a W-9.</p>");

  const download = (id: string, label: string) =>
    `<a href="${taxSetupPath}/${h(affiliateId)}/${h(id)}/w9" rel="noreferrer">${h(label)}</a>`;
  const supplied = [
    ["Federal tax classification", taxClassifications[current.classification]],
    ...payeeFields.map(({ key, label }) => [label, current[key]]),
  ];
  const review = form("tax-review", hidden("upload", current.id) +
    select("review", "Review decision", {
      ...(current.review_status !== "reviewed" ? { reviewed: "Mark reviewed" } : {}),
      ...(current.review_status !== "needs-update" ? { "needs-update": "Request an updated W-9" } : {}),
    }, "", "Choose a decision", true), "Save review", { id: affiliateId, version: current.review_version });
  return caption + panel(partner.name,
    `<p><strong>${h(taxReviewLabels[current.review_status])}</strong> · Submitted ${h(current.submitted_at.slice(0, 10))}</p>
      <dl class="tax-details">${supplied.filter(([, value]) => value).map(([label, value]) =>
        `<div><dt>${h(label.replace(/ \(optional\)| \(if applicable\)/, ""))}</dt><dd>${h(value)}</dd></div>`).join("")}</dl>
      <p>${download(current.id, "Download current signed W-9")}</p>
      <p>Compare the payee details with the signed form. The partner can see the review status in Tax setup.</p>` + review) +
    panel("Submission history", table(["Submitted", "Review status", "Document"], history.slice(0, limit - 1).map(row => [
      h(row.submitted_at.slice(0, 10)), h(taxReviewLabels[row.review_status]), download(row.id, "Download W-9"),
    ]), "No saved W-9s on this page.") + pager(url, history.length));
}
