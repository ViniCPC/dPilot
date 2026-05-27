import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { ConversationStep } from '../../../generated/prisma/enums';
import { ClaudeService } from '../claude.service';
import { ConversationStateService } from '../conversation-state.service';
import type { WaIncomingMessage } from '../types/wa-incoming-message';
import { WhatsAppService } from '../whatsapp.service';
import type { IMessageHandler } from './message-handler.interface';

@Injectable()
export class EmployeeAvailabilityHandler implements IMessageHandler {
  constructor(
    private readonly claudeService: ClaudeService,
    private readonly conversationStateService: ConversationStateService,
    private readonly eventEmitter: EventEmitter2,
    private readonly whatsAppService: WhatsAppService,
  ) {}

  async handle(message: WaIncomingMessage): Promise<void> {
    const employeeSlots = await this.claudeService.parseAvailability(
      message.text,
    );

    if (!employeeSlots) {
      await this.whatsAppService.sendText(
        message.from,
        'Nao consegui entender os horarios. Pode descrever de outra forma? Por exemplo: "Posso na sexta das 9h às 12h".',
      );
      return;
    }

    await this.conversationStateService.transition(
      message.from,
      ConversationStep.AWAITING_CLINIC_RESPONSE,
      { employeeSlots },
      'employee_availability',
    );

    this.eventEmitter.emit('conversation.employee_availability_collected', {
      phone: message.from,
      employeeSlots,
    });
  }
}
