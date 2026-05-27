import { isAxiosError } from 'axios';
import { WhatsAppDeliveryException } from '../whatsapp-delivery.exception';

export type MetaGraphErrorResponse = {
  error?: {
    message?: string;
    type?: string;
    code?: number;
    error_subcode?: number;
    fbtrace_id?: string;
  };
};

export function shouldRetry(error: WhatsAppDeliveryException): boolean {
  if (!error.statusCode) {
    return true;
  }

  return error.statusCode === 429 || error.statusCode >= 500;
}

export function toDeliveryException(error: unknown): WhatsAppDeliveryException {
  if (error instanceof WhatsAppDeliveryException) {
    return error;
  }

  if (isAxiosError<MetaGraphErrorResponse>(error)) {
    const graphError = error.response?.data?.error;

    return new WhatsAppDeliveryException(
      graphError?.message ?? error.message,
      error.response?.status,
      graphError?.code,
      graphError?.fbtrace_id,
    );
  }

  if (error instanceof Error) {
    return new WhatsAppDeliveryException(error.message);
  }

  return new WhatsAppDeliveryException('Unknown WhatsApp delivery failure');
}
