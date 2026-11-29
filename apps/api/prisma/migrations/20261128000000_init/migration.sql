CREATE TABLE "Snapshot" (
  "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
  "city" TEXT NOT NULL,
  "capturedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "temperature" REAL,
  "weather" TEXT NOT NULL,
  "localTime" TEXT NOT NULL,
  "recommendation" TEXT NOT NULL
);
CREATE INDEX "Snapshot_city_capturedAt_idx" ON "Snapshot"("city", "capturedAt");
