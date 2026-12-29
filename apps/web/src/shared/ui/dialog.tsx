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
  placement?: "center" | "left" | "right";
  headerAction?: ReactNode;
}) {
  const { open, changeOpen, trigger } = useDialog();
  const container = useThemePortal();
  const dialog = useRef<HTMLDialogElement>(null);
  const drawer = placement !== "center";
  const heading = useRef<HTMLHeadingElement>(null);
  const startedOutside = useRef(false);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const modal = dialog.current;
    if (!modal) return;

    if (open) {
      if (!modal.open) {
        if (drawer && !document.querySelector(".ui-dialog[open]")) {
          const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
          document.body.style.setProperty("--drawer-scrollbar-width", `${scrollbarWidth}px`);
        }
        modal.showModal();
        if (initialFocus === "title") heading.current?.focus({ preventScroll: true });
      }
      return;
    }
    if (!modal.open) return;

    function finishClose() {
      modal?.close();
      trigger.current?.focus({ preventScroll: true });
    }
    if (!drawer || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finishClose();
      return;
    }

    const panel = modal.firstElementChild;
    function onSlideEnd(event: Event) {
      if (event.target === panel && (event as TransitionEvent).propertyName === "transform") finishClose();
    }
    panel?.addEventListener("transitionend", onSlideEnd);
    // Also close when a transition never starts (for example, a close before the first paint).
    const fallback = window.setTimeout(finishClose, 550);
    return () => {
      panel?.removeEventListener("transitionend", onSlideEnd);
      window.clearTimeout(fallback);
    };
  }, [container, drawer, initialFocus, open, trigger]);

  if (!container) return null;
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
      data-side={drawer ? placement : undefined}
      data-visible={drawer && open ? "" : undefined}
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
      className={`ui-dialog fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-transparent text-card-foreground ${drawer
        ? "ui-drawer open:flex"
        : "place-items-center overflow-hidden p-4 open:grid"}`}
    >
      {drawer ? (
        <div className={`ui-drawer-panel grid h-full w-[calc(100%_-_2.75rem)] grid-rows-[auto_minmax(0,1fr)] bg-card shadow-overlay sm:w-full sm:max-w-lg ${className}`}>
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
