import type { ComponentProps } from "react";

export function TextLink({ href, className = "", ...props }: ComponentProps<"a"> & { href: string }) {
  return <a {...props} href={href} className={`ui-link ${className}`} />;
}
