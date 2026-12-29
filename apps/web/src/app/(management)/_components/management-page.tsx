import type { ReactNode } from "react";
import { Alert } from "../../../shared/ui/alert";
import { TextLink } from "../../../shared/ui/text-link";
import accordion from "./management-accordion.module.css";
import { ManagementIcon } from "./management-icon";

export function ManagementPage({ title, description, back, actions, children }: {
  title: string;
  description?: string;
  back?: { href: string; label: string };
  actions?: ReactNode;
  children: ReactNode;
}) {
  return <main className="mx-auto grid w-full max-w-[92rem] min-w-0 gap-6 px-4 py-6 sm:px-6 lg:px-[clamp(1.75rem,2.7vw,2.75rem)] lg:py-8">
    <header className="grid gap-3 border-b border-border pb-4">
      {back && <TextLink href={back.href} className="inline-flex min-h-11 w-fit items-center gap-1 rounded-control pr-2 text-sm">
        <ManagementIcon name="chevron" className="size-4! rotate-180" /> {back.label}
      </TextLink>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid min-w-0 gap-1">
          <h1 className="text-2xl font-semibold tracking-tight [overflow-wrap:anywhere] sm:text-3xl">{title}</h1>
          {description && <p className="max-w-prose text-sm text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
    {children}
  </main>;
}

export function ManagementFields({ children }: { children: ReactNode }) {
  return <div className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,max(16rem,calc((100%_-_.75rem)/2))),1fr))] items-start gap-3 [&>*]:min-w-0">
    {children}
  </div>;
}

export function ManagementSection({ id, title, description, actions, children }: {
  id?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return <section id={id} aria-label={title} className="min-w-0 rounded-card border border-border bg-card text-card-foreground">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
      <div className="grid gap-1">
        <h2 className="font-semibold">{title}</h2>
        {description && <p className="max-w-prose text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions}
    </header>
    <div className="grid gap-3 p-4 sm:p-5">{children}</div>
  </section>;
}

export function ManagementDisclosure({ label, status, children }: { label: string; status?: ReactNode; children: ReactNode }) {
  return <details className="group rounded-control border border-border">
    <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 px-3 py-2 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
      <ManagementIcon name="chevron" className="size-4! text-muted-foreground group-open:rotate-90" />
      <span className="min-w-0 grow [overflow-wrap:anywhere]">{label}</span>
      {status}
    </summary>
    <div className="grid gap-3 border-t border-border p-3">{children}</div>
  </details>;
}

export function ManagementAccordionSection({ id, title, description, initiallyOpen, children }: {
  id?: string;
  title: string;
  description: string;
  initiallyOpen?: boolean;
  children: ReactNode;
}) {
  return <details open={initiallyOpen} className={`group/section min-w-0 rounded-card border border-border bg-card text-card-foreground ${accordion.section}`}>
    <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-card px-4 py-3 hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary group-open/section:rounded-b-none sm:px-5 [&::-webkit-details-marker]:hidden">
      <span className="grid min-w-0 gap-1 [overflow-wrap:anywhere]">
        <span className="font-semibold">{title}</span>
        <span className="max-w-prose text-sm text-muted-foreground">{description}</span>
      </span>
      <ManagementIcon name="chevron" className="text-muted-foreground group-open/section:rotate-90 transition-transform duration-300 ease-in-out" />
    </summary>
    {/* A fragment inside the panel opens its ancestor disclosure when followed. */}
    <div id={id} className="grid gap-3 border-t border-border p-4 sm:p-5">{children}</div>
  </details>;
}

export function ManagementFeedback({ error, success }: { error?: string | false; success?: string | false }) {
  return <>
    {error && <Alert tone="danger" role="alert" className="text-sm">{error}</Alert>}
    {success && <Alert tone="success" role="status" className="text-sm">{success}</Alert>}
  </>;
}
