CREATE TABLE "LoginAttempt" (
  "key" TEXT PRIMARY KEY,
  "failures" INTEGER NOT NULL,
  "strikes" INTEGER NOT NULL,
  "lockedUntil" TIMESTAMP(3),
  "expiresAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "LoginAttempt_expiresAt_idx" ON "LoginAttempt"("expiresAt");
