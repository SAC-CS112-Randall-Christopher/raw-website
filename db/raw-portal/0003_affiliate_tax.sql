-- Store payee details in the private portal. Signed forms use the separate private R2 bucket.
CREATE TABLE portal_tax_submissions (
  id TEXT PRIMARY KEY,
  affiliate_id TEXT NOT NULL REFERENCES portal_affiliates(id),
  version INTEGER NOT NULL CHECK (version >= 1),
  previous_id TEXT NOT NULL,
  started_at TEXT NOT NULL,
  submitted_at TEXT,
  legal_name TEXT NOT NULL,
  business_name TEXT NOT NULL,
  classification TEXT NOT NULL,
  address TEXT NOT NULL,
  unit TEXT NOT NULL,
  city TEXT NOT NULL,
  region TEXT NOT NULL,
  postal_code TEXT NOT NULL,
  country TEXT NOT NULL,
  file_bytes INTEGER NOT NULL CHECK (file_bytes BETWEEN 1 AND 5242880),
  request_hash TEXT NOT NULL,
  review_status TEXT NOT NULL DEFAULT 'received' CHECK (review_status IN ('received','reviewed','needs-update')),
  review_version INTEGER NOT NULL DEFAULT 1,
  reviewed_at TEXT,
  UNIQUE (affiliate_id, request_hash)
);
CREATE UNIQUE INDEX portal_tax_submitted_version ON portal_tax_submissions(affiliate_id, version)
WHERE submitted_at IS NOT NULL;
CREATE INDEX portal_tax_pending ON portal_tax_submissions(affiliate_id, previous_id, started_at DESC, id)
WHERE submitted_at IS NULL;
