-- Separate D1 database for private RAW affiliate operations. No marketing tables.
CREATE TABLE portal_auth_attempts (
  state_hash TEXT PRIMARY KEY,
  nonce TEXT NOT NULL,
  verifier TEXT NOT NULL,
  return_to TEXT NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX portal_auth_attempts_expiry ON portal_auth_attempts(expires);

CREATE TABLE portal_sessions (
  token_hash TEXT PRIMARY KEY,
  issuer TEXT NOT NULL,
  subject TEXT NOT NULL,
  email TEXT NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX portal_sessions_expiry ON portal_sessions(expires);

CREATE TABLE portal_affiliates (
  id TEXT PRIMARY KEY,
  issuer TEXT NOT NULL,
  subject TEXT NOT NULL,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  note TEXT NOT NULL,
  terms_version TEXT NOT NULL,
  applied_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','suspended','ended')),
  code TEXT UNIQUE COLLATE NOCASE,
  access_revoked INTEGER NOT NULL DEFAULT 0 CHECK (access_revoked IN (0,1)),
  version INTEGER NOT NULL DEFAULT 1,
  request_hash TEXT NOT NULL,
  UNIQUE (issuer, subject)
);
CREATE INDEX portal_affiliates_status ON portal_affiliates(status, applied_at, id);
CREATE TRIGGER portal_revoke_affiliate_sessions AFTER UPDATE OF access_revoked ON portal_affiliates
WHEN NEW.access_revoked = 1 BEGIN
  DELETE FROM portal_sessions WHERE issuer = NEW.issuer AND subject = NEW.subject;
END;

-- An intake record holds the submitted evidence. CF owns the prospect/customer and Task.
CREATE TABLE portal_intake (
  id TEXT PRIMARY KEY,
  affiliate_id TEXT REFERENCES portal_affiliates(id),
  source TEXT NOT NULL CHECK (source IN ('website','affiliate','offline')),
  channel TEXT NOT NULL,
  source_method TEXT NOT NULL,
  supplied_code TEXT,
  attribution TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL COLLATE NOCASE,
  business TEXT NOT NULL COLLATE NOCASE,
  message TEXT NOT NULL,
  permission TEXT NOT NULL,
  original_json TEXT,
  received_at TEXT NOT NULL,
  received_day TEXT NOT NULL,
  request_hash TEXT NOT NULL,
  delivery TEXT NOT NULL DEFAULT 'portal' CHECK (delivery IN ('portal','sending','delivered','uncertain','failed','reconciled')),
  delivery_started_at TEXT,
  credit TEXT NOT NULL DEFAULT 'received' CHECK (credit IN ('received','review','accepted','declined')),
  stage TEXT NOT NULL DEFAULT 'received' CHECK (stage IN ('received','qualified','consultation-booked','consultation-held','consultation-missed','proposal-sent','started','closed')),
  stage_ref TEXT,
  stage_day TEXT,
  crm_id TEXT,
  task_id TEXT,
  partner_note TEXT NOT NULL DEFAULT '',
  plan TEXT,
  term TEXT CHECK (term IN ('monthly','six','twelve')),
  terms_version TEXT,
  award_cents INTEGER CHECK (award_cents >= 0),
  installments INTEGER CHECK (installments > 0),
  first_period TEXT,
  closed_day TEXT,
  version INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX portal_intake_affiliate ON portal_intake(affiliate_id, received_at, id);
CREATE INDEX portal_intake_date ON portal_intake(received_day, id);
CREATE INDEX portal_intake_business ON portal_intake(business);
CREATE INDEX portal_intake_email ON portal_intake(email);
CREATE UNIQUE INDEX portal_intake_accepted_customer ON portal_intake(crm_id) WHERE credit = 'accepted';

CREATE TABLE portal_changes (
  id TEXT PRIMARY KEY,
  actor TEXT NOT NULL,
  kind TEXT NOT NULL,
  record_id TEXT NOT NULL,
  details TEXT NOT NULL,
  request_hash TEXT NOT NULL,
  added_at TEXT NOT NULL
);
CREATE INDEX portal_changes_record ON portal_changes(record_id, added_at, id);
CREATE INDEX portal_changes_kind ON portal_changes(kind, added_at, record_id);

CREATE TABLE portal_threads (
  id TEXT PRIMARY KEY,
  affiliate_id TEXT NOT NULL REFERENCES portal_affiliates(id),
  intake_id TEXT REFERENCES portal_intake(id),
  title TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  last_sender TEXT NOT NULL CHECK (last_sender IN ('affiliate','owner'))
);
CREATE INDEX portal_threads_affiliate ON portal_threads(affiliate_id, updated_at, id);
CREATE INDEX portal_threads_inbox ON portal_threads(last_sender, updated_at, id);
CREATE TABLE portal_messages (
  id TEXT PRIMARY KEY,
  thread_id TEXT NOT NULL REFERENCES portal_threads(id),
  sender TEXT NOT NULL CHECK (sender IN ('affiliate','owner')),
  author TEXT NOT NULL,
  body TEXT NOT NULL,
  added_at TEXT NOT NULL,
  request_hash TEXT NOT NULL
);
CREATE INDEX portal_messages_thread ON portal_messages(thread_id, added_at, id);
CREATE TRIGGER portal_message_updates_thread AFTER INSERT ON portal_messages BEGIN
  UPDATE portal_threads SET updated_at = NEW.added_at, last_sender = NEW.sender WHERE id = NEW.thread_id;
END;

-- Manual verified evidence. An eligible receipt and its earning are one atomic row.
CREATE TABLE portal_payments (
  id TEXT PRIMARY KEY,
  intake_id TEXT NOT NULL REFERENCES portal_intake(id),
  reference TEXT NOT NULL UNIQUE COLLATE NOCASE,
  period TEXT NOT NULL,
  term TEXT NOT NULL CHECK (term IN ('monthly','six','twelve')),
  plan TEXT NOT NULL,
  cents INTEGER NOT NULL CHECK (cents >= 0),
  cleared_day TEXT NOT NULL,
  classification TEXT NOT NULL CHECK (classification IN ('earned','service-only','excluded','review')),
  award_cents INTEGER NOT NULL CHECK (award_cents >= 0),
  due_day TEXT,
  note TEXT NOT NULL,
  resolution TEXT,
  verified_by TEXT NOT NULL,
  verified_at TEXT NOT NULL,
  request_hash TEXT NOT NULL
);
CREATE UNIQUE INDEX portal_payments_earning ON portal_payments(intake_id, period) WHERE classification = 'earned';
CREATE INDEX portal_payments_referral ON portal_payments(intake_id, cleared_day, id);

CREATE TABLE portal_payouts (
  id TEXT PRIMARY KEY,
  affiliate_id TEXT NOT NULL REFERENCES portal_affiliates(id),
  reference TEXT NOT NULL UNIQUE COLLATE NOCASE,
  paid_day TEXT NOT NULL,
  cents INTEGER NOT NULL CHECK (cents > 0),
  recorded_by TEXT NOT NULL,
  recorded_at TEXT NOT NULL,
  request_hash TEXT NOT NULL
);
CREATE INDEX portal_payouts_affiliate ON portal_payouts(affiliate_id, paid_day, id);
CREATE TABLE portal_payout_items (
  payment_id TEXT PRIMARY KEY REFERENCES portal_payments(id),
  payout_id TEXT NOT NULL REFERENCES portal_payouts(id)
);
CREATE INDEX portal_payout_items_receipt ON portal_payout_items(payout_id);
CREATE TRIGGER portal_payout_matches_earning BEFORE INSERT ON portal_payout_items
WHEN NOT EXISTS (
  SELECT 1 FROM portal_payments p
  JOIN portal_intake i ON i.id = p.intake_id
  JOIN portal_payouts o ON o.id = NEW.payout_id
  WHERE p.id = NEW.payment_id AND p.classification = 'earned' AND p.award_cents > 0
    AND o.affiliate_id = i.affiliate_id AND o.paid_day >= p.cleared_day
) BEGIN
  SELECT RAISE(ABORT, 'Invalid payout item');
END;

CREATE VIEW portal_earnings AS
SELECT p.id, p.intake_id, i.affiliate_id, p.cleared_day, p.due_day, p.award_cents,
       o.paid_day, o.id AS payout_id
FROM portal_payments p
JOIN portal_intake i ON i.id = p.intake_id
LEFT JOIN portal_payout_items x ON x.payment_id = p.id
LEFT JOIN portal_payouts o ON o.id = x.payout_id
WHERE p.classification = 'earned';

CREATE TABLE portal_campaign_effort (
  id TEXT PRIMARY KEY,
  day TEXT NOT NULL,
  channel TEXT NOT NULL,
  minutes INTEGER NOT NULL CHECK (minutes >= 0),
  cents INTEGER NOT NULL CHECK (cents >= 0),
  note TEXT NOT NULL,
  recorded_by TEXT NOT NULL,
  request_hash TEXT NOT NULL
);
CREATE INDEX portal_campaign_effort_period ON portal_campaign_effort(day, channel);
