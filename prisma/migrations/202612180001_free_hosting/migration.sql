CREATE TABLE "RateBucket" (
  "key" TEXT PRIMARY KEY,
  "hits" INTEGER NOT NULL DEFAULT 1,
  "expiresAt" TIMESTAMPTZ NOT NULL
);
CREATE INDEX "RateBucket_expiresAt_idx" ON "RateBucket" ("expiresAt");

CREATE TABLE "StoredImage" (
  "key" TEXT PRIMARY KEY,
  "data" BYTEA NOT NULL
);
