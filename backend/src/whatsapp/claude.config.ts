import { registerAs } from '@nestjs/config';

export const claudeConfig = registerAs('claude', () => ({
  apiKey: process.env.ANTHROPIC_API_KEY as string,
  model: process.env.ANTHROPIC_MODEL ?? 'claude-haiku-4-5-20251001',
}));
