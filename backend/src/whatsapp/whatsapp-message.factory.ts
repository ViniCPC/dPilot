import {
  WaInteractiveButtonInput,
  WaMessagePayload,
  WaTemplateComponent,
} from './types/wa-message-payload';

export class WhatsAppMessageFactory {
  static text(to: string, body: string): WaMessagePayload {
    return {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to,
      type: 'text',
      text: {
        preview_url: false,
        body,
      },
    };
  }

  static interactiveButtons(
    to: string,
    body: string,
    buttons: WaInteractiveButtonInput[],
  ): WaMessagePayload {
    if (buttons.length < 1 || buttons.length > 3) {
      throw new Error('WhatsApp interactive buttons require 1 to 3 buttons');
    }

    return {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to,
      type: 'interactive',
      interactive: {
        type: 'button',
        body: {
          text: body,
        },
        action: {
          buttons: buttons.map((button) => ({
            type: 'reply',
            reply: button,
          })),
        },
      },
    };
  }

  static template(
    to: string,
    templateName: string,
    language: string,
    components?: WaTemplateComponent[],
  ): WaMessagePayload {
    return {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to,
      type: 'template',
      template: {
        name: templateName,
        language: {
          code: language,
        },
        components,
      },
    };
  }
}
