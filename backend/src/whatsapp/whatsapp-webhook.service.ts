import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  WhatsAppWebhookMessageDto,
  WhatsAppWebhookPayloadDto,
} from './dto/whatsapp-webhook-payload.dto';
import { MessageDispatcher } from './message-dispatcher.service';
import {
  extractMessages,
  extractStatuses,
  normalizeMessage,
} from './utils/webhook-normalizer';

@Injectable()
export class WhatsAppWebhookService {
  private readonly logger = new Logger(WhatsAppWebhookService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly messageDispatcher: MessageDispatcher,
  ) {}

  async receiveWebhook(payload: WhatsAppWebhookPayloadDto): Promise<void> {
    const messages = extractMessages(payload);
    const statuses = extractStatuses(payload);

    this.logger.log({
      event: 'whatsapp.webhook.received',
      messageCount: messages.length,
      statusCount: statuses.length,
    });

    if (statuses.length > 0) {
      this.logger.debug({
        event: 'whatsapp.webhook.statuses_ignored',
        statusCount: statuses.length,
      });
    }

    for (const message of messages) {
      const shouldProcess = await this.markMessageAsReceived(message);

      if (!shouldProcess) {
        this.logger.debug({
          event: 'whatsapp.webhook.duplicate_ignored',
          messageId: message.id,
        });
        continue;
      }

      const incomingMessage = normalizeMessage(message);

      if (!incomingMessage) {
        this.logger.debug({
          event: 'whatsapp.webhook.message_ignored',
          messageId: message.id,
          reason: 'missing_sender',
        });
        continue;
      }

      setImmediate(() => {
        void this.messageDispatcher.dispatch(incomingMessage).catch((error) => {
          this.logger.error(
            {
              event: 'whatsapp.webhook.dispatch_failed',
              messageId: incomingMessage.id,
            },
            error instanceof Error ? error.stack : String(error),
          );
        });
      });
    }
  }

  private async markMessageAsReceived(
    message: WhatsAppWebhookMessageDto,
  ): Promise<boolean> {
    try {
      await this.prisma.processedWebhookEvent.create({
        data: { messageId: message.id },
      });

      return true;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        return false;
      }

      throw error;
    }
  }
}
