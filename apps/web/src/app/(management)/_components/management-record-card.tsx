import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "../../../shared/ui/button";
import { ManagementIcon } from "./management-icon";

const createSurface = "group flex cursor-pointer items-center gap-4 rounded-card bg-primary p-4 text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary sm:p-5";

function CreateLabel({ title, description }: { title: string; description: string }) {
  return <>
    <span className="grid size-11 shrink-0 place-items-center rounded-control bg-primary-foreground/15"><ManagementIcon name="plus" /></span>
    <span className="grid min-w-0 grow gap-1">
      <span className="text-lg font-semibold">{title}</span>
      <span className="text-sm">{description}</span>
    </span>
  </>;
}

export function ManagementCreateCard({ title, description, children }: {
  title: string; description: string; children: ReactNode;
}) {
  return <details className="group rounded-card border border-primary bg-card">
    <summary className={`${createSurface} list-none group-open:rounded-b-none [&::-webkit-details-marker]:hidden`}>
      <CreateLabel title={title} description={description} />
      <ManagementIcon name="chevron" className="group-open:rotate-90" />
    </summary>
    <div className="p-4 sm:p-5">{children}</div>
  </details>;
}

export function ManagementCreateLink({ title, description, href }: { title: string; description: string; href: string }) {
  return <Link href={href} className={`${createSurface} border border-primary`}>
    <CreateLabel title={title} description={description} />
    <ManagementIcon name="arrow" className="motion-safe:transition-transform motion-safe:group-hover:translate-x-1" />
  </Link>;
}

export function ManagementEditActions({ formId, label, recordName, children }: {
  formId: string; label: string; recordName: string; children: ReactNode;
}) {
  return <div className="flex items-center justify-end gap-2">
    <Button form={formId} type="submit" className="size-11 p-0!" title={label} aria-label={`${label} ${recordName}`}>
      <ManagementIcon name="save" />
    </Button>
    {children}
  </div>;
}

export function ManagementRecordCard({ title, subtitle, visual, status, metric, children }: {
  title: string; subtitle: string; visual: ReactNode; status: ReactNode; metric?: string; children: ReactNode;
}) {
  return <details className="group h-fit rounded-card border border-border bg-card text-card-foreground">
    <summary className="grid cursor-pointer list-none gap-3 rounded-card p-4 transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary group-open:rounded-b-none [&::-webkit-details-marker]:hidden">
      <span className="flex min-w-0 items-center gap-3">
        {visual}
        <span className="grid min-w-0 grow gap-1">
          <span className="font-semibold [overflow-wrap:anywhere]">{title}</span>
          <span className="text-sm text-muted-foreground [overflow-wrap:anywhere]">{subtitle}</span>
        </span>
        <ManagementIcon name="edit" className="text-muted-foreground" />
      </span>
      <span className="flex flex-wrap items-center justify-between gap-2">
        {status}
        {metric && <span className="rounded-control bg-accent-subtle px-2.5 py-1 text-sm font-semibold text-accent-subtle-foreground">{metric}</span>}
      </span>
    </summary>
    <div className="grid gap-4 border-t border-border p-4">{children}</div>
  </details>;
}
