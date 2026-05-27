import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { ConversationStep } from '../../../generated/prisma/enums';
import { ClaudeService } from '../claude.service';
import type { ConversationStateSnapshot } from '../conversation-state.service';
import { ConversationStateService } from '../conversation-state.service';
import { SchedulingService } from '../scheduling.service';
import type { WaIncomingMessage } from '../types/wa-incoming-message';
import { WhatsAppService } from '../whatsapp.service';
import type { IMessageHandler } from './message-handler.interface';

@Injectable()
export class ClinicResponseHandler implements IMessageHandler {
  constructor(
    private readonly claudeService: ClaudeService,
    private readonly conversationStateService: ConversationStateService,
    private readonly eventEmitter: EventEmitter2,
    private readonly schedulingService: SchedulingService,
    private readonly whatsAppService: WhatsAppService,
  ) {}

  async handle(
    message: WaIncomingMessage,
    state: ConversationStateSnapshot,
  ): Promise<void> {
    const clinicSlots = await this.claudeService.parseAvailability(
      message.text,
    );

    if (!clinicSlots) {
      await this.whatsAppService.sendText(
        message.from,
        'Nao consegui entender os horarios da clinica. Pode enviar novamente?',
      );
      return;
    }

    const proposedSlot = this.schedulingService.findBestSlot(
      state.context.employeeSlots,
      clinicSlots,
    );

    if (!proposedSlot) {
      await this.conversationStateService.transition(
        message.from,
        ConversationStep.FAILED,
        { clinicSlots, reason: 'NO_AVAILABILITY' },
        'clinic_response',
      );

      this.eventEmitter.emit('conversation.no_availability', {
        phone: message.from,
        employeeSlots: state.context.employeeSlots,
        clinicSlots,
      });

      return;
    }

    await this.conversationStateService.transition(
      message.from,
      ConversationStep.AWAITING_EMPLOYEE_CONFIRMATION,
      { clinicSlots, proposedSlot },
      'clinic_response',
    );

    await this.whatsAppService.sendInteractiveButtons(
      message.from,
      `Encontrei este horario para o exame: ${proposedSlot.label}. Posso confirmar?`,
      [
        { id: 'confirm_slot', title: 'Confirmar' },
        { id: 'request_another_slot', title: 'Quero outro horario' },
      ],
    );
  }
}
