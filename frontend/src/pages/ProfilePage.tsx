import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Moon, Sun } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../auth/AuthContext';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardHeader, PageHeader } from '../components/ui/Card';
import { DataState } from '../components/ui/DataState';
import { FieldControl } from '../components/ui/FormModal';
import { passwordRule, validate, type Field, type Values } from '../components/ui/form';
import { ApiError, api } from '../lib/api';
import { formatDate, initials, titleCase } from '../lib/format';
import type { Profile } from '../lib/types';
import { useTheme } from '../theme/ThemeContext';

const profileFields: Field[] = [
  { name: 'jobTitle', label: 'Job title', maxLength: 80 },
  { name: 'department', label: 'Department', maxLength: 80 },
  {
    name: 'phone', label: 'Phone', maxLength: 20,
    pattern: /^[+0-9 ()-]{7,20}$/, patternMessage: 'Enter a valid phone number',
  },
];

const passwordFields: Field[] = [
  { name: 'currentPassword', label: 'Current password', type: 'password', required: true, full: true },
  { name: 'newPassword', label: 'New password', type: 'password', required: true, ...passwordRule },
  { name: 'confirmPassword', label: 'Repeat new password', type: 'password', required: true },
];

/** A form that sits on the page, sharing the validation used by the dialog forms. */
function InlineForm({ fields, initial, submitLabel, check, onSubmit, onSaved }: {
  fields: Field[];
  initial: Values;
  submitLabel: string;
  check?: (values: Values) => Record<string, string>;
  onSubmit: (values: Values) => Promise<unknown>;
  onSaved: () => void;
}) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = useMutation({
    mutationFn: onSubmit,
    onSuccess: onSaved,
    onError: (error) => {
      if (error instanceof ApiError) setErrors(error.fieldErrors);
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found = { ...check?.(values), ...validate(fields, values) };
    setErrors(found);
    if (Object.keys(found).length === 0) save.mutate(values);
  };

  return (
    <form onSubmit={submit} noValidate className="p-5">
      {save.error && (
        <p className="mb-4 rounded-xl bg-bad-soft px-3 py-2 text-sm text-bad" role="alert">{save.error.message}</p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((field) => (
          <FieldControl key={field.name} field={field} value={values[field.name] ?? ''} error={errors[field.name]}
            onChange={(value) => {
              setValues((current) => ({ ...current, [field.name]: value }));
              setErrors((current) => ({ ...current, [field.name]: '' }));
            }} />
        ))}
      </div>
      <div className="mt-5 flex justify-end">
        <Button type="submit" loading={save.isPending}>{submitLabel}</Button>
      </div>
    </form>
  );
}

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const queryClient = useQueryClient();
  const profile = useQuery({ queryKey: ['profile'], queryFn: () => api<Profile>('/api/users/me') });

  if (!user) return null;

  return (
    <>
      <PageHeader title="Your profile" description="Your details, password and appearance." />

      <Card className="flex flex-wrap items-center gap-4 p-5">
        <span className="flex size-16 items-center justify-center rounded-2xl bg-brand text-xl font-extrabold text-on-brand">
          {initials(user.fullName)}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-extrabold">{user.fullName}</h2>
          <p className="truncate text-sm text-muted">{user.email}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
            <Badge tone="brand">{titleCase(user.role)}</Badge>
            <span>Member since {formatDate(user.createdAt)}</span>
          </div>
        </div>
        <Button variant="secondary" icon={theme === 'dark' ? Sun : Moon} onClick={toggle}>
          {theme === 'dark' ? 'Light theme' : 'Dark theme'}
        </Button>
      </Card>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Work details" />
          <DataState query={profile} rows={3}>
            {(data) => (
              <InlineForm
                fields={profileFields}
                initial={{ jobTitle: data.jobTitle ?? '', department: data.department ?? '', phone: data.phone ?? '' }}
                submitLabel="Save details"
                onSubmit={(values) => api('/api/users/me', { method: 'PUT', body: values })}
                onSaved={() => {
                  toast.success('Details saved');
                  // The team list shows these details too, so refresh everything cached.
                  void queryClient.invalidateQueries();
                }} />
            )}
          </DataState>
        </Card>
        <Card>
          <CardHeader title="Password" subtitle="Changing it signs you out everywhere." />
          <InlineForm
            fields={passwordFields}
            initial={{}}
            submitLabel="Change password"
            check={(values): Record<string, string> =>
              values.newPassword === values.confirmPassword ? {} : { confirmPassword: 'Passwords do not match' }}
            onSubmit={({ currentPassword, newPassword }) =>
              api('/api/auth/change-password', { method: 'POST', body: { currentPassword, newPassword } })}
            onSaved={() => {
              toast.success('Password changed. Sign in with the new one.');
              void logout();
            }} />
        </Card>
      </div>
    </>
  );
}
