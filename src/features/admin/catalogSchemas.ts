import { z } from 'zod';

/** Same limits as the backend (docs/api-contract.md, "Admin catalogue"). */

export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { error: 'Ad ən azı 2 simvol olmalıdır.' })
    .max(60, { error: 'Ad 60 simvoldan uzun ola bilməz.' }),
});
export type CategoryFormValues = z.infer<typeof categorySchema>;

export const serviceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { error: 'Ad ən azı 2 simvol olmalıdır.' })
    .max(100, { error: 'Ad 100 simvoldan uzun ola bilməz.' }),
  categoryId: z.string().min(1, { error: 'Kateqoriya seçin.' }),
  description: z.string().trim().max(500, { error: 'Təsvir 500 simvoldan uzun ola bilməz.' }),
  durationMinutes: z
    .number({ error: 'Müddəti dəqiqə ilə daxil edin.' })
    .int({ error: 'Müddət tam ədəd olmalıdır.' })
    .min(15, { error: 'Müddət ən azı 15 dəqiqə olmalıdır.' })
    .max(480, { error: 'Müddət 8 saatdan çox ola bilməz.' })
    .multipleOf(15, { error: 'Müddət 15 dəqiqəyə bölünməlidir (15, 30, 45…).' }),
  price: z
    .number({ error: 'Qiyməti daxil edin.' })
    .min(0, { error: 'Qiymət mənfi ola bilməz.' })
    .max(10000, { error: 'Qiymət 10 000 ₼-dan çox ola bilməz.' })
    .multipleOf(0.01, { error: 'Qiymətdə ən çox 2 onluq rəqəm ola bilər.' }),
  isActive: z.boolean(),
});
export type ServiceFormValues = z.infer<typeof serviceSchema>;

export const masterSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, { error: 'Ad və soyad ən azı 2 simvol olmalıdır.' })
    .max(100, { error: 'Ad və soyad 100 simvoldan uzun ola bilməz.' }),
  title: z
    .string()
    .trim()
    .min(2, { error: 'Vəzifə ən azı 2 simvol olmalıdır.' })
    .max(60, { error: 'Vəzifə 60 simvoldan uzun ola bilməz.' }),
  bio: z.string().trim().max(300, { error: 'Bio 300 simvoldan uzun ola bilməz.' }),
  serviceIds: z.array(z.string()).min(1, { error: 'Ən azı bir xidmət seçin.' }),
  isActive: z.boolean(),
});
export type MasterFormValues = z.infer<typeof masterSchema>;
