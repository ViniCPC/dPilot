import type { Prisma } from '../../../generated/prisma/client';
import type {
  ConversationContext,
  ConversationContextPatch,
  TimeSlot,
} from '../types/conversation-context';

export const DEFAULT_CONVERSATION_CONTEXT: ConversationContext = {
  retryCount: 0,
};

export function mergeContext(
  current: ConversationContext,
  patch?: ConversationContextPatch,
): ConversationContext {
  if (!patch) {
    return current;
  }

  const next: ConversationContext = { ...current };

  if (patch.employeeSlots !== undefined) {
    next.employeeSlots = patch.employeeSlots;
  }

  if (patch.clinicSlots !== undefined) {
    next.clinicSlots = patch.clinicSlots;
  }

  if (patch.proposedSlot !== undefined) {
    next.proposedSlot = patch.proposedSlot;
  }

  if (patch.reason !== undefined) {
    next.reason = patch.reason;
  }

  if (patch.retryCount !== undefined) {
    next.retryCount = patch.retryCount;
  }

  return next;
}

export function parseContext(value: Prisma.JsonValue): ConversationContext {
  if (!isJsonObject(value)) {
    return { ...DEFAULT_CONVERSATION_CONTEXT };
  }

  return {
    employeeSlots: parseSlots(value.employeeSlots),
    clinicSlots: parseSlots(value.clinicSlots),
    proposedSlot: parseSlot(value.proposedSlot),
    reason: typeof value.reason === 'string' ? value.reason : undefined,
    retryCount:
      typeof value.retryCount === 'number'
        ? value.retryCount
        : DEFAULT_CONVERSATION_CONTEXT.retryCount,
  };
}

export function parseSlots(
  value: Prisma.JsonValue | undefined,
): TimeSlot[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }

  const slots = value.flatMap((slot) => {
    const parsedSlot = parseSlot(slot);
    return parsedSlot ? [parsedSlot] : [];
  });

  return slots.length > 0 ? slots : undefined;
}

export function parseSlot(
  value: Prisma.JsonValue | undefined,
): TimeSlot | undefined {
  if (!isJsonObject(value)) {
    return undefined;
  }

  const { startsAt, endsAt, label } = value;

  if (
    typeof startsAt !== 'string' ||
    typeof endsAt !== 'string' ||
    typeof label !== 'string'
  ) {
    return undefined;
  }

  return { startsAt, endsAt, label };
}

export function toPrismaContext(
  context: ConversationContext,
): Prisma.InputJsonObject {
  const value: Record<string, Prisma.InputJsonValue> = {
    retryCount: context.retryCount,
  };

  if (context.employeeSlots) {
    value.employeeSlots = context.employeeSlots.map((slot) => ({ ...slot }));
  }

  if (context.clinicSlots) {
    value.clinicSlots = context.clinicSlots.map((slot) => ({ ...slot }));
  }

  if (context.proposedSlot) {
    value.proposedSlot = { ...context.proposedSlot };
  }

  if (context.reason) {
    value.reason = context.reason;
  }

  return value;
}

export function isJsonObject(
  value: Prisma.JsonValue | undefined,
): value is Prisma.JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
