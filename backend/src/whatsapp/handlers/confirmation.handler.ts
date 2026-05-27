import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  AppointmentStatus,
  ConversationStep,
} from '../../../generated/prisma/enums';
import { PrismaService } from '../../prisma/prisma.service';
import type { ConversationStateSnapshot } from '../conversation-state.service';
import { ConversationStateService } from '../conversation-state.service';
import type { WaIncomingMessage } from '../types/wa-incoming-message';
import { isConfirmation, isRejection } from '../utils/confirmation-intent';
import { WhatsAppService } from '../whatsapp.service';
import type { IMessageHandler } from './message-handler.interface';

@Injectable()
export class ConfirmationHandler implements IMessageHandler {
  constructor(
    private readonly conversationStateService: ConversationStateService,
    private readonly eventEmitter: EventEmitter2,
    private readonly prisma: PrismaService,
    private readonly whatsAppService: WhatsAppService,
  ) {}

  async handle(
    message: WaIncomingMessage,
    state: ConversationStateSnapshot,
  ): Promise<void> {
    if (isConfirmation(message)) {
      await this.confirmAppointment(message, state);
      return;
    }

    if (isRejection(message)) {
      await this.requestAnotherSlot(message, state);
      return;
    }

    await this.whatsAppService.sendText(
      message.from,
      'Responda "confirmar" para aceitar o horario ou "outro horario" para buscar uma nova opcao.',
    );
  }

  private async confirmAppointment(
    message: WaIncomingMessage,
    state: ConversationStateSnapshot,
  ) {
    if (!state.appointmentId || !state.context.proposedSlot) {
      throw new Error('Cannot confirm appointment without appointment or slot');
    }

    const appointment = await this.prisma.appointment.update({
      where: { id: state.appointmentId },
      data: {
        status: AppointmentStatus.CONFIRMED,
        scheduledAt: new Date(state.context.proposedSlot.startsAt),
        proposedSlot: { ...state.context.proposedSlot },
        confirmedAt: new Date(),
      },
    });

    await this.conversationStateService.transition(
      message.from,
      ConversationStep.COMPLETED,
      undefined,
      'employee_confirmation',
    );

    this.eventEmitter.emit('appointment.confirmed', appointment);

    await this.whatsAppService.sendText(
      message.from,
      `Exame confirmado.\nHorario: ${state.context.proposedSlot.label}`,
    );
  }

  private async requestAnotherSlot(
    message: WaIncomingMessage,
    state: ConversationStateSnapshot,
  ) {
    const retryCount = state.context.retryCount + 1;

    if (retryCount >= 3) {
      await this.conversationStateService.transition(
        message.from,
        ConversationStep.FAILED,
        { retryCount },
        'employee_rejected_slot',
      );

      this.eventEmitter.emit('conversation.escalate_to_hr', {
        phone: message.from,
        reason: 'EMPLOYEE_REJECTED_SLOTS',
      });

      await this.whatsAppService.sendText(
        message.from,
        'Vou acionar o RH para ajudar com o agendamento.',
      );

      return;
    }

    await this.conversationStateService.transition(
      message.from,
      ConversationStep.AWAITING_CLINIC_RESPONSE,
      { retryCount },
      'employee_rejected_slot',
    );

    this.eventEmitter.emit('conversation.employee_requested_another_slot', {
      phone: message.from,
      retryCount,
    });

    await this.whatsAppService.sendText(
      message.from,
      'Tudo bem, vou buscar outro horario disponivel.',
    );
  }
}
