import type { ComponentProps } from "react";

const tones = {
  context: "border-accent-decorative bg-accent-subtle text-accent-subtle-foreground",
  success: "border-success-foreground bg-success text-success-foreground",
  warning: "border-warning-foreground bg-warning text-warning-foreground",
  danger: "border-danger-foreground bg-danger text-danger-foreground",
  info: "border-info-foreground bg-info text-info-foreground",
};

type AlertProps = ComponentProps<"div"> & { tone?: keyof typeof tones };

export function Alert({ tone = "context", className = "", ...props }: AlertProps) {
  return <div {...props} className={`rounded-control border-s-4 p-3 ${tones[tone]} ${className}`} />;
}
