import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { Button, IconButton } from '../components/ui/Button';
import { controlClass } from '../components/ui/Input';
import { roles } from '../content/product';
import { cn } from '../lib/cn';
import type { Role } from '../lib/types';
import { AuthLayout } from './AuthLayout';

// Seeded accounts exist only for local development, so the shortcuts do too.
const demo = (role: Role) => (import.meta.env.DEV
  ? { email: `${role.toLowerCase()}@stockpilot.local`, password: 'Password@123' }
  : null);

export default function LoginPage() {
  const { user, login } = useAuth();
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/dashboard';
  const chosen = useSearchParams()[0].get('role')?.toUpperCase();
  const initial = roles.find((r) => r.role === chosen)?.role;

  const [role, setRole] = useState<Role | undefined>(initial);
  const [email, setEmail] = useState(() => (initial && demo(initial)?.email) || '');
  const [password, setPassword] = useState(() => (initial && demo(initial)?.password) || '');
  const [visible, setVisible] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={from} replace />;

  const choose = (next: Role) => {
    setRole(next);
    const account = demo(next);
    if (account) {
      setEmail(account.email);
      setPassword(account.password);
      setError('');
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!email.trim() || !password) {
      setError('Enter your email and password');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await login(email.trim(), password);
    } catch (problem) {
      setError((problem as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to manage your warehouses.">
      {import.meta.env.DEV && (
        <fieldset className="mb-5">
          <legend className="mb-2 text-xs font-semibold text-muted">Try a demo account (development only)</legend>
          <div className="grid grid-cols-3 gap-2">
            {roles.map(({ role: value, title, text, icon: Icon }) => (
              <button key={value} type="button" aria-pressed={role === value} onClick={() => choose(value)} title={text}
                className={cn('flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-bold transition',
                  role === value
                    ? 'border-brand bg-brand-soft text-brand'
                    : 'border-line bg-surface text-muted hover:border-brand/50 hover:text-ink')}>
                <Icon className="size-5" />
                {title}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <form onSubmit={submit} noValidate className="space-y-4">
        {error && <p className="rounded-xl bg-bad-soft px-3 py-2 text-sm text-bad" role="alert">{error}</p>}
        <label className="block text-xs font-semibold">
          Email
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)}
            className={`${controlClass} mt-1.5 h-11 font-normal`} />
        </label>
        <div>
          <label htmlFor="password" className="block text-xs font-semibold">Password</label>
          <div className="relative mt-1.5">
            <input id="password" type={visible ? 'text' : 'password'} autoComplete="current-password" value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyUp={(e) => setCapsLock(e.getModifierState('CapsLock'))}
              className={`${controlClass} h-11 pr-11`} />
            <IconButton label={visible ? 'Hide password' : 'Show password'} icon={visible ? EyeOff : Eye}
              onClick={() => setVisible((v) => !v)} className="absolute right-1 top-1" />
          </div>
          {capsLock && <p className="mt-1 text-xs font-semibold text-warn">Caps Lock is on</p>}
        </div>
        <Button type="submit" size="lg" icon={LogIn} loading={busy} className="w-full">Sign in</Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        New here? <Link to="/register" className="font-bold text-brand hover:underline">Create an account</Link>
      </p>
    </AuthLayout>
  );
}
