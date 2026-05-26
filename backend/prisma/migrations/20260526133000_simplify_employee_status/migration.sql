ALTER TYPE "EmployeeStatus" RENAME TO "EmployeeStatus_old";

CREATE TYPE "EmployeeStatus" AS ENUM ('ONBOARDING', 'ACTIVE', 'INACTIVE');

ALTER TABLE "employees" ALTER COLUMN "status" DROP DEFAULT;

ALTER TABLE "employees"
  ALTER COLUMN "status" TYPE "EmployeeStatus"
  USING (
    CASE
      WHEN "status"::text = 'ONBOARDING' THEN 'ONBOARDING'::"EmployeeStatus"
      WHEN "status"::text = 'CANCELLED' THEN 'INACTIVE'::"EmployeeStatus"
      ELSE 'ACTIVE'::"EmployeeStatus"
    END
  );

ALTER TABLE "employees" ALTER COLUMN "status" SET DEFAULT 'ONBOARDING';

DROP TYPE "EmployeeStatus_old";
