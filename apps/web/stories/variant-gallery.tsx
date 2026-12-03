import type { ReactNode } from "react";

export function VariantGallery({ items }: { items: { label: string; content: ReactNode }[] }) {
  return (
    <ul role="list" className="grid max-w-2xl grid-cols-1 gap-6 sm:grid-cols-2">
      {items.map(({ label, content }) => (
        <li key={label} className="min-w-0 space-y-2">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          {content}
        </li>
      ))}
    </ul>
  );
}
