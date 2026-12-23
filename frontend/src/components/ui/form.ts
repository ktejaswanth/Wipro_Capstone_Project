export interface Field {
  name: string;
  label: string;
  type?: 'text' | 'email' | 'password' | 'number' | 'date' | 'textarea' | 'select' | 'color';
  options?: { value: string | number; label: string }[];
  required?: boolean;
  min?: number;
  max?: number;
  step?: number;
  maxLength?: number;
  pattern?: RegExp;
  patternMessage?: string;
  placeholder?: string;
  hint?: string;
  full?: boolean;
}

export type Values = Record<string, string>;

/** The same password rule the server enforces. */
export const passwordRule = {
  pattern: /^(?=.*[A-Za-z])(?=.*\d).{8,64}$/,
  patternMessage: 'Use 8 to 64 characters with a letter and a number',
};

/** Client side checks mirror the server's rules so most mistakes never leave the browser. */
export function validate(fields: Field[], values: Values): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of fields) {
    const value = (values[field.name] ?? '').trim();
    if (!value) {
      if (field.required) errors[field.name] = `${field.label} is required`;
      continue;
    }
    if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      errors[field.name] = 'Enter a valid email address';
    } else if (field.type === 'number') {
      const number = Number(value);
      if (!Number.isFinite(number)) errors[field.name] = 'Enter a number';
      else if (field.min !== undefined && number < field.min) errors[field.name] = `Must be at least ${field.min}`;
      else if (field.max !== undefined && number > field.max) errors[field.name] = `Must be at most ${field.max}`;
      else if ((field.step ?? 1) === 1 && !Number.isInteger(number)) errors[field.name] = 'Enter a whole number';
    } else if (field.pattern && !field.pattern.test(value)) {
      errors[field.name] = field.patternMessage ?? `${field.label} is not valid`;
    }
  }
  return errors;
}
