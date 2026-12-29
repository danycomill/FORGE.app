-- CreateTable
CREATE TABLE "Run" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL,
    "date" DATE NOT NULL,
    "durationSec" INTEGER NOT NULL,
    "distanceM" INTEGER NOT NULL,
    "counts" BOOLEAN NOT NULL,
    "capturedM2" INTEGER NOT NULL DEFAULT 0,
    "stolenM2" INTEGER NOT NULL DEFAULT 0,
    "reinforcedM2" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Run_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ZoneHeat" (
    "zone" TEXT NOT NULL,
    "userId" UUID NOT NULL,
    "heat" DOUBLE PRECISION NOT NULL,
    "heatAt" TIMESTAMP(3) NOT NULL,
    "lastOn" DATE NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "ZoneHeat_pkey" PRIMARY KEY ("zone","userId")
);

-- CreateIndex
CREATE INDEX "Run_userId_startedAt_id_idx" ON "Run"("userId", "startedAt" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "Run_date_idx" ON "Run"("date");

-- CreateIndex
CREATE INDEX "ZoneHeat_userId_idx" ON "ZoneHeat"("userId");

-- CreateIndex
CREATE INDEX "ZoneHeat_lat_lng_idx" ON "ZoneHeat"("lat", "lng");

-- AddForeignKey
ALTER TABLE "Run" ADD CONSTRAINT "Run_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ZoneHeat" ADD CONSTRAINT "ZoneHeat_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Solo entra la API: la Data API de Supabase no puede leerlas.
ALTER TABLE "Run" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ZoneHeat" ENABLE ROW LEVEL SECURITY;
