import { useId, type ComponentProps } from "react";
import { Input } from "./input";

type FieldProps = Omit<ComponentProps<typeof Input>, "aria-invalid"> & {
  label: string;
  description?: string;
  error?: string;
};

export function Field({ id, label, description, error, "aria-describedby": describedBy, ...props }: FieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const descriptionId = description ? `${inputId}-description` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const references = [describedBy, descriptionId, errorId].filter(Boolean).join(" ");

  return (
    <div className="space-y-1">
      <label htmlFor={inputId} className="block font-medium">{label}</label>
      <Input {...props} id={inputId} aria-invalid={error ? true : undefined} aria-describedby={references || undefined} />
      {description && <p id={descriptionId} className="text-sm text-muted-foreground">{description}</p>}
      {error && <p id={errorId} className="text-sm text-danger-foreground">{error}</p>}
    </div>
  );
}
