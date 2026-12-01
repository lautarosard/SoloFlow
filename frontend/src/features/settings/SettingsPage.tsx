import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { LogOut } from 'lucide-react';
import { PageHeader } from '../../app/layout/PageHeader';
import { useAuth } from '../../app/auth';
import { Button } from '../../components/ui/Button';
import { useToast } from '../../components/ui/Toast';
import { env } from '../../config/env';
import { getErrorMessage } from '../../services/http';

export default function SettingsPage() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
      queryClient.clear();
      navigate('/login', { replace: true });
    } catch (err) {
      toast({ message: getErrorMessage(err, 'No se pudo cerrar la sesión'), tone: 'error' });
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <>
      <PageHeader title="Ajustes" description="Perfil y preferencias." />
      <section
        aria-labelledby="profile-heading"
        className="flex max-w-lg flex-col gap-4 rounded-card border border-hairline bg-surface p-5"
      >
        <h2 id="profile-heading" className="text-headline-sm text-fg">
          Perfil
        </h2>
        <dl className="flex flex-col gap-3">
          <div className="flex flex-col gap-0.5">
            <dt className="text-label-ui text-fg-muted">Nombre</dt>
            <dd className="text-body-md text-fg">{user?.name ?? '—'}</dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-label-ui text-fg-muted">Correo</dt>
            <dd className="text-body-md text-fg">{user?.email ?? '—'}</dd>
          </div>
        </dl>
        {env.dataSource === 'mock' && (
          <p className="text-body-sm text-fg-muted">Modo demo: sesión automática con datos locales.</p>
        )}
        <div>
          <Button
            variant="destructive"
            icon={<LogOut className="size-4" aria-hidden />}
            loading={signingOut}
            onClick={handleSignOut}
          >
            Cerrar sesión
          </Button>
        </div>
      </section>
    </>
  );
}
