import type { WaIncomingMessage } from '../types/wa-incoming-message';

export function isConfirmation(message: WaIncomingMessage): boolean {
  if (message.interactive?.button_reply?.id === 'confirm_slot') {
    return true;
  }

  const text = normalizeText(message.text);

  return ['sim', 'confirmado', 'pode ser', 'ok', 'confirmar'].some((term) =>
    text.includes(term),
  );
}

export function isRejection(message: WaIncomingMessage): boolean {
  if (message.interactive?.button_reply?.id === 'request_another_slot') {
    return true;
  }

  const text = normalizeText(message.text);

  return (
    text.includes('outro') || text.includes('nao') || text.includes('remarcar')
  );
}

export function normalizeText(text?: string): string {
  return (
    text
      ?.trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(new RegExp('[\\u0300-\\u036f]', 'g'), '') ?? ''
  );
}
