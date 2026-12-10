import { zodResolver } from '@hookform/resolvers/zod';
import { useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation } from 'react-router';
import { getErrorMessage } from '@/shared/api/errors';
import { Button, Card, FormAlert, Input, useToast } from '@/shared/ui';
import { useLoginMutation, useRegisterMutation } from '../authApi';
import { loginSchema, registerSchema, type LoginFormValues, type RegisterFormValues } from '../schemas';

interface AuthCardProps {
  title: string;
  subtitle: string;
  footer: ReactNode;
  children: ReactNode;
}

function AuthCard({ title, subtitle, footer, children }: AuthCardProps) {
  return (
    <div className="mx-auto w-full max-w-md py-6">
      <Card className="space-y-6 p-6 sm:p-8">
        <div className="space-y-1 text-center">
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">{subtitle}</p>
        </div>
        {children}
        <p className="text-center text-sm text-slate-600 dark:text-slate-400">{footer}</p>
      </Card>
    </div>
  );
}

const linkClass = 'font-medium text-brand-700 underline-offset-4 hover:underline dark:text-brand-400';

export function LoginForm() {
  const location = useLocation();
  const toast = useToast();
  const [login] = useLoginMutation();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      await login(values).unwrap();
      toast.success('Xoş gəldiniz!');
      // GuestOnly redirects back to the protected page once the session exists.
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  });

  return (
    <AuthCard
      title="Daxil olun"
      subtitle="Növbələrinizi idarə etmək üçün hesabınıza daxil olun."
      footer={
        <>
          Hesabınız yoxdur?{' '}
          <Link to="/register" state={location.state} className={linkClass}>
            Qeydiyyatdan keçin
          </Link>
        </>
      }
    >
      <form className="space-y-4" noValidate onSubmit={(event) => void onSubmit(event)}>
        <FormAlert message={serverError} />
        <Input label="E-poçt" type="email" autoComplete="email" inputMode="email" error={errors.email?.message} {...register('email')} />
        <Input label="Şifrə" type="password" autoComplete="current-password" error={errors.password?.message} {...register('password')} />
        <Button type="submit" fullWidth size="lg" isLoading={isSubmitting}>
          Daxil ol
        </Button>
      </form>
    </AuthCard>
  );
}

export function RegisterForm() {
  const location = useLocation();
  const toast = useToast();
  const [registerUser] = useRegisterMutation();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: '', email: '', phone: '+994', password: '', confirmPassword: '' },
  });

  const onSubmit = handleSubmit(async ({ confirmPassword: _confirm, ...values }) => {
    setServerError(null);
    try {
      await registerUser(values).unwrap();
      toast.success('Qeydiyyat uğurla tamamlandı.');
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  });

  return (
    <AuthCard
      title="Qeydiyyat"
      subtitle="Bir neçə saniyəyə hesab yaradın və onlayn növbə alın."
      footer={
        <>
          Artıq hesabınız var?{' '}
          <Link to="/login" state={location.state} className={linkClass}>
            Daxil olun
          </Link>
        </>
      }
    >
      <form className="space-y-4" noValidate onSubmit={(event) => void onSubmit(event)}>
        <FormAlert message={serverError} />
        <Input label="Ad və soyad" autoComplete="name" error={errors.fullName?.message} {...register('fullName')} />
        <Input label="E-poçt" type="email" autoComplete="email" inputMode="email" error={errors.email?.message} {...register('email')} />
        <Input
          label="Telefon"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          hint="Məsələn: +994501234567"
          error={errors.phone?.message}
          {...register('phone')}
        />
        <Input
          label="Şifrə"
          type="password"
          autoComplete="new-password"
          hint="Ən azı 8 simvol, hərf və rəqəm."
          error={errors.password?.message}
          {...register('password')}
        />
        <Input
          label="Şifrənin təkrarı"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
        <Button type="submit" fullWidth size="lg" isLoading={isSubmitting}>
          Hesab yarat
        </Button>
      </form>
    </AuthCard>
  );
}
