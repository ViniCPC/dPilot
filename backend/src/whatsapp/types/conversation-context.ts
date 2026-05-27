export interface TimeSlot {
  startsAt: string;
  endsAt: string;
  label: string;
}

export interface ConversationContext {
  employeeSlots?: TimeSlot[];
  clinicSlots?: TimeSlot[];
  proposedSlot?: TimeSlot;
  reason?: string;
  retryCount: number;
}

export type ConversationContextPatch = Partial<ConversationContext>;
