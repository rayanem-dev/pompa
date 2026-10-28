import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { UserPlus } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useData } from '../lib/hooks';
import { createUser, setUserActive } from '../lib/admin';
import { Badge, Button, Field, Modal, PageHeader, Table } from '../components/ui';
import { useToast } from '../components/Toast';
import { CLOUD } from '../lib/supabase';
import { syncNow } from '../lib/sync';

const schema = z.object({
  full_name: z.string().min(2, 'Nom requis'),
  email: z.string().email('Email invalide'),
  password: z.string().min(6, '6 caractères minimum'),
});

export default function Team() {
  const { t } = useTranslation();
  const { user, station } = useAuth();
  const d = useData();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const team = d.profiles.filter((p) => p.station_id === station?.id);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });

  return (
    <>
      <PageHeader title={t('nav.team')} subtitle={t('team.sub')} actions={<Button onClick={() => setOpen(true)}><UserPlus size={16} /> {t('team.add')}</Button>} />
      <Table head={[t('team.name'), t('auth.email'), t('team.role'), t('team.status'), '']}>
        {team.map((p) => (
          <tr key={p.id}>
            <td className="td font-semibold">{p.full_name}</td>
            <td className="td text-ink-500">{p.email}</td>
            <td className="td"><Badge tone={p.role === 'manager' ? 'brand' : 'slate'}>{t(`roles.${p.role}`)}</Badge></td>
            <td className="td">{p.active ? <Badge tone="green">{t('common.active')}</Badge> : <Badge tone="red">{t('common.inactive')}</Badge>}</td>
            <td className="td text-end">{p.id !== user!.id && <Button variant="ghost" className="!py-1.5" onClick={async () => { await setUserActive(p.id, !p.active); toast(t('common.saved')); }}>{p.active ? t('team.deactivate') : t('team.activate')}</Button>}</td>
          </tr>
        ))}
      </Table>
      <Modal open={open} onClose={() => setOpen(false)} title={t('team.add')}>
        <form className="space-y-3" onSubmit={handleSubmit(async (v) => {
          try {
            await createUser({ ...v, role: 'attendant', station_id: station!.id });
            if (CLOUD) await syncNow(station!.id);
            toast(t('common.saved')); reset(); setOpen(false);
          } catch (e) { toast((e as Error).message, 'err'); }
        })}>
          <Field label={t('team.name')} error={errors.full_name}><input className="input" {...register('full_name')} /></Field>
          <Field label={t('auth.email')} error={errors.email}><input className="input" type="email" {...register('email')} /></Field>
          <Field label={t('auth.password')} error={errors.password}><input className="input" type="text" {...register('password')} /></Field>
          <Button className="w-full" disabled={isSubmitting}>{t('common.save')}</Button>
        </form>
      </Modal>
    </>
  );
}
