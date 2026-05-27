import { Injectable } from '@nestjs/common';
import type { TimeSlot } from './types/conversation-context';

@Injectable()
export class SchedulingService {
  findBestSlot(
    employeeSlots: TimeSlot[] = [],
    clinicSlots: TimeSlot[] = [],
  ): TimeSlot | null {
    for (const employeeSlot of employeeSlots) {
      for (const clinicSlot of clinicSlots) {
        const startsAt = new Date(
          Math.max(
            new Date(employeeSlot.startsAt).getTime(),
            new Date(clinicSlot.startsAt).getTime(),
          ),
        );
        const endsAt = new Date(
          Math.min(
            new Date(employeeSlot.endsAt).getTime(),
            new Date(clinicSlot.endsAt).getTime(),
          ),
        );

        if (startsAt.getTime() < endsAt.getTime()) {
          return {
            startsAt: startsAt.toISOString(),
            endsAt: endsAt.toISOString(),
            label: this.formatLabel(startsAt, endsAt),
          };
        }
      }
    }

    return null;
  }

  private formatLabel(startsAt: Date, endsAt: Date): string {
    return `${startsAt.toLocaleString('pt-BR', {
      dateStyle: 'short',
      timeStyle: 'short',
      timeZone: 'America/Sao_Paulo',
    })} - ${endsAt.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'America/Sao_Paulo',
    })}`;
  }
}
