const maxBodyBytes = 16_384;
const providerEndpoint = "https://formspree.io/f/mpqvpoza";
const liveOrigin = "https://randallautomationworks.com";

type SubmissionFields = Record<string, unknown>;
type Payload = Record<string, unknown>;

export type WebsiteIntake = (fields: SubmissionFields, payload: Payload, send: (payload: Payload) => Promise<Response>) => Promise<Response>;

type WebsiteSubmission = {
  kind: "inquiry" | "application";
  page: string;
  invalidFields: string;
  previewUnavailable: string;
  payload: (fields: SubmissionFields) => Payload | null;
  intake?: WebsiteIntake;
};

function json(status: number, error?: string) {
  return Response.json(error ? { error } : { ok: true }, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
}

export async function readSubmissionText(request: Request): Promise<string | null> {
  if (!request.body || Number(request.headers.get("Content-Length")) > maxBodyBytes) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let text = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBodyBytes) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
    return text + decoder.decode();
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export function submissionText(fields: SubmissionFields, key: string, max: number) {
  const value = fields[key];
  if (value === undefined) return "";
  if (typeof value !== "string" || value.length > max) throw new Error("Invalid field");
  return value.trim();
}

async function deliver(payload: Payload, origin: string, page: string) {
  try {
    const response = await fetch(providerEndpoint, {
      method: "POST", redirect: "manual", signal: AbortSignal.timeout(12_000),
      headers: { Accept: "application/json", "Content-Type": "application/json", Referer: origin + page, Origin: origin },
      body: JSON.stringify(payload),
    });
    const result = response.ok ? await response.json().catch(() => null) : null;
    if (result && typeof result === "object") {
      const ok = "ok" in result ? result.ok : undefined;
      const next = "next" in result ? result.next : undefined;
      if (ok === true || (ok !== false && typeof next === "string" && next.length > 0)) return json(200);
    }
    if (!response.ok) await response.body?.cancel();
    if (response.status === 429) return json(429, "Too many requests. Wait a moment and try again.");
  } catch {
    // A transport failure is reported without logging any submitted information.
  }
  return json(502, "The message service is unavailable. Try again or contact Chris directly.");
}

export async function handleWebsiteSubmission(request: Request, submission: WebsiteSubmission) {
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST", "Cache-Control": "no-store" } });
  const url = new URL(request.url);
  if (request.headers.get("Origin") !== url.origin || request.headers.get("Sec-Fetch-Site") === "cross-site") return json(403, "Use the " + submission.kind + " form on the RAW website.");
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("Content-Type") ?? "")) return json(415, "Use the RAW " + submission.kind + " form.");
  const text = await readSubmissionText(request);
  let fields: SubmissionFields;
  try {
    const input: unknown = JSON.parse(text ?? "null");
    if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Invalid form");
    fields = input as SubmissionFields;
  } catch {
    return json(400, "Check your " + submission.kind + " and try again.");
  }
  if (fields._gotcha) return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

  let payload;
  try {
    payload = submission.payload(fields);
  } catch {
    return json(400, "Check your " + submission.kind + " and try again.");
  }
  if (!payload) return json(400, submission.invalidFields);
  if (url.origin !== liveOrigin) return json(503, submission.previewUnavailable);

  // The existing provider stays available wherever the portal hasn't been launched.
  const send = (safePayload: Payload) => deliver(safePayload, url.origin, submission.page);
  return submission.intake ? submission.intake(fields, payload, send) : send(payload);
}
