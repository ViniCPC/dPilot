import type {
  WhatsAppWebhookMessageDto,
  WhatsAppWebhookPayloadDto,
  WhatsAppWebhookStatusDto,
} from '../dto/whatsapp-webhook-payload.dto';
import type { WaIncomingMessage } from '../types/wa-incoming-message';

export function extractMessages(
  payload: WhatsAppWebhookPayloadDto,
): WhatsAppWebhookMessageDto[] {
  return (
    payload.entry?.flatMap(
      (entry) =>
        entry.changes?.flatMap((change) => change.value.messages ?? []) ?? [],
    ) ?? []
  );
}

export function extractStatuses(
  payload: WhatsAppWebhookPayloadDto,
): WhatsAppWebhookStatusDto[] {
  return (
    payload.entry?.flatMap(
      (entry) =>
        entry.changes?.flatMap((change) => change.value.statuses ?? []) ?? [],
    ) ?? []
  );
}

export function normalizeMessage(
  message: WhatsAppWebhookMessageDto,
): WaIncomingMessage | null {
  if (!message.from) {
    return null;
  }

  return {
    id: message.id,
    from: message.from,
    timestamp: message.timestamp,
    type: message.type,
    text: message.text?.body,
    interactive: message.interactive?.button_reply?.id
      ? {
          button_reply: {
            id: message.interactive.button_reply.id,
            title: message.interactive.button_reply.title,
          },
        }
      : undefined,
  };
}
