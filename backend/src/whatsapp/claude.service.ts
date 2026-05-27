import Anthropic from '@anthropic-ai/sdk';
import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { claudeConfig } from './claude.config';
import type { TimeSlot } from './types/conversation-context';
import { buildPrompt, parseJsonResponse } from './utils/availability-parser';

@Injectable()
export class ClaudeService {
  private readonly client: Anthropic;
  private readonly model: string;
  private readonly logger = new Logger(ClaudeService.name);

  constructor(
    @Inject(claudeConfig.KEY)
    config: ConfigType<typeof claudeConfig>,
  ) {
    this.client = new Anthropic({ apiKey: config.apiKey });
    this.model = config.model;
  }

  async parseAvailability(text?: string): Promise<TimeSlot[] | null> {
    if (!text?.trim()) {
      return null;
    }

    try {
      const response = await this.client.messages.create({
        model: this.model,
        max_tokens: 1024,
        messages: [{ role: 'user', content: buildPrompt(text) }],
      });

      const content = response.content[0];

      if (content.type !== 'text') {
        return null;
      }

      const slots = parseJsonResponse(content.text);

      this.logger.debug({
        event: 'claude.availability_parse.complete',
        slotsFound: slots.length,
      });

      return slots.length > 0 ? slots : null;
    } catch (error) {
      this.logger.error({
        event: 'claude.availability_parse.failed',
        error: error instanceof Error ? error.message : String(error),
      });

      return null;
    }
  }
}
