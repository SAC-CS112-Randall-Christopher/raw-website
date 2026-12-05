-- Aggregate counters only: no form contents, visitor IDs, IPs or full URLs.
CREATE TABLE IF NOT EXISTS marketing_daily (
  day TEXT NOT NULL,
  event TEXT NOT NULL,
  page TEXT NOT NULL,
  landing TEXT NOT NULL,
  channel TEXT NOT NULL,
  campaign TEXT NOT NULL,
  environment TEXT NOT NULL CHECK(environment IN ('production','test')),
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(day,event,page,landing,channel,campaign,environment)
) WITHOUT ROWID;

-- Keep the original table readable across deployment and rollback.
CREATE TABLE IF NOT EXISTS marketing_daily_v2 (
  day TEXT NOT NULL,
  event TEXT NOT NULL,
  page TEXT NOT NULL,
  landing TEXT NOT NULL,
  channel TEXT NOT NULL,
  campaign TEXT NOT NULL,
  environment TEXT NOT NULL CHECK(environment IN ('production','test')),
  device TEXT NOT NULL CHECK(device IN ('unknown','mobile','desktop')),
  service TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(day,event,page,landing,channel,campaign,environment,device,service)
) WITHOUT ROWID;

CREATE VIEW IF NOT EXISTS marketing_report AS
SELECT day,event,page,landing,channel,campaign,environment,'unknown' AS device,'none' AS service,count
FROM marketing_daily
UNION ALL
SELECT day,event,page,landing,channel,campaign,environment,device,service,count
FROM marketing_daily_v2;
