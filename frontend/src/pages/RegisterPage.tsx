import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { Button } from '../components/ui/Button';
import { FieldControl } from '../components/ui/FormModal';
import { passwordRule, validate, type Field, type Values } from '../components/ui/form';
import { ApiError } from '../lib/api';
import { AuthLayout } from './AuthLayout';


const fields: Field[] = [
  { name: 'fullName', label: 'Full name', required: true, maxLength: 100, full: true },
  { name: 'email', label: 'Work email', type: 'email', required: true, full: true },
  {
    name: 'password', label: 'Password', type: 'password', required: true, full: true,
    ...passwordRule,
    hint: 'At least 8 characters with a letter and a number',
  },
  { name: 'confirm', label: 'Confirm password', type: 'password', required: true, full: true },
];

export default function RegisterPage() {
  const { user, register } = useAuth();
  const [values, setValues] = useState<Values>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [requested, setRequested] = useState('');

  if (user) return <Navigate to="/dashboard" replace />;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const found = validate(fields, values);
    if (!found.confirm && values.confirm !== values.password) found.confirm = 'The passwords do not match';
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    setError('');
    try {
      setRequested(await register(values.fullName.trim(), values.email.trim(), values.password));
    } catch (problem) {
      setError((problem as Error).message);
      if (problem instanceof ApiError) setErrors(problem.fieldErrors);
    } finally {
      setBusy(false);
    }
  };

  if (requested) {
    return (
      <AuthLayout title="Waiting for approval" subtitle={`${requested}.`}>
        <Link to="/login" className="font-bold text-brand hover:underline">Back to sign in</Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Create your account" subtitle="An administrator approves new accounts. You join as an employee.">
      <form onSubmit={submit} noValidate className="grid gap-4">
        {error && <p className="rounded-xl bg-bad-soft px-3 py-2 text-sm text-bad" role="alert">{error}</p>}
        {fields.map((field) => (
          <FieldControl key={field.name} field={field} value={values[field.name] ?? ''} error={errors[field.name]}
            onChange={(value) => setValues((current) => ({ ...current, [field.name]: value }))} />
        ))}
        <Button type="submit" icon={UserPlus} loading={busy}>Create account</Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        Already registered? <Link to="/login" className="font-bold text-brand hover:underline">Sign in</Link>
      </p>
    </AuthLayout>
  );
}
