-- Create mail only for new portal events. Existing applications and conversations stay quiet.
CREATE INDEX portal_intake_accepted_partner ON portal_intake(affiliate_id, received_day) WHERE credit = 'accepted';

CREATE TABLE portal_mail (
  event_key TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('application','approval','question','reply')),
  affiliate_id TEXT NOT NULL REFERENCES portal_affiliates(id) ON DELETE CASCADE,
  thread_id TEXT REFERENCES portal_threads(id) ON DELETE CASCADE,
  state TEXT NOT NULL DEFAULT 'pending' CHECK (state IN ('pending','sending','accepted','review','skipped')),
  available_at INTEGER NOT NULL DEFAULT (unixepoch()),
  first_attempt_at INTEGER,
  attempts INTEGER NOT NULL DEFAULT 0,
  provider_id TEXT,
  issue TEXT
);
CREATE INDEX portal_mail_due ON portal_mail(state, available_at);

CREATE TRIGGER portal_mail_application AFTER INSERT ON portal_affiliates BEGIN
  INSERT INTO portal_mail(event_key, kind, affiliate_id)
  VALUES ('application/' || NEW.id, 'application', NEW.id);
END;
CREATE TRIGGER portal_mail_approval AFTER UPDATE OF status ON portal_affiliates
WHEN NEW.status = 'approved' AND OLD.status <> 'approved' BEGIN
  INSERT INTO portal_mail(event_key, kind, affiliate_id)
  VALUES ('approval/' || NEW.id || '/' || NEW.version, 'approval', NEW.id);
END;
CREATE TRIGGER portal_mail_message AFTER INSERT ON portal_messages BEGIN
  INSERT INTO portal_mail(event_key, kind, affiliate_id, thread_id)
  SELECT 'message/' || NEW.id, CASE NEW.sender WHEN 'owner' THEN 'reply' ELSE 'question' END,
    t.affiliate_id, t.id FROM portal_threads t WHERE t.id = NEW.thread_id;
END;
