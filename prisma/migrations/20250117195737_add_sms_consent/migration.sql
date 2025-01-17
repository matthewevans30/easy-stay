-- CreateTable
CREATE TABLE "SmsConsent" (
    "id" SERIAL NOT NULL,
    "phoneNumber" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'waiting',
    "optInMethod" TEXT NOT NULL,
    "optInDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SmsConsent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SmsConsent_phoneNumber_key" ON "SmsConsent"("phoneNumber");

