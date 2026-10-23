import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, UserCog, UserRound, Languages } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useAuth } from '../lib/auth';
import { CLOUD } from '../lib/supabase';
import { db } from '../lib/db';
import { setLang } from '../lib/i18n';
import { Field, Button } from '../components/ui';
import { LogoMark, LogoPicker } from '../components/Logo';

const schema = z.object({ email: z.string().email('Email invalide'), password: z.string().min(6, '6 caractères minimum') });

export default function Login() {
  const { t, i18n } = useTranslation();
  const { signIn, signInDemo } = useAuth();
  const [err, setErr] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
  const profiles = useLiveQuery(() => db.profiles.toArray(), []) ?? [];

  const icon = (r: string) => (r === 'superadmin' ? <ShieldCheck size={18} /> : r === 'manager' ? <UserCog size={18} /> : <UserRound size={18} />);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 via-white to-ink-100 p-4">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-2"><LogoMark size={84} /></div>
          <h1 className="text-3xl font-extrabold tracking-tight"><span className="text-brand-600">POM</span><span className="text-accent-500">PA</span></h1>
          <p className="text-sm text-ink-500">{t('auth.tagline')}</p>
        </div>
        <div className="card !p-6">
          {CLOUD ? (
            <form className="space-y-4" onSubmit={handleSubmit(async (v) => setErr(await signIn(v.email, v.password)))}>
              <Field label={t('auth.email')} error={errors.email}><input className="input" type="email" autoComplete="username" {...register('email')} /></Field>
              <Field label={t('auth.password')} error={errors.password}><input className="input" type="password" autoComplete="current-password" {...register('password')} /></Field>
              {err && <p className="rounded-lg bg-red-50 p-2.5 text-sm text-red-700">{err}</p>}
              <Button className="w-full" disabled={isSubmitting}>{t('auth.login')}</Button>
            </form>
          ) : (
            <div className="space-y-3">
              <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">{t('auth.demoNote')}</p>
              {profiles.filter((p) => p.active).map((p) => (
                <button key={p.id} onClick={() => signInDemo(p.id)} className="flex w-full items-center gap-3 rounded-xl border border-ink-200 p-3 text-start transition hover:border-brand-400 hover:bg-brand-50">
                  <span className="rounded-lg bg-brand-50 p-2 text-brand-700">{icon(p.role)}</span>
                  <span><span className="block font-semibold text-ink-900">{p.full_name}</span><span className="text-xs text-ink-500">{t(`roles.${p.role}`)}</span></span>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="mt-4"><LogoPicker /></div>
        <button className="btn-ghost mx-auto mt-4" onClick={() => setLang(i18n.language === 'ar' ? 'fr' : 'ar')}><Languages size={16} /> {i18n.language === 'ar' ? 'Français' : 'العربية'}</button>
      </div>
    </div>
  );
}
