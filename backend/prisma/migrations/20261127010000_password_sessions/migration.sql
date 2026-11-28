CREATE TABLE "PasswordAccount" (
  "email" TEXT PRIMARY KEY,
  "passwordHash" TEXT NOT NULL,
  "subject" TEXT NOT NULL UNIQUE,
  "organizationId" TEXT NOT NULL
);

CREATE TABLE "PasswordSession" (
  "digest" TEXT PRIMARY KEY,
  "email" TEXT NOT NULL REFERENCES "PasswordAccount"("email") ON DELETE CASCADE ON UPDATE CASCADE,
  "expiresAt" TIMESTAMP(3) NOT NULL
);

CREATE INDEX "PasswordSession_expiresAt_idx" ON "PasswordSession"("expiresAt");
