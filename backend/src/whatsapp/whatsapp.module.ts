import { HttpModule } from '@nestjs/axios';
import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import type { ConfigType } from '@nestjs/config';
import { PrismaModule } from '../prisma/prisma.module';
import { claudeConfig } from './claude.config';
import { ClaudeService } from './claude.service';
import { ConversationStateService } from './conversation-state.service';
import { ClinicResponseHandler } from './handlers/clinic-response.handler';
import { ConfirmationHandler } from './handlers/confirmation.handler';
import { EmployeeAvailabilityHandler } from './handlers/employee-availability.handler';
import { MessageDispatcher } from './message-dispatcher.service';
import { SchedulingService } from './scheduling.service';
import { WebhookSignatureGuard } from './webhook-signature.guard';
import { whatsappConfig } from './whatsapp.config';
import { WhatsAppWebhookController } from './whatsapp-webhook.controller';
import { WhatsAppWebhookService } from './whatsapp-webhook.service';
import { WhatsAppService } from './whatsapp.service';

@Global()
@Module({
  imports: [
    PrismaModule,
    ConfigModule.forFeature(whatsappConfig),
    ConfigModule.forFeature(claudeConfig),
    HttpModule.registerAsync({
      inject: [whatsappConfig.KEY],
      useFactory: (config: ConfigType<typeof whatsappConfig>) => ({
        baseURL: config.graphApiBaseUrl,
        headers: {
          Authorization: `Bearer ${config.accessToken}`,
        },
      }),
    }),
  ],
  controllers: [WhatsAppWebhookController],
  providers: [
    WhatsAppService,
    WhatsAppWebhookService,
    ConversationStateService,
    MessageDispatcher,
    ClaudeService,
    SchedulingService,
    EmployeeAvailabilityHandler,
    ClinicResponseHandler,
    ConfirmationHandler,
    WebhookSignatureGuard,
  ],
  exports: [
    WhatsAppService,
    ConversationStateService,
    MessageDispatcher,
    HttpModule,
  ],
})
export class WhatsAppModule {}
