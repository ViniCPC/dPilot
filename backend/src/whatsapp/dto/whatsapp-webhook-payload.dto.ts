export type WhatsAppWebhookTextDto = {
  body?: string;
};

export type WhatsAppWebhookMessageDto = {
  id: string;
  from?: string;
  timestamp?: string;
  type?: string;
  text?: WhatsAppWebhookTextDto;
  interactive?: {
    type?: string;
    button_reply?: {
      id?: string;
      title?: string;
    };
  };
};

export type WhatsAppWebhookStatusDto = {
  id: string;
  status?: string;
  timestamp?: string;
  recipient_id?: string;
};

export type WhatsAppWebhookContactDto = {
  wa_id?: string;
  profile?: {
    name?: string;
  };
};

export type WhatsAppWebhookMetadataDto = {
  display_phone_number?: string;
  phone_number_id?: string;
};

export type WhatsAppWebhookValueDto = {
  messaging_product?: string;
  metadata?: WhatsAppWebhookMetadataDto;
  contacts?: WhatsAppWebhookContactDto[];
  messages?: WhatsAppWebhookMessageDto[];
  statuses?: WhatsAppWebhookStatusDto[];
};

export type WhatsAppWebhookChangeDto = {
  field?: string;
  value: WhatsAppWebhookValueDto;
};

export type WhatsAppWebhookEntryDto = {
  id?: string;
  changes?: WhatsAppWebhookChangeDto[];
};

export type WhatsAppWebhookPayloadDto = {
  object?: string;
  entry?: WhatsAppWebhookEntryDto[];
};
