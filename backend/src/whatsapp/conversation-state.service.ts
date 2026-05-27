import { Injectable } from '@nestjs/common';
import type { ConversationState } from '../../generated/prisma/client';
import { ConversationStep } from '../../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import { InvalidStateTransitionException } from './invalid-state-transition.exception';
import type {
  ConversationContext,
  ConversationContextPatch,
} from './types/conversation-context';
import {
  DEFAULT_CONVERSATION_CONTEXT,
  mergeContext,
  parseContext,
  toPrismaContext,
} from './utils/conversation-context.parser';

export type ConversationStateSnapshot = Omit<ConversationState, 'context'> & {
  context: ConversationContext;
};

@Injectable()
export class ConversationStateService {
  private static readonly VALID_TRANSITIONS: Record<
    ConversationStep,
    readonly ConversationStep[]
  > = {
    [ConversationStep.IDLE]: [
      ConversationStep.AWAITING_EMPLOYEE_AVAILABILITY,
      ConversationStep.AWAITING_CLINIC_RESPONSE,
      ConversationStep.FAILED,
    ],
    [ConversationStep.AWAITING_EMPLOYEE_AVAILABILITY]: [
      ConversationStep.AWAITING_CLINIC_RESPONSE,
      ConversationStep.AWAITING_EMPLOYEE_CONFIRMATION,
      ConversationStep.FAILED,
    ],
    [ConversationStep.AWAITING_CLINIC_RESPONSE]: [
      ConversationStep.AWAITING_EMPLOYEE_CONFIRMATION,
      ConversationStep.FAILED,
    ],
    [ConversationStep.AWAITING_EMPLOYEE_CONFIRMATION]: [
      ConversationStep.AWAITING_EMPLOYEE_AVAILABILITY,
      ConversationStep.AWAITING_CLINIC_RESPONSE,
      ConversationStep.COMPLETED,
      ConversationStep.FAILED,
    ],
    [ConversationStep.COMPLETED]: [],
    [ConversationStep.FAILED]: [],
  };

  constructor(private readonly prisma: PrismaService) {}

  async getOrCreate(
    phone: string,
    appointmentId?: string,
  ): Promise<ConversationStateSnapshot> {
    const conversationState = await this.prisma.conversationState.upsert({
      where: { phone },
      create: {
        phone,
        appointmentId,
        state: ConversationStep.IDLE,
        context: toPrismaContext(DEFAULT_CONVERSATION_CONTEXT),
      },
      update: appointmentId ? { appointmentId } : {},
    });

    return this.toSnapshot(conversationState);
  }

  async getCurrent(phone: string): Promise<ConversationStateSnapshot | null> {
    const conversationState = await this.prisma.conversationState.findUnique({
      where: { phone },
    });

    if (!conversationState) {
      return null;
    }

    return this.toSnapshot(conversationState);
  }

  async transition(
    phone: string,
    toStep: ConversationStep,
    contextPatch?: ConversationContextPatch,
    triggeredBy = 'system',
  ): Promise<ConversationStateSnapshot> {
    const conversationState = await this.prisma.$transaction(async (tx) => {
      const current = await tx.conversationState.findUniqueOrThrow({
        where: { phone },
      });

      if (!this.isTransitionAllowed(current.state, toStep)) {
        throw new InvalidStateTransitionException(current.state, toStep);
      }

      const context = mergeContext(parseContext(current.context), contextPatch);

      const updated = await tx.conversationState.update({
        where: { phone },
        data: {
          state: toStep,
          context: toPrismaContext(context),
        },
      });

      await tx.conversationAuditLog.create({
        data: {
          conversationStateId: current.id,
          fromStep: current.state,
          toStep,
          triggeredBy,
        },
      });

      return updated;
    });

    return this.toSnapshot(conversationState);
  }

  async incrementRetry(
    phone: string,
    triggeredBy = 'system',
  ): Promise<ConversationStateSnapshot> {
    const conversationState = await this.prisma.$transaction(async (tx) => {
      const current = await tx.conversationState.findUniqueOrThrow({
        where: { phone },
      });

      // Terminal states are no-ops — nothing to retry
      if (
        current.state === ConversationStep.COMPLETED ||
        current.state === ConversationStep.FAILED
      ) {
        return current;
      }

      const context = parseContext(current.context);
      const retryCount = context.retryCount + 1;
      const toStep = retryCount >= 3 ? ConversationStep.FAILED : current.state;

      // Only validate when state actually changes (FAILED transition)
      if (
        toStep !== current.state &&
        !this.isTransitionAllowed(current.state, toStep)
      ) {
        throw new InvalidStateTransitionException(current.state, toStep);
      }

      const updatedContext = mergeContext(context, { retryCount });

      const updated = await tx.conversationState.update({
        where: { phone },
        data: {
          state: toStep,
          context: toPrismaContext(updatedContext),
        },
      });

      await tx.conversationAuditLog.create({
        data: {
          conversationStateId: current.id,
          fromStep: current.state,
          toStep,
          triggeredBy,
        },
      });

      return updated;
    });

    return this.toSnapshot(conversationState);
  }

  private isTransitionAllowed(
    fromStep: ConversationStep,
    toStep: ConversationStep,
  ): boolean {
    return ConversationStateService.VALID_TRANSITIONS[fromStep].includes(
      toStep,
    );
  }

  private toSnapshot(
    conversationState: ConversationState,
  ): ConversationStateSnapshot {
    return {
      ...conversationState,
      context: parseContext(conversationState.context),
    };
  }
}
