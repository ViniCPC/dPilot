ALTER TYPE "ClinicIntegrationMode" RENAME TO "ClinicIntegrationMode_old";

CREATE TYPE "ClinicIntegrationMode" AS ENUM ('API', 'WHATSAPP', 'FORM');

ALTER TABLE "clinics" ALTER COLUMN "integrationMode" DROP DEFAULT;

ALTER TABLE "clinics"
  ALTER COLUMN "integrationMode" TYPE "ClinicIntegrationMode"
  USING (
    CASE
      WHEN "integrationMode"::text = 'API_REST' THEN 'API'::"ClinicIntegrationMode"
      ELSE "integrationMode"::text::"ClinicIntegrationMode"
    END
  );

ALTER TABLE "clinics" ALTER COLUMN "integrationMode" SET DEFAULT 'WHATSAPP';

DROP TYPE "ClinicIntegrationMode_old";
