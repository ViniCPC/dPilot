CREATE TYPE "ConversationStep" AS ENUM (
    'IDLE',
    'AWAITING_EMPLOYEE_AVAILABILITY',
    'AWAITING_CLINIC_RESPONSE',
    'AWAITING_EMPLOYEE_CONFIRMATION',
    'COMPLETED',
    'FAILED'
);

ALTER TABLE "conversation_states" DROP CONSTRAINT IF EXISTS "conversation_states_employeeId_fkey";
ALTER TABLE "conversation_states" DROP CONSTRAINT IF EXISTS "conversation_states_clinicId_fkey";

DROP INDEX IF EXISTS "conversation_states_phone_actor_key";
DROP INDEX IF EXISTS "conversation_states_phone_idx";
DROP INDEX IF EXISTS "conversation_states_state_idx";

WITH ranked_conversations AS (
    SELECT
        "id",
        row_number() OVER (
            PARTITION BY "phone"
            ORDER BY "updatedAt" DESC, "createdAt" DESC, "id" DESC
        ) AS row_number
    FROM "conversation_states"
)
DELETE FROM "conversation_states"
WHERE "id" IN (
    SELECT "id"
    FROM ranked_conversations
    WHERE row_number > 1
);

ALTER TABLE "conversation_states" ADD COLUMN "appointmentId" TEXT;
ALTER TABLE "conversation_states" ADD COLUMN "nextState" "ConversationStep" NOT NULL DEFAULT 'IDLE';

UPDATE "conversation_states"
SET
    "context" = COALESCE("context", '{}'::jsonb) || jsonb_build_object('retryCount', "retryCount"),
    "nextState" = CASE "state"::text
        WHEN 'AWAITING_EMPLOYEE_AVAILABILITY' THEN 'AWAITING_EMPLOYEE_AVAILABILITY'::"ConversationStep"
        WHEN 'EMPLOYEE_AVAILABILITY_COLLECTED' THEN 'AWAITING_CLINIC_RESPONSE'::"ConversationStep"
        WHEN 'AWAITING_EMPLOYEE_CONFIRMATION' THEN 'AWAITING_EMPLOYEE_CONFIRMATION'::"ConversationStep"
        WHEN 'EMPLOYEE_CONFIRMED' THEN 'COMPLETED'::"ConversationStep"
        WHEN 'EMPLOYEE_DECLINED' THEN 'FAILED'::"ConversationStep"
        WHEN 'AWAITING_CLINIC_SLOTS' THEN 'AWAITING_CLINIC_RESPONSE'::"ConversationStep"
        WHEN 'CLINIC_SLOTS_COLLECTED' THEN 'AWAITING_CLINIC_RESPONSE'::"ConversationStep"
        WHEN 'AWAITING_CLINIC_BOOKING_CONFIRM' THEN 'AWAITING_CLINIC_RESPONSE'::"ConversationStep"
        WHEN 'CLINIC_BOOKING_CONFIRMED' THEN 'COMPLETED'::"ConversationStep"
        WHEN 'COMPLETED' THEN 'COMPLETED'::"ConversationStep"
        WHEN 'CANCELLED' THEN 'FAILED'::"ConversationStep"
        WHEN 'FAILED' THEN 'FAILED'::"ConversationStep"
        ELSE 'IDLE'::"ConversationStep"
    END;

ALTER TABLE "conversation_states" DROP COLUMN IF EXISTS "actor";
ALTER TABLE "conversation_states" DROP COLUMN IF EXISTS "state";
ALTER TABLE "conversation_states" DROP COLUMN IF EXISTS "retryCount";
ALTER TABLE "conversation_states" DROP COLUMN IF EXISTS "lastMessageAt";
ALTER TABLE "conversation_states" DROP COLUMN IF EXISTS "employeeId";
ALTER TABLE "conversation_states" DROP COLUMN IF EXISTS "clinicId";
ALTER TABLE "conversation_states" RENAME COLUMN "nextState" TO "state";

CREATE UNIQUE INDEX "conversation_states_phone_key" ON "conversation_states"("phone");
CREATE INDEX "conversation_states_state_idx" ON "conversation_states"("state");
CREATE INDEX "conversation_states_appointmentId_idx" ON "conversation_states"("appointmentId");

CREATE TABLE "conversation_audit_logs" (
    "id" TEXT NOT NULL,
    "conversationStateId" TEXT NOT NULL,
    "fromStep" "ConversationStep" NOT NULL,
    "toStep" "ConversationStep" NOT NULL,
    "triggeredBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "conversation_audit_logs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "conversation_audit_logs_conversationStateId_createdAt_idx"
ON "conversation_audit_logs"("conversationStateId", "createdAt");

ALTER TABLE "conversation_states"
ADD CONSTRAINT "conversation_states_appointmentId_fkey"
FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "conversation_audit_logs"
ADD CONSTRAINT "conversation_audit_logs_conversationStateId_fkey"
FOREIGN KEY ("conversationStateId") REFERENCES "conversation_states"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

DROP TYPE IF EXISTS "ConversationActor";
DROP TYPE IF EXISTS "ConversationStateEnum";
