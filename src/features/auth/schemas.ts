import { z } from 'zod';

const email = z.string().trim().min(1, { error: 'E-poçt daxil edin.' }).pipe(z.email({ error: 'E-poçt düzgün deyil.' }));

export const loginSchema = z.object({
  email,
  password: z.string().min(1, { error: 'Şifrəni daxil edin.' }),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, { error: 'Ad və soyad ən azı 2 simvol olmalıdır.' })
      .max(100, { error: 'Ad və soyad 100 simvoldan uzun ola bilməz.' }),
    email,
    phone: z
      .string()
      .trim()
      .regex(/^\+994\d{9}$/, { error: 'Telefon +994XXXXXXXXX formatında olmalıdır.' }),
    password: z
      .string()
      .min(8, { error: 'Şifrə ən azı 8 simvol olmalıdır.' })
      .max(128, { error: 'Şifrə çox uzundur.' })
      .regex(/[A-Za-z]/, { error: 'Şifrədə ən azı bir hərf olmalıdır.' })
      .regex(/\d/, { error: 'Şifrədə ən azı bir rəqəm olmalıdır.' }),
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    error: 'Şifrələr eyni deyil.',
    path: ['confirmPassword'],
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;
