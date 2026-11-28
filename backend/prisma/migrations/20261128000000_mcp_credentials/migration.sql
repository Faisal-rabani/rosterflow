CREATE TABLE "McpCredential" (
  "organizationId" TEXT NOT NULL,
  "subject" TEXT NOT NULL,
  "digest" TEXT NOT NULL UNIQUE,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "canSaveDrafts" BOOLEAN NOT NULL,
  PRIMARY KEY ("organizationId", "subject"),
  FOREIGN KEY ("organizationId", "subject") REFERENCES "Membership"("organizationId", "subject") ON DELETE CASCADE ON UPDATE CASCADE
);
