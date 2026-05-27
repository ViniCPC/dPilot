import { Injectable, Logger } from '@nestjs/common';
import { ConversationStep } from '../../generated/prisma/enums';
import { ConversationStateService } from './conversation-state.service';
import { ClinicResponseHandler } from './handlers/clinic-response.handler';
import { EmployeeAvailabilityHandler } from './handlers/employee-availability.handler';
import type { IMessageHandler } from './handlers/message-handler.interface';
import { ConfirmationHandler } from './handlers/confirmation.handler';
import type { WaIncomingMessage } from './types/wa-incoming-message';
import { maskPhone } from './utils/mask-phone';
import { WhatsAppService } from './whatsapp.service';

@Injectable()
export class MessageDispatcher {
  private readonly logger = new Logger(MessageDispatcher.name);
  private readonly handlers: Map<ConversationStep, IMessageHandler>;

  constructor(
    private readonly conversationStateService: ConversationStateService,
    private readonly whatsAppService: WhatsAppService,
    employeeAvailabilityHandler: EmployeeAvailabilityHandler,
    clinicResponseHandler: ClinicResponseHandler,
    confirmationHandler: ConfirmationHandler,
  ) {
    this.handlers = new Map<ConversationStep, IMessageHandler>([
      [
        ConversationStep.AWAITING_EMPLOYEE_AVAILABILITY,
        employeeAvailabilityHandler,
      ],
      [ConversationStep.AWAITING_CLINIC_RESPONSE, clinicResponseHandler],
      [ConversationStep.AWAITING_EMPLOYEE_CONFIRMATION, confirmationHandler],
    ]);
  }

  async dispatch(message: WaIncomingMessage): Promise<void> {
    const currentState = await this.conversationStateService.getCurrent(
      message.from,
    );

    await this.markAsReadSafely(message.id);

    if (!currentState) {
      this.logger.debug({
        event: 'whatsapp.message.ignored_no_conversation',
        messageId: message.id,
        from: maskPhone(message.from),
      });
      return;
    }

    if (
      currentState.state === ConversationStep.IDLE ||
      currentState.state === ConversationStep.COMPLETED
    ) {
      this.logger.debug({
        event: 'whatsapp.message.ignored_inactive_state',
        messageId: message.id,
        state: currentState.state,
      });
      return;
    }

    const handler = this.handlers.get(currentState.state);

    if (!handler) {
      this.logger.debug({
        event: 'whatsapp.message.ignored_without_handler',
        messageId: message.id,
        state: currentState.state,
      });
      return;
    }

    try {
      await handler.handle(message, currentState);
    } catch (error) {
      this.logger.error(
        {
          event: 'whatsapp.message.handler_failed',
          messageId: message.id,
          state: currentState.state,
        },
        error instanceof Error ? error.stack : String(error),
      );

      await this.conversationStateService.incrementRetry(
        message.from,
        'handler_error',
      );
      await this.whatsAppService.sendText(
        message.from,
        'Tive um problema ao processar sua resposta. Pode tentar novamente?',
      );
    }
  }

  private async markAsReadSafely(messageId: string) {
    try {
      await this.whatsAppService.markAsRead(messageId);
    } catch (error) {
      this.logger.warn({
        event: 'whatsapp.message.mark_read_failed',
        messageId,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
}
