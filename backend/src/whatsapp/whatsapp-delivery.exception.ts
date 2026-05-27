export class WhatsAppDeliveryException extends Error {
  constructor(
    message: string,
    readonly statusCode?: number,
    readonly metaCode?: number,
    readonly fbtraceId?: string,
  ) {
    super(message);
    this.name = WhatsAppDeliveryException.name;
    Error.captureStackTrace(this, this.constructor);
  }
}
