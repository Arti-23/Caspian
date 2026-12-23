"use client";

import { createContext, useContext, useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useThemePortal } from "../theme/theme-portal";
import { Button } from "./button";

type DialogState = {
  open: boolean;
  changeOpen: (open: boolean) => void;
  trigger: { current: HTMLButtonElement | null };
};

const DialogContext = createContext<DialogState | null>(null);

function useDialog() {
  const state = useContext(DialogContext);
  if (!state) throw new Error("El control del diálogo debe estar dentro de DialogRoot.");
  return state;
}

export function DialogRoot({ children, open, defaultOpen = false, onOpenChange }: {
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const trigger = useRef<HTMLButtonElement>(null);
  const visible = open ?? internalOpen;

  function changeOpen(next: boolean) {
    if (visible === next) return;
    if (open === undefined) setInternalOpen(next);
    onOpenChange?.(next);
  }

  return (
    <DialogContext.Provider value={{ open: visible, changeOpen, trigger }}>
      {children}
    </DialogContext.Provider>
  );
}

export function DialogTrigger({ onClick, variant = "secondary", ...props }: ComponentProps<typeof Button>) {
  const { open, changeOpen, trigger } = useDialog();
  return <Button {...props} variant={variant} aria-haspopup="dialog" aria-expanded={open} onClick={(event) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    trigger.current = event.currentTarget;
    changeOpen(true);
  }} />;
}

export function DialogClose({ onClick, ...props }: ComponentProps<typeof Button>) {
  const { changeOpen } = useDialog();
  return <Button {...props} onClick={(event) => {
    onClick?.(event);
    if (!event.defaultPrevented) changeOpen(false);
  }} />;
}

export function DialogContent({
  title, description, dismissOnOutside = false, initialFocus = "first-control", children, className = "",
  placement = "center", headerAction,
}: {
  title: string;
  description?: string;
  dismissOnOutside?: boolean;
  initialFocus?: "first-control" | "title";
  children: ReactNode;
  className?: string;
  placement?: "center" | "right";
  headerAction?: ReactNode;
}) {
  const { open, changeOpen, trigger } = useDialog();
  const container = useThemePortal();
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const startedOutside = useRef(false);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const modal = dialog.current;
    if (!modal) return;

    if (open && !modal.open) {
      modal.showModal();
      if (initialFocus === "title") heading.current?.focus({ preventScroll: true });
    } else if (!open && modal.open) {
      modal.close();
      trigger.current?.focus({ preventScroll: true });
    }
  }, [container, initialFocus, open, trigger]);

  if (!container) return null;
  const drawer = placement === "right";
  const headingContent = (
    <>
      <h2 id={titleId} ref={heading} tabIndex={initialFocus === "title" ? -1 : undefined}
        className="theme-heading text-2xl">{title}</h2>
      {description && <p id={descriptionId} className={drawer ? "text-sm text-muted-foreground" : "mt-2 text-sm text-muted-foreground"}>{description}</p>}
    </>
  );

  return createPortal(
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => {
        event.preventDefault();
        changeOpen(false);
      }}
      onClose={() => {
        if (!dialog.current?.open) changeOpen(false);
      }}
      onPointerDown={(event) => {
        startedOutside.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        if (dismissOnOutside && startedOutside.current && event.target === event.currentTarget) changeOpen(false);
        startedOutside.current = false;
      }}
      className={`ui-dialog fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-transparent text-card-foreground ${drawer
        ? "group justify-end open:flex backdrop:opacity-0 open:backdrop:opacity-100 motion-safe:transition-[display,overlay] motion-safe:transition-discrete motion-safe:duration-300 motion-safe:backdrop:transition-[opacity,display,overlay] motion-safe:backdrop:transition-discrete motion-safe:backdrop:duration-300 starting:open:backdrop:opacity-0"
        : "place-items-center p-4 open:grid"}`}
    >
      {drawer ? (
        <div className={`grid h-full w-[calc(100%_-_2.75rem)] translate-x-full grid-rows-[auto_minmax(0,1fr)] bg-card shadow-overlay group-open:translate-x-0 motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out starting:group-open:translate-x-full sm:w-full sm:max-w-lg ${className}`}>
          <header className="flex items-center justify-between gap-4 border-b border-border px-4 py-3 sm:px-6 sm:py-4">
            <div>{headingContent}</div>
            {headerAction}
          </header>
          {children}
        </div>
      ) : (
        <div className={`max-h-full min-h-0 w-full max-w-md overflow-y-auto overscroll-contain rounded-overlay bg-card p-6 shadow-overlay ${className}`}>
          {headingContent}
          <div className="mt-4">{children}</div>
        </div>
      )}
    </dialog>,
    container,
  );
}

export function Dialog({ title, triggerLabel, children }: { title: string; triggerLabel: string; children: ReactNode }) {
  return (
    <DialogRoot>
      <DialogTrigger>{triggerLabel}</DialogTrigger>
      <DialogContent title={title}>
        <div className="space-y-4">
          <div>{children}</div>
          <DialogClose>Cerrar</DialogClose>
        </div>
      </DialogContent>
    </DialogRoot>
  );
}
