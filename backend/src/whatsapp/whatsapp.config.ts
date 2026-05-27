import { registerAs } from '@nestjs/config';

export const whatsappConfig = registerAs('whatsapp', () => ({
  graphApiBaseUrl:
    process.env.WA_GRAPH_API_BASE_URL ?? 'https://graph.facebook.com/v20.0',
  phoneNumberId: process.env.WA_PHONE_NUMBER_ID as string,
  accessToken: process.env.WA_ACCESS_TOKEN as string,
  webhookVerifyToken: process.env.WA_WEBHOOK_VERIFY_TOKEN as string,
  appSecret: process.env.WA_APP_SECRET as string,
  authDir: process.env.WHATSAPP_AUTH_DIR ?? 'storage/whatsapp-auth',
}));
