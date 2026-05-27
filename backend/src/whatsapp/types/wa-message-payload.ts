export type WaMessagingProduct = 'whatsapp';

export type WaTextMessagePayload = {
  messaging_product: WaMessagingProduct;
  recipient_type: 'individual';
  to: string;
  type: 'text';
  text: {
    preview_url?: boolean;
    body: string;
  };
};

export type WaInteractiveButtonInput = {
  id: string;
  title: string;
};

export type WaInteractiveButton = {
  type: 'reply';
  reply: WaInteractiveButtonInput;
};

export type WaInteractiveButtonsMessagePayload = {
  messaging_product: WaMessagingProduct;
  recipient_type: 'individual';
  to: string;
  type: 'interactive';
  interactive: {
    type: 'button';
    body: {
      text: string;
    };
    action: {
      buttons: WaInteractiveButton[];
    };
  };
};

export type WaTemplateTextParameter = {
  type: 'text';
  text: string;
};

export type WaTemplateCurrencyParameter = {
  type: 'currency';
  currency: {
    fallback_value: string;
    code: string;
    amount_1000: number;
  };
};

export type WaTemplateDateTimeParameter = {
  type: 'date_time';
  date_time: {
    fallback_value: string;
  };
};

export type WaTemplateParameter =
  | WaTemplateTextParameter
  | WaTemplateCurrencyParameter
  | WaTemplateDateTimeParameter;

export type WaTemplateHeaderComponent = {
  type: 'header';
  parameters: WaTemplateParameter[];
};

export type WaTemplateBodyComponent = {
  type: 'body';
  parameters: WaTemplateParameter[];
};

export type WaTemplateButtonComponent = {
  type: 'button';
  sub_type: 'quick_reply' | 'url';
  index: string;
  parameters: WaTemplateParameter[];
};

export type WaTemplateComponent =
  | WaTemplateHeaderComponent
  | WaTemplateBodyComponent
  | WaTemplateButtonComponent;

export type WaTemplateMessagePayload = {
  messaging_product: WaMessagingProduct;
  recipient_type: 'individual';
  to: string;
  type: 'template';
  template: {
    name: string;
    language: {
      code: string;
    };
    components?: WaTemplateComponent[];
  };
};

export type WaMessagePayload =
  | WaTextMessagePayload
  | WaInteractiveButtonsMessagePayload
  | WaTemplateMessagePayload;

export type WaReadReceiptPayload = {
  messaging_product: WaMessagingProduct;
  status: 'read';
  message_id: string;
};

export type WaSendMessageResponse = {
  messaging_product?: WaMessagingProduct;
  contacts?: Array<{
    input?: string;
    wa_id?: string;
  }>;
  messages?: Array<{
    id: string;
    message_status?: string;
  }>;
};

export type WaReadReceiptResponse = {
  success?: boolean;
};
