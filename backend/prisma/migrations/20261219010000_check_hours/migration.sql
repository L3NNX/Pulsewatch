BEGIN;

CREATE TABLE "check_hours" (
  "monitor_id" TEXT NOT NULL REFERENCES "monitors"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "checked_at" TIMESTAMP(3) NOT NULL,
  "total" INTEGER NOT NULL,
  "passed" INTEGER NOT NULL,
  "timed" INTEGER NOT NULL,
  "elapsed" BIGINT NOT NULL,
  PRIMARY KEY ("monitor_id", "checked_at")
);

UPDATE monitors SET interval_seconds = 300, updated_at = now() AT TIME ZONE 'UTC'
WHERE user_id IN (SELECT id FROM users WHERE email = 'demo@pulsewatch.dev')
AND (name, url, interval_seconds) IN (
  ('Public API Gateway', 'https://httpbin.org/status/200', 60),
  ('Auth Service Health', 'https://api.github.com', 120)
);

COMMIT;
