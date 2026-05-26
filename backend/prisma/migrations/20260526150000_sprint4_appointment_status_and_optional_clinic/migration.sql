ALTER TYPE "AppointmentStatus" RENAME TO "AppointmentStatus_old";

CREATE TYPE "AppointmentStatus" AS ENUM (
  'PENDING',
  'PENDING_CONFIRMATION',
  'CONFIRMED',
  'CANCELLED',
  'NO_AVAILABILITY'
);

ALTER TABLE "appointments" ALTER COLUMN "status" DROP DEFAULT;

ALTER TABLE "appointments"
  ALTER COLUMN "status" TYPE "AppointmentStatus"
  USING (
    CASE
      WHEN "status"::text = 'PENDING_CONFIRMATION' THEN 'PENDING_CONFIRMATION'::"AppointmentStatus"
      WHEN "status"::text IN ('CONFIRMED', 'CLINIC_CONFIRMED', 'COMPLETED') THEN 'CONFIRMED'::"AppointmentStatus"
      WHEN "status"::text = 'CANCELLED' THEN 'CANCELLED'::"AppointmentStatus"
      WHEN "status"::text IN ('NO_AVAILABILITY', 'FAILED') THEN 'NO_AVAILABILITY'::"AppointmentStatus"
      ELSE 'PENDING'::"AppointmentStatus"
    END
  );

ALTER TABLE "appointments" ALTER COLUMN "status" SET DEFAULT 'PENDING';

DROP TYPE "AppointmentStatus_old";

ALTER TABLE "appointments" DROP CONSTRAINT "appointments_clinicId_fkey";

ALTER TABLE "appointments" ALTER COLUMN "clinicId" DROP NOT NULL;

ALTER TABLE "appointments"
  ADD CONSTRAINT "appointments_clinicId_fkey"
  FOREIGN KEY ("clinicId") REFERENCES "clinics"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
