import { HttpService } from '@nestjs/axios';
import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import retry from 'async-retry';
import { firstValueFrom } from 'rxjs';
import {
  WaInteractiveButtonInput,
  WaMessagePayload,
  WaReadReceiptPayload,
  WaReadReceiptResponse,
  WaSendMessageResponse,
  WaTemplateComponent,
} from './types/wa-message-payload';
import { maskPhone } from './utils/mask-phone';
import { shouldRetry, toDeliveryException } from './utils/meta-graph-error';
import { whatsappConfig } from './whatsapp.config';
import type { WhatsAppDeliveryException } from './whatsapp-delivery.exception';
import { WhatsAppMessageFactory } from './whatsapp-message.factory';

@Injectable()
export class WhatsAppService {
  private readonly logger = new Logger(WhatsAppService.name);

  constructor(
    private readonly httpService: HttpService,
    @Inject(whatsappConfig.KEY)
    private readonly config: ConfigType<typeof whatsappConfig>,
  ) {}

  async sendMessage(payload: WaMessagePayload): Promise<void> {
    await this.send(payload);
  }

  async sendText(to: string, body: string): Promise<void> {
    await this.send(WhatsAppMessageFactory.text(to, body));
  }

  async sendInteractiveButtons(
    to: string,
    body: string,
    buttons: WaInteractiveButtonInput[],
  ): Promise<void> {
    await this.send(
      WhatsAppMessageFactory.interactiveButtons(to, body, buttons),
    );
  }

  async sendTemplate(
    to: string,
    templateName: string,
    language: string,
    components?: WaTemplateComponent[],
  ): Promise<void> {
    await this.send(
      WhatsAppMessageFactory.template(to, templateName, language, components),
    );
  }

  async markAsRead(messageId: string): Promise<void> {
    const payload: WaReadReceiptPayload = {
      messaging_product: 'whatsapp',
      status: 'read',
      message_id: messageId,
    };

    await firstValueFrom(
      this.httpService.post<WaReadReceiptResponse, WaReadReceiptPayload>(
        `/${this.config.phoneNumberId}/messages`,
        payload,
      ),
    );

    this.logger.log({
      event: 'whatsapp.message.marked_read',
      messageId,
    });
  }

  private async send(payload: WaMessagePayload): Promise<void> {
    const to = maskPhone(payload.to);
    const messageType = payload.type;

    try {
      const response = await retry<WaSendMessageResponse>(
        async (bail) => {
          try {
            const { data } = await firstValueFrom(
              this.httpService.post<WaSendMessageResponse, WaMessagePayload>(
                `/${this.config.phoneNumberId}/messages`,
                payload,
              ),
            );

            return data;
          } catch (error) {
            const exception = toDeliveryException(error);

            if (!shouldRetry(exception)) {
              bail(exception);
              return undefined as never;
            }

            throw exception;
          }
        },
        {
          retries: 3,
          factor: 2,
          minTimeout: 500,
          onRetry: (error, attempt) => {
            const ex = error as WhatsAppDeliveryException;
            this.logger.warn({
              event: 'whatsapp.message.retry',
              to,
              messageType,
              attempt,
              statusCode: ex.statusCode,
              metaCode: ex.metaCode,
            });
          },
        },
      );

      this.logger.log({
        event: 'whatsapp.message.sent',
        to,
        messageType,
        wamid: response.messages?.[0]?.id,
      });
    } catch (error) {
      const exception = toDeliveryException(error);

      this.logger.error(
        {
          event: 'whatsapp.message.failed',
          to,
          messageType,
          statusCode: exception.statusCode,
          metaCode: exception.metaCode,
          fbtraceId: exception.fbtraceId,
        },
        exception.stack,
      );

      throw exception;
    }
  }
}
