import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  RawBodyRequest,
} from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'crypto';
import { Request } from 'express';
import { whatsappConfig } from './whatsapp.config';

@Injectable()
export class WebhookSignatureGuard implements CanActivate {
  constructor(
    @Inject(whatsappConfig.KEY)
    private readonly config: ConfigType<typeof whatsappConfig>,
  ) {}

  canActivate(context: ExecutionContext) {
    const request = context
      .switchToHttp()
      .getRequest<RawBodyRequest<Request>>();

    const signatureHeader = request.header('x-hub-signature-256');

    if (!signatureHeader?.startsWith('sha256=')) {
      throw new ForbiddenException('Missing webhook signature');
    }

    if (!request.rawBody) {
      throw new ForbiddenException('Missing raw request body');
    }

    const providedSignature = signatureHeader.slice('sha256='.length);
    const expectedSignature = createHmac('sha256', this.config.appSecret)
      .update(request.rawBody)
      .digest('hex');

    const providedBuffer = Buffer.from(providedSignature, 'hex');
    const expectedBuffer = Buffer.from(expectedSignature, 'hex');

    if (
      providedBuffer.length !== expectedBuffer.length ||
      !timingSafeEqual(providedBuffer, expectedBuffer)
    ) {
      throw new ForbiddenException('Invalid webhook signature');
    }

    return true;
  }
}
