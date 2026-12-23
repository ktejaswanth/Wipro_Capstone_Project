import { useState, type FormEvent, type ReactNode } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ApiError } from '../../lib/api';
import { cn } from '../../lib/cn';
import { Button } from './Button';
import { controlClass } from './Input';
import { Modal } from './Modal';
import { validate, type Field, type Values } from './form';

export function FieldControl({ field, value, error, onChange }: {
  field: Field;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}) {
  const id = `field-${field.name}`;
  const common = {
    id,
    name: field.name,
    value,
    placeholder: field.placeholder,
    'aria-invalid': !!error,
    onChange: (event: { target: { value: string } }) => onChange(event.target.value),
  };
  return (
    <div className={cn(field.full && 'sm:col-span-2')}>
      <label htmlFor={id} className="mb-1.5 block text-xs font-semibold">
        {field.label}
        {field.required && <span className="text-bad"> *</span>}
      </label>
      {field.type === 'select' ? (
        <select className={controlClass} {...common}>
          <option value="">Select…</option>
          {field.options?.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      ) : field.type === 'textarea' ? (
        <textarea rows={3} maxLength={field.maxLength} className={cn(controlClass, 'h-auto py-2')} {...common} />
      ) : (
        <input
          type={field.type ?? 'text'}
          min={field.min}
          max={field.max}
          step={field.step}
          maxLength={field.maxLength}
          autoComplete={field.type === 'password' ? 'new-password' : 'off'}
          className={cn(controlClass, field.type === 'color' && 'p-1')}
          {...common}
        />
      )}
      {error ? (
        <p className="mt-1 text-xs text-bad" role="alert">{error}</p>
      ) : (
        field.hint && <p className="mt-1 text-xs text-muted">{field.hint}</p>
      )}
    </div>
  );
}

interface Props {
  title: string;
  description?: string;
  fields: Field[] | ((values: Values) => Field[]);
  initial?: Values;
  submitLabel?: string;
  successMessage: string;
  onSubmit: (values: Values) => Promise<unknown>;
  onClose: () => void;
  side?: boolean;
  extra?: (values: Values) => ReactNode;
}

/** A dialog form that validates, saves, refreshes the data and reports errors in place. */
export function FormModal({
  title, description, fields, initial = {}, submitLabel = 'Save', successMessage, onSubmit, onClose, side, extra,
}: Props) {
  const [values, setValues] = useState<Values>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const queryClient = useQueryClient();
  const list = typeof fields === 'function' ? fields(values) : fields;

  const save = useMutation({
    mutationFn: onSubmit,
    onSuccess: () => {
      toast.success(successMessage);
      void queryClient.invalidateQueries();
      onClose();
    },
    onError: (error) => {
      if (error instanceof ApiError) setErrors(error.fieldErrors);
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found = validate(list, values);
    setErrors(found);
    if (Object.keys(found).length === 0) save.mutate(values);
  };

  return (
    <Modal title={title} description={description} onClose={onClose} side={side}>
      <form onSubmit={submit} noValidate>
        {save.error && (
          <p className="mb-4 rounded-xl bg-bad-soft px-3 py-2 text-sm text-bad" role="alert">{save.error.message}</p>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          {list.map((field) => (
            <FieldControl
              key={field.name}
              field={field}
              value={values[field.name] ?? ''}
              error={errors[field.name]}
              onChange={(value) => {
                setValues((current) => ({ ...current, [field.name]: value }));
                setErrors((current) => ({ ...current, [field.name]: '' }));
              }}
            />
          ))}
        </div>
        {extra?.(values)}
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={save.isPending}>{submitLabel}</Button>
        </div>
      </form>
    </Modal>
  );
}
