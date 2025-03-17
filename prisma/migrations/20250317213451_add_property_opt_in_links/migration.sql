-- AlterTable
ALTER TABLE "Property" ADD COLUMN     "optInLink" TEXT;

-- AlterTable
ALTER TABLE "SmsConsent" ADD COLUMN     "propertyId" INTEGER;

-- AddForeignKey
ALTER TABLE "SmsConsent" ADD CONSTRAINT "SmsConsent_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE CASCADE ON UPDATE CASCADE;

