import { digest, idPattern, privateResponse, type Actor } from "./portal-auth";
import { change, field, PortalProblem, record, requestId, statement } from "./portal-store";

export const taxSetupPath = "/portal/tax";
export const maxTaxFileBytes = 5 * 1024 * 1024;
const maxTaxFormBytes = maxTaxFileBytes + 16 * 1024;

export const taxClassifications = {
  individual: "Individual / sole proprietor",
  c: "C corporation",
  s: "S corporation",
  partnership: "Partnership",
  trust: "Trust / estate",
  "llc-c": "LLC taxed as a C corporation",
  "llc-s": "LLC taxed as an S corporation",
  "llc-p": "LLC taxed as a partnership",
  other: "Other classification listed on Form W-9",
} as const;

export const payeeFields = [
  { key: "legal_name", label: "Name on line 1 of Form W-9", max: 120, required: true, autocomplete: "section-payee name" },
  { key: "business_name", label: "Business name on line 2 (optional)", max: 120, required: false, autocomplete: "section-payee organization" },
  { key: "address", label: "Mailing address", max: 160, required: true, autocomplete: "section-payee address-line1" },
  { key: "unit", label: "Suite or unit (optional)", max: 80, required: false, autocomplete: "section-payee address-line2" },
  { key: "city", label: "City", max: 80, required: true, autocomplete: "section-payee address-level2" },
  { key: "region", label: "State or region (if applicable)", max: 80, required: false, autocomplete: "section-payee address-level1" },
  { key: "postal_code", label: "ZIP or postal code (if applicable)", max: 20, required: false, autocomplete: "section-payee postal-code" },
  { key: "country", label: "Country", max: 80, required: true, autocomplete: "section-payee country-name" },
] as const;

export const taxReviewLabels = { received: "Received", reviewed: "Reviewed", "needs-update": "Updated W-9 requested" } as const;
type TaxReviewStatus = keyof typeof taxReviewLabels;
type Payee = Record<(typeof payeeFields)[number]["key"], string>;
export type TaxSubmission = Payee & {
  id: string;
  affiliate_id: string;
  version: number;
  submitted_at: string;
  classification: keyof typeof taxClassifications;
  file_bytes: number;
  request_hash: string;
  review_status: TaxReviewStatus;
  review_version: number;
  reviewed_at: string | null;
};

type TaxUpload = Omit<TaxSubmission, "submitted_at"> & { submitted_at: string | null; previous_id: string };

type StoredFile = { size: number; customMetadata?: Record<string, string> };
export type PortalTaxFiles = {
  put(key: string, body: ArrayBuffer, options: { onlyIf: Headers; customMetadata: Record<string, string> }): Promise<StoredFile | null>;
  head(key: string): Promise<StoredFile | null>;
  get(key: string): Promise<(StoredFile & { body: ReadableStream }) | null>;
};

export function taxAffiliateId(actor: Actor) {
  return actor.role === "affiliate" && actor.affiliate.status === "approved" && !actor.affiliate.access_revoked
    ? actor.affiliate.id : null;
}

export function latestTaxSubmission(db: D1Database, affiliateId: string) {
  return record<TaxSubmission>(db, "SELECT * FROM portal_tax_submissions WHERE affiliate_id = ? AND submitted_at IS NOT NULL ORDER BY version DESC LIMIT 1", affiliateId);
}

export function pendingTaxUpload(db: D1Database, affiliateId: string, previous: string) {
  return record<TaxUpload>(db, `SELECT * FROM portal_tax_submissions
    WHERE affiliate_id = ? AND previous_id = ? AND submitted_at IS NULL ORDER BY started_at DESC, id LIMIT 1`, affiliateId, previous);
}

function badFile() {
  return new PortalProblem(400, "Choose a completed, signed Form W-9 as a PDF file.");
}

function tooLarge() {
  return new PortalProblem(413, "The W-9 PDF must be 5 MB or smaller.");
}

async function readTaxForm(request: Request) {
  const contentType = request.headers.get("Content-Type") ?? "";
  if (!/^multipart\/form-data\s*;/i.test(contentType) || !request.body) {
    throw new PortalProblem(415, "Use the W-9 upload form in the portal.");
  }
  if (Number(request.headers.get("Content-Length")) > maxTaxFormBytes) throw tooLarge();

  let size = 0;
  const bounded = request.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      size += chunk.byteLength;
      if (size > maxTaxFormBytes) throw tooLarge();
      controller.enqueue(chunk);
    },
  }));
  try {
    return await new Response(bounded, { headers: { "Content-Type": contentType } }).formData();
  } catch {
    if (size > maxTaxFormBytes) throw tooLarge();
    throw badFile();
  }
}

function textFields(form: FormData) {
  const text = new URLSearchParams();
  for (const key of ["request_id", "prior", "classification", ...payeeFields.map(({ key }) => key)]) {
    const values = form.getAll(key);
    for (const value of values) {
      if (typeof value !== "string") throw new PortalProblem(400, "Check the payee details before submitting.");
      text.append(key, value);
    }
  }
  return text;
}

async function pdfBytes(form: FormData) {
  const files = form.getAll("w9");
  const [file] = files;
  if (files.length !== 1 || !(file instanceof File) || !file.size ||
      !(file.type === "application/pdf" || file.type === "application/octet-stream") ||
      !file.name.toLowerCase().endsWith(".pdf")) throw badFile();
  if (file.size > maxTaxFileBytes) throw tooLarge();
  const bytes = await file.arrayBuffer();
  const decoder = new TextDecoder();
  if (!/^%PDF-(?:1\.[0-7]|2\.0)[\r\n]/.test(decoder.decode(bytes.slice(0, 16))) ||
      !/%%EOF[ \t\r\n\f]*$/.test(decoder.decode(bytes.slice(-1024)))) throw badFile();
  return bytes;
}

function fileKey(affiliateId: string, uploadId: string) {
  return "w9/" + affiliateId + "/" + uploadId + ".pdf";
}

function matchesFile(file: StoredFile | null, fingerprint: string, size: number) {
  return file?.size === size && file.customMetadata?.fingerprint === fingerprint;
}

function changedTaxSetup() {
  return new PortalProblem(409, "Tax setup changed. Open the saved details before submitting again.");
}

function uploadById(db: D1Database, affiliateId: string, id: string) {
  return record<TaxUpload>(db, "SELECT * FROM portal_tax_submissions WHERE affiliate_id = ? AND id = ?", affiliateId, id);
}

async function confirmTaxUpload(db: D1Database, bucket: PortalTaxFiles, actor: Actor, upload: TaxUpload) {
  const affiliateId = taxAffiliateId(actor);
  if (!affiliateId || affiliateId !== upload.affiliate_id) throw new PortalProblem(404, "This upload is unavailable.");
  const stored = await bucket.head(fileKey(affiliateId, upload.id));
  if (!stored && !upload.submitted_at) {
    throw new PortalProblem(409, "The PDF did not reach the portal. Return to Tax setup and choose the file again.");
  }
  if (!matchesFile(stored, upload.request_hash, upload.file_bytes)) {
    throw new PortalProblem(503, "The saved W-9 could not be verified. Open Tax setup and contact Chris if the issue continues.");
  }
  if (upload.submitted_at) return;

  // Each PDF is reserved before storage. Only the current version of an eligible affiliate can be confirmed.
  const result = await statement(db, `UPDATE portal_tax_submissions SET submitted_at = ?
    WHERE id = ? AND affiliate_id = ? AND submitted_at IS NULL
      AND EXISTS (SELECT 1 FROM portal_affiliates WHERE id = ? AND issuer = ? AND subject = ?
        AND status = 'approved' AND access_revoked = 0)
      AND previous_id = COALESCE((SELECT id FROM portal_tax_submissions WHERE affiliate_id = ?
        AND submitted_at IS NOT NULL ORDER BY version DESC LIMIT 1), '')`,
  new Date().toISOString(), upload.id, affiliateId, affiliateId, actor.identity.issuer, actor.identity.subject, affiliateId).run();
  if (!result.meta.changes && !(await uploadById(db, affiliateId, upload.id))?.submitted_at) throw changedTaxSetup();
}

export async function resumeTaxSetup(db: D1Database, bucket: PortalTaxFiles, actor: Actor, form: URLSearchParams) {
  const affiliateId = taxAffiliateId(actor);
  const id = field(form, "upload", 36, true);
  if (!affiliateId || !idPattern.test(id)) throw new PortalProblem(404, "This upload is unavailable.");
  const upload = await uploadById(db, affiliateId, id);
  if (!upload) throw new PortalProblem(404, "This upload is unavailable.");
  await confirmTaxUpload(db, bucket, actor, upload);
}

export async function submitTaxSetup(db: D1Database, bucket: PortalTaxFiles, actor: Actor, request: Request) {
  const affiliateId = taxAffiliateId(actor);
  if (!affiliateId) throw new PortalProblem(404, "This page is unavailable.");

  const form = await readTaxForm(request);
  const text = textFields(form);
  const id = requestId(field(text, "request_id", 36, true));
  const previous = field(text, "prior", 36);
  if (previous && !idPattern.test(previous)) throw changedTaxSetup();
  const classification = field(text, "classification", 16, true);
  if (!Object.hasOwn(taxClassifications, classification)) throw new PortalProblem(400, "Choose the classification shown on Form W-9.");
  const payee = payeeFields.map(({ key, max, required }) => field(text, key, max, required));
  const bytes = await pdfBytes(form);
  const checksum = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  const fingerprint = await digest(JSON.stringify([affiliateId, previous, classification, payee, Array.from(checksum)]));
  const findUpload = async () => await uploadById(db, affiliateId, id) ?? await record<TaxUpload>(db,
    "SELECT * FROM portal_tax_submissions WHERE affiliate_id = ? AND request_hash = ?", affiliateId, fingerprint);
  let upload = await findUpload();
  if (!upload) {
    await statement(db, `INSERT INTO portal_tax_submissions
      (id, affiliate_id, version, previous_id, started_at, classification, legal_name, business_name,
       address, unit, city, region, postal_code, country, file_bytes, request_hash)
      SELECT ?, a.id, COALESCE(prior.version, 0) + 1, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      FROM portal_affiliates a LEFT JOIN portal_tax_submissions prior ON prior.id = (
        SELECT id FROM portal_tax_submissions WHERE affiliate_id = a.id AND submitted_at IS NOT NULL
        ORDER BY version DESC LIMIT 1)
      WHERE a.id = ? AND a.issuer = ? AND a.subject = ? AND a.status = 'approved' AND a.access_revoked = 0
        AND COALESCE(prior.id, '') = ?
      ON CONFLICT DO NOTHING`, id, previous, new Date().toISOString(), classification, ...payee, bytes.byteLength, fingerprint,
    affiliateId, actor.identity.issuer, actor.identity.subject, previous).run();
    upload = await findUpload();
  }
  if (!upload || upload.request_hash !== fingerprint) throw changedTaxSetup();

  if (!upload.submitted_at) {
    await bucket.put(fileKey(affiliateId, upload.id), bytes, {
      onlyIf: new Headers({ "If-None-Match": "*" }),
      customMetadata: { fingerprint },
    });
  }
  await confirmTaxUpload(db, bucket, actor, upload);
}

export async function reviewTaxSetup(db: D1Database, actor: Actor, form: URLSearchParams) {
  if (actor.role !== "owner") throw new PortalProblem(404, "This page is unavailable.");
  const affiliateId = field(form, "id", 36, true);
  const uploadId = field(form, "upload", 36, true);
  const reviewVersion = Number(field(form, "version", 10, true));
  if (!idPattern.test(affiliateId) || !idPattern.test(uploadId) || !Number.isSafeInteger(reviewVersion) || reviewVersion < 1) throw changedTaxSetup();
  const status = field(form, "review", 20, true);
  if (status !== "reviewed" && status !== "needs-update") throw new PortalProblem(400, "Choose a tax setup review decision.");

  await change(db, actor.identity.subject, requestId(field(form, "request_id", 36, true)), "tax-review", uploadId, [reviewVersion, status],
    `UPDATE portal_tax_submissions SET review_status = ?, reviewed_at = ?, review_version = review_version + 1
      WHERE id = ? AND affiliate_id = ? AND review_version = ? AND review_status != ? AND submitted_at IS NOT NULL
        AND id = (SELECT id FROM portal_tax_submissions WHERE affiliate_id = ? AND submitted_at IS NOT NULL ORDER BY version DESC LIMIT 1)`,
    [status, new Date().toISOString(), uploadId, affiliateId, reviewVersion, status, affiliateId]);
}

export async function downloadTaxDocument(request: Request, db: D1Database, bucket: PortalTaxFiles, actor: Actor, affiliateId: string, uploadId: string) {
  if (actor.role !== "owner") throw new PortalProblem(404, "This page is unavailable.");
  const row = await record<{ request_hash: string; file_bytes: number }>(db,
    "SELECT request_hash, file_bytes FROM portal_tax_submissions WHERE affiliate_id = ? AND id = ? AND submitted_at IS NOT NULL", affiliateId, uploadId);
  if (!row) throw new PortalProblem(404, "This W-9 is unavailable.");
  const key = fileKey(affiliateId, uploadId);
  const file = request.method === "HEAD" ? await bucket.head(key) : await bucket.get(key);
  if (!matchesFile(file, row.request_hash, row.file_bytes)) {
    if (file && "body" in file) await (file.body as ReadableStream).cancel();
    throw new PortalProblem(503, "The saved W-9 document is temporarily unavailable.");
  }
  return privateResponse(file && "body" in file ? file.body as ReadableStream : null, 200, {
    "Content-Type": "application/pdf",
    "Content-Disposition": 'attachment; filename="form-w-9.pdf"',
    "Content-Length": String(row.file_bytes),
    "Referrer-Policy": "no-referrer",
  });
}
