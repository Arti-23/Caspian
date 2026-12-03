import type { ComponentProps } from "react";

export function Input({ className = "", ...props }: ComponentProps<"input">) {
  return <input {...props} className={`ui-field min-h-11 w-full px-3 py-2 ${className}`} />;
}
