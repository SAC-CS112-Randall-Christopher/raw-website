import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";

const issuer = "https://accounts.google.com";
const key = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"), { timeoutDuration: 5000 });
const sessionCookie = "__Host-raw-portal";
const loginCookie = "__Host-raw-portal-flow";
const receiptCookie = "__Host-raw-portal-receipt";
const sessionLifetime = 8 * 60 * 60;
const attemptLifetime = 5 * 60;
const tokenSyntax = /^[a-f0-9]{64}$/;
export const portalRoot = "/portal";
export const googleCallback = "/portal/auth/google/callback";

export type PortalConfig = {
  origin: string;
  clientId: string;
  clientSecret: string;
  ownerEmail: string;
  ownerSubject?: string;
  publicEnabled: boolean;
  testEmail?: string;
};

type Identity = { issuer: string; subject: string; email: string };
type AffiliateStatus = "pending" | "approved" | "suspended" | "ended";
export type Affiliate = { id: string; email: string; name: string; status: AffiliateStatus; code: string | null; version: number; access_revoked: number };
export type Actor =
  | { role: "owner" | "owner-setup" | "applicant"; identity: Identity }
  | { role: "affiliate"; identity: Identity; affiliate: Affiliate };

const now = () => Math.floor(Date.now() / 1000);

export function portalPath(path: string) {
  return path === portalRoot || path.startsWith(portalRoot + "/");
}

function canSignIn(email: string, config: PortalConfig) {
  return config.publicEnabled || email === config.ownerEmail || email === config.testEmail;
}

export const idPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

function safeReturn(raw: string | null) {
  if (!raw) return portalRoot;
  if (/^\/portal(?:\/(?:overview|analytics|affiliates|referrals|commissions|questions|measurement|resources|faq|tax))?$/.test(raw)) return raw;
  const detail = /^\/portal\/(?:affiliates|questions|referrals|tax)\/([^/]+)$/.exec(raw);
  return detail && idPattern.test(detail[1]) ? raw : portalRoot;
}

export function randomToken() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), x => x.toString(16).padStart(2, "0")).join("");
}

async function sha256(value: string) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
}

export async function digest(value: string) {
  return Array.from(await sha256(value), x => x.toString(16).padStart(2, "0")).join("");
}

function readCookie(request: Request, name: string): string | undefined {
  const match = request.headers.get("Cookie")?.split(";").map(part => part.trim())
    .filter(part => part.startsWith(name + "="));
  if (match?.length !== 1) return;
  const value = match[0].slice(name.length + 1);
  return tokenSyntax.test(value) ? value : undefined;
}

function cookie(name: string, value: string, age: number) {
  return `${name}=${value}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`;
}

export function privateResponse(body: BodyInit | null, status = 200, extra?: HeadersInit) {
  const headers = new Headers({
    "Cache-Control": "private, no-store, no-transform",
    "Content-Type": "text/html; charset=utf-8",
    "Content-Security-Policy": "default-src 'none'; style-src 'self' 'unsafe-inline'; script-src 'self'; img-src 'self'; font-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self' https://accounts.google.com",
    "Referrer-Policy": "same-origin",
    "X-Content-Type-Options": "nosniff",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
    "X-Frame-Option": "DENY",
  });
  new Headers(extra).forEach((value, name) => headers.set(name, value));
  return new Response(body, { status, headers });
}

export function portalRedirect(to: string, cookies: string[] = []) {
  const response = privateResponse(null, 303, { Location: to, "Referrer-Policy": "no-referrer" });
  for (const value of cookies) response.headers.append("Set-Cookie", value);
  return response;
}

export function receiptRedirect(to: string) {
  const notice = new URL(to, "https://portal.invalid").searchParams.get("notice");
  return portalRedirect(to, notice ? [cookie(receiptCookie, notice, 60)] : []);
}

export function canShowReceipt(request: Request, notice: string) {
  return !!notice && request.headers.get("Cookie")?.split(";").some(part => part.trim() === receiptCookie + "=" + notice);
}

export function clearReceipt(response: Response) {
  response.headers.append("Set-Cookie", cookie(receiptCookie, "", 0));
}

export function sameOriginPost(request: Request, origin: string) {
  return request.headers.get("Origin") === origin && request.headers.get("Sec-Fetch-Site") !== "cross-site";
}

export async function beginLogin(request: Request, db: D1Database, config: PortalConfig) {
  const state = randomToken();
  const verifier = randomToken();
  const nonce = randomToken();
  const timestamp = now();
  const browserFlow = readCookie(request, loginCookie);
  await db.batch([
    db.prepare("DELETE FROM portal_auth_attempts WHERE state_hash IN (SELECT state_hash FROM portal_auth_attempts WHERE expires <= ? LIMIT 100)").bind(timestamp),
    db.prepare("DELETE FROM portal_auth_attempts WHERE state_hash = ?").bind(browserFlow ? await digest(browserFlow) : ""),
    db.prepare("INSERT INTO portal_auth_attempts VALUES (?, ?, ?, ?, ?)").bind(
      await digest(state), nonce, verifier, safeReturn(new URL(request.url).searchParams.get("next")), timestamp + attemptLifetime,
    ),
  ]);
  const challenge = btoa(String.fromCharCode(...await sha256(verifier))).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
  const url = new URL(issuer + "/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: config.clientId, redirect_uri: config.origin + googleCallback,
    response_type: "code", scope: "openid email", prompt: "select_account",
    state, nonce, code_challenge: challenge, code_challenge_method: "S256",
  }).toString();
  return portalRedirect(url.href, [cookie(loginCookie, state, attemptLifetime)]);
}

async function verifyGoogleIdentity(token: string, clientId: string, nonce: string, keys: JWTVerifyGetKey = key): Promise<Identity> {
  const { payload } = await jwtVerify(token, keys, {
    algorithms: ["RS256"], issuer: [issuer, "accounts.google.com"], audience: clientId,
    maxTokenAge: attemptLifetime, clockTolerance: 15,
    requiredClaims: ["exp", "iat", "sub", "nonce", "email", "email_verified"],
  });
  if (payload.nonce !== nonce || !payload.sub || payload.sub.length > 128 ||
    typeof payload.email !== "string" || payload.email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email) || payload.email_verified !== true ||
    ((Array.isArray(payload.aud) || payload.azp !== undefined) && payload.azp !== clientId)) {
    throw new Error("Google identity is invalid");
  }
  return { issuer, subject: payload.sub, email: payload.email.trim().toLowerCase() };
}

export async function finishLogin(request: Request, db: D1Database, config: PortalConfig) {
  const params = new URL(request.url).searchParams;
  const state = params.get("state");
  const expired = cookie(loginCookie, "", 0);
  if (!state || state !== readCookie(request, loginCookie) || params.getAll("state").length !== 1) {
    return portalRedirect(portalRoot + "?signin=retry");
  }
  const flow = await db.prepare("DELETE FROM portal_auth_attempts WHERE state_hash = ? AND expires > ? RETURNING nonce, verifier, return_to")
    .bind(await digest(state), now()).first<{ nonce: string; verifier: string; return_to: string }>();
  const code = params.get("code");
  if (!flow || !code || params.getAll("code").length !== 1 || code.length > 2048 || params.has("error")) {
    return portalRedirect(portalRoot + "?signin=retry", [expired]);
  }

  let identity: Identity;
  try {
    // Keep credentials on Google's endpoint. The Worker rejects non-success responses below.
    const tokenResult = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST", redirect: "manual", signal: AbortSignal.timeout(10_000),
      body: new URLSearchParams({
        code, client_id: config.clientId, client_secret: config.clientSecret,
        code_verifier: flow.verifier, grant_type: "authorization_code", redirect_uri: config.origin + googleCallback,
      }),
    });
    if (!tokenResult.ok) throw new Error("Google token exchange failed");
    const tokens: { id_token?: unknown } = await tokenResult.json();
    if (typeof tokens.id_token !== "string" || tokens.id_token.length > 8192) throw new Error("Missing Google identity");
    identity = await verifyGoogleIdentity(tokens.id_token, config.clientId, flow.nonce);
  } catch {
    return portalRedirect(portalRoot + "?signin=retry", [expired]);
  }

  if (!canSignIn(identity.email, config)) return portalRedirect(portalRoot + "?signin=retry", [expired]);
  const revoked = await db.prepare("SELECT access_revoked FROM portal_affiliates WHERE issuer = ? AND subject = ?")
    .bind(identity.issuer, identity.subject).first<number>("access_revoked");
  if (revoked) return portalRedirect(portalRoot + "?signin=retry", [expired]);

  const session = randomToken();
  const prior = readCookie(request, sessionCookie);
  const timestamp = now();
  await db.batch([
    db.prepare("DELETE FROM portal_sessions WHERE token_hash IN (SELECT token_hash FROM portal_sessions WHERE expires <= ? LIMIT 100)").bind(timestamp),
    db.prepare("DELETE FROM portal_sessions WHERE token_hash = ?").bind(prior ? await digest(prior) : ""),
    db.prepare("UPDATE portal_affiliates SET email = ? WHERE issuer = ? AND subject = ? AND access_revoked = 0 AND email <> ?")
      .bind(identity.email, identity.issuer, identity.subject, identity.email),
    db.prepare("INSERT INTO portal_sessions VALUES (?, ?, ?, ?, ?)").bind(
      await digest(session), identity.issuer, identity.subject, identity.email, timestamp + sessionLifetime,
    ),
  ]);

  return portalRedirect(flow.return_to, [expired, cookie(sessionCookie, session, sessionLifetime)]);
}

export async function portalActor(request: Request, db: D1Database, config: PortalConfig): Promise<Actor | null> {
  const session = readCookie(request, sessionCookie);
  if (!session) return null;

  const identity = await db.prepare("SELECT issuer, subject, email FROM portal_sessions WHERE token_hash = ? AND expires > ?")
    .bind(await digest(session), now()).first<Identity>();
  if (!identity || identity.issuer !== issuer || !canSignIn(identity.email, config)) return null;

  if (identity.email === config.ownerEmail && identity.subject === config.ownerSubject) return { role: "owner", identity };
  if (identity.email === config.ownerEmail && !config.ownerSubject) return { role: "owner-setup", identity };
  if (identity.email === config.ownerEmail || identity.subject === config.ownerSubject) return null;

  const affiliate = await db.prepare("SELECT id, email, name, status, code, version, access_revoked FROM portal_affiliates WHERE issuer = ? AND subject = ?")
    .bind(identity.issuer, identity.subject).first<Affiliate>();
  if (affiliate?.access_revoked) return null;
  return affiliate ? { role: "affiliate", identity, affiliate } : { role: "applicant", identity };
}

export async function endSession(request: Request, db: D1Database) {
  const current = readCookie(request, sessionCookie);
  const flow = readCookie(request, loginCookie);
  await db.batch([
    db.prepare("DELETE FROM portal_sessions WHERE token_hash = ?").bind(current ? await digest(current) : ""),
    db.prepare("DELETE FROM portal_auth_attempts WHERE state_hash = ?").bind(flow ? await digest(flow) : ""),
  ]);
  return portalRedirect(portalRoot, [cookie(sessionCookie, "", 0), cookie(loginCookie, "", 0), cookie(receiptCookie, "", 0)]);
}
