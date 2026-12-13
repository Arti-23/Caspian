import type { ComponentProps } from "react";

type ButtonProps = ComponentProps<"button"> & {
  variant?: "primary" | "secondary" | "destructive";
};

// El valor predeterminado type="button" evita el envío accidental de formularios.
export function Button({ variant = "primary", type = "button", className = "", ...props }: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      data-variant={variant}
      className={`ui-button inline-flex min-h-11 min-w-11 items-center justify-center px-4 py-2 ${className}`}
    />
  );
}
