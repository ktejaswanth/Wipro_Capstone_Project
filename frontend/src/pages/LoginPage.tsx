import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { Button } from '../components/ui/Button';
import { controlClass } from '../components/ui/Input';
import { AuthLayout } from './AuthLayout';

const demoAccounts = ['admin', 'manager', 'employee'];

export default function LoginPage() {
  const { user, login } = useAuth();
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={from} replace />;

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
      <form onSubmit={submit} noValidate className="space-y-4">
        {error && <p className="rounded-xl bg-bad-soft px-3 py-2 text-sm text-bad" role="alert">{error}</p>}
        <label className="block text-xs font-semibold">
          Email
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)}
            className={`${controlClass} mt-1.5 font-normal`} />
        </label>
        <label className="block text-xs font-semibold">
          Password
          <input type="password" autoComplete="current-password" value={password}
            onChange={(e) => setPassword(e.target.value)} className={`${controlClass} mt-1.5 font-normal`} />
        </label>
        <Button type="submit" icon={LogIn} loading={busy} className="w-full">Sign in</Button>
      </form>

      {import.meta.env.DEV && (
        <div className="mt-6 rounded-xl border border-dashed border-line p-3">
          <p className="mb-2 text-xs text-muted">Demo accounts (development only)</p>
          <div className="flex gap-2">
            {demoAccounts.map((role) => (
              <Button key={role} variant="secondary" size="sm" className="flex-1 capitalize"
                onClick={() => {
                  setEmail(`${role}@stockpilot.local`);
                  setPassword('Password@123');
                }}>
                {role}
              </Button>
            ))}
          </div>
        </div>
      )}
      <p className="mt-6 text-center text-sm text-muted">
        New here? <Link to="/register" className="font-bold text-brand hover:underline">Create an account</Link>
      </p>
    </AuthLayout>
  );
}
