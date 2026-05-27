import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Header,
  HttpCode,
  Inject,
  Logger,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import type { WhatsAppWebhookPayloadDto } from './dto/whatsapp-webhook-payload.dto';
import { WebhookSignatureGuard } from './webhook-signature.guard';
import { whatsappConfig } from './whatsapp.config';
import { WhatsAppWebhookService } from './whatsapp-webhook.service';

@Controller('webhooks/whatsapp')
export class WhatsAppWebhookController {
  private readonly logger = new Logger(WhatsAppWebhookController.name);

  constructor(
    @Inject(whatsappConfig.KEY)
    private readonly config: ConfigType<typeof whatsappConfig>,
    private readonly whatsAppWebhookService: WhatsAppWebhookService,
  ) {}

  @Get()
  @Header('Content-Type', 'text/plain')
  verifyWebhook(
    @Query('hub.mode') mode?: string,
    @Query('hub.verify_token') verifyToken?: string,
    @Query('hub.challenge') challenge?: string,
  ) {
    if (
      mode === 'subscribe' &&
      verifyToken === this.config.webhookVerifyToken
    ) {
      return challenge ?? '';
    }

    throw new ForbiddenException('Invalid WhatsApp webhook verification');
  }

  @Post()
  @HttpCode(200)
  @UseGuards(WebhookSignatureGuard)
  receiveWebhook(@Body() payload: WhatsAppWebhookPayloadDto) {
    void this.whatsAppWebhookService
      .receiveWebhook(payload)
      .catch((error: unknown) => {
        this.logger.error(
          'Failed to receive WhatsApp webhook',
          error instanceof Error ? error.stack : String(error),
        );
      });

    return { received: true };
  }
}
