import type { TimeSlot } from '../types/conversation-context';

export function buildPrompt(text: string): string {
  const today = new Date().toLocaleDateString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  return `Extraia horarios de disponibilidade da seguinte mensagem em portugues.
Hoje e ${today}. Use o fuso horario de Brasilia (UTC-3).

Retorne um array JSON com os horarios encontrados. Cada objeto deve ter:
- "startsAt": string ISO 8601 com fuso horario (ex: "2026-05-27T09:00:00-03:00")
- "endsAt": string ISO 8601 com fuso horario
- "label": string legivel em pt-BR (ex: "27/05/2026, 09:00 - 12:00")

Se nao houver horarios identificaveis, retorne [].
Responda APENAS com o array JSON, sem texto adicional.

Mensagem: "${text.replace(/"/g, '\\"')}"`;
}

export function parseJsonResponse(text: string): TimeSlot[] {
  try {
    const jsonStr = text.trim().match(/\[[\s\S]*\]/)?.[0] ?? '[]';
    const raw = JSON.parse(jsonStr) as unknown[];

    return raw.flatMap((item) => {
      if (typeof item !== 'object' || item === null) {
        return [];
      }

      const obj = item as Record<string, unknown>;
      const startsAt = toIso(obj.startsAt);
      const endsAt = toIso(obj.endsAt);

      if (!startsAt || !endsAt || startsAt >= endsAt) {
        return [];
      }

      return [
        {
          startsAt,
          endsAt,
          label:
            typeof obj.label === 'string'
              ? obj.label
              : formatLabel(startsAt, endsAt),
        },
      ];
    });
  } catch {
    return [];
  }
}

export function toIso(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toISOString();
}

export function formatLabel(startsAt: string, endsAt: string): string {
  const start = new Date(startsAt);
  const end = new Date(endsAt);

  return `${start.toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
  })} - ${end.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Sao_Paulo',
  })}`;
}
