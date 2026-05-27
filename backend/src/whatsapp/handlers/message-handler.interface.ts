import type { ConversationStateSnapshot } from '../conversation-state.service';
import type { WaIncomingMessage } from '../types/wa-incoming-message';

export interface IMessageHandler {
  handle(
    message: WaIncomingMessage,
    state: ConversationStateSnapshot,
  ): Promise<void>;
}
