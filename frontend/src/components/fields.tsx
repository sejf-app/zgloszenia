import { type ReactNode, useId } from "react";

interface FieldProps {
  label: string;
  name: string;
  error?: string;
}

/** Etykieta nad polem i komunikat błędu pod nim. */
function Field({ id, label, error, children }: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

interface TextFieldProps extends FieldProps {
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "email" | "search";
  multiline?: boolean;
}

export function TextField({ value, onChange, type = "text", multiline, ...field }: TextFieldProps) {
  const id = useId();
  const shared = {
    id,
    name: field.name,
    value,
    className: "control",
    "aria-invalid": field.error !== undefined,
    "aria-describedby": field.error && `${id}-error`,
  };
  return (
    <Field id={id} {...field}>
      {multiline ? (
        <textarea {...shared} rows={6} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <input {...shared} type={type} onChange={(event) => onChange(event.target.value)} />
      )}
    </Field>
  );
}

interface SelectFieldProps<Value extends string> extends FieldProps {
  value: Value;
  /** Pary: wartość i tekst widoczny na liście. */
  options: [Value, string][];
  onChange: (value: Value) => void;
}

export function SelectField<Value extends string>({
  value,
  options,
  onChange,
  ...field
}: SelectFieldProps<Value>) {
  const id = useId();
  return (
    <Field id={id} {...field}>
      <select
        id={id}
        name={field.name}
        value={value}
        className="control"
        aria-invalid={field.error !== undefined}
        aria-describedby={field.error && `${id}-error`}
        onChange={(event) => onChange(event.target.value as Value)}
      >
        {options.map(([optionValue, text]) => (
          <option key={optionValue} value={optionValue}>
            {text}
          </option>
        ))}
      </select>
    </Field>
  );
}

/** Lista wyboru, w której tekst jest taki sam jak wartość. */
export function toOptions<Value extends string>(values: readonly Value[]): [Value, string][] {
  return values.map((value) => [value, value]);
}
