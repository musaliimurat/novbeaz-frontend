import type { AppointmentStatus } from '@/shared/types/api';
import type { BadgeTone } from '@/shared/ui';

export const STATUS_META: Record<AppointmentStatus, { label: string; tone: BadgeTone }> = {
  Scheduled: { label: 'Gözlənilir', tone: 'brand' },
  Completed: { label: 'Tamamlandı', tone: 'success' },
  Cancelled: { label: 'Ləğv edildi', tone: 'neutral' },
  NoShow: { label: 'Gəlmədi', tone: 'danger' },
};
