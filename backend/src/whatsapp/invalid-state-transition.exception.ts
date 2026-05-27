import { ConversationStep } from '../../generated/prisma/enums';

export class InvalidStateTransitionException extends Error {
  constructor(
    readonly fromStep: ConversationStep,
    readonly toStep: ConversationStep,
  ) {
    super(`Invalid conversation transition: ${fromStep} → ${toStep}`);
    this.name = InvalidStateTransitionException.name;
    Error.captureStackTrace(this, this.constructor);
  }
}
