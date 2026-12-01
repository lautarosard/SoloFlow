import { useState, type FormEvent } from 'react';
import { Navigate, useLocation } from 'react-router';
import { Activity } from 'lucide-react';
import { useAuth } from '../../app/auth';
import { Button } from '../../components/ui/Button';
import { Field, Input } from '../../components/ui/Field';
import { SkeletonList } from '../../components/ui/States';
import { getErrorMessage } from '../../services/http';

type Mode = 'signin' | 'signup';

export default function LoginPage() {
  const { user, loading, signIn, signUp } = useAuth();
  const location = useLocation();
  const [mode, setMode] = useState<Mode>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="mx-auto max-w-sm p-8">
        <SkeletonList rows={3} />
      </div>
    );
  }
  if (user) {
    const from = (location.state as { from?: string } | null)?.from;
    return <Navigate to={from ?? '/capture'} replace />;
  }

  const isSignUp = mode === 'signup';

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      if (isSignUp) {
        const result = await signUp(email.trim(), password, name.trim() || undefined);
        if (result.needsConfirmation) {
          setNotice('Cuenta creada. Revisá tu correo para confirmar el registro y luego iniciá sesión.');
          setMode('signin');
          setPassword('');
        }
      } else {
        await signIn(email.trim(), password);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo completar la operación'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-canvas px-4 py-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-control bg-primary text-fg-on-primary">
            <Activity className="size-4" aria-hidden />
          </span>
          <span className="text-headline-sm text-fg">SoloFlow</span>
        </div>

        <div className="flex flex-col gap-1">
          <h1 className="text-headline-lg text-fg">{isSignUp ? 'Crear cuenta' : 'Iniciar sesión'}</h1>
          <p className="text-body-md text-fg-secondary">
            {isSignUp ? 'Registrate para empezar a registrar tu trabajo.' : 'Ingresá para continuar con tu semana.'}
          </p>
        </div>

        <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-card border border-hairline bg-surface p-5">
          {isSignUp && (
            <Field label="Nombre">
              {(p) => (
                <Input {...p} type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
              )}
            </Field>
          )}
          <Field label="Correo" required>
            {(p) => (
              <Input
                {...p}
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            )}
          </Field>
          <Field label="Contraseña" required hint={isSignUp ? 'Mínimo 6 caracteres.' : undefined}>
            {(p) => (
              <Input
                {...p}
                type="password"
                autoComplete={isSignUp ? 'new-password' : 'current-password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            )}
          </Field>

          {error && (
            <p role="alert" className="text-body-sm text-danger">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="text-body-sm text-fg-secondary">
              {notice}
            </p>
          )}

          <Button type="submit" variant="primary" fullWidth loading={submitting}>
            {isSignUp ? 'Crear cuenta' : 'Entrar'}
          </Button>
        </form>

        <p className="text-center text-body-md text-fg-secondary">
          {isSignUp ? '¿Ya tenés cuenta?' : '¿No tenés cuenta?'}{' '}
          <button
            type="button"
            className="text-primary hover:underline"
            onClick={() => {
              setMode(isSignUp ? 'signin' : 'signup');
              setError(null);
              setNotice(null);
            }}
          >
            {isSignUp ? 'Iniciar sesión' : 'Crear cuenta'}
          </button>
        </p>
      </div>
    </div>
  );
}
